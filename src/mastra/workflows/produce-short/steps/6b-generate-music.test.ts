import { describe, expect, test } from 'bun:test';
import { defineVideoConfig } from '../../../../config/video-config';
import { fitCaption } from '../../../../modules/music/cloud-run';
import { sampleBriefs } from './6b-generate-music';

describe('sampleBriefs', () => {
  test('a long reviewer note is kept when the prompt is shortened to the ACE-Step caption limit', () => {
    const config = defineVideoConfig({});
    const pkg = { ctx: { config, topic: 'How octopuses change color' } } as unknown as Parameters<typeof sampleBriefs>[0];
    const note = `Make it calmer and slower, with fewer percussion hits ${'and softer strings '.repeat(10)}end-of-note`;
    const [brief] = sampleBriefs(pkg, { notes: note, rejected: [] } as unknown as Parameters<typeof sampleBriefs>[1]);
    expect(brief.prompt.length).toBeGreaterThan(512);
    expect(fitCaption(brief.prompt)).toContain('end-of-note');
    expect(brief.prompt.startsWith(config.music.briefs[0].prompt)).toBe(true);
  });
});
