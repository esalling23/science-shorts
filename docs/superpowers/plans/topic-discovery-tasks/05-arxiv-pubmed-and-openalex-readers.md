### Task 5: arXiv, PubMed and OpenAlex readers

**Files:**
- Create: `src/modules/discovery/readers/arxiv.ts`, `pubmed.ts`, `openalex.ts`, `readers.test.ts`, and one fixture each in `__fixtures__/`
- Modify: `src/modules/discovery/collect.ts` (add the three readers to `READERS`)

**Interfaces:**
- Consumes: `SourceReader`, `ReaderContext` (Task 4).
- Produces: `readArxiv`, `readPubmed`, `readOpenalex`, each a `SourceReader` that returns items with `kind: 'paper'`.
- The request parameters of each service are written from general knowledge. Before coding each reader, read that service's current API documentation and use its documented search, sort and date parameters. Use the contact header, and keep to each service's published rate limit. Request at most 25 results.
- Mapping: arXiv uses the Atom `published` date and the abstract as summary. PubMed uses the search call to get ids, then the summary call for title, publication date and journal, and uses the journal name as summary. OpenAlex uses `publication_date`, and rebuilds the abstract from `abstract_inverted_index` when it exists (the title when it does not).

- [ ] **Step 1: Save one real response per service** as fixtures (one `GET` each, `maxAgeDays` wide enough to return results, trimmed to 3 items).
- [ ] **Step 2: Write failing tests** in `readers.test.ts` with a fake `fetch` per reader: each fixture produces items with `kind: 'paper'`, an ISO `publishedAt`, a non-empty title and the expected url; the PubMed reader makes two requests; the OpenAlex reader rebuilds an abstract from an inverted index (use a 5-word example you write in the test).
- [ ] **Step 3: Run** `bun test src/modules/discovery`. Expected: FAIL.
- [ ] **Step 4: Implement** the three readers and register them.
- [ ] **Step 5: Run** `bun test src/modules/discovery` and `bun run typecheck`. Expected: PASS.

