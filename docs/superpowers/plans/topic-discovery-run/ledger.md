# Run ledger — topic discovery

Baseline (2026-12-24, before any worker): `bun run typecheck` reports 86 errors. `bun run test` reports 110 pass, 5 fail, 3 errors (20 files). Full output: `baseline-typecheck.txt`, `baseline-test.txt` in this folder. The failures come from other work in progress, not from this run.

Plan: 5 waves. Wave 1: tasks 1, 2, 3, 7, 11, 12a. Wave 2: 4, 8. Wave 3: 5, 6. Wave 4: 9. Wave 5: 10, 12b.

## Wave 1 — Task 1 — Backlog fields, write queue, source dedupe
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/store.ts, src/modules/__tests__/backlog.test.ts (new)
Evidence: worker output shows the new file failing before the change, then 7 of 7 pass; `bun test src/modules/__tests__` 15 of 15 pass. I read store.ts: TopicIdeaSchema unchanged; optional origin, sources, visualProbe only on BacklogEntrySchema; per-file queue for add and mark; source-URL dedupe.
Invariants: checked, none broken.
Findings: not a failure. The worker defined `{ title, url }` again in BacklogSourceSchema, which the spec allows if importing causes a cycle. Duplicates inside one `add` batch are not compared with each other. Task 9 must not rely on that.

## Wave 1 — Task 2 — Config section and source types
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/discovery/types.ts (new), src/config/video-config.ts, src/config/video-config.test.ts
Evidence: worker output shows 4 of 11 failing before, 11 of 11 passing after. I read types.ts and the discovery section of video-config.ts: defaults match the spec, sources default to [], duplicate ids rejected by superRefine. src/video.config.ts not changed.
Invariants: checked, none broken.

## Wave 1 — Task 3 — Seen-items store
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/discovery/seen.ts, seen.test.ts (new)
Evidence: worker output shows the test file failing to load before, 5 of 5 passing after. I read seen.ts: own write queue, entries older than 60 days removed on record, store.ts not edited.
Invariants: checked, none broken.
Findings: not a failure. Recording a known id again refreshes its seenAt date.

## Wave 1 — Task 11 — Pass sources to research step
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/mastra/schemas.ts, steps/0-prepare-run.ts, steps/1-research-topic.ts, steps/research-prompt.test.ts (new)
Evidence: worker output shows the targeted test failing before and 14 of 14 passing after. I read the three files: `leads` optional on RunContextSchema; `researchPrompt` returns the old text when there are no leads; prepareRun sets leads only from backlog entries and keeps `backlog.next()`, `mark(..., 'used')` and the `"<topic>: <angle>"` text.
Invariants: checked, none broken.

## Wave 1 — Task 7 (+7b) — The two agents
Attempt: 1/3 (7b follow-up: haiku, 1 attempt)  Model: sonnet, haiku  Verdict: PASS
Worker changed: src/mastra/agents/index.ts, src/mastra/public/agents/topic-scout-agent.md and topic-verifier-agent.md (new); 7b: src/mastra/context/index.ts (two ids added to the profile list)
Evidence: first worker reported `bun test src/mastra/agents` failing with UNKNOWN_AGENT because the context module rejects agent ids that are not in CONTEXT_PROFILES. The plan did not list that file. A follow-up worker added the two ids as read-only profiles. Its output shows `bun test src/mastra/agents` 10 of 10 and `bun test src/mastra/context` 5 of 5. I read both agent definitions (scout has no web; verifier has web: true and maxSteps 20), the profile list (the `writers` set is unchanged), and both guides (data blocks named and called data, output fields match the Task 8 contract).
Invariants: checked, none broken.
Findings: plan gap, now fixed. Tasks that add agents need an entry in src/mastra/context/index.ts.

## Wave 1 — Task 12a — Source check (Task 12 step 1)
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: docs/superpowers/plans/topic-discovery-run/source-check.md and samples/ (5 files). No source file edited, src/video.config.ts not changed.
Evidence: I read source-check.md in full. Every request used `User-Agent: science-shorts-research/0.1`. A search of the report and the samples finds no email address and no personal name. Result: 5 of 7 sources usable (Phys.org, NASA news, arXiv, PubMed, OpenAlex). EurekAlert has no working feed and its terms forbid this use. Quanta's terms forbid automated collection.
Invariants: checked, none broken.
Findings (the worker made more than one GET per source, which the spec allows only to produce usable samples): OpenAlex `search=` returns 429 for anonymous callers, OpenAlex newest-first returns future-dated works (needs `to_publication_date`), OpenAlex abstracts are `abstract_inverted_index`, PubMed `sort=date` is ignored (use `sort=pub_date`) and `esearch` returns ids only. Feeds are short (Phys.org about 1 day), so a daily run must not skip days.
Open for Eron: default sources, and whether to send `tool=science-shorts-research` to PubMed.

