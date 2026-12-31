---
title: Tools and module actions
description: The actions that the project's modules offer, which of them need a person's approval, and which agents can call them.
---

# Tools and module actions

The `scene-writer-agent` reads this page to know which actions it can call. Every other agent can read it to learn what the project's actions do, but no other agent can call a module action. The project has 10 modules with 28 actions. Workflows call almost all of them. Only 3 actions are available to an agent, and all 3 belong to the `scene-writer-agent`. 3 actions bill money or publish a video, and each of them needs a person's approval. For the stages in which workflows call the actions, see [[pipeline]]. For the rules that the scene actions check, see [[scenes]].

This page was written from the module files in `src/modules/*/module.ts`, which are read, not run. It was not tested by running an agent.

## How an action becomes a tool

- A module is a class with an `id` and a set of `actions`. The list of all modules is `ALL_MODULES` in `src/modules/modules.ts:24`.
- `src/mastra/tools/module-tools.ts:31-41` builds one Mastra tool for every action of every module. The tool id is `<module>-<action>`, for example `narration-synthesize` (`src/mastra/tools/module-tools.ts:13`). Mastra lists these tools in Studio. A person can run them there.
- An action has a kind. A `read` action only reads data. A `write` action creates or changes a file or an outside service.
- The context system names the tools of an agent with a dot, `<module>.<action>`, for example `assets.find`. These names are in the `tools` list of the agent's profile in `CONTEXT_PROFILES` (`src/mastra/context/index.ts:70-77`). How the context system turns a dotted name into the tool name that the agent sees was not read for this page. The knowledge search tool has the name `mcp__context__context_knowledge_search` in a test (`src/mastra/agents/define-agent.test.ts:43`). The names of the module tools were not found in the project's code. This is open.

## Approval

- An action that declares `approval: { reason }` needs a person's approval. The tool then has `requireApproval: true`, and the description of the tool ends with the reason (`src/mastra/tools/module-tools.ts:15-19`).
- When an agent calls such a tool, Mastra pauses the agent and shows approve and decline buttons. After a person approves, the tool passes `approvedBy` to the action (`src/mastra/tools/README.md:9`, `src/mastra/tools/module-tools.ts:21-25`).
- When Studio, an HTTP route or a workflow calls the tool directly, the tool passes no approval, and the action refuses with `APPROVAL_REQUIRED` (`src/mastra/tools/README.md:10`). A workflow step calls the action itself and names the review step that a person approved just before it, for example `review:video-review` (`src/mastra/workflows/produce-short/steps/10-publish.ts:31`).
- The tests expect exactly three actions with approval: `music-generate-samples`, `narration-synthesize` and `youtube-upload` (`src/mastra/tools/module-tools.test.ts:35`).

## Which agents can call an action

`CONTEXT_PROFILES` gives a list of tools to each of the 11 agents (`src/mastra/context/index.ts:54-77`).

- `scene-writer-agent` has `assets.find`, `assets.list-fonts` and `stickers.find` (`src/mastra/context/index.ts:72-75`). None of the three needs approval.
- The other 10 agents (`research-agent`, `scriptwriter-agent`, `script-reviewer-agent`, `media-scout-agent`, `media-reviewer-agent`, `storyboard-agent`, `topic-strategist-agent`, `topic-scout-agent`, `topic-verifier-agent` and `scene-check-agent`) have `tools: []`. They have no module tools (`src/mastra/context/index.ts:64-68` and `:76`).
- Agent definitions can also give an agent web search and web fetch. These are not module actions and are not listed here.

In the tables below, "Workflow" means that a workflow step calls the action in code. "None" means that no agent has the action.

## Module `assets`

The module stores reusable scene assets (stickers, clipart, emoji, bubbles, backgrounds and fonts) with tags and a licence (`src/modules/assets/module.ts:21-22`). Every action needs the folder of the asset library, `libraryDir`.

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `assets-find` | read | Returns saved assets of the given kinds that have the given tags and words, best matches first. Each result has its id, file path, size, tags and licence (`src/modules/assets/module.ts:25-31`). | No. It only reads. | `scene-writer-agent` |
| `assets-get` | read | Returns one saved asset by id, or null when the library does not have it (`src/modules/assets/module.ts:33-39`). | No. It only reads. | None |
| `assets-list-fonts` | read | Returns every font in the library with its asset id, family name and role: display, body, hand or comic (`src/modules/assets/module.ts:41-48`). | No. It only reads. | `scene-writer-agent` |
| `assets-save` | write | Copies each file into the library, adds it to `index.json` with its tags and licence, and returns the saved assets (`src/modules/assets/module.ts:50-56`). | No. It writes only into the local library. | None |
| `assets-draw-bubble` | write | Draws a speech, thought, shout or caption-box bubble as an SVG file without text, and returns the file path, its size and `textBox`, the place where the text fits (`src/modules/assets/module.ts:58-65`). | No. It writes one local file. | None |
| `assets-draw-clipart` | write | Draws an arrow, a hand-drawn circle, an underline, a sparkle, a star or a burst as an SVG file (`src/modules/assets/module.ts:67-73`). | No. It writes one local file. | None |

