### Task 12: Default sources, docs and final check

**Files:**
- Modify: `README.md`, `src/video.config.ts` (only after Eron approves the sources)

- [ ] **Step 1: Check the candidate sources.** For each candidate (EurekAlert, Phys.org, NASA news, Quanta, arXiv categories for astrophysics, quantitative biology and physics, PubMed), make one `GET` of its feed or API with the contact header. Record the address, the HTTP status, the newest item date, how many items from the last 14 days it returns, and what its terms of use say about using titles and summaries. Write the table in the chat message and ask Eron which sources to add. Do not write any source into `src/video.config.ts` before Eron answers. (Task 4 and Task 5 fixtures come from this check, so run this step first.)
- [ ] **Step 2: Update `README.md`:** add `topic-discovery` to the workflows section with its steps, add `discovery` to the config sections list, and add the `discovery` module and the two agents to the relevant sections.
- [ ] **Step 3: Add the approved sources** to `src/video.config.ts`.
- [ ] **Step 4: Run** `bun run typecheck` and `bun run test`. Expected: both pass.
- [ ] **Step 5: Run the workflow once by hand.** Start `bun run dev`, open Studio at `http://localhost:4111`, and start `topic-discovery` with no input. Expected: the output shows counts for every step, and `data/topic-backlog.json` has entries with `origin: 'discovery'` and `sources`. This uses Claude plan usage, so tell Eron before you run it and report the counts after.

---

