import type { InferPublicSchema } from '@mastra/core/schema';
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { reviewPageUrl } from './review-routes';
import { notifyReviewer } from '../../modules/review/notify-reviewer';

export const ReviewDecisionSchema = z.object({
  approved: z.boolean(),
  notes: z.string().optional(),
});

/**
 * Items the reviewer can reject one at a time on the review page, each with a reason, in groups that can be rejected whole.
 * The page sends the rejections in the edit field `field` as a list of { id, reason, actual?, kind? }.
 */
export const ReviewChoicesSchema = z.object({
  field: z.string(),
  groups: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      /** Shown above the group's items, for example a warning. */
      note: z.string().optional(),
      items: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          imageUrl: z.string().optional(),
          videoUrl: z.string().optional(),
          /** An absolute path to a local preview image, such as the frames of a video. The page shows it above the media. */
          previewPath: z.string().optional(),
          /** An absolute path to a local video. The page plays it instead of showing an image. */
          videoPath: z.string().optional(),
          /** An absolute path to a local audio file. */
          audioPath: z.string().optional(),
          /** True when the image has transparency. The page draws it over a checkerboard. */
          transparent: z.boolean().optional(),
          /** Local files the reviewer can download, such as a project file. */
          files: z.array(z.object({ label: z.string(), path: z.string() })).optional(),
          href: z.string().optional(),
          note: z.string().optional(),
          /** The marks this item offers, by mark field, with whether each is checked at the start. An item without a mark field shows no checkbox for it. */
          marks: z.record(z.string(), z.boolean()).optional(),
        }),
      ),
    }),
  ),
  /**
   * When set, the page also sends every group the reviewer rejected as a whole in this edit field, as a list of { key, reason }.
   * This is the only way to reject a group that has no items.
   */
  groupField: z.string().optional(),
  /** Label of the optional text input next to each reason, for example "Actually shows". Without it, the page shows no such input. */
  actualLabel: z.string().optional(),
  /** When set, the reviewer must pick one of these kinds for each rejected item and each rejected group. */
  kinds: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  /**
   * Checkboxes on each item that are not rejections, for example "Good sticker".
   * The page sends each mark field only when the reviewer changed a box, as a list of { id, marked } for the changed items.
   */
  marks: z.array(z.object({ field: z.string(), label: z.string() })).optional(),
});

export type ReviewChoices = z.infer<typeof ReviewChoicesSchema>;

/** One rejected choice, as the review page sends it. */
export const ChoiceRejectionSchema = z.object({
  id: z.string(),
  reason: z.string().min(1),
  actual: z.string().optional(),
  /** One of the choices' kinds, when the choices have kinds. */
  kind: z.string().optional(),
});

/** One item whose mark the reviewer changed, as the review page sends it. */
export const MarkChangeSchema = z.object({ id: z.string(), marked: z.boolean() });

/** One group the reviewer rejected as a whole, as the review page sends it. */
export const GroupRejectionSchema = z.object({
  key: z.string(),
  reason: z.string().min(1),
  kind: z.string().optional(),
});

// Mastra Studio shows the suspend payload only as JSON, in this key order, so the notes come first and have one string per line.
const ReviewSuspendSchema = z.object({
  title: z.string(),
  message: z.string(),
  reviewNotes: z.array(z.string()),
  reviewNotesPath: z.string(),
  reviewUrl: z.string(),
  editableFields: z.array(z.string()),
  editableValues: z.record(z.string(), z.unknown()).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
  choices: ReviewChoicesSchema.optional(),
});

export interface ReviewSummary {
  /** Folder where the review notes are written. */
  dir: string;
  title: string;
  markdown: string;
  details?: Record<string, unknown>;
  choices?: ReviewChoices;
}

export interface ReviewContext {
  runId: string;
}

