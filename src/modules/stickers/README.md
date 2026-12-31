# Stickers

Cuts the subject out of a photo as a PNG with a transparent background, and saves and finds stickers in the asset library. A sticker has the license, the credit line and the media catalog key of the photo it was cut out of.

- **Engine:** Apple Vision (`VNGenerateForegroundInstanceMaskRequest`), which needs macOS 14 or later and `swiftc` from the Xcode command-line tools. `cutout.swift` is compiled on first use into `<tmpdir>/science-shorts-cutout/`, and is compiled again when the source changes. On other systems `cut-out` is unavailable.
- **Cost:** none. The engine runs on the local Mac.
- **Known limits:** a photo can contain several subjects. Without `keepAll`, only the largest one is kept, and `instances` says how many were found. A cutout can contain an object that touches the subject, such as the mushroom under a slug. A person checks every cutout before it is saved with `approvedBy: 'human'`.

## Actions

- `cut-out` (write): takes `inputPath`, `outputPath`, `keepAll` and `engine`. It writes a PNG cropped to the subject, and returns `path`, `width`, `height`, `instances`, `kept`, `box` (where the subject was in the photo, as fractions, with y measured from the top), `sourceWidth` and `sourceHeight`.
- `save` (write): takes `libraryDir` and `stickers`. Each sticker has `cutoutPath`, `description`, `tags`, `licenseId`, `attribution`, and optionally `pageUrl`, `catalogKey`, `approvedBy` and `runId`. It copies each PNG into the asset library as kind `sticker` and returns the saved assets.
- `find` (read): takes `libraryDir`, `tags`, `text`, `catalogKey`, `approvedOnly` (default true) and `limit`. It returns stickers, best matches first.

## Marking a photo as a good sticker

The media reviewer agent fills `classification.sticker` (`suitable` and `reason`) for every photo. The media catalog stores it with the rest of the classification.

## Files

- `module.ts`: the module class and its actions.
- `engine.ts`: the `StickerEngine` interface, `AppleVisionEngine`, and `createStickerEngine`.
- `cutout.swift`: the program that runs Apple Vision. It prints one JSON object.

## Dependencies

`module.ts` imports `AssetLibrary` from `../assets/library.ts`.
