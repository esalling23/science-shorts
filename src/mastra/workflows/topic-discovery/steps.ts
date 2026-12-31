import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import type { VideoConfig } from '../../../config/video-config';
import type { CollectResult } from '../../../modules/discovery/collect';
import DiscoveryModule from '../../../modules/discovery/module';
import { SeenItems } from '../../../modules/discovery/seen';
import { DiscoveryItemSchema } from '../../../modules/discovery/types';
import { createMediaProviders, type MediaProvider } from '../../../modules/providers';
import {
  BacklogSourceSchema,
  PublishedLog,
  TopicBacklog,
  TopicIdeaSchema,
  VisualProbeSchema,
  type TopicInput,
  type VisualProbe,
} from '../../../modules/store';
import { orientationOf } from '../produce-short/media/search';
import { computePriority } from './priority';
import { probeVisuals } from './probe';
import { RankedItemSchema, rankItems, type StructuredAgent } from './rank';
import { verifyItems, type VerifiedItem } from './verify';

const DAY_MS = 24 * 60 * 60 * 1000;
const VERIFY_CONCURRENCY = 2;
const CONTEXT_TOPICS = 100;

type DiscoveryConfig = VideoConfig['discovery'];

/** A verified topic with the publication date of the item that it came from. */
export type DatedVerifiedItem = VerifiedItem & { publishedAt: string };

type CollectInput = { sources: DiscoveryConfig['sources']; maxAgeDays: number; seenPath: string };

export type DiscoveryDeps = {
  config: VideoConfig;
  scout: StructuredAgent;
  verifier: StructuredAgent;
  /** Reads the sources. The default calls the `collect` action of the discovery module. */
  collect?: (input: CollectInput) => Promise<CollectResult>;
  /** Creates the media providers for the visual probe. The default uses the configured providers. */
  providers?: () => MediaProvider[];
  now?: () => Date;
};

const ErrorsSchema = z.array(z.object({ sourceId: z.string(), message: z.string() }));
const VerifiedSchema = RankedItemSchema.extend({
  claim: z.string(),
  sources: z.array(BacklogSourceSchema),
  publishedAt: z.string(),
});
const SavedTopicSchema = TopicIdeaSchema.extend({
  origin: z.enum(['audience', 'discovery', 'starter']).optional(),
  sources: z.array(BacklogSourceSchema).optional(),
  visualProbe: VisualProbeSchema.optional(),
});

const inputSchema = z.object({ seeds: z.array(z.string()).optional() });

const collectedSchema = z.object({
  seeds: z.array(z.string()),
  items: z.array(DiscoveryItemSchema),
  errors: ErrorsSchema,
  counts: z.object({ collected: z.number() }),
});

const rankedSchema = z.object({
  items: z.array(DiscoveryItemSchema),
  errors: ErrorsSchema,
  counts: z.object({ collected: z.number(), shortlisted: z.number() }),
  ranked: z.array(RankedItemSchema),
});

const verifiedSchema = z.object({
  errors: ErrorsSchema,
  counts: z.object({ collected: z.number(), shortlisted: z.number(), confirmed: z.number() }),
  rankedIds: z.array(z.string()),
  verified: z.array(VerifiedSchema),
});

const probedSchema = z.object({
  errors: ErrorsSchema,
  counts: z.object({
    collected: z.number(),
    shortlisted: z.number(),
    confirmed: z.number(),
    withMedia: z.number(),
  }),
  rankedIds: z.array(z.string()),
  verified: z.array(VerifiedSchema),
  probes: z.record(z.string(), VisualProbeSchema),
});

const outputSchema = z.object({
  saved: z.array(SavedTopicSchema),
  counts: z.object({
    collected: z.number(),
    shortlisted: z.number(),
    confirmed: z.number(),
    withMedia: z.number(),
    saved: z.number(),
  }),
  errors: ErrorsSchema,
});

/** Keeps the topics whose visual probe found at least `minVisualCandidates` media candidates. */
export function withEnoughVisuals<T extends { itemId: string }>(
  verified: T[],
  probes: Record<string, VisualProbe>,
  minVisualCandidates: number,
): T[] {
  return verified.filter((entry) => (probes[entry.itemId]?.candidates ?? 0) >= minVisualCandidates);
}

