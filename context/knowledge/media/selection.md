---
title: Media selection
description: The rules for choosing photos and videos for a science short, the licence terms of each media source, exact-organism matching, when to use a still image, what makes a good sticker photo, and what to do when no candidate fits.
---

# Media selection

The `media-scout-agent`, the `media-reviewer-agent` and the `storyboard-agent` read this page. It states which media the project may use, what each media source returns, and how to decide whether a photo or video fits a beat. Each rule says whether code enforces it. A claim marked "inferred" was read from code or from a source and was not tested. Related pages: [[video/editing-and-visuals]], [[topics/source-licences]], [[pipeline]].

## Project rules

The channel owner set these rules. They are rules for every agent that picks media.

1. **Every media source must allow commercial use.** The channel is meant to earn money from views.
2. **Media under a non-commercial licence is not used.** This includes CC BY-NC, CC BY-NC-SA and CC BY-NC-ND.
3. **Pexels is not used.** The channel owner dropped it because its API keys are frozen. This reason comes from the owner. No Pexels page was read for this page.

### Whether code enforces them

- **Rule 2 is enforced in code for provider search results.**
  - The licence ids that can be allowed are `cc0`, `public-domain`, `cc-by`, `cc-by-sa`, `pixabay`, `coverr` and `nasa`. `cc-by-nc`, its variants, `cc-by-nd` and `unknown` are not in that list (`src/modules/providers/base/licenses.ts:2`, `src/modules/providers/base/licenses.ts:4`).
  - The video config accepts only licence ids from that list in `media.allowedLicenses` (`src/config/video-config.ts:14`).
  - Every provider search removes a result whose `licenseId` is not in the allowed list (`src/modules/providers/base/BaseMediaProvider.ts:63`, `src/modules/providers/base/BaseMediaProvider.ts:77`). The same check runs on saved results (`src/modules/providers/base/README.md:11`).
  - A licence text that the parser does not understand becomes `unknown`, and `unknown` is never allowed (`src/modules/providers/base/licenses.ts:12`).
- **CC BY-SA is allowed by the rules but not by default.** The default list leaves it out, because an adapted work may have to be shared under the same licence (`src/modules/providers/base/licenses.ts:9`, `src/modules/providers/base/licenses.ts:10`). It is used only when it is added to `media.allowedLicenses`.
- **Rule 3 is enforced by the list of providers.** The names that the code accepts are `inaturalist`, `wikimedia`, `pixabay`, `coverr` and `nasa` (`src/modules/providers/base/types.ts:12`). The config rejects any other provider name (`src/config/video-config.ts:10`).
- **The catalog does not re-check licences. Inferred.** `MediaCatalog.findByOrganism` and `MediaCatalog.findContaining` return saved candidates without looking at `licenseId` (`src/modules/providers/catalog/MediaCatalog.ts:145`, `src/modules/providers/catalog/MediaCatalog.ts:164`), and `searchSubject` adds them without a licence check (`src/mastra/workflows/produce-short/media/search.ts:88`, `src/mastra/workflows/produce-short/media/search.ts:107`). A saved candidate passed the provider filter when it was first found, so this matters only when the allowed list becomes stricter later. Not enforced in code for that case.
- **The scene check is not a second guard by default. Inferred.** When the caller does not pass `allowedLicenses`, the check allows every asset licence id (`src/modules/scenes/module.ts:78`), and that list includes `cc-by-nc` (`src/modules/assets/library.ts:11`). No caller that passes a list was read.
- **A reviewer cannot see a licence problem in the picture.** The media reviewer judges the image, not the licence. Do not treat a "shows" verdict as a licence check.

## Media sources

Each row states what the provider returns and its licence terms. The terms are from the provider's own README in this repository and, where noted, from a terms page that was read.

