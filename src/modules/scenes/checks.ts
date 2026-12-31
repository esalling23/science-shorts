import { z } from 'zod';
import { expandLayer, PRESET_SECONDS, sample } from './presets';
import type { SceneResources } from './resources';
import type { Layer, Pose, Scene } from './schema';

export const CheckLimitsSchema = z.object({
  maxTextWords: z.number().int().min(1).default(6),
  maxMovingLayers: z.number().int().min(1).default(3),
  safeZone: z
    .object({ top: z.number().default(0.08), bottom: z.number().default(0.2), left: z.number().default(0.05), right: z.number().default(0.15) })
    .prefault({}),
  /** The stricter zone for text and bubble layers. */
  textSafeZone: z
    .object({ top: z.number().default(0.15), bottom: z.number().default(0.45), left: z.number().default(0.05), right: z.number().default(0.22) })
    .prefault({}),
  allowedLicenses: z.array(z.string()).min(1),
});

export type CheckLimits = z.input<typeof CheckLimitsSchema>;

export interface CheckResult {
  name: string;
  passed: boolean;
  /** One sentence per problem. Empty when the check passed. */
  problems: string[];
}

/** Runs every code check on one scene. The review page shows each result as passed or failed. */
export function checkScene(scene: Scene, resources: SceneResources, limitsInput: CheckLimits): CheckResult[] {
  const limits = CheckLimitsSchema.parse(limitsInput);
  const result = (name: string, problems: string[]): CheckResult => ({ name, passed: problems.length === 0, problems });
  const textLayers = scene.layers.filter((l) => l.type === 'text' || l.type === 'bubble');

  return [
    result(
      'Every asset and candidate exists',
      resources.missing.map((id) => `"${id}" is not in the asset library or the run's media.`),
    ),
    result(
      'Layer times are inside the scene',
      scene.layers.filter((l) => l.endSeconds > scene.durationSeconds + 1e-6).map((l) => `Layer ${l.id} ends at ${l.endSeconds} s, after the scene ends at ${scene.durationSeconds} s.`),
    ),
    result(
      'Text is short',
      textLayers.flatMap((l) => {
        const words = (l.text ?? '').split(/\s+/).filter(Boolean).length;
        return words > limits.maxTextWords ? [`Layer ${l.id} has ${words} words. The limit is ${limits.maxTextWords}.`] : [];
      }),
    ),
    result(
      'Text uses a library font',
      textLayers.flatMap((l) => (l.fontId && !resources.fonts.has(l.fontId) ? [`Layer ${l.id} uses font "${l.fontId}", which is not in the library.`] : [])),
    ),
    result('Licenses are allowed and stickers are approved', licenseProblems(scene, resources, limits.allowedLicenses)),
    result('Layers stay inside the safe zone', safeZoneProblems(scene, resources, limits.safeZone, limits.textSafeZone)),
    result('Few layers move at the same time', movingProblems(scene, limits.maxMovingLayers)),
  ];
}

/** The scenes together must last exactly the video length, as the shots do. */
export function checkTotalDuration(scenes: Scene[], durationSeconds: number): CheckResult {
  const total = scenes.reduce((sum, s) => sum + s.durationSeconds, 0);
  const passed = Math.abs(total - durationSeconds) < 0.05;
  return { name: 'Scenes last the video length', passed, problems: passed ? [] : [`The scenes last ${total.toFixed(2)} s, but the video must last ${durationSeconds} s.`] };
}

function licenseProblems(scene: Scene, resources: SceneResources, allowed: string[]): string[] {
  const problems: string[] = [];
  for (const [id, asset] of resources.assets) {
    if (!allowed.includes(asset.licenseId)) problems.push(`Asset ${id} has license ${asset.licenseId}, which is not allowed.`);
    if (asset.kind === 'sticker' && asset.approvedBy !== 'human') problems.push(`Sticker ${id} has not been approved by a person.`);
  }
  const used = new Set([...(scene.background.type === 'media' ? [scene.background.candidateId] : []), ...scene.layers.flatMap((l) => (l.candidateId ? [l.candidateId] : []))]);
  for (const id of used) {
    const media = resources.media.get(id);
    if (media && !allowed.includes(media.licenseId)) problems.push(`Candidate ${id} has license ${media.licenseId}, which is not allowed.`);
  }
  return problems;
}

/** Half the width and height of a layer at scale 1, as fractions of the frame. */
function halfSize(layer: Layer, resources: SceneResources): { w: number; h: number } {
  const { width, height } = resources.frame;
  if (layer.type === 'text') {
    const lines = Math.max(1, (layer.text ?? '').split('\n').length);
    return { w: layer.width / 2, h: (lines * layer.style.size * 1.2) / 2 };
  }
  const image = layer.type === 'bubble' ? resources.bubbles.get(layer.id) : layer.candidateId ? resources.media.get(layer.candidateId) : layer.assetId ? resources.assets.get(layer.assetId) : undefined;
  const ratio = image ? image.height / image.width : 1;
  return { w: layer.width / 2, h: (layer.width * width * ratio) / height / 2 };
}

type Zone = { top: number; bottom: number; left: number; right: number };

function safeZoneProblems(scene: Scene, resources: SceneResources, layerZone: Zone, textZone: Zone): string[] {
  const problems: string[] = [];
  for (const layer of scene.layers.filter((l) => !l.allowOffFrame)) {
    const zone = layer.type === 'text' || layer.type === 'bubble' ? textZone : layerZone;
    const half = halfSize(layer, resources);
    const length = layer.endSeconds - layer.startSeconds;
    const edge = Math.min(PRESET_SECONDS, length / 3);
    const from = layer.enter === 'none' ? 0 : edge;
    const to = layer.exit === 'none' ? length : length - edge;
    // Enter and exit animations may start or end outside the frame, so only the time between them is checked.
    const poses = expandLayer(layer).filter((p) => p.t >= from - 1e-6 && p.t <= to + 1e-6);
    const outside = poses.find((p) => {
      const w = half.w * p.scale;
      const h = half.h * p.scale;
      return p.x - w < zone.left - 1e-6 || p.x + w > 1 - zone.right + 1e-6 || p.y - h < zone.top - 1e-6 || p.y + h > 1 - zone.bottom + 1e-6;
    });
    if (outside) problems.push(`Layer ${layer.id} leaves the safe zone at ${(layer.startSeconds + outside.t).toFixed(2)} s.`);
  }
  return problems;
}

function movingProblems(scene: Scene, maxMoving: number): string[] {
  const step = 0.1;
  const tracks = scene.layers.map((layer) => ({ layer, poses: expandLayer(layer) }));
  const moving = (poses: Pose[], t: number) => {
    const a = sample(poses, t);
    const b = sample(poses, t + step);
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.scale - b.scale) + Math.abs(a.rotation - b.rotation) / 90 > 1e-4;
  };
  for (let t = 0; t < scene.durationSeconds; t += step) {
    const now = tracks.filter(({ layer, poses }) => t >= layer.startSeconds && t < layer.endSeconds && moving(poses, t - layer.startSeconds));
    if (now.length > maxMoving) {
      return [`${now.length} layers move at ${t.toFixed(1)} s (${now.map((n) => n.layer.id).join(', ')}). The limit is ${maxMoving}.`];
    }
  }
  return [];
}