export interface ReviewStepOptions<TSchema extends z.ZodObject, TEdits extends z.ZodObject> {
  /** Must be unique within the workflow, because the reviewer resumes the step by this id. */
  id: string;
  description?: string;
  /** When it returns true, the step passes its input through without asking for a review. */
  skip?: (pkg: any) => boolean;
  /** The step's input schema, which is also its output schema. */
  schema: TSchema;
  /** Builds what the reviewer sees. */
  present: (input: z.infer<TSchema>) => ReviewSummary | Promise<ReviewSummary>;
  /** Fields the reviewer may send with the decision. Every field is made optional. */
  editsSchema?: TEdits;
  /** The current values of the editable fields. The review page fills its edit box with them. */
  currentEdits?: (input: z.infer<TSchema>) => Partial<z.infer<TEdits>>;
  /** Applies the reviewer's edits. If it throws, the step asks for review again and shows the error. */
  applyEdits?: (input: z.infer<TSchema>, edits: Partial<z.infer<TEdits>>, context: ReviewContext) => z.infer<TSchema> | Promise<z.infer<TSchema>>;
  /** Runs when the reviewer rejects, before the step stops the run or returns `reviseOnReject`'s data. */
  onReject?: (input: z.infer<TSchema>, notes: string | undefined) => Promise<void>;
  /**
   * When set, a rejection does not stop the run. The step returns this function's result instead,
   * so a loop around the step can send the feedback back to the step that produced the input.
   * If it throws, the step asks for review again and shows the error.
   */
  reviseOnReject?: (
    input: z.infer<TSchema>,
    feedback: { notes?: string; edits: Partial<z.infer<TEdits>> },
    context: ReviewContext,
  ) => z.infer<TSchema> | Promise<z.infer<TSchema>>;
}

/**
 * Creates a step that passes its input through unchanged after a human approves it,
 * so it can be placed after any step whose output matches `schema`.
 */
export function createReviewStep<TSchema extends z.ZodObject, TEdits extends z.ZodObject = z.ZodObject<{}>>(
  opts: ReviewStepOptions<TSchema, TEdits>,
) {
  type Data = z.infer<TSchema>;
  const editsSchema = (opts.editsSchema ?? z.object({})).partial();
  // The edit fields are at the top level of the resume data, next to "approved", so the reviewer sends one flat object.
  const resumeSchema = ReviewDecisionSchema.extend(editsSchema.shape);
  const editableFields = Object.keys(editsSchema.shape);

  return createStep({
    id: opts.id,
    description: opts.description ?? 'Notifies a human reviewer and waits for approval.',
    inputSchema: opts.schema,
    outputSchema: opts.schema,
    suspendSchema: ReviewSuspendSchema,
    resumeSchema,
    execute: async ({ inputData, resumeData, suspend, bail, runId }) => {
      // Mastra types step data as InferPublicSchema<TSchema>. For a concrete schema it equals z.infer<TSchema>,
      // but TypeScript cannot prove that while TSchema is still a type parameter.
      const input = inputData as unknown as Data;
      const toStepData = (data: Data) => data as unknown as InferPublicSchema<TSchema>;

      const askForReview = async (problem?: string) => {
        const summary = await opts.present(input);
        if (problem) summary.markdown = `## Your last edits were not applied\n\n${problem}\n\n${summary.markdown}`;
        const { markdownPath, markdown } = await notifyReviewer({ runId, stepId: opts.id, editableFields, ...summary });
        const onReject = opts.reviseOnReject ? 'to send the notes back for another draft' : 'to stop the run';
        return await suspend({
          title: summary.title,
          message: `Resume with { "approved": true } to continue, or { "approved": false, "notes": "..." } ${onReject}.`,
          reviewNotes: markdown.split('\n'),
          reviewNotesPath: markdownPath,
          reviewUrl: reviewPageUrl(runId),
          editableFields,
          editableValues: opts.currentEdits?.(input),
          details: summary.details,
          choices: summary.choices,
        });
      };

      if (opts.skip?.(input)) return inputData;
      if (!resumeData) return askForReview();

      const { approved, notes, ...rest } = resumeData;
      const parsed = editsSchema.safeParse(rest);
      if (!parsed.success) return askForReview(z.prettifyError(parsed.error));
      const edits = parsed.data as unknown as Partial<z.infer<TEdits>>;
      const context: ReviewContext = { runId };
      const { applyEdits, reviseOnReject } = opts;
      try {
        if (!approved) {
          await opts.onReject?.(input, notes);
          if (reviseOnReject) return toStepData(await reviseOnReject(input, { notes, edits }, context));
          return bail(inputData);
        }
        if (!applyEdits) return inputData;
        return toStepData(await applyEdits(input, edits, context));
      } catch (error) {
        return askForReview(error instanceof Error ? error.message : String(error));
      }
    },
  });
}
