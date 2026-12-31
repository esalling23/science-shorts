### Task 9: Steps, workflow and registration

**Files:**
- Create: `src/mastra/workflows/topic-discovery/steps.ts`, `src/mastra/workflows/topic-discovery/index.ts`
- Modify: `src/mastra/index.ts`, `src/mastra/workflows/topic-discovery/topic-discovery.test.ts`

**Interfaces:**
- Consumes: Tasks 1 to 8, `createMediaProviders` (`src/modules/providers`), `orientationOf` (`src/mastra/workflows/produce-short/media/search.ts`), `PublishedLog`, `TopicBacklog`.
- Produces: `topicDiscoveryWorkflow` with `id: 'topic-discovery'`, input `{ seeds?: string[] }`, and output `{ saved: TopicInput[], counts: { collected, shortlisted, confirmed, withMedia, saved }, errors: { sourceId, message }[] }`.
- Steps, with ids `collect-items`, `rank-items`, `verify-items`, `probe-visuals`, `save-topics`, call the functions of Tasks 4 and 8. `collect-items` calls the module action through `new DiscoveryModule().actions.collect.execute(...)`, as `readChannelSignals` does for the YouTube module. `probe-visuals` drops topics whose `candidates` are below `config.discovery.minVisualCandidates`. `save-topics` computes the priority with `computePriority` (the item's age from its `publishedAt`), keeps the `maxNewTopics` topics with the highest priority, adds them with `origin: 'discovery'`, `sources` and `visualProbe`, and records the ids of every ranked item in the seen store. The `reason` of a saved topic is the scout's `reason`.
- The schedule is declared only when `discovery.enabled` is true and `discovery.sources` is not empty, as `enabled.ts` does. Without sources and with `enabled` true, `index.ts` logs one `console.warn` that says no sources are set.
- If every source failed and no item was collected, the workflow throws an error that lists the source errors. If no topic survives, `save-topics` saves nothing and returns the counts. In both cases the seen store changes only in `save-topics`, and only for ranked items.

- [ ] **Step 1: Read** `docs-workflows-overview.md`, `docs-workflows-scheduled-workflows.md` and `reference-workflows-step.md` in `node_modules/@mastra/core/dist/docs/references/`, and `src/mastra/workflows/feedback-loop/`.
- [ ] **Step 2: Write failing tests** for the pure parts that `steps.ts` exports, such as `selectTopicsToSave(verified, probes, config, now)`: returns at most `maxNewTopics` topics ordered by priority; drops topics under `minVisualCandidates`; returns `[]` when nothing passes. Add `a workflow run in which every source fails throws and leaves the seen file unchanged`, using a temporary `seenPath`.
- [ ] **Step 3: Run** `bun test src/mastra/workflows/topic-discovery`. Expected: FAIL.
- [ ] **Step 4: Implement** the steps and the workflow, and register `topicDiscoveryWorkflow` in `src/mastra/index.ts`.
- [ ] **Step 5: Run** `bun test` and `bun run typecheck`. Expected: PASS.

