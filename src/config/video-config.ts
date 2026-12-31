import { z } from 'zod';
import { DiscoverySourceSchema } from '../modules/discovery/types';
import { CloudRunMusicSettingsSchema } from '../modules/music/settings';
import { CloudRunNarrationSettingsSchema } from '../modules/narration/settings';
import { DEFAULT_ALLOWED_LICENSES, USABLE_LICENSES } from '../modules/providers/base/licenses';
import { AspectRatio, MediaProviderName } from '../modules/providers/base/types';

/**
 * Every setting that controls how a short is produced. Each field has a default,
 * so `defineVideoConfig({})` returns a complete config and any subset can be overridden.
 * Nested sections use `prefault({})` so that an omitted section still receives its field defaults.
 */
export const VideoConfigSchema = z
  .object({
    content: z
      .object({
        niche: z.string().default('science and biology facts'),
        audience: z.string().default('curious general audience, age 13 and older'),
        tone: z.string().default('surprising, playful and precise'),
        language: z.string().default('en'),
      })
      .prefault({}),

    format: z
      .object({
        durationSeconds: z.number().int().min(5).max(180).default(20),
        aspectRatio: z.enum(AspectRatio).default(AspectRatio.L9x16),
        // Pixel length of the shorter edge. The longer edge follows from aspectRatio.
        shortSide: z.number().int().positive().default(1080),
        fps: z.number().int().min(12).max(60).default(30),
        minShots: z.number().int().min(1).default(3),
        maxShots: z.number().int().min(1).default(6),
      })
      .prefault({}),

    research: z
      .object({
        minSources: z.number().int().min(1).default(2),
      })
      .prefault({}),

    script: z
      .object({
        // Average narration speed. The word budget is durationSeconds * wordsPerSecond.
        wordsPerSecond: z.number().positive().default(2.5),
        maxRevisions: z.number().int().min(0).default(3),
        // The reviewer scores from 1 to 10. A script needs this score and no blocking issues to pass.
        minReviewScore: z.number().min(1).max(10).default(8),
      })
      .prefault({}),

    media: z
      .object({
        providers: z.array(z.enum(MediaProviderName)).min(1).default(Object.values(MediaProviderName)),
        candidatesPerShot: z.number().int().min(1).max(10).default(4),
        preferVideo: z.boolean().default(true),
        // Only licenses that allow edited videos that earn money can be listed here.
        allowedLicenses: z.array(z.enum(USABLE_LICENSES)).min(1).default(DEFAULT_ALLOWED_LICENSES),
        // Saved search results older than this are searched again. Some providers have stricter rules.
        cacheTtlHours: z.number().positive().default(168),
        minShortSide: z.number().int().positive().default(720),
        // The media review searches a subject again while it has fewer matching candidates than its count plus this number,
        // so that the human reviewer has spare items to choose from.
        spareMatchesPerSubject: z.number().int().min(0).default(1),
        // The most extra search rounds the media review runs before the human review.
        maxSearchRounds: z.number().int().min(0).default(2),
      })
      .prefault({}),

    narration: z
      .object({
        // 'cloud-run' generates speech with VoxCPM2 in the Cloud Run GPU job of infra/narration-gpu, with a cloned voice.
        provider: z.enum(['elevenlabs', 'cloud-run']).default('elevenlabs'),
        // ElevenLabs "Rachel" voice. Replace with your own voice id.
        voiceId: z.string().default('IKne3meq5aSn9XLyUdCD'),
        modelId: z.string().default('eleven_multilingual_v2'),
        // The renderer speeds narration up to this factor when it is longer than the target duration.
        maxSpeedUp: z.number().min(1).max(1.5).default(1.15),
        // Required when provider is 'cloud-run'. The values come from the outputs of infra/narration-gpu.
        cloudRun: CloudRunNarrationSettingsSchema.optional(),
      })
      .prefault({}),

    music: z
      .object({
        // When false, no music is generated and render.backgroundMusicPath is used, if it is set.
        enabled: z.boolean().default(true),
        // 'cloud-run' generates with ACE-Step 1.5 in the job that infra/music-gpu creates, and needs cloudRun.
        provider: z.enum(['elevenlabs', 'cloud-run']).default('elevenlabs'),
        cloudRun: CloudRunMusicSettingsSchema.optional(),
        // music_v1 is deprecated by ElevenLabs. The cloud-run provider ignores modelId.
        modelId: z.string().default('music_v2_5'),
        // Number of samples generated in each round. Sample n uses brief n, and the briefs repeat when there are fewer briefs than samples.
        samples: z.number().int().min(1).max(6).default(3),
        // Every sample prompt also names the topic, the tone and the video length. The tags are stored with a saved track.
        // ElevenLabs refuses prompts that name real artists, songs, albums or labels.
        briefs: z
          .array(z.object({ prompt: z.string().min(1), tags: z.array(z.string()) }))
          .min(1)
          .default([
            {
              prompt: 'Playful pizzicato strings and marimba, light and curious, steady medium tempo',
              tags: ['playful', 'curious', 'pizzicato', 'marimba', 'medium tempo'],
            },
            {
              prompt: 'Warm ambient synth pads with soft piano notes, a sense of wonder, slow build',
              tags: ['ambient', 'wonder', 'synth pads', 'piano', 'slow'],
            },
            {
              prompt: 'Upbeat light electronic beat with plucked synths and a bright, positive mood',
              tags: ['upbeat', 'electronic', 'plucked synth', 'bright', 'fast'],
            },
          ]),
        // The library of saved tracks. Empty means the music folder of the media data folder (data/music by default).
        libraryDir: z.string().default(''),
      })
      // A missing cloudRun would otherwise fail only at the music step, after narration was generated and billed.
      .refine((music) => music.provider !== 'cloud-run' || music.cloudRun !== undefined, {
        message: "music.cloudRun is required when music.provider is 'cloud-run'.",
        path: ['cloudRun'],
      })
      .prefault({}),

    scenes: z
      .object({
        // When false, the produce-short workflow renders shots with ffmpeg as before.
        enabled: z.boolean().default(false),
        // The asset library. Empty means the assets folder of the media data folder (data/assets by default).
        assetsDir: z.string().default(''),
        // The melt program inside Shotcut has the Qt text filters that scenes need.
        meltPath: z.string().default('/Applications/Shotcut.app/Contents/MacOS/melt'),
        stickerEngine: z.enum(['apple-vision']).default('apple-vision'),
        maxTextWords: z.number().int().min(1).default(6),
        maxMovingLayers: z.number().int().min(1).default(3),
        // Fractions of the frame edges that layers other than text and bubbles must keep clear.
        safeZone: z
          .object({
            top: z.number().min(0).max(0.5).default(0.08),
            bottom: z.number().min(0).max(0.5).default(0.2),
            left: z.number().min(0).max(0.5).default(0.05),
            right: z.number().min(0).max(0.5).default(0.15),
          })
          .prefault({}),
        // Text and bubbles must stay out of the areas that the YouTube Shorts, Reels and TikTok apps cover, as context/knowledge/video/captions.md describes.
        textSafeZone: z
          .object({
            top: z.number().min(0).max(0.5).default(0.15),
            bottom: z.number().min(0).max(0.5).default(0.45),
            left: z.number().min(0).max(0.5).default(0.05),
            right: z.number().min(0).max(0.5).default(0.22),
          })
          .prefault({}),
        // Pixel length of the shorter edge of scene preview renders.
        previewShortSide: z.number().int().positive().default(540),
      })
      .prefault({}),

    render: z
      .object({
        burnCaptions: z.boolean().default(true),
        captionFontSize: z.number().int().positive().default(72),
        backgroundMusicPath: z.string().optional(),
        musicVolume: z.number().min(0).max(1).default(0.12),
        outputDir: z.string().default('output'),
      })
      .prefault({}),

    youtube: z
      .object({
        privacyStatus: z.enum(['private', 'unlisted', 'public']).default('private'),
        // 28 is "Science & Technology".
        categoryId: z.string().default('28'),
        defaultTags: z.array(z.string()).default(['science', 'biology', 'shorts']),
        madeForKids: z.boolean().default(false),
      })
      .prefault({}),

    feedback: z
      .object({
        enabled: z.boolean().default(true),
        cron: z.string().default('0 9 * * *'),
        timezone: z.string().default('America/New_York'),
        recentVideos: z.number().int().min(1).max(50).default(10),
        maxCommentsPerVideo: z.number().int().min(1).max(100).default(50),
        topicSuggestions: z.number().int().min(1).max(20).default(5),
        backlogPath: z.string().default('data/topic-backlog.json'),
        publishedLogPath: z.string().default('data/published.json'),
      })
      .prefault({}),

    discovery: z
      .object({
        enabled: z.boolean().default(true),
        // The schedule runs before the feedback schedule, so that new topics are in the backlog when comments are read.
        cron: z.string().default('0 8 * * *'),
        timezone: z.string().default('America/New_York'),
        // Items published before this many days ago are not collected.
        maxAgeDays: z.number().int().min(1).max(60).default(14),
        // The most items that the scout agent picks from the collected items.
        shortlist: z.number().int().min(1).max(20).default(8),
        maxNewTopics: z.number().int().min(1).max(20).default(5),
        // A topic needs at least this many media candidates, or it is not saved.
        minVisualCandidates: z.number().int().min(0).max(20).default(3),
        // Empty by default: no source is read until the list is set in video.config.ts.
        sources: z
          .array(DiscoverySourceSchema)
          .default([])
          .superRefine((sources, ctx) => {
            const seen = new Set<string>();
            for (const [index, source] of sources.entries()) {
              if (seen.has(source.id)) {
                ctx.addIssue({
                  code: 'custom',
                  message: `Source id "${source.id}" is used more than once`,
                  path: [index, 'id'],
                });
              }
              seen.add(source.id);
            }
          }),
        seenPath: z.string().default('data/discovery-seen.json'),
      })
      .prefault({}),
  })
  .prefault({});

