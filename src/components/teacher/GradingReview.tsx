import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { AlertCircle, Check, CheckCircle2, ClipboardCheck, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { eduApi } from '../../api/client';
import type { SubmissionPage, SubmissionRow } from '../../types';
import { SelectField } from '../ui/SelectField';
import { PageHeader } from '../ui/PageHeader';
import { Pagination, useDebounced, useServerPage } from '../ui/Pagination';
import { Tabs } from '../ui/Tabs';
import { StudentAvatar } from '../ui/StudentAvatar';
import { useI18n } from '../../i18n';
import { attemptsOf } from '../../utils/assessmentLogic';

const formatTime = (iso: string, locale: string) => new Date(iso).toLocaleString(locale, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

type StatusFilter = 'pending' | 'published' | 'all';
const STATUS_FILTERS: StatusFilter[] = ['pending', 'published', 'all'];

/**
 * The list of submissions to grade. Filters live in the URL (?status, ?class, ?assessment, ?q),
 * so coming back from a submission's page lands on the same list.
 */
export const GradingReview: React.FC = () => {
  const { assessments, classes, submissions } = useApp();
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();

  const assessmentById = new Map(assessments.map(a => [a.id, a]));
  const filterAssessmentId = params.get('assessment') || 'all';
  const statusParam = params.get('status');
  const filterStatus: StatusFilter = STATUS_FILTERS.includes(statusParam as StatusFilter) ? statusParam as StatusFilter : 'pending';
  // Opened for one assessment taught to a single class, the list starts on that class.
  const defaultClassId = () => { const classIds = assessmentById.get(filterAssessmentId)?.classIds ?? []; return classIds.length === 1 ? classIds[0] : 'all'; };
  const filterClassId = params.get('class') || defaultClassId();
  const query = params.get('q') || '';

  const setFilters = (changes: Record<string, string>) => setParams(prev => {
    const next = new URLSearchParams(prev);
    for (const [key, value] of Object.entries(changes)) { if (value) next.set(key, value); else next.delete(key); }
    return next;
  }, { replace: true });

  const assessmentOptions = filterClassId === 'all' ? assessments : assessments.filter(a => a.classIds.includes(filterClassId));
  const changeClass = (classId: string) => {
    // Keep the chosen assessment only if it belongs to the new class.
    const keep = classId === 'all' || !!assessmentById.get(filterAssessmentId)?.classIds.includes(classId);
    setFilters({ class: classId, assessment: keep && filterAssessmentId !== 'all' ? filterAssessmentId : '' });
  };

  const q = useDebounced(query.trim());
  // Filtering, per-status counts and paging happen on the server (oldest pending first, reviewed newest first).
  const pager = useServerPage<SubmissionRow, SubmissionPage>(
    (page, pageSize, signal) => eduApi.submissionPage({ page, pageSize, status: filterStatus, classId: filterClassId, assessmentId: filterAssessmentId, q }, signal),
    [filterStatus, filterClassId, filterAssessmentId, q]);
  const statusCounts = pager.data?.counts ?? { pending: 0, published: 0, all: 0 };
  const pendingCount = submissions.filter(s => s.status === 'pending_review').length;

  return (
    <div className="page-stack">
      <PageHeader icon={CheckCircle2} title={t('Chấm và duyệt bài')}
        description={t('Xem bài học sinh đã nộp, kiểm tra điểm và viết nhận xét. Học sinh thấy kết quả sau khi thầy cô duyệt.')}
        actions={pendingCount > 0
          ? <span className="badge badge-warning badge-lg"><AlertCircle size={15} aria-hidden="true" />{t('{count} bài chờ duyệt', { count: pendingCount })}</span>
          : <span className="badge badge-success badge-lg"><Check size={15} aria-hidden="true" />{t('Đã duyệt hết')}</span>} />

      <section className="panel">
        <div className="panel-toolbar">
          <Tabs ariaLabel={t('Trạng thái bài nộp')} value={filterStatus} onChange={status => setFilters({ status: status === 'pending' ? '' : status })} options={[
            { value: 'pending', label: t('Chờ duyệt'), count: statusCounts.pending },
            { value: 'published', label: t('Đã công bố'), count: statusCounts.published },
            { value: 'all', label: t('Tất cả'), count: statusCounts.all },
          ]} />
          <div className="toolbar-controls">
            <SelectField ariaLabel={t('Lọc theo lớp')} value={filterClassId} onValueChange={changeClass} compact className="w-full sm:w-52"
              options={[{ value: 'all', label: t('Tất cả các lớp') }, ...classes.map(c => ({ value: c.id, label: c.name }))]} />
            <SelectField ariaLabel={t('Lọc theo bài tập')} value={filterAssessmentId} onValueChange={id => setFilters({ assessment: id === 'all' ? '' : id })} compact className="w-full sm:w-60"
              options={[{ value: 'all', label: t('Tất cả bài tập') }, ...assessmentOptions.map(a => ({ value: a.id, label: a.title }))]} />
            <label className="search-field">
              <Search size={16} aria-hidden="true" />
              <input type="search" aria-label={t('Tìm học sinh')} placeholder={t('Tìm tên học sinh...')} value={query} onChange={e => setFilters({ q: e.target.value })} />
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[960px]">
            <thead>
              <tr>
                <th>{t('Học sinh')}</th>
                <th>{t('Bài tập')}</th>
                <th>{t('Lớp')}</th>
                <th>{t('Nộp lúc')}</th>
                <th className="text-center">{t('Tự chấm')}</th>
                <th className="text-center">{t('Điểm chốt')}</th>
                <th>{t('Trạng thái')}</th>
                <th className="text-right">{t('Thao tác')}</th>
              </tr>
            </thead>
            <tbody>
              {pager.error ? (
                <tr><td colSpan={8} className="empty-cell"><span role="alert">{pager.error}</span></td></tr>
              ) : pager.loading && !pager.data ? (
                <tr><td colSpan={8} className="empty-cell"><span>{t('Đang tải...')}</span></td></tr>
              ) : pager.total === 0 ? (
                <tr><td colSpan={8} className="empty-cell">
                  <ClipboardCheck size={28} aria-hidden="true" />
                  <span>{filterStatus === 'pending' && !query && filterAssessmentId === 'all' && filterClassId === 'all' ? t('Không còn bài nào chờ duyệt.') : t('Không có bài nộp nào khớp với bộ lọc.')}</span>
                </td></tr>
              ) : pager.pageItems.map((sub) => {
                const isPending = sub.status === 'pending_review';
                const tries = attemptsOf(sub).length;
                return (
                  <tr key={sub.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <StudentAvatar src={sub.studentAvatar} name={sub.studentName} className="h-9 w-9 rounded-full text-xs" />
                        <span className="whitespace-nowrap font-bold text-slate-900">{sub.studentName}</span>
                      </div>
                    </td>
                    <td className="max-w-[260px]"><span className="line-clamp-2 font-medium text-slate-800" title={sub.assessmentTitle}>{sub.assessmentTitle || t('Bài đã xóa')}</span></td>
                    <td className="max-w-[200px] truncate text-slate-600" title={sub.className}>{sub.className || '—'}</td>
                    <td className="whitespace-nowrap text-slate-600">{formatTime(sub.submittedAt, locale)}</td>
                    <td className="text-center font-semibold text-slate-700">
                      {sub.autoScore}
                      {tries > 1 && <span className="ml-1.5 badge badge-info" title={t('Lần đầu {score} điểm', { score: attemptsOf(sub)[0].autoScore })}>{t('Lần {number}', { number: tries })}</span>}
                    </td>
                    <td className="text-center font-bold">{sub.finalScore !== null ? <span className="text-emerald-600">{sub.finalScore}</span> : <span className="text-slate-400">—</span>}</td>
                    <td>{isPending ? <span className="badge badge-warning">{t('Chờ duyệt')}</span>
                      : sub.isReviewed ? <span className="badge badge-success">{t('Đã công bố')}</span>
                      : <span className="badge badge-info">{t('Đã chấm tự động')}</span>}</td>
                    <td className="text-right">
                      <Link to={`/grading/${encodeURIComponent(sub.id)}`} className={`btn btn-sm ${isPending ? 'btn-primary' : 'btn-secondary'}`}>
                        {isPending ? t('Chấm bài') : t('Xem lại')}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination state={pager} unit={t('bài nộp')} />
      </section>
    </div>
  );
};
