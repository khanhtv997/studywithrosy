import type { Assessment, Question, Submission, SubmissionAttempt } from './types';

/** Contractions written out, so "don't" and "do not" compare equal; 's and 'd stay, as they are ambiguous. */
const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, 'cannot'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'],
  [/\b(\w+)'re\b/g, '$1 are'], [/\b(\w+)'ll\b/g, '$1 will'], [/\b(\w+)'ve\b/g, '$1 have'], [/\bi'm\b/g, 'i am'],
];

/**
 * Normalizes answer text for loose comparison in fill_in_blank or sentence transformations: case,
 * spacing and every punctuation mark are ignored, including the curly quotes and apostrophes that
 * Word inserts (students type straight ones), and contractions are written out.
 */
export function normalizeAnswer(ans?: string): string {
  if (!ans) return '';
  let text = ans.trim().toLowerCase().replace(/[\u2018\u2019\u201A\u201B`\u00B4]/g, "'");
  for (const [pattern, replacement] of CONTRACTIONS) text = text.replace(pattern, replacement);
  return text
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if a student's answer is correct for a specific question
 */
/** Maps T/F, True/False, Đúng/Sai (any case) to 'T' or 'F'; anything else to ''. */
export function normalizeTrueFalse(answer?: string): 'T' | 'F' | '' {
  const value = (answer || '').trim().toLowerCase();
  if (['t', 'true', 'đ', 'đúng', 'dung', 'yes'].includes(value)) return 'T';
  if (['f', 'false', 's', 'sai', 'no'].includes(value)) return 'F';
  return '';
}

/** Essays need a teacher; they never count as automatically correct. */
export const isManuallyGraded = (question: Pick<Question, 'type'>) => question.type === 'essay';

export function isAnswerCorrect(question: Question, studentAnswer?: string): boolean {
  if (!studentAnswer) return false;
  if (isManuallyGraded(question)) return false;
  if (question.type === 'true_false') {
    const expected = normalizeTrueFalse(question.correctAnswer);
    return expected !== '' && normalizeTrueFalse(studentAnswer) === expected;
  }
  
  if (question.type === 'multiple_choice' || question.type === 'reading_comprehension') {
    const cleanStudent = studentAnswer.trim().toUpperCase();
    const cleanCorrect = question.correctAnswer.trim().toUpperCase();
    
    // Check if student provided single letter "A" or "A. ..."
    if (cleanStudent === cleanCorrect) return true;
    if (cleanStudent.startsWith(cleanCorrect + '.') || cleanStudent.startsWith(cleanCorrect + ' ') || cleanStudent.startsWith(cleanCorrect + ':')) {
      return true;
    }
    // Or if cleanCorrect matches the beginning
    if (cleanCorrect.startsWith(cleanStudent) && cleanStudent.length === 1) {
      return true;
    }
    return false;
  }

  // Text fill-in / transformation
  const normStudent = normalizeAnswer(studentAnswer);
  const normCorrect = normalizeAnswer(question.correctAnswer);
  if (normStudent === normCorrect) return true;

  // Multiple acceptable answers are separated by "/" or ";" (not commas: sentences contain them)
  const alternatives = question.correctAnswer
    .split(/[/;]/)
    .map(a => normalizeAnswer(a))
    .filter(Boolean);
  return alternatives.includes(normStudent);
}

/**
 * Auto-grades a submission against an assessment's questions.
 * Returns scale-10 score (thang điểm 10) rounded to 1 decimal place.
 * Essay points count in the maximum but earn nothing here, so the score is a lower bound
 * until the teacher sets the final score.
 */
/** Points the teacher awarded per question id, overriding the automatic check. */
export type QuestionScores = Record<string, number>;

const maxPoints = (q: Question) => q.points && q.points > 0 ? q.points : 1;

/** Points a question earns: what the teacher awarded if they did, otherwise full marks when the automatic check passes. */
export function pointsEarned(question: Question, answer: string | undefined, scores?: QuestionScores): number {
  const awarded = scores?.[question.id];
  if (awarded !== undefined) return Math.min(Math.max(awarded, 0), maxPoints(question));
  return isAnswerCorrect(question, answer) ? maxPoints(question) : 0;
}

/** Whether a question counts as right: full marks, by the teacher's decision or the automatic check. */
export const isQuestionRight = (question: Question, answer: string | undefined, scores?: QuestionScores) =>
  pointsEarned(question, answer, scores) >= maxPoints(question);

export function gradeSubmission(
  questions: Question[],
  answers: Record<string, string>,
  scores?: QuestionScores,
): {
  autoScore: number;
  details: Record<string, boolean>;
  correctTotal: number;
  totalQuestions: number;
} {
  if (!questions || questions.length === 0) {
    return { autoScore: 0, details: {}, correctTotal: 0, totalQuestions: 0 };
  }

  const details: Record<string, boolean> = {};
  let totalEarnedPoints = 0;
  let totalMaxPoints = 0;
  let correctTotal = 0;

  for (const q of questions) {
    const maxPts = maxPoints(q);
    totalMaxPoints += maxPts;
    const earned = pointsEarned(q, answers[q.id], scores);
    totalEarnedPoints += earned;
    const isCorrect = earned >= maxPts;
    details[q.id] = isCorrect;
    if (isCorrect) correctTotal += 1;
  }

  const rawRatio = totalMaxPoints > 0 ? totalEarnedPoints / totalMaxPoints : 0;
  const autoScore = Math.round(rawRatio * 10 * 10) / 10; // Round to 1 decimal

  return {
    autoScore,
    details,
    correctTotal,
    totalQuestions: questions.length,
  };
}


/** Whether students may retry the questions they got wrong: homework by default, exams only when the teacher allows it. */
export const canRetry = (assessment: Pick<Assessment, 'type' | 'allowRetry'>) => assessment.allowRetry ?? assessment.type === 'homework';

/** Whether the teacher must grade it before the score shows: true when there is an essay. */
export const needsTeacherReview = (questions: Pick<Question, 'type'>[]) => questions.some(isManuallyGraded);

/** The attempt history; a submission from before retries were recorded counts as one attempt. */
export function attemptsOf(submission: Submission): SubmissionAttempt[] {
  if (submission.attempts?.length) return submission.attempts;
  return [{ number: 1, submittedAt: submission.submittedAt, answers: submission.answers, autoScore: submission.autoScore,
    timeSpentSeconds: submission.timeSpentSeconds, questionIds: Object.keys(submission.answers) }];
}

/**
 * Ids of the automatically graded questions not yet right (wrong, blank, or marked wrong by the
 * teacher): what a retry asks again.
 */
export function wrongQuestionIds(questions: Question[], answers: Record<string, string>, scores?: QuestionScores): string[] {
  return questions.filter(q => !isManuallyGraded(q) && !isQuestionRight(q, answers[q.id], scores)).map(q => q.id);
}

/**
 * Answers after a retry: a question already right keeps its answer, a wrong or blank one takes the new
 * answer when one was given, and an essay takes a new answer only when one was written.
 */
export function mergeRetryAnswers(questions: Question[], previous: Record<string, string>, retry: Record<string, string>, scores?: QuestionScores): Record<string, string> {
  const merged: Record<string, string> = { ...previous };
  for (const q of questions) {
    const fresh = retry[q.id]?.trim();
    if (!fresh) continue;
    if (isManuallyGraded(q) || !isQuestionRight(q, previous[q.id], scores)) merged[q.id] = retry[q.id];
  }
  return merged;
}
