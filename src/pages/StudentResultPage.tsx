import { useParams } from 'react-router';
import { StudentResult } from '../components/student/StudentResult';

export function StudentResultPage() {
  const { submissionId = '' } = useParams();
  return <StudentResult submissionId={submissionId} />;
}
