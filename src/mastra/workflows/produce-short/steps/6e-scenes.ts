/* ------------------------------------------------------------------ */
/* 6e. Scenes: write, build and check one scene per shot, then review */
/* ------------------------------------------------------------------ */
import { readFile } from 'node:fs/promises';
import type { Mastra } from '@mastra/core/mastra';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { AssetLibrary, type ResolvedAsset } from '../../../../modules/assets/library';
import { checkTotalDuration } from '../../../../modules/scenes/checks';
import { type Scene, SceneSchema } from '../../../../modules/scenes/schema';
import { claudeAuthMode } from '../../../agents/define-agent';
import { ChoiceRejectionSchema, createReviewStep } from '../../../review/create-review-step';
import type { FoundMedia } from '../../../schemas';
import { buildScene, CheckResultSchema, SCENE_SHEET_COLUMNS, SCENE_SHEET_ROWS, type SceneItem, SceneItemSchema, sceneStarts } from '../scenes/build';
import { changedScenes, SceneFeedbackSchema, sceneFeedbackFrom, scenesToRewrite } from '../scenes/decisions';
import { assetsLibraryDir } from '../scenes/files';
import { sceneIdFor, type SceneWriterInput, writeScenesWithAgent } from '../scenes/write';
import { StickeredSchema } from './6d-stickers';

export const ScenedSchema = StickeredSchema.extend({
  scenes: z.object({
    items: z.array(SceneItemSchema),
    /** Whether the scenes together last as long as the video. Null when scenes are off. */
    totalCheck: CheckResultSchema.nullable(),
  }),
  /** Set while the reviewer's last decision asks for changes. The scene review loop ends when it is empty. */
  sceneFeedback: SceneFeedbackSchema.optional(),
});

type Stickered = z.infer<typeof StickeredSchema>;
type Scened = z.infer<typeof ScenedSchema>;

function mediaById(data: Stickered): Map<string, FoundMedia> {
  return new Map(data.candidates.flatMap((c) => c.items).map((m) => [m.id, m]));
}

async function runStickers(data: Stickered): Promise<ResolvedAsset[]> {
  const library = new AssetLibrary(assetsLibraryDir(data.ctx.config));
  const assets = await Promise.all(data.stickers.savedAssetIds.map((id) => library.get(id)));
  return assets.filter((a): a is ResolvedAsset => Boolean(a));
}

async function writerInput(data: Stickered, shotIndexes: number[], revision?: SceneWriterInput['revision']): Promise<SceneWriterInput> {
  return {
    script: data.script,
    shots: data.storyboard.shots,
    candidates: data.candidates,
    stickers: await runStickers(data),
    config: data.ctx.config,
    libraryDir: assetsLibraryDir(data.ctx.config),
    shotIndexes,
    revision,
  };
}

/** Builds the given scenes. The other items are kept as they are. */
async function buildItems(data: Stickered, scenes: readonly Scene[], rebuild: ReadonlySet<string>, previous: readonly SceneItem[] = []): Promise<SceneItem[]> {
  const media = mediaById(data);
  const starts = sceneStarts(scenes);
  const items: SceneItem[] = [];
  for (const [i, scene] of scenes.entries()) {
    const sceneId = sceneIdFor(scene.shotIndex);
    const old = previous.find((p) => p.sceneId === sceneId);
    if (old && !rebuild.has(sceneId)) {
      items.push(old);
      continue;
    }
    items.push(await buildScene(sceneId, scene, { config: data.ctx.config, workDir: data.ctx.workDir, media, narration: data.narration, startSeconds: starts[i]! }));
  }
  return items;
}

/* Scene check agent ------------------------------------------------- */

const SceneNotesSchema = z.object({
  scenes: z.array(z.object({ sceneId: z.string(), notes: z.array(z.string()).describe('Problems a viewer would notice. An empty list means the scene looks right.') })),
});

function checkPromptIntro(data: Stickered, items: readonly SceneItem[]): string {
  return [
    `These are ${items.length} scenes of the science short "${data.script.title}".`,
    `Each image is a contact sheet of one scene preview: ${SCENE_SHEET_COLUMNS * SCENE_SHEET_ROWS} frames in ${SCENE_SHEET_ROWS} rows of ${SCENE_SHEET_COLUMNS}, in time order, left to right.`,
    'For each scene, list what a viewer would notice: text that is hard to read, layers that cover the subject, layers cut off at the edge, too much on the screen, or pictures that do not match the narration.',
    'Return one entry per scene id.',
  ].join('\n');
}

function sceneText(data: Stickered, item: SceneItem, sheetPath?: string): string {
  const shot = data.storyboard.shots[item.scene.shotIndex];
  const narration = shot ? (data.script.beats[shot.beatIndex]?.narration ?? '') : '';
  const words = item.scene.layers.filter((l) => l.text).map((l) => `${l.type} "${l.text}"`);
  return [`Scene ${item.sceneId}, ${item.scene.durationSeconds.toFixed(1)} s.`, `Narration: ${narration}`, `Words on screen: ${words.join('; ') || 'none'}`, ...(sheetPath ? [`Contact sheet: ${sheetPath}`] : [])].join('\n');
}