The `scenes` module reads the library through its own code, and the scene steps call it from the workflow (`src/mastra/workflows/produce-short/steps/6e-scenes.ts:38`). No workflow step calls an `assets` action by name (verified with a text search of `src/mastra/workflows`).

## Module `captions`

The module writes the captions of a video as an `.ass` subtitle file (`src/modules/captions/module.ts:16`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `captions-build` | read | Returns the text of an `.ass` subtitle file with one caption per shot, timed by the shot durations (`src/modules/captions/module.ts:23-33`). | No. It only returns text. | None. Workflow: `src/mastra/workflows/produce-short/steps/8-render-video.ts:43` |

## Module `discovery`

The module reads feeds and paper search services (RSS, arXiv, PubMed and OpenAlex) and returns recent items that earlier runs did not see. It calls no model and costs nothing (`src/modules/discovery/module.ts:14-15`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `discovery-collect` | read | Reads every source, keeps items published within `maxAgeDays` that are not in the seen file, removes duplicate links, and returns the items newest first with the errors of the sources that failed. It does not change the seen file (`src/modules/discovery/module.ts:18-32`). | No. It only reads, and it costs nothing. | None. Workflow: `src/mastra/workflows/topic-discovery/steps.ts:177` |
| `discovery-seen` | read | Returns how many item ids the seen file stores. A missing file counts as 0 (`src/modules/discovery/module.ts:34-40`). | No. It only reads. | None |

The topic discovery workflow records the ranked items in the seen file with the `SeenItems` class and not with an action (`src/mastra/workflows/topic-discovery/steps.ts:284`).

## Module `music`

The module generates instrumental background music with ElevenLabs or with ACE-Step 1.5 in a Cloud Run GPU job, and keeps a library of saved tracks with tags. Both providers are billed (`src/modules/music/module.ts:14-15`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `music-generate-samples` | write | Generates one instrumental mp3 sample per brief into a folder, and returns each sample with its path, length and tags (`src/modules/music/module.ts:18-44`). | Yes. "ElevenLabs bills each generated track by its length, and the Cloud Run provider bills GPU time." (`src/modules/music/module.ts:34`) | None. Workflow: `src/mastra/workflows/produce-short/steps/6b-generate-music.ts:52`, with the approval of the storyboard review or the music review |
| `music-save-tracks` | write | Copies each mp3 file into the library, adds it to `index.json` with its tags, and returns the saved tracks (`src/modules/music/module.ts:46-52`). | No. It writes only into the local library. | None. Workflow: `src/mastra/workflows/produce-short/steps/6c-review-music.ts:111` |
| `music-find-tracks` | read | Returns saved tracks that have the tags, best matches first. Without tags it returns every track, newest first (`src/modules/music/module.ts:54-64`). | No. It only reads. | None. Workflow: `src/mastra/workflows/produce-short/steps/6c-review-music.ts:38` |

## Module `narration`

The module turns narration text into speech with ElevenLabs or with VoxCPM2 in a Cloud Run GPU job. Both are billed per call (`src/modules/narration/module.ts:11-12`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `narration-synthesize` | write | Writes speech for the text to an mp3 file and returns its length in seconds (`src/modules/narration/module.ts:15-37`). | Yes. "ElevenLabs bills each call by the number of characters, and the Cloud Run job bills GPU time." (`src/modules/narration/module.ts:27`) | None. Workflow: `src/mastra/workflows/produce-short/steps/6-generate-narration.ts:22`, with the approval `review:storyboard-review` |

## Module `review`

The module asks a person to review a suspended workflow step (`src/modules/review/module.ts:9-10`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `review-notify-reviewer` | write | Writes `review-<stepId>.md` and `review-<stepId>.json` to a folder, posts a Slack message when a webhook is set, and returns the markdown path and text (`src/modules/review/module.ts:13-32`). | No. It writes local files and posts to the Slack webhook of the project. | None. The review step calls the function `notifyReviewer` directly and not the action (`src/mastra/review/create-review-step.ts:170`) |

## Module `scenes`

The module builds an animated scene as an MLT project that Shotcut opens, checks it, and renders it with `melt` (`src/modules/scenes/module.ts:27-28`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `scenes-build` | write | Writes the scene as `<outDir>/<sceneId>.mlt`, one track per layer, and draws its bubbles. With `previewShortSide` it also writes a smaller preview project. Returns the MLT paths, or the asset and candidate ids that do not exist (`src/modules/scenes/module.ts:31-59`). | No. It writes local files. | None. Workflow: `src/mastra/workflows/produce-short/scenes/build.ts:93` |
| `scenes-check` | read | Runs the code checks on a scene: assets exist, layer times, text length, fonts, licences and sticker approval, the safe zone, and how many layers move at the same time. Returns one result per check with a sentence per problem (`src/modules/scenes/module.ts:61-83`). | No. It only reads. | None. Workflow: `src/mastra/workflows/produce-short/scenes/build.ts:90` |
| `scenes-render` | write | Renders an MLT file to an H.264 mp4 with `melt` and returns the absolute path of the video. It is available only when `melt` is installed (`src/modules/scenes/module.ts:85-97`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/scenes/build.ts:114` |

The `scene-check-agent` has no module tools (`src/mastra/context/index.ts:76`). The workflow runs `scenes-check` in code (`src/mastra/workflows/produce-short/scenes/build.ts:90`), and the agent looks at frames of the rendered preview (`src/mastra/agents/index.ts:58-63`).

## Module `stickers`

The module cuts the subject out of a photo as a PNG with a transparent background, and saves and finds stickers in the asset library with the licence and credit of the photo (`src/modules/stickers/module.ts:26-27`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `stickers-cut-out` | write | Cuts the subject out of a local photo and writes a PNG with transparency, cropped to the subject. Without `keepAll`, it keeps only the largest subject. It is available only when the Apple Vision engine is available (`src/modules/stickers/module.ts:30-43`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/steps/6d-stickers.ts:100` |
| `stickers-save` | write | Copies each cutout PNG into the asset library as a sticker, with the licence, credit and catalog key of its photo (`src/modules/stickers/module.ts:45-52`). | No. It writes only into the local library. The workflow code sets `approvedBy: 'human'` on each sticker that it saves (`src/mastra/workflows/produce-short/steps/6d-stickers.ts:189`). Whether a person approved each sticker just before was not checked. | None. Workflow: `src/mastra/workflows/produce-short/steps/6d-stickers.ts:194` |
| `stickers-find` | read | Returns saved stickers that have the tags and words, best matches first. By default (`approvedOnly: true`) it returns only stickers that a person approved (`src/modules/stickers/module.ts:54-71`). | No. It only reads. | `scene-writer-agent` |

## Module `video`

The module edits videos with ffmpeg (`src/modules/video/module.ts:19-20`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `video-probe-duration` | read | Returns the length in seconds of a local file or a URL, or NaN when the file has no length (`src/modules/video/module.ts:23-29`). | No. It only reads. | None |
| `video-download` | write | Downloads a URL to a local file (`src/modules/video/module.ts:30-36`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/steps/8-render-video.ts:34` |
| `video-render-shot` | write | Renders one storyboard shot to a silent H.264 clip with the exact frame size, frame rate and length (`src/modules/video/module.ts:37-50`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/steps/8-render-video.ts:36` |
| `video-compose-final` | write | Joins the shot clips and adds narration (sped up when it is too long), optional music and captions. Returns the path of the final video (`src/modules/video/module.ts:51-68`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/steps/8-render-video.ts:56` |
| `video-extract-preview` | write | Writes a small JPEG of an image, or of one frame of a video (`src/modules/video/module.ts:69-80`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/media/previews.ts:33` |
| `video-extract-contact-sheet` | write | Writes one JPEG with frames taken at evenly spaced times of a video, in a grid that reads left to right, then top to bottom (`src/modules/video/module.ts:81-95`). | No. It writes one local file. | None. Workflow: `src/mastra/workflows/produce-short/media/previews.ts:30` |

## Module `youtube`

The module uploads videos to the YouTube channel and reads the statistics and top comments of its recent uploads (`src/modules/youtube/module.ts:10-11`).

| Action id | Kind | What it does | Approval | Agents |
|---|---|---|---|---|
| `youtube-upload` | write | Uploads an mp4 file to the channel and returns the new video id (`src/modules/youtube/module.ts:14-30`). | Yes. "Publishes a video to the YouTube channel, where other people can see it." (`src/modules/youtube/module.ts:28`) | None. Workflow: `src/mastra/workflows/produce-short/steps/10-publish.ts:20`, with the approval `review:video-review` |
| `youtube-recent-video-signals` | read | Returns the views, likes, comment count and top comments of the most recent uploads (`src/modules/youtube/module.ts:31-40`). | No. It only reads. | None. Workflow: `src/mastra/workflows/feedback-loop/audience-feedback.ts:35` |

## Costs and visibility

Three actions bill money or publish a video. Each needs a person's approval, and the reason below is copied from the module file.

- `narration-synthesize`: "ElevenLabs bills each call by the number of characters, and the Cloud Run job bills GPU time." (`src/modules/narration/module.ts:27`)
- `music-generate-samples`: "ElevenLabs bills each generated track by its length, and the Cloud Run provider bills GPU time." (`src/modules/music/module.ts:34`)
- `youtube-upload`: "Publishes a video to the YouTube channel, where other people can see it." (`src/modules/youtube/module.ts:28`)

No other action has an approval. No agent has any of these three actions. An agent that needs speech, music or an upload must ask a person, because a workflow runs these actions after a review step.

## Open

- The names that an agent sees for the tools in its profile (for example how `assets.find` appears to the agent) were not read. The code that maps them is in the `@eeeron/core` package.
- Nothing keeps this page in step with the module files. When a module changes, change this page in the same change.
