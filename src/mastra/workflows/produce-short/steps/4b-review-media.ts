/* ------------------------------------------------------------------ */
/* 4b. Media review: agent check, human approval, search again         */
/* ------------------------------------------------------------------ */
import type { Mastra } from '@mastra/core/mastra';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { catalogKey, MediaCatalog } from '../../../../modules/providers/catalog';
import { MediaKind } from '../../../../modules/providers/base/types';
import { ChoiceRejectionSchema, createReviewStep, GroupRejectionSchema, MarkChangeSchema, type ReviewChoices } from '../../../review/create-review-step';
import {
  type BeatSearchPlan,
  BeatSearchPlanSchema,
  type FoundMedia,
  type MediaCandidate,
  type MediaFound,
  MediaFoundSchema,
  type RejectedMedia,
  REJECTION_KIND_LABELS,
  RejectionKindSchema,
} from '../../../schemas';
import { applyScriptEdit, ScriptEditSchema } from '../script-edits';
import { reviewSubjectCandidates } from '../media/agent-review';
import { previewFor } from '../media/previews';
import {
  type AppliedRejection,
  applyRejections,
  applyStickerMarks,
  approveRemaining,
  changedPlans,
  choiceId,
  excludedFromRun,
  feedbackFor,
  findSubject,
  humanClassification,
  rejectionReasons,
  subjectId,
  subjectsEmptied,
  weakSubjects,
} from '../media/decisions';
import { type BeatToPlan, createMediaSearcher, planSearch, searchBeat } from '../media/search';

/* Searching again ---------------------------------------------------- */

/** A beat to plan and search again. Without `subjectKeys`, every subject of the beat is searched again. */
interface BeatToSearch extends BeatToPlan {
  subjectKeys?: string[];
}

/**
 * Writes new search plans for some beats, or uses the plans the reviewer wrote, and adds the new results to those beats.
 * A subject is searched when it is requested, new, or changed. Items of a changed subject lose their review, so the agent checks them again.
 * Items of a subject the new plan does not have are removed. Candidates already in the beat, and candidates rejected for the same subject, are not found again.
 */
async function searchAgain(mastra: Mastra, data: MediaFound, beats: BeatToSearch[], notes?: string, editedPlans: readonly BeatSearchPlan[] = []): Promise<MediaFound> {
  const toPlan = beats.filter((b) => !editedPlans.some((p) => p.beatIndex === b.beatIndex));
  if (toPlan.length === 0 && editedPlans.length === 0) return data;
  const planned = toPlan.length ? await planSearch(mastra, data.script, toPlan, { notes, previous: data.searchPlan }) : [];
  const plans = [...planned, ...editedPlans];
  const searcher = createMediaSearcher(data.ctx.config);
  const runExcluded = excludedFromRun(data);
  const found = await Promise.all(
    plans.map(async (plan) => {
      const previous = data.searchPlan.find((p) => p.beatIndex === plan.beatIndex);
      // The reviewer's own plan searches only the subjects it adds or changes.
      const requested = editedPlans.includes(plan) ? [] : toPlan.find((b) => b.beatIndex === plan.beatIndex)?.subjectKeys;
      const changed = new Set(
        plan.subjects.filter((s) => JSON.stringify(s) !== JSON.stringify(previous?.subjects.find((p) => p.key === s.key))).map((s) => s.key),
      );
      const toSearch = new Set(plan.subjects.filter((s) => !requested || requested.includes(s.key) || changed.has(s.key)).map((s) => s.key));

      const before = data.candidates.find((c) => c.beatIndex === plan.beatIndex)?.items ?? [];
      const kept: FoundMedia[] = before
        .filter((m) => plan.subjects.some((s) => s.key === m.subjectKey))
        .map((m) => (changed.has(m.subjectKey) ? { ...m, review: undefined } : m));
      if (kept.length < before.length) console.info(`Beat ${plan.beatIndex}: removed ${before.length - kept.length} items of subjects the new plan does not have`);
      const rejectedFor = (subjectKey: string) =>
        data.rejectedMedia.filter((r) => r.beatIndex === plan.beatIndex && r.candidate.subjectKey === subjectKey).map((r) => catalogKey(r.candidate));
      const exclude = (subjectKey: string) => new Set([...before.map(catalogKey), ...rejectedFor(subjectKey), ...runExcluded]);
      return { beatIndex: plan.beatIndex, items: [...kept, ...(await searchBeat(searcher, plan, exclude, toSearch))] };
    }),
  );
  const replaced = new Set(plans.map((p) => p.beatIndex));
  return {
    ...data,
    searchPlan: [...data.searchPlan.filter((p) => !replaced.has(p.beatIndex)), ...plans].sort((a, b) => a.beatIndex - b.beatIndex),
    candidates: [...data.candidates.filter((c) => !replaced.has(c.beatIndex)), ...found].sort((a, b) => a.beatIndex - b.beatIndex),
  };
}

