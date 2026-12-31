### Task 10: Guide test and final checks

**Files:**
- Create: `src/mastra/agents/guides.test.ts`

**Interfaces:**
- Consumes: the 11 guides in `src/mastra/public/agents/`, the pages in `context/knowledge/`, and `CONTEXT_PROFILES` exported from `src/mastra/context/index.ts`. If importing that module runs the context sync or needs the network, read the agent ids another way: list the files `src/mastra/public/agents/*.md` and compare them with the ids in `src/mastra/agents/index.ts` as text.
- Produces: a test file.

- [ ] **Step 1: Write the failing test** `guides.test.ts`, with these tests. Use `import { test, expect } from 'bun:test'` and read files with `node:fs`.
  - `every guide has the seven headings in order`: for each guide file, the lines that start with `## ` equal `Role`, `Input`, `Read first`, `Rules`, `Output`, `When it fails`, `Example`, in that order.
  - `every page named in Read first exists`: for each `[[path]]` in the `## Read first` section of each guide, `context/knowledge/<path>.md` exists.
  - `pipeline is the first page of every guide`.
  - `every guide matches an agent id`: each guide file name without `.md` is an agent id in the profiles list, and each profile agent has a guide.
  - `every knowledge page has a title and a description on one line`: for each `.md` file in `context/knowledge/`, the frontmatter has both keys, and no value is `>` or `|`.
- [ ] **Step 2: Run** `bun test src/mastra/agents/guides.test.ts`. Expected before the other tasks finish: FAIL. After they finish, this task's run is the final run: Expected PASS. If a test fails because a guide or a page is wrong, do not edit that guide or page. Report the file and the problem.
- [ ] **Step 3: Run** `bun run typecheck` and `bun test`. Compare with the baseline in `docs/superpowers/plans/topic-discovery-run/` (final-typecheck.txt and final-test.txt): no new error line and no new failing test is allowed. Report the counts.
- [ ] **Step 4: Run** `bun run context:sync` once and report every problem it lists for a file under `context/knowledge/`. (This writes to the local context store `context.db`.) Report the counts of created and updated pages.
- [ ] **Step 5: Run** `grep -rniE '@[a-z0-9.-]+\.(com|org|net)|pexels' context/knowledge src/mastra/public/agents` and report every match. A match for "pexels" is allowed only in a sentence that says Pexels is not used. An email address is never allowed.

Out of scope: editing any guide or page, any code other than the test file.
