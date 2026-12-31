---
title: Scenes
description: Rules for animated scenes made of stickers, text, emoji, bubbles and shapes over a background, for the scene writer and the scene check agent.
---

# Scenes

The `scene-writer-agent` and the `scene-check-agent` read this page. Parent page: [[scripts]]. Related pages: [[video/captions]] and [[video/editing-and-visuals]].

A scene is one shot of the video. It has a background (a photo or a video of the run, or a colour) and layers on top. The workflow builds every scene as a Shotcut project and renders a preview. A human reviews each preview.

## Limits the code checks

The prompt gives the numbers. The code checks every scene, and the reviewer sees each failed check.

- Words: at most the given number of words in one text or bubble layer. The default is 6.
- Moving layers: at most the given number of layers moving at the same time. The default is 3. A layer moves when its keyframes change its position, size or rotation, or when it has an idle motion.
- Safe zone: text and bubble layers stay inside the frame minus the text margins. Every other layer stays inside the frame minus the smaller layer margins, unless the layer has allowOffFrame because it enters or leaves from the edge.
- Every id must exist: candidate ids, asset ids and font ids.
- Every scene lasts exactly as long as its shot.

## Safe zone

The margins in the prompt are what the code checks. The text margins follow the working rule in [[video/captions]]: about 15% from the top, 45% from the bottom and 22% from the right, which is the area that is clear in YouTube Shorts, Instagram Reels and TikTok. The code cannot find faces, so keep the face of a subject inside the text margins too. Other layers, such as a large sticker, may go lower, because the app buttons cover them only in part. Neither set of numbers was tested on a published Short.

## Readable text

- Use the text outline, or put the text on a bubble or a shape, so that the text has contrast with every frame of the background.
- Use a text size of at least 0.05 of the frame height.
- Keep text on screen long enough to read it twice. About 0.4 seconds per word is the minimum.

## One idea per scene

- A scene shows one idea of the narration. Layers enter when the narration names their idea.
- Do not fill the screen with text. Instagram lowers the reach of mostly-text video. See [[video/captions]].
- Text repeats the key word or number, not the whole narration. See the redundancy principle in [[video/captions]].

## Accuracy

- The real subject of a claim, such as an animal, a plant or a cell, is always shown with a licensed photo, video or sticker of that subject.
- A generated image, clipart, an emoji or a shape never shows the real subject. Use them only for ideas, arrows, labels and jokes.
- A bubble on an animal is a joke or a thought, never a claim about what the animal does.
