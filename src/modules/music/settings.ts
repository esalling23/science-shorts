import { z } from 'zod';

/** Settings of the Cloud Run music job. The values come from the outputs of infra/music-gpu. */
export const CloudRunMusicSettingsSchema = z.object({
  project: z.string().min(1),
  region: z.string().min(1),
  job: z.string().min(1),
  jobsBucket: z.string().min(1),
  // The turbo model is trained for about 8 steps, and the docs allow 1 to 20.
  inferenceSteps: z.number().int().min(1).max(20).optional(),
  shift: z.number().positive().optional(),
  // Each task loads the model once, so fewer tasks cost less start time and more tasks finish a round sooner.
  maxTasks: z.number().int().positive().optional(),
  pollIntervalMs: z.number().int().positive().optional(),
  timeoutMs: z.number().int().positive().optional(),
});

export type CloudRunMusicSettings = z.infer<typeof CloudRunMusicSettingsSchema>;
