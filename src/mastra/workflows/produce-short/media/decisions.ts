import type { BeatSearchPlan, MediaCandidate, MediaClassification, MediaFeedback, MediaFound, MediaSubject, RejectedMedia, RejectionKind } from '../../../schemas';

/** The id of one candidate in one beat. The same media item can be found for two beats, so the candidate id alone is not enough. */
export function choiceId(beatIndex: number, candidateId: string): string {
  return `${beatIndex}:${candidateId}`;
}

function parseChoiceId(id: string): { beatIndex: number; candidateId: string } | undefined {
  const match = /^(\d+):(.+)$/.exec(id);
  return match ? { beatIndex: Number(match[1]), candidateId: match[2]! } : undefined;
}

export interface Rejection {
  id: string;
  reason: string;
  /** What the media actually shows, for example the exact animal, when the reviewer knows it. */
  actual?: string;
  kind?: RejectionKind;
}

export interface AppliedRejection extends RejectedMedia {
  actual?: string;
}

/**
 * Removes the rejected candidates from their beats and adds them to rejectedMedia.
 * Throws when an id does not name a candidate of the input, so that a wrong form is reported instead of ignored.
 */
export function applyRejections(
  data: MediaFound,
  rejections: readonly Rejection[],
  by: 'agent' | 'human',
): { data: MediaFound; rejected: AppliedRejection[] } {
  const rejected: AppliedRejection[] = [];
  const unknown: string[] = [];
  const removed = new Set<string>();
  for (const rejection of rejections) {
    const parsed = parseChoiceId(rejection.id);
    const candidate = parsed && data.candidates.find((c) => c.beatIndex === parsed.beatIndex)?.items.find((m) => m.id === parsed.candidateId);
    if (!parsed || !candidate) {
      unknown.push(rejection.id);
      continue;
    }
    if (removed.has(rejection.id)) continue;
    removed.add(rejection.id);
    rejected.push({
      candidate,
      beatIndex: parsed.beatIndex,
      by,
      reason: rejection.reason,
      ...(rejection.kind ? { kind: rejection.kind } : {}),
      ...(rejection.actual ? { actual: rejection.actual } : {}),
    });
  }
  if (unknown.length) throw new Error(`These rejected items are not in the review: ${unknown.join(', ')}`);
  return {
    data: {
      ...data,
      candidates: data.candidates.map((c) => ({ ...c, items: c.items.filter((m) => !removed.has(choiceId(c.beatIndex, m.id))) })),
      rejectedMedia: [...data.rejectedMedia, ...rejected.map(({ actual: _actual, ...r }) => r)],
    },
    rejected,
  };
}

/** Throws when a plan has two subjects with the same key, because items are linked to their subject by the key. */
export function checkSubjectKeys(plan: BeatSearchPlan): void {
  const keys = plan.subjects.map((s) => s.key);
  const repeated = keys.filter((key, i) => keys.indexOf(key) !== i);
  if (repeated.length) throw new Error(`Beat ${plan.beatIndex + 1} has more than one subject with the key "${repeated[0]}". Each subject needs its own key.`);
}

/** The id of one subject of one beat, used as the group key on the review page. */
export function subjectId(beatIndex: number, subjectKey: string): string {
  return `${beatIndex}:${subjectKey}`;
}

export function findSubject(data: MediaFound, beatIndex: number, subjectKey: string): MediaSubject | undefined {
  return data.searchPlan.find((p) => p.beatIndex === beatIndex)?.subjects.find((s) => s.key === subjectKey);
}

function itemsOf(data: MediaFound, beatIndex: number, subjectKey: string) {
  return data.candidates.find((c) => c.beatIndex === beatIndex)?.items.filter((m) => m.subjectKey === subjectKey) ?? [];
}

/** Subjects that had candidates in `before` and have none in `after`. */
export function subjectsEmptied(before: MediaFound, after: MediaFound): { beatIndex: number; subjectKey: string }[] {
  return before.searchPlan.flatMap((plan) =>
    plan.subjects
      .filter((s) => itemsOf(before, plan.beatIndex, s.key).length > 0 && itemsOf(after, plan.beatIndex, s.key).length === 0)
      .map((s) => ({ beatIndex: plan.beatIndex, subjectKey: s.key })),
  );
}

