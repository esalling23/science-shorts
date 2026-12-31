# Platform sources, second pass: first-party guidance for short-form science video

Research date: 2026-12-24. This file extends `/Users/eronsalling/Developer/ESTech/science-shorts/docs/research/short-form-video-guidance.md` (the "first pass"). It does not change that file.

## 1. Summary

This pass read first-party YouTube, TikTok and Instagram material that the first pass had only cited or had not opened. The largest new facts are these. From 2027-02-01 YouTube pays the Shorts Creator Pool only to channels with at least 10 million qualified Shorts views in 90 days, and new channels that enter the YouTube Partner Program (YPP) through Shorts need 20 million qualified Shorts views in 90 days instead of 10 million [S70, S71]. In October 2026 YouTube said its Shorts recommendation system reduces the reach of re-uploaded content and favors original content [S78, S79]. YouTube's monetization policy now has three parts, and the third part denies monetization to channels that use AI-generated personas presenting as human experts on health, legal, finance or political advice [S73, S77]. YouTube staff gave concrete examples of "mass-produced" content, and said the rule applies "regardless of how the content was made" [S74, S75]. YouTube's Shorts product lead said in 2023 that grabbing viewers "in the first few seconds tends to be important", that no ideal length exists, and that thumbnails are rarely seen [S80]. TikTok now publishes a current recommendation-system page and requires labels on realistic AI-generated content [S90, S91]. Instagram's own pages give no numeric threshold for "original" content [S98, S99]. No official pixel values for organic safe zones exist on any of the three platforms; only ad-spec diagrams and downloads exist [S95, S96]. Several items stay unverified, mainly TikTok's current maximum length, TikTok's current Creator Rewards rules at the source, and Instagram music licensing.

Method notes. Many TikTok and YouTube pages need JavaScript, and the fetch tool returned only page titles for them. Four methods recovered text. First, YouTube watch pages and YouTube Community threads were fetched with `curl` and the text was extracted from the page's embedded data. Second, YouTube video transcripts were downloaded with `yt-dlp` as auto-generated English captions, so they can contain recognition errors. Third, the Instagram post by Adam Mosseri was fetched with a link-preview user agent, which returns the post text. Fourth, TikTok pages on the Newsroom, Transparency Center and ads.tiktok.com host load normally. `web.archive.org` is blocked in this environment. "Read" below means the page text or transcript was read. Where the text came from a summary produced by the fetch tool, that is stated.

Tier definitions follow the first pass: Tier 1 first-party; Tier 2 institutional research; Tier 3 named practitioners; Tier 4 anecdotal or vendor material. This pass found no Tier 2 or Tier 3 sources.

## 2. New source catalog

Codes start at S70. The first-pass codes S1 to S63 are cited by their original codes.

### Tier 1: first-party pages, read directly

