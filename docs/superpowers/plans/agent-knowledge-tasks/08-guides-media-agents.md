### Task 8: Guides of the media-scout, media-reviewer and storyboard agents

**Files:**
- Modify: `src/mastra/public/agents/media-scout-agent.md`
- Modify: `src/mastra/public/agents/media-reviewer-agent.md`
- Modify: `src/mastra/public/agents/storyboard-agent.md`

**Interfaces:**
- Consumes: knowledge page names (written by other tasks at the same time): `pipeline`, `media/selection`, `video/editing-and-visuals`, `video/length`.
- Produces: guides with the seven headings from the common brief.

Read first lists:
- media-scout-agent: `[[pipeline]]`, `[[media/selection]]`, `[[video/editing-and-visuals]]`
- media-reviewer-agent: `[[pipeline]]`, `[[media/selection]]`
- storyboard-agent: `[[pipeline]]`, `[[video/editing-and-visuals]]`, `[[video/length]]`, `[[media/selection]]`

- [ ] **Step 1: Read** the three guides and the steps and schemas that call them in `src/mastra/workflows/produce-short/` and `src/mastra/schemas.ts`.
- [ ] **Step 2: Rewrite** each guide with the seven headings. The media-scout guide has long rules about subjects, queries and organisms: keep them all, in their current words, under `## Rules`. Put the human rejection reason types (`[wrong-subject]` and the others) under `## When it fails` or `## Input`, where they fit best, without changing their text.
- [ ] **Step 3: Check** the headings with `grep -n '^## '` and compare every output field with the Zod schema.

Out of scope: the other guides, any page, any code.
