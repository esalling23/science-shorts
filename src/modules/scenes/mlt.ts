import path from 'node:path';
import { expandLayer } from './presets';
import type { FrameSpec, ImageFile, SceneResources } from './resources';
import { EASING_LETTERS, type Layer, type Pose, type Scene } from './schema';

/** The property that maps every producer and filter back to its scene layer. Shotcut keeps it when it saves. */
export const LAYER_PROPERTY = 'science-shorts:layer';
export const SCENE_PROPERTY = 'science-shorts:scene';

/** How far a background is zoomed in at the end of a zoom, or for the whole of a pan. */
const ZOOM_AMOUNT = 0.15;
const PAN_ZOOM = 1.2;

export interface NarrationClip {
  path: string;
  /** Where the scene starts in the narration file. */
  inSeconds: number;
}

export interface WriteSceneOptions {
  scene: Scene;
  sceneId: string;
  resources: SceneResources;
  /** Folder of the MLT file. Paths in the file are written relative to it, so the folder can be moved. */
  outDir: string;
  narration?: NarrationClip;
}

type Props = [string, string | number][];

interface Track {
  name: string;
  xml: string;
  playlistId: string;
  audio?: boolean;
}

/** Writes a scene as an MLT XML project that melt renders and Shotcut opens. Each layer has its own track. */
export function writeSceneMlt({ scene, sceneId, resources, outDir, narration }: WriteSceneOptions): string {
  const { frame } = resources;
  const frames = Math.max(1, Math.round(scene.durationSeconds * frame.fps));
  const clock = (f: number) => clockTime(f, frame.fps);
  const rel = (file: string) => path.relative(outDir, file) || path.basename(file);
  const tracks: Track[] = [];
  const producers: string[] = [];

  const addTrack = (name: string, producerXml: string, producerId: string, startFrame: number, length: number, audio = false) => {
    producers.push(producerXml);
    const playlistId = `playlist${tracks.length}`;
    const blank = startFrame > 0 ? `\n    <blank length="${clock(startFrame)}"/>` : '';
    const kind = audio ? 'shotcut:audio' : 'shotcut:video';
    tracks.push({
      name,
      playlistId,
      audio,
      xml: `  <playlist id="${playlistId}">\n${props([[kind, 1], ['shotcut:name', name]], 4)}${blank}\n    <entry producer="${producerId}" in="${clock(0)}" out="${clock(length - 1)}"/>\n  </playlist>`,
    });
  };

  // Background.
  const bg = scene.background;
  const bgId = 'background-layer';
  const bgCommon: Props = [
    [LAYER_PROPERTY, 'background'],
    [SCENE_PROPERTY, sceneId],
  ];
  if (bg.type === 'color') {
    addTrack('background', producer(bgId, frames, clock, [['resource', bg.color], ['mlt_service', 'color'], ['mlt_image_format', 'rgba'], ...bgCommon]), bgId, 0, frames);
  } else {
    const source = bg.type === 'media' ? resources.media.get(bg.candidateId) : resources.assets.get(bg.assetId);
    if (!source) throw new Error(`The background ${bg.type === 'media' ? bg.candidateId : bg.assetId} is missing.`);
    const isVideo = 'kind' in source && source.kind === 'video';
    const rect = coverKeyframes(source, frame, bg.motion, frames, clock);
    addTrack(
      'background',
      producer(bgId, frames, clock, [...mediaProps(rel(source.path), isVideo), ...bgCommon], [affineFilter(`${bgId}-move`, 'background', rect, `${clock(0)}=0`)]),
      bgId,
      0,
      frames,
    );
  }

  // Layers, in drawing order.
  for (const layer of scene.layers) {
    const start = Math.round(layer.startSeconds * frame.fps);
    const end = Math.min(frames, Math.round(layer.endSeconds * frame.fps));
    if (end <= start) continue;
    const length = end - start;
    const poses = expandLayer(layer);
    const id = `layer-${layer.id}`;

    if (layer.type === 'text') {
      const xml = textProducer(id, layer.id, layer, layer.text ?? '', layer.width * frame.width, poses, frame, length, clock, resources);
      addTrack(layer.id, xml, id, start, length);
      continue;
    }

    const image = layerImage(layer, resources);
    const isVideo = layer.type === 'video';
    const rect = rectKeyframes(poses, image, layer.width, frame, length, clock);
    const rotation = rotationKeyframes(poses, length, frame.fps, clock);
    addTrack(layer.id, producer(id, length, clock, [...mediaProps(rel(image.path), isVideo), [LAYER_PROPERTY, layer.id]], [affineFilter(`${id}-move`, layer.id, rect, rotation)]), id, start, length);

    if (layer.type === 'bubble' && layer.text) {
      const bubble = resources.bubbles.get(layer.id);
      if (!bubble) throw new Error(`The bubble of layer ${layer.id} was not drawn.`);
      const box = bubble.textBox;
      const bubbleWidth = layer.width * frame.width;
      const bubbleHeight = (bubbleWidth * bubble.height) / bubble.width;
      // The text follows the bubble: its center is the text box center, turned and scaled with the bubble.
      const dx = (box.x + box.w / 2 - 0.5) * bubbleWidth;
      const dy = (box.y + box.h / 2 - 0.5) * bubbleHeight;
      const textPoses = poses.map((p) => {
        const r = (p.rotation * Math.PI) / 180;
        return {
          ...p,
          x: p.x + ((dx * Math.cos(r) - dy * Math.sin(r)) * p.scale) / frame.width,
          y: p.y + ((dx * Math.sin(r) + dy * Math.cos(r)) * p.scale) / frame.height,
        };
      });
      const textId = `${id}-text`;
      addTrack(`${layer.id} text`, textProducer(textId, `${layer.id}#text`, layer, layer.text, box.w * bubbleWidth, textPoses, frame, length, clock, resources), textId, start, length);
    }
  }

  if (narration) {
    const id = 'narration';
    const inFrame = Math.round(narration.inSeconds * frame.fps);
    producers.push(
      `  <producer id="${id}" in="${clock(inFrame)}" out="${clock(inFrame + frames - 1)}">\n${props(
        [
          ['resource', rel(narration.path)],
          ['mlt_service', 'avformat-novalidate'],
          ['video_index', -1],
          [LAYER_PROPERTY, 'narration'],
        ],
        4,
      )}\n  </producer>`,
    );
    const playlistId = `playlist${tracks.length}`;
    tracks.push({
      name: 'narration',
      playlistId,
      audio: true,
      xml: `  <playlist id="${playlistId}">\n${props([['shotcut:audio', 1], ['shotcut:name', 'A1']], 4)}\n    <entry producer="${id}" in="${clock(inFrame)}" out="${clock(inFrame + frames - 1)}"/>\n  </playlist>`,
    });
  }

  return projectXml(frame, frames, clock, producers, tracks);
}

