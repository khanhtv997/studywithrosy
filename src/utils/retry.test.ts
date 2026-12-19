import test from 'node:test';
import assert from 'node:assert/strict';
import { attemptsOf, canRetry, gradeSubmission, mergeRetryAnswers, needsTeacherReview, wrongQuestionIds } from './assessmentLogic';
import type { Question, Submission } from '../types/index';

const question = (id: string, type: Question['type'], correctAnswer: string): Question =>
  ({ id, order: 1, text: id, type, correctAnswer, grammarTopic: 'T', explanation: '', points: 1 });
const questions = [question('q1', 'fill_blank', 'one'), question('q2', 'fill_blank', 'two'), question('q3', 'essay', '')];

test('canRetry: homework by default, exams only when allowed', () => {
  assert.equal(canRetry({ type: 'homework' }), true);
  assert.equal(canRetry({ type: 'exam' }), false);
  assert.equal(canRetry({ type: 'exam', allowRetry: true }), true);
  assert.equal(canRetry({ type: 'homework', allowRetry: false }), false);
});

test('needsTeacherReview only when there is an essay', () => {
  assert.equal(needsTeacherReview(questions), true);
  assert.equal(needsTeacherReview(questions.slice(0, 2)), false);
});

test('wrongQuestionIds lists wrong and blank automatic questions, never essays', () => {
  assert.deepEqual(wrongQuestionIds(questions, { q1: 'one', q3: 'text' }), ['q2']);
  assert.deepEqual(wrongQuestionIds(questions, { q1: 'nope' }), ['q1', 'q2']);
});

test('mergeRetryAnswers keeps right answers and takes new ones only for wrong or blank questions and essays', () => {
  const merged = mergeRetryAnswers(questions, { q1: 'one', q2: 'nope', q3: 'draft' }, { q1: 'broken', q2: 'two', q3: '  ' });
  assert.deepEqual(merged, { q1: 'one', q2: 'two', q3: 'draft' });
  assert.deepEqual(mergeRetryAnswers(questions, { q1: 'one' }, { q2: 'two', q3: 'final' }), { q1: 'one', q2: 'two', q3: 'final' });
});

test('attemptsOf treats an older submission as a single attempt', () => {
  const submission: Submission = { id: 's', assessmentId: 'a', studentId: 'st', studentName: 'N', studentAvatar: '', submittedAt: '2026-01-01T00:00:00Z',
    answers: { q1: 'one' }, autoScore: 5, finalScore: 5, isReviewed: false, teacherFeedback: '', status: 'published', timeSpentSeconds: 30 };
  assert.deepEqual(attemptsOf(submission), [{ number: 1, submittedAt: '2026-01-01T00:00:00Z', answers: { q1: 'one' }, autoScore: 5, timeSpentSeconds: 30, questionIds: ['q1'] }]);
  const second = { number: 2, submittedAt: '2026-01-02T00:00:00Z', answers: { q1: 'one' }, autoScore: 5, timeSpentSeconds: 10, questionIds: [] };
  assert.deepEqual(attemptsOf({ ...submission, attempts: [second] }), [second]);
});

test("the teacher's per-question points override the automatic check", () => {
  const answers = { q1: 'one', q2: 'nope', q3: 'essay text' };
  // Without the teacher: q1 right, q2 wrong, essay 0 → 1 of 3 points.
  assert.equal(gradeSubmission(questions, answers).autoScore, 3.3);
  // Teacher: q2 was a typo and counts, essay gets half a point, q1 is wrong after all.
  const scores = { q2: 1, q3: 0.5, q1: 0 };
  const graded = gradeSubmission(questions, answers, scores);
  assert.equal(graded.autoScore, 5);
  assert.deepEqual(graded.details, { q1: false, q2: true, q3: false });
  assert.deepEqual(wrongQuestionIds(questions, answers, scores), ['q1']);
  // A retry keeps the answer the teacher accepted and may change the one marked wrong.
  assert.deepEqual(mergeRetryAnswers(questions, answers, { q1: 'uno', q2: 'two' }, scores), { q1: 'uno', q2: 'nope', q3: 'essay text' });
  // Points above the question's worth are capped.
  assert.equal(gradeSubmission(questions, answers, { q1: 7 }).autoScore, 3.3);
});