| Provider | Returns | Licence terms | Source |
|---|---|---|---|
| iNaturalist | Photos of organisms with community-confirmed species names. No video. Searched by `organism`, not by `query`. | CC0 and CC BY photos only. Most iNaturalist photos are CC BY-NC and are not used. Credit is required for CC BY. | `src/modules/providers/inaturalist/README.md:3`, `src/modules/providers/inaturalist/README.md:6`, `src/modules/providers/inaturalist/INaturalistProvider.ts:67` |
| Wikimedia Commons | Videos and photos. | Each file has its own licence, read from `LicenseShortName`. A file with a `Restrictions` value is marked `unknown`, so it is not used. Credit is required for CC BY. | `src/modules/providers/wikimedia/README.md:6`, `src/modules/providers/wikimedia/WikimediaProvider.ts:83` |
| NASA Image and Video Library | Videos and photos about space, Earth and NASA research. | Generally not copyrighted in the United States. Name NASA as the source. An item whose text contains "copyright" or "courtesy" is marked `unknown`. The check can miss items, so check the source page. | `src/modules/providers/nasa/README.md:6`, `src/modules/providers/nasa/README.md:23`, `src/modules/providers/nasa/NasaProvider.ts:8`; terms: https://www.nasa.gov/nasa-brand-center/images-and-media/ |
| Pixabay | General videos and photos. Needs a free API key. | The Pixabay Content License. The README states that commercial use is allowed. The terms page said "You cannot sell or distribute Content (either in digital or physical form) on a Standalone basis", where standalone means no creative effort was applied, and it limits commercial use of content that shows a recognisable trademark, logo or brand. The page extract that was read did not state commercial use in one sentence, so the commercial-use statement is from the README only. | `src/modules/providers/pixabay/README.md:6`; terms: https://pixabay.com/service/license-summary/ |
| Coverr | General videos. No photos. Needs a free API key. | The Coverr licence: "Everything Coverr publishes is free for commercial and personal projects." Credit is not required for downloads from the website. On the free API tier, one "Videos by Coverr" credit is required. Selling or re-uploading the raw files is not allowed, and registering them with YouTube Content ID is not allowed. The provider asks only for videos that are not premium and not AI-generated. | `src/modules/providers/coverr/README.md:6`, `src/modules/providers/coverr/README.md:7`, `src/modules/providers/coverr/CoverrProvider.ts:21`; terms: https://coverr.co/license |

Notes on the table:

- Pixabay and Coverr are skipped when their API key is not set (`src/modules/providers/index.ts:19`, `src/modules/providers/index.ts:20`). Both were tested only with example responses, not with a real key (`src/modules/providers/pixabay/README.md:9`, `src/modules/providers/coverr/README.md:9`).
- Coverr may put a watermark on clips for a key without premium access. The README says to download one clip and look before a published video uses Coverr (`src/modules/providers/coverr/README.md:29`).
- Media with a watermark, a logo or text over the subject is a problem that the media reviewer reports and that does not match (`src/mastra/public/agents/media-reviewer-agent.md`).
- Media smaller than the minimum short edge is removed. The default is 720 pixels (`src/config/video-config.ts:17`).

## Exact organism matching

Many videos are about one named animal or plant. The wrong species is the most common media mistake.

- **A related organism is wrong.** A damselfish is not a clownfish, and a Spanish slug is not a banana slug. Do not select the closest relative. The scout, the reviewer and the code all follow this rule.
- **The scout lists exact names.** For each subject, the scout gives `organism` and `organismNames`: common names, the scientific name and synonyms. If the script names only a group, the list has the group and its genus (`src/mastra/schemas.ts:119`).
- **The reviewer compares the picture, not the source text.** Source text from a stock site is often wrong or too broad. The reviewer looks at the preview first and uses the text as a hint (`src/mastra/workflows/produce-short/media/agent-review.ts:36`).
- **Code compares names after spelling differences are removed.** `organismMatchesNames` ignores case and punctuation, and treats singular, plural and spaced forms ("clown fish", "clownfish") as the same name (`src/modules/providers/catalog/MediaCatalog.ts:75`, `src/modules/providers/catalog/MediaCatalog.ts:80`).
- **Only iNaturalist confirms species names.** Its names are confirmed by the iNaturalist community (`src/modules/providers/inaturalist/README.md:3`). It accepts only exact names, because its API matches parts of names in every language, so "bat" returns butterflies first (`src/modules/providers/inaturalist/README.md:15`). Use the scientific name first for iNaturalist and Wikimedia Commons, and the common name first for stock sites (`src/mastra/public/agents/media-scout-agent.md`).
- **The catalog remembers decisions.** A candidate that a human rejected for an organism, or that a review classified as a different organism with a scientific name, is not offered again for that organism (`src/modules/providers/catalog/MediaCatalog.ts:179`).
- **Stock sites rarely have an exact species. Inferred.** Pixabay gives only tags as a description (`src/modules/providers/pixabay/README.md:25`), and Coverr gives a title and a description. Neither is a confirmed species name. Expect the reviewer to reject most stock results for a named species.

