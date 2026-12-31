### Task 5: Page `tools`

**Files:**
- Create: `context/knowledge/tools.md`

**Interfaces:**
- Produces: the knowledge page `tools`, read by the scene-writer agent and by any agent that needs to know what the project's actions do.

- [ ] **Step 1: Read** every `src/modules/*/module.ts`, `src/modules/modules.ts`, `src/mastra/tools/README.md`, `src/mastra/tools/module-tools.ts` and the `CONTEXT_PROFILES` list in `src/mastra/context/index.ts`.
- [ ] **Step 2: Write** `tools.md`, title "Tools and module actions". Contents: a summary; how an action becomes a Mastra tool (`<module>-<action>`) and how a context tool is named; for each module, a table with one row per action: id, kind (`read` or `write`), what it does in one sentence, whether it needs approval and why, and which agents can call it (from `CONTEXT_PROFILES`). Today that is only `assets.find`, `assets.list-fonts` and `stickers.find` for the scene-writer; say that the other agents have no module tools. State that workflows call the other actions. Add a short section "Costs and visibility": the actions that bill money or publish (`narration-synthesize`, the music generation action and `youtube-upload`), copied from the approval reasons in the module files. Cite `path:line` for each row. Do not list an action that the code does not have.
- [ ] **Step 3: Check** with `grep` that every action id in the page exists in the module files, and that every action in the module files appears in the page.

Out of scope: any code change, and a test that keeps the page in step with the code.
