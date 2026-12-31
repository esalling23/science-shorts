# Design: animated scenes with stickers

**Status: Phases 1 to 5 of section 8 are built. Phases 6 and 7 are a proposal. Decided on 2026-12-24: Apple Vision for cutouts, MLT XML with Shotcut for project files, FLUX.1 schnell on a Cloud Run GPU job for image generation. Items marked Open need a decision.**

The pipeline now turns each storyboard shot into one photo or clip with a zoom or pan and a burned-in caption. This design adds **scenes**: animated shots that place **stickers** (subjects cut out of their background) over a background photo, video or colour, together with text, emoji, clipart and speech or thought bubbles. A scene-writing agent writes each scene as data. Code turns that data into an **MLT XML project file**. The same file is rendered by the `melt` command-line renderer and opened in the free editor **Shotcut**. A reviewer can therefore download a scene or the whole video, change curves, timing, text and layers in Shotcut, and upload the saved file. The pipeline renders the uploaded file exactly as the reviewer saw it. A shared **asset library** stores stickers, emoji, clipart, bubbles, backgrounds and fonts, so that every run can reuse what earlier runs made or found. Both goals in `VISION.md` are covered: sticker-style scenes, and human review with editable content at every stage.

## Words used on this page

- **Sticker:** a still image of one subject with a transparent background, cut out of a media candidate. It has the candidate's license and credit.
- **Cutout:** the step that removes the background from an image and writes a PNG file with transparency.
- **Scene:** what the viewer sees during one storyboard shot: a background and a list of layers, each with timing and animation.
- **Layer:** one item in a scene: a sticker, an image, a video, a text, an emoji, a bubble or a shape.
- **Keyframe:** a value of a layer property (position, size, rotation, opacity) at one time. Between two keyframes the value changes along an **easing** curve, such as ease-in-out or bounce.
- **Preset:** a named animation, such as "pop in" or "slide in from the left", that code expands into keyframes.
- **Asset library:** the saved stickers, emoji, clipart, bubbles, backgrounds and fonts, with tags, license and credit.
- **MLT:** the open-source media framework (LGPL) that Shotcut and Kdenlive use. **MLT XML** is its project file format. **melt** is its command-line renderer.
- **Project bundle:** a zip file with one MLT XML file, the media and fonts it uses, and a short README. The reviewer edits it in Shotcut.
- **Handback:** the reviewer uploads the saved MLT XML file, and the pipeline renders it and records what changed.

## What exists today

These parts of the code are the base for this design. All were read from code, not run.

- **Shots.** `ShotSchema` (`src/mastra/schemas.ts:180`) has one `candidateId`, a duration, one of five `motion` values and one caption. `renderShot` (`src/modules/video/services/render-shot.ts`) renders one shot with ffmpeg `zoompan`. `composeFinal` (`src/modules/video/services/compose-final.ts`) joins the clips, mixes narration and music, and burns in the captions file from the captions module (`src/modules/captions/`).
- **Workflow order.** `src/mastra/workflows/produce-short/index.ts`: prepare, research, script loop, find media, media review loop, storyboard, storyboard review loop, narration, music, music review loop, render, publish metadata, video review, publish.
- **Media catalog.** `MediaCatalog` (`src/modules/providers/catalog/MediaCatalog.ts:112`) stores one entry per media item, with its classification (`MediaClassificationSchema`, `src/mastra/schemas.ts:66`) and every agent and human verdict. A human classification replaces an agent classification.
- **Library pattern.** `MusicLibrary` (`src/modules/music/library.ts:37`) stores files in a folder and lists them in `index.json` with tags. The music module exposes `save-tracks` and `find-tracks` actions. The music review lets a human save generated samples to the library with tags.
- **Modules and tools.** Each module in `src/modules/` declares actions with zod inputs. `src/mastra/tools/module-tools.ts` turns every action into an agent tool named `<module>-<action>`. An action that costs money declares `approval: { reason }` (for example `src/modules/music/module.ts:30`).
- **Review steps.** `createReviewStep` (`src/mastra/review/create-review-step.ts`) suspends a step, writes review notes, shows the review page at `/reviews/<runId>`, takes edits checked by a zod schema, and supports per-item rejection with kinds (`ReviewChoicesSchema`). The review page serves only files that the run's data names (`src/mastra/review/review-routes.ts`). The page has no upload route yet.
- **Licenses.** `USABLE_LICENSES` (`src/modules/providers/base/licenses.ts:2`) lists the licenses that allow edited videos that earn money. CC BY-SA is allowed but off by default, because an adapted work may have to use the same license.
- **GPU jobs.** `infra/narration-gpu` runs a model on a Cloud Run job with an L4 GPU that scales to zero. The same pattern can run other models.
- **Data storage.** Media data is stored as JSON files under `data/` (`mediaDataPath`, `src/config/paths.ts:14`). Turso is used only for agent context and must not be used for media data.

