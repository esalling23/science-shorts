# Creative practice, trends, and topic-finding for short science video

## 1. Summary

This note covers three questions: what makes a short science video creative and original (A), what a trend is and whether riding one helps (B), and which tools and feeds an automated pipeline can use to find good topics and trends (C). It was written on 2026-12-25. It uses the same source tiers as the earlier notes (tier 1 first-party platform, tier 2 peer-reviewed or institutional, tier 3 named practitioner with first-hand material, tier 4 vendor or anecdotal). Source codes here use the prefix T (T1 to T67). The earlier notes use S1 to S141.

The main results are these. First, all three platforms define originality as the creator's own contribution, and YouTube explicitly allows series and trend-based formats when the perspective is the channel's own (T6, T4, T18, T16). Second, no first-party source gives a trend lifetime, and no peer-reviewed study of TikTok, Shorts or Reels trend duration was found. The only duration evidence is Wikipedia attention decay (about 10 days, search summary only, T47). Third, the evidence on awe, humour and metaphor is mixed: each has one study that supports it and one that complicates it (T40, T41, T43, T44, T45). Fourth, for an automated, commercial-use, accuracy-first pipeline, the safest topic feeds are the ones with open licences: arXiv, OpenAlex, Crossref, NASA, Phys.org, Wikimedia pageviews and Wikidata (T28, T26, T19, T23, T39). Reddit, eBird and the unofficial Google Trends libraries are poor fits (T36, T60, T61). Fifth, the official Google Trends API is still an alpha program that is closed to most applicants (T7). Sixth, the YouTube Studio Trends and Research tabs are the best first-party demand tools, but they have no API (T1, T2). Seventh, the one study of science content on TikTok found most creators rarely cited sources (T42), so source citation is a differentiator that fits the project's values.

How to read the labels: READ means I opened the page or abstract and read the text myself. Search-only means I saw the source only in a search result summary or in another source's citation. A claim from a search-only source is not verified. FOLKLORE marks a claim that is widely repeated but that I could not trace to a primary source.

## 2. Source catalog

Each entry gives the code, the title, the date, the full URL, conflicts of interest, and READ or search-only. "Dated" means the date on the page. Where a page has no date, the entry says so and gives the date I read it (2026-12-25).

### Tier 1: first-party platform and data-provider pages

