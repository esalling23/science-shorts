import { beforeAll, describe, expect, test } from 'bun:test';

type ContextModule = typeof import('./index.ts');

let context: ContextModule;

beforeAll(async () => {
  process.env.CONTEXT_DB_URL = ':memory:';
  context = await import('./index.ts');
});

describe('project context', () => {
  test('the registry has no broken modules', () => {
    expect(context.registry.list().broken).toEqual([]);
  });

  test('the sync loads the migrated pages as file pages', async () => {
    const outcome = await context.registry.runAction('context', 'knowledge-read', {
      agent: 'research-agent',
      path: 'scripts/hooks',
    });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect((outcome.result as { source: string }).source).toBe('file');
    expect(context.syncReport.problems).toEqual([]);
  });

  test('every agent has a profile', async () => {
    const { agents } = await import('../agents/index.ts');
    const agentIds = Object.values(agents).map((agent) => agent.id);
    const profileIds = context.CONTEXT_PROFILES.map((profile) => profile.agent);
    for (const id of agentIds) expect(profileIds).toContain(id);
    expect(profileIds.length).toBe(agentIds.length);
  });

  test('only the topic strategist and script reviewer can write', () => {
    const writers = context.CONTEXT_PROFILES.filter((profile) => profile.knowledge === 'write').map(
      (profile) => profile.agent,
    );
    expect(writers.sort()).toEqual(['script-reviewer-agent', 'topic-strategist-agent']);
  });

  test('the default store file is next to the context folder, not in the working folder', () => {
    expect(context.defaultStoreUrl('/projects/science-shorts/context')).toBe('file:/projects/science-shorts/context.db');
  });
});
