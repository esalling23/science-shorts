---
title: Script hooks
description: Hook patterns for the opening line of a short, from an analysis of 1000+ viral short-form hooks, with the rules the script reviewer applies.
---

# Script hooks

The hook is the first sentence of the narration, spoken in roughly the first two seconds. It decides whether the rest of the script is heard. Parent page: [[scripts]].

## Source and how much to trust it

Everything in the "Patterns" section below comes from one Reddit post: "I analyzed 1000+ viral hooks and found some patterns not enough people talk about", by u/Shani_9, posted to r/SocialMediaMarketing on 2025-09-17. Full URL: https://www.reddit.com/r/SocialMediaMarketing/comments/1njfv8a/i_analyzed_1000_viral_hooks_and_found_some/

How the author built the set, from their replies in that thread:

- Hooks came from short-form video on TikTok, Instagram and LinkedIn. YouTube was not in the set.
- The mix was about 70% posts with over 1,000,000 views, and 30% "outliers" from smaller creators: at least 100,000 views from an account with at least five times fewer followers than the video had views.
- The hooks were collected by hand, not scraped.

Treat this as one practitioner's hand-curated observation, not a measurement. The author collected the set to train a commercial hook-writing tool they name in the thread ("Captain Hook AI"), so there is an incentive behind the framing. The one percentage given, "~30% of top performers", is self-reported with no published method behind it. Platform mismatch matters too: this channel publishes YouTube Shorts, which the set did not include.

Use the patterns as craft to try. Do not cite the percentage as evidence in a review.

## Patterns

### 1. Contradiction and contrast

Put two statements in tension and leave the tension open. The author found this in about 30% of the top performers in their set.

Their examples, quoted:

- "I'm drunk, but Imma do my best to tell this story"
- "Terrified? Absolutely. Ready? Not really. Worth it? 100%."

Their stated reason: an unresolved tension is hard to scroll past.

### 2. The specificity effect

Narrow the opening to one person's exact situation instead of addressing an audience. The author's claim is that the stranger and more specific the detail, the more people recognise themselves in it, because the detail reads as lived rather than written.

Their example pair, quoted:

- Generic: "If you ever get bloated after a meal..."
- Specific: "If you've ever secretly unbuttoned your jeans at dinner and hoped no one noticed - this is for you"

### 3. Timeframe tension

State an amount of change against an unexpectedly short span of time. The author says this appeared in almost every major growth-story hook in their set.

Their examples, quoted:

- "3 years of back progress in 30 seconds"
- "Three months ago I had 0 followers, today I'm at 211K"

### 4. POV as advice in disguise

The POV hooks that worked in their set were not really points of view. They were instructions dressed as a scenario the viewer recognises.

Their examples, quoted:

- "POV: you figured out how to not pay a fortune for drinks at festivals"
- "POV: You don't feel like cooking, but still want a home-cooked meal"

Their stated reason: a viewer who thinks they are relating to a scene has their guard down in a way a viewer being taught does not.

Counter-signal from the same thread: a commenter replied that seeing "POV" makes them scroll away immediately because they assume the video is not genuine. The pattern is contested, and on a science channel it reads as borrowed from a different kind of content. Use it rarely, if at all.

## The trend the author reports

> "there's a shift away from 'guru' hooks toward ones that don't feel like hooks at all. Everything I've collected in 2025 points to the same trend: The best hooks read like genuine human moments someone just happened to articulate perfectly."

This is the part of the post that matters most here. A hook that announces itself as a hook ("Here are 3 things you didn't know about...") is a weaker opening than one that sounds like a person saying a true, strange thing out loud.

## What platform sources say about hooks

This section comes from a separate research pass, with the full source list in `docs/research/short-form-video-guidance.md`. It was written on 2026-12-24.

- **No platform publishes a hook duration for organic Shorts.** YouTube's own metric text says only that viewers "stayed to watch past the initial seconds of a Short". The number of seconds is not published. Source: https://support.google.com/youtube/answer/9314355
- **"You have 3 seconds" has no primary source for organic Shorts.** The only first-party numbers are in TikTok advertising guidance: introduce the proposition in the first 3 seconds, and put the hook in the first 6 seconds. Source: https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en. That guidance is for ads. Do not cite it as a rule for a Short.
- **A dramatic visual that is not the topic weakens the short.** Mayer's coherence principle (effect size 0.86) found that interesting but irrelevant material lowers learning. Do not choose the opening visual for drama alone. It has to show the subject of the hook. Source: https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf

What the research did not find:

- No source supports or contradicts rule 1 below (twelve words).
- No source tested the "Did you know" ban in rule 4. That ban comes only from the Reddit post above.
- No source tested whether a call to action in an organic science Short changes retention. Rule 5 and the close rule in [[scripts]] stay as they are, and the channel can test them with its own analytics.

## How this applies to a science short

The patterns above were collected from personal-story content. Translating them to a factual channel changes what each one is allowed to do.

- **Contradiction** works directly, because real science is full of it. The two halves must both be true and both be in the research. "It has no brain, and it can learn" is a contradiction hook. "It has no brain, but it might be smarter than you" is not, because the second half is not a finding.
- **Specificity** moves from the viewer's life to the subject. Replace the category with the individual: not "some deep-sea fish", but "a fish that lives four kilometres down and has never seen light".
- **Timeframe tension** is a real property of the subject rather than a claim about the creator. "It regrows its whole body in three days" is the science-short version. Never use a timeframe from the channel's own growth.
- **POV** is the weakest fit. Prefer stating the strange fact plainly.

## Rules for a hook on this channel

1. The hook is one sentence, and it is under about twelve words.
2. The hook states something that is in the research, with a source. A hook is a claim, and it is checked like every other claim.
3. The hook never overstates. If the research says "may", the hook does not say "does".
4. No question hooks that the viewer cannot answer ("Did you know...?", "What if I told you...?"). These are the "guru" shape the author reports is fading.
5. No call to engagement in the hook.
6. The payoff for the hook arrives by the second or third beat.

## What the reviewer checks

The `script-reviewer-agent` rejects a hook when any of these is true:

- It makes a claim the research does not support, or supports more weakly than the hook states.
- It is longer than one sentence.
- It opens with "Did you know", "What if I told you", "Here are", or a number of listed items.
- It asks the viewer to comment, follow or subscribe.
- The script never pays it off.

A hook that is merely dull is a note to the writer, not a rejection, unless the whole script is also dull.
