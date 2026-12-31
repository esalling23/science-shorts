---
title: Platform policies
description: YouTube, TikTok and Instagram rules that can block a science short or its earnings - inauthentic content, AI personas, re-uploads, AI disclosure, copyright on Shorts over one minute, music, Partner Program thresholds.
---

# Platform policies

These are the platform rules that decide whether a short can be published, recommended and monetized. The channel publishes YouTube Shorts first, so YouTube has the most detail. Parent page: [[scripts]].

Every rule below comes from a platform page that was read on 2026-12-24, unless the text says it is unverified. Policies change. Before a rule decides whether a short is published, read the current page. The research notes with every source are in `docs/research/short-form-video-guidance.md`, `docs/research/platform-sources-second-pass.md` and `docs/research/craft-evidence-second-pass.md`.

## The main risk: mass-produced content

The YouTube monetization policy has these parts: generic or repetitive content (earlier called "inauthentic content", and before that "repetitious content"), unsatisfying or off-putting content, AI personas related to sensitive topics, and reused content. Source: https://support.google.com/youtube/answer/1311392. The page was read directly on 2026-12-25 and its headings match these names.

YouTube says its July 2025 change is "a minor update" to the old "repetitious content" rule. YouTube says channels that use AI tools remain eligible for monetization, and that creators must follow the monetization policies. Sources: https://www.youtube.com/watch?v=oqMijeuaWik and https://www.youtube.com/watch?v=uM4M8BzrT4E

Not allowed:

- Mass-produced, generic or repetitive content.
- Templated content with minimal variation across videos.
- AI content made from generic templates that gives the impression of mass production.
- YouTube's own examples: "Channels that upload narrative stories with only superficial differences between them. Channels that upload slideshows that all have the same narration." (spoken in a video from YouTube dated 2025-07-10, https://www.youtube.com/watch?v=uM4M8BzrT4E).

Allowed: a recurring intro or outro, series with distinct storylines, and AI tools used to improve storytelling.

This pipeline produces videos automatically, so this is the policy most likely to affect it. What follows for the agents:

- Each short needs its own story and its own visual plan. Changing only the topic in a fixed template is the pattern the policy describes. This is inferred from the examples above. YouTube gives no numeric test.
- The visuals have to show the subject. A slideshow with the same narration style is a named example. This matches the rule in [[scripts]] that the visual plan is a scene, not a slideshow.
- The `script-reviewer-agent` must flag a script that has the same structure and sentence patterns as the previous scripts on the channel.

## AI personas on sensitive topics

Channels that use AI-generated personas presenting as human experts to give advice on health, legal, finance or politics "will not be allowed to monetize". Source: https://support.google.com/youtube/answer/1311392 (read directly). A YouTube video description confirms the three groups. Source: https://www.youtube.com/watch?v=14Vm0CiyUVE. Only its description was read.

YouTube does not define "persona". Open: whether a narrator that is a clone of the channel owner's voice, speaking about a health topic, counts. The risk is inferred, not stated by YouTube. Until YouTube says otherwise, the `script-reviewer-agent` flags any script that gives medical, legal, financial or political advice to the viewer, and a human reviews it.

## Re-uploads and reused content

- YouTube requires commentary or transformation when a video uses another creator's material, even with permission. Source: https://support.google.com/youtube/answer/1311392
- YouTube announced about 2026-10-01 that its Shorts recommendations will reduce the reach of channels that mainly aggregate or re-upload other creators' clips without significant changes. YouTube has not given a rollout date. Source: https://9to5google.com/2026/10/02/youtube-wont-recommend-unoriginal-shorts/ YouTube gives no ratio, look-back period or definition of "significant". Sources: https://support.google.com/youtube/thread/470890423/prioritizing-original-content-on-shorts and https://www.youtube.com/watch?v=SmT_pTMF2ms
- Monetization excludes non-original Shorts, such as unedited clips and compilations with no original content added. Source: https://support.google.com/youtube/answer/12504220
- YouTube advised against deleting and reposting a video, because it can look like spam. Source: https://www.youtube.com/watch?v=n3jsYK_-aRU (2023 interview).

For the `media-scout-agent`: the narration, the script and the edit are the transformation. A clip that is the main content of a short and has no new narration is not acceptable.

## Copyright on Shorts longer than one minute

Shorts can be up to 3 minutes long, for uploads on or after 2024-10-15. A Short longer than 1 minute that has any active copyright claim is blocked worldwide, is not recommended, and cannot earn revenue. Source: https://support.google.com/youtube/answer/15424877

For the `media-scout-agent`: any short over 60 seconds must use only media and music that cannot receive a claim. The media source rules in the project memory also apply: commercial use must be allowed.

## Music

- YouTube: only music and sound effects from the YouTube Audio Library are known to YouTube to be copyright-safe. Downloaded Audio Library tracks are not claimed through Content ID. Source: https://support.google.com/youtube/answer/3376882
- YouTube: for a Short longer than 1 minute, most Shorts Audio Library songs can be used for up to 90 seconds, and some for 60 or 30 seconds. Source: https://support.google.com/youtube/answer/15424877
- YouTube: when a Short uses a licensed track from YouTube's own Shorts tools, part of the revenue goes to music licensing. With one track, half of the revenue from the Short's engaged views goes to the Creator Pool. With two tracks, one third. The creator's share of the pool is not reduced. Source: https://support.google.com/youtube/answer/12504220
- TikTok: the Commercial Music Library has 1 million pre-cleared songs and is free for businesses. The page says businesses cannot use the general music library for commercial use, including organic content. Source: https://ads.tiktok.com/help/article?aid=10005905. Whether a science channel counts as a business is not stated.
- Instagram: no first-party page could be read. Open.
- Music made in-house or with a tool that grants commercial rights avoids the problem. This was not researched.

