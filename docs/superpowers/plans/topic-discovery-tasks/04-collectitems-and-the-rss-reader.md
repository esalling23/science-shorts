### Task 4: `collectItems` and the RSS reader

**Files:**
- Create: `src/modules/discovery/collect.ts`, `src/modules/discovery/readers/rss.ts`, `src/modules/discovery/readers/types.ts`, `src/modules/discovery/collect.test.ts`, `src/modules/discovery/__fixtures__/sample.rss.xml`

**Interfaces:**
- Consumes: Task 2 types, Task 3 `SeenItems`.
- Produces, in `readers/types.ts`: `type ReaderContext = { fetch: typeof fetch; now: Date; maxAgeDays: number; userAgent: Record<string, string> }` and `type SourceReader = (source: DiscoverySource, ctx: ReaderContext) => Promise<DiscoveryItem[]>`.
- Produces, in `collect.ts`:
  - `canonicalUrl(url: string): string`. It lowercases the host, removes `utm_*` parameters, the fragment and a trailing slash.
  - `itemId(url: string): string`. It is the first 16 hex characters of the SHA-256 of `canonicalUrl(url)`.
  - `collectItems(options: { sources: DiscoverySource[]; maxAgeDays: number; seen: SeenItems; fetch?: typeof fetch; now?: Date; userAgent?: Record<string, string> }): Promise<{ items: DiscoveryItem[]; errors: { sourceId: string; message: string }[] }>`.
- Rules for `collectItems`: call the reader of each source (a `READERS` record by kind, filled in Task 5 for the other kinds); a failing source adds to `errors` and the others continue; drop items whose date is missing, invalid or older than `maxAgeDays`; drop items already in `seen`; keep the first of items with the same `id`; strip HTML tags from the summary and cut it to 600 characters; return the newest 200 items, newest first.
- RSS reader: use an existing XML parser from `node_modules` if one exists. Otherwise run `bun add fast-xml-parser`. It reads RSS 2.0 (`item`, `pubDate`) and Atom (`entry`, `updated` or `published`).

- [ ] **Step 1: Save one real RSS response** as `sample.rss.xml`: one `GET` of one feed that the builder checked in Task 12's first step (use a feed that is allowed), with the contact header. Trim it to 5 items.
- [ ] **Step 2: Write failing tests** with a fake `fetch` that returns the fixture:
  - `parses the fixture into items with absolute dates`.
  - `drops an item without a date and an item with a date that does not parse` (modify the fixture text in the test).
  - `drops items older than maxAgeDays` (pass `now`).
  - `the same article with utm parameters and with a trailing slash is one item`.
  - `the same article from two sources is returned once`.
  - `a source that throws is reported in errors and the other source still returns items`.
  - `items in the seen store are not returned`.
  - `html in a summary is removed and long summaries are cut to 600 characters`.
- [ ] **Step 3: Run** `bun test src/modules/discovery/collect.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** `collect.ts` and `readers/rss.ts`.
- [ ] **Step 5: Run** the same command and `bun run typecheck`. Expected: PASS.