- T1 — YouTube Help, "Research content & find trends". No date on page. https://support.google.com/youtube/answer/17232321 — Conflict: Google sells ads and wants creators on Studio. READ.
- T2 — YouTube Help, "Explore trends on YouTube". No date on page; mentions a new Studio experience from July 2026. https://support.google.com/youtube/answer/11962757 — Same conflict. READ.
- T3 — YouTube Blog, "Stuck in a rut? 8 ideation strategies", YouTube Team, 2025-08-25. https://blog.youtube/creator-and-artist-stories/8-ideation-strategies-to-spark-your-next-video/ — Same conflict. READ.
- T4 — YouTube Blog, "Five tips to master Shorts", 2025-08-04 (same page as S82). https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/ — Same conflict; the quoted creators have channels to promote. READ.
- T5 — YouTube Culture & Trends hub. No date. https://blog.youtube/culture-and-trends/ — Same conflict. READ. It says nothing about trend duration or how creators should use trends.
- T6 — YouTube Help, "Generic or repetitive content" (the page about inauthentic content), dated July 15, 2025 in the page text. https://support.google.com/youtube/answer/1311392 — Same conflict. READ.
- T7 — Google for Developers, Google Trends API (alpha). No date on page. https://developers.google.com/search/apis/trends — READ.
- T8 — Google Search Central blog, announcement of the Trends API alpha, 2025-07-24. https://developers.google.com/search/blog/2025/07/trends-api — Search-only (seen through search summaries, including one from Search Engine Journal).
- T9 — Google Trends Help, "How Trends data is adjusted". No date. https://support.google.com/trends/answer/4365533 — READ.
- T10 — Google Trends Help, "Trending now". No date. https://support.google.com/trends/answer/3076011 — READ.
- T11 — YouTube Data API, quota cost and getting-started pages. No date. https://developers.google.com/youtube/v3/determine_quota_cost and https://developers.google.com/youtube/v3/getting-started — READ. The two pages agree with each other.
- T12 — YouTube Data API, videos.list reference. No date. https://developers.google.com/youtube/v3/docs/videos/list — READ.
- T13 — YouTube API Services Developer Policies. No date on the content I read. https://developers.google.com/youtube/terms/developer-policies — READ.
- T14 — TikTok Ads Help, "Creative Center". No date. https://ads.tiktok.com/help/article/creative-center — Conflict: it is an advertiser tool. READ.
- T15 — TikTok Ads Help, "How to use trends". No date. https://ads.tiktok.com/help/article/how-to-use-trends — Same conflict. READ.
- T16 — TikTok Community Guidelines, "Integrity and Authenticity", released 2026-08-25, effective 2026-09-24. https://www.tiktok.com/community-guidelines/en/integrity-authenticity/ — READ.
- T17 — TikTok, "Recommendation system" transparency page. No date. https://www.tiktok.com/transparency/en/recommendation-system/ — READ.
- T18 — Instagram, "Original content guidelines". No date. https://creators.instagram.com/original-content-guidelines — READ.
- T19 — MediaWiki, "Wikimedia APIs/Rate limits". Page says the limits are new in 2026 and subject to change. https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits — READ.
- T20 — Wikitech, "Data Platform/Data Lake/Traffic/Pageviews". No date. https://wikitech.wikimedia.org/wiki/Data_Platform/Data_Lake/Traffic/Pageviews — READ.
- T21 — Wikipedia, "Portal:Current events". Live page. https://en.wikipedia.org/wiki/Portal:Current_events — READ (first 100,000 of 203,373 characters).
- T22 — Wikimedia Foundation, Terms of Use. https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use — READ.
- T23 — Wikidata, "Licensing". https://www.wikidata.org/wiki/Wikidata:Licensing — READ.
- T24 — MediaWiki, "Wikidata Query Service/User Manual". https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual — READ.
- T25 — Hacker News API repository. https://github.com/HackerNews/API — READ.
- T26 — NASA Open APIs, authentication page. https://api.nasa.gov/assets/html/authentication.html — READ.
- T27 — The Space Devs, Launch Library 2 page. https://thespacedevs.com/llapi — Conflict: sells higher limits through Patreon. READ. The docs page https://ll.thespacedevs.com/docs/ was also READ and has no terms.
- T28 — Crossref, "REST API" documentation. https://www.crossref.org/documentation/retrieve-metadata/rest-api/ — READ.
- T29 — Crossref, "Deprecated" page. https://www.crossref.org/deprecated/ — READ.
- T30 — Semantic Scholar, API product page. https://www.semanticscholar.org/product/api — READ. The separate API licence agreement was not read.
- T31 — bioRxiv API. https://api.biorxiv.org/ — READ.
- T32 — ScienceDaily, terms and conditions. https://www.sciencedaily.com/terms.htm — READ.
- T33 — ESA, terms and conditions. https://www.esa.int/Services/Terms_and_conditions — READ. The separate image and video terms were not read.
- T34 — NOAA, "Protecting your privacy". https://www.noaa.gov/protecting-your-privacy — READ. This is not a general reuse statement.
- T35 — Nobel Prize, "Prize announcement dates". https://www.nobelprize.org/prizes/about/prize-announcement-dates — Search-only. The Nobel developer terms returned HTTP 403 and were not read.
- T36 — Cornell Lab of Ornithology, eBird API terms of use. https://www.birds.cornell.edu/home/ebird-api-terms-of-use/ — Search-only (page returned HTTP 403).
- T37 — GBIF, terms and data use agreement. https://www.gbif.org/terms — Search-only (page returned HTTP 403). The URL is the standard GBIF terms address; I did not open it successfully.
- T38 — iNaturalist, API recommended practices. https://www.inaturalist.org/pages/api+recommended+practices — Search-only (page returned HTTP 403).
- T39 — Project document, topic-discovery source check, dated 2026-12-24. /Users/eronsalling/Developer/ESTech/science-shorts/docs/superpowers/plans/topic-discovery-run/source-check.md — Written by this project's agents. READ. I did not re-verify its claims.

### Tier 2: peer-reviewed and institutional

- T40 — University of Rochester news release on McPhetres, "awe leads to awareness of knowledge gaps and science interest" (Cognition and Emotion, 2019), release dated 2019-03-06. https://www.rochester.edu/newscenter/does-awe-lead-to-greater-interest-in-science-366192 — Conflict: university press office. READ the release only, not the paper. A preprint exists at psyarxiv.com/fmj7y (not read).
- T41 — Cui, "The awe-some paradox", JCOM 25(04) A02, 2026-06-17. https://jcom.sissa.it/article/id/3474/ — Search-only. I did not read it. The numbers in section 3 come from a search summary.
- T42 — Morais and Fernandes, "Scrolling through science: how accurate is science content on TikTok", JCOM 25(02) A03, 2026-02-11. https://jcom.sissa.it/article/pubid/JCOM_2502_2026_A03/ — READ (abstract page).
- T43 — Reijnierse, Brugman and Droog, "The differential effects of metaphor on comprehensibility and comprehension of environmental concepts", JCOM 24(04) A01, 2025-07-02. https://jcom.sissa.it/article/pubid/JCOM_2404_2025_A01/ — READ.
- T44 — Frank, Cacciatore, Yeo and Su, "Wit meets wisdom", JCOM 24(01) A04, 2025-03-10. https://jcom.sissa.it/article/pubid/JCOM_2401_2025_A04/ — READ. One author, Cacciatore, also wrote S100.
- T45 — Essary, Lu and Cushing, "When government science organizations violate expectations", JCOM 25(04) A04, 2026-07-15. https://jcom.sissa.it/article/pubid/JCOM_2504_2026_A04/ — READ.
- T46 — Muller, Bewes, Sharma and Reimann, "Saying the wrong thing: improving learning with multimedia by including misconceptions", Journal of Computer Assisted Learning, 2008, DOI 10.1111/j.1365-2729.2007.00248.x — Search-only. Conflict: Muller is the creator of Veritasium.
- T47 — "A two-phase model of collective memory decay with a dynamical switching point", Scientific Reports, 2022 (article s41598-022-25840-9, arXiv 2209.07033) — Search-only (the Nature page returned HTTP 503).
- T48 — Schlessinger, Garimella, Jakesch and Eckles, "Effects of Algorithmic Trend Promotion: Evidence from Coordinated Campaigns in Twitter's Trending Topics", ICWSM 2023, arXiv 2304.05382. https://arxiv.org/abs/2304.05382 — READ (abstract only). The platform is Twitter.
- T49 — Dubovi and Tabak, "An empirical analysis of knowledge co-construction in YouTube comments", Computers & Education 156, 103939, 2020-10-01. https://cris.bgu.ac.il/en/publications/an-empirical-analysis-of-knowledge-co-construction-in-youtube-com-2/ — Search-only.
- T50 — University of Sydney news, "The element of truth" about Derek Muller, 2024-11-05. https://sydney.edu.au/news-opinion/news/2024/11/05/the-element-of-truth.html — Conflict: university press office. READ.
- T51 — Landrum and co-authors on awe in science journalism, Science Communication. I did not find a readable copy. — Search-only (survey of 2,088 people, from a summary).
- T52 — Meta-analyses on conceptual change and analogy teaching (Pacaci, J Res Sci Teach 2024; a Turkish analogy meta-analysis; an Educational Psychologist 2013 case-comparison meta-analysis) — Search-only. They are about classroom teaching, not video.

