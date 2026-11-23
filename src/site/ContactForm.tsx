import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { siteApi } from '../api/client';
import { useI18n } from '../i18n';
import type { ContactKind } from '../types';

const KINDS: { value: ContactKind; label: string }[] = [
  { value: 'partnership', label: 'Hợp tác' },
  { value: 'study', label: 'Đăng ký học / tư vấn' },
  { value: 'other', label: 'Khác' },
];

/** Visitors leave their details for partnership, lessons or anything else; admins see them in "Trang giới thiệu". */
export function ContactForm({ disabled = false }: { disabled?: boolean }) {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', contact: '', organization: '', kind: 'partnership' as ContactKind, message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm(prev => ({ ...prev, ...patch }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (disabled || busy) return;
    if (form.name.trim().length < 2) { setError(t('Hãy nhập họ tên.')); return; }
    if (form.contact.trim().length < 5) { setError(t('Hãy nhập số điện thoại hoặc email để cô liên hệ lại.')); return; }
    if (form.message.trim().length < 5) { setError(t('Hãy viết vài dòng nội dung.')); return; }
    setBusy(true); setError('');
    try { await siteApi.contact(form); setSent(true); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(false); }
  };

  if (sent) return <div className="lp-form-done" role="status">
    <CheckCircle2 size={34} aria-hidden="true" />
    <strong>{t('Đã gửi thông tin!')}</strong>
    <p>{t('Cảm ơn bạn. Cô Rosy sẽ liên hệ lại sớm nhất có thể.')}</p>
    <button type="button" className="lp-btn lp-btn-ghost" onClick={() => { setSent(false); setForm(prev => ({ ...prev, message: '' })); }}>{t('Gửi thêm tin nhắn')}</button>
  </div>;

  return <form className="lp-form" onSubmit={submit} noValidate aria-disabled={disabled || undefined}>
    {error && <p className="lp-form-error" role="alert">{error}</p>}
    <div className="lp-form-row">
      <label>{t('Họ và tên')} *<input value={form.name} onChange={e => set({ name: e.target.value })} autoComplete="name" maxLength={120} disabled={disabled} required /></label>
      <label>{t('Số điện thoại hoặc email')} *<input value={form.contact} onChange={e => set({ contact: e.target.value })} autoComplete="email" maxLength={160} disabled={disabled} required /></label>
    </div>
    <div className="lp-form-row">
      <label>{t('Trường / trung tâm (nếu có)')}<input value={form.organization} onChange={e => set({ organization: e.target.value })} autoComplete="organization" maxLength={200} disabled={disabled} /></label>
      <label>{t('Bạn cần')}<select value={form.kind} onChange={e => set({ kind: e.target.value as ContactKind })} disabled={disabled}>
        {KINDS.map(kind => <option key={kind.value} value={kind.value}>{t(kind.label)}</option>)}
      </select></label>
    </div>
    <label>{t('Nội dung')} *<textarea rows={4} value={form.message} onChange={e => set({ message: e.target.value })} maxLength={3000} disabled={disabled} required
      placeholder={t('Bạn muốn hợp tác, đăng ký học hay cần tư vấn điều gì?')} /></label>
    {/* Left empty by people; bots fill it. */}
    <label className="lp-trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => set({ website: e.target.value })} /></label>
    <button type="submit" className="lp-btn lp-btn-primary lp-form-submit" disabled={disabled || busy}>
      <Send size={17} aria-hidden="true" />{busy ? t('Đang gửi...') : t('Gửi thông tin')}
    </button>
  </form>;
}