/* Agent review ------------------------------------------------------- */

/**
 * Sends every candidate without a review to the media reviewer agent, saves each classification and verdict
 * to the media catalog, and moves the candidates that do not match to rejectedMedia.
 */
async function reviewNewCandidates(mastra: Mastra, runId: string, catalog: MediaCatalog, data: MediaFound): Promise<MediaFound> {
  const rejected: RejectedMedia[] = [];
  const reviewSubject = async (beatIndex: number, subjectKey: string, items: FoundMedia[]): Promise<FoundMedia[]> => {
    const plan = data.searchPlan.find((p) => p.beatIndex === beatIndex);
    const subject = findSubject(data, beatIndex, subjectKey);
    const pending = items.filter((m) => !m.review);
    if (!plan || !subject || pending.length === 0) return items;

    let verdicts: Awaited<ReturnType<typeof reviewSubjectCandidates>>;
    try {
      verdicts = await reviewSubjectCandidates(mastra, data.script, plan, subject, pending);
    } catch (error) {
      // The items stay without a review, so the next round tries again and the human review marks them as not checked.
      console.warn(`The media review of beat ${beatIndex}, subject ${subjectKey} failed: ${(error as Error).message}`);
      return items;
    }

    const kept: FoundMedia[] = [];
    for (const item of items) {
      const verdict = verdicts.get(item.id);
      if (!verdict) {
        kept.push(item);
        continue;
      }
      if ('failed' in verdict) {
        rejected.push({ candidate: item, beatIndex, by: 'agent', reason: verdict.failed });
        continue;
      }
      await catalog.classify(item, verdict.classification, 'agent');
      await catalog.addVerdict(item, {
        by: 'agent',
        runId,
        beatIndex,
        mustShow: subject.mustShow,
        organismNames: subject.organismNames,
        matches: verdict.matches,
        reason: verdict.reason,
      });
      const reviewed = { ...item, review: verdict };
      if (verdict.matches) kept.push(reviewed);
      else rejected.push({ candidate: reviewed, beatIndex, by: 'agent', reason: verdict.reason });
    }
    return kept;
  };

  const candidates = await Promise.all(
    data.candidates.map(async (group) => {
      const keys = [...new Set(group.items.map((m) => m.subjectKey))];
      const reviewed = await Promise.all(keys.map((key) => reviewSubject(group.beatIndex, key, group.items.filter((m) => m.subjectKey === key))));
      // The items are put back in their original order.
      const byId = new Map(reviewed.flat().map((m) => [m.id, m]));
      return { ...group, items: group.items.flatMap((m) => byId.get(m.id) ?? []) };
    }),
  );
  return { ...data, candidates, rejectedMedia: [...data.rejectedMedia, ...rejected] };
}

export const agentReviewMedia = createStep({
  id: 'agent-review-media',
  description:
    'Checks that each media candidate shows the exact organism and content of its subject, saves what it learns to the media catalog, and searches again for subjects with too few matches.',
  inputSchema: MediaFoundSchema,
  outputSchema: MediaFoundSchema,
  execute: async ({ inputData, mastra, runId }) => {
    const { spareMatchesPerSubject, maxSearchRounds } = inputData.ctx.config.media;
    const catalog = new MediaCatalog();
    // The feedback from the last human review was answered by reviseMedia, so it is cleared here.
    let data: MediaFound = { ...inputData, mediaFeedback: undefined };
    for (let round = 0; ; round++) {
      data = await reviewNewCandidates(mastra, runId, catalog, data);
      const weak = weakSubjects(data, spareMatchesPerSubject);
      if (weak.length === 0 || round >= maxSearchRounds) break;
      console.info(`Media review round ${round + 1}: searching again for ${weak.map((w) => `beat ${w.beatIndex} ${w.subjectKey}`).join(', ')}`);
      const beats = new Map<number, BeatToSearch & { reasons: string[]; subjectKeys: string[] }>();
      for (const { beatIndex, subjectKey } of weak) {
        const entry = beats.get(beatIndex) ?? { beatIndex, reasons: [], subjectKeys: [] };
        const reasons = rejectionReasons(data, beatIndex, subjectKey);
        entry.reasons.push(...(reasons.length ? reasons : [`${subjectKey}: The search found too few matching media.`]));
        entry.subjectKeys.push(subjectKey);
        beats.set(beatIndex, entry);
      }
      data = await searchAgain(mastra, data, [...beats.values()]);
    }
    return data;
  },
});

