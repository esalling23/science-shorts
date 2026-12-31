### Task 3: Seen-items store

**Files:**
- Create: `src/modules/discovery/seen.ts`, `src/modules/discovery/seen.test.ts`

**Interfaces:**
- Consumes: `JsonListStore` (`src/modules/store.ts`).
- Produces: `class SeenItems { constructor(filePath: string); known(ids: string[]): Promise<Set<string>>; record(ids: string[], now?: Date): Promise<void>; count(): Promise<number> }`. An entry is `{ id: string, seenAt: string }`. `record` removes entries older than 60 days, and its writes go through the same kind of per-file queue as Task 1.

- [ ] **Step 1: Write failing tests:** `known returns only recorded ids`; `record removes entries older than 60 days` (pass `now`); `two record calls at the same time keep every id`.
- [ ] **Step 2: Run** `bun test src/modules/discovery/seen.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `SeenItems`. If a third module needs the write queue, move it to one shared helper in `src/modules/` and use it in Tasks 1 and 3. Otherwise keep the two copies small.
- [ ] **Step 4: Run** the same command. Expected: PASS.

