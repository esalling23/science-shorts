/* ------------------------------------------------------------------ */
/* 6d. Stickers: cut out the marked photos, then a human review         */
/* ------------------------------------------------------------------ */
import path from 'node:path';
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { MediaKind } from '../../../../modules/providers/base';
import { catalogKey, type CatalogEntry, MediaCatalog, StickerRejectionSchema } from '../../../../modules/providers/catalog';
import StickersModule from '../../../../modules/stickers/module';
import { ChoiceRejectionSchema, createReviewStep, type ReviewContext } from '../../../review/create-review-step';
import type { MediaCandidate } from '../../../schemas';
import { assetsLibraryDir, downloadCandidate, safeFileName } from '../scenes/files';
import { ScoredSchema } from './6b-generate-music';

const stickersModule = new StickersModule();

export const StickerCutoutSchema = z.object({
  candidateId: z.string(),
  catalogKey: z.string(),
  path: z.string().describe('The cutout PNG in the run folder.'),
  width: z.number().int(),
  height: z.number().int(),
  engine: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
});

export type StickerCutout = z.infer<typeof StickerCutoutSchema>;

export const StickeredSchema = ScoredSchema.extend({
  stickers: z.object({
    /** Cutouts made in this run that wait for the sticker review. */
    cutouts: z.array(StickerCutoutSchema),
    /** Asset ids of the stickers the reviewer approved in this run. */
    savedAssetIds: z.array(z.string()),
  }),
});

type Stickered = z.infer<typeof StickeredSchema>;
type Scored = z.infer<typeof ScoredSchema>;

const StickerRejectionKindSchema = StickerRejectionSchema.shape.kind;
const STICKER_REJECTION_LABELS: Record<z.infer<typeof StickerRejectionKindSchema>, string> = {
  'bad-edges': 'Bad edges: background left over, or parts of the subject cut away',
  'missing-part': 'Missing part: the subject is not whole',
  'wrong-subject': 'Wrong subject: it cut out something else',
};

/** True when a human or the agent marked the photo as a good sticker. A human mark in the catalog replaces the agent's mark. */
export function isMarkedSticker(candidate: MediaCandidate, entry: CatalogEntry | undefined): boolean {
  const mark = entry?.classifiedBy === 'human' ? entry.classification?.sticker : (candidate.review?.classification.sticker ?? entry?.classification?.sticker);
  return mark?.suitable === true;
}

/** Search words for a sticker: the classification tags and the organism names. */
export function stickerTags(candidate: MediaCandidate): string[] {
  const classification = candidate.review?.classification;
  const organism = classification?.organism;
  const tags = [...(classification?.tags ?? []), organism?.commonName, organism?.scientificName].filter((t): t is string => Boolean(t));
  return [...new Set(tags.map((t) => t.toLowerCase()))];
}

/**
 * The photos of the run to cut out: marked as good stickers, not cut out before with this engine and rejected,
 * and not in the library yet. A photo found for two beats is cut out once.
 */
async function photosToCutOut(data: Scored, catalog: MediaCatalog, engine: string): Promise<MediaCandidate[]> {
  const libraryDir = assetsLibraryDir(data.ctx.config);
  const seen = new Set<string>();
  const chosen: MediaCandidate[] = [];
  for (const candidate of data.candidates.flatMap((c) => c.items)) {
    const key = catalogKey(candidate);
    if (candidate.kind !== MediaKind.Image || seen.has(key)) continue;
    seen.add(key);
    const entry = await catalog.get(candidate);
    if (!isMarkedSticker(candidate, entry)) continue;
    if (entry?.stickerRejections?.some((r) => r.engine === engine)) continue;
    const existing = await stickersModule.actions.find.execute({ libraryDir, catalogKey: key, approvedOnly: false, limit: 1 });
    if (existing.length) continue;
    chosen.push(candidate);
  }
  return chosen;
}

export const cutOutStickers = createStep({
  id: 'cut-out-stickers',
  description: 'Cuts the subject out of every photo of the run that is marked as a good sticker and is not in the asset library yet.',
  inputSchema: ScoredSchema,
  outputSchema: StickeredSchema,
  execute: async ({ inputData }) => {
    const { config, workDir } = inputData.ctx;
    const none: Stickered = { ...inputData, stickers: { cutouts: [], savedAssetIds: [] } };
    if (!config.scenes.enabled) return none;
    const engine = config.scenes.stickerEngine;
    const photos = await photosToCutOut(inputData, new MediaCatalog(), engine);
    const cutouts: StickerCutout[] = [];
    for (const candidate of photos) {
      try {
        const inputPath = await downloadCandidate(workDir, candidate);
        const result = await stickersModule.actions['cut-out'].execute({
          inputPath,
          outputPath: path.join(workDir, 'stickers', `${safeFileName(candidate.id)}.png`),
          engine,
        });
        cutouts.push({
          candidateId: candidate.id,
          catalogKey: catalogKey(candidate),
          path: result.path,
          width: result.width,
          height: result.height,
          engine,
          description: candidate.review?.classification.shows ?? candidate.description,
          tags: stickerTags(candidate),
        });
      } catch (error) {
        // One failed cutout must not stop the run. The photo can still be used as a whole.
        console.warn(`The cutout of ${candidate.id} failed: ${(error as Error).message.split('\n')[0]}`);
      }
    }
    return { ...none, stickers: { cutouts, savedAssetIds: [] } };
  },
});

/* Human review ------------------------------------------------------- */

