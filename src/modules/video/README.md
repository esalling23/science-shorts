# Video

Edits videos with ffmpeg. The module downloads the chosen media, renders each storyboard shot to a clip, joins the clips with narration, music and captions, and makes preview images for reviewers.

- **Requires:** `ffmpeg` and `ffprobe` on the `PATH`.

## Actions

- `probe-duration` (read): returns the length in seconds of a local file or a URL.
- `download` (write): copies the file at a URL to a local file. The file is downloaded only when the media cache does not have it yet.
- `render-shot` (write): renders one shot to a silent H.264 clip with the exact frame size, frame rate and length. A still image gets the shot's motion: zoom in, zoom out, pan left, pan right or none.
- `compose-final` (write): joins the shot clips, adds the narration (sped up when it is too long), optional music and captions, and returns the path of the final video.
- `extract-preview` (write): writes a small JPEG of an image, or of one frame of a video.
- `extract-contact-sheet` (write): writes one JPEG with a grid of frames taken at evenly spaced times of a video.

## Files

- `module.ts`: the module class and its actions.
- `services/ffmpeg.ts`: `runFfmpeg`, `runFfprobe`, `remoteInput`, `probeDuration` and `download`, which the other files use.
- `services/render-shot.ts`: `renderShot`.
- `services/compose-final.ts`: `composeFinal`.
- `services/previews.ts`: `extractPreview` and `extractContactSheet`.
- `services/media-cache.ts`: `cachedDownload`, which downloads each URL once into a folder in the system temp folder. Image previews and `download` both use it, so render-video does not download an image that a review already downloaded.

The `render-video` step calls the `download`, `render-shot` and `compose-final` actions. The media review code (`src/mastra/workflows/produce-short/media/previews.ts`) calls the `extract-contact-sheet` and `extract-preview` actions.

## Notes

- `-user_agent` works only for HTTP inputs. ffmpeg refuses it for a local file, so `remoteInput` is for URLs only.
- A contact sheet reads each frame with its own HTTP seek, so the whole video is not downloaded.
- Every download and every ffmpeg read of a URL goes through `mediaRequest` in `src/modules/requests.ts`. At most 2 run at the same time, and a request refused with HTTP 429 is repeated after 5, 15 and 45 seconds. Without this limit, a media review sent about 40 requests to upload.wikimedia.org at once, and Wikimedia refused them with HTTP 429.
- `compose-final` takes paths relative to `workDir`, because the subtitles filter cannot parse some absolute paths.
