import { beforeAll, describe, expect, test } from 'bun:test';

type DefineAgentModule = typeof import('./define-agent');
type AgentsModule = typeof import('./index');

let loadAgentGuide: DefineAgentModule['loadAgentGuide'];
let agents: AgentsModule['agents'];

beforeAll(async () => {
  process.env.CONTEXT_DB_URL = ':memory:';
  ({ loadAgentGuide } = await import('./define-agent'));
  ({ agents } = await import('./index'));
});

describe('agent guides', () => {
  test('every agent has a guide file that is not empty', () => {
    for (const agent of Object.values(agents)) expect(loadAgentGuide(agent.id).length).toBeGreaterThan(0);
  });

  test('a missing guide names the paths it looked in', () => {
    expect(() => loadAgentGuide('no-such-agent')).toThrow('no-such-agent.md');
  });
});
