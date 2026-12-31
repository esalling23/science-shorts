import { createWorkflow } from '@mastra/core/workflows';
import { prepareRun } from './steps/0-prepare-run';
import { researchTopic } from './steps/1-research-topic';
import { scriptReviewCycle } from './steps/3b-review-script';
import { findMedia } from './steps/4-identify-content';
import { mediaReviewCycle } from './steps/4b-review-media';
import { createStoryboard } from './steps/5-create-storyboard';
import { storyboardReviewCycle } from './steps/7-review-storyboard';
import { generateNarration } from './steps/6-generate-narration';
import { generateMusic } from './steps/6b-generate-music';
import { musicReviewCycle } from './steps/6c-review-music';
import { cutOutStickers, stickerReview } from './steps/6d-stickers';
import { sceneReviewCycle, writeScenes } from './steps/6e-scenes';
import { renderVideo } from './steps/8-render-video';
import { buildPublishMetadata, videoReview } from './steps/9-video-review';
import { publishToYouTube } from './steps/10-publish';


/* ------------------------------------------------------------------ */
/* Workflow                                                            */
/* ------------------------------------------------------------------ */

export const produceShortWorkflow = createWorkflow({
  id: 'produce-short',
  description: 'Researches, writes and reviews a script with an agent and a human, finds and reviews media, storyboards, narrates, generates and reviews music, and renders a short science video, waits for human approval, then uploads it to YouTube.',
  inputSchema: prepareRun.inputSchema,
  outputSchema: publishToYouTube.outputSchema,
})
  .then(prepareRun)
  .then(researchTopic)
  .dountil(scriptReviewCycle, async ({ inputData }) => inputData.humanFeedback === undefined)
  .then(findMedia)
  .dountil(mediaReviewCycle, async ({ inputData }) => inputData.mediaFeedback === undefined)
  .then(createStoryboard)
  .dountil(storyboardReviewCycle, async ({ inputData }) => inputData.storyboardFeedback === undefined)
  .then(generateNarration)
  .then(generateMusic)
  .dountil(musicReviewCycle, async ({ inputData }) => inputData.musicFeedback === undefined)
  .then(cutOutStickers)
  .then(stickerReview)
  .then(writeScenes)
  .dountil(sceneReviewCycle, async ({ inputData }) => inputData.sceneFeedback === undefined)
  .then(renderVideo)
  .then(buildPublishMetadata)
  .then(videoReview)
  .then(publishToYouTube)
  .commit();
