### Task 1: Backlog fields, write queue and source dedupe

**Files:**
- Modify: `src/modules/store.ts`
- Create: `src/modules/__tests__/backlog.test.ts`

**Interfaces:**
- Produces, in `store.ts`:
  - `BacklogSourceSchema = SourceSchema.extend({ kind: 'news' | 'paper', evidence: 'peer-reviewed' | 'preprint' | 'press-release' | 'news', publishedAt: string })`. `SourceSchema` is in `src/mastra/schemas.ts:14`. If importing it makes an import cycle, define `{ title, url }` again in `store.ts`.
  - `VisualProbeSchema = { candidates: number (int, min 0), queries: string[] }`.
  - `type TopicInput = TopicIdea & { origin?: 'audience' | 'discovery'; sources?: BacklogSource[]; visualProbe?: VisualProbe }`.
  - `BacklogEntrySchema` gets the same three optional fields. `TopicIdeaSchema` does not change, because `topic-strategist-agent` uses it as its output schema.
  - `TopicBacklog.add(ideas: TopicInput[]): Promise<TopicInput[]>`.

- [ ] **Step 1: Write the failing tests** in `backlog.test.ts`, each with a temporary backlog file:
  - `add keeps both entries when two calls run at the same time`: `await Promise.all([backlog.add([A]), backlog.add([B])])`, then `list()` has 2 entries.
  - `mark and add running together lose no change`: same pattern with `mark`.
  - `an old file without the new fields still parses`: write a JSON file with the old entry shape, `list()` returns it.
  - `an idea whose source url is already in the backlog is dropped`: first idea has `sources: [{ url: 'https://a.example/x', ... }]`. A second idea with a different topic and the same url returns `[]` from `add`.
  - `extra fields are saved`: `origin`, `sources` and `visualProbe` are in the file after `add`.
- [ ] **Step 2: Run** `bun test src/modules/__tests__/backlog.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the schemas, and a per-file write queue in `TopicBacklog`. The queue is a module-level `Map<string, Promise<unknown>>` keyed by the resolved path, copied from `MediaCatalog.ts:106` and `:209`. `add` and `mark` run inside the queue, and a rejected call must not block the next call. `add` drops an idea when its lowercase topic is known (existing behavior) or when any of its `sources[].url` is in an existing entry's sources.
- [ ] **Step 4: Run** `bun test src/modules/__tests__` (this includes the old backlog test in `services.test.ts`). Expected: PASS.

