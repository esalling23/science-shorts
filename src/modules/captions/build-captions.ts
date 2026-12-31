import type { Shot } from '../../mastra/schemas';
import type { FrameSize } from '../types';
import {
  SUBTITLE_WHITE,
  SUBTITLE_BLACK,
  SUBTITLE_SEMI_TRANSPARENT_BLACK,
  SUBTITLE_TRUE,
  SUBTITLE_FALSE,
  FULL_SCALE_PERCENT,
  SUBTITLE_BORDER_OUTLINE_AND_SHADOW,
  CAPTION_OUTLINE_PIXELS,
  CAPTION_SHADOW_PIXELS,
  SUBTITLE_ALIGN_BOTTOM_CENTER,
  CAPTION_SIDE_MARGIN_PIXELS,
  CAPTION_BOTTOM_MARGIN_SHARE_OF_HEIGHT,
  SUBTITLE_DEFAULT_CHARACTER_SET,
  EVENT_FIELDS,
  STYLE_FIELDS,
} from './constants';
import { formatTimestamp } from './helpers';

/* ------------------------------------------------------------------ */
/* Captions in the Advanced SubStation Alpha (.ass) subtitle format     */
/* ------------------------------------------------------------------ */
type SubtitleFields<TNames extends readonly string[]> = Record<
  TNames[number],
  string | number
>;
function formatLine(fieldNames: readonly string[]): string {
  return `Format: ${fieldNames.join(", ")}`;
}
function valuesLine<TNames extends readonly string[]>(
  kind: "Style" | "Dialogue",
  fieldNames: TNames,
  fields: SubtitleFields<TNames>,
): string {
  return `${kind}: ${fieldNames.map((name: TNames[number]) => fields[name]).join(",")}`;
}
function captionStyle(
  size: FrameSize,
  fontSize: number,
): SubtitleFields<typeof STYLE_FIELDS> {
  return {
    Name: "Caption",
    Fontname: "Arial",
    Fontsize: fontSize,
    PrimaryColour: SUBTITLE_WHITE,
    SecondaryColour: SUBTITLE_WHITE,
    OutlineColour: SUBTITLE_BLACK,
    BackColour: SUBTITLE_SEMI_TRANSPARENT_BLACK,
    Bold: SUBTITLE_TRUE,
    Italic: SUBTITLE_FALSE,
    Underline: SUBTITLE_FALSE,
    StrikeOut: SUBTITLE_FALSE,
    ScaleX: FULL_SCALE_PERCENT,
    ScaleY: FULL_SCALE_PERCENT,
    Spacing: 0,
    Angle: 0,
    BorderStyle: SUBTITLE_BORDER_OUTLINE_AND_SHADOW,
    Outline: CAPTION_OUTLINE_PIXELS,
    Shadow: CAPTION_SHADOW_PIXELS,
    Alignment: SUBTITLE_ALIGN_BOTTOM_CENTER,
    MarginL: CAPTION_SIDE_MARGIN_PIXELS,
    MarginR: CAPTION_SIDE_MARGIN_PIXELS,
    MarginV: Math.round(size.height * CAPTION_BOTTOM_MARGIN_SHARE_OF_HEIGHT),
    Encoding: SUBTITLE_DEFAULT_CHARACTER_SET,
  };
}
function captionEvent(
  startSeconds: number,
  endSeconds: number,
  text: string,
): SubtitleFields<typeof EVENT_FIELDS> {
  // Zero margins mean that the event uses the margins of its style.
  return {
    Layer: 0,
    Start: formatTimestamp(startSeconds),
    End: formatTimestamp(endSeconds),
    Style: "Caption",
    Name: "",
    MarginL: 0,
    MarginR: 0,
    MarginV: 0,
    Effect: "",
    Text: text,
  };
}

export function buildCaptions(
  shots: Shot[],
  size: FrameSize,
  fontSize: number,
): string {
  let startSeconds = 0;
  const events = shots.map((shot) => {
    const endSeconds = startSeconds + shot.durationSeconds;
    // A line break would end the event line, and braces start override codes, so both are removed from the caption.
    const text = shot.caption.replace(/\r?\n/g, " ").replace(/[{}]/g, "");
    const line = valuesLine(
      "Dialogue",
      EVENT_FIELDS,
      captionEvent(startSeconds, endSeconds, text),
    );
    startSeconds = endSeconds;
    return line;
  });
  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${size.width}`,
    `PlayResY: ${size.height}`,
    "WrapStyle: 0",
    "",
    "[V4+ Styles]",
    formatLine(STYLE_FIELDS),
    valuesLine("Style", STYLE_FIELDS, captionStyle(size, fontSize)),
    "",
    "[Events]",
    formatLine(EVENT_FIELDS),
    ...events,
    "",
  ].join("\n");
}