function projectXml(frame: FrameSpec, frames: number, clock: (f: number) => string, producers: string[], tracks: Track[]): string {
  const [num, den] = aspect(frame.width, frame.height);
  const transitions: string[] = [];
  tracks.forEach((track, i) => {
    const b = i + 1;
    if (track.audio) {
      transitions.push(transition(`mix${b}`, [['a_track', 0], ['b_track', b], ['mlt_service', 'mix'], ['always_active', 1], ['sum', 1]]));
      return;
    }
    // Shotcut disables the blend of the lowest video track when it saves, so every higher track blends onto track 1, not onto the black base.
    const props: Props =
      b === 1
        ? [['a_track', 0], ['b_track', 1], ['compositing', 0], ['distort', 0], ['rotate_center', 0], ['mlt_service', 'qtblend'], ['threads', 0], ['disable', 1]]
        : [['a_track', 1], ['b_track', b], ['compositing', 0], ['distort', 0], ['rotate_center', 0], ['mlt_service', 'qtblend'], ['threads', 0], ['disable', 0]];
    transitions.push(transition(`transition${b}`, props));
  });
  return `<?xml version="1.0" standalone="no"?>
<mlt LC_NUMERIC="C" version="7.43.0" producer="main_bin">
  <profile description="${frame.width}x${frame.height} ${frame.fps} fps" width="${frame.width}" height="${frame.height}" progressive="1" sample_aspect_num="1" sample_aspect_den="1" display_aspect_num="${num}" display_aspect_den="${den}" frame_rate_num="${frame.fps}" frame_rate_den="1" colorspace="709"/>
  <playlist id="main_bin">
    <property name="xml_retain">1</property>
  </playlist>
  <producer id="black" in="${clock(0)}" out="${clock(frames - 1)}">
${props(
  [
    ['length', clock(frames)],
    ['eof', 'pause'],
    ['resource', '0'],
    ['aspect_ratio', 1],
    ['mlt_service', 'color'],
    ['mlt_image_format', 'rgba'],
    ['set.test_audio', 0],
  ],
  4,
)}
  </producer>
  <playlist id="background">
    <entry producer="black" in="${clock(0)}" out="${clock(frames - 1)}"/>
  </playlist>
${producers.map((p, i) => `${p}\n${tracks[i]?.xml ?? ''}`).join('\n')}
  <tractor id="tractor0" in="${clock(0)}" out="${clock(frames - 1)}">
${props(
  [
    ['shotcut', 1],
    ['shotcut:projectAudioChannels', 2],
  ],
  4,
)}
    <track producer="background"/>
${tracks.map((t) => `    <track producer="${t.playlistId}"${t.audio ? ' hide="video"' : ''}/>`).join('\n')}
${transitions.join('\n')}
  </tractor>
</mlt>
`;
}

