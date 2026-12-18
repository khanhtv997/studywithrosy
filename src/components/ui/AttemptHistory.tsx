import { History } from 'lucide-react';
import type { Question, SubmissionAttempt } from '../../types';
import { gradeSubmission } from '../../utils/assessmentLogic';
import { useI18n } from '../../i18n';

const formatTime = (iso: string, locale: string) => new Date(iso).toLocaleString(locale, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

/** Every attempt at an assessment with its score: the first go, then each retry of the wrong questions. */
export function AttemptHistory({ attempts, questions, hideScores = false }: { attempts: SubmissionAttempt[]; questions: Question[]; hideScores?: boolean }) {
  const { t, locale } = useI18n();
  const gradable = questions.length;
  return <section className="rounded-2xl border border-slate-200 bg-white">
    <h3 className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-900">
      <History size={16} className="text-indigo-600" aria-hidden="true" />{t('Lịch sử làm bài')}<span className="count-pill">{t('{count} lần', { count: attempts.length })}</span>
    </h3>
    <ol className="divide-y divide-slate-100">
      {attempts.map((attempt, index) => {
        const latest = index === attempts.length - 1;
        const graded = gradeSubmission(questions, attempt.answers);
        return <li key={attempt.number} className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-xs ${latest ? 'bg-indigo-50/40' : ''}`}>
          <span className="w-16 font-bold text-slate-900">{t('Lần {number}', { number: attempt.number })}</span>
          <span className="text-slate-600">{formatTime(attempt.submittedAt, locale)}</span>
          <span className="text-slate-600">{index === 0 ? t('{count} câu', { count: attempt.questionIds.length }) : t('làm lại {count} câu', { count: attempt.questionIds.length })}</span>
          <span className="text-slate-600">{t('{minutes} phút', { minutes: Math.max(1, Math.round(attempt.timeSpentSeconds / 60)) })}</span>
          {!hideScores && <span className="ml-auto flex items-center gap-2">
            <span className="text-slate-600">{t('đúng {correct} / {total}', { correct: graded.correctTotal, total: gradable })}</span>
            <span className={`rounded-lg px-2 py-0.5 text-sm font-extrabold ${attempt.autoScore >= 8 ? 'bg-emerald-100 text-emerald-800' : attempt.autoScore >= 5 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>{attempt.autoScore}</span>
          </span>}
        </li>;
      })}
    </ol>
  </section>;
}
