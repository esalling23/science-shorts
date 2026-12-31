/* ------------------------------------------------------------------ */
/* 9. Publish to YouTube                                               */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { PublishedLog } from '../../../../modules/store';
import YoutubeModule from '../../../../modules/youtube/module';
import { ReviewedSchema } from '../../../schemas';

const youtubeModule = new YoutubeModule();

export const publishToYouTube = createStep({
  id: 'publish-youtube',
  description: 'Uploads the approved video to the YouTube channel.',
  inputSchema: ReviewedSchema,
  outputSchema: z.object({ videoId: z.string(), url: z.string(), title: z.string() }),
  execute: async ({ inputData }) => {
    const { ctx, videoPath, metadata } = inputData;
    const { config } = ctx;
    const videoId = await youtubeModule.actions.upload.execute({
      filePath: videoPath,
      metadata,
      settings: {
        privacyStatus: config.youtube.privacyStatus,
        categoryId: config.youtube.categoryId,
        madeForKids: config.youtube.madeForKids,
        language: config.content.language,
      },
    }, {
      // A person approved the rendered video and its metadata in the review just before this step.
      approval: { approvedBy: 'review:video-review' },
    });
    const url = `https://www.youtube.com/shorts/${videoId}`;
    await new PublishedLog(config.feedback.publishedLogPath).add({
      topic: ctx.topic,
      title: metadata.title,
      videoId,
      url,
      publishedAt: new Date().toISOString(),
    });
    return { videoId, url, title: metadata.title };
  },
});
