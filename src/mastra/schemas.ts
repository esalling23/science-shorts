import { z } from 'zod';
import { VideoConfigSchema } from '../config/video-config';
import { LICENSE_IDS } from '../modules/providers/base/licenses';
import { MediaProviderName, MediaKind } from '../modules/providers/base/types';

export const SourceSchema = z.object({
  title: z.string(),
  url: z.string(),
});

/** Run context that every production step receives and passes on. */
export const RunContextSchema = z.object({
  config: VideoConfigSchema,
  topic: z.string(),
  // Folder for this run's downloads, audio and render output.
  workDir: z.string(),
  // Sources found by topic discovery. The research step starts from them.
  leads: z.array(SourceSchema).optional(),
});

export const ResearchSchema = z.object({
  topic: z.string(),
  angle: z.string().describe('The single surprising fact or question the video is built around.'),
  facts: z
    .array(
      z.object({
        claim: z.string(),
        sourceUrls: z.array(z.string()).min(1),
      }),
    )
    .min(1),
  sources: z.array(SourceSchema),
  visualIdeas: z.array(z.string()).describe('Things that can be filmed or photographed to show the facts.'),
});

export const ScriptBeatSchema = z.object({
  narration: z.string().describe('The exact words spoken during this beat.'),
  visual: z.string().describe('What the viewer should see during this beat.'),
});

export const ScriptSchema = z.object({
  title: z.string().max(100),
  hook: z.string().describe('The first sentence. It must make the viewer keep watching.'),
  beats: z.array(ScriptBeatSchema).min(1),
  description: z.string().describe('YouTube description without hashtags or credits.'),
  hashtags: z.array(z.string()),
});

export const ScriptReviewSchema = z.object({
  score: z.number().min(1).max(10),
  approved: z.boolean(),
  blockingIssues: z.array(z.string()).describe('Factual errors, unsupported claims, or anything that must change.'),
  suggestions: z.array(z.string()),
});

/** Input and output of one write-and-review cycle. */
export const ScriptCycleSchema = z.object({
  ctx: RunContextSchema,
  research: ResearchSchema,
  revision: z.number().int(),
  script: ScriptSchema.optional(),
  review: ScriptReviewSchema.optional(),
  /** Notes from the human script review. The scriptwriter uses them for the next draft, then clears them. */
  humanFeedback: z.string().optional(),
});

/** What a media item shows, as a reviewer saw it. */
export const MediaClassificationSchema = z.object({
  shows: z.string().describe('One sentence about what is actually on screen.'),
  organism: z
    .object({
      commonName: z.string().describe('The most specific common name, for example "ocellaris clownfish", not "fish".'),
      scientificName: z.string().nullable().describe('Genus and species, or only the genus when the species is not clear. Null when unknown.'),
    })
    .nullable()
    .describe('The main organism on screen, or null when none is shown.'),
  tags: z.array(z.string()).describe('Lowercase words a search could use: subject, setting, action.'),
  problems: z.array(z.string()).describe('Problems that make it unusable or weak: watermark, text overlay, blurry, subject too small. Empty when none.'),
  sticker: z
    .object({
      suitable: z.boolean().describe('True when the whole subject is in the frame, its edges are sharp, and it is clearly separate from the background.'),
      reason: z.string().describe('One sentence.'),
    })
    .optional()
    .describe('For a photo: whether the subject can be cut out of its background as a sticker. Leave it out for a video.'),
});

/** The result of reviewing one candidate against the beat it was found for. */
export const MediaReviewSchema = z.object({
  by: z.enum(['agent', 'human']),
  matches: z.boolean(),
  reason: z.string(),
  classification: MediaClassificationSchema,
});

export const MediaCandidateSchema = z.object({
  id: z.string(),
  provider: z.enum(MediaProviderName),
  kind: z.enum(MediaKind),
  url: z.string().describe('Direct download URL.'),
  pageUrl: z.string(),
  width: z.number(),
  height: z.number(),
  durationSeconds: z.number().optional(),
  description: z.string(),
  attribution: z.string().describe('Credit line for the video description.'),
  license: z.string().describe('License name as the source writes it.'),
  licenseId: z.enum(LICENSE_IDS),
  review: MediaReviewSchema.optional(),
});

/** One thing a beat must show, such as one animal. Each subject is searched, reviewed and counted on its own. */
export const MediaSubjectSchema = z.object({
  key: z.string().describe('A short lowercase id, unique within the beat, such as "okapi". Keep the same key when you plan the same subject again.'),
  queries: z.array(z.string()).min(1),
  organism: z.string().nullable().describe('The organism this subject is, as specific as the script allows, or null.'),
  organismNames: z
    .array(z.string())
    .describe('Every exact name that counts as the right organism: common names, the scientific name and synonyms. Empty when organism is null.'),
  mustShow: z.string().describe('One sentence: what a matching image or video of this subject must show.'),
  count: z.number().int().min(1).describe('How many different images or videos of this subject the beat needs. Usually 1.'),
});

/** What the media scout decided to search for in one beat. */
export const BeatSearchPlanSchema = z.object({
  beatIndex: z.number().int(),
  subjects: z.array(MediaSubjectSchema).min(1),
});

/** A media candidate found for one subject of a beat. */
export const FoundMediaSchema = MediaCandidateSchema.extend({
  subjectKey: z.string().describe('The key of the subject in the beat\'s search plan that this item was found for.'),
});

/**
 * Why a human rejected a media item. It decides how later searches treat the item:
 * - unusable: never offered again, for any subject.
 * - low-quality: offered only after every other candidate, for example when it is blurry or far away.
 * - not-here: accurate and usable, but not wanted in this run. Later runs can offer it.
 * - wrong-subject: does not show the subject. Never offered again for the same organism.
 */
