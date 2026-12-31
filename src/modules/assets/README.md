# Assets

A library of reusable scene assets: stickers, clipart, emoji, bubbles, backgrounds and fonts. Each asset has tags, a description, a license and a credit line, so that a scene can use it and the video description can credit it. The module also draws speech bubbles and simple clipart as SVG files.

- **Library folder:** `scenes.assetsDir` from the video config. When that is empty, it is `data/assets`, or `$MEDIA_DATA_DIR/assets` when `MEDIA_DATA_DIR` is set.
- **Bundled assets:** `bun run assets:sync` downloads 7 Google Fonts (only from the `ofl/` folder, Open Font License) and 46 Noto emoji SVG files (Apache 2.0). It adds only what the library does not have yet. On macOS it also copies the fonts into `~/Library/Fonts`, because melt and Shotcut find fonts only in the system font folders. `--no-install-fonts` skips that copy.
- **Cost:** none. Nothing here calls a paid service.

## Actions

- `find` (read): takes `libraryDir`, `kinds`, `tags`, `text`, `matchAll` and `limit`. It returns the assets of those kinds that have one of the tags (or every tag when `matchAll` is true) and every word of `text` in the description or the tags. The assets with the most matching tags come first, then the newest.
- `get` (read): takes `libraryDir` and `id`. It returns the asset, or null when the library does not have it.
- `list-fonts` (read): takes `libraryDir`. It returns each font's asset id, family name, role (`display`, `body`, `hand` or `comic`) and tags.
- `save` (write): takes `libraryDir` and `assets`. Each asset has a `sourcePath` to copy, or a text `content` (for example an SVG) with an `extension`. It returns the saved assets.
- `draw-bubble` (write): takes `kind` (`speech`, `thought`, `shout` or `box`), `width`, `height`, `tail`, `style` and `outFile`. It writes an SVG without text, so the text stays editable in the scene. It returns the path, the size, and `textBox`: where the text fits, as fractions of the image.
- `draw-clipart` (write): takes `kind` (`arrow`, `circle`, `underline`, `sparkle`, `star` or `burst`), `size`, `color`, `outline` and `outFile`.

## The library index

`<libraryDir>/index.json` is a JSON array, and each file is stored in `<libraryDir>/<kind>/<id><extension>`. Each entry has `id`, `kind`, `file` (relative to the library folder), `tags`, `description`, `licenseId`, `attribution`, `source` (`provider`, `generated`, `bundled` or `human`) and `savedAt`. It has `width`, `height`, `pageUrl`, `catalogKey` (for a sticker, the media catalog key of its photo), `generation` (model and prompt), `font` (family and role), `approvedBy` and `runId` when they are known. Tags are stored lowercase without duplicates. An id is made from the kind and the description, with a number added when the id is taken.

Only one process should save assets at a time, because the index is one file.

## Files

- `module.ts`: the module class and its actions.
- `library.ts`: `AssetLibrary`, which reads and writes the index and copies the files.
- `shapes.ts`: `drawBubble` and `drawClipart`, which return SVG text.
- `bundled.ts`: the list of bundled fonts and emoji.
- `sync.ts`: `syncBundledAssets`, which downloads the bundled assets. `scripts/assets-sync.ts` calls it.

## Dependencies

`library.ts` imports `JsonListStore` from `../store.ts` and `LICENSE_IDS` from `../providers/base/licenses.ts`.
