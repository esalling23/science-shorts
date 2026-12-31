import { mediaDataPath } from '../src/config/paths';
import { buildDataset } from '../src/modules/providers/inaturalist';

const started = Date.now();
const log = (message: string) => console.log(`[${Math.round((Date.now() - started) / 1000)}s] ${message}`);

const manifest = await buildDataset({ dir: mediaDataPath('inaturalist'), force: process.argv.includes('--force'), log });
log(manifest ? `Done. Saved ${manifest.photoCount.toLocaleString('en')} photo records.` : 'iNaturalist has no new data. Use --force to build anyway.');
