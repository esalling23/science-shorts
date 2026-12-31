# Narration

Turns the narration text of a script into speech, and saves it as an mp3 file. Two providers are available: ElevenLabs, and VoxCPM2 with a cloned voice in a Cloud Run GPU job. The `generate-narration` step calls it, and the `compose-final` action of the video module mixes the file into the final video.

- **Provider:** `narration.provider` in the video config, `elevenlabs` (the default) or `cloud-run`.
- **ElevenLabs:** needs `ELEVENLABS_API_KEY`. The voice and the model are `narration.voiceId` and `narration.modelId`. ElevenLabs bills every call by the number of characters.
- **Cloud Run:** needs gcloud application default credentials (`gcloud auth application-default login`) and `narration.cloudRun` in the video config. `infra/narration-gpu` creates the job, and its README describes the settings. Google bills the GPU time of each execution, about $0.0003 per second.

## Actions

- `synthesize` (write): takes `text`, `outPath`, `provider`, `voiceId`, `modelId` and `cloudRun`, writes the mp3 file, and returns its length in seconds. It needs a person's approval, because both providers bill each call. A call without `{ approval: { approvedBy } }` is refused with `APPROVAL_REQUIRED`.

## Files

- `module.ts`: the module class and its actions.
- `narration.ts`: the `NarrationProvider` interface and `ElevenLabsNarration`.
- `cloud-run.ts`: `CloudRunNarration`. It uploads a manifest of texts to the jobs bucket, starts one execution of the Cloud Run job, waits for it, downloads each wav file and converts it to mp3. `synthesizeMany` generates several texts in one execution, with up to `maxTasks` GPUs at the same time.
- `settings.ts`: the schema of `narration.cloudRun`, which the video config and the action both use.

The `generate-narration` step calls `narrationModule.actions.synthesize.execute(...)` with the voice and model from the video config. It passes `{ approvedBy: 'review:storyboard-review' }`, because a person approves the script and the storyboard in that review just before the step.

## Dependencies

`narration.ts` imports `probeDuration` from `../video/services/ffmpeg.ts` to read the length of the mp3 file. This is an import of a helper function, not a call to an action of the video module.