## 1. Stickers

### Marking a candidate as a good sticker

A candidate makes a good sticker when the whole subject is in the frame, its edges are sharp, and it is clearly separate from the background.

- **Agent mark.** `MediaClassificationSchema` gets a field `sticker: { suitable: boolean, reason: string }`. The media reviewer agent fills it with the rest of the classification, so the media catalog stores it without new code. The guide `src/mastra/public/agents/media-reviewer-agent.md` gets the three rules above.
- **Human mark.** The media review page gets a "Good sticker" checkbox for each item. `ReviewChoicesSchema` gets an optional `marks` list, for example `[{ field: 'stickerMarks', label: 'Good sticker' }]`. Only image items get the box. The page sends only the boxes the reviewer changed, as a list of `{ id, marked }`. A human mark is saved to the media catalog as a human classification, so it replaces the agent's mark.
- **Video candidates.** Not built. The design is that a video can be marked too, and the cutout uses one frame that the reviewer picks. A cutout of moving video is not part of this design (see Open questions).

### Cutout

A new `stickers` module has these actions:

- `cut-out` (write): takes a local image path and writes a PNG with transparency, cropped to the subject. It returns the PNG path and size, the bounding box of the subject in the photo, and the number of subjects found. Without `keepAll`, only the largest subject is kept. The engine is chosen in the config (`scenes.stickerEngine`). Each engine is one class behind one interface, as the media providers are. The Apple Vision engine is a Swift program (`src/modules/stickers/cutout.swift`) that is compiled on first use.
- `save` (write) and `find` (read): save cutouts to the asset library and find them by tags.

Engine options. Decided: Apple Vision first. BiRefNet is kept as the second engine behind the same interface.

- **Apple Vision** (`VNGenerateForegroundInstanceMaskRequest`, macOS 14 and later). A small Swift command-line program, called by the action. Free, runs on the local Mac, needs no model download. This Mac runs macOS 15.7.3.
- **BiRefNet or rembg** (both MIT) on a Cloud Run GPU job, following `infra/narration-gpu`. Works on any machine. Costs about the GPU price per second while it runs.

### Sticker review

A new review step, `sticker-review`, runs when a run made new cutouts. The page shows each cutout over a checkerboard. Showing it over a background from the run is not built. The reviewer approves it, or rejects it with a kind: `bad-edges`, `missing-part` or `wrong-subject`. Only approved cutouts are saved to the library with `approvedBy: 'human'`. A rejected cutout records the kind and the reason in the media catalog entry, in `stickerRejections`, so the next run does not cut out the same item with the same engine again.

### Licenses and credits

A cutout is an edit of the original, so it keeps the candidate's license id, credit line and page URL. The existing license filter already allows only licenses that permit edits. `buildPublishMetadata` (`src/mastra/workflows/produce-short/steps/9-video-review.ts`) builds the credits from every layer of every scene, not only from the shot's candidate.

