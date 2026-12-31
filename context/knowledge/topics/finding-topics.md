---
title: Finding topics
description: The data sources the pipeline may use to find topics, each with a confirmed commercial-use licence, its limits and its cost. Sources without confirmed terms are not listed as usable.
---

# Finding topics

The `topic-strategist-agent` and the `research-agent` read this page. Parent page: [[topics]]. Licence detail is on [[topics/source-licences]].

Rule for this page: a source is listed as usable only when a first-party page that states its terms was read, and the terms allow commercial use. A source with no readable terms is not used, even if it looks useful. Terms were read on 2026-12-24 and 2026-12-25 and can change.

## Supply sources (what science is new)

1. **arXiv API.** Descriptive metadata (title, abstract, authors, identifiers) is CC0. Do not store or serve the PDFs or source files. Source: https://info.arxiv.org/help/api/tou.html. The project's source check used one request every three seconds and one connection at a time. Read the arXiv API manual before raising the volume.
2. **OpenAlex.** All records are CC0, and the licence page says commercial use is allowed with no written consent. The API has a free daily budget (the pricing page says $1 of usage a day). Source: https://help.openalex.org/access/pricing/. Use a filter without `search=`, because anonymous search calls returned HTTP 429 in the project's source check.
3. **NASA feeds and APIs.** NASA content is generally not subject to copyright in the United States. Acknowledge NASA as the source, and do not imply endorsement. NASA sometimes uses third-party copyrighted material with permission, so check each image. Source: https://www.nasa.gov/nasa-brand-center/images-and-media/. A registered API key gives 1,000 requests per hour. Source: https://api.nasa.gov/assets/html/authentication.html
4. **Phys.org feed.** Free "for both personal and commercial use on an as-is basis". Keep the credit to Phys.org and do not change headlines or links. The feed holds about one day of items. Source: https://phys.org/feeds/ (the project's source check read this page with a fetch tool. A plain download of the page returns HTTP 403).
5. **Crossref REST API.** No sign-up. "Almost none of the metadata is subject to copyright, and you may use it for any purpose". Some abstracts may be copyrighted. Source: https://www.crossref.org/documentation/retrieve-metadata/rest-api/. The polite pool asks for a contact `mailto`. See "Open questions".
6. **ScienceDaily feed.** Headlines and links only, with attribution. Do not publish full text, do not edit it, do not build a database from it, and do not use its images. Source: https://www.sciencedaily.com/terms.htm

## Demand sources (what people look for)

1. **The channel's own YouTube data.** The YouTube Data API for the channel's own comments and analytics, under the developer policies. Stored authorized data must be deleted or refreshed within 30 calendar days. Scraping is not allowed. Source: https://developers.google.com/youtube/terms/developer-policies. Reads usually cost 1 unit of the 10,000 daily units. Source: https://developers.google.com/youtube/v3/determine_quota_cost
2. **YouTube Studio, Research tab.** Used by hand by the reviewer. It has no API. It shows high-performing videos for a searched topic, with filters for Videos or Shorts and an Outlier Score (traffic well above the channel's average). Source: https://support.google.com/youtube/answer/17232321
3. **YouTube Studio, Trends tab.** Used by hand by the reviewer. It has no API. It shows top searches, breakout videos, "Content gaps for Shorts" and "Audience interest" over 28-day windows. Source: https://support.google.com/youtube/answer/11962757
4. **Wikimedia pageviews and Wikidata.** Wikipedia text is CC BY-SA 4.0. Wikidata structured data is CC0. Use pageviews as a demand signal for an article that already exists, and Wikidata for identifiers and dates. Do not copy Wikipedia text into a script. Limits are new in 2026: anonymous clients get 10 requests per minute, and anonymous bots with a compliant User-Agent get 200 per minute. The Wikidata query service allows 5 parallel queries per IP. Sources: https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits, https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual, https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use and https://www.wikidata.org/wiki/Wikidata:Licensing. Both services ask for contact information in the User-Agent. See "Open questions".
5. **Wikipedia Current events.** Daily entries under "Science and technology". The text is CC BY-SA. Use it to find what happened, then go to a primary source. Source: https://en.wikipedia.org/wiki/Portal:Current_events

## Not used

These were looked at, and are not used because their commercial-use terms are not confirmed, or because the terms forbid it.

- Google Trends. The official API is an alpha program for approved testers, with no stated terms. The "Trending now" RSS address is unofficial and has no terms. Source: https://developers.google.com/search/apis/trends
- PubMed (no commercial terms stated), TikTok Creative Center, Instagram trend pages, Reddit, Hacker News, eBird, GBIF, iNaturalist, Semantic Scholar, bioRxiv, Launch Library 2, NOAA, NIH, Nature News, Science News and Altmetric. A first-party terms page was not read or did not state commercial terms.
- ESA text. Personal non-commercial use only. Source: https://www.esa.int/Services/Terms_and_conditions
- EurekAlert and Quanta. Their terms forbid this use. The project's source check read both terms pages.
- Paid tools (vidIQ, TubeBuddy, Exploding Topics, Glimpse). Their methods are not published.

To add a source to the usable list, read its first-party terms, record the sentence that allows commercial use, and add it to [[topics/source-licences]].

## Open questions

- Contact information. Wikimedia asks for contact details in the User-Agent, and Crossref asks for a `mailto`. The project rule is not to send the owner's email or identity to outside services. The owner decides whether to use a project address, a role address or a project URL. Until then, do not call these two services.
- The README says one upload costs about 1,600 of 10,000 daily units. The quota page says `videos.insert` has its own bucket of 100 calls per day. Test with a real upload before changing the README.
