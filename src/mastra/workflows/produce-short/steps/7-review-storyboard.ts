/* ------------------------------------------------------------------ */
/* 5b. Review Storyboard                                               */
/* ------------------------------------------------------------------ */
import { createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { createReviewStep } from '../../../review/create-review-step';
import { StoryboardSchema } from '../../../schemas';
import type { FoundMedia, MediaCandidate, Shot } from '../../../schemas';
import { MediaKind } from '../../../../modules/providers/base/types';
import { applyScriptEdit, ScriptEditSchema } from '../script-edits';
import { StoryboardedSchema, fitShotsToDuration, reviseStoryboard } from './5-create-storyboard';

type Storyboarded = z.infer<typeof StoryboardedSchema>;

function candidatesById(pkg: Storyboarded): Map<string, FoundMedia> {
  return new Map(pkg.candidates.flatMap((c) => c.items).map((m) => [m.id, m]));
}

function describeCandidate(m: MediaCandidate): string {
  const length = m.durationSeconds ? `, ${m.durationSeconds.toFixed(1)} s` : '';
  return `\`${m.id}\` ${m.kind} from ${m.provider} (${m.width}x${m.height}${length}): ${m.description}`;
}

/** An inline image for photos, so that a markdown preview shows them, and a link for videos. */
function mediaLinks(m: MediaCandidate): string[] {
  const open = m.kind === MediaKind.Image ? `![${m.description.replace(/[[\]]/g, '')}](${m.url})` : `[Open ${m.kind}](${m.url})`;
  return [open, `[Source page](${m.pageUrl})`];
}

function shotMarkdown(pkg: Storyboarded, shot: Shot, index: number, byId: Map<string, MediaCandidate>): string[] {
  const beat = pkg.script.beats[shot.beatIndex];
  const media = byId.get(shot.candidateId);
  return [
    `### Shot ${index + 1}: beat ${shot.beatIndex + 1}, ${shot.durationSeconds.toFixed(1)} s, motion ${shot.motion}`,
    `- Narration: ${beat?.narration ?? '(no beat with this index)'}`,
    `- Visual the script asks for: ${beat?.visual ?? '(no beat with this index)'}`,
    `- Caption: ${shot.caption || '(none)'}`,
    media ? `- Media: ${describeCandidate(media)}` : `- Media: unknown candidate \`${shot.candidateId}\``,
    ...(media
      ? [`- License: ${media.license} (${media.licenseId}). Credit: ${media.attribution}`, '', ...mediaLinks(media).map((l) => `  ${l}`)]
      : []),
    '',
  ];
}

/** Every shot with its beat's script text and the full media record, in play order, with start and end times. */
function resolveShots(pkg: Storyboarded) {
  const byId = candidatesById(pkg);
  let startSeconds = 0;
  return pkg.storyboard.shots.map((shot, i) => {
    const beat = pkg.script.beats[shot.beatIndex];
    const media = byId.get(shot.candidateId);
    const entry = {
      shotNumber: i + 1,
      startSeconds,
      endSeconds: startSeconds + shot.durationSeconds,
      ...shot,
      narration: beat?.narration ?? null,
      scriptVisual: beat?.visual ?? null,
      mediaKind: media?.kind ?? null,
      mediaUrl: media?.url ?? null,
      sourcePageUrl: media?.pageUrl ?? null,
      media: media ?? null,
    };
    startSeconds = entry.endSeconds;
    return entry;
  });
}

function toReviewDetails(pkg: Storyboarded): Record<string, unknown> {
  const used = new Set(pkg.storyboard.shots.map((s) => s.candidateId));
  return {
    topic: pkg.ctx.topic,
    targetSeconds: pkg.ctx.config.format.durationSeconds,
    script: { title: pkg.script.title, hook: pkg.script.hook, beats: pkg.script.beats.map((b, i) => ({ beatIndex: i, ...b })) },
    shots: resolveShots(pkg),
    // Only these fields can be sent back as edits, so they are kept separate from the resolved shots.
    storyboard: pkg.storyboard,
    unusedCandidates: pkg.candidates.map((c) => ({ beatIndex: c.beatIndex, items: c.items.filter((m) => !used.has(m.id)) })),
    previousFeedback: pkg.storyboardFeedback ?? null,
  };
}

function toReviewMarkdown(pkg: Storyboarded): string {
  const { config } = pkg.ctx;
  const byId = candidatesById(pkg);
  const { shots } = pkg.storyboard;
  const used = new Set(shots.map((s) => s.candidateId));
  const totalSeconds = shots.reduce((sum, s) => sum + s.durationSeconds, 0);
  const coveredBeats = new Set(shots.map((s) => s.beatIndex));
  const missingBeats = pkg.script.beats.map((_, i) => i).filter((i) => !coveredBeats.has(i));
  const shotsPerSubject = new Map<string, number>();
  for (const shot of shots) {
    const key = `${shot.beatIndex}:${byId.get(shot.candidateId)?.subjectKey}`;
    shotsPerSubject.set(key, (shotsPerSubject.get(key) ?? 0) + 1);
  }
  const shortSubjects = pkg.searchPlan.flatMap((plan) =>
    plan.subjects
      .filter((s) => (shotsPerSubject.get(`${plan.beatIndex}:${s.key}`) ?? 0) < s.count)
      .map((s) => `beat ${plan.beatIndex + 1} ${s.key} (${shotsPerSubject.get(`${plan.beatIndex}:${s.key}`) ?? 0} of ${s.count})`),
  );
  const licenses = new Map<string, number>();
  for (const shot of shots) {
    const id = byId.get(shot.candidateId)?.licenseId ?? 'unknown';
    licenses.set(id, (licenses.get(id) ?? 0) + 1);
  }

  const feedback = pkg.storyboardFeedback;
  return [
    `Topic: ${pkg.ctx.topic}`,
    `Script title: ${pkg.script.title}`,
    '',
    ...(feedback
      ? [
          '## Notes this draft answers',
          'You rejected the previous draft. The storyboard agent wrote this draft from these notes.',
          `- Notes: ${feedback.notes ?? '(none)'}`,
          `- Edited shots sent with the notes: ${feedback.shots ? feedback.shots.length : 'none'}`,
          '',
        ]
      : []),
    '## Summary',
    `- Shots: ${shots.length} (allowed ${config.format.minShots} to ${config.format.maxShots})`,
    `- Length: ${totalSeconds.toFixed(1)} s (target ${config.format.durationSeconds} s)`,
    `- Beats without a shot: ${missingBeats.length ? missingBeats.map((i) => i + 1).join(', ') : 'none'}`,
    `- Subjects with fewer shots than they need: ${shortSubjects.length ? shortSubjects.join(', ') : 'none'}`,
    `- Licenses: ${[...licenses].map(([id, n]) => `${id} x${n}`).join(', ')}`,
    '',
    '## Shots',
    ...shots.flatMap((shot, i) => shotMarkdown(pkg, shot, i, byId)),
    '## Unused candidates',
    'Use these ids to swap media for a shot.',
    ...pkg.candidates.flatMap((c) => {
      const unused = c.items.filter((m) => !used.has(m.id));
      return unused.length ? [`### Beat ${c.beatIndex + 1}`, ...unused.map((m) => `- ${describeCandidate(m)}\n  ${mediaLinks(m).join(' ')}`), ''] : [];
    }),
    '## Editing',
    'On the review page, edit `shots` or `script` in the edit box and press Approve. The edited shots replace the storyboard, and the edited script replaces the narration and the beat visuals, for narration and rendering.',
    'Without the review page, resume with `"approved": true` and `"shots"` or `"script"` set to the full value from `editableValues`, after your changes. `details.shots` has the same shots with their narration and media, for reading only.',
    'Every `candidateId` must be one of the candidates above. Durations are scaled again so that the shots fill the target length. The script must keep the same number of beats.',
    '',
    '## Asking for another draft',
    'Resume with `"approved": false` and `"notes"`. The storyboard agent writes a new draft from your notes, and this review runs again.',
    'You can also send edited `"shots"` or `"script"` with the notes. The agent uses the shots as the starting point for the new draft, and writes the draft for the edited script.',
  ].join('\n');
}

export const storyboardReview = createReviewStep({
  id: 'storyboard-review',
  description: 'Sends the storyboard to a human reviewer and waits for approval before narration and rendering.',
  schema: StoryboardedSchema,
  editsSchema: z.object({
    shots: StoryboardSchema.shape.shots.describe('Replaces every shot. Durations are scaled to fill the target length.'),
    script: ScriptEditSchema,
  }),
  present: (pkg) => ({
    dir: pkg.ctx.workDir,
    title: `Storyboard: ${pkg.script.title}`,
    markdown: toReviewMarkdown(pkg),
    details: toReviewDetails(pkg),
  }),
  currentEdits: (pkg) => ({ shots: pkg.storyboard.shots, script: pkg.script }),
  applyEdits: (pkg, edits) => {
    const { script } = applyScriptEdit(pkg.script, edits.script);
    const approved = { ...pkg, script, storyboardFeedback: undefined };
    if (!edits.shots) return approved;
    const byId = candidatesById(pkg);
    const unknown = edits.shots.filter((s) => !byId.has(s.candidateId)).map((s) => s.candidateId);
    if (unknown.length) throw new Error(`The edited storyboard uses unknown candidate ids: ${unknown.join(', ')}`);
    const outside = edits.shots.filter((s) => !script.beats[s.beatIndex]).map((s) => s.beatIndex);
    if (outside.length) throw new Error(`The edited storyboard uses beat indexes that are not in the script: ${outside.join(', ')}`);
    return { ...approved, storyboard: { shots: fitShotsToDuration(edits.shots, pkg.ctx.config.format.durationSeconds) } };
  },
  reviseOnReject: (pkg, { notes, edits }) => {
    const { script } = applyScriptEdit(pkg.script, edits.script);
    return { ...pkg, script, storyboardFeedback: { notes, shots: edits.shots } };
  },
});

/** One review, then a new draft if the reviewer rejected. Repeat it until storyboardFeedback is empty. */
export const storyboardReviewCycle = createWorkflow({
  id: 'storyboard-review-cycle',
  inputSchema: StoryboardedSchema,
  outputSchema: StoryboardedSchema,
})
  .then(storyboardReview)
  .then(reviseStoryboard)
  .commit();
