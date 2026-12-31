import { Action, Module } from '@eeeron/core';
import { z } from 'zod';
import { CloudRunNarration } from './cloud-run';
import { ElevenLabsNarration } from './narration';
import { CloudRunNarrationSettingsSchema } from './settings';

export default class NarrationModule extends Module {
  readonly id = 'narration';
  readonly name = 'Narration';
  readonly version = '1.1.0';
  readonly description =
    'Turns narration text into speech, with ElevenLabs (needs ELEVENLABS_API_KEY) or with VoxCPM2 in a Cloud Run GPU job (needs gcloud application default credentials). Both are billed per call.';

  readonly actions = {
    synthesize: new Action({
      title: 'Synthesize speech',
      kind: 'write',
      description: 'Writes speech for the text to an mp3 file and returns its length in seconds.',
      input: z.object({
        text: z.string().min(1),
        outPath: z.string().min(1),
        provider: z.enum(['elevenlabs', 'cloud-run']).default('elevenlabs'),
        voiceId: z.string().min(1).describe('ElevenLabs voice id.'),
        modelId: z.string().min(1).describe('ElevenLabs model id, such as "eleven_multilingual_v2".'),
        cloudRun: CloudRunNarrationSettingsSchema.optional().describe("Required when provider is 'cloud-run'."),
      }),
      approval: { reason: 'ElevenLabs bills each call by the number of characters, and the Cloud Run job bills GPU time.' },
      run: ({ text, outPath, provider, voiceId, modelId, cloudRun }) => {
        if (provider === 'cloud-run') {
          if (!cloudRun) throw new Error("narration.cloudRun is not set. The 'cloud-run' provider needs it.");
          return new CloudRunNarration(cloudRun).synthesize(text, outPath);
        }
        const key = process.env.ELEVENLABS_API_KEY;
        if (!key) throw new Error('ELEVENLABS_API_KEY is not set. Narration needs it.');
        return new ElevenLabsNarration(key, voiceId, modelId).synthesize(text, outPath);
      },
    }),
  };
}
