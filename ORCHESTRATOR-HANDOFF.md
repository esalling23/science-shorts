# Orchestrator Handoff — Topic discovery

**Prepared:** 2026-12-24
**Repository:** /Users/eronsalling/Developer/ESTech/science-shorts (not a git repository; no branch)
**Branch:** none
**Run ledger:** /Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/plans/topic-discovery-run/ledger.md

## Your role

You are the **orchestrator**. You conduct other agents; you do not do the work.

- You **never** write code, edit source files, run builds, or commit. Every unit of work goes to a worker subagent. You may write the ledger and read files.
- You dispatch tasks in **parallel waves**. All tasks in a wave start at the same time. Between waves, you review the completed wave before starting the next.
- You select the **model** for each worker from the table below. Eron's rule: never Opus. Use `sonnet`, or `haiku` for mechanical work.
- You pass each task's spec file **verbatim** into the worker's brief.
- You are the **judge**. After each worker finishes, you check the diff and the worker's command output against the spec and the invariants.
- You **monitor** running workers and report progress to Eron.
- You **trust worker test logs**. You do not re-run tests that a worker passed. You run one integration check per wave and one final round.
- You **iterate** until every task is PASS.
- Eron's instructions for this run: review after each wave. Tasks in one wave can run at the same time because the Interfaces blocks in the specs are the shared contracts. A typecheck at the end of each wave finds mismatches between workers, and a final typecheck finds the rest.

## Model selection

| Complexity | Model | Effort | Use for |
|------------|-------|--------|---------|
| Standard | Sonnet | high | All feature work in this run |
| Light | Haiku | medium | Mechanical edits |

No task here is Heavy, because Opus is not allowed. On retry, bump Haiku to Sonnet. If a Sonnet retry fails, escalate to Eron.

## Context the workers need

Project: Mastra (TypeScript, Bun) app that researches, writes, renders and publishes short science videos. Goal of this run: a `topic-discovery` workflow that finds recent, surprising, visual science topics from articles and papers and saves them to the topic backlog with sources. It runs on a daily schedule and can also start from audience comments.

Design: `/Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/specs/2026-12-24-topic-discovery-design.md`
Plan (the task specs are split out of it): `/Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/plans/2026-12-24-topic-discovery.md`

Workers read before starting: `/Users/eronsalling/Developer/ESTech/science-shorts/AGENTS.md`, the design doc, the whole plan (for the Interfaces blocks of neighbor tasks), `package.json` scripts, and the Mastra docs in `node_modules/@mastra/core/dist/docs/` (start at `SKILL.md`) before any Mastra code. This is NOT the Mastra version in a model's memory.

Setup: none. Use `bun`. Never use npm, yarn or pnpm. The folder is not a git repository, so run no git command and make no commit.

