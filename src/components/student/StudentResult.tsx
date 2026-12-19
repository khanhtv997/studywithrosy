import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Award, BookOpen, CalendarClock, Hourglass, MessageSquare, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { attemptsOf, canRetry, gradeSubmission, needsTeacherReview, wrongQuestionIds } from '../../utils/assessmentLogic';
import { PageHeader } from '../ui/PageHeader';
import { QuestionReview } from '../ui/QuestionReview';
import { AnswerHistory } from '../ui/AnswerHistory';
import { AttemptHistory } from '../ui/AttemptHistory';
import { useI18n } from '../../i18n';

const isOpen = (status: string, dueDate: string) => status === 'published' && new Date(dueDate).getTime() >= Date.now();

/** A student's result for one assessment: score, feedback, every attempt, and each question with its explanation. */
export function StudentResult({ submissionId }: { submissionId: string }) {
  const { assessments, submissions, currentStudentId, loading } = useApp();
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const submission = submissions.find(s => s.id === submissionId && s.studentId === currentStudentId);
  const assessment = submission && assessments.find(a => a.id === submission.assessmentId);

  if (!submission || !assessment) return <div className="page-stack">
    <div className="empty-state panel">
      <Award size={32} aria-hidden="true" />
      <strong>{loading ? t('Đang tải kết quả...') : t('Không tìm thấy bài này.')}</strong>
      <Link to="/student" className="btn btn-secondary btn-md"><ArrowLeft size={16} aria-hidden="true" />{t('Về trang của em')}</Link>
    </div>
  </div>;

  const pending = submission.status !== 'published';
  const attempts = attemptsOf(submission);
  const score = submission.finalScore ?? submission.autoScore;
  const graded = gradeSubmission(assessment.questions, submission.answers, submission.questionScores);
  const essays = assessment.questions.filter(q => q.type === 'essay').length;
  const wrong = pending ? [] : wrongQuestionIds(assessment.questions, submission.answers, submission.questionScores);
  const retryAllowed = canRetry(assessment) && isOpen(assessment.status, assessment.dueDate) && wrong.length > 0;
  const retryLink = `/student/assessments/${encodeURIComponent(assessment.id)}`;

  return <div className="page-stack">
    <PageHeader title={assessment.title} description={assessment.description || undefined}
      eyebrow={<Link to="/student" className="back-link"><ArrowLeft size={14} aria-hidden="true" />{t('Về trang của em')}</Link>}
      actions={retryAllowed && <Link to={retryLink} className="btn btn-primary btn-md"><RotateCcw size={16} aria-hidden="true" />{t('Làm lại {count} câu sai', { count: wrong.length })}</Link>}>
      <div className="info-chips">
        <span><CalendarClock size={14} aria-hidden="true" />{t('Nộp lúc {date}', { date: new Date(submission.submittedAt).toLocaleString(locale, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) })}</span>
        <span><BookOpen size={14} aria-hidden="true" />{t('{count} câu', { count: assessment.questions.length })}</span>
        {attempts.length > 1 && <span><RotateCcw size={14} aria-hidden="true" />{t('Đã làm {count} lần', { count: attempts.length })}</span>}
      </div>
    </PageHeader>

    {pending ? <section className="panel flex flex-wrap items-center gap-4 p-6">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700"><Hourglass size={26} aria-hidden="true" /></span>
      <div>
        <h2 className="text-lg font-bold text-slate-900">{t('Đang chờ thầy cô chấm')}</h2>
        <p className="text-sm text-slate-700">{t('Bài có {count} câu tự luận nên thầy cô sẽ chấm và công bố điểm. Em sẽ nhận thông báo khi có điểm.', { count: essays })}</p>
      </div>
    </section> : <section className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-md sm:flex-row">
      <div className="space-y-1 text-center sm:text-left">
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">{submission.isReviewed ? t('Điểm số chính thức') : t('Điểm tự chấm')}</span>
        <div className="text-5xl font-extrabold">{score}<span className="text-xl font-semibold text-indigo-200"> / 10</span></div>
        <p className="text-sm text-indigo-100">
          {t('Đúng {correct} / {total} câu', { correct: graded.correctTotal, total: assessment.questions.length - essays })}
          {wrong.length > 0 && ` · ${t('còn {count} câu chưa đúng', { count: wrong.length })}`}
        </p>
      </div>
      {submission.teacherFeedback && <div className="max-w-md space-y-1.5 rounded-2xl border border-white/20 bg-white/10 p-4 text-sm leading-relaxed">
        <div className="flex items-center gap-1.5 font-bold text-amber-300"><MessageSquare className="h-4 w-4" aria-hidden="true" />{t('Lời nhận xét của Thầy/Cô:')}</div>
        <p className="font-medium italic text-indigo-50">"{submission.teacherFeedback}"</p>
      </div>}
    </section>}

    {attempts.length > 1 && <AttemptHistory attempts={attempts} questions={assessment.questions} hideScores={pending} />}

    {/* While an essay waits for the teacher the answer key is hidden, so right and wrong cannot be shown yet. */}
    {!pending && <section className="panel">
      <div className="panel-toolbar">
        <h2 className="panel-title"><BookOpen size={18} className="text-indigo-600" aria-hidden="true" />{t('Đáp án & giải thích')}</h2>
        {retryAllowed && <button type="button" onClick={() => navigate(retryLink)} className="btn btn-secondary btn-sm"><RotateCcw size={14} aria-hidden="true" />{t('Làm lại câu sai')}</button>}
      </div>
      <div className="space-y-4 p-5">
        {assessment.questions.map((question, index) => <div key={question.id}>
          <QuestionReview question={question} index={index} answer={submission.answers[question.id]} awarded={submission.questionScores?.[question.id]} />
          <AnswerHistory question={question} attempts={attempts} />
        </div>)}
      </div>
    </section>}
  </div>;
}
