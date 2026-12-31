import { describe, expect, test } from 'bun:test';
import { VideoConfigSchema } from '../../../../config/video-config';
import { MediaKind } from '../../../../modules/providers/base/types';
import type { FoundMedia, MediaFound, MediaSubject } from '../../../schemas';
import { applyScriptEdit } from '../script-edits';
import {
  applyRejections,
  applyStickerMarks,
  approveRemaining,
  changedPlans,
  choiceId,
  excludedFromRun,
  feedbackFor,
  humanClassification,
  matchCount,
  subjectId,
  subjectsEmptied,
  weakSubjects,
} from './decisions';

function candidate(id: string, matches = true, subjectKey = 'clownfish'): FoundMedia {
  return {
    id,
    subjectKey,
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
      matches,
      reason: 'Looks right.',
      classification: { shows: 'a fish', organism: { commonName: 'clownfish', scientificName: null }, tags: ['reef'], problems: [] },
    },
  };
}

function subject(key: string, count = 1): MediaSubject {
  return { key, queries: [key], organism: key, organismNames: [key], mustShow: `a ${key}`, count };
}

function found(): MediaFound {
  return {
    ctx: { config: VideoConfigSchema.parse({}), topic: 'clownfish', workDir: '/tmp/run' },
    research: { topic: 'clownfish', angle: 'a', facts: [{ claim: 'c', sourceUrls: ['https://example.org'] }], sources: [], visualIdeas: [] },
    script: {
      title: 'Clownfish',
      hook: 'h',
      beats: [
        { narration: 'n0', visual: 'clownfish in anemone' },
        { narration: 'n1', visual: 'coral reef' },
      ],
      description: 'd',
      hashtags: [],
    },
    searchPlan: [
      { beatIndex: 0, subjects: [subject('clownfish')] },
      { beatIndex: 1, subjects: [subject('clownfish'), subject('anemone', 2)] },
    ],
    // The same media item is in both beats, to check that a rejection removes it only from one beat.
    candidates: [
      { beatIndex: 0, items: [candidate('a'), candidate('b')] },
      { beatIndex: 1, items: [candidate('a'), candidate('c', false, 'anemone')] },
    ],
    rejectedMedia: [],
  };
}

