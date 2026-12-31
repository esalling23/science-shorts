import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AssetLibrary } from '../assets/library';
import { drawClipart } from '../assets/shapes';
import { checkScene, checkTotalDuration } from './checks';
import { argb, clockTime, LAYER_PROPERTY, writeSceneMlt } from './mlt';
import ScenesModule from './module';
import { expandLayer, PRESET_SECONDS, sample } from './presets';
import { meltAvailable } from './render';
import { resolveSceneResources } from './resources';
import { LayerSchema, type SceneInput, SceneSchema } from './schema';

const tempDir = () => mkdtemp(path.join(tmpdir(), 'scenes-test-'));
const MELT = '/Applications/Shotcut.app/Contents/MacOS/melt';
const frame = { width: 1080, height: 1920, fps: 30 };

async function libraryWithStar() {
  const dir = await tempDir();
  const library = new AssetLibrary(dir);
  const star = drawClipart({ kind: 'star', size: 200 });
  await library.save([{ id: 'clipart-star', kind: 'clipart', content: star.svg, description: 'star', tags: ['star'], licenseId: 'own', attribution: '', source: 'generated' }]);
  return { dir, library };
}

const sceneInput = (layers: SceneInput['layers']): SceneInput => ({
  shotIndex: 0,
  durationSeconds: 2,
  background: { type: 'color', color: '#203040' },
  layers,
});

describe('presets', () => {
  test('pop starts small, ends at full size, and exits at the end of the layer', () => {
    const layer = LayerSchema.parse({ id: 'a', type: 'image', assetId: 'x', startSeconds: 1, endSeconds: 3, enter: 'pop', exit: 'fade' });
    const poses = expandLayer(layer);
    expect(poses[0]?.t).toBe(0);
    expect(poses[0]?.scale).toBeCloseTo(0.01);
    expect(sample(poses, PRESET_SECONDS).scale).toBeCloseTo(1);
    expect(sample(poses, 1).opacity).toBe(1);
    expect(poses.at(-1)?.t).toBeCloseTo(2);
    expect(poses.at(-1)?.opacity).toBe(0);
  });

  test('enter and exit are shortened for a short layer', () => {
    const poses = expandLayer(LayerSchema.parse({ id: 'a', type: 'image', assetId: 'x', startSeconds: 0, endSeconds: 0.6, enter: 'fade', exit: 'fade' }));
    expect(sample(poses, 0.2).opacity).toBeCloseTo(1);
    expect(poses.every((p) => p.t >= 0 && p.t <= 0.6 + 1e-9)).toBe(true);
  });

  test('a keyframe overrides the pose at its time', () => {
    const poses = expandLayer(LayerSchema.parse({ id: 'a', type: 'image', assetId: 'x', x: 0.3, startSeconds: 0, endSeconds: 2, keyframes: [{ t: 1, x: 0.7, rotation: 10 }] }));
    const at = sample(poses, 1);
    expect(at.x).toBeCloseTo(0.7);
    expect(at.rotation).toBeCloseTo(10);
  });
});

describe('mlt helpers', () => {
  test('clockTime writes HH:MM:SS.mmm and argb adds full alpha', () => {
    expect(clockTime(0, 30)).toBe('00:00:00.000');
    expect(clockTime(45, 30)).toBe('00:00:01.500');
    expect(clockTime(30 * 3661, 30)).toBe('01:01:01.000');
    expect(argb('#ffd400')).toBe('#ffffd400');
    expect(argb('#80ffd400')).toBe('#80ffd400');
    expect(() => argb('red')).toThrow();
  });
});

