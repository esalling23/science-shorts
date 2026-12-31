import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import { ClaudeContextAdapter, type ClaudeContextOptions, type ClaudeSdkFunctions } from '@eeeron/core/context/claude';
import { MastraContextAdapter } from '@eeeron/core/context/mastra';
import {
  ClaudeSDKAgent,
  type ClaudeAgentOptions,
  type ClaudeSDKAgentResumeData,
  type ClaudeSDKAgentRunOptions,
  type ClaudeSDKOptions,
} from '@mastra/claude';
import { Agent } from '@mastra/core/agent';
import type { MessageListInput } from '@mastra/core/agent/message-list';
import { createSkill } from '@mastra/core/skills';
import { createTool, webFetchTool, webSearchTool } from '@mastra/core/tools';
import { MCPClient } from '@mastra/mcp';
import { mcpServers, registry } from '../context/index.ts';

/**
 * How agents reach Claude.
 * - `claude-code` (default): runs each agent through the Claude Agent SDK, which uses the local `claude` login.
 * - `api-key`: calls the Anthropic API directly with ANTHROPIC_API_KEY.
 */
export type ClaudeAuthMode = 'claude-code' | 'api-key';

export const claudeAuthMode: ClaudeAuthMode = process.env.CLAUDE_AUTH === 'api-key' ? 'api-key' : 'claude-code';

/** Files that agents may open with the Read tool. It is inside the agents' working folder, so reading needs no permission. */
export const AGENT_FILES_DIR = path.join(tmpdir(), 'science-shorts-agent-files');

/**
 * The adapter package and this project can resolve different copies of the Claude Agent SDK, and the types of two copies do not match.
 * The SDK functions are cast here, and the `mcpServers` value is cast in `buildClaudeSdkOptions`.
 */
const sdkFunctions = { tool, createSdkMcpServer } as unknown as ClaudeSdkFunctions;

/** Only the adapter of the active mode is created. The other mode never uses its adapter. */
const claudeAdapter =
  claudeAuthMode === 'claude-code'
    ? new ClaudeContextAdapter({ registry, mcpServers, sdk: sdkFunctions })
    : undefined;
const mastraAdapter =
  claudeAuthMode === 'api-key'
    ? new MastraContextAdapter({ registry, mcpServers, mastra: { createTool, createSkill, MCPClient } })
    : undefined;

const MODELS = {
  main: 'claude-sonnet-5-5',
  fast: 'claude-haiku-5-5',
} as const;

export interface AgentDefinition {
  /** Also names the agent's guide file: src/mastra/public/agents/<id>.md. */
  id: string;
  name: string;
  description: string;
  model: keyof typeof MODELS;
  /** Gives the agent web search and web page fetch. */
  web?: boolean;
  /**
   * Lets the agent look at image files. In claude-code mode the agent opens files in AGENT_FILES_DIR with the Read tool.
   * In api-key mode the caller must send the images in the message instead.
   */
  viewImages?: boolean;
  maxSteps?: number;
}

/** Environment for the Claude Code subprocess, without the API key so that it uses the local login. */
function claudeCodeEnv(): Record<string, string | undefined> {
  const { ANTHROPIC_API_KEY: _key, ...rest } = process.env;
  return { ...rest, CLAUDE_AGENT_SDK_CLIENT_APP: 'science-shorts/0.1' };
}

/**
 * Reads an agent's instructions from its markdown guide.
 * The Mastra server runs in src/mastra/public under `mastra dev` and in .mastra/output under `mastra start`,
 * and the build copies src/mastra/public there, so `agents/<id>.md` is found in both. The second path is for tests and scripts run from the project folder.
 */
export function loadAgentGuide(id: string): string {
  const candidates = [path.resolve('agents', `${id}.md`), path.resolve('src/mastra/public/agents', `${id}.md`)];
  const file = candidates.find((candidate) => existsSync(candidate));
  if (!file) throw new Error(`The guide for agent "${id}" is missing. Looked in: ${candidates.join(', ')}`);
  const guide = readFileSync(file, 'utf8').trim();
  if (!guide) throw new Error(`The guide for agent "${id}" is empty: ${file}`);
  return guide;
}

