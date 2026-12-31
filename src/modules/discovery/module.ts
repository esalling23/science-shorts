import { Action, ActionKind, Module } from '@eeeron/core';
import { z } from 'zod';
import { collectItems } from './collect';
import { SeenItems } from './seen';
import { assertSourcesAllowed } from './source-checks';
import { DiscoverySourceSchema } from './types';

const seenPath = z.string().min(1).describe('Path of the seen file. It stores the ids of items that earlier runs already ranked, such as data/discovery-seen.json.');

export default class DiscoveryModule extends Module {
  readonly id = 'discovery';
  readonly name = 'Discovery';
  readonly version = '1.0.0';
  readonly description =
    'Reads feeds and paper search services (RSS, arXiv, PubMed and OpenAlex), and returns recent items that earlier runs did not see, newest first. It also counts the items in the seen file. It calls no model and costs nothing.';

  readonly actions = {
    collect: new Action({
      title: 'Collect recent items',
      kind: ActionKind.Read,
      description:
        'Reads every source, keeps items published within maxAgeDays that are not in the seen file, removes duplicate links, and returns the items newest first with the errors of the sources that failed. It does not change the seen file.',
      input: z.object({
        sources: z.array(DiscoverySourceSchema),
        maxAgeDays: z.number().int().min(1),
        seenPath,
      }),
      run: ({ sources, maxAgeDays, seenPath }) => {
        assertSourcesAllowed(sources);
        return collectItems({ sources, maxAgeDays, seen: new SeenItems(seenPath) });
      },
    }),

    seen: new Action({
      title: 'Count seen items',
      kind: ActionKind.Read,
      description: 'Returns how many item ids the seen file stores. A missing file counts as 0.',
      input: z.object({ seenPath }),
      run: async ({ seenPath }) => ({ count: await new SeenItems(seenPath).count() }),
    }),
  };
}
