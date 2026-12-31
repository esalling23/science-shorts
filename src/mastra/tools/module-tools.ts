import type { Action, ModuleClass } from '@eeeron/core';
import { createTool } from '@mastra/core/tools';
import { ALL_MODULES } from '../../modules/modules';

type AnyTool = ReturnType<typeof createTool>;

/**
 * Turns one module action into a Mastra tool with the id `<module>-<action>`.
 * An action that declares `approval` becomes a tool with `requireApproval`, so the agent pauses until a person approves.
 */
export function moduleActionTool(moduleId: string, actionName: string, action: Action): AnyTool {
  return createTool({
    id: `${moduleId}-${actionName}`,
    title: action.title,
    description: action.approval
      ? `${action.description} A person must approve each call: ${action.approval.reason}`
      : action.description,
    inputSchema: action.input,
    requireApproval: action.approval !== undefined,
    execute: async (input, context) => {
      // Mastra pauses for a person only when an agent calls the tool. A direct call from Studio, the HTTP routes or a
      // workflow has no agent context, so it passes no approval and the action refuses with APPROVAL_REQUIRED.
      const calledByAgent = context?.agent !== undefined;
      const approval = calledByAgent ? { approvedBy: `agent-tool-approval:${context.agent!.agentId}` } : undefined;
      return action.execute(input, { approval });
    },
  });
}

/** Builds one tool for every action of every module, keyed by tool id. */
export function buildModuleTools(modules: readonly ModuleClass[] = ALL_MODULES): Record<string, AnyTool> {
  const tools: Record<string, AnyTool> = {};
  for (const ModuleClass of modules) {
    const instance = new ModuleClass();
    for (const [actionName, action] of Object.entries(instance.actions)) {
      const tool = moduleActionTool(instance.id, actionName, action);
      tools[tool.id] = tool;
    }
  }
  return tools;
}

export const moduleTools = buildModuleTools();