## Wave 1 — integration check
Typecheck: 85 `error TS` lines now, 86 in the baseline. The one line not in the baseline is in 6b-generate-music.ts and is the same error as a baseline line with a changed type text (another session added a `seed` field). No error is in a file this run changed. Two baseline lines are gone (cloud-run-job, same 6b line), caused by other sessions.
Tests: `bun test` on the 6 new or changed test files: 38 pass, 0 fail.
Wave 1 result: PASS. Output saved in wave1-typecheck.txt.

## Wave 2 — Task 8 — Workflow logic as plain functions
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/mastra/workflows/topic-discovery/priority.ts, probe.ts, rank.ts, verify.ts, topic-discovery.test.ts (all new)
Evidence: worker output shows the test file failing to load before and 20 of 20 passing after. I read the four files. computePriority matches the formula, rounds and clamps to 1 to 10. probeVisuals runs the first 2 queries per subject, counts by catalogKey, a failing provider counts as zero. rankItems drops unknown and repeated ids, keeps at most `shortlist`, and puts each item as one JSON line inside <items>, with "<" escaped so a feed text cannot close the block. verifyItems uses a worker pool for the concurrency limit, requires 2 distinct urls, a peer-reviewed or preprint source, and 2 hosts when there is no peer-reviewed source, and fills publishedAt from the item. No agent is imported and nothing is written.
Invariants: checked, none broken.
Findings (not failures): rankItems asks the agent for `{ topics: RankedItem[] }`. The scout guide does not name the wrapper, but the schema passed to structuredOutput defines it, so it still works. `StructuredAgent` is exported from rank.ts and re-exported from verify.ts.

## Wave 2 — Task 4 — collectItems and the RSS reader
Attempt: 1/3  Model: sonnet  Verdict: FAIL
Worker changed: src/modules/discovery/collect.ts, readers/rss.ts, readers/types.ts, collect.test.ts, __fixtures__/sample.rss.xml (all new); package.json and bun.lock (`bun add fast-xml-parser`, which the spec allows).
Evidence: worker output shows 14 of 14 passing. I read the files: the rules of the spec are implemented. But collect.ts imports readers/rss.ts, and readers/rss.ts imports `itemId` from collect.ts. I ran a one-line test that imports readers/rss.ts first. It fails with `ReferenceError: Cannot access 'readRss' before initialization` at collect.ts:20. Task 5's readers.test.ts will import the readers directly, so it will hit this error. The spec's own tests do not catch it because they import collect.ts first.
Findings for the retry: move `canonicalUrl` and `itemId` into a new file with no imports from collect.ts or readers, and re-export them from collect.ts so the interface of the spec still holds. Add a test that imports readers/rss.ts first.

## Wave 2 — Task 4 (attempt 2) — import cycle fixed
Attempt: 2/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/discovery/item-id.ts (new), collect.ts (re-exports canonicalUrl and itemId), readers/rss.ts (imports from ../item-id), readers/import-order.test.ts (new).
Evidence: worker output shows the new test failing with the ReferenceError before the fix and passing after. I read item-id.ts (imports only node:crypto), the head of collect.ts and rss.ts, and the new test. `bun test` on src/modules/discovery, src/mastra/workflows/topic-discovery and backlog.test.ts: 47 pass, 0 fail.
Invariants: checked, none broken.