## AI disclosure

YouTube requires the creator to disclose realistic content that was altered or made with AI in these cases:

- It makes a real person appear to say or do something they did not.
- It alters footage of a real event or place.
- It generates a realistic scene that did not happen.
- It creates music that is the main focus of the video. This applies if the pipeline ever generates music with AI.

YouTube does not require disclosure for AI used for scripts, outlines, titles, thumbnails, captions, repair, upscaling, filters and idea generation, for content that is not realistic, and for cloning your own voice for a voiceover or a dub. Source: https://support.google.com/youtube/answer/14328491

What follows for this channel:

- **AI-written scripts need no disclosure.**
- **The narration voice needs no disclosure.** The narration is a clone of the channel owner's own voice, which the exemption covers. If the narration ever uses a clone of another person, the exemption does not apply and the rules must be checked again before publishing. This conclusion is inferred from the page wording. The AI persona rule above is a separate rule.
- **Realistic generated images or video need disclosure.** If the `media-scout-agent` ever uses a generated image or clip that looks like real footage, for example a photorealistic animal that was never filmed, the short needs the disclosure. Real photographs, real footage and clearly non-realistic illustration do not. Whether the project's sticker-style cutouts count as "not realistic" is not decided. Open.

YouTube can add an AI label itself when the creator does not disclose. Source: https://support.google.com/youtube/answer/15447836. Creators who consistently do not disclose can face penalties, including removal of content or suspension from the Partner Program. Source: https://support.google.com/youtube/answer/14328491

TikTok: "We require creators to label AIGC that shows realistic-appearing scenes or people." Source: https://www.tiktok.com/transparency/en/supporting-responsible-transparent-ai-generated-content/. The first pass reported an exemption for cartoons and text-to-speech. No page that was read confirms it. Do not rely on it.

## Partner Program thresholds

Source for this section: https://support.google.com/youtube/answer/72851 and https://support.google.com/youtube/answer/12843009.

Until 2027-02-01, a new channel can join through Shorts with 1,000 subscribers and 10 million qualified Shorts views in 90 days. The other path is 1,000 subscribers and 4,000 watch hours in 12 months.

From 2027-02-01:

- A new creator needs 1,000 subscribers and either 8,000 qualified watch hours in 365 days, or 20 million qualified Shorts views in 90 days. Watch hours from Shorts do not count toward the watch-hour threshold. Creators already in the program are not affected.
- To earn from the Shorts Creator Pool, a channel needs 10 million qualified Shorts views in 90 days. A channel below this keeps its other earnings.
- To stay active, a channel needs one of: 1,000 qualified watch hours in 365 days, 1 million qualified Shorts views in 90 days, or two long-form uploads or five Shorts every 90 days.
- When an advertiser targets five or fewer channels with Shorts ads, eligible creators earn a direct 45% revenue share from those placements.

A channel that joins before 2027-02-01 under the 10 million path avoids the higher entry threshold. This is inferred from the pages.

Since 2025-03-31 a Short view counts when the Short starts or replays. The earlier metric is now called "engaged views", and the Partner Program uses it. Source: https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted

## TikTok Creator Rewards

A 2024 post says the program rewards videos over a minute long. The creator must be 18 or older, with 10,000 followers and 100,000 views in the last 30 days. Source: https://newsroom.tiktok.com/introducing-the-new-creator-rewards-program. The post is from 2024, and the current rules were not read. Read the current TikTok page before publishing there.

## Instagram Reels

- Reels can be up to 3 minutes in the editor for creators in the United States. The source page does not give the limit for other countries. Source: https://creators.instagram.com/blog/the-latest-with-instagram
- Accounts that primarily post unoriginal content stop being recommended. They regain eligibility when "a significant percentage" of recent posts are original, measured over a rolling 30 days. No number is given. A border, watermark, subtitles or a caption credit does not make a repost original. Source: https://creators.instagram.com/blog/rewarding-original-creators-on-instagram
- Instagram's test for originality: if someone could remove your contribution and the content would be virtually the same, it needs more of you in it. Narration, a storyline or creative graphics that re-contextualize count. Source: https://creators.instagram.com/original-content-guidelines
- The figure "10 unoriginal posts in 30 days" appeared in a press report. It does not appear on Instagram's own pages. Do not use it.

## What the reviewer checks

The `script-reviewer-agent` flags a script when any of these is true:

- Its structure and phrasing repeat the previous scripts on the channel with only the topic changed.
- It depends on media that is the main content of the short but is not transformed by the narration.
- It gives medical, legal, financial or political advice to the viewer.
- Its visual plan calls for a realistic generated scene, or for AI-generated music that is the main focus of the video, and the plan does not say that the short needs the AI disclosure.