function textProducer(
  id: string,
  layerId: string,
  layer: Layer,
  text: string,
  boxWidth: number,
  poses: Pose[],
  frame: FrameSpec,
  length: number,
  clock: (f: number) => string,
  resources: SceneResources,
): string {
  const style = layer.style;
  const size = Math.round(style.size * frame.height);
  const lines = Math.max(1, text.split('\n').length);
  const boxHeight = Math.round(lines * size * 1.4);
  // The text is drawn around the frame center, and the affine filter moves, turns and scales the whole frame.
  const geometry = `${round((frame.width - boxWidth) / 2)} ${round((frame.height - boxHeight) / 2)} ${round(boxWidth)} ${boxHeight} 1`;
  const family = (layer.fontId && resources.fonts.get(layer.fontId)) || resources.defaultFontFamily;
  const textFilter = `    <filter id="${id}-text-filter">\n${props(
    [
      ['argument', text],
      ['geometry', geometry],
      ['family', family],
      ['size', size],
      ['weight', 400],
      ['style', 'normal'],
      ['fgcolour', argb(style.color)],
      ['bgcolour', '#00000000'],
      ['olcolour', argb(style.outlineColor)],
      ['outline', round((style.outlineWidth * frame.height) / 1920)],
      ['pad', 0],
      ['halign', style.align],
      ['valign', 'middle'],
      ['opacity', 1],
      ['mlt_service', 'dynamictext'],
      ['shotcut:filter', 'dynamicText'],
      ['shotcut:usePointSize', 1],
      [LAYER_PROPERTY, layerId],
    ],
    6,
  )}\n    </filter>`;
  const whole: ImageFile = { path: '', width: frame.width, height: frame.height };
  const rect = rectKeyframes(poses, whole, 1, frame, length, clock);
  const rotation = rotationKeyframes(poses, length, frame.fps, clock);
  return producer(
    id,
    length,
    clock,
    [
      ['resource', '#00000000'],
      ['mlt_service', 'color'],
      ['mlt_image_format', 'rgba'],
      [LAYER_PROPERTY, layerId],
    ],
    [textFilter, affineFilter(`${id}-move`, layerId, rect, rotation)],
  );
}

function layerImage(layer: Layer, resources: SceneResources): ImageFile {
  if (layer.type === 'bubble') {
    const bubble = resources.bubbles.get(layer.id);
    if (!bubble) throw new Error(`The bubble of layer ${layer.id} was not drawn.`);
    return bubble;
  }
  const source = layer.candidateId ? resources.media.get(layer.candidateId) : layer.assetId ? resources.assets.get(layer.assetId) : undefined;
  if (!source) throw new Error(`Layer ${layer.id} needs an assetId or candidateId that exists.`);
  return source;
}

/** The affine rectangle keyframes: x y w h opacity in pixels, scaled about the layer center. */
function rectKeyframes(poses: Pose[], image: ImageFile, widthFraction: number, frame: FrameSpec, length: number, clock: (f: number) => string): string {
  const baseWidth = widthFraction * frame.width;
  const baseHeight = (baseWidth * image.height) / image.width;
  return keyframeString(poses, length, frame.fps, clock, (p) => {
    const w = baseWidth * p.scale;
    const h = baseHeight * p.scale;
    return `${round(p.x * frame.width - w / 2)} ${round(p.y * frame.height - h / 2)} ${round(w)} ${round(h)} ${round(p.opacity)}`;
  });
}

function rotationKeyframes(poses: Pose[], length: number, fps: number, clock: (f: number) => string): string {
  if (poses.every((p) => p.rotation === 0)) return `${clock(0)}=0`;
  return keyframeString(poses, length, fps, clock, (p) => `${round(p.rotation)}`);
}

function keyframeString(poses: Pose[], length: number, fps: number, clock: (f: number) => string, value: (p: Pose) => string): string {
  const seen = new Set<number>();
  const parts: string[] = [];
  for (const p of poses) {
    const f = Math.min(length - 1, Math.max(0, Math.round(p.t * fps)));
    if (seen.has(f)) continue;
    seen.add(f);
    parts.push(`${clock(f)}${EASING_LETTERS[p.easing] ?? ''}=${value(p)}`);
  }
  return parts.join(';');
}

