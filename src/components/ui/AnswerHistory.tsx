import { Check, X } from 'lucide-react';
import type { Question, SubmissionAttempt } from '../../types';
import { isAnswerCorrect, isManuallyGraded } from '../../utils/assessmentLogic';
import { useI18n } from '../../i18n';

/** The earlier answers to one question, when a retry changed it: "Lần 1: B ✗". */
export function AnswerHistory({ question, attempts }: { question: Question; attempts: SubmissionAttempt[] }) {
  const { t } = useI18n();
  if (attempts.length < 2 || isManuallyGraded(question)) return null;
  const final = attempts[attempts.length - 1].answers[question.id] ?? '';
  const earlier = attempts.slice(0, -1).filter(attempt => (attempt.answers[question.id] ?? '') !== final);
  if (!earlier.length) return null;
  return <ul className="mt-2 flex flex-wrap gap-2 text-[11px]">
    {earlier.map(attempt => {
      const answer = attempt.answers[question.id];
      const correct = isAnswerCorrect(question, answer);
      return <li key={attempt.number} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${correct ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
        <span className="font-bold">{t('Lần {number}', { number: attempt.number })}:</span>
        <span className={correct ? '' : 'line-through'}>{answer?.trim() || t('(Bỏ trống)')}</span>
        {correct ? <Check className="h-3 w-3" aria-hidden="true" /> : <X className="h-3 w-3" aria-hidden="true" />}
      </li>;
    })}
  </ul>;
}