### Tier 3: named practitioners, first-hand

- T53 — Kurzgesagt, "Our video process". No date. https://kurzgesagt.org/youtube/ — Conflict: the channel sells itself. READ.
- T54 — Scientific American, Béchard, interview with Derek Muller, 2025-05-28. https://www.scientificamerican.com/article/how-youtube-star-derek-muller-of-veritasium-is-challenging-scientific/ — READ.
- T55 — Storybench, interview with Joss Fong (Howtown, formerly Vox), 2025-07-28, updated 2026-05-21. https://www.storybench.org/?p=24033 — READ.

Existing first-hand sources from earlier notes are cited by their old codes: S127 (Hank Green, MIT News), S128 (Mark Rober, TED podcast; Rober sells products), S129 (Qualls, Physics Today).

### Tier 4: vendor and anecdotal

- T56 — vidIQ pricing page, titled "(2026)", promotion ends January 19 with no year. https://vidiq.com/pricing/ — Conflict: vendor. READ.
- T57 — TubeBuddy pricing page, no date; newest dated item on the page is from November 2026. https://www.tubebuddy.com/pricing — Conflict: vendor. READ.
- T58 — Exploding Topics pricing page. https://explodingtopics.com/pricing — Conflict: vendor. READ.
- T59 — Glimpse pricing page. https://meetglimpse.com/pricing/ — Conflict: vendor. READ.
- T60 — Reddit API terms and pricing, from secondary sources only (cpomagazine, activepieces, apiserpent and similar). Several of these vendors sell Reddit data or alternatives. Search-only. The Reddit pages themselves failed to load (HTTP 403 or unable to fetch).
- T61 — Blog posts that say pytrends is dead (apiserpent.com, scrapebadger.com, scrapfly, dev.to). Each vendor sells a replacement. Search-only.
- T62 — Apify listings for the Google Trends RSS feed URL. Vendor. Search-only.
- T63 — Instagram "trending audio" blog posts (Buffer, Later, Metricool, SocialPilot and others). Vendors. Search-only. No first-party Instagram page on trending audio or topics was found.
- T64 — TikTok trend-lifecycle blog posts (Shopify, Metricool). Vendors. Search-only.
- T65 — Secondary pages about Veritasium's method (WIRED, creator handbooks, AI-generated summary sites). Search-only. Do not quote them as Muller's words.
- T66 — iNaturalist forum thread on HTTP 429 at 60 calls per minute, posts from May 2025, written by users and not staff. https://forum.inaturalist.org/t/429-error-from-observations-histogram-api-when-calling-at-60-calls-minute/64709 — READ.
- T67 — My own test on 2026-12-25: a `curl -I` request to the NASA APOD endpoint with DEMO_KEY returned HTTP 503 and the header `x-ratelimit-limit: 10`. This differs from the 30 requests per hour per IP in T26. It is one observation and is unexplained.

Counts by tier:

- Tier 1: 38 sources (33 READ, 5 search-only), plus 1 internal project document (T39, READ).
- Tier 2: 13 sources (7 READ, 6 search-only).
- Tier 3: 3 sources (3 READ).
- Tier 4: 12 entries (5 READ, 6 search-only, 1 own observation).
- Total: 67 entries.

## 3. Findings

### A. Creative best practices

A1. All three platforms define originality as the creator's own contribution, and none of them uses a single shared wording.

