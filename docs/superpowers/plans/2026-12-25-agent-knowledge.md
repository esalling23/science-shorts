# Agent Knowledge and Guides Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Each task is a file in `docs/superpowers/plans/agent-knowledge-tasks/`. `_common.md` in that folder is the brief that every worker reads before its task.

**Goal:** Rewrite the 11 agent guides to one structure that names the knowledge pages each agent reads, add the five missing knowledge pages, and add one test that checks the guides.

**Architecture:** Guides stay in `src/mastra/public/agents/` and keep their rules inline. Pages go in `context/knowledge/` and are loaded by the existing context sync. Guides and pages do not depend on each other at write time, because the page names are fixed in the Interfaces blocks of the tasks. A final task checks that every name resolves.

**Tech Stack:** Markdown, Bun, TypeScript, `bun test`, `@eeeron/core/context`.

**Spec:** `/Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/specs/2026-12-25-agent-knowledge-design.md`

## Global Constraints

- Use `bun`, never npm, yarn or pnpm. The scripts are `typecheck`, `test` and `context:sync`.
- No git commands and no commits. The project is not a git repository. No `Co-Authored-By` trailer anywhere.
- No model call, no network call except the web reading that `_common.md` allows for pages, and no `bun run dev`.
- Page frontmatter: `title` and `description`, each on one line, with no `>` or `|` block value.
- Guide headings, in this order: `## Role`, `## Input`, `## Read first`, `## Rules`, `## Output`, `## When it fails`, `## Example`.
- A guide keeps its rules inline and in their current words. Only two corrections are allowed: an Output section that does not match the Zod schema, and a rule that contradicts a project rule (media must allow commercial use, Pexels is not used). Each correction is listed in the worker's report.
- No personal data in any file. No email address, name or account id.
- Page names (the shared contract): `pipeline`, `tools`, `topics/evidence-and-sources`, `research/facts-and-angles`, `media/selection`. Existing pages: `topics`, `topics/judging-a-topic`, `topics/finding-topics`, `topics/trends`, `topics/source-licences`, `scripts`, `scripts/hooks`, `scripts/wording`, `scripts/creative`, `video/length`, `video/narration`, `video/editing-and-visuals`, `publishing/metrics`, `scenes`.
- Workers use the model sonnet or haiku, never Opus.

## Review Focus

These are the failure modes that no single task's checks cover. The judge checks each one after the wave.

1. A guide's Output section lists a field that the Zod schema does not have, or misses a required one. The agent then returns a value that the step rejects. Each guide task compares its guide with the schema, and the judge reads the schema for the three riskiest guides: verifier, media-reviewer and storyboard.
2. A guide names a page with a wrong path, such as `[[topics/evidence]]`. Task 10's test fails on this.
3. A guide rule was removed or reworded while the worker added sections. The judge compares each guide with the backup copy that the orchestrator makes before the wave.
4. A page states a claim with no source, or states a media rule as enforced when no code enforces it. The judge reads the "inferred" marks of `media/selection` and `topics/evidence-and-sources`.
5. A page contains text copied from a web page that reads like an instruction. The judge reads each web-sourced paragraph.

## Waves

Eight tasks write disjoint files, so they run at the same time as one wave. The page names are the shared contract.

| Wave | Tasks | Model | Files |
|---|---|---|---|
| 1 | Task 1, `01-pipeline-page.md` | sonnet | `context/knowledge/pipeline.md` |
| 1 | Task 2, `02-evidence-and-source-terms.md` | sonnet | `topics/evidence-and-sources.md`, `topics/source-licences.md`, `topics.md` |
| 1 | Task 3, `03-research-facts-and-angles.md` | sonnet | `research/facts-and-angles.md` |
| 1 | Task 4, `04-media-selection-page.md` | sonnet | `media/selection.md`, `video/editing-and-visuals.md` |
| 1 | Task 5, `05-tools-page.md` | sonnet | `tools.md` |
| 1 | Task 6, `06-guides-topic-agents.md` | sonnet | 3 guides |
| 1 | Task 7, `07-guides-script-agents.md` | sonnet | 3 guides |
| 1 | Task 8, `08-guides-media-agents.md` | sonnet | 3 guides |
| 1 | Task 9, `09-guides-scene-agents.md` | sonnet | 2 guides |
| 2 | Task 10, `10-guide-test-and-final-checks.md` | sonnet | `src/mastra/agents/guides.test.ts` |

Wave 2 starts after every wave 1 task has a PASS verdict, because the test and the final checks read all files.

## Tasks

The full text of each task, with its files, interfaces, steps and commands, is in the task files. The one-line summary of each:

- **Task 1:** write the `pipeline` page from the three workflows.
- **Task 2:** write `topics/evidence-and-sources`, add the discovery source terms to `topics/source-licences`, and add child links to `topics`.
- **Task 3:** write `research/facts-and-angles`.
- **Task 4:** write `media/selection` with the project media rules, and link it from `video/editing-and-visuals`.
- **Task 5:** write `tools` from the module files and the context profiles.
- **Tasks 6 to 9:** rewrite the 11 guides.
- **Task 10:** write `guides.test.ts`, then run the typecheck, the full tests, `context:sync` and a search for personal data and Pexels.

## Self-review

- Spec coverage: guide structure (Tasks 6 to 9), five pages (Tasks 1 to 5), the source-terms update (Task 2), the test (Task 10), verification commands (Task 10). The Open items of the spec are decided in the design (rules stay inline) or in `_common.md` (research effort).
- Type consistency: page names are written once in Global Constraints and copied into each task's Interfaces block.
- Proportion: the plan is short because the task files hold the detail.