/* Human review ------------------------------------------------------- */

function organismLine(m: MediaCandidate): string {
  const organism = m.review?.classification.organism;
  if (!organism) return 'no organism';
  return organism.scientificName ? `${organism.commonName} (${organism.scientificName})` : organism.commonName;
}

function candidateNote(m: MediaCandidate): string {
  if (!m.review) return 'Not checked by the agent review, because the review failed.';
  const { classification, reason } = m.review;
  const problems = classification.problems.length ? ` Problems: ${classification.problems.join('; ')}.` : '';
  const sticker = classification.sticker ? ` Sticker: ${classification.sticker.reason}` : '';
  return `Agent: ${organismLine(m)}. ${reason}${problems}${sticker}`;
}

function candidateLine(m: MediaCandidate): string {
  const length = m.durationSeconds ? `, ${m.durationSeconds.toFixed(1)} s` : '';
  return `\`${m.id}\` ${m.kind} from ${m.provider} (${m.width}x${m.height}${length}). [Open](${m.url}) · [Source page](${m.pageUrl})`;
}

function subjectTitle(data: MediaFound, beatIndex: number, subjectKey: string): string {
  const subject = findSubject(data, beatIndex, subjectKey);
  const found = data.candidates.find((c) => c.beatIndex === beatIndex)?.items.filter((m) => m.subjectKey === subjectKey).length ?? 0;
  return `Beat ${beatIndex + 1}, ${subjectKey}: needs ${subject?.count ?? 1}, ${found} found`;
}

async function toChoices(data: MediaFound): Promise<ReviewChoices> {
  const videos = data.candidates.flatMap((c) => c.items).filter((m) => m.kind === MediaKind.Video);
  // The agent review already made these sheets, so this usually reads the cache. A missing sheet leaves the plain video player.
  const sheets = new Map(await Promise.all(videos.map(async (m) => [catalogKey(m), await previewFor(m)] as const)));
  return {
    field: 'rejections',
    groupField: 'rejectedSubjects',
    actualLabel: 'Actually shows (exact animal, optional)',
    kinds: RejectionKindSchema.options.map((value) => ({ value, label: REJECTION_KIND_LABELS[value] })),
    marks: [{ field: 'stickerMarks', label: 'Good sticker' }],
    groups: data.searchPlan.flatMap((plan) =>
      plan.subjects.map((subject) => {
        const items = data.candidates.find((c) => c.beatIndex === plan.beatIndex)?.items.filter((m) => m.subjectKey === subject.key) ?? [];
        const visual = `Visual: ${data.script.beats[plan.beatIndex]?.visual ?? ''} Must show: ${subject.mustShow}`;
        return {
          key: subjectId(plan.beatIndex, subject.key),
          title: subjectTitle(data, plan.beatIndex, subject.key),
          note: items.length ? visual : `${visual} No media matched this subject. Reject it to search again, or approve to continue without it.`,
          items: items.map((m) => ({
            id: choiceId(plan.beatIndex, m.id),
            title: m.id,
            ...(m.kind === MediaKind.Image ? { imageUrl: m.url } : { videoUrl: m.url, previewPath: sheets.get(catalogKey(m)) }),
            href: m.pageUrl,
            note: candidateNote(m),
            // Only photos can be cut out as stickers for now.
            ...(m.kind === MediaKind.Image ? { marks: { stickerMarks: Boolean(m.review?.classification.sticker?.suitable) } } : {}),
          })),
        };
      }),
    ),
  };
}

