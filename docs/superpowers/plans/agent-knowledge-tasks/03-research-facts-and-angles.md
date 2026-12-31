### Task 3: Page `research/facts-and-angles`

**Files:**
- Create: `context/knowledge/research/facts-and-angles.md`

**Interfaces:**
- Produces: the knowledge page `research/facts-and-angles`, read by the research agent. `topics.md` links to it (another task adds the link).

- [ ] **Step 1: Read** `src/mastra/public/agents/research-agent.md`, `src/mastra/workflows/produce-short/steps/1-research-topic.ts`, the research schema in `src/mastra/schemas.ts`, `context/knowledge/scripts.md`, `context/knowledge/scripts/creative.md`, `context/knowledge/video/length.md` and `docs/research/short-form-video-guidance.md`.
- [ ] **Step 2: Write** `research/facts-and-angles.md`, title "Facts and angles". Contents: a summary naming the research agent; how to pick one angle and why one (cite the length rules); how many facts a short of the configured length can use (read the length from `src/video.config.ts` and say which number you read); how to cite a fact so the script reviewer can check it; how to choose visual ideas that licensed media can show (media must allow commercial use; say that the details are on `[[media/selection]]`); how to use the `leads` the discovery workflow passes in (read `steps/0-prepare-run.ts` and the schema); what to return when no verified angle exists. Mark untested claims "inferred".
- [ ] **Step 3: Check** frontmatter, and that `[[media/selection]]` and the other `[[...]]` links name files that exist or are created by other tasks of this plan (`media/selection`, `pipeline`, `topics/evidence-and-sources`).

Out of scope: any edit outside `context/knowledge/research/facts-and-angles.md`.
