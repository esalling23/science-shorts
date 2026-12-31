import { z } from 'zod';

export const BUBBLE_KINDS = ['speech', 'thought', 'shout', 'box'] as const;
export const TAIL_DIRECTIONS = ['bottom-left', 'bottom-right', 'top-left', 'top-right', 'none'] as const;
export const CLIPART_KINDS = ['arrow', 'circle', 'underline', 'sparkle', 'star', 'burst'] as const;

export const ShapeStyleSchema = z.object({
  fill: z.string().default('#ffffff'),
  stroke: z.string().default('#111111'),
  strokeWidth: z.number().min(0).max(40).default(8),
});

export type ShapeStyle = z.input<typeof ShapeStyleSchema>;

export const BubbleSpecSchema = z.object({
  kind: z.enum(BUBBLE_KINDS),
  width: z.number().int().min(64).max(4096).describe('Width of the image in pixels, tail included.'),
  height: z.number().int().min(64).max(4096).describe('Height of the image in pixels, tail included.'),
  tail: z.enum(TAIL_DIRECTIONS).default('bottom-left'),
  style: ShapeStyleSchema.prefault({}),
});

export type BubbleSpec = z.input<typeof BubbleSpecSchema>;

export const ClipartSpecSchema = z.object({
  kind: z.enum(CLIPART_KINDS),
  size: z.number().int().min(32).max(4096).default(512).describe('Width and height of the image in pixels.'),
  color: z.string().default('#ffd400'),
  outline: z.string().default('#111111'),
});

export type ClipartSpec = z.input<typeof ClipartSpecSchema>;

/** A drawn shape: the SVG text and, for bubbles, the box where text fits, as fractions of the image. */
export interface Shape {
  svg: string;
  width: number;
  height: number;
  textBox?: { x: number; y: number; w: number; h: number };
}

/** Draws a speech, thought, shout or caption bubble as SVG. Text is not drawn, so that it stays editable in the scene. */
export function drawBubble(spec: BubbleSpec): Shape {
  const { kind, width: w, height: h, tail, style } = BubbleSpecSchema.parse(spec);
  const sw = style.strokeWidth;
  const hasTail = tail !== 'none' && kind !== 'box';
  const tailTop = tail.startsWith('top');
  // The tail uses a quarter of the height; the body uses the rest.
  const tailSpace = hasTail ? h * 0.25 : 0;
  const body = {
    x0: sw,
    y0: sw + (hasTail && tailTop ? tailSpace : 0),
    x1: w - sw,
    y1: h - sw - (hasTail && !tailTop ? tailSpace : 0),
  };
  const tipX = tail.endsWith('left') ? w * 0.12 : w * 0.88;
  const tipY = tailTop ? sw : h - sw;
  const paint = `fill="${style.fill}" stroke="${style.stroke}" stroke-width="${sw}" stroke-linejoin="round"`;
  let content: string;
  let textBox: Shape['textBox'];

  if (kind === 'speech' || kind === 'box') {
    const r = kind === 'box' ? Math.min(24, (body.y1 - body.y0) / 4) : Math.min(body.x1 - body.x0, body.y1 - body.y0) * 0.4;
    content = `<path d="${roundedBodyPath(body, r, hasTail ? { tipX, tipY, top: tailTop } : undefined)}" ${paint}/>`;
    const inset = kind === 'box' ? 0.06 : 0.12;
    textBox = insetBox(body, w, h, inset);
  } else if (kind === 'thought') {
    content = thoughtCloud(body, hasTail ? { tipX, tipY, top: tailTop } : undefined, style);
    textBox = insetBox(body, w, h, 0.2);
  } else {
    content = `<path d="${burstPath(body, 18)}" ${paint}/>`;
    if (hasTail) content = `<path d="${shoutTailPath(body, tipX, tipY, tailTop)}" ${paint}/>${content}`;
    textBox = insetBox(body, w, h, 0.24);
  }
  return { svg: svgDocument(w, h, content), width: w, height: h, textBox };
}

