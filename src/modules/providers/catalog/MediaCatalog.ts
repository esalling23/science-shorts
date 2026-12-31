import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { mediaDataPath } from '../../../config/paths';
import {
  type MediaCandidate,
  MediaCandidateSchema,
  type MediaClassification,
  MediaClassificationSchema,
  type RejectionKind,
  RejectionKindSchema,
} from '../../../mastra/schemas';
import { MediaProviderName } from '../base/types';
import { nameVariants } from '../inaturalist/names';

/** One decision about whether a media item fits what a beat needed. */
export const MediaVerdictSchema = z.object({
  by: z.enum(['agent', 'human']),
  runId: z.string(),
  beatIndex: z.number().int(),
  /** What the beat needed, from the search plan. */
  mustShow: z.string(),
  organismNames: z.array(z.string()),
  matches: z.boolean(),
  reason: z.string(),
  /** Why a human rejected the item. A human rejection without a kind was saved before kinds existed, and counts as wrong-subject. */
  kind: RejectionKindSchema.optional(),
  at: z.string(),
});

/** A cutout of the photo that a human rejected in the sticker review. */
export const StickerRejectionSchema = z.object({
  engine: z.string().describe('The cutout engine that made the rejected cutout.'),
  kind: z.enum(['bad-edges', 'missing-part', 'wrong-subject']),
  reason: z.string(),
  runId: z.string(),
  at: z.string(),
});

export type StickerRejection = z.infer<typeof StickerRejectionSchema>;

export const CatalogEntrySchema = z.object({
  key: z.string(),
  /** The candidate as the provider returned it, without the review. */
  candidate: MediaCandidateSchema,
  savedAt: z.string(),
  classification: MediaClassificationSchema.optional(),
  /** A human classification replaces an agent classification. An agent never replaces a human one. */
  classifiedBy: z.enum(['agent', 'human']).optional(),
  verdicts: z.array(MediaVerdictSchema),
  stickerRejections: z.array(StickerRejectionSchema).optional(),
});

export type MediaVerdict = z.infer<typeof MediaVerdictSchema>;
export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;

// Pixabay and Coverr download URLs expire after hours, so their saved candidates are never offered again.
// Their classifications are still used when a search returns them with a fresh URL.
const STABLE_URL_PROVIDERS: ReadonlySet<string> = new Set([MediaProviderName.INaturalist, MediaProviderName.Wikimedia, MediaProviderName.Nasa]);

export function catalogKey(candidate: Pick<MediaCandidate, 'provider' | 'id'>): string {
  return `${candidate.provider}:${candidate.id}`;
}

/** Lowercase, without punctuation, with single spaces. */
function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every spelling that counts as the same name: singular and plural forms, with and without spaces ("clown fish" and "clownfish"). */
function nameKeys(name: string): string[] {
  return nameVariants(normalize(name)).flatMap((variant) => [variant, variant.replace(/ /g, '')]);
}

/** True when the classified organism has one of the names exactly, after spelling differences are removed. */
export function organismMatchesNames(organism: MediaClassification['organism'], names: readonly string[]): boolean {
  if (!organism || names.length === 0) return false;
  const wanted = new Set(names.flatMap(nameKeys));
  return [organism.commonName, organism.scientificName ?? ''].filter(Boolean).some((name) => nameKeys(name).some((key) => wanted.has(key)));
}

/** True when the text contains one of the names as a whole word or phrase. */
function textContainsName(text: string, names: readonly string[]): boolean {
  const haystack = ` ${normalize(text)} `;
  return names.some((name) => normalize(name).length > 2 && haystack.includes(` ${normalize(name)} `));
}

function withoutReview(candidate: MediaCandidate): MediaCandidate {
  const { review: _review, ...rest } = candidate;
  return rest;
}

function humanRejections(entry: CatalogEntry, kind: RejectionKind): MediaVerdict[] {
  return entry.verdicts.filter((v) => v.by === 'human' && !v.matches && (v.kind ?? 'wrong-subject') === kind);
}

/** A human said this item does not show one of these organisms. */
function humanRejectedFor(entry: CatalogEntry, names: readonly string[]): boolean {
  const wanted = new Set(names.flatMap(nameKeys));
  return humanRejections(entry, 'wrong-subject').some((v) => v.organismNames.flatMap(nameKeys).some((key) => wanted.has(key)));
}

/** A human said this item must never be offered again. */
export function isUnusable(entry: CatalogEntry | undefined): boolean {
  return entry ? humanRejections(entry, 'unusable').length > 0 : false;
}

/** A human said this item is accurate but of low quality, so it is offered only after every other candidate. */
export function isLowQuality(entry: CatalogEntry | undefined): boolean {
  return entry ? humanRejections(entry, 'low-quality').length > 0 : false;
}

/** Writes to one file are done one after another within this process. */
const writeQueues = new Map<string, Promise<unknown>>();

/**
 * Everything the reviews have learned about media items: what each one shows, its exact organism, tags,
 * and every agent and human verdict. Stored as one JSON file in the media data folder.
 */
export class MediaCatalog {
  constructor(readonly filePath: string = mediaDataPath('media-catalog.json')) {}

