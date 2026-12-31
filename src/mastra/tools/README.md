# Module tools

`module-tools.ts` turns every action of every module in `src/modules/modules.ts` into a Mastra tool. The tool id is `<module>-<action>`, for example `narration-synthesize`. `src/mastra/index.ts` registers the tools on the Mastra instance, so an agent can use them and Studio lists them.

## Approval

A module action can declare `approval: { reason }`. The action then refuses to run with `APPROVAL_REQUIRED` unless the caller passes `{ approval: { approvedBy } }`. This rule is in `@eeeron/core`, so it applies to every caller.

- **Agents:** the tool for such an action has `requireApproval: true`. Mastra pauses the agent and shows approve and decline buttons. After a person approves, the tool passes `{ approvedBy: 'agent-tool-approval:<agent id>' }` to the action.
- **Direct calls:** Mastra does not ask for approval when Studio, the HTTP routes or a workflow calls a tool directly. These calls have no agent context, so the tool passes no approval and the action refuses.
- **Workflow steps:** a step calls the action itself and names the review step that a person approved just before it, for example `{ approvedBy: 'review:video-review' }`.

These actions need approval now:

- `narration-synthesize`: ElevenLabs bills each call.
- `youtube-upload`: the video becomes visible to other people.

To gate another action, add `approval: { reason: '...' }` to it in its `module.ts`, then update the list above and the expected list in `module-tools.test.ts`.
