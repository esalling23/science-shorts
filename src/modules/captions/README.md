# Captions

Writes the captions of a video as an Advanced SubStation Alpha (.ass) subtitle file. Each storyboard shot gets one caption, which starts when the shot starts and ends when the shot ends. The `compose-final` action of the video module burns the file into the final video.

## Actions

- `build` (read): takes `shots`, `size` (the frame size in pixels) and `fontSize`, and returns the text of the .ass file.

## Files

- `module.ts`: the module class and its actions.
- `build-captions.ts`: `buildCaptions`. The `render-video` step calls it through `captionsModule.actions.build.execute(...)`.
- `helpers.ts`: `formatTimestamp`, which writes seconds as `H:MM:SS.CC`, the time format of .ass files.
- `constants.ts`: the style values (colours, margins, outline) and the field order of the Style and Dialogue lines.
- `events.ts`: the events that the module emits. It emits none.

## The .ass format

- A Format line names the fields once. Each Style or Dialogue line then lists only the values, in the same order. `STYLE_FIELDS` and `EVENT_FIELDS` define that order.
- Colours are written as `&HAABBGGRR`. `AA` is the transparency: `00` is opaque and `FF` is invisible.
- Line breaks and braces are removed from caption text. A line break would end the Dialogue line, and a brace starts an override code.