- YouTube lists as not allowed: similar or repetitive content with low educational value, image slideshows or templated storylines with minimal narrative or commentary, and AI content made from generic templates that gives an impression of mass production (T6).
- YouTube lists as allowed: the same intro and outro when the bulk of the content is different, and a series that follows a set of characters across episodes (T6).
- YouTube also lists as original: content that "showcases your authentic perspective when building on a popular video format or theme" (T6). The page does not use the phrase "own voice". That phrase comes from a TeamYouTube post already recorded as S78.
- Instagram says original content is work that "you wholly created or reflects your unique perspective", and that a material edit of third-party content can qualify when the creator adds something (T18). Instagram's page does not contain the phrases "your own voice" or "distinct point of view". The existing page publishing/platform-policies.md may attribute those words to Instagram; check this (see section 6).
- TikTok says content is ineligible for the For You feed "if it includes unoriginal or reused material without anything new" (T16). The same guidelines say to post only content you created or have the right to share (T16).
- TikTok's recommendation page says a similarity check swaps out overly similar consecutive videos "to ensure a greater variety" (T17). This is the only first-party evidence that a very repetitive series can be penalised in ranking on any platform.

A2. A recurring format is allowed, so a series is not the risk. The risk is a format in which only the topic changes. The YouTube text separates a series of episodes (allowed) from "minimal variation across videos" (not allowed) (T6). The practical test, inferred from the text, is whether a viewer can see a different argument, finding or visual idea in each video, not only a different noun.

A3. Practitioners with first-hand material describe a process that produces variation through research and checking, not through format changes.

- Kurzgesagt says each video is researched from books and primary sources, checked with experts, supported by a sourcesheet "to prove our claims", written in about a dozen drafts, and illustrated after "choosing visual metaphors for each scene" (T53). The page gives no team size, production time or topic-selection method.
- Joss Fong says her team chooses stories "based on our own interests, demand from our audience, and topics we feel are culturally relevant", and focuses on methods "rather than just the characters or the outcomes" (T55). The interview does not address templating directly.
- Derek Muller says that a demonstration without a prediction teaches about as much as no demonstration, and that "some level of discomfort seems to be essential" (T54). He also says it matters to think about the misconceptions viewers bring (T50). The 2008 study he co-authored found that videos that engaged misconceptions produced more learning, with the largest gain for students with the least prior knowledge (T46, search-only, 364 physics students). Muller is the author of both the study and the channel, so the conflict of interest is direct.
- I found no usable first-hand material for SciShow, Be Smart, Stand-up Maths, Sabine Hossenfelder, Dr. Karan Rajan or Nick Zetta. No interview was found for Nick Zetta at all. Hank Green and Mark Rober are covered in S127 and S128. This is a gap, not a finding.

A4. Awe and curiosity have supporting evidence with limits.

- McPhetres reports four studies (n = 366, 90, 850 and 209) in which awe, produced by a nature video or a virtual-reality aurora, increased awareness of knowledge gaps and then interest in science, for example 68% of undergraduates choosing a science-museum ticket (T40). The mediation is correlational and the release gives no statistics. Participants were online or student samples.
- Cui (JCOM 2026, N = 356, Falcon Heavy launch) is reported to find that a rich audio-visual presentation evokes more awe, that awe increases reflection (which helps information-seeking) but lowers self-efficacy (which suppresses it), and that the net effect on information-seeking is null (T41, search-only). If this summary is correct, it disagrees with T40 on the net effect. I cannot say more until the paper is read.
- A national survey of 2,088 people is reported to find that awe-inducing science articles produced more awe (T51, search-only).
- Inference: awe is a reasonable creative goal, but the evidence does not show it makes viewers learn more.

A5. Metaphor and analogy: the one experiment I read found no gain in comprehension.

- Reijnierse and colleagues (n = 510, UK adults) found that single-domain metaphors slightly raised perceived comprehensibility and perceived comprehension, but did not change actual comprehension measured by fill-in-the-blank. The authors warn communicators "not to overdo it, nor to overestimate its effectiveness" (T43).
- Meta-analyses on analogy teaching report positive effects in classrooms (for example g = 1.029 on achievement in one Turkish meta-analysis) but I saw only search summaries, and analogies can themselves create misconceptions (T52, search-only).
- I found no study of visual metaphors in video. This is a gap.
- Kurzgesagt's own page treats visual metaphor as a normal step (T53), but that is a description of practice, not evidence that it teaches.

A6. Humour: two peer-reviewed studies disagree, and the difference is the tone people expect.

- Frank and colleagues (N = 6,652, US online panel) found that anthropomorphism plus satire produced the most mirth, and that mirth predicted the likability and perceived legitimacy of a scientist. They also warn of "potential backfire effects" and tested only a fictional scientist with mild satire (T44).
- Essary and colleagues (N = 798 US adults) found that humour from a government science organisation had a significant negative total effect on perceptions of trustworthiness and expertise, through violated expectations, with no effect on likability (T45). They advise avoiding abrupt tone shifts.
- Earlier notes already hold S118 (a humour dissertation) and S110.
- Inference: humour works when the audience expects it from this source and when the video is perceived as funny. For a new channel with no expectations yet, set the tone in the first seconds and keep it, and do not switch from serious to joking inside one video.

A7. Accuracy is the open differentiator on short video.

- Morais and Fernandes coded the last 10 videos of 21 English-language science creators on TikTok (260,000 to 10.7 million followers, collected 2025-06-01 to 2025-06-09). Most creators showed limited adherence to scientific principles, most statements had no visible evidence, most videos cited no verifiable source, and images and data were rarely credited (T42). They recommend sources in the description or pinned comment and credit for third-party material. Limits: a short collection window, English only, a 10-video cap, and no formal inter-coder reliability test (T42).
- This supports the project's value order (accurate first) as a way to stand out, not only as a constraint. It is one study of one platform.