/** Draws a simple mark such as an arrow, a circle around something, an underline or a sparkle, as SVG. */
export function drawClipart(spec: ClipartSpec): Shape {
  const { kind, size: s, color, outline } = ClipartSpecSchema.parse(spec);
  const line = (width: number, paint: string) => `fill="none" stroke="${paint}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
  const solid = `fill="${color}" stroke="${outline}" stroke-width="${s * 0.025}" stroke-linejoin="round"`;
  let content: string;
  switch (kind) {
    case 'arrow': {
      const d = `M ${s * 0.12} ${s * 0.82} Q ${s * 0.3} ${s * 0.3} ${s * 0.8} ${s * 0.22}`;
      const head = `M ${s * 0.62} ${s * 0.1} L ${s * 0.84} ${s * 0.21} L ${s * 0.66} ${s * 0.38}`;
      content = `<path d="${d}" ${line(s * 0.09, outline)}/><path d="${head}" ${line(s * 0.09, outline)}/><path d="${d}" ${line(s * 0.055, color)}/><path d="${head}" ${line(s * 0.055, color)}/>`;
      break;
    }
    case 'circle': {
      // An open loop that overlaps itself, like a circle drawn by hand around a subject.
      const d = `M ${s * 0.55} ${s * 0.1} C ${s * 0.95} ${s * 0.12} ${s * 0.98} ${s * 0.85} ${s * 0.5} ${s * 0.9} C ${s * 0.05} ${s * 0.92} ${s * 0.02} ${s * 0.2} ${s * 0.42} ${s * 0.12} L ${s * 0.68} ${s * 0.16}`;
      content = `<path d="${d}" ${line(s * 0.045, color)}/>`;
      break;
    }
    case 'underline': {
      const d = `M ${s * 0.05} ${s * 0.55} Q ${s * 0.2} ${s * 0.4} ${s * 0.35} ${s * 0.52} T ${s * 0.65} ${s * 0.5} T ${s * 0.95} ${s * 0.46}`;
      content = `<path d="${d}" ${line(s * 0.06, color)}/>`;
      break;
    }
    case 'sparkle':
      content = `<path d="${starPath(s / 2, s / 2, 4, s * 0.46, s * 0.1)}" ${solid}/>`;
      break;
    case 'star':
      content = `<path d="${starPath(s / 2, s / 2, 5, s * 0.46, s * 0.2)}" ${solid}/>`;
      break;
    case 'burst':
      content = `<path d="${burstPath({ x0: s * 0.04, y0: s * 0.04, x1: s * 0.96, y1: s * 0.96 }, 14)}" ${solid}/>`;
      break;
  }
  return { svg: svgDocument(s, s, content), width: s, height: s };
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface Tail {
  tipX: number;
  tipY: number;
  top: boolean;
}

function svgDocument(w: number, h: number, content: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>\n`;
}

function insetBox(body: Box, w: number, h: number, inset: number): NonNullable<Shape['textBox']> {
  const bw = body.x1 - body.x0;
  const bh = body.y1 - body.y0;
  return {
    x: round((body.x0 + bw * inset) / w),
    y: round((body.y0 + bh * inset) / h),
    w: round((bw * (1 - 2 * inset)) / w),
    h: round((bh * (1 - 2 * inset)) / h),
  };
}

