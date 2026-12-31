# iNaturalist

Photos of animals, plants and other organisms, with species names confirmed by the iNaturalist community. There is no video.

- **API key:** none
- **Licenses used:** CC0 and CC BY. Most iNaturalist photos are CC BY-NC, which we cannot use.
- **Credit:** required for CC BY
- **Searches by:** `organism`, not `query`. A shot without an organism gets no results.

## Where results come from

1. **Local data**, when it exists and knows the name.
2. **iNaturalist API**, when the local data is missing or has no match. Requests are at least one second apart.

Both accept only exact names, in singular or plural. The API matches parts of names in every language, so a search for "bat" returns butterflies first. When a name matches several groups, the largest group is used: "octopus" includes every species below it.

## Local data

`bun run inat:sync` reads the monthly export from AWS and builds these files in `data/inaturalist/build-<time>/`:

| File | Columns |
|---|---|
| `photos/*.parquet` | `taxon_id`, `photo_id`, `observer_id`, `extension`, `license`, `width`, `height`, `position` |
| `taxa.parquet` | `taxon_id`, `ancestry`, `rank_level`, `scientific_name`, `common_name` |
| `names.parquet` | `taxon_id`, `name` (lowercase), `regional` |
| `observers.parquet` | `observer_id`, `name` |

- It keeps CC0 and CC BY photos of research-grade observations, with a shorter edge of at least 720 pixels.
- `position` is the photo's place in its observation. Photos with position 0 are returned first.
- `ancestry` is the list of parent ids, for example `48460/1/47115`.
- `manifest.json` names the current folder and stores the ETag of each source file. The old files are deleted only after the new files are complete.
- If a build fails after a download, the filtered rows stay in `data/inaturalist/downloads/`. The next build uses them if the export has not changed. A successful build deletes them.
- The build downloads about 35 GB and needs the `unzip` command. Do not run two builds at the same time.
- `produce-short` checks for a new export and logs a message. It never starts a build.

## Known limits

- The export has no ratings, so photo quality varies.
- `common_name` is the oldest English name, which is not always the best known. The monarch butterfly is named "Wanderer". Searches match every English name.

## Files

- `INaturalistProvider.ts`: the provider and the API fallback
- `LocalDataset.ts`: searches the local data with DuckDB
- `buildDataset.ts`: builds the local data
- `names.ts`: singular and plural forms
- `types.ts`: data types

Source documentation: https://github.com/inaturalist/inaturalist-open-data/tree/documentation/Metadata
