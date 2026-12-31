import { describe, expect, test } from 'bun:test';
import { VideoConfigSchema } from '../../../../config/video-config';
import { MediaKind } from '../../../../modules/providers/base/types';
import { SceneSchema } from '../../../../modules/scenes/schema';
import type { FoundMedia, MediaCandidate, Script, Shot } from '../../../schemas';
import { isMarkedSticker, stickerTags } from '../steps/6d-stickers';
import type { SceneItem } from './build';
import { candidateIdsOf, sceneStarts } from './build';
import { changedScenes, sceneFeedbackFrom, scenesToRewrite } from './decisions';
import { defaultScene, normalizeScenes, sceneIdFor, sceneWriterPrompt } from './write';

function candidate(id: string, sticker?: boolean): FoundMedia {
  return {
    id,
    subjectKey: 'otter',
    provider: 'wikimedia',
    kind: MediaKind.Image,
    url: `https://example.org/${id}.jpg`,
    pageUrl: `https://example.org/${id}`,
    width: 1000,
    height: 1500,
    description: 'A photo',
    attribution: 'Someone',
    license: 'CC BY 4.0',
    licenseId: 'cc-by',
    review: {
      by: 'agent',
      matches: true,
      reason: 'r',
      classification: {
        shows: 'an otter',
        organism: { commonName: 'Sea Otter', scientificName: 'Enhydra lutris' },
        tags: ['Otter', 'kelp'],
        problems: [],
        ...(sticker === undefined ? {} : { sticker: { suitable: sticker, reason: 'r' } }),
      },
    },
  };
}

const shots: Shot[] = [
  { beatIndex: 0, candidateId: 'a', durationSeconds: 4, motion: 'zoom-in', caption: 'Otters hold hands' },
  { beatIndex: 1, candidateId: 'b', durationSeconds: 3, motion: 'none', caption: '' },
];
const script: Script = { title: 'Otters', hook: 'h', beats: [{ narration: 'Otters hold hands.', visual: 'v' }, { narration: 'They sleep.', visual: 'v' }], description: 'd', hashtags: [] };
const config = VideoConfigSchema.parse({});

function item(shotIndex: number): SceneItem {
  return { sceneId: sceneIdFor(shotIndex), scene: defaultScene(shots[shotIndex]!, shotIndex), mltPath: null, previewMltPath: null, previewPath: null, sheetPath: null, checks: [], agentNotes: [] };
}

describe('stickers', () => {
  test('a human mark in the catalog replaces the agent mark', () => {
    const entry = { classifiedBy: 'human', classification: { shows: 's', organism: null, tags: [], problems: [], sticker: { suitable: false, reason: 'r' } } };
    expect(isMarkedSticker(candidate('a', true), entry as never)).toBe(false);
    expect(isMarkedSticker(candidate('a', true), undefined)).toBe(true);
    expect(isMarkedSticker(candidate('a'), undefined)).toBe(false);
  });

  test('sticker tags are the lower-case tags and organism names without repeats', () => {
    expect(stickerTags(candidate('a') as MediaCandidate)).toEqual(['otter', 'kelp', 'sea otter', 'enhydra lutris']);
  });
});

