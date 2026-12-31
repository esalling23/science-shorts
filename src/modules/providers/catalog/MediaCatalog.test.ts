import { describe, expect, test } from 'bun:test';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { MediaCandidate, MediaClassification } from '../../../mastra/schemas';
import { MediaKind } from '../base/types';
import { catalogKey, isLowQuality, MediaCatalog, organismMatchesNames } from './MediaCatalog';

function candidate(id: string, provider: MediaCandidate['provider'] = 'wikimedia', description = 'A photo'): MediaCandidate {
  return {
    id,
    provider,
    kind: MediaKind.Image,
    url: `https://example.org/${id}.jpg`,
    pageUrl: `https://example.org/${id}`,
    width: 1000,
    height: 1500,
    description,
    attribution: 'Someone',
    license: 'CC BY 4.0',
    licenseId: 'cc-by',
  };
}

const classified = (commonName: string, scientificName: string | null = null): MediaClassification => ({
  shows: commonName,
  organism: { commonName, scientificName },
  tags: [],
  problems: [],
});

const CLOWNFISH = ['clownfish', 'ocellaris clownfish', 'amphiprion ocellaris'];
const verdict = (matches: boolean) => ({ by: 'human' as const, runId: 'run', beatIndex: 0, mustShow: 'a clownfish', organismNames: CLOWNFISH, matches, reason: 'r' });

async function newCatalog() {
  return new MediaCatalog(path.join(await mkdtemp(path.join(tmpdir(), 'catalog-')), 'media-catalog.json'));
}

describe('organismMatchesNames', () => {
  test('matches exact names after plural, space and case differences', () => {
    expect(organismMatchesNames({ commonName: 'Clown fish', scientificName: null }, CLOWNFISH)).toBe(true);
    expect(organismMatchesNames({ commonName: 'clownfishes', scientificName: null }, CLOWNFISH)).toBe(true);
    expect(organismMatchesNames({ commonName: 'fish', scientificName: 'Amphiprion ocellaris' }, CLOWNFISH)).toBe(true);
  });

  test('does not match a related organism', () => {
    expect(organismMatchesNames({ commonName: 'blue damselfish', scientificName: 'Chrysiptera cyanea' }, CLOWNFISH)).toBe(false);
    expect(organismMatchesNames({ commonName: 'fish', scientificName: null }, CLOWNFISH)).toBe(false);
  });
});

