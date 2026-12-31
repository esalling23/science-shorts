### Task 4: Page `media/selection`

**Files:**
- Create: `context/knowledge/media/selection.md`
- Modify: `context/knowledge/video/editing-and-visuals.md` (add a link to `[[media/selection]]` in its related pages)

**Interfaces:**
- Produces: the knowledge page `media/selection`, read by the media-scout, media-reviewer and storyboard agents.

- [ ] **Step 1: Read** `src/mastra/public/agents/media-scout-agent.md`, `media-reviewer-agent.md`, `storyboard-agent.md`, the providers in `src/modules/providers/` (coverr, inaturalist, nasa, pixabay, wikimedia, base, catalog), `src/modules/assets/`, `src/modules/stickers/`, `context/knowledge/video/editing-and-visuals.md` and `context/knowledge/topics/source-licences.md`.
- [ ] **Step 2: Write** `media/selection.md`, title "Media selection". Contents: a summary naming the three agents; the project rules as rules the channel owner set, stated as rules and not as memory notes: every media source must allow commercial use, media under a non-commercial licence (for example CC BY-NC) is not used, Pexels is not used because its API keys are frozen; a table of the providers with what each returns and its licence terms (cite the provider file or terms page for each); why exact-organism matching matters and the rule that a related organism is wrong; when a still image is better than a video; what makes a photo suitable for a sticker (cut-out); what to do when no candidate fits (report no match, do not pick the closest). For each rule, say whether code enforces it. Search the provider code and the catalog for the licence filter. Where you find no enforcement, write "not enforced in code" and mark the claim "inferred".
- [ ] **Step 3: Check** frontmatter on both files, and that the existing links in `editing-and-visuals.md` are unchanged.

Out of scope: any code change, including a licence filter.
