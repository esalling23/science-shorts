import { z } from 'zod';

/** Settings of the Cloud Run narration job. The values come from the outputs of infra/narration-gpu. */
export const CloudRunNarrationSettingsSchema = z.object({
  project: z.string().min(1),
  region: z.string().min(1),
  job: z.string().min(1),
  jobsBucket: z.string().min(1),
  voiceFile: z.string().min(1).describe('Name of the reference clip in the voice bucket.'),
  voiceTranscript: z.string().optional().describe('Transcript of the reference clip. With it, VoxCPM2 matches the voice more closely.'),
  cfgValue: z.number().positive().optional(),
  inferenceTimesteps: z.number().int().positive().optional(),
  // Each task loads the model once, so a task should generate a whole script, not one sentence.
  maxTasks: z.number().int().positive().optional(),
  pollIntervalMs: z.number().int().positive().optional(),
  timeoutMs: z.number().int().positive().optional(),
});

export type CloudRunNarrationSettings = z.infer<typeof CloudRunNarrationSettingsSchema>;