describe('MediaCatalog', () => {
  test('findByOrganism returns stable-URL items classified as the organism, human-confirmed first', async () => {
    const catalog = await newCatalog();
    const agentOnly = candidate('a');
    const confirmed = candidate('b');
    await catalog.classify(agentOnly, classified('ocellaris clownfish', 'Amphiprion ocellaris'), 'agent');
    await catalog.classify(confirmed, classified('clownfish'), 'agent');
    await catalog.addVerdict(confirmed, verdict(true));
    await catalog.classify(candidate('c', 'pixabay'), classified('clownfish'), 'agent');
    await catalog.classify(candidate('d'), classified('blue damselfish', 'Chrysiptera cyanea'), 'agent');

    expect((await catalog.findByOrganism(CLOWNFISH)).map((c) => c.id)).toEqual(['b', 'a']);
  });

  test('a human rejection excludes the item for that organism', async () => {
    const catalog = await newCatalog();
    const item = candidate('a');
    await catalog.classify(item, classified('clownfish'), 'agent');
    await catalog.addVerdict(item, verdict(false));

    expect(await catalog.findByOrganism(CLOWNFISH)).toEqual([]);
    expect(catalog.knownMismatch(await catalog.get(item), CLOWNFISH)).toContain('rejected');
    expect(catalog.knownMismatch(await catalog.get(item), ['sea anemone'])).toBeUndefined();
  });

  test('knownMismatch uses an agent classification only when it has a scientific name', async () => {
    const catalog = await newCatalog();
    const vague = candidate('a');
    const exact = candidate('b');
    await catalog.classify(vague, classified('damselfish'), 'agent');
    await catalog.classify(exact, classified('blue damselfish', 'Chrysiptera cyanea'), 'agent');

    expect(catalog.knownMismatch(await catalog.get(vague), CLOWNFISH)).toBeUndefined();
    expect(catalog.knownMismatch(await catalog.get(exact), CLOWNFISH)).toContain('Chrysiptera cyanea');
  });

  test('an agent classification does not replace a human one', async () => {
    const catalog = await newCatalog();
    const item = candidate('a');
    await catalog.classify(item, classified('goldfish'), 'human');
    await catalog.classify(item, classified('clownfish'), 'agent');

    const entry = await catalog.get(item);
    expect(entry?.classification?.organism?.commonName).toBe('goldfish');
    expect(catalog.knownMismatch(entry, CLOWNFISH)).toContain('goldfish');
  });

  test('an unusable item is never offered again, for any organism', async () => {
    const catalog = await newCatalog();
    const item = candidate('a', 'wikimedia', 'Clownfish in an anemone');
    await catalog.classify(item, classified('clownfish'), 'agent');
    await catalog.addVerdict(item, { ...verdict(false), kind: 'unusable' });

    expect(await catalog.findByOrganism(CLOWNFISH)).toEqual([]);
    expect(await catalog.findContaining(['clownfish'])).toEqual([]);
    expect(catalog.knownMismatch(await catalog.get(item), [])).toContain('unusable');
    expect(catalog.knownMismatch(await catalog.get(item), ['sea anemone'])).toContain('unusable');
  });

  test('a low-quality item is still offered for the organism, after the others', async () => {
    const catalog = await newCatalog();
    const blurry = candidate('a');
    await catalog.classify(blurry, classified('clownfish'), 'agent');
    await catalog.addVerdict(blurry, { ...verdict(false), kind: 'low-quality' });
    await catalog.classify(candidate('b'), classified('clownfish'), 'agent');

    expect((await catalog.findByOrganism(CLOWNFISH)).map((c) => c.id)).toEqual(['b', 'a']);
    expect(catalog.knownMismatch(await catalog.get(blurry), CLOWNFISH)).toBeUndefined();
    expect(isLowQuality(await catalog.get(blurry))).toBe(true);
  });

  test('a not-here rejection does not exclude the item in later runs', async () => {
    const catalog = await newCatalog();
    const item = candidate('a');
    await catalog.classify(item, classified('clownfish'), 'agent');
    await catalog.addVerdict(item, { ...verdict(false), kind: 'not-here' });

    expect((await catalog.findByOrganism(CLOWNFISH)).map((c) => c.id)).toEqual(['a']);
    expect(catalog.knownMismatch(await catalog.get(item), CLOWNFISH)).toBeUndefined();
  });

  test('findContaining matches whole words in the source text', async () => {
    const catalog = await newCatalog();
    await catalog.addVerdict(candidate('a', 'wikimedia', 'Clownfish in an anemone'), { ...verdict(true), by: 'agent' });
    await catalog.addVerdict(candidate('b', 'wikimedia', 'Clownfishery report'), { ...verdict(true), by: 'agent' });

    expect((await catalog.findContaining(['clownfish'])).map((c) => c.id)).toEqual(['a']);
  });

  test('writes that run at the same time are all saved', async () => {
    const catalog = await newCatalog();
    await Promise.all(Array.from({ length: 20 }, (_, i) => catalog.classify(candidate(`m${i}`), classified('clownfish'), 'agent')));
    const entries = await catalog.entries();
    expect(entries.size).toBe(20);
    expect(entries.has(catalogKey(candidate('m7')))).toBe(true);
  });
});

describe('sticker rejections', () => {
  test('addStickerRejection appends each rejection with a time', async () => {
    const catalog = await newCatalog();
    const photo = candidate('s1');
    await catalog.addStickerRejection(photo, { engine: 'apple-vision', kind: 'bad-edges', reason: 'Fur cut away', runId: 'run' });
    await catalog.addStickerRejection(photo, { engine: 'apple-vision', kind: 'wrong-subject', reason: 'Cut out the rock', runId: 'run' });
    const entry = await catalog.get(photo);
    expect(entry?.stickerRejections?.map((r) => [r.kind, r.reason])).toEqual([
      ['bad-edges', 'Fur cut away'],
      ['wrong-subject', 'Cut out the rock'],
    ]);
    expect(entry?.stickerRejections?.[0]?.at).toBeString();
  });
});
