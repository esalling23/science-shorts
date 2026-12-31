---
title: Source licences
description: Which topic feeds and data sources are confirmed for commercial use, with the sentence or page that confirms it, for the research agent and the media scout.
---

# Source licences

The `research-agent` and the `media-scout-agent` read this page. Parent page: [[topics]]. The channel earns money, so a source must allow commercial use. Media rules from the project owner: exclude CC BY-NC, and do not use Pexels.

A source is on the allowed list only when a first-party terms page was read and states that commercial use is allowed. This is not legal advice. Anything not on the allowed list is not allowed.

## Allowed

- arXiv metadata: CC0. Do not store the PDFs. Source: https://info.arxiv.org/help/api/tou.html
- OpenAlex: CC0, "commercial use included", no written consent needed. Source: https://help.openalex.org/access/pricing/
- Wikidata structured data: CC0. Source: https://www.wikidata.org/wiki/Wikidata:Licensing
- Wikipedia text: CC BY-SA 4.0. Credit the article and share the result under the same licence. Do not copy text into a script. Source: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use
- Crossref metadata: "almost none of the metadata is subject to copyright, and you may use it for any purpose". Some abstracts may be copyrighted. Source: https://www.crossref.org/documentation/retrieve-metadata/rest-api/
- NASA content: generally not subject to copyright in the United States. Acknowledge NASA, and do not imply endorsement. Third-party material on NASA pages can be copyrighted, so check each image. Source: https://www.nasa.gov/nasa-brand-center/images-and-media/
- Phys.org feed: free for personal and commercial use as-is, with credit, and with headlines and links not altered. Source: https://phys.org/feeds/

## Allowed with limits

- ScienceDaily: headlines and links with attribution. No full text, no edits, no database, no images. Source: https://www.sciencedaily.com/terms.htm
- YouTube Data API: allowed under the developer policies, with limits on how long data is stored. Source: https://developers.google.com/youtube/terms/developer-policies

## Not allowed

- ESA text: personal non-commercial use. "ESA does not grant the right to resell or redistribute." Source: https://www.esa.int/Services/Terms_and_conditions
- EurekAlert: its terms of service forbid reuse beyond personal non-commercial use. Read by the project's source check on 2026-12-24. Source: https://www.eurekalert.org/terms
- Quanta: its terms forbid automated collection and commercial use. Read by the project's source check on 2026-12-24. Source: https://www.quantamagazine.org/terms-conditions/

## Not confirmed, so not allowed

PubMed (the NLM policies page says "NLM does not claim the copyright on the abstracts in PubMed; however, journal publishers or authors may", and does not state commercial terms for the data; source: https://www.ncbi.nlm.nih.gov/home/about/policies/), Reddit, eBird, GBIF, iNaturalist, Semantic Scholar, bioRxiv, Launch Library 2, Google Trends, TikTok Creative Center, Hacker News, NOAA, NIH, Nature News, Science News, Altmetric and the Nobel developer terms. No first-party page with commercial terms was read for these. To move one to the allowed list, read its terms and record the sentence that allows commercial use.

## Default discovery sources

The `discovery.sources` list in `src/video.config.ts:18-27` has Phys.org, NASA news, three arXiv queries and one OpenAlex query. The register in `src/modules/discovery/source-terms.ts` has one entry for each source kind. The `topic-scout-agent` and the `topic-verifier-agent` read this section. Each terms page below was read again on 2026-12-25. Every quote is from that page.

- **Phys.org** (`phys-org`, RSS feed). Commercial use: allowed. The service is "provided at no charge for both personal and commercial use". Credit: required. "Use of RSS and XML content shall include a credit to Phys.org", and "Credit to Phys.org must not be removed". A topic that uses an item names Phys.org. Headlines and links must not be changed. The feed content may not be "altered, modified or appropriated in excess of the limited use outlined above". Terms page: https://phys.org/feeds/
- **NASA news** (`nasa-news`, RSS feed). Commercial use: allowed with a limit. NASA material "generally" is "not subject to copyright in the United States". "NASA should be acknowledged as the source of the material." The use must not "explicitly or implicitly convey NASA's endorsement of commercial goods or services". The page also says that NASA imagery "can be generally used editorially within published works that are not promotional in nature". A short that promotes a product is outside that sentence (inferred). Third-party material on NASA pages needs the permission of its owner: "Those wishing to use copyright protected material of third parties must contact the copyright holder directly." Terms page: https://www.nasa.gov/nasa-brand-center/images-and-media/
- **arXiv** (`arxiv-astro-ph-co`, `arxiv-q-bio-pe`, `arxiv-physics-pop-ph`). Commercial use of metadata: allowed. "You are free to use descriptive metadata about arXiv e-prints under the terms of the Creative Commons Universal (CC0 1.0) Public Domain Declaration." The page does not use the words "commercial use". CC0 gives up the rights of the owner, so commercial use is allowed (inferred). Do not store or serve the PDFs or the source files. Send users to arXiv.org for them. Rate limit: no more than one request every three seconds, on one connection at a time. A paper on arXiv is not peer reviewed, see [[topics/evidence-and-sources]]. Terms page: https://info.arxiv.org/help/api/tou.html
- **OpenAlex** (`openalex-astronomy`). Commercial use: allowed. "Every record is released under a CC0 public-domain license". You may "build products on it and redistribute it, commercially or not", "with no written consent from us". No credit is required by the page. Terms page: https://help.openalex.org/access/pricing/
- **PubMed** (kind `pubmed`, not in the default list). Commercial use: not confirmed. The page says "NLM does not claim the copyright on the abstracts in PubMed; however, journal publishers or authors may." It states no commercial terms for PubMed data. The discovery module refuses a PubMed source until the register entry changes. Use only the title and the link of an item when a person adds PubMed by hand (inferred). Terms page: https://www.ncbi.nlm.nih.gov/home/about/policies/
