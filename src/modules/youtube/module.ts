import { Action, Module } from '@eeeron/core';
import { z } from 'zod';
import { PublishMetadataSchema } from '../../mastra/schemas';
import { YouTubeClient } from './youtube-client';

export default class YoutubeModule extends Module {
  readonly id = 'youtube';
  readonly name = 'YouTube';
  readonly version = '1.0.0';
  readonly description =
    'Uploads videos to the YouTube channel and reads the statistics and top comments of its recent uploads. Needs YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET and YOUTUBE_REFRESH_TOKEN.';

  readonly actions = {
    upload: new Action({
      title: 'Upload video',
      kind: 'write',
      description: 'Uploads an mp4 file to the channel and returns the new video id.',
      input: z.object({
        filePath: z.string().min(1),
        metadata: PublishMetadataSchema,
        settings: z.object({
          privacyStatus: z.enum(['private', 'unlisted', 'public']),
          categoryId: z.string().describe('YouTube category id. 28 is "Science & Technology".'),
          madeForKids: z.boolean(),
          language: z.string().describe('Language code of the title, description and audio, such as "en".'),
        }),
      }),
      approval: { reason: 'Publishes a video to the YouTube channel, where other people can see it.' },
      run: ({ filePath, metadata, settings }) => YouTubeClient.fromEnv().upload(filePath, metadata, settings),
    }),
    'recent-video-signals': new Action({
      title: 'Recent video signals',
      kind: 'read',
      description: 'Returns the views, likes, comment count and top comments of the most recent uploads.',
      input: z.object({
        maxVideos: z.number().int().positive(),
        maxComments: z.number().int().min(0).describe('Most comments to read for each video.'),
      }),
      run: ({ maxVideos, maxComments }) => YouTubeClient.fromEnv().recentVideoSignals(maxVideos, maxComments),
    }),
  };
}