const UNKNOWN_CLASSIFICATION = (m: MediaCandidate): MediaClassification => ({ shows: m.description, organism: null, tags: [], problems: [] });

/** Marks every remaining candidate as approved by the human reviewer. The agent's classification is kept. */
export function approveRemaining(data: MediaFound): MediaFound {
  return {
    ...data,
    candidates: data.candidates.map((c) => ({
      ...c,
      items: c.items.map((m) => ({
        ...m,
        review: { by: 'human' as const, matches: true, reason: 'Approved by the human reviewer.', classification: m.review?.classification ?? UNKNOWN_CLASSIFICATION(m) },
      })),
    })),
  };
}

/** The classification a human gave by naming what the media actually shows. Tags and problems from the agent are kept. */
export function humanClassification(candidate: MediaCandidate, actual: string): MediaClassification {
  const previous = candidate.review?.classification ?? UNKNOWN_CLASSIFICATION(candidate);
  return { ...previous, shows: actual, organism: { commonName: actual, scientificName: null } };
}

/** A subject the reviewer rejected as a whole. `key` is the subject id from `subjectId`. */
export interface SubjectRejection {
  key: string;
  reason: string;
}

export interface FeedbackInput {
  rejected: readonly AppliedRejection[];
  notes?: string;
  rejectedSubjects?: readonly SubjectRejection[];
  /** Beats whose script text the reviewer changed. Every subject of these beats is searched again. */
  changedBeats?: readonly number[];
  /** Search plans the reviewer wrote. These beats are searched with these plans and are not sent to the media scout. */
  editedPlans?: readonly BeatSearchPlan[];
}

/** A rejection as one line for the media scout, for example "okapi: [low-quality] too far away (it shows a zebra)". */
export function reasonText(r: RejectedMedia, actual?: string): string {
  return `${r.candidate.subjectKey}: ${r.kind ? `[${r.kind}] ` : ''}${r.reason}${actual ? ` (it shows ${actual})` : ''}`;
}

/** Catalog keys that no subject of this run may be found for again: items rejected as unusable or as not wanted in this run. */
export function excludedFromRun(data: MediaFound): Set<string> {
  return new Set(data.rejectedMedia.filter((r) => r.kind === 'unusable' || r.kind === 'not-here').map((r) => `${r.candidate.provider}:${r.candidate.id}`));
}

/**
 * The beats and subjects to search again after a human rejection, with the reasons for each beat.
 * When the reviewer rejected without checking anything and without editing the script or the plan, every beat is searched again.
 */
export function feedbackFor(data: MediaFound, input: FeedbackInput): MediaFeedback {
  const { rejected, notes, rejectedSubjects = [], changedBeats = [], editedPlans = [] } = input;
  const beats = new Map<number, { reasons: string[]; subjectKeys: Set<string> | 'all' }>();
  const add = (beatIndex: number, text: string, subjectKey?: string) => {
    const entry = beats.get(beatIndex) ?? { reasons: [], subjectKeys: new Set<string>() };
    if (!entry.reasons.includes(text)) entry.reasons.push(text);
    if (subjectKey === undefined) entry.subjectKeys = 'all';
    else if (entry.subjectKeys !== 'all') entry.subjectKeys.add(subjectKey);
    beats.set(beatIndex, entry);
  };
  for (const rejection of rejectedSubjects) {
    const match = /^(\d+):(.+)$/.exec(rejection.key);
    const beatIndex = Number(match?.[1]);
    const subjectKey = match?.[2] ?? '';
    if (!match || !findSubject(data, beatIndex, subjectKey)) throw new Error(`The rejected subject "${rejection.key}" is not in the search plan.`);
    add(beatIndex, `${subjectKey}: ${rejection.reason}`, subjectKey);
  }
  for (const r of rejected) add(r.beatIndex, reasonText(r, r.actual), r.candidate.subjectKey);
  for (const beatIndex of changedBeats) add(beatIndex, 'The reviewer changed the script for this beat.');

  if (beats.size === 0 && editedPlans.length === 0) {
    return { notes, beats: data.script.beats.map((_, beatIndex) => ({ beatIndex, reasons: [] })) };
  }
  // A plan the reviewer wrote replaces the media scout's plan for that beat.
  for (const plan of editedPlans) beats.delete(plan.beatIndex);
  return {
    notes,
    beats: [...beats]
      .sort(([a], [b]) => a - b)
      .map(([beatIndex, { reasons, subjectKeys }]) => ({ beatIndex, reasons, ...(subjectKeys === 'all' ? {} : { subjectKeys: [...subjectKeys] }) })),
    ...(editedPlans.length ? { editedPlans: [...editedPlans] } : {}),
  };
}

