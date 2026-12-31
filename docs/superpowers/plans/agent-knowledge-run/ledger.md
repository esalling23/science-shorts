# Agent knowledge run ledger

Plan: docs/superpowers/plans/2026-12-25-agent-knowledge.md
Method: orchestrator, review after waves. Workers: sonnet. No git, no commits.
Brief: each worker reads docs/superpowers/plans/agent-knowledge-tasks/_common.md and its own task file from disk. The files are not changed during the run, so the worker sees the spec byte for byte.
Backups before wave 1: /private/tmp/claude-501/s/339127012174/scratchpad/ak-backup/agents and /private/tmp/claude-501/s/339127012174/scratchpad/ak-backup/knowledge
Baseline for typecheck and tests: docs/superpowers/plans/topic-discovery-run/final-typecheck.txt and final-test.txt

## Wave 1
(started)

### Task 7 (guides: research, scriptwriter, script-reviewer) — PASS, attempt 1, sonnet
Evidence: each guide has the seven headings in order (grep). A diff against the backup shows the only removed rule line is the allowed correction in research-agent.md (visuals that "real stock footage or public-domain photos" can show, now "media which allows commercial use"). The scriptwriter's "Rules:" label line was replaced by the `## Rules` heading. The worker read the three steps and schemas and says it matched every Output field. I have not yet compared the Output fields with the schemas myself.
Open: one unmarked sentence in the scriptwriter's When it fails ("write fewer beats") is the worker's own reading and is not enforced by code.

### Task 9 (guides: scene-writer, scene-check) — PASS, attempt 1, sonnet
Evidence: both guides have the seven headings in order. A diff against the backup shows no removed rule line. The worker cites the schemas (`WrittenScenesSchema`, `SceneSchema`, `SceneNotesSchema`) for the Output sections. I have not compared them with the schemas myself.
Finding for Eron: the scene-check guide's When it fails section is new behavior text. It tells the agent to return one note when it cannot see the frames, and never an empty list. It follows from the existing rule "Report only what you can see", and it is not in the code. Eron decides whether to keep it.

### Task 6 (guides: topic-strategist, topic-scout, topic-verifier) — PASS, attempt 1, sonnet
Evidence: the three guides have the seven headings in order. In a diff against the backup, the lines that look removed in the scout and verifier guides are still in the new files, in the Output section (for example "Do not state a fact that is not in the item" is at line 37 of the scout guide). The verifier keeps all of its rules inline.
Changes to what the agent is told: the strategist guide has a new rule for the case with no videos or comments (starter topics, said in "reason"), as Task 6 asked. This matches the prompt in audience-feedback.ts. The scout guide says the output is an object with one field "topics". The verifier guide says the code is stricter than step 5: a press release or news article alone is dropped even when confirmed is true.
Findings for Eron: two When it fails sentences are the worker's reading of the schemas (the strategist may return an empty list, the scout returns {"topics": []} when no item passes).

### Task 8 (guides: media-scout, media-reviewer, storyboard) — PASS, attempt 1, sonnet
Evidence: seven headings in order in all three guides. The scout's rejection-type rules ([wrong-subject] to [not-here]) are still in the guide, now in Input. I compared the reviewer and storyboard Output sections with `MediaClassificationSchema` and `ShotSchema` in src/mastra/schemas.ts. Every field and enum value matches. The wrapper field `verdicts` comes from agent-review.ts.
Findings for Eron: the reviewer's Input and Rules both describe the candidates, so some content appears twice. No project-rule correction was needed in these guides. The worker made the corrections for Output only (all three guides had no Output section).

### Task 3 (page: research/facts-and-angles) — PASS, attempt 1, sonnet
Evidence: I read the page (128 lines). Frontmatter has a one-line title and description. I checked `src/video.config.ts` (`durationSeconds: 20`) and `src/config/video-config.ts` (`wordsPerSecond` default 2.5). Claims about Shorts that come from lesson research are marked inferred. No email address. The Pexels line is a rule, not a source.
Findings for Eron: (a) `ResearchSchema` has no field for "nothing found", so the page tells the agent to say so in plain text. (b) The scriptwriter guide says to end with a line that makes the viewer want to comment or watch again, and `context/knowledge/scripts.md` says the close has no call to action. This contradiction was there before this run and was not changed.