/** The complete config after defaults are applied. */
export type VideoConfig = z.output<typeof VideoConfigSchema>;

/** The config a caller writes: every field is optional. */
export type VideoConfigInput = z.input<typeof VideoConfigSchema>;

export function defineVideoConfig(input: VideoConfigInput = {}): VideoConfig {
  return VideoConfigSchema.parse(input);
}

/** Merges per-run overrides over a base config, one section at a time. */
export function mergeVideoConfig(base: VideoConfig, overrides: VideoConfigInput = {}): VideoConfig {
  const merged: Record<string, unknown> = { ...base };
  for (const [section, values] of Object.entries(overrides)) {
    merged[section] = { ...(base as Record<string, object>)[section], ...(values as object) };
  }
  return VideoConfigSchema.parse(merged);
}

export function frameSize(config: VideoConfig): { width: number; height: number } {
  const short = config.format.shortSide;
  const long = Math.round((short * 16) / 9 / 2) * 2;
  switch (config.format.aspectRatio) {
    case AspectRatio.L9x16:
      return { width: short, height: long };
    case AspectRatio.P16x9:
      return { width: long, height: short };
    case AspectRatio.Square:
      return { width: short, height: short };
  }
}

/** Number of narration words that fit in the configured duration. */
export function wordBudget(config: VideoConfig): number {
  return Math.floor(config.format.durationSeconds * config.script.wordsPerSecond);
}
