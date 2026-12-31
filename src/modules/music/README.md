# Music

Generates instrumental background music, and keeps a library of saved tracks with tags. The `generate-music` step generates several samples for each run. In the `music-review` step a person plays them, chooses the music for the video, and saves the samples worth keeping to the library.

`music.provider` in the video config chooses how the samples are generated:

- **`elevenlabs`** (the default): the ElevenLabs Music API. It needs `ELEVENLABS_API_KEY` and a paid ElevenLabs plan. ElevenLabs bills every generated track by its length. Each sample is one request, because a request returns one track.
- **`cloud-run`**: ACE-Step 1.5 (turbo model) in the Cloud Run GPU job that `infra/music-gpu` creates. It needs `music.cloudRun` and gcloud application default credentials. Google bills the GPU time of each task. All samples of a round are generated in one job execution, with at most `music.cloudRun.maxTasks` tasks (3 by default). Each sample gets a random seed, which is returned with the sample. See `infra/music-gpu/README.md` for the setup, the cost and the limits.

- **Model, sample count and prompts:** the `music` section of the video config. The `cloud-run` provider ignores `music.modelId`.
- **Usage terms:** the Eleven Music terms do not allow prompts that name real artists, songs, albums, labels or publishers. Generated music must not be used to build a music library offered to others. The library here is for this project's own videos.

## Actions

- `generate-samples` (write): takes `briefs` (each a `prompt` and `tags`), `lengthMs`, `modelId`, `outDir`, `firstIndex`, `provider` (`elevenlabs` or `cloud-run`) and `cloudRun` (required for `cloud-run`). It generates one sample per brief, writes `sample-NN.mp3` files, and returns each sample with its path, length and tags, plus the ElevenLabs song id or the ACE-Step seed. The `cloud-run` provider shortens a prompt to 512 characters at a word boundary and keeps the length between 10 and 600 seconds. The action needs a person's approval, because both providers are billed. A call without `{ approval: { approvedBy } }` is refused with `APPROVAL_REQUIRED`.
- `save-tracks` (write): takes `libraryDir` and `tracks`. It copies each file into `<libraryDir>/tracks/` and adds the track to `<libraryDir>/index.json`. A track id is made from its title, with a number added when the id is taken.
- `find-tracks` (read): takes `libraryDir`, `tags` and `matchAll`. It returns the tracks that have one of the tags (or every tag when `matchAll` is true), with the most matching tags first. Without tags it returns every track, newest first.

## The library index

`index.json` is a JSON array. Each entry has `id`, `title`, `file` (relative to the library folder), `tags`, `prompt`, `modelId`, `durationSeconds`, and, when known, `songId`, `topic` and `runId`, plus `savedAt`. Tags are stored lowercase without duplicates, so a search matches regardless of how a tag was typed. A saved track has the tags of the brief it was generated from plus the tags the reviewer added.

The library folder is `music.libraryDir` from the video config. When that is empty, it is `data/music`, or `$MEDIA_DATA_DIR/music` when `MEDIA_DATA_DIR` is set. Only one process should save tracks at a time, because the index is one file.

## Files

- `module.ts`: the module class and its actions.
- `music.ts`: the `MusicProvider` interface, `ElevenLabsMusic`, which calls `POST https://api.elevenlabs.io/v1/music` with `force_instrumental: true`, and `normalizeTags`.
- `cloud-run.ts`: `CloudRunMusic`, which writes the job manifest, runs one execution of the music job, downloads each FLAC file and converts it to mp3. It uses `CloudRunJob` from `src/services/google-cloud/cloud-run-job.ts`, the same code as the narration job.
- `settings.ts`: `CloudRunMusicSettingsSchema`, the schema of `music.cloudRun`.
- `library.ts`: `MusicLibrary`, which reads and writes the index and copies the track files.

## Dependencies

`music.ts` imports `probeDuration` from `../video/services/ffmpeg.ts` to read the length of each mp3 file. `library.ts` imports `JsonListStore` from `../store.ts`. `cloud-run.ts` imports `probeDuration` and `runFfmpeg` from the same file, and `CloudRunJob` from `../../services/google-cloud/cloud-run-job.ts`.
