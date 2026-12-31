### Task 10: Start discovery from the comment workflow

**Files:**
- Modify: `src/mastra/workflows/feedback-loop/audience-feedback.ts`, `src/mastra/workflows/feedback-loop/enabled.ts`
- Create: `src/mastra/workflows/feedback-loop/seeds.test.ts`

**Interfaces:**
- Consumes: `topicDiscoveryWorkflow` (Task 9), `TopicIdea`.
- Produces: `seedsFromIdeas(ideas: TopicIdea[]): string[]`, which returns `"<topic>: <reason>"` for each idea; a new last step `start-discovery` of `audienceFeedbackWorkflow`; and `origin: 'audience'` on the ideas that `saveTopics` adds. The step output keeps the current `saveTopics.outputSchema` fields so the workflow output type does not change.
- The step starts nothing when `seedsFromIdeas` returns `[]`, or when `discovery.enabled` is false.

- [ ] **Step 1: Read** `docs-workflows-control-flow.md` (nested workflows) and the run method references (`reference-workflows-run-methods-start.md`) in `node_modules/@mastra/core/dist/docs/references/`. Choose a nested workflow step or a run started from inside a step, and write the choice in a one-line comment.
- [ ] **Step 2: Write failing tests** in `seeds.test.ts`: `seedsFromIdeas` returns one text per idea in the format above and `[]` for `[]`; ideas saved by `saveTopics` have `origin: 'audience'`.
- [ ] **Step 3: Run** `bun test src/mastra/workflows/feedback-loop`. Expected: FAIL.
- [ ] **Step 4: Implement.**
- [ ] **Step 5: Run** `bun test` and `bun run typecheck`. Expected: PASS.