describe('scene writing', () => {
  test('the default scene is the shot media with its motion and caption', () => {
    const scene = defaultScene(shots[0]!, 0);
    expect(scene.background).toMatchObject({ type: 'media', candidateId: 'a', motion: 'zoom-in' });
    expect(scene.layers.map((l) => [l.id, l.text, l.endSeconds])).toEqual([['s1-caption', 'Otters hold hands', 4]]);
    expect(defaultScene(shots[1]!, 1).layers).toEqual([]);
  });

  test('normalizeScenes fills missing scenes, forces the shot length and makes layer ids unique', () => {
    const written = SceneSchema.parse({
      shotIndex: 0,
      durationSeconds: 9,
      background: { type: 'color', color: '#000000' },
      layers: [
        { id: 'otter', type: 'text', text: 'Hi', startSeconds: 0, endSeconds: 8 },
        { id: 'late', type: 'text', text: 'Late', startSeconds: 5, endSeconds: 6 },
      ],
    });
    const used = new Set(['otter']);
    const result = normalizeScenes([written], shots, [0, 1], used);
    expect(result.get(0)!.durationSeconds).toBe(4);
    expect(result.get(0)!.layers.map((l) => [l.id, l.endSeconds])).toEqual([['otter-2', 4]]);
    expect(result.get(1)).toEqual(defaultScene(shots[1]!, 1));
  });

  test('the prompt lists the limits, the shots with narration, and the revision reasons', () => {
    const prompt = sceneWriterPrompt({
      script,
      shots,
      candidates: [{ beatIndex: 0, items: [candidate('a')] }],
      stickers: [],
      config,
      libraryDir: '/lib',
      shotIndexes: [1],
      revision: { previous: new Map([[1, defaultScene(shots[1]!, 1)]]), reasons: new Map([[1, 'Too plain']]), notes: 'More fun' },
    });
    expect(prompt).toContain(`at most ${config.scenes.maxTextWords} words`);
    expect(prompt).toContain('"narration": "They sleep."');
    expect(prompt).not.toContain('Otters hold hands.');
    expect(prompt).toContain('Shot 1: Too plain');
    expect(prompt).toContain('Reviewer notes: More fun');
    expect(prompt).toContain('/lib');
  });
});

describe('scene building helpers', () => {
  test('candidateIdsOf lists the background and layer candidates once', () => {
    const scene = SceneSchema.parse({ shotIndex: 0, durationSeconds: 2, background: { type: 'media', candidateId: 'a' }, layers: [{ id: 'x', type: 'image', candidateId: 'a', startSeconds: 0, endSeconds: 1 }, { id: 'y', type: 'video', candidateId: 'b', startSeconds: 0, endSeconds: 1 }] });
    expect(candidateIdsOf(scene)).toEqual(['a', 'b']);
  });

  test('sceneStarts adds up the scene lengths', () => {
    expect(sceneStarts([defaultScene(shots[0]!, 0), defaultScene(shots[1]!, 1)])).toEqual([0, 4]);
  });
});

describe('scene review decisions', () => {
  const pkg = { scenes: { items: [item(0), item(1)], totalCheck: null } };

  test('notes alone rewrite every scene, rejections rewrite only the rejected ones, and edits rewrite none', () => {
    expect(scenesToRewrite(pkg.scenes.items, { rejected: [], edited: [] })).toEqual(['scene-01', 'scene-02']);
    expect(scenesToRewrite(pkg.scenes.items, { rejected: [{ sceneId: 'scene-02', reason: 'r' }], edited: ['scene-01'] })).toEqual(['scene-02']);
    expect(scenesToRewrite(pkg.scenes.items, { rejected: [], edited: ['scene-01'] })).toEqual([]);
  });

  test('only scenes that differ count as changed', () => {
    const same = pkg.scenes.items.map((i) => ({ sceneId: i.sceneId, scene: i.scene }));
    expect(changedScenes(pkg.scenes.items, { scenes: same })).toEqual([]);
    expect(() => changedScenes(pkg.scenes.items, { scenes: [{ sceneId: 'scene-09', scene: item(0).scene }] })).toThrow('scene-09');
  });

  test('sceneFeedbackFrom replaces the edited scene but keeps its shot index', () => {
    const edited = { ...item(0).scene, shotIndex: 5, layers: [] };
    const result = sceneFeedbackFrom(pkg, 'n', { scenes: [{ sceneId: 'scene-01', scene: edited }], rejectedScenes: [{ id: 'scene-02', reason: 'Dull' }] });
    expect(result.scenes.items[0]!.scene.layers).toEqual([]);
    expect(result.scenes.items[0]!.scene.shotIndex).toBe(0);
    expect(result.sceneFeedback).toEqual({ notes: 'n', rejected: [{ sceneId: 'scene-02', reason: 'Dull' }], edited: ['scene-01'] });
    expect(() => sceneFeedbackFrom(pkg, undefined, { rejectedScenes: [{ id: 'nope', reason: 'r' }] })).toThrow('nope');
  });
});
