### Task 2: Pages `topics/evidence-and-sources` and `topics/source-licences`, parent links

**Files:**
- Create: `context/knowledge/topics/evidence-and-sources.md`
- Modify: `context/knowledge/topics/source-licences.md`
- Modify: `context/knowledge/topics.md` (add child page links for `topics/evidence-and-sources` and `research/facts-and-angles`; the second page is written by another task)

**Interfaces:**
- Produces: the knowledge page `topics/evidence-and-sources`, read by the topic-verifier, research, topic-scout and script-reviewer agents. `topics.md` links to `[[research/facts-and-angles]]`.

- [ ] **Step 1: Read** `src/mastra/public/agents/topic-verifier-agent.md`, `src/modules/discovery/README.md`, `src/video.config.ts` (the `discovery.sources` list), `context/knowledge/topics/source-licences.md`, `context/knowledge/topics.md`, `docs/research/verification-report.md` and `docs/research/creative-trends-topics.md`.
- [ ] **Step 2: Write** `topics/evidence-and-sources.md`, title "Evidence and sources". Contents: a summary paragraph naming the readers; the four evidence kinds (`peer-reviewed`, `preprint`, `press-release`, `news`), each with what it can and cannot support; what makes two sources independent (and that a repost of one press release is not); when a claim is confirmed, copying the rules of the verifier guide in full sentences with the reason for each rule; how to treat a claim that only a news article states; what a retraction or a correction notice means for a claim. State that the verifier guide keeps the rules inline and that this page explains them. Every reason has a source that was read; otherwise mark it "inferred".
- [ ] **Step 3: Update** `topics/source-licences.md` with one row or paragraph for each default discovery source (Phys.org, NASA news, arXiv, PubMed, OpenAlex): the terms for commercial use, any credit requirement (Phys.org requires credit), and the terms page URL. Read each terms page once. A term you cannot read is marked "not confirmed". Do not remove existing content.
- [ ] **Step 4: Update** `context/knowledge/topics.md`: add `[[topics/evidence-and-sources]]` and `[[research/facts-and-angles]]` to the child page list with one sentence each.
- [ ] **Step 5: Check** frontmatter on every changed file, and that no existing link in the three files was removed.

Out of scope: the guides, and `research/facts-and-angles.md` itself.
