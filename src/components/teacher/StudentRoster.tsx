import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowRightLeft, Award, Eye, Mail, Pencil, Search, Trash2, UsersRound, X } from 'lucide-react';
import { eduApi } from '../../api/client';
import { useI18n } from '../../i18n';
import type { Student, StudentPage, StudentRow } from '../../types';
import { Pagination, useDebounced, useServerPage } from '../ui/Pagination';
import { SelectField } from '../ui/SelectField';
import { StudentAvatar } from '../ui/StudentAvatar';
import { RowMenu } from '../ui/RowMenu';
import { Button } from '../ui/Button';
import { StudentFormModal } from './RosterForms';
import { DeleteStudentsModal, MoveStudentsModal, StudentDetailModal } from './StudentDialogs';

/** Students without a reviewed submission have no grade yet, whatever their stored status says. */
export const hasGrade = (student: Student) => student.completedCount > 0;

export function StudentStatusBadge({ student }: { student: Student }) {
  const { t } = useI18n();
  if (!hasGrade(student)) return <span className="badge badge-muted">{t('Chưa có điểm')}</span>;
  if (student.averageScore >= 8.5) return <span className="badge badge-success"><Award size={12} aria-hidden="true" />{t('Xuất sắc')}</span>;
  if (student.averageScore >= 7) return <span className="badge badge-info">{t('Khá')}</span>;
  if (student.averageScore >= 5) return <span className="badge badge-warning">{t('Trung bình')}</span>;
  return <span className="badge badge-danger"><AlertTriangle size={12} aria-hidden="true" />{t('Cần phụ đạo')}</span>;
}

const scoreTone = (s: Student) => !hasGrade(s) ? 'text-slate-500'
  : s.averageScore >= 8.5 ? 'text-emerald-600' : s.averageScore >= 7 ? 'text-indigo-600' : s.averageScore >= 5 ? 'text-amber-600' : 'text-rose-600';

type StatusFilter = 'all' | 'needs_support' | 'excellent' | 'ungraded';
// Labels are Vietnamese source text, translated where rendered.
const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả xếp loại' },
  { value: 'excellent', label: 'Xuất sắc (≥ 8.5)' },
  { value: 'needs_support', label: 'Cần bồi dưỡng (< 6.0)' },
  { value: 'ungraded', label: 'Chưa có điểm' },
];

interface StudentRosterProps {
  /** Only this class; leave out (or "all") for every class the user teaches. */
  classId?: string;
  title: string;
  /** Show the class column (the all-students screen); the class page hides it. */
  showClass?: boolean;
  /** Extra filters placed before the search box, e.g. a class picker. */
  filters?: ReactNode;
  /** Already-translated text shown when the list is empty. */
  emptyText?: string;
}

type Dialog = { kind: 'view' | 'edit' | 'delete'; student: StudentRow } | { kind: 'delete-many' | 'move-many' } | null;

