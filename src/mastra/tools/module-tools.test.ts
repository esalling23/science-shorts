import { Action, Module } from '@eeeron/core';
import { describe, expect, test } from 'bun:test';
import { z } from 'zod';
import { buildModuleTools, moduleTools } from './module-tools';

const calls: string[] = [];

class FakeBillingModule extends Module {
  readonly id = 'billing';
  readonly name = 'Billing';
  readonly version = '1.0.0';
  readonly description = 'A fake paid service for tests.';
  readonly actions = {
    charge: new Action({
      kind: 'write',
      description: 'Charges a card.',
      input: z.object({ cents: z.number() }),
      approval: { reason: 'Costs money.' },
      run: ({ cents }) => {
        calls.push(`charged ${cents}`);
        return cents;
      },
    }),
  };
}

// The tests call execute directly with a hand-made context, so they need the tool's runtime signature.
type CallableTool = { execute: (input: unknown, context?: unknown) => Promise<unknown>; requireApproval?: unknown };

describe('module tools', () => {
  test('the paid and public actions require approval, and the others do not', () => {
    const needsApproval = Object.entries(moduleTools)
      .filter(([, tool]) => (tool as CallableTool).requireApproval === true)
      .map(([id]) => id);
    expect(needsApproval.sort()).toEqual(['music-generate-samples', 'narration-synthesize', 'youtube-upload']);
    expect(Object.keys(moduleTools)).toContain('captions-build');
  });

  test('a direct call without an agent is refused, and an agent call runs after Mastra approval', async () => {
    calls.length = 0;
    const charge = buildModuleTools([FakeBillingModule])['billing-charge'] as unknown as CallableTool;

    const refused = await charge.execute({ cents: 5 }, {}).catch((error: unknown) => error);
    expect(refused).toMatchObject({ code: 'APPROVAL_REQUIRED' });
    expect(calls).toEqual([]);

    const result = await charge.execute({ cents: 5 }, { agent: { agentId: 'writer', toolCallId: 'call-1', messages: [] } });
    expect(result).toBe(5);
    expect(calls).toEqual(['charged 5']);
  });
});
