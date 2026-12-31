# Verification report for the knowledge pages

Checked on 2026-12-25. Method: each cited URL was opened again and the claim was compared with the source text. Pages that WebFetch could not read were read another way (stated per claim). No existing file was edited. Verdicts: CONFIRMED (source text supports the claim), PARTLY (supported, but the wording or number differs, or the page says more or less than the source), NOT FOUND (the claim is not on the cited page), CONTRADICTED (the source says the opposite), UNREACHABLE (could not load).

Tools used to read sources that WebFetch could not read:
- YouTube video pages do not return a transcript through WebFetch. The transcripts and descriptions of https://www.youtube.com/watch?v=n3jsYK_-aRU, https://www.youtube.com/watch?v=SmT_pTMF2ms, https://www.youtube.com/watch?v=14Vm0CiyUVE, https://www.youtube.com/watch?v=D-FBTLrVsTM, https://www.youtube.com/watch?v=uM4M8BzrT4E and https://www.youtube.com/watch?v=oqMijeuaWik were read with yt-dlp (captions and metadata only).
- PDFs (Mayer, Guo et al., Gernsbacher, TikTok SMB Creative Playbook) were downloaded and the text was extracted locally with macOS PDFKit.
- Abstracts of journal articles were read from Crossref and Europe PMC, because the publisher sites return 403. Full text of https://doi.org/10.1098/rsos.181870 and https://doi.org/10.1187/cbe.16-03-0125 was read from Europe PMC. The full text of https://doi.org/10.1073/pnas.1320645111 was read at https://pmc.ncbi.nlm.nih.gov/articles/PMC4183170.

## 1. Summary

Counts of tagged claims across the nine pages (counted from the bracketed verdicts in sections 2 to 10):
- CONFIRMED: 85
- PARTLY: 31
- NOT FOUND: 5
- CONTRADICTED: 1
- UNREACHABLE: 0 as a claim verdict. Four sources were unreachable as primary text, and each affected claim was checked through another source that is named in the claim: the YouTube community thread https://support.google.com/youtube/thread/356734251, the YouTube community thread https://support.google.com/youtube/thread/470890423/prioritizing-original-content-on-shorts, the YouTube watch pages (the video text was read with yt-dlp instead), and the full text of https://doi.org/10.1073/pnas.1320645111 on Europe PMC (read at PMC4183170 instead).

Some bullets contain several sub-claims. The count is per bullet. Claims with no URL on the page (the vendor 10% hashtag claim, the 28 to 30 day claim, the Loewenstein claim, the health-video review, the "will turn viewers away" quote) could not be checked and are listed as NOT FOUND or "Not checked" in the page sections.

Claims that most need fixing, in order of cost:

- Contradicted: captions.md says Mayer's redundancy effect is reduced when pacing is "fast". Mayer says the effect is reduced when the lesson is slow-paced or under learner control. See section 7 and correction 14.
- platform-policies.md says YouTube says the inauthentic content rule applies "regardless of how the content was made". That phrase was not found in any source that could be read. The closest sentence is about AI disclosure, not about the monetization rule.
- platform-policies.md gives the two YouTube examples as "narrated stories with only superficial differences between them". The only readable YouTube source (the Creator Insider video of 2025-07-10) says "narrative stories with only superficial differences between them". The cited community thread could not be read.
- platform-policies.md says "Since about 2026-10-01" for the Shorts re-upload change. No source gives an effective date. A reporting site says "YouTube hasn't detailed a rollout date". The first announcement was about 2026-10-01 (9to5google article dated 2026-10-02).
- platform-policies.md says that for a Short with licensed music "the creator's allocation is not reduced". The same YouTube page says that with one track, only half of the revenue goes to the Creator Pool, and with two tracks, one third. The page omits the half.
- platform-policies.md lists three cases that need an AI disclosure. YouTube's page lists a fourth: "Creates music that's the main focus of the video." This matters if the pipeline ever generates music with AI.
- length.md cites https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en for "ads up to 60 seconds" and "9 to 15 seconds". That page does not contain them. They are in the TikTok SMB Creative Playbook 2025 PDF.
- length.md says Shorts are "5 seconds to 3 minutes". Neither cited YouTube page gives a general 5 second minimum. The only 5 second minimum is for the "Edit with AI" feature.
- platform-policies.md and length.md say Instagram Reels can be up to 3 minutes. The cited page says "letting creators in the United States publish reels up to 3 minutes long".
- metrics.md says "Stayed to watch" was previously named "Viewed vs. swiped away". The cited help page does not say that. It is inferred from the 2023 interview and a 2023 thread that use the older name.
- editing-and-visuals.md says the segmenting principle (0.67) "matches" one idea per beat. Mayer's segmenting principle is about learner-paced segments, where the learner presses a continue button. A Short is not learner-paced.

## 2. platform-policies.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/platform-policies.md

Mass-produced content
- [PARTLY] "The YouTube monetization policy has these parts: inauthentic content, off-putting content, AI personas on sensitive topics, and reused content." Source https://support.google.com/youtube/answer/1311392. The current page has these headings: "Generic or Repetitive Content", "Reused content", "Unsatisfying or Off-putting Content", "AI Personas Related to Sensitive Topics". The page text says the policy was renamed "from 'repetitious content' to 'inauthentic content'" (update of July 15, 2025), but the 2026-07-16 YouTube video https://www.youtube.com/watch?v=14Vm0CiyUVE says: "what was termed inauthentic content, and is now being broken down into: generic or repetitive content, unsatisfying or off-putting content, and AI personas related to sensitive topics." The four parts are right. The label "inauthentic content" is the older name for "generic or repetitive content".
- [PARTLY] YouTube says its July 2025 change is "a minor update" to the old "repetitious content" rule. The thread https://support.google.com/youtube/thread/356734251 returned only 1,385 characters of navigation text (UNREACHABLE for the body). The wording is confirmed in two other places. https://ppc.land/youtube-clarifies-inauthentic-content-policy-changes/ quotes TeamYouTube: "a minor update to our longstanding guideline on repetitious content." The video https://www.youtube.com/watch?v=oqMijeuaWik says: "This is a minor update to YouTube's long-standing YPP policies".
- [NOT FOUND] "the rule applies 'regardless of how the content was made'". Not on the thread (unreadable), not in the ppc.land article, not in the Social Media Today article https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/, and not in the video https://www.youtube.com/watch?v=uM4M8BzrT4E. That video has this sentence, but it is about disclosure: "creators are required to disclose when their realistic content is altered or synthetic, and that's true regardless of how the content is created." The video https://www.youtube.com/watch?v=14Vm0CiyUVE has the chapter "Why YouTube is agnostic to tools: GenAI vs traditional creation", which supports the idea, but not the quote.
- [CONFIRMED] Not allowed: mass-produced, generic or repetitive content. Source sentence on https://support.google.com/youtube/answer/1311392: "Not be mass-produced, generic, repetitive, or manipulative."
- [CONFIRMED] Not allowed: templated content with minimal variation. Source: "Similar or repetitive content with low educational value, commentary, narratives, or minimal variation across videos" and "your channel shouldn't have content that appears to be produced using a template".
- [CONFIRMED] Not allowed: AI content from generic templates that gives the impression of mass production. Source: "AI-generated content made with generic or unoriginal templates giving the impression of mass production".
- [PARTLY] YouTube's own examples: "narrated stories with only superficial differences between them" and "slideshows that all have the same narration". The video https://www.youtube.com/watch?v=uM4M8BzrT4E (Creator Insider, 2025-07-10) says: "Channels that upload narrative stories with only superficial differences between them. Channels that upload slideshows that all have the same narration." The first example says "narrative", not "narrated". The phrases are not on https://support.google.com/youtube/answer/1311392. The cited thread could not be read.
- [CONFIRMED] Allowed: same intro and outro, series with distinct storylines, AI tools to improve storytelling. Sources: "Same intro and outro for your videos, but the bulk of your content is different"; "each video has a distinct storyline, focus, or concept"; the video https://www.youtube.com/watch?v=uM4M8BzrT4E says "YouTube welcomes creators using AI tools to enhance storytelling".
- [CONFIRMED] "YouTube gives no numeric test." No number appears in the generic or repetitive section. The page flags the related sentence as inferred, which is correct.