const StickerEditsSchema = z.object({
  rejections: z
    .array(ChoiceRejectionSchema.extend({ kind: StickerRejectionKindSchema.default('bad-edges') }))
    .describe('Cutouts that are not saved. Each id is a candidate id.'),
  stickers: z
    .array(z.object({ candidateId: z.string(), description: z.string().min(1), tags: z.array(z.string()).min(1) }))
    .describe('The description and tags each approved sticker is saved with.'),
});

type StickerEdits = Partial<z.infer<typeof StickerEditsSchema>>;

function toReviewMarkdown(pkg: Stickered): string {
  return [
    `Topic: ${pkg.ctx.topic}`,
    `Library: ${assetsLibraryDir(pkg.ctx.config)}`,
    '',
    `The ${pkg.stickers.cutouts.length} photos marked as good stickers were cut out. Each cutout is drawn over a checkerboard, so its transparent parts show.`,
    '',
    '## How to decide',
    '- Approve: every cutout that is not checked is saved to the asset library as a sticker approved by you, with the license and credit of its photo. The scene writer can use it in this run and in later runs.',
    '- Check Reject on a cutout with bad edges, a missing part or the wrong subject, and give a reason. A rejected cutout is not saved, and the media catalog records the rejection, so later runs do not cut out the same photo with the same engine again.',
    '- Reject (the button): no cutout is saved, the checked cutouts are recorded as rejected, and the run continues without new stickers.',
    '- In `stickers`, change the description or the tags a sticker is saved with. The scene writer finds stickers by these words.',
  ].join('\n');
}

function candidateFor(pkg: Stickered, candidateId: string): MediaCandidate | undefined {
  return pkg.candidates.flatMap((c) => c.items).find((m) => m.id === candidateId);
}

/** Records the rejected cutouts and, when `save` is true, saves the others to the library. */
async function decideCutouts(pkg: Stickered, edits: StickerEdits, { runId }: ReviewContext, save: boolean): Promise<Stickered> {
  const { cutouts } = pkg.stickers;
  const rejections = edits.rejections ?? [];
  const unknown = rejections.map((r) => r.id).filter((id) => !cutouts.some((c) => c.candidateId === id));
  if (unknown.length) throw new Error(`These ids are not cutouts of this run: ${unknown.join(', ')}`);

  const catalog = new MediaCatalog();
  for (const r of rejections) {
    const cutout = cutouts.find((c) => c.candidateId === r.id)!;
    const candidate = candidateFor(pkg, r.id);
    if (candidate) await catalog.addStickerRejection(candidate, { engine: cutout.engine, kind: r.kind, reason: r.reason, runId });
  }
  if (!save) return { ...pkg, stickers: { cutouts: [], savedAssetIds: [] } };

  const rejected = new Set(rejections.map((r) => r.id));
  const approved = cutouts.filter((c) => !rejected.has(c.candidateId));
  const overrides = new Map((edits.stickers ?? []).map((s) => [s.candidateId, s]));
  const stickers = approved.flatMap((c) => {
    const candidate = candidateFor(pkg, c.candidateId);
    if (!candidate) return [];
    const override = overrides.get(c.candidateId);
    return [
      {
        cutoutPath: c.path,
        description: override?.description ?? c.description,
        tags: override?.tags ?? (c.tags.length ? c.tags : ['sticker']),
        width: c.width,
        height: c.height,
        licenseId: candidate.licenseId,
        attribution: candidate.attribution,
        pageUrl: candidate.pageUrl,
        catalogKey: c.catalogKey,
        approvedBy: 'human' as const,
        runId,
      },
    ];
  });
  const saved = stickers.length ? await stickersModule.actions.save.execute({ libraryDir: assetsLibraryDir(pkg.ctx.config), stickers }) : [];
  return { ...pkg, stickers: { cutouts: [], savedAssetIds: saved.map((a) => a.id) } };
}

export const stickerReview = createReviewStep({
  id: 'sticker-review',
  description: 'Shows each new cutout to a human, who approves it for the asset library or rejects it with a kind and a reason.',
  schema: StickeredSchema,
  editsSchema: StickerEditsSchema,
  skip: (pkg: Stickered) => pkg.stickers.cutouts.length === 0,
  present: (pkg) => ({
    dir: pkg.ctx.workDir,
    title: `Stickers: ${pkg.script.title}`,
    markdown: toReviewMarkdown(pkg),
    details: { cutouts: pkg.stickers.cutouts },
    choices: {
      field: 'rejections',
      kinds: StickerRejectionKindSchema.options.map((value) => ({ value, label: STICKER_REJECTION_LABELS[value] })),
      groups: [
        {
          key: 'cutouts',
          title: 'New cutouts',
          items: pkg.stickers.cutouts.map((c) => {
            const candidate = candidateFor(pkg, c.candidateId);
            return {
              id: c.candidateId,
              title: c.description,
              previewPath: c.path,
              transparent: true,
              href: candidate?.pageUrl,
              note: `${c.width}x${c.height}. Tags: ${c.tags.join(', ') || 'none'}. ${candidate?.attribution ?? ''}`,
            };
          }),
        },
      ],
    },
  }),
  currentEdits: (pkg) => ({ stickers: pkg.stickers.cutouts.map((c) => ({ candidateId: c.candidateId, description: c.description, tags: c.tags })) }),
  applyEdits: (pkg, edits, context) => decideCutouts(pkg, edits, context, true),
  reviseOnReject: (pkg, { edits }, context) => decideCutouts(pkg, edits, context, false),
});
