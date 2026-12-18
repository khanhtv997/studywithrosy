import { useParams } from 'react-router';
import { SubmissionReview } from '../components/teacher/SubmissionReview';

export function SubmissionReviewPage() {
  const { submissionId = '' } = useParams();
  return <SubmissionReview submissionId={submissionId} />;
}
