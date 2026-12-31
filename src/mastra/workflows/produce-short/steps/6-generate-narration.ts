/* ------------------------------------------------------------------ */
/* 6. Narration                                                        */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import path from 'path';
import NarrationModule from '../../../../modules/narration/module';
import { NarrationSchema } from '../../../schemas';
import { StoryboardedSchema } from './5-create-storyboard';
import { narrationText } from './2-3-write-script';

const narrationModule = new NarrationModule();

export const NarratedSchema = StoryboardedSchema.extend({ narration: NarrationSchema });
export const generateNarration = createStep({
  id: 'generate-narration',
  description: 'Generates the voice-over with text to speech.',
  inputSchema: StoryboardedSchema,
  outputSchema: NarratedSchema,
  execute: async ({ inputData }) => {
    const { ctx, script } = inputData;
    const audioPath = path.join(ctx.workDir, 'narration.mp3');
    const durationSeconds = await narrationModule.actions.synthesize.execute({
      text: narrationText(script),
      outPath: audioPath,
      provider: ctx.config.narration.provider,
      voiceId: ctx.config.narration.voiceId,
      modelId: ctx.config.narration.modelId,
      cloudRun: ctx.config.narration.cloudRun,
    }, {
      // A person approved the script and the storyboard in the review just before this step.
      approval: { approvedBy: 'review:storyboard-review' },
    });
    return { ...inputData, narration: { audioPath, durationSeconds } };
  },
});
