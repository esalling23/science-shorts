import { describe, expect, it } from 'bun:test';
import { defineVideoConfig } from '../../../../config/video-config';
import type { RunContext } from '../../../schemas';
import { researchPrompt } from './1-research-topic';

const config = defineVideoConfig();
const baseContext: RunContext = { config, topic: 'Octopus arms: each arm decides on its own', workDir: '/tmp/run' };

// The text the research step sent before leads existed, written out by hand.
const promptWithoutLeads = `Research this topic for a 20-second video about science and biology facts.
Topic: Octopus arms: each arm decides on its own
Audience: curious general audience, age 13 and older
Return at least 2 distinct sources and 3 to 6 verified facts.`;

describe('researchPrompt', () => {
  it('is the same text as before when there are no leads', () => {
    expect(researchPrompt(baseContext)).toBe(promptWithoutLeads);
  });

  it('is the same text as before when the leads list is empty', () => {
    expect(researchPrompt({ ...baseContext, leads: [] })).toBe(promptWithoutLeads);
  });

  it('lists every lead under the added line', () => {
    const prompt = researchPrompt({
      ...baseContext,
      leads: [
        { title: 'Octopus study', url: 'https://example.org/octopus' },
        { title: 'Neuron paper', url: 'https://example.org/neurons' },
      ],
    });
    const [head, ...rest] = prompt.split('\nStart from these sources if they hold up, and find others if they do not:\n');
    expect(head).toBe(promptWithoutLeads);
    expect(rest).toHaveLength(1);
    expect(rest[0]).toContain('Octopus study');
    expect(rest[0]).toContain('https://example.org/octopus');
    expect(rest[0]).toContain('Neuron paper');
    expect(rest[0]).toContain('https://example.org/neurons');
  });
});
