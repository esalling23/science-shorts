import type { Layer, Pose } from './schema';

/** Length of an enter or exit animation, in seconds. Short layers use a third of their length instead. */
export const PRESET_SECONDS = 0.4;

const IDLE = {
  wiggle: { period: 1, apply: (p: Pose, s: number) => ({ ...p, rotation: p.rotation + 6 * s }) },
  bob: { period: 1.2, apply: (p: Pose, s: number) => ({ ...p, y: p.y + 0.012 * s }) },
  pulse: { period: 0.8, apply: (p: Pose, s: number) => ({ ...p, scale: p.scale * (1 + 0.06 * s) }) },
} as const;

/** Turns a layer's presets and keyframes into full poses, with times in seconds from the layer start. */
export function expandLayer(layer: Layer): Pose[] {
  const duration = layer.endSeconds - layer.startSeconds;
  const main = mainPoses(layer, duration);
  const edge = Math.min(PRESET_SECONDS, duration / 3);
  const enterEnd = layer.enter === 'none' ? 0 : edge;
  const exitStart = layer.exit === 'none' ? duration : duration - edge;

  let poses = main;
  if (layer.idle !== 'none') poses = addIdle(main, layer.idle, enterEnd, exitStart);

  if (layer.enter !== 'none') {
    const end = sample(poses, enterEnd);
    const { change, easing } = enterChange(layer.enter);
    poses = [{ ...change(end), t: 0, easing }, end, ...poses.filter((p) => p.t > enterEnd)];
  }
  if (layer.exit !== 'none') {
    const start = sample(poses, exitStart);
    const { change, easing } = exitChange(layer.exit);
    poses = [...poses.filter((p) => p.t < exitStart), { ...start, easing }, { ...change(start), t: duration, easing: 'linear' }];
  }
  return dedupe(poses);
}

function mainPoses(layer: Layer, duration: number): Pose[] {
  let current: Pose = { t: 0, x: layer.x, y: layer.y, scale: 1, rotation: 0, opacity: 1, easing: 'linear' };
  const poses: Pose[] = [];
  for (const k of [...layer.keyframes].sort((a, b) => a.t - b.t)) {
    current = {
      t: Math.min(k.t, duration),
      x: k.x ?? current.x,
      y: k.y ?? current.y,
      scale: k.scale ?? current.scale,
      rotation: k.rotation ?? current.rotation,
      opacity: k.opacity ?? current.opacity,
      easing: k.easing ?? 'cubic-in-out',
    };
    poses.push(current);
  }
  const first = poses[0];
  if (!first) return [current];
  if (first.t > 0) poses.unshift({ ...first, t: 0 });
  return poses;
}

function addIdle(main: Pose[], idle: Layer['idle'], from: number, to: number): Pose[] {
  if (to <= from) return main;
  if (idle === 'spin') {
    const turn = (t: number) => (360 * (t - from)) / 3;
    const times = [...new Set([from, to, ...main.map((p) => p.t).filter((t) => t > from && t < to)])].sort((a, b) => a - b);
    const inside = times.map((t) => ({ ...sample(main, t), t, rotation: sample(main, t).rotation + turn(t), easing: 'linear' }));
    return [...main.filter((p) => p.t < from), ...inside, ...main.filter((p) => p.t > to).map((p) => ({ ...p, rotation: p.rotation + turn(to) }))];
  }
  if (idle === 'none') return main;
  const { period, apply } = IDLE[idle];
  const times = new Set([from, to]);
  // Samples at every half period land on the peaks of the sine, and sine easing draws the curve between them.
  for (let t = from + period / 4; t < to; t += period / 2) times.add(t);
  const inside = [...times]
    .sort((a, b) => a - b)
    .map((t) => {
      const atPeak = t !== from && t !== to;
      const phase = Math.sin((2 * Math.PI * (t - from)) / period);
      return { ...apply(sample(main, t), atPeak ? phase : 0), t, easing: 'sine-in-out' };
    });
  return [...main.filter((p) => p.t < from), ...inside, ...main.filter((p) => p.t > to)];
}

function enterChange(preset: Layer['enter']): { change: (p: Pose) => Pose; easing: string } {
  switch (preset) {
    case 'pop':
      return { change: (p) => ({ ...p, scale: 0.01 }), easing: 'back-out' };
    case 'fade':
      return { change: (p) => ({ ...p, opacity: 0 }), easing: 'linear' };
    case 'slide-left':
      return { change: (p) => ({ ...p, x: p.x - 1 }), easing: 'cubic-out' };
    case 'slide-right':
      return { change: (p) => ({ ...p, x: p.x + 1 }), easing: 'cubic-out' };
    case 'slide-up':
      return { change: (p) => ({ ...p, y: p.y + 1 }), easing: 'cubic-out' };
    case 'slide-down':
      return { change: (p) => ({ ...p, y: p.y - 1 }), easing: 'cubic-out' };
    case 'drop':
      return { change: (p) => ({ ...p, y: p.y - 0.6 }), easing: 'bounce-out' };
    default:
      return { change: (p) => p, easing: 'linear' };
  }
}

function exitChange(preset: Layer['exit']): { change: (p: Pose) => Pose; easing: string } {
  switch (preset) {
    case 'pop':
      return { change: (p) => ({ ...p, scale: 0.01 }), easing: 'back-in' };
    case 'fade':
      return { change: (p) => ({ ...p, opacity: 0 }), easing: 'linear' };
    case 'slide-left':
      return { change: (p) => ({ ...p, x: p.x - 1 }), easing: 'cubic-in' };
    case 'slide-right':
      return { change: (p) => ({ ...p, x: p.x + 1 }), easing: 'cubic-in' };
    case 'slide-up':
      return { change: (p) => ({ ...p, y: p.y - 1 }), easing: 'cubic-in' };
    case 'slide-down':
      return { change: (p) => ({ ...p, y: p.y + 1 }), easing: 'cubic-in' };
    default:
      return { change: (p) => p, easing: 'linear' };
  }
}

/** The pose at time t, with linear interpolation between keyframes. Presets use it to find where to start or end. */
export function sample(poses: Pose[], t: number): Pose {
  const first = poses[0];
  if (!first) throw new Error('A layer needs at least one pose.');
  if (t <= first.t) return { ...first, t };
  for (let i = 1; i < poses.length; i++) {
    const a = poses[i - 1] as Pose;
    const b = poses[i] as Pose;
    if (t > b.t) continue;
    if (a.easing === 'hold') return { ...a, t };
    const f = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);
    const mix = (u: number, v: number) => u + (v - u) * f;
    return { t, x: mix(a.x, b.x), y: mix(a.y, b.y), scale: mix(a.scale, b.scale), rotation: mix(a.rotation, b.rotation), opacity: mix(a.opacity, b.opacity), easing: a.easing };
  }
  return { ...(poses[poses.length - 1] as Pose), t };
}

/** Sorts by time and keeps the last pose of each time, rounded to a millisecond. */
function dedupe(poses: Pose[]): Pose[] {
  const byTime = new Map<number, Pose>();
  for (const p of poses) byTime.set(Math.round(p.t * 1000), { ...p, t: Math.round(p.t * 1000) / 1000 });
  return [...byTime.values()].sort((a, b) => a.t - b.t);
}
