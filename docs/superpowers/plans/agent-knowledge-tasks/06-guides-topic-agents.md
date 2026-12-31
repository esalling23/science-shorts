### Task 6: Guides of the topic agents

**Files:**
- Modify: `src/mastra/public/agents/topic-strategist-agent.md`
- Modify: `src/mastra/public/agents/topic-scout-agent.md`
- Modify: `src/mastra/public/agents/topic-verifier-agent.md`

**Interfaces:**
- Consumes: knowledge page names (they are written by other tasks at the same time, so do not wait for them): `pipeline`, `topics`, `topics/judging-a-topic`, `topics/finding-topics`, `topics/trends`, `topics/source-licences`, `topics/evidence-and-sources`, `publishing/metrics`.
- Produces: guides with the seven headings from the common brief.

Read first lists:
- topic-strategist-agent: `[[pipeline]]`, `[[topics]]`, `[[topics/judging-a-topic]]`, `[[topics/finding-topics]]`, `[[topics/trends]]`, `[[publishing/metrics]]`
- topic-scout-agent: `[[pipeline]]`, `[[topics/judging-a-topic]]`, `[[topics/trends]]`, `[[topics/source-licences]]`
- topic-verifier-agent: `[[pipeline]]`, `[[topics/evidence-and-sources]]`, `[[topics/source-licences]]`

- [ ] **Step 1: Read** the three guides, the steps and schemas that call the agents (`src/mastra/workflows/feedback-loop/`, `src/mastra/workflows/topic-discovery/` including `rank.ts`, `verify.ts` and `steps.ts`, and `src/mastra/schemas.ts`), and `src/mastra/agents/index.ts` for each agent's `web` and `maxSteps`.
- [ ] **Step 2: Rewrite** each guide with the seven headings. The strategist guide must say that, when there are no videos or comments, it suggests starter topics and says so in `reason` (read the current guide text and the code in `audience-feedback.ts` to state this exactly). The verifier guide keeps all of its step-5 rules inline. Keep the existing prompt-injection sentence of the scout and verifier guides.
- [ ] **Step 3: Check** that each guide has the seven headings in order (`grep -n '^## '`) and that every output field named in the guide exists in the schema (print the schema and compare).

Out of scope: the other guides, any page, any code.