function toReviewMarkdown(data: MediaFound): string {
  const beats = data.script.beats.flatMap((beat, beatIndex) => {
    const plan = data.searchPlan.find((p) => p.beatIndex === beatIndex);
    const items = data.candidates.find((c) => c.beatIndex === beatIndex)?.items ?? [];
    const subjects = (plan?.subjects ?? []).flatMap((subject) => {
      const mine = items.filter((m) => m.subjectKey === subject.key);
      const rejectedByAgent = data.rejectedMedia.filter((r) => r.beatIndex === beatIndex && r.candidate.subjectKey === subject.key && r.by === 'agent');
      return [
        `### ${subjectTitle(data, beatIndex, subject.key)}`,
        `- Must show: ${subject.mustShow}`,
        `- Exact organism names: ${subject.organismNames.length ? subject.organismNames.join(', ') : 'none required'}`,
        `- Searched for: ${subject.queries.join(', ')}`,
        '',
        mine.length ? `Candidates (${mine.length}):` : '**No media matched this subject.**',
        ...mine.map((m) => `- ${candidateLine(m)}\n  ${candidateNote(m)}`),
        '',
        ...(rejectedByAgent.length
          ? [`Rejected by the agent review (${rejectedByAgent.length}):`, ...rejectedByAgent.map((r) => `- ${candidateLine(r.candidate)}\n  ${r.reason}`), '']
          : []),
      ];
    });
    return [
      `## Beat ${beatIndex + 1}`,
      `- Narration: ${beat.narration}`,
      `- Visual the script asks for: ${beat.visual}`,
      plan ? '' : '**This beat has no search plan.**',
      '',
      ...subjects,
    ];
  });
  return [
    `Topic: ${data.ctx.topic}`,
    `Script title: ${data.script.title}`,
    '',
    'Each beat has one or more subjects, such as one animal each. Each subject needs its own count of different images or videos. The agent review kept only media that it judged to show the exact organism and content of its subject. Check each item.',
    '',
    '## How to decide',
    '- Approve: the checked items are removed and the rest go to the storyboard. A subject that has media must keep at least one item. Script edits are kept. A changed search plan needs Reject.',
    '- Reject: the checked items are removed, and the media scout searches again for the subjects you checked or rejected items in, using your reasons and notes. To search again for a subject without media, check "Reject every item in this group" and give a reason. If you check nothing and edit nothing, every beat is searched again with your notes.',
    '- "Good sticker": check it on a photo whose whole subject is in the frame, with sharp edges, clearly separate from the background. The agent checks the photos it judged suitable. Your marks are saved to the media catalog with either decision. When scenes are on, the marked photos are cut out after the music review.',
    '- Give each rejected item a type and a reason, such as "not a clownfish". The type is saved to the media catalog and decides what later searches do with the item:',
    '  - Unusable: never offered again, for any subject.',
    '  - Low quality, for example blurry or far away: offered again only after every other candidate.',
    '  - Not here: accurate and fine, but not wanted in this run. It is not offered again in this run, and later runs can offer it.',
    '  - Not on topic: it does not show this subject. It is never offered again for this animal. If you know the exact animal, write it in "Actually shows".',
    '',
    '## Editing',
    '- `script`: change the narration or the visual of a beat. Keep the same number of beats. On Reject, every subject of a changed beat is planned and searched again.',
    '- `searchPlan`: add a subject to a beat, remove one, or change its names, queries, "must show" or `count`. Each subject needs its own `key` within the beat. On Reject, beats with a changed plan are searched with your plan as you wrote it, without the media scout, and only the new or changed subjects are searched.',
    '',
    ...beats,
  ].join('\n');
}

async function recordHumanVerdicts(runId: string, data: MediaFound, rejected: readonly AppliedRejection[], approved: MediaFound | undefined) {
  const catalog = new MediaCatalog();
  const verdictBase = (beatIndex: number, subjectKey: string) => {
    const subject = findSubject(data, beatIndex, subjectKey);
    return { by: 'human' as const, runId, beatIndex, mustShow: subject?.mustShow ?? '', organismNames: subject?.organismNames ?? [] };
  };
  for (const r of rejected) {
    await catalog.addVerdict(r.candidate, {
      ...verdictBase(r.beatIndex, r.candidate.subjectKey),
      matches: false,
      reason: r.reason,
      ...(r.kind ? { kind: r.kind } : {}),
    });
    if (r.actual) await catalog.classify(r.candidate, humanClassification(r.candidate, r.actual), 'human');
  }
  for (const group of approved?.candidates ?? []) {
    for (const item of group.items) {
      await catalog.addVerdict(item, { ...verdictBase(group.beatIndex, item.subjectKey), matches: true, reason: 'Approved by the human reviewer.' });
    }
  }
}

/** Applies the reviewer's sticker marks and saves each one to the media catalog as a human classification. */
async function saveStickerMarks(data: MediaFound, marks: readonly { id: string; marked: boolean }[]): Promise<MediaFound> {
  if (marks.length === 0) return data;
  const { data: next, changed } = applyStickerMarks(data, marks);
  const catalog = new MediaCatalog();
  for (const { candidate, classification } of changed) await catalog.classify(candidate, classification, 'human');
  return next;
}