## 2. Asset library

One library for every kind of reusable asset, built on the `MusicLibrary` pattern: files in `data/assets/<kind>/`, one `data/assets/index.json`, tag search. A new `assets` module has `find`, `get`, `save` and `list-fonts` actions, so scene agents receive them as tools without extra code.

```ts
AssetSchema = {
  id, kind: 'sticker' | 'clipart' | 'emoji' | 'bubble' | 'background' | 'font',
  file,                // relative to the library folder
  tags, description,
  width?, height?,     // images
  licenseId, attribution, pageUrl?,
  source: 'provider' | 'generated' | 'bundled' | 'human',
  catalogKey?,         // stickers: the media catalog entry it was cut from
  generation?: { model, prompt },
  approvedBy?: 'human',
  savedAt, runId?,
}
```

Contents and sources:

- **Stickers:** approved cutouts (section 1).
- **Emoji:** 46 Noto Emoji SVG files, loaded by `bun run assets:sync` from the `googlefonts/noto-emoji` repository and saved with license `apache-2.0`. The repository states Apache 2.0 for the emoji images, and its root `LICENSE` file is the SIL Open Font License, which covers the font. Both licenses allow commercial use. OpenMoji is not used, because its CC BY-SA 4.0 license may require the video to use the same license.
- **Fonts:** 7 Google Fonts, each with a role tag: `display` (titles and big words), `body` (captions), `hand` (notes), `comic` (bubbles). The sync script takes fonts only from the `ofl/` folder of the `google/fonts` repository, so every font is under the SIL Open Font License. Luckiest Guy is in the `apache/` folder, so Lilita One is used instead. On macOS, melt and Shotcut find fonts only in `~/Library/Fonts`, not through fontconfig, so the sync script copies the fonts there. The fonts are included in every project bundle so that Shotcut on the reviewer's computer shows the same text.
- **Bubbles:** made by code, not stored as fixed images. A bubble must fit its text, so a generator writes an SVG for a speech, thought, shout or caption-box bubble with a given size, tail direction and style (fill, outline colour and outline width). The SVG is used in the project as it is, because melt's `qimage` producer draws SVG with transparency.
- **Clipart:** arrows, circles, underlines, sparkles and similar marks, made by code as SVG for the same reason. Other clipart comes from image generation (section 5) or from CC0 sets, and is saved after a human approves it.
- **Backgrounds:** media candidates from the existing providers, generated images, and colour or gradient backgrounds made by code.

Every asset that a scene uses must have a license id in `config.media.allowedLicenses`, or the source `generated`, `bundled` or `human`. A check in code (section 6) blocks a scene that breaks this rule.

## 3. Scene data

A scene is written as data first. The agent and the checks work on this data. The MLT XML file is made from it.

```ts
SceneSchema = {
  shotIndex, durationSeconds,
  background:
    | { type: 'media', candidateId, motion }          // motion becomes keyframes, as zoompan does today
    | { type: 'asset', assetId, motion }
    | { type: 'color', color, gradientTo? },
  layers: LayerSchema[],                              // drawn in order: the last layer is on top
}

LayerSchema = {
  id,                                                 // unique in the run, for example "s2-otter"
  type: 'sticker' | 'image' | 'video' | 'text' | 'emoji' | 'bubble' | 'shape',
  assetId?, text?, fontId?, style?,                   // style: colour, outline, size, alignment
  bubble?: { kind, tail: { x, y } },
  startSeconds, endSeconds,                           // relative to the scene start
  enter?: Preset, exit?: Preset, idle?: Preset,       // for example "pop", "slide-left", "wiggle"
  keyframes?: { t, x, y, scale, rotation, opacity, easing }[],
}
```