/** Keyframes that make the media cover the frame, with the zoom or pan of the motion. */
function coverKeyframes(source: ImageFile, frame: FrameSpec, motion: string, frames: number, clock: (f: number) => string): string {
  const ratio = source.width / source.height;
  const cover = ratio > frame.width / frame.height ? { w: frame.height * ratio, h: frame.height } : { w: frame.width, h: frame.width / ratio };
  const at = (scale: number, alignX = 0.5) => {
    const w = cover.w * scale;
    const h = cover.h * scale;
    return `${round((frame.width - w) * alignX)} ${round((frame.height - h) / 2)} ${round(w)} ${round(h)} 1`;
  };
  const last = clock(frames - 1);
  switch (motion) {
    case 'zoom-in':
      return `${clock(0)}=${at(1)};${last}=${at(1 + ZOOM_AMOUNT)}`;
    case 'zoom-out':
      return `${clock(0)}=${at(1 + ZOOM_AMOUNT)};${last}=${at(1)}`;
    case 'pan-left':
      return `${clock(0)}=${at(PAN_ZOOM, 1)};${last}=${at(PAN_ZOOM, 0)}`;
    case 'pan-right':
      return `${clock(0)}=${at(PAN_ZOOM, 0)};${last}=${at(PAN_ZOOM, 1)}`;
    default:
      return `${clock(0)}=${at(1)}`;
  }
}

function mediaProps(resource: string, isVideo: boolean): Props {
  return isVideo
    ? [
        ['resource', resource],
        ['mlt_service', 'avformat-novalidate'],
        ['audio_index', -1],
        ['eof', 'loop'],
      ]
    : [
        ['resource', resource],
        ['ttl', 1],
        ['aspect_ratio', 1],
        ['mlt_service', 'qimage'],
      ];
}

function producer(id: string, length: number, clock: (f: number) => string, properties: Props, filters: string[] = []): string {
  const base: Props = [
    ['length', clock(length)],
    ['eof', 'pause'],
  ];
  const merged = [...base.filter(([k]) => !properties.some(([p]) => p === k)), ...properties];
  return `  <producer id="${id}" in="${clock(0)}" out="${clock(length - 1)}">\n${props(merged, 4)}${filters.map((f) => `\n${f}`).join('')}\n  </producer>`;
}

function affineFilter(id: string, layerId: string, rect: string, rotation: string): string {
  return `    <filter id="${id}">\n${props(
    [
      ['background', 'color:#00000000'],
      ['mlt_service', 'affine'],
      ['shotcut:filter', 'affineSizePosition'],
      ['transition.fill', 1],
      ['transition.distort', 0],
      ['transition.rect', rect],
      ['transition.fix_rotate_x', rotation],
      ['transition.valign', 'top'],
      ['transition.halign', 'left'],
      ['transition.threads', 0],
      [LAYER_PROPERTY, layerId],
    ],
    6,
  )}\n    </filter>`;
}

function transition(id: string, properties: Props): string {
  return `    <transition id="${id}">\n${props(properties, 6)}\n    </transition>`;
}

function props(list: Props, indent: number): string {
  const pad = ' '.repeat(indent);
  return list.map(([name, value]) => `${pad}<property name="${escapeXml(name)}">${escapeXml(String(value))}</property>`).join('\n');
}

/** Formats a frame number as the clock time that Shotcut writes, HH:MM:SS.mmm. */
export function clockTime(frame: number, fps: number): string {
  const totalMs = Math.round((frame * 1000) / fps);
  const ms = totalMs % 1000;
  const s = Math.floor(totalMs / 1000) % 60;
  const m = Math.floor(totalMs / 60000) % 60;
  const h = Math.floor(totalMs / 3600000);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(h)}:${two(m)}:${two(s)}.${String(ms).padStart(3, '0')}`;
}

/** Converts #RRGGBB or #AARRGGBB to the #AARRGGBB form that the text filter reads. */
export function argb(color: string): string {
  const hex = color.replace('#', '');
  if (hex.length === 8) return `#${hex}`;
  if (hex.length === 6) return `#ff${hex}`;
  throw new Error(`Colour "${color}" must be #RRGGBB or #AARRGGBB.`);
}

export function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function aspect(w: number, h: number): [number, number] {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const d = gcd(w, h);
  return [w / d, h / d];
}