AI personas
- [CONFIRMED] AI personas posing as human experts on health, legal, finance or politics "will not be allowed to monetize". Source sentences: "This includes any content that presents itself as a human expert providing advice to viewers on topics such as health, legal issues, finances, or politics." and "channels uploading this content will not be allowed to monetize." The page text says "(read through a summary)". It has now been read directly.
- [CONFIRMED] The video description https://www.youtube.com/watch?v=14Vm0CiyUVE confirms the three groups. Description: "generic or repetitive content, unsatisfying or off-putting content, and AI personas related to sensitive topics".
- [CONFIRMED] "YouTube does not define 'persona'." The section on the page defines it only as "channels that use AI-generated personas to deliver information on sensitive topics". The page flags the clone-voice risk as inferred, which is correct.

Re-uploads and reused content
- [PARTLY] "YouTube requires commentary or transformation when a video uses another creator's material, even with permission." Source: "This policy applies even if you have permission from the original creator." and reused content means "without adding significant original commentary, substantive modifications, or educational or entertainment value." The page's wording is close. "Transformation" is the page's word, not YouTube's.
- [PARTLY] "Since about 2026-10-01, YouTube's Shorts recommendations reduce the reach of content re-uploaded from other creators without significant changes." The thread https://support.google.com/youtube/thread/470890423/prioritizing-original-content-on-shorts returned only navigation text (UNREACHABLE for the body). The video transcript (https://www.youtube.com/watch?v=SmT_pTMF2ms, uploaded 2026-10-16) says: "YouTube is updating the recommendation system to further prioritize original shorts and reduce the reach of channels, primarily aggregating or re-uploading other creators clips without significant changes." The target is channels that mainly re-upload, not single re-uploaded videos. The article https://9to5google.com/2026/10/02/youtube-wont-recommend-unoriginal-shorts/ says: "YouTube hasn't detailed a rollout date for this change." So "since about 2026-10-01" is an announcement date, not a start date.
- [CONFIRMED] "YouTube gives no ratio, look-back period or definition of 'significant'." The 9to5google article says no "clear line in the sand has been drawn out." The video transcript gives no number.
- [CONFIRMED] Monetization excludes non-original Shorts. Source https://support.google.com/youtube/answer/12504220: "Non-original Shorts, such as unedited clips from others' movies or TV shows" and "compilations with no original content added".
- [CONFIRMED] YouTube advised against deleting and reposting. The transcript of https://www.youtube.com/watch?v=n3jsYK_-aRU (2023-08-23) says: "No, don't. I would not advise that. ... there is a risk there that that gets seen as spam in our systems."

Copyright on Shorts over one minute
- [CONFIRMED] Shorts up to 3 minutes for uploads on or after 2024-10-15. Source https://support.google.com/youtube/answer/15424877: "You can now create YouTube Shorts up to three minutes in length." and "Any videos uploaded on or after this date with a square or vertical aspect ratio up to three minutes in length".
- [CONFIRMED] A Short over 1 minute with an active claim is blocked worldwide, not recommended, and cannot earn revenue. Source: "Any Short that is over one minute in duration with an active copyright claim of any type" ... "The video will not be playable or recommended on YouTube, and will not be eligible for monetization."

Music
- [CONFIRMED] Only Audio Library music is known to YouTube to be copyright-safe, and downloaded tracks are not claimed through Content ID. Source https://support.google.com/youtube/answer/3376882: "Only music and sound effects from the Audio Library are known to YouTube to be copyright-safe." and "won't be claimed by a rights holder through the Content ID system."
- [CONFIRMED] Most Shorts Audio Library songs can be used up to 90 seconds, some 60 or 30. Source https://support.google.com/youtube/answer/15424877: "You can use most songs for up to 90 seconds in a 3 minute Short. However, some tracks may be limited to 60 or 30 seconds."
- [PARTLY] "When a Short uses a licensed track from YouTube's own Shorts tools, the revenue is split with music licensing and the creator's allocation is not reduced." Source https://support.google.com/youtube/answer/12504220: "YouTube will split the revenue associated with its views between the Creator Pool and music partners" and "each monetizing creator will be allocated 100% of the total number of engaged views on their Shorts". The split is: with one track, "half of the revenue associated with its engaged views would be allocated to the Creator Pool"; with two tracks, "one third". The page says "music" means content "made available or claimed by YouTube's music industry partners" and includes "music content generated by Dream Track". The phrase "from YouTube's own Shorts tools" is not in the text that was read. The page text is true but leaves out that music lowers the revenue that reaches the Creator Pool.
- [CONFIRMED] TikTok Commercial Music Library has 1 million pre-cleared songs, free for businesses, and businesses cannot use the general library for commercial use, including organic content. Source https://ads.tiktok.com/help/article?aid=10005905: "pre-cleared global music library of 1 million songs", "free for businesses to use", "Businesses cannot use the general music library for commercial usage", and "Organic content, including a duet, react, or stitch with user videos" is listed as commercial activity.
- Instagram music: the page says no first-party page was read. Not checked.

