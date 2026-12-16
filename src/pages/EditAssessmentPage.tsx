import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, FileText } from 'lucide-react';
import { AssessmentComposer } from '../components/teacher/AssessmentComposer';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';

/** Edits an existing assessment in the composer; questions are locked once students have submitted. */
export function EditAssessmentPage() {
  const { assessmentId = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { assessments, submissions, loading } = useApp();
  const assessment = assessments.find(a => a.id === assessmentId);

  if (!assessment) return <div className="page-stack"><div className="empty-state panel">
    <FileText size={32} aria-hidden="true" />
    <strong>{loading ? t('Đang tải bài...') : t('Không tìm thấy bài này')}</strong>
    <Link to="/assessments" className="btn btn-secondary btn-md"><ArrowLeft size={16} aria-hidden="true" />{t('Về danh sách')}</Link>
  </div></div>;

  // key: a fresh composer if the data behind it is a different assessment.
  return <AssessmentComposer key={assessment.id} assessment={assessment}
    questionsLocked={submissions.some(s => s.assessmentId === assessment.id)}
    onCancel={() => navigate('/assessments')} onCreated={() => navigate('/assessments')} />;
}
