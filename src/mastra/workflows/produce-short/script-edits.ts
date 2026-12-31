import { type Script, ScriptSchema } from '../../schemas';

/** The script field a reviewer can edit. Same schema as the script. */
export const ScriptEditSchema = ScriptSchema.describe('Replaces the script. Keep the same number of beats.');

/**
 * Returns the edited script and the indexes of the beats whose narration or visual changed.
 * Throws when the number of beats changed, because the media, the search plans and the shots refer to beats by their index.
 */
export function applyScriptEdit(current: Script, edited: Script | undefined): { script: Script; changedBeats: number[] } {
  if (!edited) return { script: current, changedBeats: [] };
  if (edited.beats.length !== current.beats.length) {
    throw new Error(
      `The edited script has ${edited.beats.length} beats, but the script has ${current.beats.length}. Keep the same number of beats: media and shots refer to beats by their position.`,
    );
  }
  const changedBeats = edited.beats
    .map((beat, i) => (beat.narration !== current.beats[i]!.narration || beat.visual !== current.beats[i]!.visual ? i : -1))
    .filter((i) => i >= 0);
  return { script: edited, changedBeats };
}
