### Task 11: Pass sources to the research step

**Files:**
- Modify: `src/mastra/schemas.ts` (`RunContextSchema`), `src/mastra/workflows/produce-short/steps/0-prepare-run.ts`, `src/mastra/workflows/produce-short/steps/1-research-topic.ts`
- Create: `src/mastra/workflows/produce-short/steps/research-prompt.test.ts`

**Interfaces:**
- Produces: `RunContextSchema` gets `leads: z.array(SourceSchema).optional()`. `researchPrompt(ctx: RunContext): string` is exported from `1-research-topic.ts` and returns the prompt that is used today. When `ctx.leads` is not empty it adds a line `Start from these sources if they hold up, and find others if they do not:` followed by one line per lead with title and url.
- `prepareRun` sets `leads` from `next.sources` (title and url only) when the topic comes from the backlog.

- [ ] **Step 1: Write failing tests:** `researchPrompt` with no leads equals the text used today (copy it into the test as the expected string); with two leads it contains both urls under the added line.
- [ ] **Step 2: Run** `bun test src/mastra/workflows/produce-short`. Expected: FAIL.
- [ ] **Step 3: Implement.** The prompt text without leads must not change.
- [ ] **Step 4: Run** `bun test` and `bun run typecheck`. Expected: PASS.