- Positions are fractions of the frame (0 to 1), so one scene works for 9:16, 16:9 and square.
- An agent usually writes presets and a few keyframes. Code expands presets into keyframes. A person changes the keyframes in Shotcut.
- The caption of a shot becomes a text layer on its own caption track, so a reviewer can edit captions in the same file. The ASS captions file is then no longer needed.
- `StoryboardSchema` keeps its shots. `ScenesSchema` is a new field next to it: `scenes: SceneSchema[]`, one per shot.

## 4. The project file: MLT XML and Shotcut

### Decision

The pipeline writes MLT XML, renders it with `melt`, and gives reviewers the same file to open in Shotcut.

Reasons:

- One file is the render input and the editable project. Shotcut uses MLT to show the preview, and melt uses MLT to render, so the reviewer's edit and the pipeline's render cannot disagree.
- MLT supports keyframes with easing types since version 7.22.0: linear, discrete, several smooth curves, and in, out and in-out forms of quadratic, cubic, quartic, quintic, sine, exponential, circular, elastic, back and bounce easing (https://mltframework.org/blog/v7.22.0_released). Shotcut 23.11 added an easing menu for keyframes (https://shotcut.org/blog/new-release-231129/).
- Shotcut documents the extra XML properties it reads, so the generator can write files that Shotcut opens as a project with tracks (https://shotcut.org/notes/mltxml-annotations/).
- Shotcut and MLT are free and open source, and run on macOS, Windows and Linux.

Rejected:

- **OpenTimelineIO:** stores cuts, clips and markers well, but has no portable form for keyframed transforms or text, so curves would be lost.
- **FCPXML with DaVinci Resolve (free edition):** Resolve imports cuts from FCPXML, but titles and animations are lossy, and the free edition cannot render from the command line, so the pipeline would need a second renderer.
- **Kdenlive project files:** also MLT XML, but with more internal structure (bin, sequence ids, document properties), so they are harder to generate correctly. Kdenlive stays a possible second target if a reviewer prefers it.
- **OpenShot JSON:** simpler to generate, and libopenshot can render it, but it is a second engine with no advantage over MLT for this use.
- **Remotion and Motion Canvas:** scenes are code, so a reviewer cannot change curves in an editor. Remotion also requires a paid company license for some teams.

### Structure of the files

- **Scene file** (`output/<runId>/scenes/scene-NN.mlt`): one scene. Tracks: background, one track per layer in drawing order, and the narration for the scene's time range on an audio track, so that a reviewer can time text to the voice. A bubble has two tracks: the bubble SVG, and its text with the layer id `<layer id>#text`. One track per layer, not per group, lets the reviewer move one layer in time without moving the others.
- **Preview file** (`output/<runId>/scenes/scene-NN.preview.mlt`): the same scene written at the preview size (`scenes.previewShortSide`). It is only rendered, never edited.
- **Full project** (`output/<runId>/project.mlt`): every scene in order on one timeline, with the narration and music tracks. It is made from the scene data and from any scene file that a reviewer edited.
- Every producer and filter that the generator writes has a property `science-shorts:layer="<layer id>"`. The parser uses it to map the edited file back to layers. Shotcut 26.11.15 keeps this property on producers and filters when it saves (verified in the spike, below).
- Scene-level data is not stored on the tractor (the element that combines the tracks). Shotcut rewrote the tractor on save and dropped the `science-shorts:scene` property from it (verified in the spike). The generator stores the scene id in the `science-shorts:scene` property of the background producer.
- The generator does not rely on XML comments or on the `title` attribute. Shotcut removed every comment and replaced the `title` of the `mlt` element and of the tractor with "Shotcut version 26.11.15" (verified in the spike).
- Media paths in the file are relative to the file, so the bundle works on another computer.

### Render

- `melt project.mlt -consumer avformat:final.mp4 ...` renders the final video. A scene preview is a second project written at the preview size, not a render with melt's consumer `width` and `height` options: those options cut off the left and right edges of images (verified: about 3% of the width on each side).
- melt must run with stdin closed, because it waits for keyboard commands while stdin is open. The consumer also gets `terminate_on_pause=1` and `real_time=-1`.
- When the project has no audio track, melt does not finish the audio stream and does not exit after the last frame (verified). The render writes the video without audio (`an=1`) in that case.
- Layers are positioned with the Shotcut filter "Size, Position & Rotate" (`affine`) in Fill mode (`transition.fill=1`, `transition.distort=0`). Fit mode (`transition.fill=0`) never scales an image up, so a background could not cover the frame.
- A full-size 1080x1920 scene with a photo background, two images, a text layer and a bubble renders at about 80 ms per frame on the development Mac (measured).
- Text layers need MLT's Qt module (for example the `qtext` or `dynamictext` filter). Homebrew's `mlt` build may not include it. The `melt` program inside the Shotcut app (`/Applications/Shotcut.app/Contents/MacOS/melt`, MLT 7.43.0 in Shotcut 26.11.15) has `qtext`, `dynamictext`, `qtblend`, `affine` and `qimage` (verified with `melt -query`). The path is a config value, `scenes.meltPath`, and its default is that path.
- Fonts are found through the operating system. On macOS, melt and Shotcut use fonts in `~/Library/Fonts` and do not read fontconfig files, so `assets:sync` copies the library fonts there.

### Spike results (2026-12-24)

The spike used Shotcut 26.11.15 on macOS 15.7.3. A hand-written file with a background video, an Apple Vision sticker, a text layer in the Google font Bangers and a Noto emoji PNG rendered correctly with melt: 6 seconds of 1080x1920 video in 7.5 seconds. The file opened in Shotcut, was edited and saved, and the saved file rendered again with one fix (the first item below).

- **Shotcut disables the first video blend.** On save, Shotcut set `disable=1` on the `qtblend` transition from the black base track to V1. The hand-written file blended every video track onto track 0 (`a_track=0`). With that one transition disabled, melt rendered only V1 and dropped V2 to V4. When the transitions for V2 to V4 use `a_track=1`, the saved file renders every layer. The generator writes the layout that Shotcut expects, and the render test renders a file saved by Shotcut. Open: copy the exact transition layout from a project that Shotcut itself creates with four video tracks.
- **Keyframe strings.** Shotcut rewrote every keyframe time from a frame number to a clock time and kept the easing letters. Example of a saved `transition.rect` on the `affine` filter: `00:00:00.000i=-930 1150 927 330 1;00:00:01.500=76 1150 927 330 1;00:00:03.000c=76 1100 927 330 1;00:00:03.600c=61 1110.93 927 330 1`. The rectangle is `x y w h opacity` in pixels, and positions can be decimals. The rotation curve is `transition.fix_rotate_x`, with the same format. The parser reads clock times and frame numbers.
- **Easing letters** (from `keyframe_type_map[]` in MLT's `src/framework/mlt_animation.c`). The letter goes before `=` on the keyframe where a segment starts, and it applies until the next keyframe. Discrete `|`, linear (no letter), smooth `~`, smooth natural `$`, smooth tight `-`. For in, out and in-out: sine `a b c`, quadratic `d e f`, cubic `g h i`, quartic `j k l`, quintic `m n o`, exponential `p q r`, circular `s t u`, back `v w x`, elastic `y z A`, bounce `B C D`. A negative time counts from the end of the clip.
- **Text.** The `dynamictext` filter stores the words in `argument` and the box in `geometry`, which uses the same keyframe format. Shotcut changed `size` from 200 to 1920 because `shotcut:usePointSize=0` makes it fit the text to the box. The generator writes `shotcut:usePointSize=1` when it sets a point size. Shotcut added `underline=0` and `strikethrough=0`.
- **Added by Shotcut, and safe to ignore:** `meta.media.*`, `shotcut:hash`, `meta.shotcut.vui`, `shotcut:animIn` and `shotcut:animOut`, a hidden `audiolevel` filter on every playlist, and `shotcut:processingMode` and `shotcut:skipConvert` on the tractor.
- **Trims move keyframes.** When a clip's start is trimmed in Shotcut, the filter gets an `in` attribute and the keyframes are rewritten from the new start. In the spike, a trim of 0.633 seconds on the emoji clip changed its first keyframe to an interpolated value. The change list compares keyframes in scene time, not clip time.
- When the MLT render replaces the ffmpeg render, `renderShot`, `composeFinal`'s concat and subtitles code, and the captions module are deleted. A search for `zoompan`, `render-shot` and `captions.ass` must then find nothing in `src/`.

### Handback

1. The review page has a "Download project" link for each scene and for the full video. It serves a zip with the MLT file, the media, the fonts and a README that says which Shotcut version to use and how to save.
2. The reviewer edits in Shotcut, saves, and uploads the `.mlt` file on the review page. This needs a new upload route in `review-routes.ts`. The upload is stored in `output/<runId>/edits/`.
3. The pipeline checks the file: it is valid XML, every file it names is in the bundle or was uploaded with it, and every layer still has a license that is allowed.
4. The pipeline renders a preview of the uploaded file and shows it on the review page with a list of changes: for each `science-shorts:layer` id, what changed in timing, keyframes, text or font; and which layers or filters were added or removed by hand.
5. Changes that map to `SceneSchema` are written back to the scene data, so later steps and agents see them. Changes that do not map are kept in the file, and the scene is marked `editedByHand`. From then on, the edited file is the source for that scene.
6. An agent revision never replaces a hand-edited scene without the reviewer's choice. When the reviewer rejects such a scene with notes, the scene writer receives the scene data parsed from the edited file and must keep the hand edits unless the notes ask otherwise.
7. Media that a reviewer adds in Shotcut must be uploaded with the file, and the reviewer must pick its license from `allowedLicenses` or mark it as their own work.

## 5. Agents

- **Scene writer agent** (`scene-writer-agent`): new. It receives the script, the approved storyboard, the narration timing, the run's stickers and candidates, and the tools `assets-find`, `assets-list-fonts` and `stickers-find`. It returns `SceneSchema` objects. When no fitting asset exists, it may ask for a new image (below).
- **Knowledge page** `context/knowledge/scenes.md`: shared rules for the scene writer and the scene check agent: the safe zone (YouTube Shorts covers the bottom and the right edge with buttons and text), at most a few words per text layer, at most three moving layers at a time, contrast rules, one idea per scene, and the accuracy rule below.
- **Accuracy rule.** A generated image never shows the real organism, object or fact that the narration states. Generated images are only for decoration, clipart, backgrounds and clearly drawn diagrams. The real subject is always a sticker or photo from a licensed source. This follows the project goal "accurate".
- **Image generation.** An `images` module with a `generate` action that declares `approval`, because it costs money. The result is saved to the asset library with the model and the prompt, and it is used only after a human approves it in the scene review. The model is FLUX.1 schnell (Apache 2.0) on a Cloud Run GPU job, built with the same Terraform pattern as `infra/narration-gpu`. When a scene uses a realistic generated image, the video review shows a reminder that YouTube asks creators to disclose realistic altered or synthetic content.
- **Scene check agent.** The media reviewer pattern (`viewImages`) is used again: the agent looks at a contact sheet of each rendered scene and reports problems such as text over a face, a sticker cut off by the frame edge, or unreadable text. It does not approve scenes; it adds notes for the human. When its call fails, the note says so and the review still runs.

## 6. Checks in code

Each check runs before the scene review and is shown on the review page as passed or failed, as `src/mastra/review/VISION.md` asks.

- Every layer is inside the safe zone at every keyframe, or is marked as allowed to leave the frame.
- Every text layer has at most the configured number of words and uses a font from the library.
- Every asset and candidate has an allowed license, and every sticker is approved by a human.
- Every layer's start and end times are inside the scene.
- The scenes together last exactly `format.durationSeconds`, as `fitShotsToDuration` does for shots.
- A generated image is not used as the subject that a beat's search plan names.

## 7. Workflow changes

New order after the storyboard:

1. Storyboard and storyboard review (as today).
2. Narration, music and music review (as today). Scenes come after narration, so text can be timed to the voice.
3. `cut-out-stickers`: cuts out every candidate that the media review marked as a good sticker and that the library does not have yet.
4. `sticker-review`.
5. `write-scenes`: the scene writer agent, then the code checks, then the scene check agent.
6. `scene-review` loop: one group per scene on the review page, each with a preview video, the checks, the agent notes, and a download link for the scene's MLT project. The edit box has every scene's layer JSON. Reject with rejected scenes: the scene writer writes those scenes again. Reject with changed layer JSON: those scenes are built again without the agent. Reject with notes only: every scene is written again. Approve with rejections or changed JSON is refused, so that the reviewer always sees the new previews. The upload link is phase 6. The MLT file uses relative paths into the run folder, so the download opens only on the computer that ran the workflow until phase 6.
7. `render-video`: builds `project.mlt` and renders it with melt.
8. `video-review`: as today, plus the full-project download and upload. An uploaded full project is rendered again before approval.

A config section `scenes` controls the new steps: `enabled` (when false, the old one-shot path runs until it is deleted), `maxTextWords`, `safeZone` (for layers other than text), `textSafeZone` (for text and bubbles, from the working rule in `context/knowledge/video/captions.md`), `previewShortSide`, and the sticker engine.

## 8. Build phases

1. **Spike (format check).** Done on 2026-12-24. The format works, with one fix to the track blend layout. The results are in section 4, "Spike results". Install Shotcut. By hand, write one MLT XML file with a background video, a PNG sticker with transparency moved by keyframes with easing, a text layer in a Google font, an emoji, and a custom `science-shorts:layer` property. Render it with melt. Open it in Shotcut, change one curve and one text, save, and render again. Record the exact keyframe and filter strings that Shotcut writes, and whether it keeps the custom property. If Shotcut drops the property, use the layer id in the filter or producer `title` instead. If the spike fails, stop and choose another format before phase 3.
2. **Asset library** with fonts, emoji, the bubble and clipart generators, and the `assets` module. Done.
3. **Stickers:** the classification field, the human mark on the media review page, the cutout engine, the sticker review. Done.
4. **Scene data and MLT generator:** `SceneSchema`, the preset expander, the MLT XML writer, scene preview rendering, the scene review with download. Done.
5. **Scene writer agent,** the knowledge page, the code checks and the scene check agent. Done. The steps are in `src/mastra/workflows/produce-short/steps/6d-stickers.ts` and `6e-scenes.ts`. The final render does not use the scenes yet; that is phase 6.
6. **Handback and full project:** the upload route, the parser and change list, the full project, the final render with melt, and deletion of the ffmpeg shot render and the captions module.
7. **Image generation.**

Each phase has unit tests that need no API calls, as the current tests do. The MLT generator has a structure test (tracks, blend layout, layer properties, relative paths), and a render test runs melt on a small file when melt is installed, as the ffmpeg render test does now.

## Open questions

- **Moving-video stickers.** Cutting a subject out of a video clip needs a video segmentation model such as SAM 2 (Apache 2.0) on a GPU. Not in this design.
- **FLUX.1 schnell output terms.** The model weights are Apache 2.0. Confirm that the published model card puts no limit on commercial use of the images before phase 7.
- **Word timing.** Timing text to single words needs word timestamps. ElevenLabs can return character timing; the VoxCPM2 job does not. A forced-alignment step could add timing for both. Shotcut 26.11.15 includes `whisper-cli` (whisper.cpp), which can write word timestamps; this is not yet tested. Until then, text is timed to the beat.