- [S70] "YouTube Partner Program updates starting February 1, 2027" (the page title as read may differ slightly; the page is the "updates" page linked from S71). YouTube Help Center. No date shown; footer year 2026. https://support.google.com/youtube/answer/12843009. Topics: Shorts Creator Pool, new entry thresholds, channel active requirements, Shorts incentives. Conflict of interest: none for rules. Read (through the fetch tool's summary of the full page).
- [S71] "YouTube Partner Program overview and eligibility". YouTube Help Center. No date shown. https://support.google.com/youtube/answer/72851. Topics: current entry paths, reviews. Same page as first-pass S11, now read in full. Read.
- [S72] "YouTube Shorts monetization policies". YouTube Help Center. No date shown. https://support.google.com/youtube/answer/12504220. Topics: Creator Pool split, music revenue, ineligible views, Shorts over 1 minute. Read.
- [S73] "YouTube channel monetization policies". YouTube Help Center. Update date listed: 2025-07-15. https://support.google.com/youtube/answer/1311392. Topics: inauthentic content, AI personas, reused content. Same page as first-pass S10. Read through the fetch tool's summary, so exact wording is not confirmed.
- [S74] "Response to creator questions about YPP policies (July 2025)", TeamYouTube (Sarah). YouTube Community. Posted about 2025-07-10. https://support.google.com/youtube/thread/356734251. Topics: what "mass-produced or repetitive" means, examples, AI. Read (raw page text).
- [S75] "YouTube Monetization Policy Update Mythbuster", Rene Ritchie, YouTube Insider channel. Published 2025-07-10 per page metadata. https://www.youtube.com/watch?v=uM4M8BzrT4E. Topics: examples of mass-produced content. Transcript read.
- [S76] "YouTube Monetization Update Explained!", Rene Ritchie, YouTube Insider channel. 2025-07-08, 33 seconds. https://www.youtube.com/watch?v=oqMijeuaWik. Topics: the July 2025 policy update. Transcript read.
- [S77] "YouTube's Inauthentic Content Policy - Explained!", YouTube Insider channel; Matt Halprin (VP Trust and Safety) with Rene Ritchie. 2026-07-16, 613 seconds. https://www.youtube.com/watch?v=14Vm0CiyUVE. Topics: the three policy buckets, appeals. Only the description was read. The transcript was not obtained.
- [S78] "Prioritizing original content on Shorts", TeamYouTube (JJ). YouTube Community. About 2026-10-01. https://support.google.com/youtube/thread/470890423/prioritizing-original-content-on-shorts. Topics: Shorts recommendation change for original content. Read (raw page text).
- [S79] Creator Insider video with the segment "Prioritizing Original Content on YouTube Shorts". YouTube. 2026-10-16. https://www.youtube.com/watch?v=SmT_pTMF2ms. Topics: the same change, Shorts bonus pilot, shopping analytics. Transcript read.
- [S80] "YouTube Shorts Algorithm - Explained!", Rene Ritchie interviews Todd Sherman (then Shorts product lead). YouTube Insider channel. 2023-08-23, 693 seconds. https://www.youtube.com/watch?v=n3jsYK_-aRU. Topics: views, hooks, length, thumbnails, hashtags, posting frequency, reposting. Full transcript read. Date caveat: 2023, before 3-minute Shorts.
- [S81] "YouTube Shorts deep dive" (Todd Sherman with creator Jenny Hoyos). YouTube Blog. 2025-01-28. https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/. Topics: hooks, thumbnails. The hook statements are the creator's, published on a YouTube page. Read.
- [S82] "Five tips to master Shorts" (creator Jordan Howlett and former Shorts product lead Todd Sherman, moderated by Rene Ritchie). YouTube Blog. 2025-08-04. https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/. Topics: authenticity, trends, originality, view counting. Read.
- [S83] "Use automatic captioning". YouTube Help Center. No date shown. https://support.google.com/youtube/answer/6373554. Topics: auto-captions for long-form and Shorts. Read.
- [S84] "Add a related video to your YouTube Shorts". YouTube Help Center. No date shown. https://support.google.com/youtube/answer/14075157. Topics: Related Video link. Read.
- [S85] "Create YouTube Shorts with remixed content". YouTube Help Center. No date shown. https://support.google.com/youtube/answer/10623810. Topics: remix types, opt out. Read.
- [S86] "Creator updates". YouTube Help Center. Rolling page. https://support.google.com/youtube/answer/9072033. Topics: product change log. Only the entries for March to May 2026 were visible. Read, truncated.
- [S87] Creator Insider video on new Shorts creation tools, YouTube. 2025-07-29. https://www.youtube.com/watch?v=5NVpZjx5mA8. Topics: AI creation tools, automatic labels. Transcript partly read (about the first 5,000 characters). It contains nothing on Shorts retention or hooks.
- [S88] Six Creator Insider and YouTube Insider videos, descriptions only (transcripts not read). YouTube. https://www.youtube.com/watch?v=ziWKU7RWp4Y (2026-07-03, Shorts update: hearts, "not interested", licensed music in image posts); https://www.youtube.com/watch?v=7Yu4nR4FHLw (2026-06-30, getting started with Shorts); https://www.youtube.com/watch?v=CSmdlnThoJU (2026-07-07, interactive stickers, reply with a Short); https://www.youtube.com/watch?v=ywYL5uuFBNc (2026-07-14, Related Video and long-form growth); https://www.youtube.com/watch?v=D7iVs62tkLs (2026-08-10, 2027 YPP changes); https://www.youtube.com/watch?v=D-FBTLrVsTM (2026-11-27, custom Shorts thumbnails, "framing tips and safe zones for Shorts thumbnails", "A/B testing details for Shorts").
- [S89] "Introducing the new Creator Rewards Program". TikTok Newsroom. 2024-03-18. https://newsroom.tiktok.com/introducing-the-new-creator-rewards-program. Topics: Creator Rewards eligibility and metrics. Conflict of interest: none for rules. Read. Dated: rules may have changed since 2024.
- [S90] "Recommendation system" (TikTok Transparency Center, US English). TikTok. Footer 2025. https://www.tiktok.com/transparency/en-us/recommendation-system/. Topics: recommendation signals and controls. Read.
- [S91] "Supporting responsible, transparent AI-generated content". TikTok Transparency Center. Footer 2025. https://www.tiktok.com/transparency/en/supporting-responsible-transparent-ai-generated-content/. Topics: AI-generated content (AIGC) labels. Read.
- [S92] "More ways to spot, shape and understand AI-generated content". TikTok Newsroom. 2025-11-24. https://newsroom.tiktok.com/more-ways-to-spot-shape-and-understand-ai-generated-content?lang=en-GB. Topics: label requirement, label counts, controls. Read.
- [S93] "More tools to provide clarity and control around AI-generated content". TikTok Newsroom. The page shows 2026-11-20 but its footer says 2025, so the date may be an error. https://newsroom.tiktok.com/more-tools-to-provide-clarity-and-control-around-ai-generated-content?lang=en-GB. Topics: AI-content checker, watermarks, likeness detection. Read.
- [S94] "About the Commercial Music Library". TikTok Ads help. No date shown. https://ads.tiktok.com/help/article?aid=10005905. Topics: Commercial Music Library (CML) rules. Read, truncated.
- [S95] "About video ad specs". Google Ads Help. No date shown. https://support.google.com/google-ads/answer/13547298. Topics: vertical ad size, safe zone diagram. Read. This is advertising guidance and does not name Shorts.
- [S96] TikTok TopView reservation help page. TikTok Ads help. No date shown. https://ads.tiktok.com/help/article/tiktok-reservation-topview?lang=en. Topics: ad safe zones. Read. Advertising guidance, not organic.
- [S97] Adam Mosseri, Instagram post (first of a series on ranking). Instagram. 2025-01-21. https://www.instagram.com/p/DFFyRp-pINJ/. Topics: Reels ranking signals. Read (post text from the link-preview description, not the video).
- [S98] "Rewarding original creators on Instagram". Instagram for Creators. 2026-04-30. https://creators.instagram.com/blog/rewarding-original-creators-on-instagram. Topics: originality rules, eligibility for recommendation. Read.
- [S99] "Original content guidelines". Instagram for Creators. No date shown. https://creators.instagram.com/original-content-guidelines. Topics: what counts as original. Read.
- [S100] "Finding success on reels in 2025". Instagram for Creators. 2025-01-21. https://creators.instagram.com/blog/the-latest-with-instagram. Topics: Reels length. Read.
- [S101] "Instagram trial reels". Instagram for Creators. 2024-12-10. https://creators.instagram.com/blog/instagram-trial-reels. Topics: Trial reels behavior. Read.
- [S102] "Reels". Instagram for Creators. No date shown. https://creators.instagram.com/reels/. Topics: creative tips. Read.
- [S103] "Best practices". Instagram for Creators. No date shown. https://creators.instagram.com/best-practices. Read. It contains no Reels guidance.

