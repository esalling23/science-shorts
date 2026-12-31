import { Action, Module } from '@eeeron/core';
import { z } from 'zod';
import { notifyReviewer } from './notify-reviewer';

export default class ReviewModule extends Module {
  readonly id = 'review';
  readonly name = 'Review';
  readonly version = '0.1.0';
  readonly description =
    'Asks a person to review a suspended workflow step: writes the review notes as markdown and JSON, and posts to Slack when SLACK_REVIEW_WEBHOOK_URL is set.';

  readonly actions = {
    'notify-reviewer': new Action({
      title: 'Notify reviewer',
      kind: 'write',
      description:
        'Writes review-<stepId>.md and review-<stepId>.json to the folder, posts a Slack message when a webhook is set, and returns the markdown path and text.',
      input: z.object({
        runId: z.string().min(1),
        stepId: z.string().min(1).describe('Id of the suspended step that the reviewer resumes.'),
        dir: z.string().min(1).describe('Folder where the review files are written.'),
        title: z.string().min(1),
        markdown: z.string().describe('Body of the review notes.'),
        editableFields: z
          .array(z.string())
          .default([])
          .describe('Fields the reviewer may send with the decision to replace generated values.'),
        details: z.record(z.string(), z.unknown()).optional(),
        choices: z.unknown().optional().describe('Choice items for the review page. They are written to the JSON file.'),
      }),
      run: (request) => notifyReviewer(request),
    }),
  };
}