/** Adds the scene check agent's notes to every scene with a contact sheet. A failed call becomes a note, so the review still runs. */
async function addAgentNotes(mastra: Mastra, data: Stickered, items: SceneItem[], sceneIds: ReadonlySet<string>): Promise<SceneItem[]> {
  const viewable = items.filter((i) => sceneIds.has(i.sceneId) && i.sheetPath);
  if (!viewable.length) return items;
  const notes = new Map<string, string[]>();
  try {
    const agent = mastra.getAgentById('scene-check-agent');
    const options = { structuredOutput: { schema: SceneNotesSchema } };
    const intro = checkPromptIntro(data, viewable);
    const response =
      claudeAuthMode === 'api-key'
        ? await agent.generate(
            [
              {
                role: 'user' as const,
                content: [
                  { type: 'text' as const, text: intro },
                  ...(
                    await Promise.all(
                      viewable.map(async (item) => [
                        { type: 'text' as const, text: sceneText(data, item) },
                        { type: 'image' as const, image: `data:image/jpeg;base64,${(await readFile(item.sheetPath!)).toString('base64')}`, mimeType: 'image/jpeg' },
                      ]),
                    )
                  ).flat(),
                ],
              },
            ],
            options,
          )
        : await agent.generate(`${intro}\nOpen every contact sheet with the Read tool before you decide.\n\n${viewable.map((item) => sceneText(data, item, item.sheetPath!)).join('\n\n')}`, options);
    for (const scene of response.object.scenes) notes.set(scene.sceneId, scene.notes);
  } catch (error) {
    const message = `The scene check agent failed: ${(error as Error).message.split('\n')[0]}`;
    for (const item of viewable) notes.set(item.sceneId, [message]);
  }
  return items.map((item) => (notes.has(item.sceneId) ? { ...item, agentNotes: notes.get(item.sceneId)! } : item));
}

/* Write and revise -------------------------------------------------- */

export const writeScenes = createStep({
  id: 'write-scenes',
  description: 'Asks the scene writer agent for one animated scene per shot, then builds, renders and checks every scene.',
  inputSchema: StickeredSchema,
  outputSchema: ScenedSchema,
  execute: async ({ inputData, mastra }) => {
    const { config } = inputData.ctx;
    if (!config.scenes.enabled) return { ...inputData, scenes: { items: [], totalCheck: null } };
    const shotIndexes = inputData.storyboard.shots.map((_, i) => i);
    const written = await writeScenesWithAgent(mastra, await writerInput(inputData, shotIndexes));
    const scenes = shotIndexes.map((i) => written.get(i)!);
    const all = new Set(scenes.map((s) => sceneIdFor(s.shotIndex)));
    const items = await addAgentNotes(mastra, inputData, await buildItems(inputData, scenes, all), all);
    return { ...inputData, scenes: { items, totalCheck: checkTotalDuration(scenes, config.format.durationSeconds) } };
  },
});

export const reviseScenes = createStep({
  id: 'revise-scenes',
  description: 'Writes the rejected scenes again from the reviewer notes, then builds and checks the rewritten and the edited scenes.',
  inputSchema: ScenedSchema,
  outputSchema: ScenedSchema,
  execute: async ({ inputData, mastra }) => {
    const feedback = inputData.sceneFeedback;
    if (!feedback) return inputData;
    const { items } = inputData.scenes;
    const rewrite = new Set(scenesToRewrite(items, feedback));
    const targets = items.filter((i) => rewrite.has(i.sceneId));
    let scenes = items.map((i) => i.scene);
    if (targets.length) {
      const shotIndexes = targets.map((t) => t.scene.shotIndex);
      const reasons = new Map(feedback.rejected.flatMap((r) => {
        const item = items.find((i) => i.sceneId === r.sceneId);
        return item ? [[item.scene.shotIndex, r.reason] as const] : [];
      }));
      const revision = { previous: new Map(targets.map((t) => [t.scene.shotIndex, t.scene])), reasons, notes: feedback.notes };
      const usedIds = new Set(items.filter((i) => !rewrite.has(i.sceneId)).flatMap((i) => i.scene.layers.map((l) => l.id)));
      const written = await writeScenesWithAgent(mastra, await writerInput(inputData, shotIndexes, revision), usedIds);
      scenes = scenes.map((s) => written.get(s.shotIndex) ?? s);
    }
    const rebuild = new Set([...rewrite, ...feedback.edited]);
    const built = await addAgentNotes(mastra, inputData, await buildItems(inputData, scenes, rebuild, items), rebuild);
    // The feedback is kept so that the loop runs the review again and the reviewer sees what this draft answers.
    return { ...inputData, scenes: { items: built, totalCheck: checkTotalDuration(scenes, inputData.ctx.config.format.durationSeconds) } };
  },
});

/* Human review ------------------------------------------------------ */