/**
 * Chooses the topics to save: topics with enough media candidates, highest priority first, at most `maxNewTopics`.
 * A topic or a source link that an earlier chosen topic already has is dropped, because the backlog compares
 * ideas with its stored entries and not with the other ideas of the same call.
 */
export function selectTopicsToSave(
  verified: DatedVerifiedItem[],
  probes: Record<string, VisualProbe>,
  config: Pick<DiscoveryConfig, 'maxNewTopics' | 'minVisualCandidates' | 'maxAgeDays'>,
  now: Date,
): TopicInput[] {
  const topics = withEnoughVisuals(verified, probes, config.minVisualCandidates).map((entry) => {
    const visualProbe = probes[entry.itemId];
    const ageDays = (now.getTime() - Date.parse(entry.publishedAt)) / DAY_MS;
    const priority = computePriority({
      surprise: entry.surprise,
      visualCandidates: visualProbe.candidates,
      // A date that cannot be read counts as the oldest allowed age.
      ageDays: Number.isNaN(ageDays) ? config.maxAgeDays : ageDays,
      maxAgeDays: config.maxAgeDays,
      seedMatched: entry.seedMatched,
    });
    const topic: TopicInput = {
      topic: entry.topic,
      angle: entry.angle,
      reason: entry.reason,
      priority,
      origin: 'discovery',
      sources: entry.sources,
      visualProbe,
    };
    return topic;
  });

  // The sort is stable, so topics with the same priority stay in the order that the scout ranked them.
  topics.sort((a, b) => b.priority - a.priority);

  const topicNames = new Set<string>();
  const urls = new Set<string>();
  const selected: TopicInput[] = [];
  for (const topic of topics) {
    const name = topic.topic.toLowerCase();
    const topicUrls = (topic.sources ?? []).map((source) => source.url);
    if (topicNames.has(name) || topicUrls.some((url) => urls.has(url))) continue;
    topicNames.add(name);
    for (const url of topicUrls) urls.add(url);
    selected.push(topic);
    if (selected.length >= config.maxNewTopics) break;
  }
  return selected;
}

function describeErrors(errors: CollectResult['errors']): string {
  return errors.map((error) => `${error.sourceId}: ${error.message}`).join('; ');
}