describe('media review decisions', () => {
  test('applyRejections removes the item only from the beat it was rejected in', () => {
    const { data, rejected } = applyRejections(found(), [{ id: choiceId(0, 'a'), reason: 'Not a clownfish', actual: 'damselfish' }], 'human');
    expect(data.candidates[0]!.items.map((m) => m.id)).toEqual(['b']);
    expect(data.candidates[1]!.items.map((m) => m.id)).toEqual(['a', 'c']);
    expect(data.rejectedMedia).toEqual([{ candidate: candidate('a'), beatIndex: 0, by: 'human', reason: 'Not a clownfish' }]);
    expect(rejected[0]!.actual).toBe('damselfish');
  });

  test('a rejection kind is kept, sent to the media scout, and decides what this run excludes', () => {
    const { data, rejected } = applyRejections(
      found(),
      [
        { id: choiceId(0, 'a'), reason: 'too far away', kind: 'low-quality' },
        { id: choiceId(0, 'b'), reason: 'fine, but not for this video', kind: 'not-here' },
        { id: choiceId(1, 'c'), reason: 'watermark', kind: 'unusable' },
      ],
      'human',
    );
    expect(data.rejectedMedia.map((r) => r.kind)).toEqual(['low-quality', 'not-here', 'unusable']);
    expect(feedbackFor(data, { rejected }).beats[0]!.reasons).toEqual(['clownfish: [low-quality] too far away', 'clownfish: [not-here] fine, but not for this video']);
    expect([...excludedFromRun(data)]).toEqual(['wikimedia:b', 'wikimedia:c']);
  });

  test('applyRejections throws for an id that is not in the review', () => {
    expect(() => applyRejections(found(), [{ id: choiceId(0, 'zzz'), reason: 'x' }], 'human')).toThrow('0:zzz');
  });

  test('subjectsEmptied names subjects whose last item was rejected', () => {
    const before = found();
    const { data } = applyRejections(
      before,
      ['a', 'b'].map((id) => ({ id: choiceId(0, id), reason: 'wrong' })),
      'human',
    );
    expect(subjectsEmptied(before, data)).toEqual([{ beatIndex: 0, subjectKey: 'clownfish' }]);
  });

  test('approveRemaining marks items as approved by a human and keeps the classification', () => {
    const item = approveRemaining(found()).candidates[0]!.items[0]!;
    expect(item.review?.by).toBe('human');
    expect(item.review?.matches).toBe(true);
    expect(item.review?.classification.tags).toEqual(['reef']);
  });

  test('feedbackFor names the rejected subjects, or every beat when nothing was checked or edited', () => {
    const { data, rejected } = applyRejections(found(), [{ id: choiceId(1, 'c'), reason: 'No anemone', actual: 'sand' }], 'human');
    expect(feedbackFor(data, { rejected, notes: 'more reef' })).toEqual({
      notes: 'more reef',
      beats: [{ beatIndex: 1, reasons: ['anemone: No anemone (it shows sand)'], subjectKeys: ['anemone'] }],
    });
    expect(feedbackFor(found(), { rejected: [], notes: 'all wrong' }).beats.map((b) => b.beatIndex)).toEqual([0, 1]);
    expect(feedbackFor(found(), { rejected: [], rejectedSubjects: [{ key: subjectId(1, 'clownfish'), reason: 'Show an okapi' }] }).beats).toEqual([
      { beatIndex: 1, reasons: ['clownfish: Show an okapi'], subjectKeys: ['clownfish'] },
    ]);
    expect(() => feedbackFor(found(), { rejected: [], rejectedSubjects: [{ key: subjectId(0, 'zebra'), reason: 'x' }] })).toThrow('0:zebra');
  });

  test('feedbackFor searches every subject of a changed beat, and leaves beats with an edited plan to that plan', () => {
    const edited = { beatIndex: 1, subjects: [subject('okapi')] };
    const feedback = feedbackFor(found(), {
      rejected: [],
      rejectedSubjects: [{ key: subjectId(1, 'anemone'), reason: 'x' }],
      changedBeats: [0],
      editedPlans: [edited],
    });
    expect(feedback.beats).toEqual([{ beatIndex: 0, reasons: ['The reviewer changed the script for this beat.'] }]);
    expect(feedback.editedPlans).toEqual([edited]);
  });

  test('changedPlans returns only plans that differ, and rejects repeated subject keys', () => {
    const data = found();
    const okapi = { beatIndex: 0, subjects: [subject('okapi'), subject('zebra')] };
    expect(changedPlans(data, [data.searchPlan[1]!, okapi])).toEqual([okapi]);
    expect(() => changedPlans(data, [{ beatIndex: 0, subjects: [subject('okapi'), subject('okapi')] }])).toThrow('okapi');
    expect(() => changedPlans(data, [{ beatIndex: 5, subjects: [subject('okapi')] }])).toThrow('beat index 5');
  });

  test('applyScriptEdit returns the changed beats and refuses a different number of beats', () => {
    const { script } = found();
    const edited = { ...script, beats: [script.beats[0]!, { narration: 'new', visual: 'coral reef' }] };
    expect(applyScriptEdit(script, edited).changedBeats).toEqual([1]);
    expect(applyScriptEdit(script, undefined)).toEqual({ script, changedBeats: [] });
    expect(() => applyScriptEdit(script, { ...script, beats: [script.beats[0]!] })).toThrow('same number of beats');
  });

  test('humanClassification names the organism the reviewer gave', () => {
    expect(humanClassification(candidate('a'), 'blue damselfish').organism).toEqual({ commonName: 'blue damselfish', scientificName: null });
  });

  test('matchCount counts only matching items of one subject, and weakSubjects uses the count plus the spare number', () => {
    expect(matchCount(found(), 1, 'clownfish')).toBe(1);
    expect(matchCount(found(), 1, 'anemone')).toBe(0);
    expect(weakSubjects(found(), 0)).toEqual([{ beatIndex: 1, subjectKey: 'anemone' }]);
    expect(weakSubjects(found(), 1)).toEqual([
      { beatIndex: 1, subjectKey: 'clownfish' },
      { beatIndex: 1, subjectKey: 'anemone' },
    ]);
  });
});

describe('sticker marks', () => {
  test('applyStickerMarks sets the mark on the marked beat item and returns the change', () => {
    const { data, changed } = applyStickerMarks(found(), [
      { id: choiceId(0, 'b'), marked: true },
      { id: choiceId(0, 'gone'), marked: true },
    ]);
    expect(data.candidates[0]!.items[1]!.review?.classification.sticker?.suitable).toBe(true);
    expect(data.candidates[0]!.items[0]!.review?.classification.sticker).toBeUndefined();
    expect(changed.map((c) => [c.candidate.id, c.classification.sticker?.suitable, c.classification.shows])).toEqual([['b', true, 'a fish']]);
  });

  test('a candidate without a review gets a classification from its description', () => {
    const data = found();
    data.candidates[0]!.items[0] = { ...candidate('a'), review: undefined };
    const { changed } = applyStickerMarks(data, [{ id: choiceId(0, 'a'), marked: false }]);
    expect(changed[0]!.classification).toMatchObject({ shows: 'A photo', sticker: { suitable: false } });
  });
});
