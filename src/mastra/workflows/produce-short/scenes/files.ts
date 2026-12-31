import { existsSync } from 'node:fs';
import path from 'node:path';
import type { VideoConfig } from '../../../../config/video-config';
import { mediaDataPath } from '../../../../config/paths';
import { MediaKind } from '../../../../modules/providers/base';
import VideoModule from '../../../../modules/video/module';
import type { MediaCandidate } from '../../../schemas';

const videoModule = new VideoModule();

/** The asset library folder. An empty config value means the assets folder of the media data folder. */
export function assetsLibraryDir(config: VideoConfig): string {
  return config.scenes.assetsDir ? path.resolve(config.scenes.assetsDir) : mediaDataPath('assets');
}

/** A file name made only of letters, digits and dashes, because candidate ids can contain other characters. */
export function safeFileName(id: string): string {
  return id.replace(/[^a-zA-Z0-9-]/g, '-');
}

/** Downloads a candidate into the run's media folder, once, and returns the local path. */
export async function downloadCandidate(workDir: string, media: MediaCandidate): Promise<string> {
  const extension = media.kind === MediaKind.Video ? 'mp4' : (new URL(media.url).pathname.split('.').pop() || 'jpg').toLowerCase();
  const localPath = path.join(workDir, 'media', `${safeFileName(media.id)}.${extension}`);
  if (!existsSync(localPath)) await videoModule.actions.download.execute({ url: media.url, outPath: localPath });
  return localPath;
}
