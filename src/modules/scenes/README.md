# Scenes

Builds an animated scene as an MLT XML project, checks it, and renders it with melt. A scene is a background (a photo or video from the run's media, a library asset, or a colour) with layers drawn over it: stickers, images, videos, emoji, clipart, text and speech or thought bubbles. Shotcut opens the same MLT file, so a person can change any curve or timing and hand the file back.

- **Renderer:** melt from Shotcut, by default `/Applications/Shotcut.app/Contents/MacOS/melt`. That build has the Qt services that scenes use: `qimage` (PNG, JPEG and SVG with transparency), `dynamictext`, `affine` and `qtblend`.
- **Fonts:** on macOS, melt and Shotcut find fonts only in `~/Library/Fonts`, not through fontconfig. `bun run assets:sync` installs the library fonts there.
- **Cost:** none. melt runs on the local Mac. A full-size 1080x1920 scene with five layers renders at about 80 ms per frame.
- **Known limits:** text is drawn by `dynamictext` on a transparent layer the size of the frame, so each text layer costs more than an image layer.

## The scene format

`schema.ts` defines `SceneSchema`. Positions and sizes are fractions of the frame: `x` and `y` are the layer center, and `width` is the layer width. A layer has `startSeconds` and `endSeconds` inside the scene, and three presets:

- `enter`: none, pop, fade, slide-left, slide-right, slide-up, slide-down, drop.
- `exit`: the same presets without drop.
- `idle`: none, wiggle, bob, pulse, spin. It runs between the end of the enter preset and the start of the exit preset.

A layer can also have `keyframes`, which set `x`, `y`, `scale`, `rotation` or `opacity` at a time `t`, in seconds from the layer start. Each keyframe has an `easing` (linear, hold, smooth, or `<curve>-in`, `-out` or `-in-out` for sine, quad, cubic, quart, quint, expo, circ, back, elastic and bounce). `presets.ts` turns presets and keyframes into poses, and `mlt.ts` writes the poses as Shotcut keyframes with the same easings, so the curves can be edited in Shotcut.

## Actions

- `build` (write): takes `libraryDir`, `scene`, `sceneId`, `media`, `frame`, `outDir`, and optionally `narration` (`path` and `inSeconds`) and `previewShortSide`. It draws the bubbles in `<outDir>/bubbles/<sceneId>/` and writes `<outDir>/<sceneId>.mlt`. With `previewShortSide`, it also writes `<outDir>/<sceneId>.preview.mlt` at that smaller size. It returns `mltPath` and `previewMltPath`. When the scene names an asset or candidate that does not exist, it writes nothing and returns the ids in `missing`.
- `check` (read): takes `libraryDir`, `scene`, `media`, `frame` and `limits`. It returns one result per check: every asset and candidate exists, layer times are inside the scene, text is short, text uses a library font, licenses are allowed and stickers are approved, layers stay inside the safe zone (text and bubbles inside the stricter `textSafeZone`), and few layers move at the same time.
- `render` (write): takes `mltFile`, `outFile` and `meltPath`. It renders the file at its own profile size to an H.264 mp4 and returns `videoPath`. It is unavailable when melt is not installed.

`checkTotalDuration` in `checks.ts` checks that the scenes of a video last the video length. The workflow calls it directly.

## The MLT file

- Each layer has its own track, in drawing order, above a background track. A bubble has two tracks: the bubble SVG and its text (`<layer id>#text`).
- Every producer and filter has the property `science-shorts:layer` with its layer id, and the background producer has `science-shorts:scene` with the scene id. Shotcut keeps these properties when it saves, so an edited file can be mapped back to the scene.
- The blend from the base track to the background track is disabled, and every higher track blends onto the background track. Shotcut writes this layout when it saves.
- Paths are relative to the folder of the MLT file, so the folder can be moved as a whole.
- Positions use the Shotcut filter "Size, Position & Rotate" (`affine`) in Fill mode, with keyframes on `transition.rect` and `transition.fix_rotate_x`.

## melt behavior that the code depends on

- melt waits for keyboard commands while its stdin is open, so `render.ts` closes stdin.
- When the project has no audio track, melt never finishes the audio stream and does not exit after the last frame. `render.ts` writes the video without audio in that case.
- melt's consumer `width` and `height` options cut off the left and right edges of images. For a small preview, `build` writes a second project at the smaller size instead.

## Files

- `module.ts`: the module class, its actions, and `scaledFrame`.
- `schema.ts`: the scene, layer, keyframe and text style schemas, and the easing letters of MLT.
- `presets.ts`: expands presets and keyframes into poses.
- `resources.ts`: finds the assets and media that a scene names, reads image sizes, and draws bubbles.
- `mlt.ts`: writes the MLT XML.
- `render.ts`: runs melt.
- `checks.ts`: the code checks.

## Dependencies

`resources.ts` and `module.ts` import `AssetLibrary` from `../assets/library.ts`, and `resources.ts` imports `drawBubble` from `../assets/shapes.ts`.
