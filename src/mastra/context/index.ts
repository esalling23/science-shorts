import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Registry } from "@eeeron/core";
import {
  type AgentProfileInput,
  type ContextSource,
  coreContextSource,
  type McpServerDef,
  type SyncReport,
  ContextFeature,
} from "@eeeron/core/context";
import { LibsqlContextStore } from "@eeeron/context-libsql";
import { ALL_MODULES } from "../../modules/modules.ts";

/** `mastra dev` runs in `src/mastra/public` and `mastra start` runs in `.mastra/output`, so the root is searched for. */
function findProjectRoot(): string {
  let folder = resolve(process.cwd());
  while (true) {
    if (existsSync(join(folder, "context", "knowledge")))
      return join(folder, "context");
    const parent = dirname(folder);
    if (parent === folder) break;
    folder = parent;
  }
  throw new Error(
    `Could not find a "context/knowledge" folder in ${process.cwd()} or any folder above it. Run the project from its root folder.`,
  );
}

/** The default file is next to the context folder, so the store is the same whichever folder the server runs in. */
export function defaultStoreUrl(contextFolder: string): string {
  return `file:${join(dirname(contextFolder), "context.db")}`;
}

function createStore(contextFolder: string): LibsqlContextStore {
  const url = process.env.CONTEXT_DB_URL ?? process.env.TURSO_DATABASE_URL;
  if (!url)
    return new LibsqlContextStore({ url: defaultStoreUrl(contextFolder) });
  const authToken = process.env.CONTEXT_DB_URL
    ? undefined
    : process.env.TURSO_AUTH_TOKEN;
  return new LibsqlContextStore({ url, ...(authToken ? { authToken } : {}) });
}

const contextFolder = findProjectRoot();
const sources: ContextSource[] = [
  coreContextSource,
  { id: "project", root: contextFolder },
];

const writers = new Set(["topic-strategist-agent", "script-reviewer-agent"]);

/** The profiles cannot be built from the agents, because the agents import this file. */
export const CONTEXT_PROFILES: AgentProfileInput[] = [
  "research-agent",
  "scriptwriter-agent",
  "script-reviewer-agent",
  "media-scout-agent",
  "media-reviewer-agent",
  "storyboard-agent",
  "topic-strategist-agent",
  "topic-scout-agent",
  "topic-verifier-agent",
].map((agent) => ({
  agent,
  tools: [],
  knowledge: writers.has(agent) ? "write" : "read",
}));

CONTEXT_PROFILES.push(
  {
    agent: "scene-writer-agent",
    tools: ["assets.find", "assets.list-fonts", "stickers.find"],
    knowledge: "read",
  },
  { agent: "scene-check-agent", tools: [], knowledge: "read" },
);

export const mcpServers: McpServerDef[] = [];

const context = new ContextFeature({
  store: createStore(contextFolder),
  sources,
  profiles: CONTEXT_PROFILES,
});

export const registry = new Registry([...ALL_MODULES, context]);

const outcome = await registry.runAction("context", "sync");
if (!outcome.ok)
  throw new Error(`The context sync failed: ${JSON.stringify(outcome.error)}`);

export const syncReport = outcome.result as SyncReport;

for (const problem of syncReport.problems) {
  console.warn(
    `context sync problem in source "${problem.sourceId}", file "${problem.file}": ${problem.problem}`,
  );
}
