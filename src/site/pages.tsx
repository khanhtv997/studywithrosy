import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { siteApi } from '../api/client';
import { useI18n } from '../i18n';
import type { BlogPost } from '../types';
import { anchorOf, PostCard, SectionView, usePosts } from './sections';
import { SiteFooter, SiteHeader, useSiteContent } from './SiteChrome';
import { BlogArticle } from './BlogArticle';
import { Ribbon, ScrollProgress, useReveal } from './motion';
import { Comments } from './Comments';

/** Sets the browser tab title while a page is open. */
function useTitle(title: string) {
  useEffect(() => { const old = document.title; document.title = title; return () => { document.title = old; }; }, [title]);
}

/** The home page (/): what the admin built in "Trang giới thiệu". */
export function LandingPage() {
  const content = useSiteContent();
  const root = useRef<HTMLDivElement>(null);
  useReveal(root, !!content);
  useTitle('EduPath · Study with Rosy');
  // Opening /#lien-he scrolls to that section once the content is there.
  useEffect(() => {
    if (!content || !window.location.hash) return;
    document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }, [content]);
  if (!content) return <div className="lp-page"><div className="lp-loading" role="status" /></div>;
  const sections = content.sections.filter(section => section.visible);
  // A moving strip after the hero repeats the feature names.
  const features = sections.find(section => section.type === 'features');
  const words = Array.isArray(features?.data.items) ? features.data.items.map(item => item.title ?? '') : [];
  return <div className="lp-page" ref={root}>
    <ScrollProgress />
    <SiteHeader sections={content.sections} />
    <main id="main-content">
      {sections.map((section, index) => <div key={section.id} className="lp-flow">
        <SectionView section={section} set={() => {}} nextAnchor={sections[index + 1] ? anchorOf(sections[index + 1]) : undefined} />
        {section.type === 'hero' && <Ribbon words={words} />}
      </div>)}
    </main>
    <SiteFooter sections={content.sections} />
  </div>;
}

export function BlogListPage() {
  const content = useSiteContent();
  const posts = usePosts();
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  useReveal(root, posts !== null);
  useTitle(`${t('Blog')} · Study with Rosy`);
  const sections = content?.sections ?? [];
  return <div className="lp-page" ref={root}>
    <ScrollProgress />
    <SiteHeader sections={sections} onLanding={false} />
    <main id="main-content" className="lp-section lp-blog-page">
      <div className="lp-container">
        <div className="lp-head is-center">
          <span className="lp-eyebrow">{t('Blog')}</span>
          <h1 className="lp-title">{t('Góc chia sẻ của cô Rosy')}</h1>
        </div>
        {posts === null ? <div className="lp-post-grid">{[0, 1, 2].map(i => <div key={i} className="lp-post is-loading" />)}</div>
          : posts.length === 0 ? <p className="lp-empty"><BookOpen size={26} aria-hidden="true" />{t('Chưa có bài viết nào.')}</p>
            : <div className="lp-post-grid">{posts.map(post => <PostCard key={post.id} post={post} />)}</div>}
      </div>
    </main>
    <SiteFooter sections={sections} />
  </div>;
}

export function BlogPostPage() {
  const { slug = '' } = useParams();
  const content = useSiteContent();
  const { t } = useI18n();
  const [post, setPost] = useState<BlogPost | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    setPost(undefined);
    siteApi.post(slug).then(p => {
      if (!alive) return;
      setPost(p);
      // A reader counts once per browser session, so reloading the page does not add views.
      const key = `eduassess_viewed_${p.slug}`;
      let seen = false;
      try { seen = sessionStorage.getItem(key) === '1'; sessionStorage.setItem(key, '1'); } catch { /* count anyway */ }
      if (!seen) void siteApi.recordView(p.slug).then(({ views }) => { if (alive) setPost(prev => prev && { ...prev, views }); }).catch(() => {});
    }).catch(() => { if (alive) setPost(null); });
    return () => { alive = false; };
  }, [slug]);
  const setCommentCount = useCallback((count: number) => setPost(prev => prev && prev.commentCount !== count ? { ...prev, commentCount: count } : prev), []);
  useTitle(post ? `${post.title} · Study with Rosy` : 'Study with Rosy');
  const sections = content?.sections ?? [];
  return <div className="lp-page">
    <ScrollProgress />
    <SiteHeader sections={sections} onLanding={false} />
    <main id="main-content" className="lp-section lp-article-page">
      <div className="lp-container lp-narrow">
        <Link to="/blog" className="lp-back"><ArrowLeft size={16} aria-hidden="true" />{t('Tất cả bài viết')}</Link>
        {post === undefined ? <div className="lp-loading" role="status" />
          : post === null ? <p className="lp-empty">{t('Không tìm thấy bài viết này.')}</p>
            : <><BlogArticle post={post} /><Comments slug={post.slug} onCount={setCommentCount} /></>}
      </div>
    </main>
    <SiteFooter sections={sections} />
  </div>;
}
