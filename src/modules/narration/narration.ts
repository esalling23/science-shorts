import { writeFile } from 'node:fs/promises';
import { probeDuration } from '../video/services/ffmpeg';

export interface NarrationProvider {
  /** Writes speech for `text` to `outPath` as mp3 and returns its length in seconds. */
  synthesize(text: string, outPath: string): Promise<number>;
}

export class ElevenLabsNarration implements NarrationProvider {
  constructor(
    private readonly apiKey: string,
    private readonly voiceId: string,
    private readonly modelId: string,
  ) {}

  async synthesize(text: string, outPath: string): Promise<number> {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': this.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: this.modelId }),
    });
    if (!response.ok) throw new Error(`ElevenLabs request failed: ${response.status} ${await response.text()}`);
    await writeFile(outPath, Buffer.from(await response.arrayBuffer()));
    return probeDuration(outPath);
  }
}
