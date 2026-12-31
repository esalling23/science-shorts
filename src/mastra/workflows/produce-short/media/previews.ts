import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import VideoModule from '../../../../modules/video/module';
import { MediaKind } from '../../../../modules/providers/base';
import { catalogKey } from '../../../../modules/providers/catalog';
import { AGENT_FILES_DIR } from '../../../agents/define-agent';
import type { MediaCandidate } from '../../../schemas';

const videoModule = new VideoModule();
const PREVIEW_DIR = path.join(AGENT_FILES_DIR, 'media-previews');

/** Frames in a video's contact sheet. The agent prompt and the review page describe the grid with these numbers. */
export const SHEET_COLUMNS = 2;
export const SHEET_ROWS = 2;

/**
 * Returns the path of a cached preview JPEG, or undefined when no preview could be made.
 * An image gets one scaled copy. A video gets a contact sheet of frames from its start to its end.
 */
export async function previewFor(candidate: MediaCandidate): Promise<string | undefined> {
  const hash = createHash('sha256').update(catalogKey(candidate)).digest('hex').slice(0, 32);
  const isVideo = candidate.kind === MediaKind.Video;
  const file = path.join(PREVIEW_DIR, `${hash}${isVideo ? '-sheet' : ''}.jpg`);
  if (existsSync(file)) return file;
  await mkdir(PREVIEW_DIR, { recursive: true });
  try {
    if (isVideo) {
      await videoModule.actions['extract-contact-sheet']
        .execute({ url: candidate.url, outPath: file, durationSeconds: candidate.durationSeconds, columns: SHEET_COLUMNS, rows: SHEET_ROWS })
        // A video that cannot be seeked still gets one frame, so it can be checked at all.
        .catch(() => videoModule.actions['extract-preview'].execute({ url: candidate.url, kind: candidate.kind, outPath: file }));
    } else {
      await videoModule.actions['extract-preview'].execute({ url: candidate.url, kind: candidate.kind, outPath: file });
    }
    return existsSync(file) ? file : undefined;
  } catch (error) {
    console.warn(`No preview for ${candidate.id}: ${(error as Error).message.split('\n')[0]}`);
    return undefined;
  }
}
