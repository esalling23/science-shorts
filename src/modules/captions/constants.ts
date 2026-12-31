export const CENTISECONDS_PER_SECOND = 100;
export const SECONDS_PER_MINUTE = 60;
export const MINUTES_PER_HOUR = 60;
/** Colours are written as &HAABBGGRR, where AA is the transparency: 00 is opaque and FF is invisible. */
export const SUBTITLE_WHITE = '&H00FFFFFF';
export const SUBTITLE_BLACK = '&H00000000';
export const SUBTITLE_SEMI_TRANSPARENT_BLACK = '&H64000000';
/** The format writes true as -1 and false as 0. */
export const SUBTITLE_TRUE = -1;
export const SUBTITLE_FALSE = 0;
/** Alignment values follow a phone keypad: 2 is bottom center. */
export const SUBTITLE_ALIGN_BOTTOM_CENTER = 2;
/** Border style 1 draws an outline and a drop shadow around the text, not a filled box. */
export const SUBTITLE_BORDER_OUTLINE_AND_SHADOW = 1;
/** ScaleX and ScaleY are percentages, so 100 draws the font at its normal width and height. */
export const FULL_SCALE_PERCENT = 100;
/** Encoding 1 is the default character set, which lets the font choose. */
export const SUBTITLE_DEFAULT_CHARACTER_SET = 1;
/** Sizes in pixels of the frame that PlayResX and PlayResY describe. */
export const CAPTION_OUTLINE_PIXELS = 5;
export const CAPTION_SHADOW_PIXELS = 2;
export const CAPTION_SIDE_MARGIN_PIXELS = 60;
/** The gap below the captions, as a share of the frame height, which keeps them above the controls that short-video apps draw at the bottom. */
export const CAPTION_BOTTOM_MARGIN_SHARE_OF_HEIGHT = 0.22;
/** The format names the fields once in a Format line.
 *  Each Style or Dialogue line then lists only the values, in the same order. */
export const STYLE_FIELDS = [
  "Name",
  "Fontname",
  "Fontsize",
  "PrimaryColour",
  "SecondaryColour",
  "OutlineColour",
  "BackColour",
  "Bold",
  "Italic",
  "Underline",
  "StrikeOut",
  "ScaleX",
  "ScaleY",
  "Spacing",
  "Angle",
  "BorderStyle",
  "Outline",
  "Shadow",
  "Alignment",
  "MarginL",
  "MarginR",
  "MarginV",
  "Encoding",
] as const;
export const EVENT_FIELDS = [
  "Layer",
  "Start",
  "End",
  "Style",
  "Name",
  "MarginL",
  "MarginR",
  "MarginV",
  "Effect",
  "Text",
] as const;