  async entries(): Promise<Map<string, CatalogEntry>> {
    try {
      const list = z.array(CatalogEntrySchema).parse(JSON.parse(await readFile(this.filePath, 'utf8')));
      return new Map(list.map((entry) => [entry.key, entry]));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Map();
      throw error;
    }
  }

  async get(candidate: Pick<MediaCandidate, 'provider' | 'id'>): Promise<CatalogEntry | undefined> {
    return (await this.entries()).get(catalogKey(candidate));
  }

  /**
   * Candidates that a review already classified as one of the organisms, best first: human-confirmed,
   * then agent-confirmed. Items a human rejected for the organism, and items whose URLs expire, are left out.
   */
  async findByOrganism(names: readonly string[]): Promise<MediaCandidate[]> {
    if (names.length === 0) return [];
    const found = [...(await this.entries()).values()].filter(
      (entry) =>
        STABLE_URL_PROVIDERS.has(entry.candidate.provider) &&
        organismMatchesNames(entry.classification?.organism ?? null, names) &&
        !isUnusable(entry) &&
        !humanRejectedFor(entry, names) &&
        !(entry.classification?.problems.length ?? 0),
    );
    const score = (entry: CatalogEntry) =>
      isLowQuality(entry) ? -1 : entry.verdicts.some((v) => v.by === 'human' && v.matches) ? 2 : entry.classifiedBy === 'human' ? 1 : 0;
    return found.sort((a, b) => score(b) - score(a)).map((entry) => entry.candidate);
  }

  /**
   * Candidates whose tags, description or source text contain one of the names. They are not confirmed,
   * so the agent review must check them.
   */
  async findContaining(names: readonly string[]): Promise<MediaCandidate[]> {
    if (names.length === 0) return [];
    return [...(await this.entries()).values()]
      .filter((entry) => STABLE_URL_PROVIDERS.has(entry.candidate.provider) && !isUnusable(entry) && !humanRejectedFor(entry, names))
      .filter((entry) => {
        const c = entry.classification;
        return textContainsName([entry.candidate.description, c?.shows ?? '', ...(c?.tags ?? [])].join(' '), names);
      })
      .map((entry) => entry.candidate);
  }

  /**
   * Returns a reason when the catalog already shows that the candidate is wrong for these organisms:
   * a human rejected it for them, or a review classified it as a different organism.
   */
  knownMismatch(entry: CatalogEntry | undefined, names: readonly string[]): string | undefined {
    if (isUnusable(entry)) return 'A human reviewer marked it unusable.';
    if (!entry || names.length === 0) return undefined;
    if (humanRejectedFor(entry, names)) return 'A human reviewer rejected it for this organism before.';
    const organism = entry.classification?.organism;
    if (!organism || organismMatchesNames(organism, names)) return undefined;
    // An agent classification counts only when it names a scientific name, because a common name alone is often too broad to rule an item out.
    if (entry.classifiedBy === 'human') return `A human reviewer said it shows ${organism.commonName}.`;
    if (organism.scientificName) return `The media review classified it as ${organism.commonName} (${organism.scientificName}).`;
    return undefined;
  }

  /** Saves a classification. An agent classification does not replace a human one. */
  classify(candidate: MediaCandidate, classification: MediaClassification, by: 'agent' | 'human'): Promise<void> {
    return this.update((entries) => {
      const entry = this.entryFor(entries, candidate);
      if (by === 'agent' && entry.classifiedBy === 'human') return;
      entry.classification = classification;
      entry.classifiedBy = by;
    });
  }

  addVerdict(candidate: MediaCandidate, verdict: Omit<MediaVerdict, 'at'>): Promise<void> {
    return this.update((entries) => {
      this.entryFor(entries, candidate).verdicts.push({ ...verdict, at: new Date().toISOString() });
    });
  }

  /** Records that a human rejected a cutout of this photo, so later runs do not cut it out with the same engine again. */
  addStickerRejection(candidate: MediaCandidate, rejection: Omit<StickerRejection, 'at'>): Promise<void> {
    return this.update((entries) => {
      const entry = this.entryFor(entries, candidate);
      entry.stickerRejections = [...(entry.stickerRejections ?? []), { ...rejection, at: new Date().toISOString() }];
    });
  }

  private entryFor(entries: Map<string, CatalogEntry>, candidate: MediaCandidate): CatalogEntry {
    const key = catalogKey(candidate);
    let entry = entries.get(key);
    if (!entry) {
      entry = { key, candidate: withoutReview(candidate), savedAt: new Date().toISOString(), verdicts: [] };
      entries.set(key, entry);
    } else {
      // A newer search result has a fresher download URL.
      entry.candidate = withoutReview(candidate);
    }
    return entry;
  }

  private update(change: (entries: Map<string, CatalogEntry>) => void): Promise<void> {
    const previous = writeQueues.get(this.filePath) ?? Promise.resolve();
    const next = previous.then(async () => {
      const entries = await this.entries();
      change(entries);
      await mkdir(path.dirname(this.filePath), { recursive: true });
      // The rename prevents another reader from seeing a half-written file.
      const temporary = `${this.filePath}.${crypto.randomUUID()}.tmp`;
      await writeFile(temporary, `${JSON.stringify([...entries.values()], null, 2)}\n`);
      await rename(temporary, this.filePath);
    });
    writeQueues.set(this.filePath, next.catch(() => undefined));
    return next;
  }
}
