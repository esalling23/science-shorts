### Task 1: Page `pipeline`

**Files:**
- Create: `context/knowledge/pipeline.md`

**Interfaces:**
- Produces: the knowledge page `pipeline`. Every guide names it as `[[pipeline]]`.

- [ ] **Step 1: Read** the workflows in `src/mastra/workflows/` (`produce-short`, `feedback-loop`, `topic-discovery`), their step files, and `src/mastra/index.ts`. Read `README.md` for the pipeline description.
- [ ] **Step 2: Write** `context/knowledge/pipeline.md` with title "Pipeline". Contents:
  - A one-paragraph summary: what the three workflows do and that every agent reads this page.
  - A numbered list of the `produce-short` steps in order. For each step: its file name, which agent runs in it (or "no agent"), what the step receives, what it returns, and whether a person reviews the result before the next step.
  - A section for `feedback-loop` (`audience-feedback`) and a section for `topic-discovery`, each as a short ordered list in the same form.
  - A section "Where a person decides": the review steps and what the person can edit.
  - A section "What an agent never does": publishing, paying for generation, and writing to code. Support each with a `path:line` reference to the approval or step that enforces it, or mark it "inferred".
- [ ] **Step 3: Check** every step name in the page exists in the code with `grep`. Check that the frontmatter has `title` and `description` on one line each.

Out of scope: any edit outside `context/knowledge/pipeline.md`.
