# Base media provider

Every media source extends `BaseMediaProvider`. The base class does the work that is the same for all sources, so a provider only turns one search into a list of candidates.

## What happens in a search

1. `searchTerm` returns the text to search for. It returns `undefined` when the source cannot help, and then the result is empty.
2. The class searches every kind of media, one kind at a time. Each kind gets an equal share of `limit`, and a share that one kind does not fill goes to the other kinds. Video is first when `preferVideo` is true.
3. It looks for a saved result. A saved result that is new enough is used, and no request is sent.
4. Otherwise it calls the provider's `fetchMedia` and saves every result.
5. It removes media with a license that is not allowed, or with a shorter edge below `minShortSide`. This check also runs on saved results, so a config change applies immediately.

## Saved results

- `SearchCache` writes one JSON file per search to `data/media-cache/<provider>/`.
- `media.cacheTtlHours` sets how long a result is used. The default is 168 hours (7 days).
- `cacheRules` contains a source's own limits, which win over the config. `maxTtlMs` also means that download URLs expire.
- If an update fails, the old result is used, unless its download URLs have expired.
- Errors are never saved. A correct but empty result is saved.

## Licenses

`parseLicense` converts license text to a license id. Text it does not understand becomes `unknown`.

| License id | Allowed |
|---|---|
| `cc0`, `public-domain`, `cc-by`, `pixabay`, `coverr`, `nasa` | Yes |
| `cc-by-sa` | Only when added to `media.allowedLicenses` |
| `cc-by-nc` and its variants, `cc-by-nd`, `unknown` | Never. The config does not accept them. |

## Requests

Each provider sends one request at a time. Status 429, status 5xx and missing responses are tried up to 4 times. If a source asks for a wait longer than 30 seconds, the search fails instead. Error messages leave out the query string, because it can contain an API key.

## Add a provider

1. Add the name to `MediaProviderName` in `types.ts`.
2. Create a folder with `types.ts`, `<Name>Provider.ts`, `index.ts` and `README.md`.
3. Set `name` and `kinds`, and write `fetchMedia`. Return every result with its real `licenseId`. Throw when the source fails.
4. Add the provider to `CREATE` in `../index.ts`.
5. Add a license id to `licenses.ts` if the source has its own license.
