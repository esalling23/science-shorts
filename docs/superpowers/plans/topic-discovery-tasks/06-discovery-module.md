### Task 6: `discovery` module

**Files:**
- Create: `src/modules/discovery/module.ts`, `src/modules/discovery/README.md`
- Modify: `src/modules/modules.ts` (regenerated), `src/modules/__tests__/modules.test.ts` (add one test)

**Interfaces:**
- Consumes: `collectItems`, `SeenItems`, `DiscoverySourceSchema`.
- Produces: `export default class DiscoveryModule extends Module`, `id = 'discovery'`, with actions:
  - `collect` (`kind: 'read'`): input `{ sources: DiscoverySource[], maxAgeDays: number, seenPath: string }`, returns the result of `collectItems`.
  - `seen` (`kind: 'read'`): input `{ seenPath: string }`, returns `{ count: number }`.
- Follow `src/modules/music/module.ts` for the class shape.

- [ ] **Step 1: Write the failing test** in `modules.test.ts`: `the discovery collect action returns items through the registry`. It runs `new Registry(ALL_MODULES).runAction('discovery', 'seen', { seenPath: <temp file> })` and expects `outcome.ok` true and `result.count` 0.
- [ ] **Step 2: Run** `bun test src/modules/__tests__/modules.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the module, then regenerate `modules.ts` so `discovery` is listed after `captions` and before `music`. Write the README in the style of `src/modules/assets/README.md`: what it does, the actions, the source kinds, the files.
- [ ] **Step 4: Run** `bun test src/modules/__tests__` and `bun run typecheck`. Expected: PASS, including `modules.ts lists every module folder`.

