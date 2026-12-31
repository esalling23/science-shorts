import { readFile } from 'node:fs/promises';
import type { Mastra } from '@mastra/core/mastra';
import { z } from 'zod';
import { MediaKind } from '../../../../modules/providers/base';
import { claudeAuthMode } from '../../../agents/define-agent';
import { type BeatSearchPlan, type MediaCandidate, MediaClassificationSchema, type MediaReview, type MediaSubject, type Script } from '../../../schemas';
import { previewFor, SHEET_COLUMNS, SHEET_ROWS } from './previews';

const CandidateVerdictSchema = z.object({
  candidateId: z.string(),
  classification: MediaClassificationSchema,
  matches: z.boolean().describe('True only when the media shows what the beat must show, including the exact organism.'),
  reason: z.string().describe('One sentence. When it does not match, say what it shows instead.'),
});
const BeatVerdictsSchema = z.object({ verdicts: z.array(CandidateVerdictSchema) });

function subjectPrompt(script: Script, plan: BeatSearchPlan, subject: MediaSubject): string {
  const beat = script.beats[plan.beatIndex];
  const others = plan.subjects.filter((s) => s.key !== subject.key);
  return [
    `Video topic: ${script.title}`,
    `Beat ${plan.beatIndex + 1} narration: ${beat?.narration ?? ''}`,
    `The script asks for this visual: ${beat?.visual ?? ''}`,
    others.length
      ? `The beat has ${plan.subjects.length} subjects, each shown in its own media. You check only the subject "${subject.key}". Media that shows only another subject (${others.map((s) => s.key).join(', ')}) does not match.`
      : '',
    `The media must show: ${subject.mustShow}`,
    subject.organismNames.length
      ? `The organism must be one of these exact names: ${subject.organismNames.join(', ')}. A related organism does not match.`
      : 'This subject does not require a specific organism.',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Describes one candidate for the prompt. The source text can be wrong, so the reviewer must check it against the image. */
function candidateText(candidate: MediaCandidate, previewPath?: string): string {
  return [
    `Candidate ${candidate.id} (${candidate.kind} from ${candidate.provider}). Source text: ${candidate.description}`,
    candidate.kind === MediaKind.Video
      ? `The preview shows ${SHEET_COLUMNS * SHEET_ROWS} frames from the start to the end of the video, left to right, then top to bottom. It matches only if the subject is clearly visible for most of the video.`
      : '',
    previewPath ? `Preview file: ${previewPath}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Asks the media reviewer agent to classify each candidate and decide whether it shows one subject of a beat.
 * Candidates without a preview are rejected, because nobody can check them.
 */
export async function reviewSubjectCandidates(
  mastra: Mastra,
  script: Script,
  plan: BeatSearchPlan,
  subject: MediaSubject,
  candidates: MediaCandidate[],
): Promise<Map<string, MediaReview | { failed: string }>> {
  const results = new Map<string, MediaReview | { failed: string }>();
  const previews = await Promise.all(candidates.map(async (candidate) => ({ candidate, preview: await previewFor(candidate) })));
  const viewable: { candidate: MediaCandidate; preview: string }[] = [];
  for (const { candidate, preview } of previews) {
    if (preview) viewable.push({ candidate, preview });
    else results.set(candidate.id, { failed: 'No preview could be made, so it could not be checked.' });
  }
  if (viewable.length === 0) return results;

  const intro = `${subjectPrompt(script, plan, subject)}\n\nReview each of these ${viewable.length} candidates and return one verdict per candidate id.`;
  const agent = mastra.getAgentById('media-reviewer-agent');
  const options = { structuredOutput: { schema: BeatVerdictsSchema } };
  const response =
    claudeAuthMode === 'api-key'
      ? await agent.generate(
          [
            {
              role: 'user' as const,
              content: [
                { type: 'text' as const, text: intro },
                ...(
                  await Promise.all(
                    viewable.map(async ({ candidate, preview }) => [
                      { type: 'text' as const, text: candidateText(candidate) },
                      { type: 'image' as const, image: `data:image/jpeg;base64,${(await readFile(preview)).toString('base64')}`, mimeType: 'image/jpeg' },
                    ]),
                  )
                ).flat(),
              ],
            },
          ],
          options,
        )
      : await agent.generate(
          `${intro}\nOpen every preview file with the Read tool before you decide.\n\n${viewable.map(({ candidate, preview }) => candidateText(candidate, preview)).join('\n\n')}`,
          options,
        );

  for (const verdict of response.object.verdicts) {
    if (!viewable.some(({ candidate }) => candidate.id === verdict.candidateId)) continue;
    results.set(verdict.candidateId, { by: 'agent', matches: verdict.matches, reason: verdict.reason, classification: verdict.classification });
  }
  for (const { candidate } of viewable) {
    if (!results.has(candidate.id)) results.set(candidate.id, { failed: 'The media review returned no verdict for it.' });
  }
  return results;
}