### Task 5 (page: tools) — PASS, attempt 1, sonnet
Evidence: the worker compared the 28 action ids on the page with the 28 in `src/modules/*/module.ts` (diff printed SAME). I confirmed that `music-generate-samples` has `approval` (`src/modules/music/module.ts:34`) and that `scene-writer-agent` has the three actions in `CONTEXT_PROFILES`. Frontmatter is one line each. Open item on the page: how a dotted profile name becomes a tool name is in `@eeeron/core`, which was out of bounds.
Finding for Eron: `src/mastra/tools/README.md:13-16` says two actions need approval, and the code and the test have three. The README is outside this plan and was not changed.

### Task 2 (pages: topics/evidence-and-sources, source-licences, topics) — PASS, attempt 1, sonnet
Evidence: diff against the backup shows no removed line in `source-licences.md` (10 lines added) or in `topics.md` (2 lines added). `bun test src/modules/discovery/source-checks.test.ts`: 11 pass, 0 fail (worker output). Retraction section is marked inferred, because no first-party page could be read. The two studies that were not opened are cited through `docs/research/` and the page says so.
Findings for Eron: (a) `src/mastra/workflows/topic-discovery/verify.ts:49-71` is stricter than the verifier guide (needs 2 sources with different links and 1 paper or preprint, and a preprint alone needs 2 hosts). The page says so. (b) The NASA terms page limits imagery to editorial use that is not promotional. The register in `src/modules/discovery/source-terms.ts` has verdict `allowed`. Eron decides whether it should be `allowed-with-limits`. (c) PubMed is not in `discovery.sources` in `src/video.config.ts`.

### Task 4 (page: media/selection) — PASS, attempt 1, sonnet
Evidence: diff against the backup shows the only changed line in `video/editing-and-visuals.md` is the added "Related page: [[media/selection]]." I checked the enforcement claims in code: `USABLE_LICENSES` in `src/modules/providers/base/licenses.ts:2` leaves out `cc-by-nc`, `BaseMediaProvider.isUsable` removes results with other licence ids, and `MediaProviderName` has no Pexels. The page states the three project rules as owner rules and says what code enforces. Frontmatter is one line each.
Findings for Eron: (a) The design said nothing in code enforces CC BY-NC exclusion. That is wrong for provider search results, and the page says it is enforced. (b) Two gaps, marked inferred: `MediaCatalog.findByOrganism` and `findContaining` do not check licences, and the scene check allows every asset licence id by default. (c) The Pexels reason ("API keys are frozen") is the owner's statement only. (d) The Pixabay commercial-use claim rests on the provider README, because the licence page extract did not state it in one sentence.

### Task 1 (page: pipeline) — PASS, attempt 1, sonnet
Evidence: I read the whole page (86 lines). The 22 `produce-short` step names match the `.then` and `.dountil` order in `src/mastra/workflows/produce-short/index.ts:29-46`. The review step table has 7 rows. Frontmatter is one line each. The page has no `[[links]]`. The "What an agent never does" section cites the `approval` declarations in the module files.
Finding for Eron: the render step does not use scenes. `grep -in scene` on `src/mastra/workflows/produce-short/steps/8-render-video.ts` finds nothing, and nothing in `src/modules/video` does either. So `scene-writer-agent` and `scene-check-agent` do work that cannot change the video yet. The page says this under "Not known". `scenes.enabled` is false by default (`src/config/video-config.ts:127`). Also: the `README.md` step table differs from the code (`human-review` against 7 review steps). The page follows the code.

## Wave 1 review
All 9 tasks PASS at attempt 1. Pages exist at every contract name: pipeline, tools, topics/evidence-and-sources, research/facts-and-angles, media/selection. Existing pages changed: topics/source-licences (10 lines added, none removed), topics (2 added), video/editing-and-visuals (1 link added). The email and Pexels grep over context/knowledge finds only sentences that say Pexels is not used. Guide link check is Task 10.

## Wave 2
(started: Task 10)

### Task 10 (guide test and final checks) — PASS, attempt 1, sonnet
Evidence: I ran `bun test src/mastra/agents/guides.test.ts` myself: 5 pass, 0 fail, 202 expect calls. The worker's saved typecheck output has 69 `error TS` lines (baseline 85) and no line that the baseline lacks (worker used `comm`). Full `bun test`: 271 pass, 2 fail; both failures are inaturalist tests that are also in the baseline. `bun run context:sync`: no problems; project source 5 created, 3 updated, 14 unchanged. The grep for emails and Pexels: no email; four Pexels matches, each in a sentence that says Pexels is not used. The test reads agent ids as text, because importing `src/mastra/context/index.ts` runs the sync.

## Final round
All 10 tasks PASS. No guide and no page was edited by Task 10. No model call, no git command, no commit.