/** A rounded rectangle; with a tail, the tail is part of the same outline, so no seam is drawn. */
function roundedBodyPath(b: Box, r: number, tail?: Tail): string {
  const { x0, y0, x1, y1 } = b;
  const base = (x1 - x0) * 0.14;
  const baseCenter = tail ? Math.min(Math.max(tail.tipX, x0 + r + base), x1 - r - base) : 0;
  const bottomTail = tail && !tail.top ? ` H ${f(baseCenter + base / 2)} L ${f(tail.tipX)} ${f(tail.tipY)} L ${f(baseCenter - base / 2)} ${f(y1)}` : '';
  const topTail = tail?.top ? ` H ${f(baseCenter - base / 2)} L ${f(tail.tipX)} ${f(tail.tipY)} L ${f(baseCenter + base / 2)} ${f(y0)}` : '';
  return [
    `M ${f(x0 + r)} ${f(y0)}${topTail} H ${f(x1 - r)}`,
    `Q ${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + r)} V ${f(y1 - r)}`,
    `Q ${f(x1)} ${f(y1)} ${f(x1 - r)} ${f(y1)}${bottomTail} H ${f(x0 + r)}`,
    `Q ${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - r)} V ${f(y0 + r)}`,
    `Q ${f(x0)} ${f(y0)} ${f(x0 + r)} ${f(y0)} Z`,
  ].join(' ');
}

/** A cloud made of circles around an ellipse. Strokes are drawn first and fills on top, so only the outer edge shows. */
function thoughtCloud(b: Box, tail: Tail | undefined, style: z.output<typeof ShapeStyleSchema>): string {
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const rx = (b.x1 - b.x0) / 2;
  const ry = (b.y1 - b.y0) / 2;
  const bump = Math.min(rx, ry) * 0.42;
  const circles: [number, number, number][] = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    circles.push([cx + Math.cos(a) * (rx - bump * 0.9), cy + Math.sin(a) * (ry - bump * 0.9), bump]);
  }
  circles.push([cx, cy, Math.min(rx, ry) * 0.8]);
  const ellipse = (fill: string, stroke: string, width: number) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx - bump)}" ry="${f(ry - bump)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const dots = tail
    ? [0.35, 0.65].map((k, i) => {
        const x = cx + (tail.tipX - cx) * (0.55 + k * 0.45);
        const y = (tail.top ? b.y0 : b.y1) + (tail.tipY - (tail.top ? b.y0 : b.y1)) * k;
        return [x, y, bump * (0.45 - i * 0.18)] as [number, number, number];
      })
    : [];
  const sw = style.strokeWidth;
  const strokes = [...circles, ...dots].map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${style.stroke}" stroke="${style.stroke}" stroke-width="${sw * 2}"/>`);
  const fills = [...circles, ...dots].map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${style.fill}"/>`);
  return `${strokes.join('')}${ellipse(style.stroke, style.stroke, sw * 2)}${fills.join('')}${ellipse(style.fill, 'none', 0)}`;
}

/** A spiky outline around the box, used for shout bubbles and bursts. */
function burstPath(b: Box, points: number): string {
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const rx = (b.x1 - b.x0) / 2;
  const ry = (b.y1 - b.y0) / 2;
  const parts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    // Every other point is inside, and the outer points alternate in length, so the burst does not look regular.
    const k = i % 2 === 1 ? 0.74 : i % 4 === 0 ? 1 : 0.9;
    parts.push(`${i === 0 ? 'M' : 'L'} ${f(cx + Math.cos(a) * rx * k)} ${f(cy + Math.sin(a) * ry * k)}`);
  }
  return `${parts.join(' ')} Z`;
}

function shoutTailPath(b: Box, tipX: number, tipY: number, top: boolean): string {
  const cx = (b.x0 + b.x1) / 2;
  const edge = top ? b.y0 + (b.y1 - b.y0) * 0.2 : b.y1 - (b.y1 - b.y0) * 0.2;
  const half = (b.x1 - b.x0) * 0.08;
  const baseX = cx + (tipX - cx) * 0.4;
  return `M ${f(baseX - half)} ${f(edge)} L ${f(tipX)} ${f(tipY)} L ${f(baseX + half)} ${f(edge)} Z`;
}

function starPath(cx: number, cy: number, points: number, outer: number, inner: number): string {
  const parts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    parts.push(`${i === 0 ? 'M' : 'L'} ${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`);
  }
  return `${parts.join(' ')} Z`;
}

function f(n: number): string {
  return String(Math.round(n * 10) / 10);
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}
