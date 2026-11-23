import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Eye, EyeOff, ExternalLink, Globe, Inbox, Mail, MailOpen, MessageSquare, PenSquare, Plus, Trash2 } from 'lucide-react';
import { siteApi } from '../../api/client';
import { useI18n } from '../../i18n';
import type { AdminBlogComment, BlogPostSummary, ContactMessage, SiteContent } from '../../types';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { RowMenu } from '../../components/ui/RowMenu';
import { SECTION_TYPES } from '../sections';
import './site-editor.css';

type Tab = 'page' | 'blog' | 'comments' | 'messages';
const KIND_LABEL = { partnership: 'Hợp tác', study: 'Đăng ký học / tư vấn', other: 'Khác' } as const;

/** Admin home for the public website: the landing page, the blog and messages from the contact form. */
export function SiteAdminPage() {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: Tab = tabParam === 'blog' || tabParam === 'messages' || tabParam === 'comments' ? tabParam : 'page';
  const setTab = (value: Tab) => setParams(value === 'page' ? {} : { tab: value }, { replace: true });
  const [content, setContent] = useState<SiteContent | null>(null);
  const [posts, setPosts] = useState<BlogPostSummary[] | null>(null);
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [comments, setComments] = useState<AdminBlogComment[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const when = (iso: string | null) => iso ? new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

  const load = useCallback(() => {
    setError('');
    void siteApi.content().then(setContent).catch(cause => setError(String(cause instanceof Error ? cause.message : cause)));
    void siteApi.adminPosts().then(setPosts).catch(cause => setError(String(cause instanceof Error ? cause.message : cause)));
    void siteApi.messages().then(setMessages).catch(cause => setError(String(cause instanceof Error ? cause.message : cause)));
    void siteApi.adminComments().then(setComments).catch(cause => setError(String(cause instanceof Error ? cause.message : cause)));
  }, []);
  useEffect(load, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await action(); } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  };
  const newPost = () => run(async () => { const post = await siteApi.createPost(); navigate(`/admin/site/blog/${post.id}`); });
  const deletePost = (post: BlogPostSummary) => {
    if (!window.confirm(t('Xoá bài viết "{title}"? Không thể khôi phục.', { title: post.title }))) return;
    void run(async () => { await siteApi.deletePost(post.id); setPosts(prev => prev?.filter(p => p.id !== post.id) ?? prev); });
  };
  const markMessage = (message: ContactMessage, read: boolean) => run(async () => {
    await siteApi.markMessage(message.id, read);
    setMessages(prev => prev?.map(m => m.id === message.id ? { ...m, read } : m) ?? prev);
  });
  const deleteMessage = (message: ContactMessage) => {
    if (!window.confirm(t('Xoá tin nhắn của {name}?', { name: message.name }))) return;
    void run(async () => { await siteApi.deleteMessage(message.id); setMessages(prev => prev?.filter(m => m.id !== message.id) ?? prev); });
  };
  const unread = messages?.filter(m => !m.read).length ?? 0;
  const hideComment = (comment: AdminBlogComment) => run(async () => {
    await siteApi.hideComment(comment.id, !comment.hidden);
    setComments(prev => prev?.map(c => c.id === comment.id ? { ...c, hidden: !comment.hidden } : c) ?? prev);
  });
  const deleteComment = (comment: AdminBlogComment) => {
    if (!window.confirm(t('Xoá bình luận của {name}?', { name: comment.name }))) return;
    void run(async () => { await siteApi.deleteComment(comment.id); setComments(prev => prev?.filter(c => c.id !== comment.id) ?? prev); });
  };

  return <div className="page-stack">
    <PageHeader icon={Globe} title={t('Trang giới thiệu & blog')}
      description={t('Trang chủ công khai của EduPath (studywithrosy.site): giới thiệu, về cô Rosy, blog và thông tin liên hệ.')}
      actions={<a className="btn btn-secondary btn-md" href="/" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" />{t('Xem trang')}</a>} />
    {error && <p role="alert" className="form-error">{error}</p>}
    <Tabs ariaLabel={t('Phần quản lý')} value={tab} onChange={setTab} options={[
      { value: 'page', label: t('Trang chủ') },
      { value: 'blog', label: t('Blog'), count: posts?.length },
      { value: 'comments', label: t('Bình luận'), count: comments?.length },
      { value: 'messages', label: t('Liên hệ'), count: unread || undefined },
    ]} />

    {tab === 'page' && <section className="panel sa-page">
      <div className="sa-page-intro">
        <div>
          <h2 className="panel-title">{t('Trang chủ')}</h2>
          <p>{t('Sửa trực tiếp trên trang: bấm vào chữ để sửa, đổi ảnh, kéo thả để sắp xếp các khối.')}</p>
          <small>{t('Cập nhật lần cuối: {time}', { time: when(content?.updatedAt ?? null) })}</small>
        </div>
        <Link to="/admin/site/edit" className="btn btn-primary btn-md"><PenSquare size={16} aria-hidden="true" />{t('Chỉnh sửa trang')}</Link>
      </div>
      {content && <ol className="sa-sections">
        {content.sections.map(section => <li key={section.id} className={section.visible ? '' : 'is-hidden'}>
          <strong>{t(SECTION_TYPES.find(entry => entry.type === section.type)?.label ?? section.type)}</strong>
          <span>{typeof section.data.title === 'string' ? section.data.title : ''}</span>
          {!section.visible && <em>{t('Đang ẩn')}</em>}
        </li>)}
      </ol>}
    </section>}

    {tab === 'blog' && <section className="panel">
      <div className="panel-toolbar">
        <h2 className="panel-title">{t('Bài viết')}<span className="count-pill">{posts?.length ?? 0}</span></h2>
        <Button onClick={() => void newPost()} disabled={busy}><Plus size={16} aria-hidden="true" />{t('Viết bài mới')}</Button>
      </div>
      <div className="table-scroll">
        <table className="data-table min-w-[720px]">
          <thead><tr><th>{t('Tiêu đề')}</th><th>{t('Trạng thái')}</th><th>{t('Cập nhật')}</th><th className="text-right">{t('Thao tác')}</th></tr></thead>
          <tbody>{posts === null ? <tr><td colSpan={4} className="empty-cell"><span>{t('Đang tải...')}</span></td></tr>
            : posts.length === 0 ? <tr><td colSpan={4} className="empty-cell"><span>{t('Chưa có bài viết nào.')}</span></td></tr>
              : posts.map(post => <tr key={post.id}>
                <td className="max-w-[420px]"><Link to={`/admin/site/blog/${post.id}`} className="font-bold text-slate-900 hover:underline">{post.title}</Link>
                  <div className="text-[12px] text-slate-500">/blog/{post.slug}</div></td>
                <td><span className={`badge ${post.published ? 'badge-success' : 'badge-muted'}`}>{post.published ? t('Đã đăng') : t('Bản nháp')}</span></td>
                <td className="whitespace-nowrap text-slate-600">{when(post.updatedAt)}</td>
                <td className="text-right"><div className="flex items-center justify-end gap-1">
                  <Link to={`/admin/site/blog/${post.id}`} className="icon-btn" aria-label={t('Sửa: {title}', { title: post.title })} title={t('Sửa')}><PenSquare size={16} aria-hidden="true" /></Link>
                  <RowMenu label={t('Thao tác: {name}', { name: post.title })} items={[
                    post.published && { label: t('Xem bài'), icon: <ExternalLink size={16} aria-hidden="true" />, onSelect: () => window.open(`/blog/${post.slug}`, '_blank', 'noopener') },
                    { label: t('Xoá bài viết'), icon: <Trash2 size={16} aria-hidden="true" />, danger: true, separated: true, disabled: busy, onSelect: () => deletePost(post) },
                  ]} />
                </div></td>
              </tr>)}</tbody>
        </table>
      </div>
    </section>}

    {tab === 'comments' && <section className="panel">
      <div className="panel-toolbar"><h2 className="panel-title">{t('Bình luận của bạn đọc')}<span className="count-pill">{comments?.length ?? 0}</span></h2></div>
      {comments === null ? <p className="empty-state">{t('Đang tải...')}</p>
        : comments.length === 0 ? <p className="empty-state"><MessageSquare size={26} aria-hidden="true" />{t('Chưa có bình luận nào.')}</p>
          : <ul className="sa-messages">{comments.map(comment => <li key={comment.id} className={comment.hidden ? 'is-hidden' : ''}>
            <div className="sa-message-head">
              <strong>{comment.name}</strong>
              {comment.staff && <span className="badge badge-success">{t('Giáo viên')}</span>}
              {comment.hidden && <span className="badge badge-muted">{t('Đang ẩn')}</span>}
              <time>{when(comment.createdAt)}</time>
            </div>
            <div className="sa-message-meta">
              <a href={`/blog/${comment.postSlug}#binh-luan`} target="_blank" rel="noreferrer">{comment.postTitle}</a>
              {comment.email && <span>· {comment.email}</span>}
            </div>
            <p>{comment.content}</p>
            <div className="sa-message-actions">
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void hideComment(comment)}>
                {comment.hidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}{comment.hidden ? t('Hiện lại') : t('Ẩn bình luận')}
              </Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteComment(comment)}><Trash2 size={14} aria-hidden="true" />{t('Xoá')}</Button>
            </div>
          </li>)}</ul>}
    </section>}

    {tab === 'messages' && <section className="panel">
      <div className="panel-toolbar"><h2 className="panel-title">{t('Tin nhắn liên hệ')}<span className="count-pill">{messages?.length ?? 0}</span></h2></div>
      {messages === null ? <p className="empty-state">{t('Đang tải...')}</p>
        : messages.length === 0 ? <p className="empty-state"><Inbox size={26} aria-hidden="true" />{t('Chưa có ai để lại thông tin.')}</p>
          : <ul className="sa-messages">{messages.map(message => <li key={message.id} className={message.read ? '' : 'is-unread'}>
            <div className="sa-message-head">
              <strong>{message.name}</strong>
              <span className={`badge ${message.kind === 'partnership' ? 'badge-warning' : message.kind === 'study' ? 'badge-success' : 'badge-muted'}`}>{t(KIND_LABEL[message.kind])}</span>
              {!message.read && <span className="sa-dot" aria-label={t('Chưa đọc')} />}
              <time>{when(message.createdAt)}</time>
            </div>
            <div className="sa-message-meta">
              <span>{message.contact}</span>{message.organization && <span>· {message.organization}</span>}
            </div>
            <p>{message.message}</p>
            <div className="sa-message-actions">
              {message.contact.includes('@')
                ? <a className="btn btn-secondary btn-sm" href={`mailto:${message.contact}`}><Mail size={14} aria-hidden="true" />{t('Gửi email')}</a>
                : <a className="btn btn-secondary btn-sm" href={`tel:${message.contact.replace(/[^\d+]/g, '')}`}>{t('Gọi điện')}</a>}
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void markMessage(message, !message.read)}>
                {message.read ? <Mail size={14} aria-hidden="true" /> : <MailOpen size={14} aria-hidden="true" />}{message.read ? t('Đánh dấu chưa đọc') : t('Đánh dấu đã đọc')}
              </Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteMessage(message)}><Trash2 size={14} aria-hidden="true" />{t('Xoá')}</Button>
            </div>
          </li>)}</ul>}
    </section>}
  </div>;
}