A8. Folklore to avoid.

- "The first 1.6 seconds decide everything" and "Hook-Retain-Reward" remain unverified (S134 to S137).
- Do not cite T65 pages for a Veritasium formula such as "misconception, question, explanation". No primary source states it.

### B. Trends

B1. First-party statements on trends.

- YouTube: "Use Trends as a Tool, Not a Crutch" and "Original ideas have a longer shelf life" (T4). "Trends offer a built-in audience, but it's crucial to adapt them to your unique voice" (T3). T3 also says "Your community is your best source of inspiration" and recommends YouTube search auto-suggest and Google "People Also Ask" as direct indicators of audience curiosity.
- YouTube Studio defines tools, not trend lifetimes. The Trends tab uses 28-day windows for top searches, breakout videos, and content gaps (T2). "Audience interest" counts videos watched more than 1,000 times per week over 28 days (T2). I found no YouTube page that says how long a trend lasts.
- TikTok: Creative Center shows trending hashtags by industry and time frame, with a trendline, related videos, regional popularity and related hashtags (T15). The page does not define "trending" or say how long a trend lasts. TikTok's recommendation page lists "the time the video was posted" as a signal and does not mention trends (T17).
- Instagram: no first-party page on trending audio or topics was found. Vendor posts describe a "Reels Trends" menu in the professional dashboard (T63, search-only).

B2. Does riding a trend help? There is no direct evidence for science Shorts.

- The only peer-reviewed evidence I read is from Twitter: being featured in Trending Topics gave a "statistically significant, but modest" return for a hashtag, and helped less-established users reach people outside their network (T48, abstract only). It cannot be applied to TikTok or Shorts without a further assumption.
- No peer-reviewed study of trend duration on TikTok, Shorts or Reels was found. Theses on TikTok news content exist but are not peer-reviewed and I saw only summaries.
- Attention to news events on Wikipedia is reported to decay exponentially for about 10 to 11 days after the peak and then follow a power law, with wide variation between events (T47, search-only). Inference: a news-hook video should be published within days, and a pipeline with a multi-day human review stage will often miss the window.
- The earlier claim that Shorts favour fresh content has no first-party number behind it (see metrics.md, which already marks the 28 to 30 day claim as unconfirmed). I found nothing that confirms it.
- Evergreen versus trending demand: I found no study. YouTube says original ideas last longer (T4). That is a platform statement, not a measurement.

B3. Trend-chasing carries accuracy risk, and the only measurement I found says the baseline is already poor (T42). Inference: a trend gives a topic and a timing, never a set of facts. Every claim in a trend-driven video must still come from the research-agent's primary sources.

B4. News hooks and calendars for science.

- Science has fixed calendar events the pipeline can plan for: Nobel announcements run in early October (the 2026 announcements were 5 to 12 October, T35, search-only), launches are listed in Launch Library 2 (T27), and sky events are listed by NASA and astronomy calendars (not read; see C).
- First-hand evidence on how science channels plan around events was not found, apart from Fong's "topics we feel are culturally relevant" (T55). This is an open question.

### C. Finding trends and topics for an automated pipeline

Each entry gives what the source provides, the official access route, the terms I read, cost, and limits. "Not read" means the page failed to load or I did not open it.

C-demand. Tools that show what people look for.

