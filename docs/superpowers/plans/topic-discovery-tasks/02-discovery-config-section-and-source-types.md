### Task 2: `discovery` config section and source types

**Files:**
- Create: `src/modules/discovery/types.ts`
- Modify: `src/config/video-config.ts` (add the section after `feedback`), `src/config/video-config.test.ts`

**Interfaces:**
- Produces, in `types.ts`:
  - `DiscoveryItemSchema = { id: string, url: string, title: string, summary: string, publishedAt: string (ISO), sourceId: string, kind: 'news' | 'paper' }`.
  - `DiscoverySourceSchema`: a `z.discriminatedUnion('kind', ...)` of `rss` (`url`), `arxiv` (`query`), `pubmed` (`query`) and `openalex` (`query`). Every variant also has `id: string (min 1)` and `label: string`.
  - `type DiscoveryItem`, `type DiscoverySource`.
- Produces, in `VideoConfigSchema`, section `discovery`: `enabled` (true), `cron`, `timezone`, `maxAgeDays` (int 1 to 60), `shortlist` (int 1 to 20), `maxNewTopics` (int 1 to 20), `minVisualCandidates` (int 0 to 20), `sources: DiscoverySource[]` (default `[]`, ids must be unique), `seenPath` (default `'data/discovery-seen.json'`).

- [ ] **Step 1: Write failing tests** in `video-config.test.ts`: the defaults above; `mergeVideoConfig(base, { discovery: { shortlist: 3 } })` keeps the other fields; two sources with the same `id` throw; a source of kind `rss` without `url` throws.
- [ ] **Step 2: Run** `bun test src/config`. Expected: FAIL.
- [ ] **Step 3: Implement** the types and the config section. The unique-id rule is a `superRefine` on `sources`.
- [ ] **Step 4: Run** `bun test src/config` and `bun run typecheck`. Expected: PASS.

