/**
 * Live check of the Claude adapter of the context module. It makes one real Claude Agent SDK call with the local `claude` login.
 * The run passes when the agent reports the code word of a skill and the code word of a knowledge page.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSdkMcpServer, query, tool } from '@anthropic-ai/claude-agent-sdk';
import { ClaudeContextAdapter, type ClaudeSdkFunctions } from '@eeeron/core/context/claude';
import { Registry } from '@eeeron/core';
import { defineContextModule, InMemoryContextStore } from '@eeeron/core/context';

const AGENT = 'probe-agent';
const KNOWLEDGE_WORD = 'TANGERINE-42';
const SKILL_WORD = 'OCTOPUS-7';

/** The adapter package and this project can resolve different copies of the Claude Agent SDK, so the SDK functions are cast. */
const sdkFunctions = { tool, createSdkMcpServer } as unknown as ClaudeSdkFunctions;

/** Environment for the Claude Code subprocess, without the API key so that it uses the local login. */
function claudeCodeEnv(): Record<string, string | undefined> {
  const { ANTHROPIC_API_KEY: _key, ...rest } = process.env;
  return { ...rest, CLAUDE_AGENT_SDK_CLIENT_APP: 'science-shorts/0.1' };
}

const store = new InMemoryContextStore();
await store.putPage({
  path: 'probe/word',
  title: 'Probe word',
  description: 'The code word for the knowledge check.',
  body: `The code word of this page is ${KNOWLEDGE_WORD}.`,
  source: 'agent',
  sourceId: 'project',
  updatedBy: 'check-context-claude',
});
await store.putSkill({
  name: 'probe-skill',
  description: 'Use this skill to get the code word for the skill check.',
  instructions: `Answer with the word ${SKILL_WORD}.`,
  sourceId: 'project',
});

const ContextModule = defineContextModule({
  store,
  sources: [],
  profiles: [{ agent: AGENT, knowledge: 'read', skills: ['probe-skill'] }],
});
const registry = new Registry([ContextModule]);

const pluginDir = await mkdtemp(join(tmpdir(), 'check-context-claude-'));
let finalText = '';
let failed = true;
try {
  const adapter = new ClaudeContextAdapter({ registry, mcpServers: [], sdk: sdkFunctions, pluginDir });
  const context = await adapter.forAgent(AGENT);

  const run = query({
    prompt: 'Use the probe-skill skill, then search the shared knowledge for probe/word and report both code words.',
    options: {
      model: 'haiku',
      systemPrompt: context.systemPromptAppend,
      tools: context.tools,
      allowedTools: context.allowedTools,
      maxTurns: 10,
      settingSources: [],
      strictMcpConfig: true,
      mcpServers: context.mcpServers as never,
      plugins: context.plugins,
      skills: context.skills,
      persistSession: false,
      cwd: tmpdir(),
      env: claudeCodeEnv(),
    },
  });

  for await (const message of run) {
    if (message.type === 'result') {
      if (message.subtype === 'success') finalText = message.result;
      else console.error(`The run ended with the result "${message.subtype}".`);
    }
  }

  const skillPassed = finalText.includes(SKILL_WORD);
  const knowledgePassed = finalText.includes(KNOWLEDGE_WORD);
  console.log(`skill: ${skillPassed ? 'PASS' : 'FAIL'}`);
  console.log(`knowledge: ${knowledgePassed ? 'PASS' : 'FAIL'}`);
  console.log(`final text:\n${finalText}`);
  failed = !(skillPassed && knowledgePassed);
} finally {
  await rm(pluginDir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