export function createDiscoverySteps(deps: DiscoveryDeps) {
  const { config } = deps;
  const { discovery } = config;
  const now = () => deps.now?.() ?? new Date();
  const collect =
    deps.collect ??
    ((input: CollectInput) => new DiscoveryModule().actions.collect.execute(input) as Promise<CollectResult>);

  const collectItemsStep = createStep({
    id: 'collect-items',
    description: 'Reads the sources and returns recent items that earlier runs did not rank.',
    inputSchema,
    outputSchema: collectedSchema,
    execute: async ({ inputData }) => {
      const seeds = (inputData.seeds ?? []).map((seed) => seed.trim()).filter((seed) => seed !== '');
      const result = await collect({
        sources: discovery.sources,
        maxAgeDays: discovery.maxAgeDays,
        seenPath: discovery.seenPath,
      });
      if (result.items.length === 0 && result.errors.length > 0 && result.errors.length >= discovery.sources.length) {
        throw new Error(`Every source failed, so no items were collected. ${describeErrors(result.errors)}`);
      }
      return { seeds, items: result.items, errors: result.errors, counts: { collected: result.items.length } };
    },
  });

  const rankItemsStep = createStep({
    id: 'rank-items',
    description: 'Asks the topic scout to choose the most surprising and most visual items.',
    inputSchema: collectedSchema,
    outputSchema: rankedSchema,
    execute: async ({ inputData }) => {
      const published = await new PublishedLog(config.feedback.publishedLogPath).list();
      const backlog = await new TopicBacklog(config.feedback.backlogPath).list();
      const covered = [...published.map((entry) => entry.topic), ...backlog.filter((entry) => entry.status !== 'pending').map((entry) => entry.topic)];
      const pending = backlog.filter((entry) => entry.status === 'pending').map((entry) => entry.topic);
      const ranked = await rankItems(
        inputData.items,
        {
          seeds: inputData.seeds,
          covered: covered.slice(-CONTEXT_TOPICS),
          pending: pending.slice(-CONTEXT_TOPICS),
          shortlist: discovery.shortlist,
        },
        deps.scout,
      );
      return {
        items: inputData.items,
        errors: inputData.errors,
        counts: { collected: inputData.counts.collected, shortlisted: ranked.length },
        ranked,
      };
    },
  });

  const verifyItemsStep = createStep({
    id: 'verify-items',
    description: 'Asks the topic verifier to confirm the claim of each shortlisted item on the web.',
    inputSchema: rankedSchema,
    outputSchema: verifiedSchema,
    execute: async ({ inputData }) => {
      const verified = await verifyItems(inputData.ranked, inputData.items, deps.verifier, {
        concurrency: VERIFY_CONCURRENCY,
      });
      const publishedAt = new Map(inputData.items.map((item) => [item.id, item.publishedAt]));
      return {
        errors: inputData.errors,
        counts: { ...inputData.counts, confirmed: verified.length },
        rankedIds: inputData.ranked.map((entry) => entry.itemId),
        verified: verified.map((entry) => ({ ...entry, publishedAt: publishedAt.get(entry.itemId) ?? '' })),
      };
    },
  });

  const probeVisualsStep = createStep({
    id: 'probe-visuals',
    description: 'Counts the media candidates for each topic and drops topics that have too few.',
    inputSchema: verifiedSchema,
    outputSchema: probedSchema,
    execute: async ({ inputData }) => {
      const providers = (deps.providers ?? (() => createMediaProviders(config.media)))();
      const probes: Record<string, VisualProbe> = {};
      if (providers.length > 0) {
        for (const entry of inputData.verified) {
          probes[entry.itemId] = await probeVisuals(entry.subjects, {
            providers,
            orientation: orientationOf(config),
            preferVideo: config.media.preferVideo,
            limit: config.media.candidatesPerShot,
          });
        }
      }
      const verified = withEnoughVisuals(inputData.verified, probes, discovery.minVisualCandidates);
      return {
        errors: inputData.errors,
        counts: { ...inputData.counts, withMedia: verified.length },
        rankedIds: inputData.rankedIds,
        verified,
        probes,
      };
    },
  });

  const saveTopicsStep = createStep({
    id: 'save-topics',
    description: 'Adds the topics to the backlog and records every ranked item as seen.',
    inputSchema: probedSchema,
    outputSchema,
    execute: async ({ inputData }) => {
      const toSave = selectTopicsToSave(inputData.verified, inputData.probes, discovery, now());
      const saved = toSave.length > 0 ? await new TopicBacklog(config.feedback.backlogPath).add(toSave) : [];
      // The ids are recorded after the backlog write, so a failed write leaves the items to be ranked again.
      if (inputData.rankedIds.length > 0) await new SeenItems(discovery.seenPath).record(inputData.rankedIds, now());
      return { saved, counts: { ...inputData.counts, saved: saved.length }, errors: inputData.errors };
    },
  });

  return { collectItemsStep, rankItemsStep, verifyItemsStep, probeVisualsStep, saveTopicsStep };
}

/** Builds the workflow. Pass `schedule` to run it on the cron and time zone of the discovery config. */
export function createTopicDiscoveryWorkflow(deps: DiscoveryDeps, options: { schedule: boolean }) {
  const { discovery } = deps.config;
  const steps = createDiscoverySteps(deps);
  return createWorkflow({
    id: 'topic-discovery',
    description:
      'Finds recent, surprising science topics in articles and papers, checks the facts and the media, and adds them to the backlog.',
    inputSchema,
    outputSchema,
    ...(options.schedule ? { schedule: { cron: discovery.cron, timezone: discovery.timezone, inputData: {} } } : {}),
  })
    .then(steps.collectItemsStep)
    .then(steps.rankItemsStep)
    .then(steps.verifyItemsStep)
    .then(steps.probeVisualsStep)
    .then(steps.saveTopicsStep)
    .commit();
}