export const RejectionKindSchema = z.enum(['unusable', 'low-quality', 'not-here', 'wrong-subject']);

export const REJECTION_KIND_LABELS: Record<RejectionKind, string> = {
  unusable: 'Unusable: never show it again',
  'low-quality': 'Low quality: show only when nothing better is found',
  'not-here': 'Not here: accurate and fine, but not for this run',
  'wrong-subject': 'Not on topic: does not show this subject',
};

export const RejectedMediaSchema = z.object({
  candidate: FoundMediaSchema,
  beatIndex: z.number().int(),
  by: z.enum(['agent', 'human']),
  reason: z.string(),
  /** Set for human rejections. */
  kind: RejectionKindSchema.optional(),
});

/** Feedback from the human media review that the next search round must answer. */
export const MediaFeedbackSchema = z.object({
  notes: z.string().optional(),
  /**
   * Beats the media scout plans again, with the reasons the reviewer gave.
   * `subjectKeys` names the subjects to search again; without it, every subject of the beat is searched again.
   */
  beats: z.array(z.object({ beatIndex: z.number().int(), reasons: z.array(z.string()), subjectKeys: z.array(z.string()).optional() })),
  /** Search plans the reviewer wrote. These beats are searched with them as they are, without the media scout. */
  editedPlans: z.array(BeatSearchPlanSchema).optional(),
});

export const MediaFoundSchema = z.object({
  ctx: RunContextSchema,
  research: ResearchSchema,
  script: ScriptSchema,
  scriptReview: ScriptReviewSchema.optional(),
  searchPlan: z.array(BeatSearchPlanSchema),
  candidates: z.array(
    z.object({
      beatIndex: z.number().int(),
      items: z.array(FoundMediaSchema),
    }),
  ),
  /** Every candidate a reviewer rejected in this run. A rejected candidate is not offered again for the same subject of the same beat. */
  rejectedMedia: z.array(RejectedMediaSchema),
  mediaFeedback: MediaFeedbackSchema.optional(),
});

export const ShotSchema = z.object({
  beatIndex: z.number().int(),
  candidateId: z.string(),
  durationSeconds: z.number().positive(),
  motion: z.enum(['none', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right']),
  caption: z.string(),
});

export const StoryboardSchema = z.object({
  shots: z.array(ShotSchema).min(1),
});

export const StoryboardReviewSchema = z.object({
  approved: z.boolean(),
  blockingIssues: z.array(z.string()).describe('Factual errors, unsupported claims, or anything that must change.'),
  suggestions: z.array(z.string()),
});

export const NarrationSchema = z.object({
  audioPath: z.string(),
  durationSeconds: z.number(),
});

export const MusicSampleSchema = z.object({
  id: z.string(),
  path: z.string(),
  prompt: z.string(),
  tags: z.array(z.string()),
  modelId: z.string(),
  durationSeconds: z.number(),
  songId: z.string().optional(),
  seed: z.number().int().optional(),
});

export const MusicSchema = z.object({
  /** Every sample generated in this run, in all rounds. */
  samples: z.array(MusicSampleSchema),
  /** The sample ids of the newest round. The music review shows these. */
  roundSampleIds: z.array(z.string()),
  /** The music the video uses: a sample, a saved track, the file in render.backgroundMusicPath, or none. */
  selection: z
    .object({ source: z.enum(['sample', 'library', 'file']), id: z.string(), path: z.string() })
    .nullable(),
  /** Saved track ids added to the library in this run. */
  savedTrackIds: z.array(z.string()),
});

/** Notes from the music review. The next round of samples is generated from them, and then they are cleared. */
export const MusicFeedbackSchema = z.object({
  notes: z.string().optional(),
  rejected: z.array(z.object({ id: z.string(), reason: z.string() })),
});

export const RenderSchema = z.object({
  videoPath: z.string(),
  durationSeconds: z.number(),
});

export const PublishMetadataSchema = z.object({
  title: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
});

export const ReviewedSchema = z.object({
  ctx: RunContextSchema,
  videoPath: z.string(),
  metadata: PublishMetadataSchema,
});


export type RunContext = z.infer<typeof RunContextSchema>;
export type Research = z.infer<typeof ResearchSchema>;
export type Script = z.infer<typeof ScriptSchema>;
export type ScriptReview = z.infer<typeof ScriptReviewSchema>;
export type MediaCandidate = z.infer<typeof MediaCandidateSchema>;
export type MediaFound = z.infer<typeof MediaFoundSchema>;
export type MediaClassification = z.infer<typeof MediaClassificationSchema>;
export type MediaReview = z.infer<typeof MediaReviewSchema>;
export type BeatSearchPlan = z.infer<typeof BeatSearchPlanSchema>;
export type MediaSubject = z.infer<typeof MediaSubjectSchema>;
export type FoundMedia = z.infer<typeof FoundMediaSchema>;
export type RejectedMedia = z.infer<typeof RejectedMediaSchema>;
export type RejectionKind = z.infer<typeof RejectionKindSchema>;
export type MediaFeedback = z.infer<typeof MediaFeedbackSchema>;
export type Shot = z.infer<typeof ShotSchema>;
export type Storyboard = z.infer<typeof StoryboardSchema>;
export type PublishMetadata = z.infer<typeof PublishMetadataSchema>;
export type MusicSample = z.infer<typeof MusicSampleSchema>;
export type Music = z.infer<typeof MusicSchema>;
export type MusicFeedback = z.infer<typeof MusicFeedbackSchema>;
export type Reviewed = z.infer<typeof ReviewedSchema>;
