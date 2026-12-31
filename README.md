# science-shorts

Mastra project that produces short science videos and publishes them to YouTube after a human approves them. A second workflow reads channel comments and statistics every day and adds new topic ideas to a backlog that the production workflow uses when no topic is given. A third workflow reads science news feeds and paper search services every day and adds recent, surprising topics, with their sources, to the same backlog.

## Workflows

### `produce-short`

| # | Step | What it does |
|---|------|--------------|
| 0 | `prepare-run` | Merges per-run overrides over `src/video.config.ts`. Takes the topic from the input, or the highest-priority pending topic in the backlog. Creates `output/<runId>/`. |
| 1 | `research-topic` | `research-agent` searches the web (provider web search plus page fetch) and returns verified facts, each with source URLs. |
| 2 | `write-script` | `scriptwriter-agent` writes the narration as beats (narration + visual), within the word budget. On later cycles it revises using the review. |
| 3 | `review-script` | `script-reviewer-agent` checks accuracy against the research, hook, clarity and length. The word count is also checked in code. Steps 2 and 3 repeat until the script is approved or `script.maxRevisions` is reached. |
| 4 | `find-media` | `media-scout-agent` writes search queries per beat. The step searches the media providers (see below). |
| 5 | `create-storyboard` | `storyboard-agent` picks one candidate per shot and sets motion and caption. Durations are scaled in code to the exact target length. |
| 6 | `generate-narration` | Text to speech with ElevenLabs, or with VoxCPM2 and a cloned voice in a Cloud Run GPU job (`narration.provider`, see `infra/narration-gpu/README.md`). Saved as `narration.mp3`. |
| 6b | `generate-music` | The music provider generates `music.samples` instrumental samples (default 3), one per brief in `music.briefs`, saved as `music/sample-NN.mp3`. `music.provider` is `elevenlabs` (ElevenLabs Music, the default) or `cloud-run` (ACE-Step 1.5 in a Cloud Run GPU job, see `infra/music-gpu/README.md`). Skipped when `music.enabled` is false; the video then uses `render.backgroundMusicPath`. |
| 6c | `music-review` | A human plays the samples on the review page, sets `use` to a sample id, a saved track id or `"none"`, and lists samples in `save` to copy them into the music library with tags. A rejection with notes generates a new round of samples, and the review runs again. See `src/modules/music/README.md`. |
| 7 | `render-video` | Downloads media and edits with ffmpeg: crop to the frame, zoom and pan for photos, concatenate, add narration (sped up to `narration.maxSpeedUp` if needed), the music chosen in the music review, burned-in captions. Output: `output/<runId>/final.mp4`. |
| 8 | `human-review` | Writes `review.md` and `review.json` (script, sources, media credits, description), posts to Slack if `SLACK_REVIEW_WEBHOOK_URL` is set, and suspends. |
| 9 | `publish-youtube` | Runs after approval. Uploads with the resumable upload API and records the video in `data/published.json`. |

Approve or reject in Mastra Studio (Workflows > produce-short > the suspended run) by resuming `human-review` with:

```json
{ "approved": true }
{ "approved": false, "notes": "The second fact is wrong." }
{ "approved": true, "title": "A better title" }
```

A rejection ends the run and marks the topic `rejected` in the backlog.

### `audience-feedback`

Runs on `feedback.cron` (default 09:00 America/New_York) and can also be started by hand.

1. `read-channel-signals`: views, likes and top comments of the most recent uploads, plus topics already covered.
2. `suggest-topics`: `topic-strategist-agent` suggests topics, each with the audience signal that supports it.
3. `save-topics`: adds new topics to `data/topic-backlog.json`. The topics get `origin: 'audience'` when at least one video has a comment, and `origin: 'starter'` otherwise.
4. `start-discovery`: starts `topic-discovery` with the topic ideas as seeds when discovery is enabled. It is skipped when no video has a comment.

### `topic-discovery`

Runs on `discovery.cron` (default 08:00 America/New_York) and can also be started by hand. The schedule is set only when `discovery.enabled` is true and `discovery.sources` is not empty. The input is optional: `{ "seeds": ["topic idea", ...] }`. Seeds are topic ideas that the scout agent favors. The workflow has no seeds when the schedule starts it.