/** The header checkbox: checked when the whole page is selected, mixed when part of it is. */
function PageCheckbox({ checked, mixed, onChange, label }: { checked: boolean; mixed: boolean; onChange: () => void; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <input ref={ref} type="checkbox" className="h-4 w-4 cursor-pointer accent-indigo-600" aria-label={label} checked={checked} onChange={onChange} />;
}

/** Searchable, filterable student table shared by the class detail and student screens; paged on the server. */
export function StudentRoster({ classId, title, showClass = false, filters, emptyText }: StudentRosterProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const q = useDebounced(query.trim());
  const filtered = q !== '' || status !== 'all';
  const pager = useServerPage<StudentRow, StudentPage>(
    (page, pageSize, signal) => eduApi.studentPage({ page, pageSize, classId, status, q }, signal),
    [classId, status, q]);
  const statusOptions = STATUS_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }));

  // Selection is kept across pages (names are remembered for the delete dialog) and cleared when the filters change.
  const [selected, setSelected] = useState<Map<string, string>>(new Map());
  const [dialog, setDialog] = useState<Dialog>(null);
  useEffect(() => setSelected(new Map()), [classId, status, q]);
  const clearSelection = () => setSelected(new Map());
  const toggle = (s: StudentRow) => setSelected(prev => {
    const next = new Map(prev);
    if (next.has(s.id)) next.delete(s.id); else next.set(s.id, s.name);
    return next;
  });
  const pageItems = pager.pageItems;
  const pageSelected = pageItems.filter(s => selected.has(s.id)).length;
  const allOnPage = pageItems.length > 0 && pageSelected === pageItems.length;
  const togglePage = () => setSelected(prev => {
    const next = new Map(prev);
    for (const s of pageItems) { if (allOnPage) next.delete(s.id); else next.set(s.id, s.name); }
    return next;
  });
  const columns = (showClass ? 7 : 6) + 2;

  return <section className="panel">
    <div className="panel-toolbar">
      <h2 className="panel-title">{title}<span className="count-pill">{pager.total}</span></h2>
      <div className="toolbar-controls">
        {filters}
        <SelectField ariaLabel={t('Lọc theo xếp loại')} value={status} onValueChange={v => setStatus(v as StatusFilter)} options={statusOptions} compact className="w-full sm:w-48" />
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input type="search" aria-label={t('Tìm học sinh')} placeholder={t('Tìm tên, mã số, email...')} value={query} onChange={e => setQuery(e.target.value)} />
        </label>
      </div>
    </div>

    {selected.size > 0 && <div className="flex flex-wrap items-center gap-2 border-b border-indigo-100 bg-indigo-50/70 px-5 py-2.5" role="toolbar" aria-label={t('Thao tác với học sinh đã chọn')}>
      <span className="text-sm font-bold text-indigo-900">{t('Đã chọn {count} học sinh', { count: selected.size })}</span>
      <button type="button" className="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-700 hover:underline" onClick={clearSelection}>
        <X size={14} aria-hidden="true" />{t('Bỏ chọn')}
      </button>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: 'move-many' })}><ArrowRightLeft size={15} aria-hidden="true" />{t('Chuyển lớp')}</Button>
        <Button variant="danger" size="sm" onClick={() => setDialog({ kind: 'delete-many' })}><Trash2 size={15} aria-hidden="true" />{t('Xóa đã chọn')}</Button>
      </div>
    </div>}

    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th className="w-10 !pr-0">
              <PageCheckbox label={t('Chọn tất cả học sinh trên trang')} checked={allOnPage} mixed={pageSelected > 0 && !allOnPage} onChange={togglePage} />
            </th>
            <th>{t('Học sinh')}</th>
            <th>{t('Mã số')}</th>
            {showClass && <th>{t('Lớp')}</th>}
            <th>{t('Điểm TB')}</th>
            <th>{t('Xếp loại')}</th>
            <th>{t('Chủ điểm còn yếu')}</th>
            <th className="text-right">{t('Đã nộp')}</th>
            <th className="w-12"><span className="sr-only">{t('Thao tác')}</span></th>
          </tr>
        </thead>
        <tbody>
          {pager.error ? (
            <tr><td colSpan={columns} className="empty-cell"><span role="alert">{pager.error}</span></td></tr>
          ) : pager.loading && !pager.data ? (
            <tr><td colSpan={columns} className="empty-cell"><span>{t('Đang tải...')}</span></td></tr>
          ) : pager.total === 0 ? (
            <tr><td colSpan={columns} className="empty-cell">
              <UsersRound size={28} aria-hidden="true" />
              <span>{filtered ? t('Không có học sinh nào khớp với bộ lọc.') : emptyText ?? t('Chưa có học sinh nào.')}</span>
            </td></tr>
          ) : pageItems.map(s => <tr key={s.id} className={selected.has(s.id) ? '[&>td]:!bg-indigo-50/60' : ''}>
            <td className="!pr-0">
              <input type="checkbox" className="h-4 w-4 cursor-pointer accent-indigo-600" aria-label={t('Chọn {name}', { name: s.name })}
                checked={selected.has(s.id)} onChange={() => toggle(s)} />
            </td>
            <td>
              <button type="button" className="flex items-center gap-3 text-left" onClick={() => setDialog({ kind: 'view', student: s })} title={t('Xem chi tiết')}>
                <StudentAvatar src={s.avatar} name={s.name} className="h-9 w-9 rounded-full text-xs" />
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 hover:text-indigo-700 hover:underline">{s.name}</div>
                  {s.email && <div className="flex items-center gap-1 text-[12px] text-slate-500"><Mail size={12} aria-hidden="true" />{s.email}</div>}
                </div>
              </button>
            </td>
            <td className="font-mono font-semibold text-slate-700 whitespace-nowrap">{s.code}</td>
            {showClass && <td className="max-w-[220px] truncate text-slate-700" title={s.className}>{s.className || '—'}</td>}
            <td><span className={`font-bold ${scoreTone(s)}`}>{hasGrade(s) ? `${s.averageScore} / 10` : '—'}</span></td>
            <td><StudentStatusBadge student={s} /></td>
            <td>
              <div className="flex max-w-xs flex-wrap gap-1">
                {s.weakTopics.length ? s.weakTopics.map(topic => <span key={topic} className="badge badge-danger-soft">{topic}</span>)
                  : <span className="text-[12px] italic text-slate-500">{hasGrade(s) ? t('Nắm vững kiến thức') : '—'}</span>}
              </div>
            </td>
            <td className="text-right font-semibold text-slate-700 whitespace-nowrap">
              {t('{done} / {total} bài', { done: s.submittedCount, total: s.assignedCount })}
            </td>
            <td className="text-right">
              <RowMenu label={t('Thao tác: {name}', { name: s.name })} items={[
                { label: t('Xem chi tiết'), icon: <Eye size={15} aria-hidden="true" />, onSelect: () => setDialog({ kind: 'view', student: s }) },
                { label: t('Sửa thông tin'), icon: <Pencil size={15} aria-hidden="true" />, onSelect: () => setDialog({ kind: 'edit', student: s }) },
                { label: t('Xóa học sinh'), icon: <Trash2 size={15} aria-hidden="true" />, danger: true, separated: true, onSelect: () => setDialog({ kind: 'delete', student: s }) },
              ]} />
            </td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <Pagination state={pager} unit={t('học sinh')} />

    {dialog?.kind === 'view' && <StudentDetailModal student={dialog.student} onClose={() => setDialog(null)}
      onEdit={() => setDialog({ kind: 'edit', student: dialog.student })} onDelete={() => setDialog({ kind: 'delete', student: dialog.student })} />}
    {dialog?.kind === 'edit' && <StudentFormModal student={dialog.student} onClose={() => setDialog(null)} />}
    {dialog?.kind === 'delete' && <DeleteStudentsModal students={[dialog.student]} onClose={() => setDialog(null)}
      onDeleted={() => setSelected(prev => { const next = new Map(prev); next.delete(dialog.student.id); return next; })} />}
    {dialog?.kind === 'delete-many' && <DeleteStudentsModal students={[...selected].map(([id, name]) => ({ id, name }))} onClose={() => setDialog(null)} onDeleted={clearSelection} />}
    {dialog?.kind === 'move-many' && <MoveStudentsModal studentIds={[...selected.keys()]} onClose={() => setDialog(null)} onMoved={clearSelection} />}
  </section>;
}