function withAppend(instructions: string, append: string): string {
  return append ? `${instructions}\n\n${append}` : instructions;
}

/**
 * Builds the static Claude Agent SDK options of an agent. The context adds its tools, plugins and skills to the isolated base.
 * The MCP servers are not part of it, because `ContextClaudeAgent` creates new ones for each run.
 */
export function buildClaudeSdkOptions(
  definition: AgentDefinition,
  instructions: string,
  context: ClaudeContextOptions,
): ClaudeSDKOptions {
  const { model, web = false, viewImages = false, maxSteps = 10 } = definition;
  const tools = [
    ...new Set([...(web ? ['WebSearch', 'WebFetch'] : []), ...(viewImages ? ['Read'] : []), ...context.tools]),
  ];
  return {
    model: MODELS[model],
    systemPrompt: withAppend(instructions, context.systemPromptAppend),
    // Only the listed built-in tools exist for the agent. The tools of the context are added to the allowed list.
    tools,
    allowedTools: [...tools, ...context.allowedTools],
    maxTurns: maxSteps,
    // Do not load ~/.claude settings, hooks, plugins, CLAUDE.md files or MCP servers into the agents.
    settingSources: [],
    strictMcpConfig: true,
    plugins: context.plugins,
    skills: context.skills,
    persistSession: false,
    cwd: tmpdir(),
    env: claudeCodeEnv(),
  };
}

type McpServersFactory = () => NonNullable<ClaudeSDKOptions['mcpServers']>;

/**
 * A Claude agent that gives every run its own MCP server instances. An in-process MCP server accepts one connection,
 * so a server instance that two parallel runs share would leave the second run without the context tools.
 * The per-run `sdkOptions` that Mastra merges over the static `sdkOptions` replace `mcpServers` as a whole.
 */
export class ContextClaudeAgent extends ClaudeSDKAgent {
  readonly #createMcpServers: McpServersFactory;

  constructor(options: ClaudeAgentOptions, createMcpServers: McpServersFactory) {
    super(options);
    this.#createMcpServers = createMcpServers;
  }

  #withServers<T extends ClaudeSDKAgentRunOptions<any>>(options: T | undefined): T {
    return { ...options, sdkOptions: { mcpServers: this.#createMcpServers(), ...options?.sdkOptions } } as T;
  }

  override generate<OUTPUT = undefined>(messages: MessageListInput, options?: ClaudeSDKAgentRunOptions<OUTPUT>) {
    return super.generate(messages, this.#withServers(options));
  }

  override stream<OUTPUT = undefined>(messages: MessageListInput, options?: ClaudeSDKAgentRunOptions<OUTPUT>) {
    return super.stream(messages, this.#withServers(options));
  }

  override resumeGenerate<OUTPUT = undefined>(
    resumeData: ClaudeSDKAgentResumeData,
    options?: ClaudeSDKAgentRunOptions<OUTPUT>,
  ) {
    return super.resumeGenerate(resumeData, this.#withServers(options));
  }

  override resumeStream<OUTPUT = undefined>(
    resumeData: ClaudeSDKAgentResumeData,
    options?: ClaudeSDKAgentRunOptions<OUTPUT>,
  ) {
    return super.resumeStream(resumeData, this.#withServers(options));
  }
}

export async function defineAgent(definition: AgentDefinition): Promise<Agent> {
  const { id, name, description, model, web = false, maxSteps = 10 } = definition;
  const instructions = loadAgentGuide(id);

  if (mastraAdapter) {
    const context = await mastraAdapter.forAgent(id);
    return new Agent({
      id,
      name,
      description,
      instructions: withAppend(instructions, context.instructionsAppend),
      model: `anthropic/${MODELS[model]}`,
      tools: { ...(web ? { web_search: webSearchTool, web_fetch: webFetchTool } : {}), ...context.tools },
      skills: context.skills,
      defaultOptions: { maxSteps },
    });
  }

  if (!claudeAdapter) throw new Error(`No context adapter exists for the Claude auth mode "${claudeAuthMode}".`);
  const context = await claudeAdapter.forAgent(id);
  return new ContextClaudeAgent(
    { id, name, description, sdkOptions: buildClaudeSdkOptions(definition, instructions, context) },
    context.createMcpServers as McpServersFactory,
  );
}
