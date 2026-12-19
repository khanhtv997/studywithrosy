import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import confetti from 'canvas-confetti';
import { ArrowLeft, Award, BookOpen, CalendarClock, ClipboardCheck, RotateCcw, School, Send, Sparkles, Timer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { eduApi } from '../../api/client';
import type { Assessment, Submission } from '../../types';
import { attemptsOf, gradeSubmission, isAnswerCorrect, isManuallyGraded, type QuestionScores } from '../../utils/assessmentLogic';
import type { Question } from '../../types';
import { Calculator, Check, X } from 'lucide-react';
import { AnswerHistory } from '../ui/AnswerHistory';
import { AttemptHistory } from '../ui/AttemptHistory';
import { QuestionReview } from '../ui/QuestionReview';
import { PageHeader } from '../ui/PageHeader';
import { Button } from '../ui/Button';
import { StudentAvatar } from '../ui/StudentAvatar';
import { useI18n } from '../../i18n';

const formatTime = (iso: string, locale: string) => new Date(iso).toLocaleString(locale, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

/** Parses the score field; returns null unless it is a number from 0 to 10. */
function parseScore(value: string): number | null {
  const score = Number(value.replace(',', '.'));
  return value.trim() !== '' && Number.isFinite(score) && score >= 0 && score <= 10 ? Math.round(score * 10) / 10 : null;
}

/**
 * Full page for grading one submission: the student's answers on the left, the score and
 * feedback form beside them. Opened from the grading list; going back returns to it.
 */
export function SubmissionReview({ submissionId }: { submissionId: string }) {
  const { submissions, loading } = useApp();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const loaded = submissions.find(s => s.id === submissionId);
  const [fetched, setFetched] = useState<Submission | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const submission = loaded ?? (fetched?.id === submissionId ? fetched : null);

  // The list is paged from the server, so it may show a submission newer than the loaded data: fetch it.
  useEffect(() => {
    if (loaded || loading) return;
    let cancelled = false;
    setFetchError(null);
    eduApi.submission(submissionId).then(
      item => { if (!cancelled) setFetched(item); },
      cause => { if (!cancelled) setFetchError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { cancelled = true; };
  }, [submissionId, loaded, loading]);

  // Back to the list the teacher came from (its filters live in the URL), or to the grading page.
  const goBack = () => { if (location.key === 'default') navigate('/grading'); else navigate(-1); };

  if (!submission) return <div className="page-stack">
    <div className="empty-state panel">
      <ClipboardCheck size={32} aria-hidden="true" />
      <strong>{fetchError ? t('Không tìm thấy bài nộp này') : t('Đang tải bài nộp...')}</strong>
      {fetchError && <Link to="/grading" className="btn btn-secondary btn-md"><ArrowLeft size={16} aria-hidden="true" />{t('Về trang chấm bài')}</Link>}
    </div>
  </div>;

  return <ReviewForm key={submission.id} submission={submission} onDone={goBack} />;
}

function ReviewForm({ submission, onDone }: { submission: Submission; onDone: () => void }) {
  const { assessments, classes, students, reviewSubmission } = useApp();
  const { t, locale } = useI18n();
  const assessment: Assessment | undefined = assessments.find(a => a.id === submission.assessmentId);
  const student = students.find(s => s.id === submission.studentId);
  const classroom = student ? classes.find(c => c.id === student.classId) : undefined;
  const isPending = submission.status === 'pending_review';
  const attempts = attemptsOf(submission);
  const firstScore = attempts[0].autoScore;

  const [scoreInput, setScoreInput] = useState(String(submission.finalScore ?? submission.autoScore));
  // The teacher's per-question decisions; the total is recomputed from them.
  const [scores, setScores] = useState<QuestionScores>(submission.questionScores ?? {});
  const recomputed = assessment ? gradeSubmission(assessment.questions, submission.answers, scores).autoScore : null;
  const setQuestionScore = (question: Question, points: number | undefined) => {
    const next = { ...scores };
    if (points === undefined) delete next[question.id]; else next[question.id] = points;
    setScores(next);
    if (assessment) setScoreInput(String(gradeSubmission(assessment.questions, submission.answers, next).autoScore));
  };
  const [feedbackInput, setFeedbackInput] = useState(submission.teacherFeedback || '');
  const [isGeneratingAiFeedback, setIsGeneratingAiFeedback] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsedScore = parseScore(scoreInput);

  const handleGenerateAiFeedback = async () => {
    if (!assessment) return;
    const weakQuestions = assessment.questions
      .filter(q => !isAnswerCorrect(q, submission.answers[q.id]))
      .map(q => ({ text: q.text, studentAnswer: submission.answers[q.id] || '(Bỏ trống)', correctAnswer: q.correctAnswer, grammarTopic: q.grammarTopic, explanation: q.explanation }));
    setIsGeneratingAiFeedback(true);
    setError(null);
    try {
      const data = await eduApi.feedback({ studentName: submission.studentName, assessmentTitle: assessment.title, score: parsedScore ?? submission.autoScore, weakQuestions });
      if (data.feedback) setFeedbackInput(data.feedback);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Không tạo được gợi ý nhận xét.'));
    } finally {
      setIsGeneratingAiFeedback(false);
    }
  };

  const handlePublish = async () => {
    if (parsedScore === null) { setError(t('Điểm phải là số từ 0 đến 10.')); return; }
    setPublishing(true);
    setError(null);
    try {
      await reviewSubmission(submission.id, parsedScore, feedbackInput.trim() || 'Thầy/Cô đã duyệt bài làm của em.', scores);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Không lưu được kết quả.'));
      setPublishing(false);
      return;
    }
    setPublishing(false);
    confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 } });
    onDone();
  };

  const essayPoints = assessment?.questions.filter(q => q.type === 'essay').reduce((sum, q) => sum + q.points, 0) ?? 0;

  return <div className="page-stack">
    <PageHeader
      eyebrow={<Link to="/grading" className="back-link" onClick={event => { event.preventDefault(); onDone(); }}><ArrowLeft size={14} aria-hidden="true" />{t('Chấm và duyệt bài')}</Link>}
      title={<span className="flex items-center gap-3">
        <StudentAvatar src={submission.studentAvatar} name={submission.studentName} className="h-11 w-11 rounded-full" />
        {submission.studentName}
      </span>}
      description={assessment?.title ?? t('Bài đã xóa')}
      actions={isPending
        ? <span className="badge badge-warning badge-lg">{t('Chờ chốt điểm')}</span>
        : submission.isReviewed
          ? <span className="badge badge-success badge-lg">{t('Đã công bố')}</span>
          : <span className="badge badge-info badge-lg">{t('Đã chấm tự động')}</span>}>
      <div className="info-chips">
        {classroom && <span><School size={14} aria-hidden="true" />{classroom.name}</span>}
        <span><CalendarClock size={14} aria-hidden="true" />{t('Nộp lúc')} {formatTime(submission.submittedAt, locale)}</span>
        <span><Timer size={14} aria-hidden="true" />{t('Làm trong {minutes} phút', { minutes: Math.max(1, Math.round(submission.timeSpentSeconds / 60)) })}</span>
        <span><Award size={14} aria-hidden="true" />{t('Tự chấm')} {submission.autoScore} / 10</span>
        {attempts.length > 1 && <span><RotateCcw size={14} aria-hidden="true" />{t('Làm {count} lần · lần đầu {score} điểm', { count: attempts.length, score: firstScore })}</span>}
      </div>
    </PageHeader>

    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="panel">
        <div className="panel-toolbar">
          <h2 className="panel-title">
            <BookOpen size={18} className="text-indigo-600" aria-hidden="true" />{t('Chi tiết từng câu')}
            {assessment && <span className="count-pill">{t('{count} câu', { count: assessment.questions.length })}</span>}
          </h2>
        </div>
        <div className="space-y-4 p-5">
          {assessment && attempts.length > 1 && <AttemptHistory attempts={attempts} questions={assessment.questions} />}
          {assessment
            ? assessment.questions.map((q, idx) => <div key={q.id}>
                <QuestionReview question={q} index={idx} answer={submission.answers[q.id]} pickLabel={t('Học sinh chọn')} awarded={scores[q.id]} />
                <GradeControls question={q} answer={submission.answers[q.id]} awarded={scores[q.id]} disabled={publishing} onChange={points => setQuestionScore(q, points)} />
                <AnswerHistory question={q} attempts={attempts} />
              </div>)
            : <p className="text-sm text-slate-700">{t('Không tìm thấy đề của bài nộp này.')}</p>}
        </div>
      </section>

      <aside className="panel lg:sticky lg:top-[98px]">
        <div className="panel-toolbar bg-indigo-50/50">
          <h2 className="panel-title"><Award size={18} className="text-indigo-600" aria-hidden="true" />{t('Chốt điểm & nhận xét')}</h2>
        </div>
        <div className="space-y-5 p-5">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
          {!isPending && !submission.isReviewed && <p className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs leading-relaxed text-sky-900">
            {t('Bài không có câu tự luận nên đã được chấm tự động và học sinh đã thấy điểm. Thầy cô có thể sửa điểm hoặc thêm nhận xét; học sinh sẽ được báo.')}
          </p>}
          {essayPoints > 0 && assessment && <p className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-xs leading-relaxed text-indigo-900">
            {t('Bài có câu tự luận ({essay} / {total} điểm của đề). Điểm tự động chưa tính phần này — thầy cô đọc bài viết rồi nhập điểm chính thức.', { essay: essayPoints, total: assessment.totalPoints })}
          </p>}
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <span className="mb-1 block text-xs font-bold text-slate-700">{t('Điểm tự động')}</span>
              <span className="text-lg font-bold text-slate-600">{submission.autoScore} / 10</span>
            </div>
            {recomputed !== null && Object.keys(scores).length > 0 && <div>
              <span className="mb-1 block text-xs font-bold text-slate-700">{t('Tính lại theo từng câu')}</span>
              <span className="text-lg font-bold text-indigo-700">{recomputed} / 10</span>
            </div>}
            <div className="hidden h-10 w-px bg-indigo-200 sm:block" />
            <label className="block text-xs font-bold text-indigo-950">{t('Điểm chính thức (thang 10)')}
              <span className="mt-1 flex items-center gap-2">
                <input type="number" inputMode="decimal" step="0.1" min="0" max="10" value={scoreInput} onChange={e => setScoreInput(e.target.value)}
                  aria-invalid={parsedScore === null} disabled={publishing}
                  className={`w-24 rounded-xl border-2 bg-white px-3 py-1.5 text-center text-lg font-bold text-indigo-900 focus:outline-hidden ${parsedScore === null ? 'border-rose-500' : 'border-indigo-500'}`} />
                <span className="text-xs font-normal text-slate-700">/ 10</span>
              </span>
            </label>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="review-feedback" className="block text-xs font-bold text-slate-700">{t('Nhận xét gửi học sinh')}</label>
              <button type="button" disabled={isGeneratingAiFeedback || publishing || !assessment} onClick={handleGenerateAiFeedback}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50">
                {isGeneratingAiFeedback
                  ? <><span className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />{t('Đang soạn gợi ý...')}</>
                  : <><Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />{t('Gợi ý nhận xét')}</>}
              </button>
            </div>
            <textarea id="review-feedback" rows={7} value={feedbackInput} onChange={e => setFeedbackInput(e.target.value)} disabled={publishing}
              placeholder={t('Viết nhận xét về điểm mạnh và điều học sinh cần cải thiện...')}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-indigo-500" />
          </div>
          {recomputed !== null && parsedScore !== null && parsedScore !== recomputed && Object.keys(scores).length > 0 && <button type="button" onClick={() => setScoreInput(String(recomputed))} className="btn btn-secondary btn-sm">
            <Calculator size={14} aria-hidden="true" />{t('Dùng điểm tính lại: {score}', { score: recomputed })}
          </button>}
          <p className="text-xs text-slate-600">{t('Sửa kết quả từng câu ở cột bên trái: điểm chính thức được tính lại theo đó. Học sinh thấy điểm và nhận xét sau khi thầy cô công bố.')}</p>
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <Button variant="ghost" disabled={publishing} onClick={onDone}>{t('Quay lại danh sách')}</Button>
            <button type="button" disabled={publishing || parsedScore === null} onClick={handlePublish}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50">
              <Send className="h-4 w-4" aria-hidden="true" />{publishing ? t('Đang lưu...') : t('Chốt điểm & công bố')}
            </button>
          </div>
        </div>
      </aside>
    </div>
  </div>;
}

/**
 * The teacher's say on one question: mark an automatically checked answer right or wrong when the
 * check got it wrong (typos, an unlisted but valid answer), or give an essay its points.
 */
function GradeControls({ question, answer, awarded, disabled, onChange }: {
  question: Question; answer: string | undefined; awarded: number | undefined; disabled: boolean; onChange: (points: number | undefined) => void;
}) {
  const { t } = useI18n();
  const points = question.points || 1;
  if (isManuallyGraded(question)) {
    return <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/40 px-3 py-2 text-xs">
      <span className="font-bold text-indigo-950">{t('Điểm câu này')}</span>
      <input type="number" inputMode="decimal" min={0} max={points} step={0.25} disabled={disabled} value={awarded ?? ''} placeholder="0"
        onChange={e => { const v = e.target.value.trim(); onChange(v === '' ? undefined : Math.min(points, Math.max(0, Number(v.replace(',', '.')) || 0))); }}
        className="w-20 rounded-lg border border-indigo-300 bg-white px-2 py-1 text-center font-bold text-indigo-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500" />
      <span className="text-slate-600">/ {points}</span>
      {awarded === undefined && <span className="text-slate-500">{t('Chưa chấm: câu này đang tính 0 điểm.')}</span>}
    </div>;
  }
  const machine = isAnswerCorrect(question, answer);
  const current = awarded === undefined ? machine : awarded >= points;
  const choose = (right: boolean) => onChange(right === machine ? undefined : right ? points : 0);
  return <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
    <span className="font-bold text-slate-700">{t('Kết quả câu này')}</span>
    <div className="segmented" role="group" aria-label={t('Kết quả câu {n}', { n: question.order })}>
      <button type="button" disabled={disabled} aria-pressed={current} className={current ? 'is-active' : ''} onClick={() => choose(true)}><Check size={13} aria-hidden="true" />{t('Đúng')}</button>
      <button type="button" disabled={disabled} aria-pressed={!current} className={!current ? 'is-active' : ''} onClick={() => choose(false)}><X size={13} aria-hidden="true" />{t('Sai')}</button>
    </div>
    <span className="text-slate-500">{awarded === undefined ? t('Theo máy chấm') : t('Thầy cô đã sửa (máy chấm {verdict})', { verdict: machine ? t('đúng') : t('sai') })}</span>
  </div>;
}
