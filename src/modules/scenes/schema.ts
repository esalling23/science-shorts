import { z } from 'zod';
import { BUBBLE_KINDS, TAIL_DIRECTIONS } from '../assets/shapes';

/** MLT keyframe type letters. The letter goes on the keyframe where a segment starts. */
const CURVE_LETTERS = {
  sine: 'abc',
  quad: 'def',
  cubic: 'ghi',
  quart: 'jkl',
  quint: 'mno',
  expo: 'pqr',
  circ: 'stu',
  back: 'vwx',
  elastic: 'yzA',
  bounce: 'BCD',
} as const;

export const EASING_LETTERS: Readonly<Record<string, string>> = {
  linear: '',
  hold: '|',
  smooth: '$',
  ...Object.fromEntries(
    Object.entries(CURVE_LETTERS).flatMap(([curve, letters]) => [
      [`${curve}-in`, letters[0]],
      [`${curve}-out`, letters[1]],
      [`${curve}-in-out`, letters[2]],
    ]),
  ),
};

export const EASINGS = Object.keys(EASING_LETTERS) as [string, ...string[]];
export const EasingSchema = z.enum(EASINGS).describe('How the value moves from this keyframe to the next one.');

export const ENTER_PRESETS = ['none', 'pop', 'fade', 'slide-left', 'slide-right', 'slide-up', 'slide-down', 'drop'] as const;
export const EXIT_PRESETS = ['none', 'pop', 'fade', 'slide-left', 'slide-right', 'slide-up', 'slide-down'] as const;
export const IDLE_PRESETS = ['none', 'wiggle', 'bob', 'pulse', 'spin'] as const;
export const MOTIONS = ['none', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right'] as const;

export const KeyframeSchema = z.object({
  t: z.number().min(0).describe('Seconds from the start of the layer.'),
  x: z.number().optional().describe('Center of the layer, as a fraction of the frame width. 0 is the left edge.'),
  y: z.number().optional().describe('Center of the layer, as a fraction of the frame height. 0 is the top edge.'),
  scale: z.number().min(0).optional().describe('1 is the layer size.'),
  rotation: z.number().optional().describe('Degrees, clockwise.'),
  opacity: z.number().min(0).max(1).optional(),
  easing: EasingSchema.default('cubic-in-out'),
});

export type Keyframe = z.input<typeof KeyframeSchema>;

export const TextStyleSchema = z.object({
  color: z.string().default('#ffffff').describe('Text colour as #RRGGBB.'),
  outlineColor: z.string().default('#000000'),
  outlineWidth: z.number().min(0).default(6).describe('Outline width in pixels for a frame 1920 pixels high. It is scaled with the frame.'),
  size: z.number().min(0.01).max(0.3).default(0.06).describe('Text height as a fraction of the frame height.'),
  align: z.enum(['left', 'center', 'right']).default('center'),
});

export const LAYER_TYPES = ['sticker', 'image', 'video', 'text', 'emoji', 'bubble', 'shape'] as const;

export const LayerSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]*$/)
      .describe('Unique in the run, lowercase letters, digits and dashes, for example "s2-otter".'),
    type: z.enum(LAYER_TYPES),
    assetId: z.string().optional().describe('The asset library id. Needed for sticker, emoji and shape, and for image unless candidateId is set.'),
    candidateId: z.string().optional().describe('A media candidate of the run, for an image or video layer.'),
    text: z.string().optional().describe('The words of a text or bubble layer. Use a line break to start a new line.'),
    fontId: z.string().optional().describe('A font asset id. The default is the first display font.'),
    style: TextStyleSchema.prefault({}),
    bubble: z
      .object({
        kind: z.enum(BUBBLE_KINDS).default('speech'),
        tail: z.enum(TAIL_DIRECTIONS).default('bottom-left'),
      })
      .optional(),
    x: z.number().default(0.5).describe('Center of the layer when no keyframe sets it, as a fraction of the frame width.'),
    y: z.number().default(0.5).describe('Center of the layer when no keyframe sets it, as a fraction of the frame height.'),
    width: z.number().min(0.01).max(2).default(0.5).describe('Width at scale 1, as a fraction of the frame width. Text uses style.size instead.'),
    startSeconds: z.number().min(0),
    endSeconds: z.number().positive(),
    enter: z.enum(ENTER_PRESETS).default('none'),
    exit: z.enum(EXIT_PRESETS).default('none'),
    idle: z.enum(IDLE_PRESETS).default('none'),
    keyframes: z.array(KeyframeSchema).default([]),
    allowOffFrame: z.boolean().default(false).describe('True when the layer may leave the safe zone, for example a slide-in from the edge.'),
  })
  .refine((l) => l.endSeconds > l.startSeconds, { message: 'endSeconds must be after startSeconds.' });

export type Layer = z.infer<typeof LayerSchema>;
export type LayerInput = z.input<typeof LayerSchema>;

export const BackgroundSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('media'), candidateId: z.string(), motion: z.enum(MOTIONS).default('none') }),
  z.object({ type: z.literal('asset'), assetId: z.string(), motion: z.enum(MOTIONS).default('none') }),
  z.object({ type: z.literal('color'), color: z.string().default('#1d3557') }),
]);

export type Background = z.infer<typeof BackgroundSchema>;

export const SceneSchema = z.object({
  shotIndex: z.number().int().min(0),
  durationSeconds: z.number().positive(),
  background: BackgroundSchema,
  layers: z.array(LayerSchema).default([]).describe('Drawn in order: the last layer is on top.'),
});

export type Scene = z.infer<typeof SceneSchema>;
export type SceneInput = z.input<typeof SceneSchema>;

/** A full pose of a layer at one time. Positions are fractions of the frame. */
export interface Pose {
  t: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  easing: string;
}