AI disclosure
- [PARTLY] The three cases that need disclosure. Source https://support.google.com/youtube/answer/14328491 lists four: "Makes a real person appear to say or do something they didn't do." "Alters footage of a real event or place." "Generates a realistic scene that didn't actually occur." "Creates music that's the main focus of the video." The page omits the fourth.
- [CONFIRMED] No disclosure for scripts, outlines, titles, thumbnails, captions, repair, upscaling, filters, idea generation, non-realistic content, and cloning your own voice for a voiceover or dub. Source: "Cloning one's own voice to create voice overs or dubs"; "like using generative AI tools to create or improve a video outline, script, thumbnail, title, or infographic"; "don't need to disclose non-realistic content that's made with AI"; "Video sharpening, upscaling or repair and voice or audio repair". The page says the lists are "not exhaustive".
- [CONFIRMED] The inferred conclusions (voice needs no disclosure, other person's clone not exempt) are marked as inferred on this page.
- [CONFIRMED] "YouTube can add an AI label itself ... Repeated non-disclosure can lead to penalties up to suspension from the Partner Program." The label text is on https://support.google.com/youtube/answer/15447836: "in some cases, YouTube may take action to reduce the risk of harm to viewers by proactively applying a label." The penalty sentence is NOT on that page. It is on https://support.google.com/youtube/answer/14328491: "penalties from YouTube, including removal of content or suspension from the YouTube Partner Program." The citation is wrong, the claim is right.
- [CONFIRMED] TikTok: "We require creators to label AIGC that shows realistic-appearing scenes or people." Exact sentence on https://www.tiktok.com/transparency/en/supporting-responsible-transparent-ai-generated-content/. The page says nothing about exemptions for cartoons or text-to-speech, which agrees with the page text.

Partner Program thresholds
- [CONFIRMED] Until 2027-02-01: 1,000 subscribers and 10 million Shorts views in 90 days, or 1,000 subscribers and 4,000 watch hours in 12 months. Source https://support.google.com/youtube/answer/72851: "Get 1,000 subscribers with 4,000 qualified watch hours in the last 12 months" and "Get 1,000 subscribers with 10 million qualified Shorts views in the last 90 days." The page wording "valid public Shorts views" is not on the source. The source says "qualified Shorts views".
- [CONFIRMED] From 2027-02-01: new creators need 1,000 subscribers and "8,000 qualified watch hours in the last 365 days, or 20M qualified Shorts views in the last 90 days". Existing creators are not affected: "If you are already in YPP, your status is not impacted by this update." Source https://support.google.com/youtube/answer/12843009. Note that existing creators must accept the updated terms by January 31, 2027, or they stop earning from the related features on February 1, 2027. The page does not say this.
- [PARTLY] "Shorts do not count toward the watch hours." Source 72851: "Watch hours from Shorts in the Shorts Feed don't count toward the 4,000." Source 12843009: "Hours from Shorts, private or deleted videos, and ad campaigns are excluded from this specific metric" (the Earn tab metric).
- [CONFIRMED] Shorts Creator Pool needs "10M qualified Shorts views over the last 90 days", and missing it does not remove the creator from the program.
- [CONFIRMED] Stay active with one of: "1,000 qualified watch hours in the past 365 days", "1 million qualified Shorts views in the last 90 days", "2 long-form videos or 5 Shorts uploaded every 90 days". The page says creators who drop below get "an extended 90-day window"; the page omits this.
- [PARTLY] "When an advertiser targets five or fewer channels with Shorts ads, eligible creators earn a direct 45% share in addition to the pool." Source: "a direct 45% revenue share from those placements". "In addition to the pool" is not in the text that was read.
- [CONFIRMED] "A channel that joins before 2027-02-01 under the 10 million path avoids the higher entry threshold." Marked inferred on the page. Consistent with the sources.
- [CONFIRMED] Since 2025-03-31 a view counts when a Short starts or replays, and the earlier metric is called "engaged views", used by the Partner Program. Source https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted: "Shorts views will now count the number of times a creator's Short starts to play or replay." and "both of these factors will continue to be based on engaged views".

TikTok Creator Rewards
- [CONFIRMED] Creator must be 18 or older, with 10,000 followers and 100,000 views in the last 30 days, and videos over a minute. Source https://newsroom.tiktok.com/introducing-the-new-creator-rewards-program: "be at least 18 years old, have at least 10K followers with a minimum of 100K views in the last 30 days" and content "that is over a minute long". The page marks the later rules as unverified, which is correct.

Instagram Reels
- [PARTLY] "Reels can be up to 3 minutes in the editor." Source https://creators.instagram.com/blog/the-latest-with-instagram: "letting creators in the United States publish reels up to 3 minutes long in the Reels editor". The limit applies to creators in the United States.
- [CONFIRMED] Accounts that primarily post unoriginal content stop being recommended; they regain eligibility when "a significant percentage" of recent posts are original; rolling 30 days; no number. A border, watermark, subtitles or a caption credit does not make a repost original. Source https://creators.instagram.com/blog/rewarding-original-creators-on-instagram: "just adding a border, watermark, subtitles, or a credit in the captions".
- [CONFIRMED] Instagram's originality test. Source https://creators.instagram.com/original-content-guidelines: "if someone could remove your contribution to your post or reel, and the content would virtually be the same" and "Add narration, a storyline, or creative graphics that meaningfully re-contextualizes".

## 3. titles-and-descriptions.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/titles-and-descriptions.md

- [CONFIRMED] Title up to 100 characters. Source https://support.google.com/youtube/answer/10343433: "add a title (max 100 characters)".
- [CONFIRMED] More than 60 hashtags are ignored; up to 3 appear above the title; hashtags must be relevant and cannot contain spaces. Source https://support.google.com/youtube/answer/6390658: "If a video or playlist has more than 60 hashtags, we'll ignore each hashtag on that content." and "up to three hashtags that are considered most engaging will appear by your video title." and "Hashtags don't contain any spaces."
- [CONFIRMED] Hashtags are not required; they may matter for events and topics. Transcript of https://www.youtube.com/watch?v=n3jsYK_-aRU: "are they required: no, of course not. Are they meaningful? I think they could be".
- [CONFIRMED] A study of science creators recommends naming sources in the description or a pinned comment. Source https://jcom.sissa.it/article/pubid/JCOM_2502_2026_A03/: "providing all this intel in the description box of their video or as a pinned comment".
- [PARTLY] Veritasium separates "legitbait" (fully delivered) from "clicktrap" (not delivered), and "the channel found that clearer titles often performed better". Source https://sozai.app/transcript/clickbait-unreasonably-effective/index.md: "it might sound enticing, but it is legit" (legitbait). "Clicktrap" is offered as a name for "type II clickbait" (misleading content that withholds information). The transcript has no sentence "clearer titles performed better". The closest sentence is "the more clickable titles and thumbnails often better represent the content of the video", and it gives examples of retitled videos that became clearer and gained views.
- [CONFIRMED] Do not change a title or thumbnail that already works. Source https://support.google.com/youtube/answer/16559651: "It's advised not to change what is already working well."
- [CONFIRMED] Former Shorts product lead: most thumbnails are never seen. Transcript: "most thumbnails are never seen because people are in the feed and they're swiping".
- [CONFIRMED] A creator on a YouTube page said 99.9% of views come from the Shorts feed. Source https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/: Jenny Hoyos: "Thumbnails are not important because 99.9% of the views are coming from the Shorts feed". The same creator also says "As far as channel marketing and branding, I think thumbnails are very important." The page omits this second sentence.
- [CONFIRMED] A November 2026 YouTube video announces custom Shorts thumbnails on mobile, with framing tips and safe zones. Video https://www.youtube.com/watch?v=D-FBTLrVsTM was uploaded 2026-11-27. Description: "new custom thumbnails for Shorts on mobile via the Studio app" and chapter "Framing tips and safe zones for Shorts thumbnails". Only the description was read, as the page says.
- [CONFIRMED] Time of day is not a factor; no secret threshold of videos per day. Transcript: "No, it's not something that we think about optimizing for." and "there is nothing in our systems that's like when you hit the five video or 10 Short threshold per day that you somehow unlock a secret".
- Not checked: "hashtags lower views by about 10%" has no source on the page, and the page says not to use it.

## 4. metrics.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/metrics.md

- [CONFIRMED] "Stayed to watch" is the percentage of times viewers stayed past the "initial seconds". Source https://support.google.com/youtube/answer/9314355: "The percentage of times viewers stayed to watch past the initial seconds of a Short." The page does not give the number of seconds, which agrees with the page text.
- [PARTLY] "It was previously named 'Viewed vs. swiped away'." The help page has no note about a previous name. The 2023 interview (https://www.youtube.com/watch?v=n3jsYK_-aRU) says "a metric in YouTube analytics now with view versus swiped away", and the 2023 thread https://threadreaderapp.com/thread/1646898356419981315.html uses "VVSA". The rename is a reasonable inference. YouTube does not state it on the cited page.
- [CONFIRMED] Views since 2025-03-31 count on start or replay (TechCrunch, quoted above).
- [CONFIRMED] Engaged views exclude loops, average view duration is calculated from engaged views, the Partner Program uses them. Source https://support.google.com/youtube/answer/12220281: "How many times viewers stayed to watch past the initial seconds, not including any loops." and "This is calculated from engaged views and their corresponding watch time." and "YPP earnings will still be based on 'engaged Shorts views' and 'engaged watch hours'."
- [PARTLY] "YouTube publishes no 'good retention' number, no ideal length and no hook duration." Source https://support.google.com/youtube/answer/16559651 says "aim for the precise length needed" and says there is no ideal length. It does not say anything about retention numbers or hook duration. The absence of those numbers is consistent with the page, but one page cannot prove an absence.
- [PARTLY] The recommendation system for Shorts uses watch history, search history, subscriptions, likes, dislikes, "not interested" and surveys. Source https://support.google.com/youtube/answer/16089387 lists these signals for YouTube recommendations in general. It says the Shorts feed "is personalized to reflect what we think you want to see next". It does not give a list specific to Shorts. The survey sentence is: "User surveys that ask you to rate videos that you watched helps the system understand satisfaction, not just watch time."
- [CONFIRMED] The Shorts feed may favor recent content. Source https://support.google.com/youtube/answer/16559651: the Shorts feed "may tune up on the recency of content".
- [NOT FOUND] "One analyst claims Shorts older than about 28 to 30 days receive fewer impressions." The page gives no source for the claim, so it could not be checked. The page already says YouTube has not confirmed it.
- [CONFIRMED] A 2023 consultant analysis found Shorts with under 60% staying rarely did well and the best were typically 70% to 90%. Source https://threadreaderapp.com/thread/1646898356419981315.html (Paddy Galloway, 2023-04-14): "shorts with under 60% VVSA rarely performed well (red)." and "were typically between 70 and 90%."

## 5. length.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/length.md

- [PARTLY] "YouTube Shorts: 5 seconds to 3 minutes, for uploads on or after 2024-10-15. The video must be square or vertical." The 3 minutes, the date and the square or vertical rule are confirmed by https://support.google.com/youtube/answer/15424877. The 5 second minimum is not on that page. On https://support.google.com/youtube/answer/10343433 the only minimum is for Edit with AI: "up to 3 minutes in total assets with a minimum of 5 seconds."
- [PARTLY] "Instagram Reels: up to 3 minutes in the editor." The limit applies to creators in the United States (see section 2).
- [CONFIRMED] A Short over 1 minute with any active copyright claim is blocked and cannot earn revenue. Source: https://support.google.com/youtube/answer/15424877.
- [CONFIRMED] YouTube's recommendations page says to "aim for the precise length needed". Source https://support.google.com/youtube/answer/16559651: "aim for the precise length needed to deliver your information or entertainment value effectively."
- [CONFIRMED] The former Shorts product lead said in 2023 "to what length do you need to tell your story?" and that YouTube would "remain focused on 60 and under". Transcript of https://www.youtube.com/watch?v=n3jsYK_-aRU (uploaded 2023-08-23): "to what length do you need to tell your story?" and "we are going to remain focused on 60 and under."
- [PARTLY] TikTok advertising guidance says ads can be up to 60 seconds and ads of about 9 to 15 seconds tend to perform better. The claim is true, but the cited URL https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en does not contain it. The source is the TikTok SMB Creative Playbook 2025, https://ads.tiktok.com/business/library/TikTok_SMB_Creative_Playbook_2025.pdf, page 22: "TikTok supports ads up to 60 seconds but research shows that shorter ads, typically around 9 to 15 seconds, tend to perform better on the platform." That PDF is marked "CONFIDENTIAL & PROPRIETARY" in its footer.
- [CONFIRMED] The Creator Rewards program rewards videos over one minute. Source https://newsroom.tiktok.com/introducing-the-new-creator-rewards-program ("over a minute long").
- [PARTLY] Galloway, 2023, 3.3 billion views, 33 channels: longer Shorts did better on average; most Shorts were 20 to 40 seconds. Source https://threadreaderapp.com/thread/1646898356419981315.html: "We studied 3.3 Billion views", "33 YouTube channels in different niches with 5,400 shorts included", "Longer shorts in the study performed much better on average." The source says most creators made Shorts "between 20 and 40 seconds", so "most creators" and not "most Shorts".
- [CONFIRMED] vidIQ, 2023, 35 billion views: 13 and 60 seconds had the most cumulative views. Source https://rosetta.to/u/vidiq/let-s-talk-about-youtube-shorts: "Both 13 seconds and 60 seconds were the two most cumulative views across these 35 billion views that I pulled."
- [CONFIRMED] OpusClip, 2025: 15 to 30 seconds overall, 35 to 45 seconds for educational content. Source https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention (dated 2025-11-11): "The optimal YouTube Shorts length is 15-30 seconds for maximum retention." and "Educational content can sustain slightly longer formats (35-45 seconds)".
- [PARTLY] Science video review, 2025: shorter videos outperformed longer ones; lecture-style TikTok videos did best at about 1 minute; "a review of 28 small studies". Source https://jcom.sissa.it/article/pubid/JCOM_2403_2025_V01/: "28 articles that included original video-based data", "shorter videos outperformed longer ones", lecture-style TikTok best at around "one minute". The word "small" is not in the source.
- [CONFIRMED] Mean speaking rate of 156 words per minute in a study of university lecture videos. Source https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf: "Speaking rates range from 48 to 254 words per minute (mean= 156 wpm, sd= 31 wpm)." The PDF was read with local text extraction.
- [CONFIRMED] A 45-second narration at 156 words per minute is about 117 words. 156 × 0.75 = 117. The page says this is arithmetic, not a measurement on Shorts.

## 6. editing-and-visuals.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/editing-and-visuals.md

Source for Mayer: https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf (Mayer's chapter, Table 2 and Table 3 "Based on Mayer (2021)", read from the PDF).

- [CONFIRMED] "An effect size above 0.40 is considered educationally important." Source: "Following Hattie (2009), we consider any effect size greater than d = 0.40 to be educationally important."
- [CONFIRMED] Coherence 0.86. Source: "supported in 18 out of 19 experimental tests, yielding a median effect size of 0.86". Interesting but irrelevant facts lower learning (seductive details).
- [PARTLY] "A Short is paced by the video, not by the viewer, and that is where the effect is strongest." Source: "the effects may be strongest for learners with low rather than high working memory capacity, when the lesson is system-paced rather than learner-paced". The source says "may be strongest", and lists two other conditions.
- [CONFIRMED] Signaling 0.70. Source: "supported in 26 out of 28 experimental tests, yielding a median effect size of 0.70". Visual signaling includes "arrows, flashing, spotlighting, and pointing"; verbal signaling includes "placing stress on spoken words".
- [PARTLY] "Split the idea into small steps (segmenting, 0.67). This matches the rule in [[scripts]] of one idea per beat." Source: "People learn more deeply when a multimedia message is presented in learner-paced segments rather than as a continuous unit." The test was lightning narrated in "16 10-second segments in which students could press a 'continue' button". The effect size 0.67 is confirmed. The principle is about learner-paced segments. A Short is system-paced. The source does say segmenting "may have stronger effects when ... the lesson is otherwise fast-paced". The match with "one idea per beat" is an inference and is not marked as inferred.
- [CONFIRMED] Modality 1.00: "supported in 18 out of 19 experimental tests, yielding a median effect size of 1.00".
- [CONFIRMED] Multimedia 1.35: "a median effect size of d = 1.35".
- [PARTLY] "A review of 28 science video studies found that faster pacing went with more views." Source https://jcom.sissa.it/article/pubid/JCOM_2403_2025_V01/: "Videos that delivered information at a quicker pace had more views than slow-paced ones." The source is about the pace of information delivery, not about cut rate. The page's next sentences correctly say cut-rate numbers are unverified.
- [CONFIRMED] An OpusClip post claims one cut every 2 to 4 seconds, with no method. Source: "high-performing Shorts average one cut every 2-4 seconds."
- [CONFIRMED] A meta-analysis of 47 studies found a small positive effect (0.314) of background music on learning. Source (Crossref abstract) https://doi.org/10.1177/03057356231153070: "Seventy-one effect sizes from 47 studies" and "a small and positive mean effect size (d = 0.314) in favor of the BM condition". The abstract also says the result "refut[es] existing cognitive load and multimedia learning theories that discourage the use of BM during instruction". "Music is mostly not studied in video" is not from the source and is not marked inferred.
- [PARTLY] Faces: "A review of 41 studies found that learners felt positive about an on-screen instructor, but learning results were mixed. Gaze and gesture cues helped more than the face alone." Source https://pmc.ncbi.nlm.nih.gov/articles/PMC9786415/: "The review analyses 41 empirical studies"; "learners had positive feelings for instructor-present videos"; "the results for cognitive and social learning outputs are inconclusive and mixed". The abstract and conclusion do not say cues helped more than the face alone. The body says guided gaze, pointing and gesture cues drew more attention to the learning content, but does not show better learning overall. The read of this page stopped at character 100,000 of 118,604.
- [PARTLY] Cartoon style: "One experiment on TikTok-style science video found that cartoon-style framing read as condescending to some viewers. A casual tone with pop-culture references scored highest on average." Source https://news.uga.edu/science-on-social-media/: the study showed 12 jellyfish videos to over 1,000 people; "videos with a casual tone and SpongeBob references were more enjoyable". The condescension comment came from some Black focus-group respondents, who said cartoonish, childlike science "dumbs down the content". It is a focus-group remark, not an experiment result. The page says it was read from a press release.
- [CONFIRMED] Instagram lowers the reach of low-resolution video, watermarks, muted audio, borders, mostly-text video and video already posted on Instagram. Source https://about.instagram.com/blog/announcements/instagram-ranking-explained (dated May 31, 2023): "such as low-resolution or watermarked reels, reels that are muted or contain borders, reels that are majority text" and "reels that have already been posted on Instagram".
- Not checked (the page says they are unverified): 58-study coherence meta-analysis, 1.6 seconds between shots, 10 or more unrelated scene changes in 30 seconds.

## 7. captions.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/captions.md

- [CONFIRMED] A review of more than 100 studies found captions improve comprehension, attention and memory. Source https://successforkidswithhearingloss.com/wp-content/uploads/2020/04/Video-Captions-Benefit-Everyone_2015.pdf (Gernsbacher, 2015): "More than 100 empirical studies document that captioning a video improves comprehension of, attention to, and memory for the video."
- [PARTLY] "The effect is strongest for viewers who are not native speakers, who are learning to read, or who are deaf or hard of hearing." Source: "Captions are particularly beneficial for persons watching videos in their non-native language, children and adults learning to read, and for persons who are D/deaf or hard of hearing." The source says "particularly beneficial", not "strongest".
- [CONFIRMED] Verbatim captions worked as well as elaborated ones. Source: "Standard verbatim captions are as effective as more detailed or elaborated captions".
- [CONFIRMED] The review warns that automatic captions have errors. Source: "captions generated via automated speech recognition are not yet without interfering error". The paper is from 2015.
- [CONFIRMED] Redundancy principle effect size 0.10 and on-screen text that repeats narration slightly lowers learning. Source: "supported in 8 out of 12 experimental tests, yielding a median effect size of 0.10 favoring no onscreen text."
- [CONTRADICTED] "Exceptions: short or reworded text, second-language learners, no graphics on screen, and fast pacing." Source: "the redundancy effect can be diminished or even reversed when the lesson is slow-paced or under learner control, the on-screen text is short or in a reworded form, the words are in the learner's second language, or the material lacks graphics." The source says slow-paced or learner control, not fast pacing. Short or reworded text, second-language learners and no graphics are correct.
- [CONFIRMED] "Printed words are acceptable for technical terms." Source (modality section of the same chapter): "printed words may be effective when the verbal material contains technical terms, is in the learner's second language, or when the lesson is learner-paced; whereas spoken words may be effective when the lesson is fast-paced".
- [CONFIRMED] A science video review found subtitles went with more views and shares. Source https://jcom.sissa.it/article/pubid/JCOM_2403_2025_V01/: "videos with subtitles had more views and shares".
- [CONFIRMED] YouTube says automatic captions can have errors from mispronunciations, accents and background noise, and creators should review them. Source https://support.google.com/youtube/answer/6373554: automatic captions "might misrepresent the spoken content due to mispronunciations, accents, dialects, or background noise." The page also says to check and correct them.
- [CONFIRMED] Instagram lowers reach of mostly-text video (see section 6).
- [CONFIRMED] TikTok's ad guidance says "Sound-on is non-negotiable". Source: TikTok SMB Creative Playbook 2025, https://ads.tiktok.com/business/library/TikTok_SMB_Creative_Playbook_2025.pdf, page 22: "Sound-on is non-negotiable – it's part of the TikTok magic." The captions page gives no URL for this claim. The URL is needed.
- [CONFIRMED] No platform publishes pixel values for safe zones; the ad specifications have the numbers in diagrams. Sources: https://support.google.com/google-ads/answer/13547298 gives "1080 x 1920px (vertical)" and says to keep key elements "within the red safe area" in an image, with no margin numbers in the text. https://ads.tiktok.com/help/article/tiktok-reservation-topview?lang=en says "To see safe zone specifications, please download and extract the following zip file."
- [CONFIRMED] The vendor percentages. Source https://strikesocial.com/blog/maximize-ad-visibility-and-cut-through-the-noise-with-safe-zone-guides: YouTube Shorts "15% top, 35% bottom, 4% left, 18% right"; Instagram Reels "14% top, 35% bottom, 6% sides"; TikTok "14% top, 11% left, 22% right, 45% bottom".
- [PARTLY] Working rule (inferred): "keep text and faces inside the area that is clear in all three platforms. That is about 15% from the top, 45% from the bottom and 22% from the right." The rule is marked inferred, which is correct. The numbers for top, bottom and right are the largest values in the vendor table. The rule leaves out the left side. TikTok's left value is 11%, which is larger than YouTube's 4% and Instagram's 6%.
- Not checked: the 75%, 83%, 92% sound-off figures (the page says they were seen only in search summaries) and "Other third-party values conflict with these".

## 8. narration.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/narration.md

- [CONFIRMED] 6.9 million sessions, rates from 48 to 254 words per minute, mean 156; within a length group, engagement rose with speaking rate. Source (Guo et al., read from the PDF): "Speaking rates range from 48 to 254 words per minute (mean= 156 wpm, sd= 31 wpm)." and "Within a particular length range, engagement usually increases (up to 2x) with speaking rate." Note: for 6 to 12 minute videos, "engagement dips in the middle bucket (145-165 wpm)". The page does not mention this.
- [PARTLY] A review of educational video practice "repeats that finding and says 'some research suggests' 185 to 254 words per minute". Source https://doi.org/10.1187/cbe.16-03-0125 (full text from Europe PMC): "some research suggests that it can be important for video narrators to speak relatively quickly and with enthusiasm. In their study examining student engagement with MOOC videos, Guo and colleagues observed that student engagement was dependent on the narrator's speaking rate". The range appears in a table row: "Speaking rates in the 185-254 words per minute range". The phrase "some research suggests" and the range are in different places.
- [CONFIRMED] Personalization 1.00 and modality 1.00. Source: "supported in 13 out of 15 experimental tests, yielding a median effect size of d = 1.00" (personalization); "18 out of 19 ... 1.00" (modality). Note that the source gives a boundary condition: personalization "may not apply for experienced learners or long lessons".
- [CONFIRMED] A casual tone scored highest on average (press release). Source https://news.uga.edu/science-on-social-media/ ("casual tone and SpongeBob references were more enjoyable"). The casual tone was combined with SpongeBob references.
- [CONFIRMED] Voice principle 0.74, human voice better than machine voice, and modern text-to-speech may be more human-like. Source: "supported in 6 out of 7 experimental comparisons, with a median effect size of 0.74. More recently, Craig and Schroder (2017, 2018) found that advances in modern text-to-speech engines can allow them to be more human-like." The source says an "appealing human voice".
- [PARTLY] "In a language-learning study with short videos, an AI voice improved engagement and lowered cognitive load only when it was paired with an AI avatar." Source (Crossref abstract) https://doi.org/10.1007/s10639-025-13654-x: "while both AI voice and AI avatar can improve user engagement independently, a significant improvement in engagement is only observed when both voice and avatar are AI-generated." Same for extraneous cognitive load. The page's sentence is a fair short version. The source says each can improve engagement independently, and the significant result needs both.
- [CONFIRMED] In investment-game experiments, a clone of the participant's own voice raised trust, and telling participants that it was AI did not remove the effect. Source (Crossref abstract) https://doi.org/10.1287/mnsc.2022.03316: "voice-based agents garner significantly greater trust from subjects when imbued with a clone of the subject's voice" and "We find no evidence that AI disclosure attenuates the trust-inducing effect of voice clones."
- [PARTLY] "Cloning your own voice for narration is exempt from YouTube's AI disclosure rule. A clone of another person is not exempt." The first sentence is confirmed ("Cloning one's own voice to create voice overs or dubs"). The second sentence is not stated by YouTube. It follows from "Makes a real person appear to say or do something they didn't do". On platform-policies.md this is marked inferred. On narration.md it is stated as fact. Add "inferred".

## 9. wording.md

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/scripts/wording.md

- [CONFIRMED] Press release exaggeration: 58%, 81%, 86% when the release exaggerated; 17%, 18%, 10% when it did not; correlational. Source https://pmc.ncbi.nlm.nih.gov/articles/PMC4262123: "When press releases contained such exaggeration, 58% (95% confidence interval 48% to 68%)" and "compared with exaggeration rates of 17% (10% to 24%), 18% (9% to 27%), and 10% (0% to 19%)." and "Our study was correlational". The three kinds are advice, causal claims from correlational results, and inference to humans from non-human studies (81% and 86% as the page orders them: causal 81% vs 18%, human inference 86% vs 10%).
- [CONFIRMED] A study of 21 creators found no verifiable source and vague phrases such as "scientists", and recommends naming sources. Source https://jcom.sissa.it/article/pubid/JCOM_2502_2026_A03/: "we selected 21 profiles from the previous batch", "A majority of the videos do not credit verifiable sources", example "scientists believe that this is due to X".
- [NOT FOUND] "A review of health videos on short-video platforms found that videos from health professionals and institutions were more accurate ... The review covers Chinese platforms and a subjective quality scale." The page gives no source for this claim, so it could not be checked.
- [CONFIRMED] A review of 48 experiments: negative effects came mostly from scientists disagreeing; error ranges and probabilities produced positive or no effects. Source (Crossref/Europe PMC abstract) https://doi.org/10.1177/0963662520942122: "We review a diverse range of experimental literature (k = 48...)", "most findings of negative effects ... are from experiments that operationalized uncertainty as disagreement or conflict in science" and "quantified error ranges and probabilities (technical uncertainty) in these studies has had only positive or null effects".
- [CONFIRMED] Five experiments with 5,780 people: trust in numbers and source fell only slightly, mostly for verbal uncertainty. Source https://doi.org/10.1073/pnas.1913678117: "five experiments ... (total n = 5,780)" and "we observed only a small decrease in trust in numbers and trustworthiness of the source, and mostly for verbal uncertainty communication."
- [PARTLY] "Verbal terms such as 'likely' are read very differently by different people. Adding a number reduces the difference." Source https://doi.org/10.1098/rsos.181870 (full text from Europe PMC): "there is considerable variation in how verbal expressions of uncertainty are interpreted, both between different people and within the same person in different contexts. One solution to decrease variability in interpretation could be to supplement verbal expressions with numeric information: research has demonstrated that this can be effective in increasing alignment between people's interpretation and the intended meaning". The source says "can be effective" and gives it as "one solution". The page says "reduces". It is not in the abstract. The page does not mark it as full text.
- [CONFIRMED] More than 2 million messages on X: more uncertain messages were shared less. Source https://doi.org/10.1093/pnasnexus/pgae439 abstract: "a natural language processing analysis of over 2 million social media (Twitter/X) messages about scientific findings revealed that more uncertain messages were shared less often." The paper also has a second study with LLM-generated messages that replicates the pattern.
- [CONFIRMED] Narrative study: narrative read faster and recalled better in one comparison; no consistent advantage in a health meta-analysis. Source https://pmc.ncbi.nlm.nih.gov/articles/PMC4183170: "narrative text was read twice as fast and recalled twice as well" (citing Graesser studies) and "A meta-analysis of many of these health-related narrative studies found mixed results with regard to a net narrative effect."
- [NOT FOUND] Loewenstein's information-gap theory and "One experiment says too little information drives viewers away and too much ends curiosity." No source on the page. Not checked.
- [NOT FOUND] "One science creator says that an obviously planned hook 'will turn viewers away'." No source on the page. Not checked.
- The lists "Which script rules have evidence", "Untested", and "Folklore" are classifications written by the page author. They were not checked against a source.

## 10. hooks.md, section "What platform sources say about hooks"

Path: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/scripts/hooks.md

- [CONFIRMED] YouTube's metric text says viewers "stayed to watch past the initial seconds of a Short". Source https://support.google.com/youtube/answer/9314355.
- [CONFIRMED] The only first-party numbers are in TikTok advertising guidance: introduce the proposition in the first 3 seconds, hook in the first 6 seconds. Source https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en: "Introduce your content proposition in the first 3 seconds for better recall and awareness." and "Prioritize your hook in the first 6 seconds to boost engagement and increase watch time." The page correctly says it is for ads.
- [CONFIRMED] 2023 consultant analysis of 3.3 billion views across 33 channels: fewer than 60% rarely did well; best typically 70% to 90%. Source: https://threadreaderapp.com/thread/1646898356419981315.html (see section 4). The claims "the author sells YouTube consulting" and "the method is not published" were not checked against a source. The thread gives no method in the text that was read.
- [PARTLY] Veritasium separates "legitbait", a framing that the video fully delivers, from "clicktrap", a framing that it does not. Source https://sozai.app/transcript/clickbait-unreasonably-effective/index.md. "Legitbait": "it might sound enticing, but it is legit". "Clicktrap" is offered as an alternative name for "type II clickbait", and the transcript gives no one-sentence definition. The page's definitions are a fair summary but are not quotes.
- [CONFIRMED] Mayer's coherence principle (0.86): interesting but irrelevant material lowers learning (see section 6).
- Not checked: "No source supports or contradicts rule 1 below (twelve words)" and the other "what the research did not find" lines. These are absence claims. They cannot be proven from one page.

## 11. Proposed text corrections

Each correction gives the file, the old text, and the new text.

Correction 1 (platform-policies.md, regardless of how)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/platform-policies.md
- Old: YouTube says its July 2025 change is "a minor update" to the old "repetitious content" rule, and that the rule applies "regardless of how the content was made". Source: https://support.google.com/youtube/thread/356734251
- New: YouTube says its July 2025 change is "a minor update" to the old "repetitious content" rule. YouTube says channels that use AI tools remain eligible for monetization, and that creators must follow the monetization policies. Sources: https://www.youtube.com/watch?v=oqMijeuaWik and https://www.youtube.com/watch?v=uM4M8BzrT4E (the community thread https://support.google.com/youtube/thread/356734251 could not be read in the check).

Correction 2 (platform-policies.md, the examples)
- Old: YouTube's own examples: "narrated stories with only superficial differences between them", and "slideshows that all have the same narration".
- New: YouTube's own examples, spoken in a 2025-07-10 video from YouTube (https://www.youtube.com/watch?v=uM4M8BzrT4E): "Channels that upload narrative stories with only superficial differences between them. Channels that upload slideshows that all have the same narration."

Correction 3 (platform-policies.md, the parts of the policy)
- Old: The YouTube monetization policy has these parts: inauthentic content, off-putting content, AI personas on sensitive topics, and reused content.
- New: The YouTube monetization policy has these parts: generic or repetitive content (earlier called "inauthentic content" and before that "repetitious content"), unsatisfying or off-putting content, AI personas related to sensitive topics, and reused content.

Correction 4 (platform-policies.md, the effective date)
- Old: Since about 2026-10-01, YouTube's Shorts recommendations reduce the reach of content re-uploaded from other creators without significant changes.
- New: YouTube announced about 2026-10-01 that its Shorts recommendations will reduce the reach of channels that mainly aggregate or re-upload other creators' clips without significant changes. YouTube has not given a rollout date.

Correction 5 (platform-policies.md, music revenue)
- Old: YouTube: when a Short uses a licensed track from YouTube's own Shorts tools, the revenue is split with music licensing and the creator's allocation is not reduced.
- New: YouTube: when a Short has music from YouTube's music partners, part of the revenue goes to music licensing. With one track, half of the revenue from the Short's engaged views goes to the Creator Pool. With two tracks, one third. The creator's share of the pool is not reduced.

Correction 6 (platform-policies.md, AI disclosure list)
- Old: It generates a realistic scene that did not happen.
- New: It generates a realistic scene that did not happen. (new list item) It creates music that is the main focus of the video.
- Also change "These cases" intro or the reviewer list in "What the reviewer checks" so that an AI-generated music track that is the main focus of a short needs the disclosure.

Correction 7 (platform-policies.md, citation for penalties)
- Old: YouTube can add an AI label itself when the creator does not disclose. Repeated non-disclosure can lead to penalties up to suspension from the Partner Program. Source: https://support.google.com/youtube/answer/15447836
- New: YouTube can add an AI label itself when the creator does not disclose. Source: https://support.google.com/youtube/answer/15447836. Creators who consistently do not disclose can face penalties, including removal of content or suspension from the Partner Program. Source: https://support.google.com/youtube/answer/14328491

Correction 8 (platform-policies.md and length.md, Instagram 3 minutes)
- Files: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/platform-policies.md and /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/length.md
- Old: Reels can be up to 3 minutes in the editor. / up to 3 minutes in the editor.
- New: Reels can be up to 3 minutes in the editor for creators in the United States. The source page does not give the limit for other countries.

Correction 9 (platform-policies.md, Partner Program watch hours)
- Old: Shorts do not count toward the watch hours.
- New: Watch hours from Shorts do not count toward the watch-hour thresholds.
- Old: Until 2027-02-01, a new channel can join through Shorts with 1,000 subscribers and 10 million valid public Shorts views in 90 days.
- New: Until 2027-02-01, a new channel can join through Shorts with 1,000 subscribers and 10 million qualified Shorts views in 90 days.
- Old: eligible creators earn a direct 45% share in addition to the pool.
- New: eligible creators can earn a direct 45% revenue share from those placements.

Correction 10 (length.md, 5 second minimum)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/length.md
- Old: **YouTube Shorts:** 5 seconds to 3 minutes, for uploads on or after 2024-10-15. The video must be square or vertical.
- New: **YouTube Shorts:** up to 3 minutes, for uploads on or after 2024-10-15. The video must be square or vertical. The cited pages give no general minimum length. The 5 second minimum on the help page is for the "Edit with AI" feature only.

Correction 11 (length.md, TikTok ad length citation)
- Old: Source: https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en  (on the line "TikTok advertising guidance says ads can be up to 60 seconds ...")
- New: Source: https://ads.tiktok.com/business/library/TikTok_SMB_Creative_Playbook_2025.pdf, page 22.
- Also in captions.md, add this source for the "Sound-on is non-negotiable" sentence.

Correction 12 (length.md, Galloway)
- Old: Most Shorts in the study were 20 to 40 seconds.
- New: Most creators in the study made Shorts of 20 to 40 seconds.
- Old: A review of 28 small studies on different platforms.
- New: A review of 28 studies on different platforms.

Correction 13 (metrics.md, previous name)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/metrics.md
- Old: It was previously named "Viewed vs. swiped away".
- New: It appears to be the metric that YouTube staff called "view versus swiped away" in 2023 (inferred; the help page does not state a previous name).
- Old: The recommendation system for Shorts uses watch history, search history, subscriptions, likes, dislikes, "not interested" and satisfaction surveys, not only watch time.
- New: YouTube's recommendation system uses watch history, search history, subscriptions, likes, dislikes, "not interested" and satisfaction surveys, not only watch time. The help page says the Shorts feed is personalized. It does not give a Shorts-only list.
- Old: One analyst claims Shorts older than about 28 to 30 days receive fewer impressions. YouTube has not confirmed it.
- New: Add the source of the analyst's claim, or delete the sentence. No source is on the page.

Correction 14 (captions.md, the contradicted exception)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/captions.md
- Old: Exceptions: short or reworded text, second-language learners, no graphics on screen, and fast pacing.
- New: Exceptions: short or reworded text, second-language learners, no graphics on screen, and a slow-paced lesson or one that the learner controls.
- Old: The effect is strongest for viewers who are not native speakers, who are learning to read, or who are deaf or hard of hearing.
- New: Captions are particularly beneficial for viewers who are not native speakers, who are learning to read, or who are deaf or hard of hearing.

Correction 15 (captions.md, safe-zone working rule)
- Old: That is about 15% from the top, 45% from the bottom and 22% from the right.
- New: That is about 15% from the top, 45% from the bottom, 22% from the right and 11% from the left.

Correction 16 (editing-and-visuals.md, segmenting and coherence)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/editing-and-visuals.md
- Old: 3. **Split the idea into small steps (segmenting, 0.67).** This matches the rule in [[scripts]] of one idea per beat.
- New: 3. **Split the idea into small steps (segmenting, 0.67).** Mayer's tests used learner-paced segments, where the learner pressed a "continue" button. A Short is not learner-paced. Applying this to one idea per beat is inferred.
- Old: A Short is paced by the video, not by the viewer, and that is where the effect is strongest.
- New: A Short is paced by the video, not by the viewer. Mayer says the coherence effect "may be strongest" when the lesson is system-paced.

Correction 17 (editing-and-visuals.md, faces and cartoon style)
- Old: Gaze and gesture cues helped more than the face alone.
- New: The body of the review reports that guided gaze, pointing and gesture cues drew more attention to the learning content. The review does not show that they produced better learning overall.
- Old: One experiment on TikTok-style science video found that cartoon-style framing read as condescending to some viewers.
- New: In a University of Georgia study of 12 jellyfish videos, some focus-group respondents said cartoonish, childlike science "dumbs down the content". This was a focus-group comment, not a survey result.
- Old: Music is mostly not studied in video.
- New: Delete, or mark as inferred. The abstract of the music meta-analysis does not say this.

Correction 18 (editing-and-visuals.md, pacing)
- Old: A review of 28 science video studies found that faster pacing went with more views.
- New: A review of 28 science video studies found that videos that delivered information at a quicker pace had more views. The review does not give a cut rate.

Correction 19 (titles-and-descriptions.md and hooks.md, Veritasium)
- Files: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/publishing/titles-and-descriptions.md and /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/scripts/hooks.md
- Old: Veritasium separates a title that the video fully delivers ("legitbait") from one it does not ("clicktrap"). The channel found that clearer titles often performed better.
- New: Veritasium calls a title that is enticing but accurate "legitbait", and proposes "clicktrap" as a name for misleading "type II clickbait". The host says "the more clickable titles and thumbnails often better represent the content of the video", and gives examples of videos that were retitled to be clearer and gained views.
- Old (titles page, thumbnails bullet): A creator on a YouTube page said 99.9% of views come from the Shorts feed.
- New: A creator on a YouTube page said "Thumbnails are not important because 99.9% of the views are coming from the Shorts feed", and also said thumbnails are "very important" for channel marketing and branding.

Correction 20 (wording.md, uncertainty)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/scripts/wording.md
- Old: Verbal terms such as "likely" are read very differently by different people. Adding a number reduces the difference. Source: https://doi.org/10.1098/rsos.181870
- New: Verbal terms such as "likely" are read with considerable variation by different people. The review says supplementing a verbal term with numeric information can be effective in increasing alignment between people's reading and the intended meaning. Source: https://doi.org/10.1098/rsos.181870 (full text, not the abstract).
- Add a source for each of these claims, or delete them: the review of health videos on short-video platforms; Loewenstein's information-gap theory and the experiment on too little or too much information; the science creator who says a planned hook "will turn viewers away".

Correction 21 (narration.md, clone of another person)
- File: /Users/eronsalling/Developer/ESTech/science-shorts/context/knowledge/video/narration.md
- Old: A clone of another person is not exempt.
- New: A clone of another person is not covered by the exemption (inferred: YouTube names only "one's own voice").
- Old: A review of educational video practice repeats that finding and says "some research suggests" 185 to 254 words per minute.
- New: A review of educational video practice repeats that finding. It says "some research suggests" narrators should speak relatively quickly, and its table gives a range of 185 to 254 words per minute.

Correction 22 (narration.md and length.md, speaking-rate nuance)
- Old (narration.md): Within a length group, engagement rose with speaking rate.
- New: Within a length group, engagement usually rose with speaking rate. For 6 to 12 minute videos, engagement was lower in the 145 to 165 words per minute group than in slower groups.
