# Design: topic discovery

**Status: Proposal. Nothing in this page is built. Decided on 2026-12-24: a good topic is a surprising fact that has usable footage or photos, and that was published recently. Build approach C (feed collectors, then ranking, then a fact check and a media availability check). Items marked "My call" were chosen by the author and are open to change. Items marked Open need a decision.**

Today the `audience-feedback` workflow adds topics to the backlog only from YouTube comments and statistics. This design adds a second workflow, `topic-discovery`, that finds new topics in recently published articles and papers. It runs every day on its own, and `audience-feedback` can also start it with themes from the comments. A discovered topic is saved to the same backlog, with the source links it came from, so `produce-short` uses it without changes to how it picks a topic. Before a topic is saved, the workflow reads the source to confirm the fact and searches the media providers to confirm that footage or photos exist.

## Words used on this page

- **Backlog:** the file `data/topic-backlog.json`. `produce-short` takes the pending entry with the highest priority.
- **Item:** one article or paper from a source, saved as a title, a short summary, a link and a date.
- **Source:** a place that publishes items, such as an RSS feed or a paper search API.
- **Seed:** a short text that steers a discovery run, such as a question that many viewers asked in comments.
- **Shortlist:** the items that the ranking agent selects for the fact check.
- **Visual probe:** a search of the configured media providers for the subject of a topic. It counts the candidates that pass the license and size rules. It does not download or look at any media.

## What exists today

All of this was read from code, not run.

- **Feedback workflow.** `src/mastra/workflows/feedback-loop/audience-feedback.ts` has three steps: `readChannelSignals` (line 24), `suggestTopics` (line 42) and `saveTopics` (line 63). `src/mastra/workflows/feedback-loop/enabled.ts:13` gives it a schedule from `feedback.cron` (default `0 9 * * *`, New York time).
- **Topic strategist.** `topic-strategist-agent` (`src/mastra/agents/index.ts:49`) has no web tools. Its guide requires every topic to be a true, verifiable fact.
- **Backlog.** `BacklogEntrySchema` (`src/modules/store.ts:12`) has `topic`, `angle`, `reason`, `priority`, `addedAt` and `status`. `reason` is described as "Which audience signal supports this topic" (line 8). `TopicBacklog.add` (line 63) reads the whole file, removes ideas whose lowercase topic text is already in it, and writes the file back. Writes are not queued.
- **Write queue pattern.** `MediaCatalog` queues writes to one file inside the process (`src/modules/providers/catalog/MediaCatalog.ts:106` and `:209`).
- **Topic use.** `prepareRun` (`src/mastra/workflows/produce-short/steps/0-prepare-run.ts`) takes `backlog.next()`, marks it `used`, and uses the text `"<topic>: <angle>"`. Nothing else about the entry reaches the run.
- **Research.** `research-agent` has `web: true` and returns facts with source URLs. `research.minSources` is 2 (`src/config/video-config.ts`).
- **Media providers.** `createMediaProviders(config.media)` (`src/modules/providers/index.ts`) returns providers with a `search(options)` method. Each provider filters by license and by `minShortSide`, and saves results in a search cache for `media.cacheTtlHours` (default 168).
- **Source type.** `SourceSchema` (`src/mastra/schemas.ts:14`) is `{ title, url }`.
- **Config.** All settings are one zod schema, `VideoConfigSchema`. The `feedback` section starts at `src/config/video-config.ts:159`. A run can override any section.

## Goals, non-goals and anti-goals

**Goals**
- Every day, add a few topics that are surprising, have usable media, and rest on a source published recently.
- Each saved topic has the source links it came from, and the research step starts from them.
- The same workflow runs on its own and with seeds from comments.
- A person can see in Mastra Studio how many items each step kept and dropped.

**Non-goals**
- Reading full article text into the repository. Only title, summary and link are saved.
- A review page for the backlog. Backlog review is not part of this design.
- Replacing `topic-strategist-agent`. It stays the audience path.
- Downloading or judging media. The media review later in `produce-short` does that.

**Anti-goals** (the design has failed if this happens, even when it runs)
- Topics that reach `find-media` and then fail because no footage or photos exist.
- Hype or unverified claims, such as a press release that overstates a paper, reaching the backlog as facts.
- Near-duplicate topics filling the backlog.
- Two workflows writing the backlog at the same time and losing entries.

## Approaches

- **A. One agent with web search.** A `topic-scout-agent` with `web: true` searches, reads and returns ideas. Smallest change. The sources it uses vary each day, nobody can see which were checked, and every run uses Claude plan usage for the search.
- **B. Feed collectors, then ranking.** Fixed sources are fetched by code. An agent scores the items. Repeatable and cheap. It has no check that media exists, so unusable topics get saved.
- **C. B plus two checks.** After ranking, an agent reads the shortlisted items to confirm the fact, and a visual probe checks that media exists. Most steps, but the only option that covers both parts of the decided definition of a good topic. **Chosen on 2026-12-24.**

## Design

### Workflow `topic-discovery`

File: `src/mastra/workflows/topic-discovery/`. It is registered in `src/mastra/index.ts` next to the other workflows.

Input: `{ seeds?: string[] }`. Output: the saved topics and a count for each step.