| # | Step | What it does |
|---|------|--------------|
| 1 | `collect-items` | Reads every source in `discovery.sources` with the `discovery` module. Keeps the items published within `discovery.maxAgeDays` that the seen file does not list. The step fails when every source fails. |
| 2 | `rank-items` | `topic-scout-agent` picks at most `discovery.shortlist` items that are the most surprising and the most visual. It also receives the seeds, the topics already published, and the topics already in the backlog. |
| 3 | `verify-items` | `topic-verifier-agent` searches the web for each shortlisted item and confirms the claim. Items it cannot confirm are dropped. |
| 4 | `probe-visuals` | Searches the media providers for each confirmed topic. A topic with fewer than `discovery.minVisualCandidates` media candidates is dropped. |
| 5 | `save-topics` | Computes a priority for each remaining topic and adds at most `discovery.maxNewTopics` topics to the backlog, with `origin: 'discovery'`, their `sources` and their `visualProbe`. Then it records every ranked item in `data/discovery-seen.json`, so that the next run does not rank the same items again. |

The seen file `data/discovery-seen.json` is a JSON array of `{ id, seenAt }`. Entries older than 60 days are removed when new ids are recorded. A run in which every source fails, or in which no topic is saved, does not add a topic to the backlog.

When `produce-short` takes a backlog topic that has `sources`, `prepare-run` passes them as `leads` (a list of `{ title, url }`) in the run context. The `research-topic` step then adds a line to its prompt that asks the research agent to start from those sources and to find others if they do not hold up. A topic without `sources` gives the same prompt as before.

## Configuration

All production settings are one typed object, `VideoConfig`, defined with a zod schema in `src/config/video-config.ts`. Every field has a default. Edit the project defaults in `src/video.config.ts`:

```ts
export const videoConfig = defineVideoConfig({
  format: { durationSeconds: 20, aspectRatio: '9:16' },
  youtube: { privacyStatus: 'private' },
});
```

A single run can override any section through the workflow input:

```json
{ "topic": "Why octopuses have three hearts", "config": { "format": { "durationSeconds": 30 } } }
```

Sections: `content`, `format`, `research`, `script`, `media`, `narration`, `music`, `render`, `youtube`, `feedback`, `discovery`. See the schema for every field and its default.

### Discovery sources

`discovery.sources` is a list of `{ id, label, kind, ... }`. Each `id` must be unique. `kind` selects the reader and the field it needs: `rss` uses `url`, and `arxiv`, `pubmed` and `openalex` use `query`. The module README, `src/modules/discovery/README.md`, describes each kind. The default in the schema is an empty list, so no source is read until the list is set. `src/video.config.ts` sets these sources:

| id | Source | kind | Address or query |
|----|--------|------|------------------|
| `phys-org` | Phys.org | `rss` | `https://phys.org/rss-feed/` |
| `nasa-news` | NASA news | `rss` | `https://www.nasa.gov/feed/` |
| `arxiv-astro-ph-co` | arXiv astrophysics (cosmology) | `arxiv` | `cat:astro-ph.CO` |
| `arxiv-q-bio-pe` | arXiv quantitative biology (populations and evolution) | `arxiv` | `cat:q-bio.PE` |
| `arxiv-physics-pop-ph` | arXiv popular physics | `arxiv` | `cat:physics.pop-ph` |
| `openalex-astronomy` | OpenAlex astronomy and astrophysics | `openalex` | `primary_topic.subfield.id:3103` |

Terms of use apply to topics built from these sources:

- **Phys.org requires credit.** Every topic that is built from a Phys.org item must credit Phys.org, and the credit must not be removed.
- **NASA must be named as the source** of a topic that is built from a NASA item, and the topic must not imply that NASA endorses it.
- **arXiv:** use the descriptive metadata only. Do not store or serve the PDFs or source files.
- **The pipeline enforces this.** The `collect` action refuses to read any source that has no entry with commercial terms in `src/modules/discovery/source-terms.ts`. PubMed is not in the list, because its commercial terms are not confirmed. To add a source, read its first-party terms page and add an entry first.
- The source check that chose these sources is in `docs/superpowers/plans/topic-discovery-run/source-check.md`.

## Modules and agents

`src/modules/discovery` is the module that reads the sources. It has two read-only actions: `collect` (reads the sources and returns the recent items that the seen file does not list) and `seen` (counts the ids in the seen file). It calls no model. See `src/modules/discovery/README.md`.

Two agents belong to `topic-discovery`. Their guides are in `src/mastra/public/agents/`.

- `topic-scout-agent` ranks the collected items by how surprising and how visual their facts are. It has no web tools.
- `topic-verifier-agent` reads the sources of one claim on the web and confirms that the fact is true. It has web search and page fetch.

Neither agent writes files. Only the `save-topics` step writes the backlog and the seen file.

## Media providers

`src/services/media` has one folder per source: `inaturalist`, `wikimedia`, `pixabay`, `coverr` and `nasa`. They extend the class in `src/services/media/base`, which saves search results, checks licenses and retries failed requests. Each folder has a README.

Pixabay and Coverr need an API key and are skipped without one. iNaturalist works without setup through its API. To use a local copy of its photo records instead, run `bun run inat:sync`. The command downloads about 35 GB, needs 20 GB of free disk space while it runs, and keeps well under 1 GB.

