import React, { useEffect, useState } from 'react';
import { BadgeCheck, EyeOff, MessageSquare, Send, Trash2 } from 'lucide-react';
import { siteApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import type { BlogComment } from '../types';
import { initials } from './sections';

/** "5 phút trước", "3 ngày trước", then a date. */
function when(iso: string, locale: string, t: (key: string, vars?: Record<string, string | number>) => string) {
  const minutes = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return t('vừa xong');
  if (minutes < 60) return t('{n} phút trước', { n: Math.floor(minutes) });
  if (minutes < 1440) return t('{n} giờ trước', { n: Math.floor(minutes / 60) });
  if (minutes < 10080) return t('{n} ngày trước', { n: Math.floor(minutes / 1440) });
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Readers' comments under a post. Visitors write with a name (and an email only the admin sees);
 * signed-in users comment under their account name. Admins can hide or delete a comment here.
 */
export function Comments({ slug, onCount }: { slug: string; onCount?: (count: number) => void }) {
  const { currentUser } = useApp();
  const { t, locale } = useI18n();
  const [items, setItems] = useState<BlogComment[] | null>(null);
  const [form, setForm] = useState({ name: '', email: '', content: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    let alive = true;
    siteApi.comments(slug).then(list => { if (alive) setItems(list); }).catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, [slug]);
  useEffect(() => { if (items) onCount?.(items.length); }, [items, onCount]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!currentUser && form.name.trim().length < 2) { setError(t('Hãy nhập tên của bạn.')); return; }
    if (form.content.trim().length < 2) { setError(t('Hãy viết nội dung bình luận.')); return; }
    setBusy(true); setError('');
    try {
      const result = await siteApi.addComment(slug, { name: form.name.trim(), email: form.email.trim(), content: form.content.trim(), website: form.website });
      if ('id' in result) setItems(prev => [...(prev ?? []), result]);
      setForm(prev => ({ ...prev, content: '' }));
      setSent(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setBusy(false); }
  };

  const moderate = async (comment: BlogComment, action: 'hide' | 'delete') => {
    if (action === 'delete' && !window.confirm(t('Xoá bình luận của {name}?', { name: comment.name }))) return;
    try {
      if (action === 'hide') await siteApi.hideComment(comment.id, true);
      else await siteApi.deleteComment(comment.id);
      setItems(prev => prev?.filter(item => item.id !== comment.id) ?? prev);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };

  return <section id="binh-luan" className="lp-comments" aria-labelledby="binh-luan-title">
    <h2 id="binh-luan-title"><MessageSquare size={22} aria-hidden="true" />{t('Bình luận')}<span>{items?.length ?? 0}</span></h2>

    {items === null ? <p className="lp-comments-empty">{t('Đang tải...')}</p>
      : items.length === 0 ? <p className="lp-comments-empty">{t('Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ suy nghĩ!')}</p>
        : <ol className="lp-comment-list">{items.map(comment => <li key={comment.id} className={`lp-comment ${comment.staff ? 'is-staff' : ''}`}>
          <span className="lp-avatar" aria-hidden="true">{initials(comment.name)}</span>
          <div>
            <div className="lp-comment-head">
              <strong>{comment.name}</strong>
              {comment.staff && <span className="lp-comment-badge"><BadgeCheck size={13} aria-hidden="true" />{t('Giáo viên')}</span>}
              <time dateTime={comment.createdAt}>{when(comment.createdAt, locale, t)}</time>
              {isAdmin && <span className="lp-comment-tools">
                <button type="button" onClick={() => void moderate(comment, 'hide')} title={t('Ẩn bình luận')} aria-label={t('Ẩn bình luận')}><EyeOff size={14} /></button>
                <button type="button" onClick={() => void moderate(comment, 'delete')} title={t('Xoá bình luận')} aria-label={t('Xoá bình luận')}><Trash2 size={14} /></button>
              </span>}
            </div>
            <p>{comment.content}</p>
          </div>
        </li>)}</ol>}

    <form className="lp-comment-form lp-form" onSubmit={submit} noValidate>
      <h3>{t('Để lại bình luận')}</h3>
      {error && <p className="lp-form-error" role="alert">{error}</p>}
      {sent && !error && <p className="lp-comment-thanks" role="status">{t('Cảm ơn bạn đã bình luận!')}</p>}
      {currentUser
        ? <p className="lp-comment-as">{t('Bình luận với tên')} <strong>{currentUser.name}</strong></p>
        : <div className="lp-form-row">
          <label>{t('Tên của bạn')} *<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={80} autoComplete="name" required /></label>
          <label>{t('Email (không hiển thị công khai)')}<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} maxLength={160} autoComplete="email" /></label>
        </div>}
      <label>{t('Bình luận')} *<textarea rows={4} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} maxLength={2000} required
        placeholder={t('Bạn nghĩ gì về bài viết này? Có câu hỏi nào cho cô Rosy không?')} /></label>
      <label className="lp-trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} /></label>
      <button type="submit" className="lp-btn lp-btn-primary lp-form-submit" disabled={busy}><Send size={16} aria-hidden="true" />{busy ? t('Đang gửi...') : t('Gửi bình luận')}</button>
    </form>
  </section>;
}
