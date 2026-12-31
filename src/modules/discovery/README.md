# Discovery

Reads news feeds and paper search services, and returns the recent items that earlier runs did not see. The `topic-discovery` workflow uses these items to find topics for the backlog. The module only reads. It does not rank items, and it does not change the seen file.

- **Cost:** none. The module calls no model. Each source is one `GET` request that is read-only.
- **Sources:** the list `discovery.sources` in the video config. Each source has an `id`, a `label` and a `kind`.

## Actions

- `collect` (read): takes `sources`, `maxAgeDays` and `seenPath`. It first checks every source against the terms register and throws `SOURCE_TERMS_FAILED` before it reads anything when one source is not allowed (see "Source terms"). It then reads the sources one after another, keeps the items published within `maxAgeDays`, removes the items whose id is in the seen file, removes duplicate links, and returns `{ items, errors }`. The items are newest first, at most 200. A source that fails adds one entry `{ sourceId, message }` to `errors`, and the other sources are still read.
- `seen` (read): takes `seenPath`. It returns `{ count }`, the number of ids in the seen file. A missing file gives 0.

## Source kinds

- `rss`: uses `url`, the address of an RSS or Atom feed.
- `arxiv`: uses `query` as the `search_query` value of the arXiv API, for example `cat:astro-ph.CO`.
- `pubmed`: uses `query` as the `term` of PubMed, for example a search phrase.
- `openalex`: uses `query` as the OpenAlex `filter` value without dates, for example `primary_topic.subfield.id:3103`. The reader adds the date filter itself.

## Source terms

The channel earns money, so every source needs a first-party terms page that allows commercial use. `SOURCE_TERMS` in `source-terms.ts` lists each source whose terms were read, with the page, what it says, and the date it was read. `source-checks.ts` has two checks of the core `Check` type:

- `sourcesHaveCommercialTerms` gives one error for a source that has no entry, whose verdict is `not-allowed`, or whose verdict is `not-confirmed`. It gives one warning for a source with the verdict `allowed-with-limits`.
- `termsRegisterIsComplete` gives one error for a register entry without an https terms page, supporting text or a valid date.

The `collect` action runs the first check and refuses when it finds an error. A source of the kind `pubmed` is refused until its entry changes from `not-confirmed`. `source-checks.test.ts` also checks that the project config passes and that every terms page of the register is cited in `context/knowledge/topics/source-licences.md`. Update the page and the register together.

This check covers the sources that discovery reads. It does not cover media providers (they use `allowedLicenses`) or the claims in the knowledge pages.

## Files

- `data/discovery-seen.json`: the seen file. It is a JSON array of `{ id, seenAt }`. The `topic-discovery` workflow records the ids of ranked items in it. Entries older than 60 days are removed when ids are recorded. The path is an input of each action, so the module does not choose it.
- `module.ts`: the module class and its actions.
- `collect.ts`: `collectItems`, which reads the sources and filters the items.
- `seen.ts`: `SeenItems`, which reads and writes the seen file.
- `types.ts`: `DiscoveryItemSchema` and `DiscoverySourceSchema`.
- `source-terms.ts`: `SOURCE_TERMS`, the register of sources whose terms were read, and `termsFor`.
- `source-checks.ts`: the two core `Check` rules, `assertSourcesAllowed`, and the `DISCOVERY_ERRORS` catalog.
- `item-id.ts`: the link clean-up and the item id.
- `readers/`: one reader for each source kind.

## Dependencies

`seen.ts` imports `JsonListStore` from `../store.ts`.