Saved search results and iNaturalist data are stored in `data/`. Set `MEDIA_DATA_DIR` to use another folder.

## Context

The folder `context/` holds what the agents can search and read, so guidance that applies to more than one agent is not copied into each agent guide. The folder `context/knowledge` has the pages, as markdown files. The folder `context/skills` has the skills, and `context/sources` has the raw material that a page was written from. The module is `src/mastra/context/index.ts`. It lists which agents can write pages: `topic-strategist-agent` and `script-reviewer-agent`. The other agents can only read.

`defineAgent` gives each agent the context tools and its instructions, and its skills when its profile lists any, through `@eeeron/core/context/claude` in `claude-code` mode and `@eeeron/core/context/mastra` in `api-key` mode.

Current pages:

- `scripts`: how a narration script is written and judged.
- `scripts/hooks`: hook patterns for the opening line, and the rules the script reviewer applies.

The pages are stored in a libSQL database. The server loads the files into it when it starts. After you edit a file, run `bun run context:sync` to load it into the database without starting the server. Set `CONTEXT_DB_URL` to choose the database. Without it, the project uses `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` when they are set, and otherwise the file `context.db` in the project folder.

## Claude authentication

Agents are created by `defineAgent` in `src/mastra/agents/define-agent.ts`. `CLAUDE_AUTH` selects how they reach Claude:

- `claude-code` (default): each agent runs through the Claude Agent SDK (`@mastra/claude`), which uses your local `claude` login. `ANTHROPIC_API_KEY` is removed from the subprocess environment so that the login is used. The agents do not load your `~/.claude` settings, hooks, CLAUDE.md files or MCP servers. Through `@eeeron/core/context/claude`, every agent gets the context tools `context_knowledge_list`, `context_knowledge_search` and `context_knowledge_read`, and `topic-strategist-agent` and `script-reviewer-agent` also get `context_knowledge_write` and `context_knowledge_note`. Skills and a plugin are added only for an agent whose profile lists skills, and no profile lists a skill yet. The research agent also gets the built-in `WebSearch` and `WebFetch` tools, and the media reviewer gets `Read`.
- `api-key`: agents are normal Mastra agents that call the Anthropic API with `ANTHROPIC_API_KEY`. The context adapter for this mode, `MastraContextAdapter`, passes the typecheck and has unit tests, but it has not been run with a real API key.

In `claude-code` mode, `ContextClaudeAgent` (in `src/mastra/agents/define-agent.ts`) creates new context MCP servers for each run. Two runs of one agent at the same time, for example the media reviewer in the `produce-short` workflow, therefore each have the context tools.

Runs in `claude-code` mode count against your Claude plan's usage limits.

## Setup

Requires Bun, Node 22.13 or later (for `mastra dev`), and ffmpeg built with libass (Homebrew ffmpeg has it).

The two `@eeeron` packages (`@eeeron/core` and `@eeeron/context-libsql`) are `link:` dependencies. They are not published. Before `bun install` in this project, register each one with `bun link` in its folder in the `packages` folder next to this project: `core` and `context-libsql`. Run installs for those packages from the `packages` folder itself, because it is the Bun workspace root.

```sh
(cd ../packages && bun install)
for package in core context-libsql; do (cd ../packages/$package && bun link); done
bun install
cp .env.example .env   # then fill in the keys; no Anthropic key needed in claude-code mode
claude                 # log in once, if you have not already
bun run youtube:auth   # prints YOUTUBE_REFRESH_TOKEN for .env
bun run dev            # Studio at http://localhost:4111
```

YouTube credentials: create a "Desktop app" OAuth client in a Personal mode Google Cloud project, enable YouTube Data API v3 in the same project, and put the client id and secret in `.env` before running `youtube:auth`. Sign in with the Google account that manages the channel. See the setup and troubleshooting steps in `src/modules/youtube/README.md`.

## Scripts

- `bun run dev`: Mastra dev server and Studio.
- `bun run typecheck`: TypeScript check.
- `bun run test`: unit tests and an ffmpeg render test (needs ffmpeg, makes no API calls).
- `bun run context:sync`: loads the files in `context/` into the context database and prints what changed. Safe to run again.
- `bun run inat:sync`: builds or updates the local iNaturalist photo data. Add `--force` to build without new data.
- `bun run youtube:auth`: one-time OAuth flow for the YouTube refresh token.

## Not done yet

- AI video generation (text to video) is not used. Shots are real footage and photos only. A generated-clip provider can be added next to the media providers in `src/services/media`.
- The backlog and published log are JSON files. Replace them with a database table when more than one process writes to them.
- YouTube API quota: one upload costs about 1,600 units of the default 10,000 daily units.
