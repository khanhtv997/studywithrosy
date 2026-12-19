import { z } from 'zod';
export const submitSchema = z.object({
  assessmentId: z.string().min(1), studentId: z.string().min(1),
  answers: z.record(z.string(), z.string()), timeSpentSeconds: z.number().nonnegative().finite(),
  /** A retry of the questions got wrong: answers are merged into the earlier submission. */
  retry: z.boolean().optional(),
});
export const reviewSchema = z.object({
  finalScore: z.number().min(0).max(10).finite(), teacherFeedback: z.string().default(''),
  /** Points awarded per question id where the teacher overrides the automatic check; checked against the test's questions. */
  questionScores: z.record(z.string(), z.number().min(0).finite()).optional(),
});
