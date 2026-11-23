import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, ExternalLink, Save, Undo2 } from 'lucide-react';
import { siteApi } from '../../api/client';
import { useI18n } from '../../i18n';
import type { BlogPost } from '../../types';
import { EditMode, stableJson } from '../editing';
import { BlogArticle } from '../BlogArticle';
import '../site.css';
import './site-editor.css';

const fields = (post: BlogPost) => stableJson([post.title, post.author, post.slug, post.excerpt, post.coverUrl, post.blocks, post.published]);

/** Writing a blog post in place: the article as readers see it, with every part editable. */
export function BlogEditorPage() {
  const { postId = '' } = useParams();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const history = useRef<BlogPost[]>([]);
  /** The latest post, for saving right after a text field commits on blur. */
  const latestPost = useRef<BlogPost | null>(null);
  latestPost.current = post;

  useEffect(() => {
    siteApi.adminPost(postId).then(value => { setPost(value); setSaved(fields(value)); })
      .catch(cause => setError(cause instanceof Error ? cause.message : String(cause)));
  }, [postId]);

  const dirty = !!post && fields(post) !== saved;
  const change = (patch: Partial<BlogPost>) => setPost(prev => {
    if (!prev) return prev;
    history.current = [...history.current.slice(-59), prev];
    return { ...prev, ...patch };
  });
  const undo = useCallback(() => { const last = history.current.pop(); if (last) setPost(last); }, []);

  const save = useCallback(async () => {
    if (!post || saving) return;
    // A text being edited commits on blur: finish it first, then save the latest version.
    (document.activeElement as HTMLElement | null)?.blur?.();
    await new Promise(resolve => setTimeout(resolve, 0));
    setSaving(true); setError('');
    const latest = latestPost.current ?? post;
    try {
      const result = await siteApi.savePost(latest.id, {
        title: latest.title, author: latest.author, slug: latest.slug, excerpt: latest.excerpt, coverUrl: latest.coverUrl, blocks: latest.blocks, published: latest.published,
      });
      setPost(result); setSaved(fields(result));
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setSaving(false); }
  }, [post, saving]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === 's') { event.preventDefault(); void save(); }
      if (key === 'z' && !event.shiftKey && !(event.target instanceof Element && event.target.closest('[contenteditable="true"], input, textarea'))) { event.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save, undo]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const exit = () => { if (!dirty || window.confirm(t('Có thay đổi chưa lưu. Thoát mà không lưu?'))) navigate('/admin/site?tab=blog'); };

  return <div className="se-page">
    <header className="se-bar">
      <button type="button" className="btn btn-secondary btn-md" onClick={exit}><ArrowLeft size={16} aria-hidden="true" />{t('Thoát')}</button>
      <div className="se-bar-title"><span>{t('Blog')}</span><strong title={post?.title}>{post?.title || t('Bài viết')}</strong></div>
      <span className={`se-status ${dirty ? 'is-dirty' : ''}`} role="status">{saving ? t('Đang lưu...') : dirty ? t('Có thay đổi chưa lưu') : post ? t('Đã lưu') : ''}</span>
      {post && <div className="se-bar-actions">
        <label className="se-slug" title={t('Đường dẫn của bài: studywithrosy.site/blog/...')}>
          /blog/<input value={post.slug} onChange={event => change({ slug: event.target.value })} maxLength={120} aria-label={t('Đường dẫn bài viết')} />
        </label>
        <label className={`se-publish ${post.published ? 'is-on' : ''}`}>
          <input type="checkbox" checked={post.published} onChange={event => change({ published: event.target.checked })} />
          <span className="se-switch" aria-hidden="true" />{post.published ? t('Đã đăng') : t('Bản nháp')}
        </label>
        <button type="button" className="btn btn-ghost btn-md" onClick={undo} disabled={!history.current.length} title={t('Hoàn tác (Ctrl+Z)')}><Undo2 size={16} aria-hidden="true" />{t('Hoàn tác')}</button>
        {post.published && !dirty && <a className="btn btn-secondary btn-md" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" />{t('Xem bài')}</a>}
        <button type="button" className="btn btn-primary btn-md" onClick={() => void save()} disabled={!dirty || saving}><Save size={16} aria-hidden="true" />{saving ? t('Đang lưu...') : t('Lưu')}</button>
      </div>}
    </header>
    <p className="se-hint">{t('Bấm vào chữ để sửa. Dùng nút + để thêm đoạn văn, tiêu đề, danh sách, trích dẫn hoặc ảnh; kéo biểu tượng ⋮⋮ để đổi thứ tự.')}</p>
    {error && <p className="form-error se-error" role="alert">{error}</p>}
    {!post ? <div className="lp-loading" role="status" /> : <EditMode.Provider value={true}>
      <div className="lp-page se-canvas se-article">
        <div className="lp-container lp-narrow"><BlogArticle post={post} onChange={change} /></div>
      </div>
    </EditMode.Provider>}
  </div>;
}
