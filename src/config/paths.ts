import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Finds the project folder, because `mastra dev` and the scripts can start in different folders. */
function projectRoot(): string {
  for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
    const manifest = path.join(dir, 'package.json');
    if (existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).name === 'science-shorts') return dir;
    if (dir === path.dirname(dir)) return process.cwd();
  }
}

/** Returns a path in the media data folder: MEDIA_DATA_DIR if it is set, otherwise `data/` in the project. */
export function mediaDataPath(...parts: string[]): string {
  return path.resolve(process.env.MEDIA_DATA_DIR || path.join(projectRoot(), 'data'), ...parts);
}