## Wave 2 — integration check
Typecheck: 85 `error TS` lines, 86 in the baseline. No error in src/modules/discovery or src/mastra/workflows/topic-discovery. The one line not in the baseline is the same 6b-generate-music.ts line as in Wave 1 (another session's change). Saved as wave2-typecheck.txt.
Tests: 47 pass, 0 fail on the discovery, topic-discovery and backlog test files.
Wave 2 result: PASS.

## Wave 3 — Task 6 — discovery module
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/discovery/module.ts, README.md (new); src/modules/modules.ts (regenerated); src/modules/__tests__/modules.test.ts (one test added)
Evidence: worker output shows the new test failing before (3 pass, 1 fail) and `bun test src/modules/__tests__` at 16 pass, 0 fail after, including `modules.ts lists every module folder`. I read module.ts (id `discovery`; `collect` and `seen` are ActionKind.Read; `collect` only calls collectItems and does not write the seen file) and modules.ts (`discovery` is between `captions` and `music`) and the test (temp folder, removed in `finally`).
Invariants: checked, none broken.
Findings: modules.ts now also lists `scenes`, because src/modules/scenes/module.ts exists and the generator and the test require every module folder. Another session owns the scenes module. If that session regenerates modules.ts, the result is the same.

## Wave 3 — Task 5 — arXiv, PubMed and OpenAlex readers
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/discovery/readers/arxiv.ts, pubmed.ts, openalex.ts, readers.test.ts, and the fixtures sample.arxiv.xml, sample.pubmed-search.json, sample.pubmed-summary.json, sample.openalex.json (all new); src/modules/discovery/collect.ts (READERS now maps all four kinds).
Evidence: worker output shows 33 pass and 1 fail before registering the readers in collect.ts, and 34 of 34 after. I read the three readers and the READERS record. arXiv keeps a 3-second gap between requests and uses https without the version suffix. PubMed sends `tool=science-shorts-research` and no email, uses `sort=pub_date`, moves a future date back to now, and makes no second request when there are no ids. OpenAlex appends the dates and `has_abstract:true` to the filter, never uses `search=`, rebuilds the abstract from `abstract_inverted_index`, and throws on HTTP 429. Each reader imports `itemId` from ../item-id, so the import cycle of Task 4 does not return. The fixtures have no author names and no email address. No network call was made.
Invariants: checked, none broken.

## Wave 3 — integration check
Typecheck: 85 `error TS` lines, 86 in the baseline. I compared both lists with `(line,col)` removed. One line is not in the baseline: the 6b-generate-music.ts TS2322 line, whose type text now has a `seed` field (another session's change). Two baseline lines are gone (the same 6b line with the old type text, and cloud-run-job.test.ts). No error is in src/modules/discovery, src/mastra/workflows/topic-discovery, src/modules/modules.ts or src/modules/__tests__. Saved as wave3-typecheck.txt.
Tests: `bun test src/modules/discovery src/modules/__tests__ src/mastra/workflows/topic-discovery`: 70 pass, 0 fail, 9 files.
Wave 3 result: PASS.

## Wave 4 — Task 9 — steps, workflow and registration
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/mastra/workflows/topic-discovery/steps.ts, index.ts (new); src/mastra/index.ts (registers topicDiscoveryWorkflow); topic-discovery.test.ts (9 tests added, none changed).
Evidence: worker output shows the test file failing to load before (missing ./steps) and 29 of 29 passing after. I read steps.ts, index.ts and src/mastra/index.ts. The step ids are collect-items, rank-items, verify-items, probe-visuals and save-topics. Only save-topics writes to disk (backlog first, then the seen file for every ranked id). collect-items throws only when no item was collected and the error count is at least the source count. selectTopicsToSave computes the priority with computePriority, sorts, removes a repeated topic or source URL inside the batch (the backlog does not), and keeps maxNewTopics. The schedule is declared only when discovery.enabled is true and discovery.sources is not empty, and index.ts logs one console.warn otherwise. enabled.ts is unchanged.
Invariants: checked, none broken.

## Wave 4 — integration check
Typecheck: 85 `error TS` lines, 86 in the baseline. No error in src/modules/discovery, src/mastra/workflows/topic-discovery, src/mastra/index.ts, src/mastra/agents or src/mastra/context. Only difference from the baseline: the same 6b-generate-music.ts line with a changed type text, and cloud-run-job.test.ts gone (other sessions). Saved as wave4-typecheck.txt.
Tests: `bun test src/modules/discovery src/modules/__tests__ src/mastra/workflows src/config src/modules/store`: 106 pass, 0 fail, 13 files.
Note: the worker saw 2 failing ScenesModule tests in a full `bun test`. They belong to another session's scenes module. I will compare the full run with the baseline in the final round.
Wave 4 result: PASS.

## Wave 5 — Task 10 — start-discovery step
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/mastra/workflows/feedback-loop/audience-feedback.ts, enabled.ts; seeds.test.ts (new).
Evidence: worker output shows the test file failing before (missing export `seedsFromIdeas`) and 7 of 7 passing after, plus an import-order check in both directions. I read the code: `seedsFromIdeas` returns "<topic>: <reason>", `addAudienceIdeas` sets `origin: 'audience'`, `startDiscoveryRun` starts nothing when there are no seeds or discovery is disabled and only logs a failed run, `startDiscovery` is the last step in enabled.ts, and the input schema, the output schema and the feedback schedule rule are unchanged. The step is a run started from inside a step (a nested step would change the workflow output).
Invariants: checked, none broken.
Finding: `saveTopics` declares `added` as `TopicIdeaSchema[]`, so the step output drops `origin` from the returned list. The saved file has it.

## Wave 5 — Task 12b — README and default sources (with a follow-up edit by a haiku worker)
Attempt: 1/3  Model: sonnet, then haiku for two arXiv entries  Verdict: PASS
Worker changed: README.md (topic-discovery section, config sections list, sources table, modules and agents), src/video.config.ts (7 sources).
Evidence: I read the `discovery.sources` array and the README lines. Sources: phys-org, nasa-news (rss), arxiv-astro-ph-co (tested in source-check.md), arxiv-q-bio-pe and arxiv-physics-pop-ph (NOT tested live: the source check only covered astro-ph.CO), pubmed-astronomy, openalex-astronomy. EurekAlert and Quanta are not added. README states the Phys.org credit requirement. `bun test src/config`: 12 pass.
Invariants: checked, none broken.

## Final round
Typecheck: 85 `error TS` lines, 86 in the baseline. No error in any file this run created or changed. Differences from the baseline: the 6b-generate-music.ts line with a changed type text, and cloud-run-job.test.ts gone (other sessions). Saved as final-typecheck.txt.
Tests: `bun test`: 218 pass, 4 fail, 2 load errors, 222 tests in 31 files. The failures and errors are the baseline's: 2 inaturalist tests, 2 `expect().toBe` failures, and the missing create-review-step and review-routes modules. Saved as final-test.txt.
Run result: all 12 tasks PASS. Open: Task 12 step 5 (manual run) needs Eron's go-ahead.

## Task 12 step 5 — manual run (approved by Eron)
Worker: sonnet. Result: status success, 138 s. Counts: collected 143, shortlisted 8, confirmed 1, withMedia 1, saved 1. errors: none. All 7 sources returned items (phys-org 30, openalex 25, arxiv-astro-ph-co 25, arxiv-q-bio-pe 25, pubmed 24, nasa 10, arxiv-physics-pop-ph 4).
Saved topic: "Vertical pupils in mammals", priority 8, 3 sources (Phys.org, a peer-reviewed paper, ScienceAlert), 23 media candidates.
Seen file: 0 ids before, 9 after.
Findings: (1) `mastra dev` runs with its working directory at src/mastra/public, so the relative paths `data/topic-backlog.json` and `data/discovery-seen.json` resolve to src/mastra/public/data/. The existing backlog and published-log paths use the same relative form, so this is how the project already behaves. (2) When the dev server started, it ran the scheduled audience-feedback workflow as a missed-schedule catch-up. That run was not requested. It added 5 topics with origin 'audience' to the same backlog file. (3) Startup message: context source "core" folder /Users/eronsalling/Developer/ESTech/packages/context does not exist (not related to this run).

## Follow-up — starter origin and no discovery without comments (requested by Eron after the manual run)
Attempt: 1/3  Model: sonnet  Verdict: PASS
Worker changed: src/modules/store.ts (origin value 'starter'), src/mastra/workflows/topic-discovery/steps.ts (same enum), src/mastra/workflows/feedback-loop/audience-feedback.ts (`hasAudienceComments`, `addIdeasWithOrigin`, `hasComments` option), seeds.test.ts (12 tests), README.md (audience-feedback steps 3 and 4), the design doc (origin list).
Evidence: worker output shows the test file failing before (missing export `addIdeasWithOrigin`) and 12 of 12 passing after. I read the code: `save-topics` labels ideas 'audience' only when a video has a comment and 'starter' otherwise; `startDiscoveryRun` starts nothing without comments, without seeds or when discovery is disabled; input and output schemas unchanged. My own run of `bun test src/mastra/workflows src/modules`: 200 pass, 2 fail (the two baseline inaturalist tests). `bun run typecheck`: the only feedback-loop error is the baseline `enabled.ts(16,9)`; no error in store.ts, topic-discovery, modules/discovery or video.config.ts.
Not changed (data): the 5 entries already in src/mastra/public/data/topic-backlog.json still say origin 'audience'.

## Follow-up — relabel of the five starter entries (requested by Eron)
Attempt: 1/3  Model: haiku  Verdict: PASS
Evidence: I read src/mastra/public/data/topic-backlog.json after the worker's report. The five entries (tardigrades, octopus, bacterial cells, bananas, honey) now have origin 'starter'. "Vertical pupils in mammals" has origin 'discovery'. The worker's diff against its backup showed only five changed lines, each changing only the origin value. Backup: /private/tmp/claude-501/s/339127012174/scratchpad/prerun-backup/topic-backlog.before-relabel.json
