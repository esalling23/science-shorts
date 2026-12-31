import { Action, Module } from '@eeeron/core';
import { z } from 'zod';
import { ShotSchema } from '../../mastra/schemas';
import { buildCaptions } from './build-captions';
import captionEvents from './events';

const FrameSizeSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export default class CaptionsModule extends Module<typeof captionEvents> {
  readonly id = 'captions';
  readonly name = 'Captions';
  readonly version = '1.0.0';
  readonly description = 'Writes the captions of a video as an Advanced SubStation Alpha (.ass) subtitle file.';

  constructor() {
    super(captionEvents);
  }

  readonly actions = {
    build: new Action({
      title: 'Build captions',
      kind: 'read',
      description: 'Returns the text of an .ass subtitle file with one caption per shot, timed by the shot durations.',
      input: z.object({
        shots: z.array(ShotSchema).min(1),
        size: FrameSizeSchema.describe('Frame size in pixels of the video that the captions are drawn on.'),
        fontSize: z.number().positive().describe('Font size in pixels of the frame.'),
      }),
      run: ({ shots, size, fontSize }) => buildCaptions(shots, size, fontSize),
    }),
  };
}