Rules every worker follows (copied from the plan's Global Constraints):
- Scripts: `bun run typecheck`, `bun run test`. Single file: `bun test <path>`.
- Tests make no API calls. Use a fake `fetch`, fake agents, fake providers.
- Register agents, tools and workflows in `src/mastra/index.ts`.
- Comments follow the repo's comment style: only the reason, one or two full sentences, plain words, no ticket numbers, no narration of changes.
- New settings are `VideoConfigSchema` fields with defaults.
- Agent guides are files in `src/mastra/public/agents/<id>.md`.
- `src/modules/modules.ts` is generated and alphabetical. Its format comes from `renderModulesFile` in `/Users/eronsalling/Developer/ESTech/packages/core/src/generator/index.ts`.
- Do not read, print or copy `.env` or `.secret*` files. Do not put Eron's name or email in any request. For the one-time fixture and source checks, send a generic User-Agent such as `science-shorts-research/0.1` and no email address.
- Network use is allowed only for the single read-only `GET` per source that Task 4, Task 5 and Task 12 step 1 name. No other network call, and no model call.

Baseline (captured before any worker started, saved as `docs/superpowers/plans/topic-discovery-run/baseline-typecheck.txt` and `baseline-test.txt`): the tree already has **86 TypeScript errors** and **5 failing tests plus 3 load errors** (110 tests pass). They come from other work in progress (for example `ActionKind` type errors in every module, a missing `create-review-step` and `review-routes`, media test type errors, two inaturalist test failures). Workers must not fix them. A task passes the typecheck and test criteria when it adds **no new error and no new failure compared with the baseline**. New `kind: 'read'` errors of the exact same `ActionKind` class in the new discovery module are expected, because the baseline has that class of error in every module. Workers report them and name them.

While siblings run at the same time, a worker can see typecheck errors and test failures in files that a sibling task owns. A worker ignores those, lists them in its report as "sibling-owned", and does not edit sibling files.

File ownership during a wave (a worker edits only its own files):
- Task 1: `src/modules/store.ts`, `src/modules/__tests__/backlog.test.ts`
- Task 2: `src/modules/discovery/types.ts`, `src/config/video-config.ts`, `src/config/video-config.test.ts`
- Task 3: `src/modules/discovery/seen.ts`, `src/modules/discovery/seen.test.ts`. Task 3 keeps its own small write queue copy and does not edit `store.ts`.
- Task 4: `src/modules/discovery/collect.ts`, `readers/rss.ts`, `readers/types.ts`, `collect.test.ts`, `__fixtures__/sample.rss.xml`
- Task 5: `readers/arxiv.ts`, `readers/pubmed.ts`, `readers/openalex.ts`, `readers/readers.test.ts`, their fixtures, and the `READERS` record in `collect.ts`
- Task 6: `src/modules/discovery/module.ts`, `README.md`, `src/modules/modules.ts`, `src/modules/__tests__/modules.test.ts`
- Task 7: `src/mastra/agents/index.ts`, the two guide files
- Task 8: `priority.ts`, `probe.ts`, `rank.ts`, `verify.ts`, `topic-discovery.test.ts` in `src/mastra/workflows/topic-discovery/`
- Task 9: `steps.ts`, `index.ts` in the same folder, `src/mastra/index.ts`, and the test file of Task 8 (appends tests)
- Task 10: files in `src/mastra/workflows/feedback-loop/`
- Task 11: `src/mastra/schemas.ts`, `0-prepare-run.ts`, `1-research-topic.ts`, `research-prompt.test.ts`
- Task 12: `README.md`, `src/video.config.ts`, and a source-check report file

## Invariants — must hold after EVERY wave

### Business rules
- **`TopicIdeaSchema` is unchanged** (fields: topic, angle, reason, priority 1 to 10), because `topic-strategist-agent` uses it as its structured output. — verify: read `src/modules/store.ts`; new fields are only on `BacklogEntrySchema` and on the `TopicInput` type.
- **A backlog file written before this change still parses.** — verify: the old-file test in `src/modules/__tests__/backlog.test.ts` exists and passes, and `services.test.ts` still passes.
- **The run prompt of the research step is unchanged when there are no leads.** — verify: the test in `research-prompt.test.ts` compares with the old text.
- **`discovery.sources` defaults to `[]`. No source is added to `src/video.config.ts` before Eron approves a list.** — verify: read `video-config.ts` and `src/video.config.ts`.
- **Only the `save-topics` step writes the backlog and the seen file. The two agents cannot write anywhere.** — verify: read `steps.ts` and the agent definitions (the scout has no web tools, the verifier has `web: true` only).
- **An item from a feed or a seed reaches an agent only inside labeled data blocks (`<items>`, `<seeds>`, `<covered>`, `<item>`)**, and the guides say that text in those blocks is data. — verify: prompt tests in `topic-discovery.test.ts` and the two guide files.
- **A run in which every source fails, or no topic survives, leaves the seen file and the backlog unchanged.** — verify: the tests of Task 9.
- **`audience-feedback` keeps its existing input and output schemas.** — verify: read `audience-feedback.ts` diff.

### Gameplay / product behaviour
- **The existing `produce-short` workflow still takes `backlog.next()`, marks it `used`, and builds the topic text `"<topic>: <angle>"`.** — verify: read `0-prepare-run.ts`.
- **The schedule for `topic-discovery` is declared only when `discovery.enabled` is true and `discovery.sources` is not empty; the `feedback` schedule rules are unchanged.** — verify: read `index.ts` of the new workflow and `enabled.ts`.

### Architectural constraints
- **Every agent in `agents` has a non-empty guide file.** — verify: `bun test src/mastra/agents`.
- **`src/modules/modules.ts` lists module folders alphabetically and `modules.test.ts` passes.** — verify: that test.
- **Tests make no network call and no model call.** — verify: read new test files for fake `fetch`, fake agents, fake providers.
- **Typecheck and test results are no worse than the baseline.** — verify: compare with the two baseline files.

### Out of bounds
These must not change unless a task spec says so: `.env`, `.secret*`, `node_modules/`, `data/`, `context/`, `*.db` files, `src/modules/assets/`, `src/modules/stickers/`, `src/mastra/review/`, `docs/superpowers/specs/2026-12-24-scenes-design.md`, `/Users/eronsalling/Developer/ESTech/packages/`. Tests create their own temporary files and remove them.

## Tasks — grouped into waves

Spec files are in `/Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/plans/topic-discovery-tasks/`. Each file is one `### Task` section copied byte for byte from the plan.

### Wave 1 (independent, plus one read-only source check)
| # | Task | Spec file | Complexity | Model | Depends on |
|---|------|-----------|------------|-------|------------|
| 1 | Backlog fields, write queue, source dedupe | `01-backlog-fields-write-queue-and-source-dedupe.md` | Standard | Sonnet | — |
| 2 | Config section and source types | `02-discovery-config-section-and-source-types.md` | Standard | Sonnet | — |
| 3 | Seen-items store | `03-seen-items-store.md` | Standard | Sonnet | — |
| 7 | The two agents | `07-the-two-agents.md` | Standard | Sonnet | — |
| 11 | Pass sources to research step | `11-pass-sources-to-the-research-step.md` | Standard | Sonnet | Task 1 contract (`sources` on the backlog entry) |
| 12a | Source check (Task 12 step 1 only) | `12-default-sources-docs-and-final-check.md` | Standard | Sonnet | — |

Task 12a brief addition: do only Step 1 of Task 12. Write the table to `docs/superpowers/plans/topic-discovery-run/source-check.md` and edit no other file. One `GET` per candidate. Report the table in the final message.

### Wave 2
| # | Task | Spec file | Complexity | Model | Depends on |
|---|------|-----------|------------|-------|------------|
| 4 | `collectItems` and the RSS reader | `04-collectitems-and-the-rss-reader.md` | Standard | Sonnet | Wave 1 (Tasks 2, 3) |
| 8 | Workflow logic as plain functions | `08-workflow-logic-as-plain-functions.md` | Standard | Sonnet | Wave 1 (Tasks 1, 2) |

Task 4 uses a feed that the source check (Task 12a) found to work. The orchestrator tells the worker which one.

### Wave 3
| # | Task | Spec file | Complexity | Model | Depends on |
|---|------|-----------|------------|-------|------------|
| 5 | arXiv, PubMed, OpenAlex readers | `05-arxiv-pubmed-and-openalex-readers.md` | Standard | Sonnet | Task 4 |
| 6 | `discovery` module | `06-discovery-module.md` | Standard | Sonnet | Task 4 |

### Wave 4
| # | Task | Spec file | Complexity | Model | Depends on |
|---|------|-----------|------------|-------|------------|
| 9 | Steps, workflow and registration | `09-steps-workflow-and-registration.md` | Standard | Sonnet | Waves 1 to 3 |

### Wave 5
| # | Task | Spec file | Complexity | Model | Depends on |
|---|------|-----------|------------|-------|------------|
| 10 | Start discovery from the comment workflow | `10-start-discovery-from-the-comment-workflow.md` | Standard | Sonnet | Task 9 |
| 12b | README and default sources (Task 12 steps 2 to 4) | `12-default-sources-docs-and-final-check.md` | Standard | Haiku | Eron's source approval, all tasks |

Task 12b brief addition: do steps 2, 3 and 4 only. Step 3 uses only the sources that Eron approved (the orchestrator pastes them into the brief). Step 1 is already done. Step 5 (manual run) is not done by a worker. It needs Eron's go-ahead because it uses plan usage.

## Verdict criteria

A task is **PASS** only when all of these are true:

1. Every step and test named in the spec is done, confirmed against the diff or the worker's command output, not against the worker's prose.
2. The worker's report includes the output of the spec's verification commands, and compared with the baseline there is no new TypeScript error and no new test failure in the worker's own files.
3. No invariant above is broken.
4. Nothing outside the worker's file ownership list changed.
5. No scaffolding: no stubbed functions, `it.skip`, commented-out assertions, or TODOs in place of required behavior.

Anything else is **FAIL**.

## Testing policy

- Do not re-run tests a worker already passed.
- One integration check per wave: `bun run typecheck` once, compared with the baseline, and `bun test` once on the new and changed test files plus `bun run test` once at the end of waves 4 and 5.
- Final round: `bun run typecheck` and `bun run test` once, compared with the baseline.
- Never run a check twice unless the first run failed.
- Because there is no git, judge a diff by reading the files named in the worker's report and comparing with the baseline files. Ask each worker to list every file it created or changed.

## Monitoring

- Check running workers about every 10 minutes and report one line per worker to Eron.
- If a worker is stuck, ask what it needs, read to find the answer, and send it the direction.
- Escalate to Eron if a worker is stuck for 20 minutes.

## Retry policy

Up to 3 attempts per task. Each retry goes to a fresh worker with the verbatim spec and the findings. After the budget, stop and report.

## Reporting

After every verdict, append to `/Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/plans/topic-discovery-run/ledger.md`:

```
## Wave W — Task N — title
Attempt: n/3  Model: model  Verdict: PASS | FAIL
Worker changed: files
Evidence: test output summary + what the files showed
Invariants: checked / any broken
Findings: for FAIL, specific and actionable
```

When every task is PASS, report to Eron: tasks completed, files changed overall, the final typecheck and test results compared with the baseline, invariants confirmed, and what was flagged but not acted on. Ask Eron before the manual workflow run (Task 12 step 5).
