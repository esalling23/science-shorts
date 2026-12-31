import { z } from 'zod';
import type { Scene } from '../../../../modules/scenes/schema';
import type { SceneItem } from './build';

export const SceneFeedbackSchema = z.object({
  notes: z.string().optional(),
  rejected: z.array(z.object({ sceneId: z.string(), reason: z.string() })),
  /** Scenes the reviewer changed in the edit box. They are built again, not written again. */
  edited: z.array(z.string()),
});

export type SceneFeedback = z.infer<typeof SceneFeedbackSchema>;

export interface SceneEdits {
  rejectedScenes?: { id: string; reason: string }[];
  scenes?: { sceneId: string; scene: Scene }[];
}

interface WithScenes {
  scenes: { items: SceneItem[] };
}

/** The scenes the agent writes again: the rejected ones, or every scene when the reviewer sent only notes. */
export function scenesToRewrite(items: readonly SceneItem[], feedback: SceneFeedback): string[] {
  if (feedback.rejected.length) return feedback.rejected.map((r) => r.sceneId);
  if (feedback.edited.length) return [];
  return items.map((i) => i.sceneId);
}

function checkSceneIds(items: readonly SceneItem[], ids: readonly string[]): void {
  const unknown = ids.filter((id) => !items.some((i) => i.sceneId === id));
  if (unknown.length) throw new Error(`These ids are not scenes of this run: ${unknown.join(', ')}`);
}

/** The edited scenes that differ from the current scenes. */
export function changedScenes(items: readonly SceneItem[], edits: SceneEdits): { sceneId: string; scene: Scene }[] {
  const edited = edits.scenes ?? [];
  checkSceneIds(items, edited.map((e) => e.sceneId));
  return edited.filter((e) => JSON.stringify(e.scene) !== JSON.stringify(items.find((i) => i.sceneId === e.sceneId)!.scene));
}

/** Puts the changed scenes in the data and records the rejections and the changes as feedback for the next draft. */
export function sceneFeedbackFrom<T extends WithScenes>(pkg: T, notes: string | undefined, edits: SceneEdits): T & { sceneFeedback: SceneFeedback } {
  const { items } = pkg.scenes;
  const changed = changedScenes(items, edits);
  const rejected = edits.rejectedScenes ?? [];
  checkSceneIds(items, rejected.map((r) => r.id));
  const byId = new Map(changed.map((c) => [c.sceneId, c.scene]));
  const updated = items.map((i) => {
    const scene = byId.get(i.sceneId);
    // The shot index decides the scene id, so an edit cannot move a scene to another shot.
    return scene ? { ...i, scene: { ...scene, shotIndex: i.scene.shotIndex } } : i;
  });
  return {
    ...pkg,
    scenes: { ...pkg.scenes, items: updated },
    sceneFeedback: { notes, rejected: rejected.map((r) => ({ sceneId: r.id, reason: r.reason })), edited: changed.map((c) => c.sceneId) },
  };
}
