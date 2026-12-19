import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExamTaker } from '../components/student/ExamTaker';
import { attemptsOf, canRetry, wrongQuestionIds } from '../utils/assessmentLogic';
import { useI18n } from '../i18n';

/** A student taking one assessment in the full-screen layout, or retrying the questions they got wrong. */
export function TakeAssessmentPage() {
  const { assessmentId = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { assessments, submissions, currentStudentId, loading } = useApp();
  // Counts the goes in this visit, so "try again" mounts a fresh taker.
  const [round, setRound] = useState(0);
  const assessment = assessments.find(a => a.id === assessmentId);
  const own = submissions.find(s => s.assessmentId === assessmentId && s.studentId === currentStudentId);
  const open = assessment && assessment.status === 'published' && new Date(assessment.dueDate).getTime() >= Date.now();
  const back = () => navigate('/student');
  const retry = assessment && own ? { attempt: attemptsOf(own).length + 1, questionIds: wrongQuestionIds(assessment.questions, own.answers, own.questionScores) } : undefined;

  // The API enforces the same rules; this only explains them instead of failing on submit.
  const problem = !assessment ? (loading ? t('Đang tải bài...') : t('Không tìm thấy bài này.'))
    : !open ? t('Bài này đã đóng hoặc đã quá hạn nộp.')
    : own && !canRetry(assessment) ? t('Em đã nộp bài này rồi.')
    : own && own.status !== 'published' ? t('Bài này đang chờ thầy cô chấm. Em có thể làm lại câu sai sau khi có điểm.')
    : retry && retry.questionIds.length === 0 ? t('Em đã làm đúng hết, không còn câu nào để làm lại.')
    : null;

  if (problem) return <div className="grid min-h-dvh place-items-center p-4">
    <div className="empty-state panel max-w-md">
      <FileText size={32} aria-hidden="true" />
      <strong>{problem}</strong>
      <Link to="/student" className="btn btn-secondary btn-md"><ArrowLeft size={16} aria-hidden="true" />{t('Về trang của em')}</Link>
    </div>
  </div>;

  return <ExamTaker key={round} assessment={assessment!} retry={retry} onExit={back} onCompleted={back}
    onShowResult={submission => navigate(`/student/results/${encodeURIComponent(submission.id)}`)}
    onRetry={() => setRound(r => r + 1)} />;
}
