import { useState } from 'react';
import { AlertTriangle, Mail, Pencil, School, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { currentLocale, useI18n } from '../../i18n';
import type { Student, StudentRow } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SelectField } from '../ui/SelectField';
import { StudentAvatar } from '../ui/StudentAvatar';
import { hasGrade, StudentStatusBadge } from './StudentRoster';

const messageOf = (e: unknown) => e instanceof Error ? e.message : String(e);

/** Runs one request for a dialog: keeps it open with the error, closes it on success. */
function useAction(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await action(); onDone(); }
    catch (e) { setError(messageOf(e)); setBusy(false); }
  };
  return { busy, error, run };
}

/** A student's details: class, contact, results and the submissions this user can see. */
export function StudentDetailModal({ student, onClose, onEdit, onDelete }: {
  student: StudentRow; onClose: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const { classes, submissions, assessments } = useApp();
  const { t } = useI18n();
  const className = student.className || classes.find(c => c.id === student.classId)?.name || '—';
  const own = submissions.filter(s => s.studentId === student.id)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const titleOf = (id: string) => assessments.find(a => a.id === id)?.title || t('Bài kiểm tra');
  const date = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '—' : d.toLocaleString(currentLocale(), { dateStyle: 'short', timeStyle: 'short' }); };

  return <Modal title={student.name} size="lg" onClose={onClose}
    header={<div className="flex items-center gap-3">
      <StudentAvatar src={student.avatar} name={student.name} className="h-11 w-11 rounded-full text-sm" />
      <div className="min-w-0">
        <h2 className="truncate text-lg font-bold text-slate-900">{student.name}</h2>
        <p className="font-mono text-xs font-semibold text-slate-600">{student.code}</p>
      </div>
    </div>}
    footer={<>
      <Button variant="ghost" className="mr-auto text-rose-600" onClick={onDelete}><Trash2 size={16} aria-hidden="true" />{t('Xóa học sinh')}</Button>
      <Button variant="secondary" onClick={onClose}>{t('Đóng')}</Button>
      <Button onClick={onEdit}><Pencil size={16} aria-hidden="true" />{t('Sửa thông tin')}</Button>
    </>}>
    <div className="grid gap-5">
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 p-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500"><School size={13} aria-hidden="true" />{t('Lớp')}</dt>
          <dd className="mt-1 font-semibold text-slate-900">{className}</dd>
        </div>
        <div className="rounded-2xl border border-slate-200 p-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500"><Mail size={13} aria-hidden="true" />{t('Email')}</dt>
          <dd className="mt-1 break-all font-semibold text-slate-900">{student.email || '—'}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-50 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{t('Điểm TB')}</div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{hasGrade(student) ? `${student.averageScore} / 10` : '—'}</div>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{t('Xếp loại')}</div>
          <div className="mt-2"><StudentStatusBadge student={student} /></div>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{t('Đã nộp')}</div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{t('{done} / {total} bài', { done: student.submittedCount, total: student.assignedCount })}</div>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-900">{t('Chủ điểm còn yếu')}</h3>
        <div className="flex flex-wrap gap-1">
          {student.weakTopics.length ? student.weakTopics.map(topic => <span key={topic} className="badge badge-danger-soft">{topic}</span>)
            : <span className="text-[13px] italic text-slate-500">{hasGrade(student) ? t('Nắm vững kiến thức') : '—'}</span>}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-900">{t('Bài đã nộp')}</h3>
        {own.length ? <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
          {own.map(s => <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="truncate font-semibold text-slate-900">{titleOf(s.assessmentId)}</div>
              <div className="text-[12px] text-slate-500">{date(s.submittedAt)}</div>
            </div>
            {s.status === 'published' && s.finalScore !== null
              ? <span className="whitespace-nowrap font-bold text-indigo-600">{s.finalScore} / 10</span>
              : <span className="badge badge-warning">{t('Chờ duyệt')}</span>}
          </li>)}
        </ul> : <p className="text-[13px] text-slate-500">{t('Học sinh chưa nộp bài nào.')}</p>}
      </div>
    </div>
  </Modal>;
}

/** Confirms deleting one or more students, saying what goes with them. */
export function DeleteStudentsModal({ students, onClose, onDeleted }: { students: Pick<Student, 'id' | 'name'>[]; onClose: () => void; onDeleted?: () => void }) {
  const { deleteStudents } = useApp();
  const { t } = useI18n();
  const { busy, error, run } = useAction(() => { onDeleted?.(); onClose(); });
  const single = students.length === 1;

  return <Modal title={single ? t('Xóa học sinh') : t('Xóa {count} học sinh', { count: students.length })} onClose={onClose} dismissible={!busy}
    footer={<>
      <Button variant="ghost" disabled={busy} onClick={onClose}>{t('Hủy')}</Button>
      <Button variant="danger" disabled={busy} onClick={() => void run(() => deleteStudents(students.map(s => s.id)))}>
        <Trash2 size={16} aria-hidden="true" />{busy ? t('Đang xóa...') : t('Xóa')}
      </Button>
    </>}>
    <div className="form-stack">
      {error && <p role="alert" className="form-error">{error}</p>}
      <p className="text-sm text-slate-700">
        {single ? t('Bạn có chắc muốn xóa học sinh "{name}"?', { name: students[0]?.name ?? '' }) : t('Bạn có chắc muốn xóa {count} học sinh đã chọn?', { count: students.length })}
      </p>
      {!single && <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-sm text-slate-700">
        {students.map(s => <li key={s.id}>{s.name}</li>)}
      </ul>}
      <p className="flex gap-2 rounded-xl bg-rose-50 p-3 text-[13px] text-rose-700">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        {t('Các bài đã nộp và tài khoản đăng nhập của học sinh cũng sẽ bị xóa. Không thể hoàn tác.')}
      </p>
    </div>
  </Modal>;
}

/** Moves the selected students to another class. */
export function MoveStudentsModal({ studentIds, onClose, onMoved }: { studentIds: string[]; onClose: () => void; onMoved?: () => void }) {
  const { classes, moveStudents } = useApp();
  const { t } = useI18n();
  const [classId, setClassId] = useState('');
  const { busy, error, run } = useAction(() => { onMoved?.(); onClose(); });

  return <Modal title={t('Chuyển {count} học sinh sang lớp khác', { count: studentIds.length })} onClose={onClose} dismissible={!busy}
    footer={<>
      <Button variant="ghost" disabled={busy} onClick={onClose}>{t('Hủy')}</Button>
      <Button disabled={busy || !classId} onClick={() => void run(() => moveStudents(studentIds, classId))}>{busy ? t('Đang chuyển...') : t('Chuyển lớp')}</Button>
    </>}>
    <div className="form-stack">
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="form-field">{t('Lớp mới')}
        <SelectField ariaLabel={t('Lớp mới')} value={classId} onValueChange={setClassId} placeholder={t('Chọn lớp')}
          options={classes.map(c => ({ value: c.id, label: c.name }))} className="w-full" />
      </div>
      <p className="form-hint">{t('Các bài đã nộp vẫn được giữ.')}</p>
    </div>
  </Modal>;
}