describe('writeSceneMlt', () => {
  test('writes one track per layer with the Shotcut blend layout and the layer property', async () => {
    const { library } = await libraryWithStar();
    const out = await tempDir();
    const scene = SceneSchema.parse(
      sceneInput([
        { id: 'star', type: 'image', assetId: 'clipart-star', width: 0.3, startSeconds: 0.5, endSeconds: 2, enter: 'pop', idle: 'spin' },
        { id: 'title', type: 'text', text: 'Hello <world> & you', startSeconds: 0, endSeconds: 2 },
        { id: 'talk', type: 'bubble', text: 'Hi!', bubble: { kind: 'speech', tail: 'bottom-left' }, startSeconds: 1, endSeconds: 2 },
      ]),
    );
    const resources = await resolveSceneResources({ scene, library, media: [], frame, bubbleDir: path.join(out, 'bubbles') });
    expect(resources.missing).toEqual([]);
    const xml = writeSceneMlt({ scene, sceneId: 'scene-01', resources, outDir: out });

    // Background, star, title, bubble and bubble text.
    expect(xml.match(/<playlist id="playlist\d+">/g)).toHaveLength(5);
    expect(xml).toContain('<track producer="playlist4"/>');
    const transitions = [...xml.matchAll(/<transition id="(transition\d+)">([\s\S]*?)<\/transition>/g)];
    expect(transitions).toHaveLength(5);
    expect(transitions[0]?.[2]).toContain('<property name="a_track">0</property>');
    expect(transitions[0]?.[2]).toContain('<property name="disable">1</property>');
    for (const t of transitions.slice(1)) {
      expect(t[2]).toContain('<property name="a_track">1</property>');
      expect(t[2]).toContain('<property name="disable">0</property>');
    }
    for (const id of ['background', 'star', 'title', 'talk', 'talk#text']) expect(xml).toContain(`<property name="${LAYER_PROPERTY}">${id}</property>`);
    // The star starts after a blank, and the spin writes rotation keyframes.
    expect(xml).toContain('<blank length="00:00:00.500"/>');
    expect(xml).toMatch(/fix_rotate_x">00:00:00\.000[^<]*;/);
    expect(xml).toContain('Hello &lt;world&gt; &amp; you');
    // Paths are relative to the MLT folder.
    expect(xml).not.toContain(out);
    expect(xml).toContain(`<property name="resource">${path.join('bubbles', 'talk.svg')}</property>`);
  });
});

describe('checks', () => {
  test('report missing assets, long text, unknown fonts, the safe zone and too many moving layers', async () => {
    const { library } = await libraryWithStar();
    const scene = SceneSchema.parse(
      sceneInput([
        { id: 'a', type: 'image', assetId: 'nope', startSeconds: 0, endSeconds: 2 },
        { id: 'b', type: 'text', text: 'one two three four five six seven', fontId: 'font-missing', startSeconds: 0, endSeconds: 2 },
        { id: 'c', type: 'image', assetId: 'clipart-star', x: 0.95, y: 0.5, width: 0.2, startSeconds: 0, endSeconds: 2 },
        { id: 'd', type: 'image', assetId: 'clipart-star', width: 0.1, startSeconds: 0, endSeconds: 2, idle: 'wiggle' },
        { id: 'e', type: 'image', assetId: 'clipart-star', width: 0.1, startSeconds: 0, endSeconds: 2, idle: 'bob' },
      ]),
    );
    const resources = await resolveSceneResources({ scene, library, media: [], frame, bubbleDir: await tempDir() });
    const results = checkScene(scene, resources, { allowedLicenses: ['own'], maxMovingLayers: 1 });
    const failed = Object.fromEntries(results.filter((r) => !r.passed).map((r) => [r.name, r.problems]));
    expect(Object.keys(failed).sort()).toEqual(
      ['Every asset and candidate exists', 'Few layers move at the same time', 'Layers stay inside the safe zone', 'Text is short', 'Text uses a library font'].sort(),
    );
    expect(failed['Layers stay inside the safe zone']?.join(' ')).toContain('c');
  });

  test('text must stay inside the stricter text safe zone, while other layers may go lower', async () => {
    const { library } = await libraryWithStar();
    const scene = SceneSchema.parse(
      sceneInput([
        { id: 'low-text', type: 'text', text: 'Low', x: 0.4, y: 0.7, width: 0.3, startSeconds: 0, endSeconds: 2 },
        { id: 'low-star', type: 'image', assetId: 'clipart-star', x: 0.4, y: 0.7, width: 0.2, startSeconds: 0, endSeconds: 2 },
      ]),
    );
    const resources = await resolveSceneResources({ scene, library, media: [], frame, bubbleDir: await tempDir() });
    const zone = checkScene(scene, resources, { allowedLicenses: ['own'] }).find((r) => r.name === 'Layers stay inside the safe zone')!;
    expect(zone.problems).toEqual(['Layer low-text leaves the safe zone at 0.00 s.']);
  });

  test('a clean scene passes, and the total duration must match the video', async () => {
    const { library } = await libraryWithStar();
    const scene = SceneSchema.parse(sceneInput([{ id: 'a', type: 'image', assetId: 'clipart-star', width: 0.2, startSeconds: 0, endSeconds: 2, enter: 'pop' }]));
    const resources = await resolveSceneResources({ scene, library, media: [], frame, bubbleDir: await tempDir() });
    expect(checkScene(scene, resources, { allowedLicenses: ['own'] }).every((r) => r.passed)).toBe(true);
    expect(checkTotalDuration([scene, scene], 4).passed).toBe(true);
    expect(checkTotalDuration([scene], 4).passed).toBe(false);
  });
});

describe('ScenesModule', () => {
  test('build writes the MLT file and reports missing ids instead of writing', async () => {
    const { dir } = await libraryWithStar();
    const out = await tempDir();
    const scenes = new ScenesModule();
    const built = await scenes.actions.build.execute({
      libraryDir: dir,
      sceneId: 'scene-01',
      outDir: out,
      scene: sceneInput([{ id: 'a', type: 'image', assetId: 'clipart-star', startSeconds: 0, endSeconds: 2 }]),
    });
    expect(built).toMatchObject({ mltPath: path.join(out, 'scene-01.mlt'), missing: [] });
    expect(await readFile(path.join(out, 'scene-01.mlt'), 'utf8')).toContain('<mlt ');

    const missing = await scenes.actions.build.execute({
      libraryDir: dir,
      sceneId: 'scene-02',
      outDir: out,
      scene: sceneInput([{ id: 'a', type: 'image', assetId: 'nope', startSeconds: 0, endSeconds: 2 }]),
    });
    expect(missing).toMatchObject({ mltPath: null, previewMltPath: null, missing: ['nope'] });
  });

  test.skipIf(meltAvailable(MELT) !== true)(
    'render makes a playable preview of the asked size',
    async () => {
      const { dir } = await libraryWithStar();
      const out = await tempDir();
      const scenes = new ScenesModule();
      const scene: SceneInput = { ...sceneInput([{ id: 'a', type: 'image', assetId: 'clipart-star', width: 0.4, startSeconds: 0, endSeconds: 1, enter: 'pop' }]), durationSeconds: 1 };
      const built = await scenes.actions.build.execute({ libraryDir: dir, sceneId: 'scene-01', outDir: out, scene, previewShortSide: 180 });
      const mltFile = (built as { previewMltPath: string }).previewMltPath;
      expect(mltFile).toBe(path.join(out, 'scene-01.preview.mlt'));
      const rendered = await scenes.actions.render.execute({ mltFile, outFile: path.join(out, 'scene-01.mp4') });
      const videoPath = (rendered as { videoPath: string }).videoPath;
      expect(existsSync(videoPath)).toBe(true);
      const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', videoPath], { encoding: 'utf8' });
      expect(probe.stdout.trim()).toBe('180,320');
    },
    120_000,
  );
});
