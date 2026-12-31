# Review

Asks a person to review a suspended workflow step. The module writes the review notes as a markdown file and a JSON file, and posts a short message to Slack when a webhook is set. The reviewer reads the notes and resumes the step with a decision.

- **Slack:** set `SLACK_REVIEW_WEBHOOK_URL` to post a message for each review. Without it, only the files are written.

## Actions

- `notify-reviewer` (write): takes `runId`, `stepId`, `dir`, `title`, `markdown`, `editableFields`, and optional `details` and `choices`. It writes `review-<stepId>.md` and `review-<stepId>.json` to `dir`, and returns the markdown path and text.

## Files

- `module.ts`: the module class and its actions.
- `notify-reviewer.ts`: `notifyReviewer` and the `ReviewRequest` type. `createReviewStep` calls it through `reviewModule.actions['notify-reviewer'].execute(...)`.

## Related code outside this module

- `src/mastra/review/create-review-step.ts`: `createReviewStep`, which makes a Mastra step that suspends until a person approves or rejects it.
- `src/mastra/review/review-routes.ts`: the review pages at `/reviews` on the Mastra server.
