import { homedir } from 'node:os';
import path from 'node:path';
import { mediaDataPath } from '../src/config/paths';
import { AssetLibrary } from '../src/modules/assets/library';
import { syncBundledAssets } from '../src/modules/assets/sync';
import { videoConfig } from '../src/video.config';

// On macOS, Qt (used by melt and Shotcut) finds fonts only in the system font folders, so the fonts are copied to the user font folder.
const fontInstallDir = process.platform === 'darwin' && !process.argv.includes('--no-install-fonts') ? path.join(homedir(), 'Library', 'Fonts') : undefined;
const dir = videoConfig.scenes.assetsDir ? path.resolve(videoConfig.scenes.assetsDir) : mediaDataPath('assets');

const added = await syncBundledAssets({ library: new AssetLibrary(dir), fontInstallDir, log: (m) => console.log(`added ${m}`) });
console.log(`Done. Added ${added} assets to ${dir}.${fontInstallDir ? ` Fonts are installed in ${fontInstallDir}.` : ''}`);
