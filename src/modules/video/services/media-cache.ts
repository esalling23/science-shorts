import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { contactHeader, mediaRequest } from '../../requests';

/** Downloaded media files, shared by the previews of every review and by render-video, so each URL is downloaded once. */
export const MEDIA_CACHE_DIR = path.join(tmpdir(), 'science-shorts-media-cache');

const downloadsInProgress = new Map<string, Promise<string>>();

export const isRemoteUrl = (filePathOrUrl: string): boolean => /^https?:\/\//i.test(filePathOrUrl);

/** Returns the local path of the file at `url`, and downloads it into the cache first when it is not there yet. */
export function cachedDownload(url: string): Promise<string> {
  const key = createHash('sha256').update(url).digest('hex').slice(0, 32);
  const file = path.join(MEDIA_CACHE_DIR, `${key}${path.extname(new URL(url).pathname)}`);
  if (existsSync(file)) return Promise.resolve(file);
  // Two reviews can ask for the same URL at the same time, and both must wait for the same download.
  let download = downloadsInProgress.get(file);
  if (!download) {
    download = downloadTo(url, file).finally(() => downloadsInProgress.delete(file));
    downloadsInProgress.set(file, download);
  }
  return download;
}

async function downloadTo(url: string, file: string): Promise<string> {
  await mkdir(MEDIA_CACHE_DIR, { recursive: true });
  // The file is written under a temporary name and renamed at the end, so an interrupted download never looks complete.
  const partialFile = `${file}.${process.pid}.part`;
  await mediaRequest(async () => {
    const response = await fetch(url, { headers: contactHeader() });
    if (!response.ok) throw new Error(`Download failed (${response.status}) for ${url}`);
    await writeFile(partialFile, Buffer.from(await response.arrayBuffer()));
  });
  await rename(partialFile, file);
  return file;
}
