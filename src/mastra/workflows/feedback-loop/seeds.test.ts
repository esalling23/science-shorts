import { describe, expect, it } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { TopicBacklog, type TopicIdea } from '../../../modules/store';
import { addIdeasWithOrigin, hasAudienceComments, seedsFromIdeas, startDiscoveryRun, type DiscoveryRunner } from './audience-feedback';

const ideas: TopicIdea[] = [
  { topic: 'Octopus arms', angle: 'Each arm thinks', reason: 'Many comments ask how octopuses move', priority: 7 },
  { topic: 'Tardigrades', angle: 'Survive space', reason: 'Viewers liked the water bear short', priority: 5 },
];

function fakeRunner(calls: Array<{ seeds?: string[] }>, status = 'success'): DiscoveryRunner {
  return {
    createRun: async () => ({
      start: async ({ inputData }) => {
        calls.push(inputData);
        return { status };
      },
    }),
  };
}

describe('seedsFromIdeas', () => {
  it('returns one "<topic>: <reason>" text per idea', () => {
    expect(seedsFromIdeas(ideas)).toEqual([
      'Octopus arms: Many comments ask how octopuses move',
      'Tardigrades: Viewers liked the water bear short',
    ]);
  });

  it('returns an empty list for no ideas', () => {
    expect(seedsFromIdeas([])).toEqual([]);
  });
});

describe('hasAudienceComments', () => {
  const video = (comments: Array<{ text: string; likes: number }>) => ({ comments });

  it('is false for no videos', () => {
    expect(hasAudienceComments([])).toBe(false);
  });

  it('is false for videos with empty comments', () => {
    expect(hasAudienceComments([video([]), video([])])).toBe(false);
  });

  it('is true when one video has one comment', () => {
    expect(hasAudienceComments([video([]), video([{ text: 'Cool', likes: 1 }])])).toBe(true);
  });
});

describe('addIdeasWithOrigin', () => {
  async function savedOrigins(origin: 'audience' | 'starter') {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'seeds-test-'));
    try {
      const file = path.join(dir, 'backlog.json');
      const added = await addIdeasWithOrigin(new TopicBacklog(file), ideas, origin);
      expect(added.map((idea) => idea.topic)).toEqual(['Octopus arms', 'Tardigrades']);
      const stored = JSON.parse(await readFile(file, 'utf8')) as Array<{ origin?: string }>;
      return stored.map((entry) => entry.origin);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  it('saves the ideas with origin "audience" when there are comments', async () => {
    expect(await savedOrigins('audience')).toEqual(['audience', 'audience']);
  });

  it('saves the ideas with origin "starter" when there are no comments', async () => {
    expect(await savedOrigins('starter')).toEqual(['starter', 'starter']);
  });
});

describe('startDiscoveryRun', () => {
  it('starts a run with the seeds', async () => {
    const calls: Array<{ seeds?: string[] }> = [];
    await startDiscoveryRun({ ideas, enabled: true, hasComments: true, workflow: fakeRunner(calls) });
    expect(calls).toEqual([{ seeds: seedsFromIdeas(ideas) }]);
  });

  it('starts nothing when there are no seeds', async () => {
    const calls: Array<{ seeds?: string[] }> = [];
    await startDiscoveryRun({ ideas: [], enabled: true, hasComments: true, workflow: fakeRunner(calls) });
    expect(calls).toEqual([]);
  });

  it('starts nothing when discovery is disabled', async () => {
    const calls: Array<{ seeds?: string[] }> = [];
    await startDiscoveryRun({ ideas, enabled: false, hasComments: true, workflow: fakeRunner(calls) });
    expect(calls).toEqual([]);
  });

  it('starts nothing when there are no audience comments', async () => {
    const calls: Array<{ seeds?: string[] }> = [];
    await startDiscoveryRun({ ideas, enabled: true, hasComments: false, workflow: fakeRunner(calls) });
    expect(calls).toEqual([]);
  });

  it('does not throw when the discovery run fails', async () => {
    const failing: DiscoveryRunner = {
      createRun: async () => ({
        start: async () => {
          throw new Error('boom');
        },
      }),
    };
    await expect(startDiscoveryRun({ ideas, enabled: true, hasComments: true, workflow: failing })).resolves.toBeUndefined();
  });
});
