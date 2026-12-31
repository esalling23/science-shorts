import { afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import type { ClaudeContextOptions } from '@eeeron/core/context/claude';
import { ClaudeSDKAgent } from '@mastra/claude';

type DefineAgentModule = typeof import('./define-agent');

let defineAgentModule: DefineAgentModule;

beforeAll(async () => {
  process.env.CONTEXT_DB_URL = ':memory:';
  defineAgentModule = await import('./define-agent');
});

const emptyContext: ClaudeContextOptions = {
  mcpServers: {},
  createMcpServers: () => ({}),
  allowedTools: [],
  tools: [],
  plugins: [],
  skills: [],
  systemPromptAppend: '',
};

const webAgent = {
  id: 'research-agent',
  name: 'Research Agent',
  description: 'test',
  model: 'main',
  web: true,
} as const;

describe('buildClaudeSdkOptions', () => {
  test('Claude options keep the isolation settings', () => {
    const options = defineAgentModule.buildClaudeSdkOptions(webAgent, 'guide', emptyContext);
    expect(options.settingSources).toEqual([]);
    expect(options.strictMcpConfig).toBe(true);
  });

  test('Claude options merge the context', () => {
    const context: ClaudeContextOptions = {
      mcpServers: { context: { type: 'stdio', command: 'unused' } },
      createMcpServers: () => ({ context: { type: 'stdio', command: 'unused' } }),
      allowedTools: ['mcp__context__context_knowledge_search'],
      tools: [],
      plugins: [{ type: 'local', path: '/plugins/research-agent-abc' }],
      skills: ['context-research-agent:hooks'],
      systemPromptAppend: 'Use the knowledge pages.',
    };
    const options = defineAgentModule.buildClaudeSdkOptions(webAgent, 'guide', context);
    expect(options.allowedTools).toEqual(
      expect.arrayContaining(['WebSearch', 'WebFetch', 'mcp__context__context_knowledge_search']),
    );
    expect(options.tools).toEqual(['WebSearch', 'WebFetch']);
    expect(options.mcpServers).toBeUndefined();
    expect(options.plugins).toEqual(context.plugins);
    expect(options.skills).toEqual(context.skills);
    expect(String(options.systemPrompt).startsWith('guide')).toBe(true);
    expect(String(options.systemPrompt).endsWith('Use the knowledge pages.')).toBe(true);
  });

  test('Claude options add the built-in tools of the context without duplicates', () => {
    const options = defineAgentModule.buildClaudeSdkOptions(webAgent, 'guide', {
      ...emptyContext,
      tools: ['Skill', 'WebSearch'],
    });
    expect(options.tools).toEqual(['WebSearch', 'WebFetch', 'Skill']);
    expect(options.allowedTools).toEqual(expect.arrayContaining(['Skill']));
  });

  test('an empty systemPromptAppend leaves the guide unchanged', () => {
    const options = defineAgentModule.buildClaudeSdkOptions(webAgent, 'guide', emptyContext);
    expect(options.systemPrompt).toBe('guide');
  });
});

describe('ContextClaudeAgent', () => {
  const spies: { mockRestore: () => void }[] = [];
  afterEach(() => {
    for (const spy of spies.splice(0)) spy.mockRestore();
  });

  function makeAgent() {
    let created = 0;
    const agent = new defineAgentModule.ContextClaudeAgent(
      { id: 'test-agent', description: 'test', sdkOptions: { model: 'haiku' } },
      () => ({ context: { type: 'stdio', command: `server-${++created}` } }),
    );
    return { agent, created: () => created };
  }

  test('each run gets new MCP servers and keeps the other per-run options', async () => {
    const generate = spyOn(ClaudeSDKAgent.prototype, 'generate').mockResolvedValue({} as never);
    spies.push(generate);
    const { agent, created } = makeAgent();
    await agent.generate('one', { sdkOptions: { maxTurns: 3 } });
    await agent.generate('two');
    expect(created()).toBe(2);
    const first = generate.mock.calls[0]?.[1]?.sdkOptions;
    const second = generate.mock.calls[1]?.[1]?.sdkOptions;
    expect(first?.maxTurns).toBe(3);
    expect(first?.mcpServers).toEqual({ context: { type: 'stdio', command: 'server-1' } });
    expect(second?.mcpServers).toEqual({ context: { type: 'stdio', command: 'server-2' } });
  });

  test('stream and the resume methods also get new MCP servers', async () => {
    const stream = spyOn(ClaudeSDKAgent.prototype, 'stream').mockResolvedValue({} as never);
    const resumeGenerate = spyOn(ClaudeSDKAgent.prototype, 'resumeGenerate').mockResolvedValue({} as never);
    const resumeStream = spyOn(ClaudeSDKAgent.prototype, 'resumeStream').mockResolvedValue({} as never);
    spies.push(stream, resumeGenerate, resumeStream);
    const { agent, created } = makeAgent();
    await agent.stream('one');
    await agent.resumeGenerate({ message: 'two', continue: true });
    await agent.resumeStream({ message: 'three', continue: true });
    expect(created()).toBe(3);
    expect(stream.mock.calls[0]?.[1]?.sdkOptions?.mcpServers).toBeDefined();
    expect(resumeGenerate.mock.calls[0]?.[1]?.sdkOptions?.mcpServers).toBeDefined();
    expect(resumeStream.mock.calls[0]?.[1]?.sdkOptions?.mcpServers).toBeDefined();
  });

  test('a caller can still pass its own mcpServers for one run', async () => {
    const generate = spyOn(ClaudeSDKAgent.prototype, 'generate').mockResolvedValue({} as never);
    spies.push(generate);
    const { agent } = makeAgent();
    await agent.generate('one', { sdkOptions: { mcpServers: {} } });
    expect(generate.mock.calls[0]?.[1]?.sdkOptions?.mcpServers).toEqual({});
  });

  test('defineAgent returns a ContextClaudeAgent in claude-code mode', async () => {
    const agent = await defineAgentModule.defineAgent({ id: 'research-agent', name: 'R', description: 'test', model: 'main' });
    expect(agent).toBeInstanceOf(defineAgentModule.ContextClaudeAgent);
  });
});