/**
 * Returns the plans in `edited` that differ from the current plan of their beat.
 * Throws when a plan names a beat that is not in the script, or has two subjects with the same key.
 */
export function changedPlans(data: MediaFound, edited: readonly BeatSearchPlan[]): BeatSearchPlan[] {
  const seen = new Set<number>();
  for (const plan of edited) {
    if (!data.script.beats[plan.beatIndex]) throw new Error(`The edited search plan names beat index ${plan.beatIndex}, which is not in the script.`);
    if (seen.has(plan.beatIndex)) throw new Error(`The edited search plan has beat index ${plan.beatIndex} more than once.`);
    seen.add(plan.beatIndex);
    checkSubjectKeys(plan);
  }
  return edited.filter((plan) => JSON.stringify(plan) !== JSON.stringify(data.searchPlan.find((p) => p.beatIndex === plan.beatIndex)));
}

/** Number of candidates of one subject that a review said match. */
export function matchCount(data: MediaFound, beatIndex: number, subjectKey: string): number {
  return itemsOf(data, beatIndex, subjectKey).filter((m) => m.review?.matches).length;
}

/** Subjects with fewer matching candidates than their count plus `spare`. */
export function weakSubjects(data: MediaFound, spare: number): { beatIndex: number; subjectKey: string }[] {
  return data.searchPlan.flatMap((plan) =>
    plan.subjects
      .filter((s) => matchCount(data, plan.beatIndex, s.key) < s.count + spare)
      .map((s) => ({ beatIndex: plan.beatIndex, subjectKey: s.key })),
  );
}

/** Recent reasons why candidates of one subject were rejected, without repeats, to send to the media scout. */
export function rejectionReasons(data: MediaFound, beatIndex: number, subjectKey: string, limit = 6): string[] {
  const reasons = data.rejectedMedia.filter((r) => r.beatIndex === beatIndex && r.candidate.subjectKey === subjectKey).map((r) => reasonText(r));
  return [...new Set(reasons)].slice(-limit);
}

/** One "Good sticker" box the reviewer changed. `id` is the choice id from `choiceId`. */
export interface StickerMark {
  id: string;
  marked: boolean;
}

/**
 * Sets the sticker mark of each candidate the reviewer changed, in the agent's classification of the candidate.
 * Returns the new data and the candidates with their new classification, to save to the media catalog as human classifications.
 * Marks on candidates that are not in the data, for example rejected ones, are ignored.
 */
export function applyStickerMarks(
  data: MediaFound,
  marks: readonly StickerMark[],
): { data: MediaFound; changed: { candidate: MediaCandidate; classification: MediaClassification }[] } {
  const byId = new Map(marks.map((m) => [m.id, m.marked]));
  const changed: { candidate: MediaCandidate; classification: MediaClassification }[] = [];
  const candidates = data.candidates.map((c) => ({
    ...c,
    items: c.items.map((m) => {
      const marked = byId.get(choiceId(c.beatIndex, m.id));
      if (marked === undefined) return m;
      const previous = m.review?.classification ?? UNKNOWN_CLASSIFICATION(m);
      const classification: MediaClassification = {
        ...previous,
        sticker: { suitable: marked, reason: marked ? 'The human reviewer marked it as a good sticker.' : 'The human reviewer marked it as not a good sticker.' },
      };
      changed.push({ candidate: m, classification });
      return { ...m, review: { by: m.review?.by ?? ('human' as const), matches: m.review?.matches ?? true, reason: m.review?.reason ?? 'Marked by the human reviewer.', classification } };
    }),
  }));
  return { data: { ...data, candidates }, changed };
}
