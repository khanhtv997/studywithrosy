import { Volume2 } from 'lucide-react';
import type { Question } from '../../types';
import { safeSrc } from '../../site/urls';
import { useI18n } from '../../i18n';

/** The picture and recording of a question (a sign to read, a listening section), when it has them. */
export function QuestionMedia({ question, compact = false }: { question: Pick<Question, 'imageUrl' | 'audioUrl'>; compact?: boolean }) {
  const { t } = useI18n();
  const image = safeSrc(question.imageUrl);
  const audio = safeSrc(question.audioUrl);
  if (!image && !audio) return null;
  return <div className={compact ? 'mb-3 space-y-2' : 'space-y-4'}>
    {audio && <div className={`flex items-center gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 ${compact ? 'p-2' : 'p-3 sm:p-4'}`}>
      <Volume2 className="h-5 w-5 shrink-0 text-indigo-600" aria-hidden="true" />
      <audio controls preload="metadata" src={audio} className="h-10 w-full" aria-label={t('Đoạn ghi âm')} />
    </div>}
    {image && <img src={image} alt={t('Hình minh hoạ của câu hỏi')} className={`rounded-2xl border border-slate-200 bg-white object-contain ${compact ? 'max-h-48' : 'max-h-96'}`} />}
  </div>;
}