### Tier 1: first-party announcements read through press reports

- [S104] "Adam Mosseri warns that generative AI is making authenticity infinitely reproducible", Sam Gutelle. Tubefilter. 2026-01-06. https://www.tubefilter.com/2026/01/06/adam-mosseri-instagram-warning-generative-ai-deepfakes/. Topics: Mosseri's year-end essay. The original Threads post (https://www.threads.com/@mosseri/post/DS76UiklIDf) was not opened. Read. Contains nothing on ranking.
- [S105] YouTube Shorts originality update, Andrew Hutchinson. Social Media Today. 2026-10-01. Exact URL not recorded in my notes. Topics: the change in S78. Read. It repeats S78 and adds nothing new.

### Tier 1: cited only (seen in search-tool summaries; page bodies not read)

- [S106] TikTok Help Center "Creator Rewards Program" page, https://support.tiktok.com/en/business-and-creator/creator-rewards-program/creator-rewards-program, and TikTok Creator Rewards Program Terms (US), https://www.tiktok.com/legal/page/global/creator-rewards-program-us/en. The search summary said: videos at least one minute long; content "filmed, designed, and produced entirely by the creator"; Duets, Stitches, looping videos, photos and text-only videos excluded; sponsored content excluded; at least 1,000 qualified For You feed views per video; flags can be appealed within 30 days. Neither page loaded when I tried.
- [S107] TikTok Creator Academy pages on originality: https://www.tiktok.com/creator-academy/article/tiktok-originality-policy and https://www.tiktok.com/safety/en/policies-and-engagement/integrity-authenticity. The search summary said unoriginal or reused material without anything new is not eligible for the For You feed or for monetization. A Creator Academy page was said to give an 80-day appeal window, which conflicts with 30 days in S106. Not read.
- [S108] Instagram Help Center page on Trial reels eligibility, https://help.instagram.com/1013292530224018. The search summary said 200 followers for professional accounts and 1,000 for personal accounts. Not read.
- [S109] Instagram Help Center page on the Sound Collection, https://help.instagram.com/ipad-app/402084904469945. The search summary said about 14,000 royalty-free songs usable commercially. Not read. The page https://help.instagram.com/664508917489819 returned no text.
- [S110] A YouTube statement that Creator Music tracks can be used in long-form videos only, not in Shorts, and that paid licenses are being phased out from August 2026. Seen in a search summary. The URL was not recorded. Not read.
- [S111] "TikTok tests 60-minute uploads", TechCrunch, 2024-05-16, https://techcrunch.com/ (path "tiktok-upload-60-minute-videos" as seen in search). Topic: upload length. Not read.
- [S112] TikTok Help Center AI-generated content page, https://www.tiktok.com/support/faq_detail?id=7636670084747893268, and TikTok Help Center video length page, https://www.tiktok.com/support/faq_detail?id=7581821547946580492 (the same page as first-pass S28). Neither loaded.
- [S116] Press reports of the October 2026 Shorts originality update from Android Authority, Search Engine Journal, Digital Trends and Dexerto. Seen in search summaries only. The Digital Trends summary said no ratio, look-back period or definition of "significant" is given. Not read.

