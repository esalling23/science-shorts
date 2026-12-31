### Task 9: Guides of the scene-writer and scene-check agents

**Files:**
- Modify: `src/mastra/public/agents/scene-writer-agent.md`
- Modify: `src/mastra/public/agents/scene-check-agent.md`

**Interfaces:**
- Consumes: knowledge page names (written by other tasks at the same time): `pipeline`, `scenes`, `tools`.
- Produces: guides with the seven headings from the common brief.

Read first lists:
- scene-writer-agent: `[[pipeline]]`, `[[scenes]]`, `[[tools]]`
- scene-check-agent: `[[pipeline]]`, `[[scenes]]`

- [ ] **Step 1: Read** the two guides, `src/modules/scenes/`, the scene schemas, the workflow steps that call the agents, and the `scene-writer-agent` entry in `CONTEXT_PROFILES` in `src/mastra/context/index.ts`.
- [ ] **Step 2: Rewrite** both guides with the seven headings. Keep the sentence that tells the agent to read the knowledge page "scenes" in `## Read first`, and keep every other rule in its current words. The scene-writer `## Input` names the three tools that it has (`assets.find`, `assets.list-fonts`, `stickers.find`) and the `libraryDir` it passes to them.
- [ ] **Step 3: Check** the headings with `grep -n '^## '` and compare every output field with the Zod schema.

Out of scope: the other guides, any page, any code.
