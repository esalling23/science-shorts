# Agents

Each agent is defined in two places. Its settings are in `index.ts`: id, name, description, model, web access, image viewing and maximum steps. Its guide is a markdown file in `src/mastra/public/agents/<id>.md`. The guide is the agent's instructions, also called its system prompt. To change how an agent behaves, edit its guide. The TypeScript does not need to change.

## Where the guides are stored

```
src/mastra/public/agents/
  research-agent.md
  scriptwriter-agent.md
  script-reviewer-agent.md
  media-scout-agent.md
  media-reviewer-agent.md
  storyboard-agent.md
  topic-strategist-agent.md
```

The file name must equal the agent's `id`. `defineAgent` in `define-agent.ts` calls `loadAgentGuide(id)`, which reads the file once, when the server starts. After you edit a guide, restart the dev server if the change does not take effect.

The whole file is sent to the model as written. Do not add notes for people to the file, because the model reads them too.

## Adding an agent

1. Write the guide in `src/mastra/public/agents/<id>.md`, for example `fact-checker-agent.md`.
2. Add the agent to `index.ts`:

   ```ts
   export const factCheckerAgent = await defineAgent({
     id: 'fact-checker-agent',
     name: 'Fact Checker Agent',
     description: 'Checks each claim in a script against its sources.',
     model: 'main', // 'main' or 'fast', see MODELS in define-agent.ts
     web: true, // optional: gives the agent web search and web page fetch
     maxSteps: 20, // optional: the default is 10
     // viewImages: true, // optional: lets the agent open image files from AGENT_FILES_DIR with the Read tool (claude-code mode). In api-key mode the caller sends the images in the message.
   });
   ```

3. Add it to the `agents` object at the end of `index.ts`. `src/mastra/index.ts` registers that object with Mastra.
4. Run `bun test`. `agents.test.ts` checks that every agent in `agents` has a guide that is not empty.

If the guide file is missing or empty, the server does not start. The error names the agent and the paths that were searched.

## Why the guides are in the public folder

The Mastra build copies `src/mastra/public` into `.mastra/output`. It does not copy other files that are not imported as code. A guide next to this README would not be in the build, so the server would fail when it starts from the build output.

Mastra also runs the server in a different working directory for each command:

- `bun run dev` (`mastra dev`) runs in `src/mastra/public`.
- `bun run start` (`mastra start`, after `bun run build`) runs in `.mastra/output`, which contains a copy of `src/mastra/public`.

So the relative path `agents/<id>.md` finds the guide for both commands. Tests and scripts run from the project folder, so `loadAgentGuide` also looks in `src/mastra/public/agents`.

Source: `node_modules/@mastra/core/dist/docs/references/reference-project-structure.md` and `reference-workspace-local-filesystem.md`, section "Relative paths and execution context".
