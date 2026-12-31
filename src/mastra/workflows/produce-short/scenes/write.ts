import type { Mastra } from '@mastra/core/mastra';
import { z } from 'zod';
import type { ResolvedAsset } from '../../../../modules/assets/library';
import { type Scene, type SceneInput, SceneSchema } from '../../../../modules/scenes/schema';
import type { VideoConfig } from '../../../../config/video-config';
import type { FoundMedia, Script, Shot } from '../../../schemas';

/** What the scene writer agent returns. */
export const WrittenScenesSchema = z.object({ scenes: z.array(SceneSchema) });

/** The scene id of a shot, used for file names and on the review page. */
export function sceneIdFor(shotIndex: number): string {
  return `scene-${String(shotIndex + 1).padStart(2, '0')}`;
}

/** The scene for a shot that the agent did not write: the shot's media with its motion and its caption. */
export function defaultScene(shot: Shot, shotIndex: number): Scene {
  return SceneSchema.parse({
    shotIndex,
    durationSeconds: shot.durationSeconds,
    background: { type: 'media', candidateId: shot.candidateId, motion: shot.motion },
    layers: shot.caption
      ? [{ id: `s${shotIndex + 1}-caption`, type: 'text', text: shot.caption, x: 0.42, y: 0.3, width: 0.7, startSeconds: 0, endSeconds: shot.durationSeconds, enter: 'pop', exit: 'fade' }]
      : [],
  } satisfies SceneInput);
}

/**
 * Gives every shot in `shotIndexes` exactly one scene that lasts as long as the shot.
 * A missing scene becomes the default scene. Layers are cut to the scene length, and a repeated layer id gets a number added.
 */
export function normalizeScenes(written: readonly Scene[], shots: readonly Shot[], shotIndexes: readonly number[], usedIds = new Set<string>()): Map<number, Scene> {
  const result = new Map<number, Scene>();
  for (const index of shotIndexes) {
    const shot = shots[index]!;
    const scene = written.find((s) => s.shotIndex === index) ?? defaultScene(shot, index);
    const duration = shot.durationSeconds;
    const layers = scene.layers
      .filter((l) => l.startSeconds < duration)
      .map((l) => {
        let id = l.id;
        for (let n = 2; usedIds.has(id); n++) id = `${l.id}-${n}`;
        usedIds.add(id);
        return { ...l, id, endSeconds: Math.min(l.endSeconds, duration) };
      });
    result.set(index, { ...scene, shotIndex: index, durationSeconds: duration, layers });
  }
  return result;
}

export interface SceneWriterInput {
  script: Script;
  shots: readonly Shot[];
  candidates: readonly { beatIndex: number; items: readonly FoundMedia[] }[];
  /** Stickers approved in this run. The agent can find more with the stickers-find tool. */
  stickers: readonly ResolvedAsset[];
  config: VideoConfig;
  libraryDir: string;
  /** The shots to write scenes for. */
  shotIndexes: readonly number[];
  revision?: {
    previous: ReadonlyMap<number, Scene>;
    reasons: ReadonlyMap<number, string>;
    notes?: string;
  };
}

export function sceneWriterPrompt(input: SceneWriterInput): string {
  const { script, shots, candidates, stickers, config, libraryDir, shotIndexes, revision } = input;
  const { maxTextWords, maxMovingLayers, safeZone, textSafeZone } = config.scenes;
  const shotList = shotIndexes.map((index) => {
    const shot = shots[index]!;
    return { shotIndex: index, ...shot, narration: script.beats[shot.beatIndex]?.narration ?? '' };
  });
  const media = candidates.flatMap((c) =>
    c.items.map((m) => ({ candidateId: m.id, beatIndex: c.beatIndex, kind: m.kind, width: m.width, height: m.height, shows: m.review?.classification.shows ?? m.description })),
  );
  const lines = [
    `Write one scene for each of these ${shotList.length} shots of the video "${script.title}".`,
    `Each scene lasts exactly the shot's durationSeconds. Its shotIndex is the shot's shotIndex.`,
    `Limits: at most ${maxTextWords} words in a text or bubble layer, and at most ${maxMovingLayers} layers moving at the same time.`,
    `Safe zone for text and bubble layers: keep them inside the frame minus ${textSafeZone.top} at the top, ${textSafeZone.bottom} at the bottom, ${textSafeZone.left} on the left and ${textSafeZone.right} on the right, as fractions of the frame.`,
    `Safe zone for every other layer: inside the frame minus ${safeZone.top} at the top, ${safeZone.bottom} at the bottom, ${safeZone.left} on the left and ${safeZone.right} on the right. Set allowOffFrame only for a layer that enters or leaves from the edge.`,
    `The asset library folder is ${libraryDir}. Pass it as libraryDir to the asset and sticker tools.`,
    '',
    'Shots:',
    JSON.stringify(shotList, null, 2),
    '',
    'Media of the run, for backgrounds and for image or video layers (use candidateId exactly as given):',
    JSON.stringify(media, null, 2),
    '',
    stickers.length
      ? `Stickers approved in this run (use assetId exactly as given):\n${JSON.stringify(stickers.map((s) => ({ assetId: s.id, description: s.description, tags: s.tags })), null, 2)}`
      : 'No stickers were approved in this run. Search the library with the stickers-find tool.',
  ];
  if (revision) {
    lines.push(
      '',
      'A human reviewer rejected the previous scenes of these shots. Write new scenes that answer every reason and note.',
      `Reviewer notes: ${revision.notes ?? '(none)'}`,
      ...shotIndexes.map((index) => `Shot ${index}: ${revision.reasons.get(index) ?? 'See the notes.'}\nPrevious scene:\n${JSON.stringify(revision.previous.get(index) ?? null)}`),
    );
  }
  return lines.join('\n');
}

/** Asks the scene writer agent for scenes and returns one scene per requested shot. */
export async function writeScenesWithAgent(mastra: Mastra, input: SceneWriterInput, usedIds?: Set<string>): Promise<Map<number, Scene>> {
  const response = await mastra.getAgentById('scene-writer-agent').generate(sceneWriterPrompt(input), { structuredOutput: { schema: WrittenScenesSchema } });
  const written = WrittenScenesSchema.parse(response.object).scenes;
  return normalizeScenes(written, input.shots, input.shotIndexes, usedIds);
}
