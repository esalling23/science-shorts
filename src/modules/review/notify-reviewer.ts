import { writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface ReviewRequest {
  runId: string;
  /** The id of the suspended step, which the reviewer resumes. */
  stepId: string;
  /** Folder where review-<stepId>.md and review-<stepId>.json are written. */
  dir: string;
  title: string;
  /** The body of the review notes. */
  markdown: string;
  /** Fields the reviewer may send with the decision to replace generated values. */
  editableFields: string[];
  /** Written to the JSON file and shown in the suspend payload. */
  details?: Record<string, unknown>;
}

function toMarkdown(req: ReviewRequest): string {
  const editsLine = req.editableFields.length
    ? `You can also send ${req.editableFields.map((f) => `"${f}"`).join(', ')} to replace the generated values.`
    : '';
  return [
    `# Review: ${req.title}`,
    '',
    `Run id: ${req.runId}`,
    `Step: ${req.stepId}`,
    '',
    req.markdown,
    '',
    '## How to approve',
    `Open Mastra Studio, open this run, and resume the "${req.stepId}" step with`,
    '`{ "approved": true }` or `{ "approved": false, "notes": "why" }`.',
    editsLine,
    '',
  ].join('\n');
}

/**
 * Writes review-<stepId>.json and review-<stepId>.md, and posts a short message to Slack
 * when SLACK_REVIEW_WEBHOOK_URL is set. Returns the path and the content of the markdown file.
 */
export async function notifyReviewer(req: ReviewRequest): Promise<{ markdownPath: string; markdown: string }> {
  const markdownPath = path.join(req.dir, `review-${req.stepId}.md`);
  const markdown = toMarkdown(req);
  await writeFile(path.join(req.dir, `review-${req.stepId}.json`), `${JSON.stringify(req, null, 2)}\n`);
  await writeFile(markdownPath, markdown);

  const webhook = process.env.SLACK_REVIEW_WEBHOOK_URL;
  if (webhook) {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `Review needed: *${req.title}*\nRun id: ${req.runId}\nStep: ${req.stepId}\nNotes: ${markdownPath}`,
      }),
    });
    if (!response.ok) console.warn(`Slack review notification failed: ${response.status}`);
  }
  return { markdownPath, markdown };
}