export const mediaReview = createReviewStep({
  id: 'media-review',
  description: 'Shows the media for each subject of each beat to a human reviewer, who can reject items or whole subjects with reasons, and edit the script and the search plan.',
  schema: MediaFoundSchema,
  editsSchema: z.object({
    rejections: z
      .array(ChoiceRejectionSchema.extend({ kind: RejectionKindSchema.default('wrong-subject') }))
      .describe('Items to remove. Each id is "<beatIndex>:<candidateId>". "kind" decides how later searches treat the item.'),
    rejectedSubjects: z.array(GroupRejectionSchema).describe('Subjects to search again as a whole. Each key is "<beatIndex>:<subjectKey>".'),
    script: ScriptEditSchema,
    searchPlan: z.array(BeatSearchPlanSchema).describe('Replaces the search plans of the beats it lists. Searching with a changed plan needs Reject.'),
    stickerMarks: z.array(MarkChangeSchema).describe('Photos whose "Good sticker" box the reviewer changed. Each id is "<beatIndex>:<candidateId>".'),
  }),
  present: async (data) => ({
    dir: data.ctx.workDir,
    title: `Media: ${data.script.title}`,
    markdown: toReviewMarkdown(data),
    choices: await toChoices(data),
    details: { searchPlan: data.searchPlan, candidates: data.candidates, rejectedMedia: data.rejectedMedia },
  }),
  currentEdits: (data) => ({ script: data.script, searchPlan: data.searchPlan }),
  applyEdits: async (data, edits, { runId }) => {
    if (edits.rejectedSubjects?.length) {
      const names = edits.rejectedSubjects.map((r) => r.key).join(', ');
      throw new Error(`You rejected these subjects as a whole: ${names}. Press Reject to search again for them, or uncheck them to approve.`);
    }
    if (edits.searchPlan && changedPlans(data, edits.searchPlan).length) {
      throw new Error('You changed the search plan. Press Reject to search with it, or undo the change to approve.');
    }
    const { script } = applyScriptEdit(data.script, edits.script);
    const { data: afterRejections, rejected } = applyRejections(data, edits.rejections ?? [], 'human');
    const emptied = subjectsEmptied(data, afterRejections);
    if (emptied.length) {
      const names = emptied.map((e) => `beat ${e.beatIndex + 1} ${e.subjectKey}`).join(', ');
      throw new Error(`These subjects would have no media left: ${names}. Keep at least one item of each, or press Reject to search again.`);
    }
    const next = await saveStickerMarks(afterRejections, edits.stickerMarks ?? []);
    await recordHumanVerdicts(runId, data, rejected, next);
    return { ...approveRemaining(next), script, mediaFeedback: undefined };
  },
  reviseOnReject: async (data, { notes, edits }, { runId }) => {
    const rejections = edits.rejections ?? [];
    const rejectedSubjects = edits.rejectedSubjects ?? [];
    const { script, changedBeats } = applyScriptEdit(data.script, edits.script);
    const editedPlans = edits.searchPlan ? changedPlans(data, edits.searchPlan) : [];
    if (rejections.length === 0 && rejectedSubjects.length === 0 && changedBeats.length === 0 && editedPlans.length === 0 && !notes) {
      throw new Error('To reject, check the items or subjects you do not want, edit the script or the search plan, or write notes about what to search for.');
    }
    const { data: afterRejections, rejected } = applyRejections(data, rejections, 'human');
    const next = await saveStickerMarks(afterRejections, edits.stickerMarks ?? []);
    const mediaFeedback = feedbackFor(next, { rejected, notes, rejectedSubjects, changedBeats, editedPlans });
    await recordHumanVerdicts(runId, data, rejected, undefined);
    return { ...next, script, mediaFeedback };
  },
});

/* Search again after a human rejection ------------------------------ */

export const reviseMedia = createStep({
  id: 'revise-media',
  description: 'Searches again for the subjects the human reviewer rejected or changed, using the reasons and plans they gave.',
  inputSchema: MediaFoundSchema,
  outputSchema: MediaFoundSchema,
  execute: async ({ inputData, mastra }) => {
    const feedback = inputData.mediaFeedback;
    if (!feedback) return inputData;
    // The feedback is kept so that the loop runs again: the agent review checks the new media, then the human reviews it.
    return searchAgain(mastra, inputData, feedback.beats, feedback.notes, feedback.editedPlans);
  },
});

/** One agent review, one human review, and a new search if the human rejected. Repeat it until mediaFeedback is empty. */
export const mediaReviewCycle = createWorkflow({
  id: 'media-review-cycle',
  inputSchema: MediaFoundSchema,
  outputSchema: MediaFoundSchema,
})
  .then(agentReviewMedia)
  .then(mediaReview)
  .then(reviseMedia)
  .commit();
