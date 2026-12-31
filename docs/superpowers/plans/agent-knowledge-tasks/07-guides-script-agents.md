### Task 7: Guides of the research, scriptwriter and script-reviewer agents

**Files:**
- Modify: `src/mastra/public/agents/research-agent.md`
- Modify: `src/mastra/public/agents/scriptwriter-agent.md`
- Modify: `src/mastra/public/agents/script-reviewer-agent.md`

**Interfaces:**
- Consumes: knowledge page names (written by other tasks at the same time): `pipeline`, `topics`, `topics/evidence-and-sources`, `research/facts-and-angles`, `scripts`, `scripts/hooks`, `scripts/wording`, `scripts/creative`, `video/length`, `video/narration`.
- Produces: guides with the seven headings from the common brief.

Read first lists:
- research-agent: `[[pipeline]]`, `[[research/facts-and-angles]]`, `[[topics/evidence-and-sources]]`, `[[topics]]`
- scriptwriter-agent: `[[pipeline]]`, `[[scripts]]`, `[[scripts/hooks]]`, `[[scripts/wording]]`, `[[scripts/creative]]`, `[[video/length]]`, `[[video/narration]]`
- script-reviewer-agent: `[[pipeline]]`, `[[scripts]]`, `[[scripts/creative]]`, `[[video/length]]`, `[[topics/evidence-and-sources]]`

- [ ] **Step 1: Read** the three guides and the steps and schemas that call them in `src/mastra/workflows/produce-short/` and `src/mastra/schemas.ts`. Note the word budget, the minimum score and the research fields the prompts pass in.
- [ ] **Step 2: Rewrite** each guide with the seven headings. In `research-agent.md`, the line that asks for visuals that "real stock footage or public-domain photos" can show is corrected to say media that allows commercial use (list this correction in your report). Keep every other rule in its current words.
- [ ] **Step 3: Check** the headings with `grep -n '^## '` and compare every output field with the Zod schema.

Out of scope: the other guides, any page, any code.
