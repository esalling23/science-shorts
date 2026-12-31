---
title: Scripts
description: How a narration script for a science short is written and judged: beats, the five channel values, script shape and writing rules.
---

# Scripts

How a narration script for a science short is written and judged on this channel. The `scriptwriter-agent` writes against this page, and the `script-reviewer-agent` checks against it. Child pages hold the detail: [[scripts/hooks]] covers the opening line. [[scripts/wording]] covers claims, uncertainty and sources. [[scripts/creative]] covers originality, series and tone. [[topics]] covers how a topic is found and chosen. [[video/length]], [[video/editing-and-visuals]], [[video/captions]] and [[video/narration]] cover the video itself. [[publishing/platform-policies]] covers the platform rules that can block a short or its earnings. [[publishing/titles-and-descriptions]] and [[publishing/metrics]] cover publishing.

## What a script is in this project

A script is a list of beats. Each beat has two fields:

- `narration`: the words that are spoken. These go to ElevenLabs text to speech in step 6 of the `produce-short` workflow.
- `visual`: a plain description of what is on screen during that narration. The `media-scout-agent` turns this into stock search queries in step 4, so it has to describe a thing that can be photographed or filmed, not an abstraction.

The whole script has to fit the word budget set in `script` in `VideoConfig` (see `src/config/video-config.ts`). The word count is checked in code in step 3, not by the reviewer agent, so a script over budget is rejected whatever the reviewer says about it.

## The five values this channel is judged on

From `VISION.md`, in this order when they conflict:

1. **Accurate.** Every claim traces to a source the `research-agent` returned. A claim with no source is cut, not softened.
2. **Informative.** The viewer leaves knowing one thing they did not know.
3. **Unique.** The angle is not the first thing a search returns on the topic.
4. **Fun.** Spoken register, not written register.
5. **Creative.** The visual plan is a scene, not a slideshow.

Accuracy outranks every hook technique on [[scripts/hooks]]. A hook that overstates a finding is a rejection, not a trade-off.

## Shape of a script

- **Hook.** The first sentence. See [[scripts/hooks]].
- **Turn.** The second or third beat gives the viewer the fact that makes the hook pay off. Do not hold the payoff to the end: a short-form viewer who has not been paid by the middle has already scrolled.
- **Body.** The mechanism, in one or two beats. This is where the "informative" value is earned.
- **Close.** One line. No call to action, no "follow for more", no "which one surprised you". Those read as guru content, which the audience now discounts.

## Writing rules

- Write for the ear. Read each beat aloud: if you run out of breath, split it.
- One idea per beat. A beat with two ideas cannot be given one visual.
- Numbers get a comparison, not a unit alone. "Forty times its own body weight" lands; "0.4 newtons" does not.
- Name the organism or object the first time, then use a short name after.
- No "scientists say" or "studies show" without naming who and when. If the research does not support naming them, the claim is not ready.
- Never claim a thing is the first, the only, or the fastest unless the research says so in those words.