### Tier 4: vendor material and anecdotes

- [S113] "Maximize ad visibility and cut through the noise with safe zone guides". Strike Social (a vendor of social advertising services, so it has a commercial interest). Undated; the title or page mentions a "2027 Update". https://strikesocial.com/blog/maximize-ad-visibility-and-cut-through-the-noise-with-safe-zone-guides. Topics: safe-zone percentages for YouTube Shorts, Reels and TikTok. Read through the fetch tool's summary. Tier 4 read.
- [S114] Third-party safe-zone checkers and blogs seen in search summaries only: AdManage.ai, Poster.ly, Inro, and a TikTok in-feed checker. Not opened. Tier 4 cited only.
- [S115] Vendor blogs on music licensing (Soundstripe, Mubert, Lilach Bullock, ManyChat) seen in search summaries only. They say business accounts lose access to chart music on Instagram and that the TikTok CML license covers TikTok only. Soundstripe sells music, so it has a commercial interest. Tier 4 cited only.
- [S117] A TikTok creator video (@historydad_ai, https://www.tiktok.com/@historydad_ai/video/7527733338115689758) claiming TikTok flagged an AI-visual video as "unoriginal" and removed monetization. Seen in a search result only. Tier 4 anecdote.

### Counts by tier

New sources: 48 catalog entries. Tier 1 read directly: 34 (S88 groups six videos, so it counts as one entry). Tier 1 read through press reports: 2. Tier 1 cited only: 8. Tier 4 read: 1. Tier 4 cited only: 3. Tier 2: 0. Tier 3: 0.

## 3. Findings by area

### 3.1 TikTok organic guidance

Maximum video length. I could not verify the current limit at the source. A search summary reported in-app recording of up to 10 minutes and uploads of up to 60 minutes [S28, S111, S112]. The first pass already recorded the same unverified claim [S28]. The 2021 three-minute figure in first-pass S17 is outdated. Treat the 10-minute and 60-minute figures as unverified.

Recommendation system. TikTok's Transparency Center page lists the signals it uses: user interactions, how other users engage, region, device language, operating system, follows, and video information (post time and place, author language, soundtrack, length, hashtags) [S90]. The page says the system predicts likes, shares, comments, skips and "Not Interested", combines these predictions into a score, and then runs a similarity check for diversity and applies rules [S90]. Content from accounts under 16 is not eligible for the For You feed [S90]. The page lists "Championing opportunities for original and creative expression" as a goal and gives no mechanism [S90]. This page replaces the 2020 newsroom post in first-pass S16 as the current first-party explanation. It confirms the factor list in S16 and adds the prediction-and-score description.

Creator Rewards eligibility. The 2024 Newsroom post says creators must be 18 or older, have 10,000 followers, have 100,000 views in the last 30 days, and have a personal account in good standing [S89]. It says the program rewards videos "over a minute long" [S89]. It lists four metrics: originality ("quality content unique to the creator, showcasing their point of view or creative thought process"), play duration, audience engagement, and search value, plus ad value [S89]. It does not give weights or payout amounts [S89]. A search summary of the current support page says videos must be at least one minute long, must be filmed, designed and produced entirely by the creator, and exclude Duets, Stitches, looping videos, photos, text-only videos and sponsored content, with at least 1,000 qualified For You feed views per video [S106]. That summary was not verified at the source. Open: the current support page.

Originality. A search summary of TikTok's Creator Academy says content that is copied or largely repurposed without new creative edits, and content with another person's visible watermark, is not eligible for the For You feed or for monetization [S107]. That is not verified at the source. The only anecdote found says AI-visual videos were flagged as unoriginal [S117]. It is Tier 4 and is not evidence of a rule.

AI-generated content labels. TikTok states: "We require creators to label AIGC that shows realistic-appearing scenes or people" [S91]. TikTok labels content made with TikTok AI effects automatically, and content that carries C2PA Content Credentials [S91]. It prohibits misleading AIGC about real events, impersonation of public figures, and the likeness of anyone under 18 [S91]. The November 2025 Newsroom post repeats the labeling requirement and reports more than 1.3 billion labeled videos [S92]. The second Newsroom post reports "over 5 billion" labeled AI-generated videos, an AI-content checker tool, and opt-in likeness detection, but does not state a creator labeling rule [S93]. This partly verifies first-pass S27: the label requirement for realistic AIGC is now confirmed at the source. The exemption for cartoons and text-to-speech that the first pass cited is not confirmed on any page I read [S91, S92, S93].

Music. TikTok's CML is "a pre-cleared global music library of 1 million songs … free for businesses to use" [S94]. The same page says "Businesses cannot use the general music library for commercial usage" [S94]. It says commercial activity includes organic content, "including a duet, react, or stitch with user videos", and also video ads and branded content [S94]. If a creator uses another user's original sound, the page says to "consult your legal team" [S94]. Whether a particular science channel counts as a business under this page is not stated. I infer that a channel run by a company should use CML tracks or music it owns or has licensed. This is inferred, not stated by TikTok.

### 3.2 YouTube first-party statements beyond the Help Center

Hooks. Todd Sherman said in 2023: "whether you're making a 15-second video or a 60-second video, grabbing people in the first few seconds tends to be important" [S80]. This adds to the first pass, which said YouTube publishes no hook duration [S4]. YouTube still gives no number of seconds. A creator on a YouTube Blog page said "I really do think you have one second to hook someone" and described a shock, intrigue and satisfy pattern [S81]. That is a creator's opinion on a YouTube-published page, not a YouTube rule.

What a view is. Sherman said a view is intentional watching and not an impression, and that YouTube does not publish the logic, to prevent gaming [S80]. He said the metric "viewed versus swiped away" is not a click-through rate [S80]. This agrees with the first-pass definition of "stayed to watch" [S4].

Length. Sherman said YouTube does not target an exact length and the question is "to what length do you need to tell your story?" [S80]. He also said in 2023, "we are going to remain focused on 60 and under" [S80]. This is superseded by three-minute Shorts from 2024-10-15 [S72]. The first-pass paraphrase "focus on 60 seconds or less" from S22 and S23 should not be used as current guidance.

Thumbnails. Sherman said most thumbnails are never seen because viewers are in the feed, and that the effort is "probably better just invested in making another video" [S80]. A creator on a YouTube Blog page said "99.9% of the views are coming from the Shorts feed" while noting thumbnails still matter for branding [S81]. A November 2026 Creator Insider video announces custom Shorts thumbnails on mobile with "framing tips and safe zones for Shorts thumbnails" [S88]. Only the description was read, so the tips themselves are unknown.

Hashtags. Sherman said hashtags are not required and may matter for events and topics [S80].

Posting frequency and time. Sherman said time of day is not a factor [S80]. He said there is "nothing in our systems that's like when you hit the five video or 10 short threshold per day that you somehow unlock a secret" and that fewer, better videos are preferable [S80].

Seed audience and reposting. Sherman said parts of the system find a seed audience and views then rise or taper [S80]. He advised against deleting and reposting a video because it can look like spam [S80].

Authenticity. A 2025 YouTube Blog post with Sherman (described there as a former Shorts product lead) says to be authentic, use trends as a tool and not as a crutch, and that original videos last longer [S82]. It contains nothing on hooks or length [S82].

Original content on Shorts. In October 2026 TeamYouTube posted: "we're updating our recommendation systems to further prioritize original content and reduce the reach of content re-uploaded from other creators without adding anything of your own" [S78]. Channels "primarily aggregating or re-uploading other creators' videos without significant changes will likely see less distribution within the Shorts feed" [S78]. The post advises "bringing your own voice, storytelling, or distinct point of view" and not "minor technical edits or template-based changes" [S78]. It says the system evaluates "billions of signals—including watch history, topic interests, and engagement" [S78]. The Creator Insider segment adds that a channel that moves from re-uploading to original content will have its reach reviewed, and that sharing another creator's video should be done through the Posts tab [S79]. It also says a creator should add "real, original value, and not just voice what's happening on screen" [S79]. This is new. The first pass does not contain it. No ratio, look-back period or definition of "significant" is given in the sources I read [S78, S79]; a press summary says the same [S116].

### 3.3 YouTube Partner Program update starting 2027-02-01

This section replaces the gap noted in first-pass S11. Both pages were read in full [S70, S71].

Deadline. Creators must accept the updated terms in YouTube Studio by 2027-01-31. The changes take effect on 2027-02-01 [S70].

Shorts Creator Pool. To earn monthly from the pool, a channel needs 10 million qualified Shorts views in the last 90 days [S70]. A channel that misses this stays in YPP and keeps its other earnings, including long-form [S70]. The creator keeps 45% of the allocated pool share [S72]. One page, S72, is inconsistent about when the 10 million requirement starts. I treat 2027-02-01 as the date because S70 states it.

New entry thresholds for creators who join from 2027-02-01. A new creator needs 1,000 subscribers plus either 8,000 qualified watch hours in 365 days or 20 million qualified Shorts views in 90 days [S70]. Creators already in YPP are not affected [S70]. Shorts do not count toward the watch hours [S70]. The current paths remain until then: 1,000 subscribers plus 4,000 watch hours in 12 months, or 1,000 subscribers plus 10 million qualified Shorts views in 90 days [S71]. Shorts views must come from public Shorts in the Shorts feed [S71]. Other current requirements are no active strikes, two-step verification, advanced features and an AdSense account, and reviews take about a month [S71].

Fan funding, Creator Partnerships and Shopping. These keep the lower threshold of 500 subscribers plus 3,000 watch hours or 3 million Shorts views [S70].

Channel active requirements from 2027-02-01. A channel must meet any one of: 1,000 qualified watch hours in 365 days; 1 million qualified Shorts views in 90 days; or two long-form uploads or five Shorts uploaded every 90 days [S70]. A 90-day window restores active status [S70].

Other changes. The update expands Premium Lite revenue sharing (60% of net Premium Lite subscription revenue and 30% for Premium views go to creators) [S70]. It adds incentive programs (YouTube Shopping bonuses, production credits for brand deals, boosts for cultural trend activations) [S70]. When an advertiser targets five or fewer channels with Shorts ads, eligible creators earn a direct 45% share, in addition to the pool [S70]. Fan-funding modules created before 2023 must move to the Commerce Product Module. A creator who does not accept stays in YPP and stops earning only from those features [S70].

Effect on this project (inferred). A new channel that wants YPP through Shorts will need 20 million views in 90 days after 2027-02-01. The 8,000 watch-hour path counts long-form only. A channel that joins before 2027-02-01 under the 10 million path is not affected by the higher entry threshold [S70]. It would still need 10 million views in 90 days to earn from the pool.

Shorts music and monetization details [S72]. Music revenue splits per track: with one licensed track, half of the revenue goes to the pool and half to music licensing; with two tracks, one third goes to the pool. Music use does not reduce the creator's engaged-view allocation. "Music" means content from YouTube's music-industry partners or Dream Track. Ineligible views include non-original Shorts (unedited clips or compilations with no original content added), bot views, and views that conflict with advertiser-friendly guidelines. Shorts over one minute that contain claimed content are blocked and not monetizable. This agrees with first-pass S1.

### 3.4 Safe zones and UI overlays

No official pixel values exist for organic YouTube Shorts, TikTok or Instagram Reels in anything I could read. This confirms first-pass finding S19.

First-party material that does exist:
- Google Ads gives a vertical ad size of 1080 by 1920 (9:16) and a red "Safe Zone" diagram whose numbers are only inside the image. The page text has no pixel values and does not name Shorts [S95].
- TikTok provides TopView ad safe zones only as a downloadable zip. The page says the safe zone shrinks with caption length, the in-feed zone is stricter than the open-screen zone, and the zone "may not cover all devices" [S96]. This is an ad spec.
- Meta: no official page was reached. The guessed Meta URLs returned 404.

Third-party values, Tier 4. Strike Social (a vendor of advertising services) gives these percentages for a 1080 by 1920 frame. For Instagram and Facebook Reels: 14% top (about 269 pixels), 35% bottom (about 672 pixels), 6% sides (about 65 pixels), attributed to Meta [S113]. For YouTube Shorts: 15% top (288 pixels), 35% bottom (672 pixels), 4% left (48 pixels), 18% right (192 pixels), attributed to Google's vertical diagram [S113]. For TikTok: 14% top, 45% bottom, 11% left, 22% right [S113]. The pixel figures for TikTok were computed by me from the percentages, not given by the vendor. Other values were seen in search summaries only: AdManage.ai (YouTube Shorts 15% top, 6% left, 12% right, 22% bottom), Poster.ly (a central 900 by 1160 area), and one TikTok in-feed checker (192 top, 65 left, 151 right, 538 bottom pixels), which conflicts with a "Top: 240 px" value seen elsewhere [S114]. These values conflict with each other. Recommended working rule (inferred): keep text and faces inside the intersection of all values, which is about 15% from the top, 45% from the bottom, and 22% from the right. A visual check on real devices is still needed.

### 3.5 Music licensing

YouTube. Shorts over one minute that contain claimed content are blocked [S1, S72]. Music from YouTube's partner licensing in the Shorts tools is revenue-shared and does not reduce the creator's pool allocation [S72]. The YouTube Audio Library is the first-pass basis for royalty-free music [S13]. A search summary says Creator Music tracks are long-form only and that paid licenses are being phased out from August 2026 [S110]. That is unverified. A July 2026 Creator Insider description says licensed music is now usable in image posts and carousels in the Shorts feed [S88].

TikTok. A business or commercial account must use the CML, and the general music library is not for commercial use [S94]. A vendor says the CML license covers TikTok only [S115]. That is Tier 4 and unverified.

Instagram. I found no readable first-party page. A search summary says the Sound Collection (about 14,000 royalty-free songs) can be used commercially [S109]. Vendor blogs say business accounts lose access to chart music [S115]. Both are unverified. Open.

Which royalty-free sources are safe for monetized Shorts. From first-party text read, only these are confirmed safe on a platform: YouTube's Audio Library (S13) and music offered in YouTube's own Shorts tools (S72) on YouTube, and the CML (S94) on TikTok. Whether any of them can be used on another platform is not confirmed. Third-party libraries were not researched in this pass. Music generated by an AI tool or produced in-house, with commercial rights, avoids the problem but was not researched either (inferred).

### 3.6 Instagram first-party guidance

Ranking signals. Mosseri's post of 2025-01-21 says: "For both [connected and unconnected reach], the top three signals that matter most for ranking are watch time, likes and sends … pay close attention to average watch time, likes per reach, and sends per reach. One nuance: likes are slightly more important for connected content, and sends are slightly more important for unconnected content" [S97]. This confirms first-pass S24 against the original post.

Originality. Instagram's April 2026 post says the 2024 originality rules for Reels now also apply to photos and carousels. Accounts that "primarily post unoriginal content in photos or carousel posts, in addition to reels, will no longer be shown in places where we recommend content" [S98]. It says 75% of US recommendations now come from original posts [S98]. Followed accounts are not affected [S98]. An account regains eligibility when "a significant percentage" of its recent posts are original, measured on a rolling 30-day basis, and no number is given [S98]. A border, watermark, subtitles or a caption credit alone does not make a repost original [S98]. The guidelines page says original content is "work that you wholly created or reflects your unique perspective" [S99]. Material edits count, and so do narration, a storyline or creative graphics that "meaningfully re-contextualize" [S99]. Low-effort edits, speed changes and screenshots do not count [S99]. The practical test is: "if someone could remove your contribution to your post or reel, and the content would virtually be the same, it probably needs more of you in it" [S99]. This corrects first-pass S26. The figure "at least 10 unoriginal posts in 30 days" from that Engadget report does not appear in S98 or S99.

Length. Reels can be up to three minutes in the editor in the US [S100]. Previously only Reels up to 90 seconds were eligible for recommendation [S100]. The page does not say whether Reels over 90 seconds are recommended now. This agrees with first-pass S25.

Hooks, captions and safe zones. The only hook advice on the pages read is "Plan a big reveal, add a punchline or end with a plot twist" [S102]. The pages read give no guidance on captions or safe zones [S100, S102, S103].

Trial reels. Trial reels are shown to non-followers first. Results appear after about 24 hours, and auto-sharing depends on performance in the first 72 hours [S101]. Eligibility (200 followers for professional accounts, 1,000 for personal accounts) comes from an unread help page [S108].

Mosseri's essay. The year-end essay says "authenticity is becoming infinitely reproducible" and that it will be more practical to fingerprint real media than fake media [S104]. It says nothing about ranking.

### 3.7 YouTube captions, hashtags, titles, thumbnails, remix, related video, analytics

Captions. Automatic captions use speech recognition. Quality "may vary", and errors come from mispronunciations, accents, dialects and background noise. YouTube says to always review and edit automatic captions. The feature covers both long-form videos and Shorts [S83]. No Shorts-specific caption-position guidance was found.

Hashtags. Sherman said hashtags are not required [S80]. The first-pass S12 stays the source for hashtag limits. A June 2026 Creator Insider description lists hashtags among getting-started steps [S88]. Only the description was read.

Titles. No new first-party statement on Shorts titles was found beyond first-pass S2.

Thumbnails. See 3.2 [S80, S81, S88].

Remix. Remix types are Sound, Cut (1 to 5 seconds of a music video), Green Screen, Collab, Templates, AI Remix and Dream Track [S85]. Remixed content is attributed. New uploads are opted in by default, and a creator can opt out in Studio under "Shorts remixing" [S85]. Shorts over one minute with claims are blocked [S85]. The "Remix" for videos moved to the Share menu in May 2026 [S86].

Related video. A creator adds a related video after upload in Studio. It needs advanced features access. The linked video must be public or unlisted and follow the Community Guidelines. The link shows below the channel handle [S84].

Analytics. No first-party page on the Shorts retention graph was found beyond first-pass S4, S5 and S7. "Stayed to watch" remains defined in S4. Community posts mention a "40 to 50% swipe-away cut-off", which is unverified and is not used here.

### 3.8 What counts as "original" or "mass-produced" on YouTube

YouTube states: "we're not introducing a new YPP policy. This is a minor update to our long-standing 'repetitious content' guideline … to clarify that this policy includes content that is mass-produced or repetitive, which is content viewers often consider spam" [S74]. YouTube also states: "This content has always been ineligible for monetization, as we've always required content to be original and authentic for YPP" and "These guidelines apply regardless of how the content was made" [S74]. Reused-content policies are unchanged [S74]. Rene Ritchie, "a longtime creator now working inside YouTube", said the same in two videos [S75, S76].

Examples given by YouTube. "A channel that uploads narrated stories with only superficial differences between them" and "A channel that uploads slideshows that all have the same narration" [S74]. The video repeats both examples [S75]. The list is not exhaustive [S74].

AI. YouTube says it welcomes AI tools "to enhance their storytelling" and requires disclosure when realistic content is altered or synthetic [S74]. This agrees with first-pass S8.

Three-part policy. The monetization policies page now splits the rules into inauthentic content, unsatisfying or off-putting content, and AI personas on sensitive topics, plus reused content [S73]. Under inauthentic content, template-like and repetitive content is not allowed, while a recurring intro or outro and series with distinct storylines are allowed [S73]. "AI-generated content made with generic or unoriginal templates giving the impression of mass production" is not allowed [S73]. Channels that use AI-generated personas presenting as human experts to give advice on health, legal, finance or politics "will not be allowed to monetize" [S73]. The July 2026 YouTube Insider description confirms the three groups, in these words: generic, repetitive or template-based content; off-putting, distressing or emotionally manipulative uploads; and AI personas discussing sensitive topics such as health and finance [S77]. The description also covers a 21-day appeal window and reapplying after 90 days with fresh content [S77]. It says YouTube does not treat generative tools differently from traditional tools [S77]. The transcript was not read.

Risk for this project (inferred). A science channel with an AI or cloned narrator that gives health advice could be treated as an AI persona on a sensitive topic. A channel that publishes many videos from one template with different facts could be treated as template-based. Neither source gives a numeric test. Open: ask YouTube, or monitor the 2026 Creator Insider updates.

Shorts reuse. See 3.2 for the October 2026 recommendation change [S78, S79]. Monetization separately excludes non-original Shorts and unedited clips or compilations [S72].

## 4. Corrections to the first-pass file

- Section 2.10 and S10. The monetization policy page now has three parts, not only inauthentic and reused content. The third part, AI personas on sensitive topics, is not in the first pass [S73, S77].
- Section 2.10 and S11. The 2027 update page was read. The first pass listed the 10 million views path as the Shorts route to YPP. It remains the route only until 2027-02-01. After that, new creators need 20 million views in 90 days or 8,000 watch hours, and the Creator Pool needs 10 million views in 90 days [S70, S71].
- Section 2.3, S22 and S23. "Focus on 60 seconds or less" is a 2023 statement and is outdated after three-minute Shorts [S80, S72]. The interview video itself was read in this pass.
- Section 2.6 and S26. The "at least 10 unoriginal posts in 30 days" figure is not in Instagram's own pages. They say "a significant percentage" on a rolling 30-day basis [S98, S99].
- S24. Confirmed by the original post [S97].
- S16 and S17. Use the Transparency Center page for the current recommendation explanation. The three-minute limit is outdated. Current length limits are unverified at the source [S90, S28].
- Section 2.9 and S27. The label requirement for realistic AI-generated content is now confirmed at the source. The cartoon and text-to-speech exemption is not confirmed [S91, S92, S93].
- Section 2.1. The first pass says YouTube does not state a hook duration [S4]. That remains true for a number of seconds. The 2023 Creator Insider interview adds that grabbing viewers "in the first few seconds tends to be important" [S80].
- Section 2.7. The first pass says a Short's thumbnail is a frame chosen from the video and can be edited only in the app [S2, S22]. A November 2026 Creator Insider description announces custom Shorts thumbnails on mobile through the Studio app. Check the current Help Center page before relying on the older statement [S88]. The 2023 interview also says most Shorts thumbnails are rarely seen [S80].
- Section on reposting. A new first-party statement applies: re-uploaded content has reduced reach on Shorts from October 2026 [S78, S79].

## 5. Remaining open questions

- TikTok current maximum video length. The support page did not load. Needs a browser session or a TikTok app check.
- TikTok current Creator Rewards rules at the source. The support page did not load. The 2024 Newsroom post is the only page read [S89].
- TikTok AI label exemptions (cartoons, text-to-speech) and penalties. The pages read do not state them.
- Whether TikTok treats AI-generated narration over stock or generated visuals as unoriginal. Only an anecdote exists [S117].
- Instagram music licensing for business accounts. The help pages did not load.
- Instagram safe-zone values from Meta. No official page was reached.
- YouTube Shorts safe zones for thumbnails and the A/B testing details in the November 2026 Creator Insider video [S88]. The transcript was not read.
- The transcript of the July 2026 inauthentic-content interview [S77]. It may contain more examples. I could not download it because YouTube rate-limited the request.
- Whether a cloned or synthetic narrator on a science channel counts as an "AI persona" under S73. The page does not define "persona".
- How YouTube measures "significant changes" for re-uploaded Shorts [S78]. No number is given.
- Whether the Creator Music statement [S110] is accurate. No first-party page was read.
- First-party Shorts retention graph documentation. None found beyond S4, S5 and S7.
- The TikTok Newsroom page S93 shows the date 2026-11-20 but a 2025 footer. Confirm the date before relying on it.
- Todd Sherman interviews other than the 2023 video. None found. S82 describes Sherman as a former Shorts product lead, so a newer first-party source on the Shorts algorithm is needed.