## Still image or video

- **Prefer video only when a video and a still fit the beat equally well.** This is the storyboard rule (`src/mastra/public/agents/storyboard-agent.md`). The search config also lists video first by default (`src/config/video-config.ts:12`, `src/modules/providers/base/BaseMediaProvider.ts:172`).
- **Use a still image when the exact subject matters more than motion.** A still of the right species is better than a video of a related species. For a still, the storyboard agent chooses a motion (`zoom-in`, `zoom-out`, `pan-left` or `pan-right`), and a video has motion `none`.
- **Use a still when no source has video of the subject.** iNaturalist has no video (`src/modules/providers/inaturalist/README.md:3`), and so a rare organism usually has stills only. Inferred.
- **Use a still when the subject must be cut out as a sticker.** Only photos can be cut out (`src/mastra/workflows/produce-short/steps/4b-review-media.ts:234`).
- **No source tested whether a still or a video holds attention better in a Short.** Treat the video preference as a project default, not a result. See [[video/editing-and-visuals]], which states that a picture with words teaches better than words alone, and that no test covers cut rate on short vertical video.

## Sticker photos

A sticker is the subject of a photo, cut out of its background and placed over another picture.

- **Suitable photo.** The whole subject is in the frame, its edges are sharp, and it is clearly separate from the background. The reviewer sets `sticker.suitable` to true only then (`src/mastra/schemas.ts:79`).
- **Not suitable.** Part of the subject is cut off by the frame edge, the edges are blurred, or the subject blends into the background or overlaps other objects (`src/mastra/public/agents/media-reviewer-agent.md`).
- **Photos only.** The reviewer leaves `sticker` out for a video (`src/mastra/schemas.ts:85`).
- **The cut-out has limits.** The engine is Apple Vision. A photo with several subjects keeps only the largest. A cut-out can include an object that touches the subject, such as the mushroom under a slug (`src/modules/stickers/README.md:7`).
- **A person approves every sticker.** A scene that uses a sticker without `approvedBy: 'human'` fails the scene check (`src/modules/scenes/checks.ts:17`). A human mark in the catalog replaces the agent's mark (`src/mastra/workflows/produce-short/steps/6d-stickers.ts:49`).
- **A sticker keeps the licence of its photo** (`src/modules/stickers/README.md:3`). A sticker from a photo that needs credit needs the same credit.

## When no candidate fits

- **The scout does not lower the bar.** When a search finds nothing that matches, the scout plans new queries. It does not accept a related organism.
- **The reviewer reports no match.** When the organism is not sure, the media does not match, and the reason says what the media shows instead (`src/mastra/public/agents/media-reviewer-agent.md`). The reviewer returns one verdict for every candidate, and `matches: false` is a valid verdict (`src/mastra/workflows/produce-short/media/agent-review.ts:12`).
- **The code searches again, then stops.** A subject with fewer matches than its count plus one spare is searched again, up to `maxSearchRounds` rounds (default 2). Then the human review shows what is left (`src/mastra/workflows/produce-short/media/decisions.ts:203`, `src/mastra/workflows/produce-short/steps/4b-review-media.ts:160`, `src/config/video-config.ts:18`).
- **The storyboard agent receives the candidates that the review kept.** The agent review removes a candidate with `matches: false` and keeps the matches. A candidate that got no verdict stays in the list without a review (`src/mastra/workflows/produce-short/steps/4b-review-media.ts:17`, `src/mastra/workflows/produce-short/steps/4b-review-media.ts:135`, `src/mastra/workflows/produce-short/steps/5-create-storyboard.ts:64`). When a subject has fewer candidates than its count, give every subject one shot first. The storyboard review then lists the subject as "short" for the human (`src/mastra/workflows/produce-short/steps/7-review-storyboard.ts:97`, read from code, not run).
- **Never fill a gap with the closest match.** Leave the subject short and let the human reviewer decide. Not enforced in code: the storyboard agent could still choose a wrong candidate that a human approved, so the human review is the last check.

## Open

- No Pexels page was read, so the reason "its API keys are frozen" is the owner's statement only.
- The scene check does not exclude non-commercial licences by default. Whether the caller passes a stricter list was not read.
- The Pixabay terms page extract did not state commercial use in one sentence. A person should read the full page before the first published video that uses Pixabay.