const SceneEditsSchema = z.object({
  rejectedScenes: z.array(ChoiceRejectionSchema).describe('Scenes the scene writer writes again. Each id is a scene id.'),
  scenes: z.array(z.object({ sceneId: z.string(), scene: SceneSchema })).describe('The layer JSON of every scene. A changed scene is built again.'),
});

function checksText(item: SceneItem): string {
  const failed = item.checks.filter((c) => !c.passed);
  const lines = [failed.length ? `Failed checks: ${failed.map((c) => `${c.name} (${c.problems.join('; ')})`).join(', ')}` : `Passed all ${item.checks.length} checks.`];
  if (item.problem) lines.push(item.problem);
  if (item.agentNotes.length) lines.push(`Check agent: ${item.agentNotes.join(' ')}`);
  return lines.join('\n');
}

function toReviewMarkdown(pkg: Scened): string {
  const feedback = pkg.sceneFeedback;
  const total = pkg.scenes.totalCheck;
  return [
    `Topic: ${pkg.ctx.topic}`,
    `Library: ${assetsLibraryDir(pkg.ctx.config)}`,
    '',
    ...(feedback
      ? [
          '## What this draft answers',
          `- Notes: ${feedback.notes ?? '(none)'}`,
          `- Rejected scenes: ${feedback.rejected.map((r) => `${r.sceneId} (${r.reason})`).join(', ') || 'none'}`,
          `- Edited scenes: ${feedback.edited.join(', ') || 'none'}`,
          '',
        ]
      : []),
    '## Summary',
    `- Scenes: ${pkg.scenes.items.length}`,
    `- Length: ${total ? (total.passed ? 'matches the video' : total.problems.join('; ')) : 'not checked'}`,
    '',
    '## Scenes',
    ...pkg.scenes.items.flatMap((item) => [
      `### ${item.sceneId}: shot ${item.scene.shotIndex + 1}, ${item.scene.durationSeconds.toFixed(1)} s, ${item.scene.layers.length} layers`,
      checksText(item),
      ...(item.mltPath ? [`Open in Shotcut: ${item.mltPath}`] : []),
      '',
    ]),
    '## How to decide',
    '- Approve: the scenes are used as they are. Approve does not apply rejections or changed scenes.',
    '- Check Reject on a scene and give a reason, then press Reject: the scene writer writes the rejected scenes again from the reasons and your notes, and this review runs again.',
    '- Change the layer JSON of a scene in `scenes` and press Reject: the changed scenes are built again without the agent, and this review runs again with the new previews.',
    '- Press Reject with only notes: the scene writer writes every scene again.',
    '- The project file of a scene opens in Shotcut on this computer. Its media paths point into the run folder.',
  ].join('\n');
}

export const sceneReview = createReviewStep({
  id: 'scene-review',
  description: 'Shows every scene preview, its checks and its project file to a human, who approves the scenes, rejects some, or edits their layers.',
  schema: ScenedSchema,
  editsSchema: SceneEditsSchema,
  skip: (pkg: Scened) => !pkg.ctx.config.scenes.enabled || pkg.scenes.items.length === 0,
  present: (pkg) => ({
    dir: pkg.ctx.workDir,
    title: `Scenes: ${pkg.script.title}`,
    markdown: toReviewMarkdown(pkg),
    details: { totalCheck: pkg.scenes.totalCheck, previousFeedback: pkg.sceneFeedback ?? null },
    choices: {
      field: 'rejectedScenes',
      groups: pkg.scenes.items.map((item) => ({
        key: item.sceneId,
        title: `${item.sceneId}: shot ${item.scene.shotIndex + 1}`,
        items: [
          {
            id: item.sceneId,
            title: `${item.scene.durationSeconds.toFixed(1)} s, ${item.scene.layers.length} layers`,
            videoPath: item.previewPath ?? undefined,
            previewPath: item.sheetPath ?? undefined,
            files: item.mltPath ? [{ label: 'Project (MLT)', path: item.mltPath }] : [],
            note: checksText(item),
          },
        ],
      })),
    },
  }),
  currentEdits: (pkg) => ({ scenes: pkg.scenes.items.map((i) => ({ sceneId: i.sceneId, scene: i.scene })) }),
  applyEdits: (pkg, edits) => {
    if (edits.rejectedScenes?.length || changedScenes(pkg.scenes.items, edits).length) {
      throw new Error('Approve does not apply rejected or changed scenes. Press Reject to have them written or built again.');
    }
    return { ...pkg, sceneFeedback: undefined };
  },
  reviseOnReject: (pkg, { notes, edits }) => sceneFeedbackFrom(pkg, notes, edits),
});

/** One review, then a new draft if the reviewer rejected. Repeat it until sceneFeedback is empty. */
export const sceneReviewCycle = createWorkflow({
  id: 'scene-review-cycle',
  inputSchema: ScenedSchema,
  outputSchema: ScenedSchema,
})
  .then(sceneReview)
  .then(reviseScenes)
  .commit();