| Step | What it does |
|---|---|
| `collect-items` | Calls the `discovery` module action `collect`. Returns items published within `discovery.maxAgeDays` that are not in the seen-items file. |
| `rank-items` | `topic-scout-agent` (no web tools) picks up to `discovery.shortlist` items. For each, it returns a topic, an angle, why it is surprising, a surprise score from 1 to 10, and visual subjects (search queries and the organism name, when there is one). Items that answer a seed rank higher. |
| `verify-items` | `topic-verifier-agent` (`web: true`) reads each shortlisted source and at least one independent source. It returns `confirmed`, the claim in one sentence, the source links it read, and the evidence kind: `peer-reviewed`, `preprint`, `press-release` or `news`. An item that is not confirmed is dropped. |
| `probe-visuals` | Runs the first queries of each visual subject through the configured media providers and counts candidates. Topics with fewer than `discovery.minVisualCandidates` are dropped. |
| `save-topics` | Computes priority, saves the topics to the backlog with their sources, and records every ranked item as seen. |

Rules for the steps:
- `verify-items` runs at most 2 items at the same time, because each run uses Claude plan usage.
- A preprint needs two independent sources. A press release needs the paper it describes.
- The visual probe uses the same provider code and cache as `find-media`, so a later `find-media` run for the same query reads the cache. It does not prove that media fits a beat. The media review does that.
- Priority is a number from 1 to 10 computed in code from the surprise score, the probe count (capped), the age of the source and whether a seed matched. The formula is in one function with a comment that states each weight. My call.
- The seen-items file records every ranked item, saved or dropped, so the next day does not rank it again.
- If one source fails, the step records the error and continues. If every source fails, the workflow fails with the list of errors. If no topic survives, the workflow saves nothing and returns the counts.

### Two ways to start it

- **Schedule.** `discovery.cron` (default `0 8 * * *`) and `discovery.timezone`, declared the same way as `enabled.ts:13`. It runs before `audience-feedback` at 09:00. My call.
- **After comments.** `audience-feedback` gets a last step, `start-discovery`. It takes the topic and the supporting signal of each idea that `suggestTopics` returned, and starts `topic-discovery` with those texts as seeds. It starts nothing when there are no ideas. How a workflow starts another one is Open for the builder, who reads `node_modules/@mastra/core/dist/docs/references/docs-workflows-control-flow.md` (nested workflows) and the run method references in the same folder.

### Module `discovery`

File: `src/modules/discovery/`. It follows the media provider pattern: one class per source kind behind one interface, with `fetch` and the clock replaceable in tests.

- Source kinds: `rss`, `arxiv`, `pubmed`, `openalex`. Each source in config is `{ id, kind, url or query, label }`.
- Item: `{ id (hash of the canonical link), url, title, summary, publishedAt, sourceId, kind: 'news' | 'paper' }`.
- Actions: `collect` (read) and `seen` (read). Both are exposed as tools through `src/mastra/tools/module-tools.ts`.
- The seen-items file is `data/discovery-seen.json`, stored with `JsonListStore`. Entries older than 60 days are removed when the file is written. My call.
- Sources send a `User-Agent` built from `contactHeader` (`src/modules/requests.ts`) where a source asks for contact details.

Default sources: **Open.** The author listed these candidates from general knowledge and did not check any feed: EurekAlert, Phys.org, NASA news, Quanta, arXiv categories for astrophysics, quantitative biology and physics, and PubMed. The builder checks each feed address, its terms of use and its update rate before adding it to the defaults. Eron picks the final list.

### Backlog changes

`BacklogEntrySchema` gets three optional fields, so existing entries stay valid:

- `origin`: `'audience'`, `'discovery'` or `'starter'`.
- `sources`: a list of `{ title, url, kind, evidence, publishedAt }`. It reuses `SourceSchema` and adds the other fields.
- `visualProbe`: `{ candidates, queries }`.

`TopicBacklog` gets a write queue like `MediaCatalog`, and `add` also drops an idea whose source link is already in the backlog. Both workflows run in one Mastra process (inferred from `mastra dev`), so a queue inside the process is enough. `rank-items` receives the covered and the pending topics (the latest 100) and must not repeat them. This catches near-duplicates that exact text matching cannot. My call.

`prepareRun` puts the entry's `sources` in the run context. The research prompt tells `research-agent` to start from those sources when they hold up, and to find other sources when they do not. This is the only change to `produce-short`.

### Config

A new `discovery` section in `VideoConfigSchema`, with a default for every field:

```ts
discovery: {
  enabled: true, cron: '0 8 * * *', timezone: 'America/New_York',
  maxAgeDays: 14, shortlist: 8, maxNewTopics: 5, minVisualCandidates: 3,
  sources: [/* see Default sources */],
}
```

### Agents

Two new agents in `src/mastra/agents/index.ts`, each with a guide in `src/mastra/public/agents/`:

- `topic-scout-agent`, `model: 'main'`, no web. Its guide states the decided definition: a true, surprising fact that real footage or photos can show, from a source published recently. It states that a paper whose finding cannot be shown with footage or photos is not a good topic.
- `topic-verifier-agent`, `model: 'main'`, `web: true`, `maxSteps: 20`. Its guide copies the source rules from `research-agent.md`.

Whether the scout and verifier also get the `context_knowledge_*` tools and write access to context pages is left to the builder. Default: read only.

### Tests

`bun run test` makes no API calls, so every new test uses a fake `fetch` and fake agents, the same way `src/modules/__tests__/` does. Required tests: each source kind parses a saved sample response; the seen-items file drops old entries; `TopicBacklog` keeps both entries when two `add` calls run at the same time; an old backlog file without the new fields still parses; the priority function; each step drops what it must drop.

## Open

- Default sources and their terms of use (see Default sources).
- Whether a discovered topic needs approval before it is `pending`. My call for now: no. `produce-short` already stops at human review before publishing, and a rejected topic is marked `rejected`. Eron decides if the backlog needs its own review.
- How `audience-feedback` starts `topic-discovery` (see Two ways to start it).
- Whether the verifier needs a limit on the number of web pages it reads, after the first real runs show the plan usage.