- YouTube Studio, Research tab (T1).
  - Gives: high-performing videos for a searched topic, with filters for Videos or Shorts, views, an Outlier Score (traffic well above the channel's average), upload date, duration, and "Watched by my viewers". Ask Studio uses the same search.
  - Access: desktop Studio only. I found no API.
  - Cost: free. Limits: the page does not say which languages are supported. A search summary says the Inspiration tab is being phased out from August 2026 and is English-only (not read).
- YouTube Studio, Analytics Trends tab (T2).
  - Gives: top searches, breakout videos, recent videos, Content gaps for Shorts, Audience interest. Content gaps appear when viewers cannot find quality results, an exact match, or up-to-date videos. "You can use content gaps as inspiration to create content that doesn't exist or could be improved."
  - Access: Studio only. No API. Insights are limited by country, language and device.
  - Cost: free. Limit: 28-day windows.
- YouTube Data API (T11, T12, T13).
  - Gives: `videos.list` with `chart=mostPopular`, optional `videoCategoryId` (default 0, no restriction), `regionCode` (default US), `maxResults` 1 to 50. I confirmed `mostPopular` is the only chart value (T12). I did not confirm that category 28 means Science & Technology on a first-party page; check this before use.
  - Cost and limits: the default is 10,000 units per day for most endpoints, and separate buckets of 100 `search.list` calls per day and 100 `videos.insert` calls per day (T11). Reads usually cost 1 unit. Extra quota is requested through a form.
  - Terms: stored Authorized Data must be deleted or refreshed within 30 calendar days. Non-authorised statistics must not be stored longer than 30 days. Scraping is not allowed. API data may not be used "to gain insights into YouTube's usage, revenue, or any other aspects of YouTube's business" (T13). Inference: a daily refresh of `mostPopular` for topic ideas is allowed in practice, but a long-term database of other channels' statistics is not.
- Google Trends.
  - Official API: alpha, applications for testers only, rolling 5-year window, daily to yearly aggregation, no terms, quotas or pricing stated (T7). The announcement said the alpha does not include Trending Now (T8, search-only). I found no evidence of a general release in 2026.
  - Data: "a largely unfiltered sample of actual search requests", normalised to 0 to 100 as a share of searches (T9).
  - Trending now: refreshes about every ten minutes, shows queries tied to news stories, and can be exported to Google Sheets, CSV or an RSS feed (T10). A feed URL of the form `https://trends.google.com/trending/rss?geo=US` is reported by third-party listings, with about 10 items per country and no history (T62, search-only). I did not test it, and I did not read terms for it.
  - pytrends: the repository is archived and read-only (reported April 2025), its README says it is not an official API, and one blog reports that trending-search calls returned 404 in a 2026-09 test (T61, search-only, vendors with replacements to sell).
- TikTok Creative Center (T14, T15).
  - Gives: a free public site with trending hashtags, top ads and per-hashtag analytics, no login required.
  - Access: no official API found. The pages I read contain no data-use or automation terms. A search summary says TikTok One terms bar automated scripts against commercial products, and an archived consumer terms copy limits use to private non-commercial purposes (search-only). Inference: do not automate it without written permission.
  - Songs, creators and keyword insights were not confirmed on a first-party page I read.
- Instagram. No official trends API or first-party trends page found (T63, search-only). Instagram Graph API was not researched.
- Commercial tools (all vendor pages, T56 to T59).
  - vidIQ: Free plan with 150 AI credits per month, niche trend insights and content ideas. Boost lists $19 per month ($199 per year) and MAX $49 per month ($468 per year) before promotions. No API is mentioned. An MCP connection for AI assistants is available on every plan and spends credits (T56). Method is not described.
  - TubeBuddy: Pro $12.00 per month billed $144 per year, Legend $26.39 per month billed $316.68 per year, Enterprise custom. Keyword Explorer is in all paid plans. No API is mentioned (T57).
  - Exploding Topics: $39, $99 and $249 per month. Method: algorithm flags candidates and analysts review them. CSV export from the $99 plan. No API is mentioned (T58). The product is oriented to business and product trends.
  - Glimpse: pricing is not shown. Lists a Google Trends API and MCP server as products, absolute search volume and forecasts with a claimed "95%+ backtested accuracy" that I could not check (T59).
  - None of the four was tested. All four are sold by companies that gain from the conclusions they present.
- Wikipedia pageviews (T19, T20, T22).
  - Gives: per-article views per hour since May 2015, via the pageviews API. Bot filtering can change past figures.
  - Terms: text is CC BY-SA 4.0 (T22). Statistics are not described as separately licensed on the page I read, but "additional terms may apply" (T20).
  - Limits (new in 2026, subject to change): anonymous 10 requests per minute by IP; anonymous bots with a compliant User-Agent 200 per minute (T19). The User-Agent must include contact information. This conflicts with the project rule not to send the user's email to outside services. A project URL or a role-based address would be needed; the project must decide (see section 6).
  - Use: a demand signal for an article that already exists. It does not give facts for the script.
- Wikipedia Current events (T21): daily entries sorted by headings including "Science and technology". I saw no feed or licence on the portal page. Text is CC BY-SA under T22.
- Wikidata (T23, T24): structured data in the main namespaces is CC0. The public query service limits a query to 60 seconds, gives each client 60 seconds of processing time per 60 seconds, allows 30 error queries per minute and no more than 5 parallel queries per IP, and requires a descriptive User-Agent (T24). The page says v1 may degrade from February 2027 and v2 is available. Use: entity identifiers, dates and anniversaries.
- Hacker News API (T25): top, new and best stories (up to 500), ask, show and job stories (up to 200). "There is currently no rate limit." No authentication. No data terms stated. The audience skews to technology, so it is weak for biology or ecology.
- Reddit: first-party pages did not load. Secondary sources say free access is limited to approved non-commercial use at about 100 queries per minute per OAuth client, commercial use needs written approval, and new access requests were reported stopped around 2026-10-31 (T60, search-only; one source says 60 per minute). Inference: not suitable for a commercial pipeline without a contract.

C-supply. Feeds that show what science is new.

- arXiv, OpenAlex, PubMed, Phys.org, NASA, EurekAlert, Quanta: the project's own source check (T39) records that arXiv metadata is CC0 with at most one request per 3 seconds and no PDFs; OpenAlex is CC0 with anonymous `search=` calls rate-limited; PubMed is rate-limited and abstracts may be copyrighted, so use titles and links; Phys.org's feed is free for commercial use with credit and holds about one day of items; NASA's feed is usable with credit and no endorsement implied; EurekAlert has no working feed and its terms forbid reuse beyond personal non-commercial use; Quanta forbids automated collection. I did not re-verify these on 2026-12-25.
- Crossref REST API (T28): "No sign-up is required", "almost none of the metadata is subject to copyright, and you may use it for any purpose". A polite pool uses a `mailto` parameter, which is another contact-identity question. Some abstracts may be copyrighted. The Crossref Event Data public API was sunset on 2026-04-23 (T29), so it cannot give attention data.
- Semantic Scholar (T30): most endpoints work without a key in a shared pool; a key starts at 1 request per second. The licence agreement was not read, so commercial use is unconfirmed.
- bioRxiv API (T31): date-range and recent-post queries, 30 papers per call. The licence is returned per paper and varies, so a pipeline must check the licence before reusing any text. Preprints are not peer-reviewed, which matters for accuracy.
- ScienceDaily (T32): RSS feeds are free for commercial and non-commercial use if you attribute, do not publish full text, do not edit, and do not keep more than the normal feed amount (about 40 headlines). Building a database from the content is prohibited without consent. Images are personal use only. Inference: headlines and links are fine; do not copy text or images.
- ESA (T33): personal non-commercial use, and "ESA does not grant the right to resell or redistribute". Do not use ESA text commercially without checking the separate image terms.
- NOAA (T34): the page I read is a privacy page, not a reuse licence. Reuse terms for NOAA text and images are unconfirmed.
- NASA APIs (T26): a registered key gives 1,000 requests per hour; DEMO_KEY gives 30 per hour and 50 per day per IP. My own test returned `x-ratelimit-limit: 10` (T67), so use a registered key.
- Launch Library 2 (T27): "The whole database is open to everyone, for free", 15 requests per hour without a key, higher limits for Patreon supporters. Commercial-use and attribution terms are not stated on the page.
- iNaturalist (T38, T66): user reports of HTTP 429 at about 60 calls per minute, and a search summary of heavy-download limits (more than 5 GB of media per hour or 24 GB per day). The first-party practices page was not read. Photo licences differ per observation, and only commercial-use licences may be used here (project memory: commercial use required).
- GBIF (T37): reported per-dataset licences of CC0, CC BY or CC BY-NC. Not read. A pipeline must filter by licence.
- eBird (T36): reported non-commercial use only, with prior written permission for commercial use. Not read. Inference: do not use.
- Nobel Prize (T35): announcement dates in early October each year. The developer terms were not read.
- Altmetric, in-the-sky.org, national science days, Nature News and Science News reuse terms, NIH reuse terms: not researched or the page failed to load (section 6).

C-ranking. Sources I judge best for an automated, commercial-use, accuracy-first pipeline. This ranking is inferred from the terms I read and is not a tested result.

1. arXiv API (CC0, already used; T39).
2. OpenAlex (CC0, already used; T39).
3. NASA RSS and keyed APIs (credit NASA; 1,000 per hour with a key; T26, T39).
4. Phys.org RSS (commercial use with credit, already used; T39). Use ScienceDaily headlines only as links, not text (T32).
5. Crossref REST API (any purpose; decide the `mailto` question first; T28).
6. Wikimedia pageviews and Wikidata as demand and date signals (CC BY-SA for text, CC0 for Wikidata; decide the User-Agent contact question first; T19, T22, T23).
7. The channel's own data: YouTube Data API for its own comments and analytics, and manual use of the Studio Trends and Research tabs by the reviewer (T1, T2, T11, T13).
8. Google Trends Trending Now through the manual export (T10), with the RSS URL treated as unverified until its terms are read (T62). Launch Library 2 for the launch calendar once its terms are confirmed (T27).

Not recommended without further checks: Reddit (T60), eBird (T36), TikTok Creative Center automation (T14), pytrends (T61), Crossref Event Data (T29), ESA text (T33), EurekAlert and Quanta (T39).

C-judging. How to decide whether a topic is worth making.

- First-party signals: the Trends tab (audience interest, content gaps) and the Research tab (outlier score) show demand and missing supply for the channel's own audience and language (T1, T2). The Studio pages do not give a numeric rule for a good topic.
- Demand against supply: a content gap is, in YouTube's words, a topic where viewers cannot find quality, exact or up-to-date results (T2). Inference: a topic with high audience interest and a content gap is a stronger candidate than a topic with high interest and many strong videos. The project's own uniqueness test ("the angle is not the first thing a search returns", scripts.md) matches this idea.
- Search-volume against supply analysis methods: no first-party or peer-reviewed method found. Vendor tools claim to do it (T56 to T59) but their methods are not shown. Open.
- Comment mining: YouTube says "Your community is your best source of inspiration" and suggests Part 2 videos and sub-topic follow-ups (T3). The one academic paper I found coded about 1,500 comments on science-learning channels and reports that comments can reach argumentative knowledge construction (T49, search-only, sample size from a secondary summary). I found no evidence on whether comment mining improves video performance. Inference: treat comments as a source of questions and misconceptions to check, not as a ranking of demand. The YouTube policy limits for stored data apply (T13).

## 4. How this applies to a science short

- Accurate first. Trends and awe are inputs to angle and timing only. The one platform study of science creators found sources are rarely cited (T42), so a visible source line in each video is a differentiator. A trend-driven or news-hook topic still goes through the same research, script review and human review as any other.
- Informative. Do not rely on a metaphor or a funny tone to teach. In the experiment I read, metaphor changed perceived comprehension but not actual comprehension (T43), and humour helps or hurts depending on expectation (T44, T45). Use a prediction or a misconception as the structure of a hook, because that is what Muller, the one practitioner with first-hand material on teaching video, describes (T54, T50), and note the conflict of interest in the 2008 study (T46).
- Unique. A series is allowed by YouTube if each episode has its own argument or finding (T6). The risk is minimal variation across videos (T6) and consecutive near-duplicates in TikTok ranking (T17). Build variety into the scene design (different visual idea, different structure), not only into the topic.
- Fun and creative. Keep one tone from the first seconds to the end. The sticker-cutout style already risks reading as condescending (S100), so test tone with the human reviewer.
- Timing. News hooks fade in about 10 days if Wikipedia attention is a guide (T47, search-only). Plan anniversaries and scheduled events (launches, Nobel dates, solstices and eclipses) in advance, so review finishes before the event. Evergreen topics have no deadline.
- Automation limits. Keep a human on trend choice. No first-party tool offers an automated, commercial-use trend feed for Shorts, and the closest official one (Google Trends API) is a closed alpha (T7).

## 5. Proposed knowledge pages

These are proposals only. The existing pages were not edited. Only topic-strategist-agent and script-reviewer-agent can write pages, so a human or one of those agents would create them.

- `topics/finding-topics.md` — The C-supply sources, their licences and rate limits, and the ranked list. Read by: topic-strategist-agent, research-agent. Sources: T7, T10, T11, T13, T19, T23, T24, T26, T28, T32, T39.
- `topics/trends.md` — What a trend is on each platform, the lack of duration evidence, the news-hook timing rule, and the rule that a trend gives a topic and timing but never facts. Read by: topic-strategist-agent. Sources: T2, T3, T4, T15, T17, T47, T48.
- `topics/judging-a-topic.md` — Demand against supply, content gaps, comment mining as a source of questions. Read by: topic-strategist-agent. Sources: T1, T2, T3, T49, T13.
- `scripts/creative.md` — Originality tests, series versus template, prediction and misconception hooks, tone consistency, metaphor and humour limits, source citation as a differentiator. Read by: scriptwriter-agent, script-reviewer-agent, storyboard-agent. Sources: T6, T17, T18, T16, T40, T43, T44, T45, T42, T53, T54, T55.
- `video/scene-variety.md` — How to vary scene structure across a series without becoming a template. Read by: storyboard-agent, media-scout-agent (for visual variety only). Sources: T6, T17, T53. Thin evidence; mark as hypothesis.
- `sources/licences.md` — A one-table-free list of which feeds and media sources allow commercial use. Read by: media-scout-agent, research-agent. Sources: T22, T23, T26, T28, T32, T33, T36, T37, T39, T66.

## 6. Conflicts with existing pages and open questions

Conflicts with existing files (not changed):

- /Users/eronsalling/Developer/ESTech/science-shorts/README.md — says one upload costs about 1,600 of 10,000 daily units. The quota pages (T11) say `videos.insert` has its own bucket of 100 calls per day at cost 1 per call. Verify with a real upload before changing the README.
- /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/platform-policies.md — add the TikTok rule on unoriginal or reused material (T16, effective 2026-09-24) and the YouTube allowed-list wording on series and on "authentic perspective when building on a popular video format or theme" (T6). Check whether any Instagram sentence uses "own voice" or "distinct point of view", because the Instagram page I read does not (T18).
- /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/metrics.md and /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/scripts.md — no first-party number supports a fixed recency window for Shorts. Keep it a hypothesis.
- /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/editing-and-visuals.md — metaphor did not raise actual comprehension in the one experiment I read (T43). Treat a visual metaphor scene as something to check for accuracy, not as proof of teaching.
- /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/scripts/hooks.md — prediction-before-reveal and misconception-first hooks (T54, T50) could be added. The awe-to-knowledge-gap link (T40) supports gap-based hooks but is correlational.
- Project discovery sources (T39 and `src/video.config.ts`) — ScienceDaily is not configured. If added, follow T32 (headlines and links only, no database of content). ESA text is non-commercial (T33).

Open questions:

- Who decides the contact address in the User-Agent for Wikimedia and the `mailto` for Crossref? Both ask for contact information, and the project rule is not to send the user's identity to outside services (T19, T28).
- Is the Google Trends Trending Now RSS feed allowed for automated commercial use? I found no terms (T10, T62).
- Does the Launch Library 2 free tier allow commercial use? The page is silent (T27).
- Does category 28 mean Science & Technology in `videos.list`? Not confirmed on a first-party page (T12).
- What are the reuse terms of Nature News, Science News, NIH, NOAA text and images, in-the-sky.org, and NASA's sky calendar? Not researched or failed to load.
- What does Altmetric offer, and on what terms? Not researched.
- Does mining the channel's own comments improve topic quality? No evidence found (T49 is about learning in comments, not performance).
- How long do trends last on TikTok, Shorts and Reels? No first-party or peer-reviewed answer found.
- Is the net effect of awe on information-seeking null (T41) or positive (T40)? Read the Cui paper to decide.
- How do SciShow, Be Smart, Stand-up Maths, Sabine Hossenfelder, Dr. Karan Rajan and Nick Zetta pick topics and avoid templating? No first-hand material found.
- Do visual metaphors in video help comprehension? No study found.
- Is `commentThreads.list` quota 1 unit per call? The quota page says reads usually cost 1 unit (T11), but I did not check that endpoint specifically.
