import { TeacherChecklist } from './ClassTeachers';
import React, { useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ClassRoom, Student } from '../../types';
import { useI18n } from '../../i18n';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SelectField } from '../ui/SelectField';

// Values are stored data and stay Vietnamese; labels are translated where rendered.
const GRADE_OPTIONS = [
  { value: 'Lớp 6 (THCS)', label: 'Lớp 6 (THCS)' }, { value: 'Lớp 7 (THCS)', label: 'Lớp 7 (THCS)' },
  { value: 'Lớp 8 (THCS)', label: 'Lớp 8 (THCS)' }, { value: 'Lớp 9 (THCS)', label: 'Lớp 9 (THCS - Ôn thi vào 10)' },
  { value: 'Lớp 10 (THPT)', label: 'Lớp 10 (THPT)' }, { value: 'Lớp 11 (THPT)', label: 'Lớp 11 (THPT)' },
  { value: 'Lớp 12 (THPT)', label: 'Lớp 12 (THPT - Ôn thi Tốt nghiệp)' }, { value: 'Luyện thi IELTS', label: 'Luyện thi IELTS' },
];

function currentAcademicYear() {
  const now = new Date();
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start} - ${start + 1}`;
}

/** Keeps a dialog open with the API error, closes it on success. */
function useFormSubmit(onDone: () => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (action: () => Promise<void>) => {
    setSaving(true);
    setError(null);
    try { await action(); onDone(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); setSaving(false); }
  };
  return { saving, error, submit };
}

const FormError = ({ message }: { message: string | null }) =>
  message ? <p role="alert" className="form-error">{message}</p> : null;

/** Creates a class, or edits one when `classroom` is given. */
export function ClassFormModal({ onClose, classroom }: { onClose: () => void; classroom?: ClassRoom }) {
  const { addClass, updateClass, currentUser } = useApp();
  const { t } = useI18n();
  const [form, setForm] = useState(classroom
    ? { name: classroom.name, grade: classroom.grade, code: classroom.code, academicYear: classroom.academicYear, description: classroom.description ?? '' }
    : { name: '', grade: 'Lớp 9 (THCS)', code: '', academicYear: currentAcademicYear(), description: '' });
  const [teacherIds, setTeacherIds] = useState<string[]>(classroom?.teacherIds ?? []);
  const isAdmin = currentUser?.role === 'admin';
  const { saving, error, submit } = useFormSubmit(onClose);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });
  // A stored grade outside the list (older data) stays selectable.
  const gradeOptions = [...GRADE_OPTIONS, ...(GRADE_OPTIONS.some(o => o.value === form.grade) ? [] : [{ value: form.grade, label: form.grade }])]
    .map(o => ({ value: o.value, label: t(o.label) }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = { name: form.name.trim(), grade: form.grade, code: form.code.trim(), academicYear: form.academicYear.trim(), description: form.description.trim(), ...(isAdmin ? { teacherIds } : {}) };
    void submit(() => classroom ? updateClass(classroom.id, data) : addClass({ ...data, color: 'indigo' }));
  };
  const busyLabel = classroom ? t('Đang lưu...') : t('Đang tạo...');
  const submitLabel = classroom ? t('Lưu thay đổi') : t('Tạo lớp');

  return <Modal title={classroom ? t('Sửa thông tin lớp') : t('Tạo lớp học mới')} onClose={onClose} dismissible={!saving}
    footer={<>
      <Button variant="ghost" disabled={saving} onClick={onClose}>{t('Hủy')}</Button>
      <Button type="submit" form="class-form" disabled={saving}>{saving ? busyLabel : submitLabel}</Button>
    </>}>
    <form id="class-form" onSubmit={onSubmit} className="form-stack">
      <FormError message={error} />
      <label className="form-field">{t('Tên lớp học *')}
        <input required placeholder={t('Ví dụ: Lớp 9A2 - Tiếng Anh tăng cường')} value={form.name} onChange={set('name')} />
      </label>
      <div className="form-row">
        <label className="form-field">{t('Mã lớp *')}
          <input required placeholder="ENG-9A2" value={form.code} onChange={set('code')} />
        </label>
        <label className="form-field">{t('Năm học *')}
          <input required value={form.academicYear} onChange={set('academicYear')} />
        </label>
      </div>
      <div className="form-field">{t('Cấp lớp / Khối')}
        <SelectField ariaLabel={t('Cấp lớp / Khối')} value={form.grade} onValueChange={grade => setForm({ ...form, grade })} options={gradeOptions} className="w-full" />
      </div>
      <label className="form-field">{t('Mô tả hoặc mục tiêu lớp')}
        <textarea rows={3} placeholder={t('Chương trình học, sách giáo khoa hoặc mục tiêu đầu ra...')} value={form.description} onChange={set('description')} />
      </label>
      {isAdmin ? <div className="form-field">{t('Giáo viên phụ trách')}
        <TeacherChecklist value={teacherIds} onChange={setTeacherIds} />
      </div> : !classroom && <p className="text-xs text-slate-500">{t('Bạn sẽ là giáo viên phụ trách lớp này.')}</p>}
    </form>
  </Modal>;
}

/** Adds a student, or edits one when `student` is given. */
export function StudentFormModal({ onClose, defaultClassId, student }: { onClose: () => void; defaultClassId?: string; student?: Student }) {
  const { addStudent, updateStudent, classes } = useApp();
  const { t } = useI18n();
  const [form, setForm] = useState(student
    ? { name: student.name, code: student.code, email: student.email, classId: student.classId }
    : { name: '', code: '', email: '', classId: defaultClassId || classes[0]?.id || '' });
  const { saving, error, submit } = useFormSubmit(onClose);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.classId) return;
    const data = { name: form.name.trim(), code: form.code.trim(), email: form.email.trim(), classId: form.classId };
    void submit(() => student ? updateStudent(student.id, data) : addStudent(data));
  };
  const busyLabel = student ? t('Đang lưu...') : t('Đang thêm...');
  const submitLabel = student ? t('Lưu thay đổi') : t('Thêm học sinh');

  return <Modal title={student ? t('Sửa thông tin học sinh') : t('Thêm học sinh')} onClose={onClose} dismissible={!saving}
    footer={<>
      <Button variant="ghost" disabled={saving} onClick={onClose}>{t('Hủy')}</Button>
      <Button type="submit" form="student-form" disabled={saving || !form.classId}>{saving ? busyLabel : submitLabel}</Button>
    </>}>
    <form id="student-form" onSubmit={onSubmit} className="form-stack">
      <FormError message={error} />
      <label className="form-field">{t('Họ và tên *')}
        <input required placeholder={t('Ví dụ: Hoàng Tuấn Kiệt')} value={form.name} onChange={set('name')} />
      </label>
      <div className="form-row">
        <label className="form-field">{t('Mã học sinh *')}
          <input required placeholder="HS-0912" value={form.code} onChange={set('code')} />
        </label>
        <div className="form-field">{t('Lớp *')}
          <SelectField ariaLabel={t('Lớp')} value={form.classId} onValueChange={classId => setForm({ ...form, classId })} placeholder={t('Chọn lớp')}
            options={classes.map(c => ({ value: c.id, label: c.name }))} className="w-full" />
        </div>
      </div>
      <label className="form-field">{t('Email học sinh / phụ huynh (không bắt buộc)')}
        <input type="email" placeholder="tuankiet.hoang@school.edu.vn" value={form.email} onChange={set('email')} />
      </label>
      {!student && <p className="form-hint">{t('Để học sinh đăng nhập, quản trị viên tạo tài khoản và liên kết ở màn Tài khoản.')}</p>}
      {student && form.classId !== student.classId && <p className="form-hint">{t('Học sinh sẽ được chuyển sang lớp mới; các bài đã nộp vẫn được giữ.')}</p>}
    </form>
  </Modal>;
}

/** Confirms deleting a class; a class that still has students cannot be deleted. */
export function DeleteClassModal({ classroom, onClose, onDeleted }: { classroom: ClassRoom; onClose: () => void; onDeleted?: () => void }) {
  const { deleteClass, students, assessments, submissions } = useApp();
  const { t } = useI18n();
  const { saving, error, submit } = useFormSubmit(() => { onClose(); onDeleted?.(); });
  const [confirmed, setConfirmed] = useState(false);
  const members = students.filter(s => s.classId === classroom.id);
  const memberCount = members.length;
  const submissionCount = submissions.filter(s => members.some(m => m.id === s.studentId)).length;
  const assessmentCount = assessments.filter(a => a.classIds.includes(classroom.id)).length;

  return <Modal title={t('Xóa lớp')} subtitle={classroom.name} onClose={onClose} dismissible={!saving}
    footer={<>
      <Button variant="ghost" disabled={saving} onClick={onClose}>{t('Hủy')}</Button>
      <Button variant="danger" disabled={saving || (memberCount > 0 && !confirmed)} onClick={() => void submit(() => deleteClass(classroom.id, memberCount > 0))}>
        <Trash2 size={16} aria-hidden="true" />
        {saving ? t('Đang xóa...') : memberCount ? t('Xóa lớp và {count} học sinh', { count: memberCount }) : t('Xóa lớp')}
      </Button>
    </>}>
    <div className="form-stack">
      <FormError message={error} />
      <p className="text-sm text-slate-700">{t('Bạn có chắc muốn xóa lớp "{name}"?', { name: classroom.name })}</p>
      {memberCount > 0 && <>
        <p className="text-sm text-slate-700">{t('Lớp vẫn còn {count} học sinh. Xóa lớp sẽ xóa luôn các học sinh này cùng {submissions} bài đã nộp và tài khoản đăng nhập của các em.', { count: memberCount, submissions: submissionCount })}</p>
        <p className="text-sm text-slate-700">
          {t('Nếu muốn giữ học sinh, hãy chuyển các em sang lớp khác trước.')}{' '}
          <Link to={`/students?class=${encodeURIComponent(classroom.id)}`} className="font-semibold text-indigo-700 hover:underline" onClick={onClose}>{t('Mở danh sách học sinh của lớp')}</Link>
        </p>
        <label className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-sm font-semibold text-rose-800">
          <input type="checkbox" className="mt-0.5 h-4 w-4 cursor-pointer accent-rose-600" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} disabled={saving} />
          {t('Tôi hiểu, xóa cả {count} học sinh của lớp', { count: memberCount })}
        </label>
      </>}
      {assessmentCount > 0 && <p className="text-sm text-slate-700">{t('Lớp sẽ được gỡ khỏi {count} đề đã giao; đề nào không còn lớp nào sẽ trở về nháp.', { count: assessmentCount })}</p>}
      <p className="flex gap-2 rounded-xl bg-rose-50 p-3 text-[13px] text-rose-700">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{t('Không thể hoàn tác.')}
      </p>
    </div>
  </Modal>;
}
