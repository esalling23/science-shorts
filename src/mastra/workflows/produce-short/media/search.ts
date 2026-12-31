import type { Mastra } from '@mastra/core/mastra';
import { z } from 'zod';
import type { VideoConfig } from '../../../../config/video-config';
import { createMediaProviders, type MediaProvider, type Orientation } from '../../../../modules/providers';
import { catalogKey, isLowQuality, MediaCatalog } from '../../../../modules/providers/catalog';
import { checkSubjectKeys } from './decisions';
import { type BeatSearchPlan, BeatSearchPlanSchema, type FoundMedia, type MediaCandidate, type MediaSubject, type Script } from '../../../schemas';

export function orientationOf(config: VideoConfig): Orientation {
  return { '9:16': 'portrait', '16:9': 'landscape', '1:1': 'square' }[config.format.aspectRatio] as Orientation;
}

/** A beat to plan queries for. `reasons` explains why earlier media for the beat was rejected. */
export interface BeatToPlan {
  beatIndex: number;
  reasons?: string[];
}

/** Asks the media scout for the subjects of each beat: queries, exact organism names, what the media must show, and how many items are needed. */
export async function planSearch(
  mastra: Mastra,
  script: Script,
  beats: BeatToPlan[],
  feedback?: { notes?: string; previous: BeatSearchPlan[] },
): Promise<BeatSearchPlan[]> {
  const beatInfo = beats.map(({ beatIndex, reasons }) => ({
    beatIndex,
    visual: script.beats[beatIndex]?.visual,
    narration: script.beats[beatIndex]?.narration,
    ...(feedback ? { previousSearch: feedback.previous.find((p) => p.beatIndex === beatIndex), rejectionReasons: reasons ?? [] } : {}),
  }));
  const prompt = [
    feedback ? 'Earlier media for these beats was rejected. Write new search plans that avoid the same mistakes.' : 'Write a search plan for each beat.',
    `Video topic: ${script.title}`,
    feedback?.notes ? `Notes from the human reviewer: ${feedback.notes}` : '',
    JSON.stringify(beatInfo),
  ]
    .filter(Boolean)
    .join('\n');

  const result = await mastra.getAgentById('media-scout-agent').generate(prompt, {
    structuredOutput: { schema: z.object({ beats: z.array(BeatSearchPlanSchema) }) },
  });
  const wanted = new Set(beats.map((b) => b.beatIndex));
  const plans = result.object.beats.filter((p) => wanted.has(p.beatIndex));
  const missing = beats.filter((b) => !plans.some((p) => p.beatIndex === b.beatIndex)).map((b) => b.beatIndex);
  if (missing.length) throw new Error(`The media scout returned no search plan for beats ${missing.join(', ')}.`);
  for (const plan of plans) checkSubjectKeys(plan);
  return plans.map((p) => ({ ...p, subjects: p.subjects.map((s) => ({ ...s, organismNames: s.organism ? s.organismNames : [] })) }));
}

export interface MediaSearcher {
  config: VideoConfig;
  providers: MediaProvider[];
  catalog: MediaCatalog;
}

export function createMediaSearcher(config: VideoConfig, catalog = new MediaCatalog()): MediaSearcher {
  const providers = createMediaProviders(config.media);
  if (providers.length === 0) {
    throw new Error('No media provider is available. Add a provider without an API key, such as wikimedia, to media.providers.');
  }
  return { config, providers, catalog };
}

/**
 * Finds candidates for one subject, in this order: catalog items already confirmed as the organism,
 * then provider searches, then catalog items whose text contains one of the organism names.
 * Candidates in `exclude` (catalog keys) and candidates the catalog knows are wrong are left out.
 * Candidates a human marked as low quality come last, and only when there is room left.
 */
export async function searchSubject(searcher: MediaSearcher, subject: MediaSubject, exclude: ReadonlySet<string>): Promise<MediaCandidate[]> {
  const { config, providers, catalog } = searcher;
  const limit = config.media.candidatesPerShot * (subject.count + 1);
  const entries = await catalog.entries();
  const found = new Map<string, MediaCandidate>();
  const lowQuality = new Map<string, MediaCandidate>();
  const add = (items: MediaCandidate[]) => {
    for (const item of items) {
      const key = catalogKey(item);
      if (found.size >= limit || found.has(key) || exclude.has(key)) continue;
      if (catalog.knownMismatch(entries.get(key), subject.organismNames)) continue;
      if (isLowQuality(entries.get(key))) lowQuality.set(key, item);
      else found.set(key, item);
    }
  };

  add(await catalog.findByOrganism(subject.organismNames));
  for (const query of subject.queries) {
    if (found.size >= limit) break;
    for (const provider of providers) {
      try {
        add(
          await provider.search({
            query,
            organism: subject.organism ?? undefined,
            limit: config.media.candidatesPerShot,
            orientation: orientationOf(config),
            preferVideo: config.media.preferVideo,
          }),
        );
      } catch (error) {
        console.warn(`Media search "${query}" on ${provider.name} failed: ${(error as Error).message}`);
      }
    }
  }
  add(await catalog.findContaining(subject.organismNames));
  return [...found.values(), ...[...lowQuality.values()].slice(0, Math.max(0, limit - found.size))];
}

/**
 * Searches the given subjects of a beat, one after another, and returns the new items with their subject key.
 * `exclude(subjectKey)` returns the catalog keys that must not be found for that subject.
 * An item found for one subject is not found again for another subject of the same beat.
 */
export async function searchBeat(
  searcher: MediaSearcher,
  plan: BeatSearchPlan,
  exclude: (subjectKey: string) => ReadonlySet<string> = () => new Set(),
  subjectKeys?: ReadonlySet<string>,
): Promise<FoundMedia[]> {
  const found: FoundMedia[] = [];
  for (const subject of plan.subjects) {
    if (subjectKeys && !subjectKeys.has(subject.key)) continue;
    const skip = new Set([...exclude(subject.key), ...found.map(catalogKey)]);
    const items = await searchSubject(searcher, subject, skip);
    console.info(`Beat ${plan.beatIndex}, subject ${subject.key}: ${items.length} media candidates`);
    found.push(...items.map((item) => ({ ...item, subjectKey: subject.key })));
  }
  return found;
}
