import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight, Award, Eye, MessageSquare, BarChart3, BookOpen, Camera, CheckCircle2, CircleCheckBig, Clock, Coffee, FileText, Globe, Heart, Lightbulb,
  Mail, MapPin, MessageCircle, Music, PenLine, Phone, Plane, Quote, Sparkles, Star, Target, Tv, UsersRound, type LucideIcon,
} from 'lucide-react';
import { siteApi } from '../api/client';
import { useI18n } from '../i18n';
import type { BlogPostSummary, SiteItem, SiteSection, SiteSectionType } from '../types';
import { EditableImage, ItemList, safeHref, safeSrc, Text, useEditing } from './editing';
import { CountUp, useTilt } from './motion';
import { GeneratedCover } from './GeneratedCover';
import { ContactForm } from './ContactForm';

export const ICONS: Record<string, LucideIcon> = {
  file: FileText, check: CircleCheckBig, chart: BarChart3, pen: PenLine, sparkles: Sparkles, users: UsersRound,
  book: BookOpen, tv: Tv, music: Music, heart: Heart, star: Star, globe: Globe, coffee: Coffee, plane: Plane,
  camera: Camera, message: MessageCircle, award: Award, target: Target, clock: Clock, idea: Lightbulb,
};

/** The section's id in the page address (#tinh-nang), from its menu name. */
export function anchorOf(section: SiteSection) {
  const label = typeof section.data.navLabel === 'string' ? section.data.navLabel : '';
  const slug = label.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || section.id;
}

export interface SectionProps {
  section: SiteSection;
  /** Changes some fields of the section's data (editor only). */
  set: (patch: SiteSection['data']) => void;
  /** Where "Tìm hiểu thêm" scrolls to: the section after the hero. */
  nextAnchor?: string;
}

const text = (section: SiteSection, key: string) => { const value = section.data[key]; return typeof value === 'string' ? value : ''; };
const list = (section: SiteSection, key: string) => { const value = section.data[key]; return Array.isArray(value) ? value : []; };

/** A button-looking link; in the editor it is a plain span so clicking it edits the label. */
function Action({ to, children, variant = 'primary' }: { to: string; children: ReactNode; variant?: 'primary' | 'ghost' | 'light' }) {
  const editing = useEditing();
  const className = `lp-btn lp-btn-${variant}`;
  if (editing) return <span className={className}>{children}</span>;
  if (to.startsWith('#')) return <a className={className} href={to}>{children}</a>;
  return <Link className={className} to={to}>{children}</Link>;
}

/** The icon of an item; in the editor a picker sits on top of it. */
function ItemIcon({ name, onChange, fallback = 'star' }: { name: string | undefined; onChange: (name: string) => void; fallback?: string }) {
  const editing = useEditing();
  const { t } = useI18n();
  const Icon = ICONS[name ?? ''] ?? ICONS[fallback];
  return <span className="lp-icon">
    <Icon size={22} aria-hidden="true" />
    {editing && <select className="ed-icon-picker" value={name ?? fallback} onChange={event => onChange(event.target.value)} aria-label={t('Chọn biểu tượng')} title={t('Chọn biểu tượng')}>
      {Object.keys(ICONS).map(key => <option key={key} value={key}>{key}</option>)}
    </select>}
  </span>;
}

const SectionHead = ({ section, set, center = true }: SectionProps & { center?: boolean }) => <div className={`lp-head lp-reveal ${center ? 'is-center' : ''}`}>
  <Text as="span" className="lp-eyebrow" value={text(section, 'eyebrow')} onChange={v => set({ eyebrow: v })} placeholder="Nhãn nhỏ" />
  <Text as="h2" className="lp-title" value={text(section, 'title')} onChange={v => set({ title: v })} placeholder="Tiêu đề" />
  <span className="lp-ornament" aria-hidden="true"><i />✦<i /></span>
  <Text as="p" className="lp-subtitle" value={text(section, 'subtitle')} onChange={v => set({ subtitle: v })} placeholder="Mô tả ngắn" multiline />
</div>;

/** A hand-drawn stroke under the hero's highlighted words; it draws itself when the page opens. */
const Scribble = () => <svg className="lp-scribble" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
  <path d="M4 16 C 58 6, 118 5, 168 11 S 252 20, 296 8" />
</svg>;

function Hero({ section, set, nextAnchor }: SectionProps) {
  const editing = useEditing();
  const tilt = useTilt<HTMLDivElement>(!editing);
  return <div className="lp-hero">
    <span className="lp-hero-orb lp-hero-orb-1" aria-hidden="true" />
    <span className="lp-hero-orb lp-hero-orb-2" aria-hidden="true" />
    <div className="lp-container lp-hero-grid">
      <div className="lp-hero-copy">
        <Text as="span" className="lp-pill" value={text(section, 'eyebrow')} onChange={v => set({ eyebrow: v })} placeholder="Nhãn nhỏ" />
        <h1 className="lp-hero-title">
          <Text value={text(section, 'title')} onChange={v => set({ title: v })} placeholder="Tiêu đề" />{' '}
          <span className="lp-highlight"><Text className="lp-gradient-text" value={text(section, 'highlight')} onChange={v => set({ highlight: v })} placeholder="Phần nổi bật" /><Scribble /></span>
        </h1>
        <Text as="p" className="lp-hero-sub" value={text(section, 'subtitle')} onChange={v => set({ subtitle: v })} placeholder="Giới thiệu ngắn" multiline />
        <div className="lp-hero-actions">
          <Action to="/login"><Text value={text(section, 'primaryLabel')} onChange={v => set({ primaryLabel: v })} placeholder="Trải nghiệm ngay" /><ArrowRight size={18} aria-hidden="true" /></Action>
          {(text(section, 'secondaryLabel') || editing) && <Action to={nextAnchor ? `#${nextAnchor}` : '#'} variant="ghost">
            <Text value={text(section, 'secondaryLabel')} onChange={v => set({ secondaryLabel: v })} placeholder="Tìm hiểu thêm" />
          </Action>}
        </div>
        <ItemList items={list(section, 'badges')} onChange={v => set({ badges: v })} as="ul" itemAs="li" className="lp-hero-badges" max={6}
          make={() => ({ text: 'Điểm nổi bật mới' })} addLabel="Thêm điểm nổi bật"
          render={(item, update) => <><CheckCircle2 size={17} aria-hidden="true" /><Text value={item.text} onChange={v => update({ text: v })} /></>} />
      </div>
      <div className="lp-hero-visual" ref={tilt}>
        <EditableImage value={text(section, 'image')} onChange={v => set({ image: v })} alt="" className="lp-hero-image" fallback={<HeroArt />} />
      </div>
    </div>
  </div>;
}

/** Drawn hero picture used until the admin uploads one: a lesson card with the right answer ticked. */
function HeroArt() {
  return <div className="lp-hero-art" aria-hidden="true">
    <div className="lp-art-glow" />
    <div className="lp-art-card lp-art-main">
      <span className="lp-tape" />
      <div className="lp-art-head"><span className="lp-art-logo"><BookOpen size={18} /></span><span className="lp-art-lines"><i /><i /></span></div>
      <p className="lp-art-q">She ____ to school every day.</p>
      <div className="lp-art-option"><b>A</b> go</div>
      <div className="lp-art-option is-right"><b>B</b> goes <CheckCircle2 size={17} /></div>
      <div className="lp-art-option"><b>C</b> going</div>
    </div>
    <div className="lp-art-card lp-art-float lp-art-score"><span className="lp-art-badge"><Award size={18} /></span><span><strong>9.5 / 10</strong><small>Bài kiểm tra Unit 3</small></span></div>
    <div className="lp-art-stamp"><span>A+</span><small>Excellent</small></div>
    <div className="lp-art-card lp-art-float lp-art-note"><span className="lp-art-badge is-pink"><MessageCircle size={17} /></span><span><strong>Cô nhận xét</strong><small>Em tiến bộ rất nhiều!</small></span></div>
  </div>;
}

function Features(props: SectionProps) {
  const { section, set } = props;
  return <div className="lp-section">
    <div className="lp-container">
      <SectionHead {...props} />
      <ItemList items={list(section, 'items')} onChange={v => set({ items: v })} className="lp-feature-grid" itemClassName="lp-feature lp-reveal"
        make={() => ({ icon: 'star', title: 'Tính năng mới', text: 'Mô tả tính năng.' })} addLabel="Thêm tính năng" max={12}
        render={(item, update) => <>
          <ItemIcon name={item.icon} onChange={icon => update({ icon })} />
          <Text as="h3" value={item.title} onChange={v => update({ title: v })} placeholder="Tên tính năng" />
          <Text as="p" value={item.text} onChange={v => update({ text: v })} placeholder="Mô tả" multiline />
        </>} />
    </div>
  </div>;
}

export const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map(part => part[0]?.toUpperCase() ?? '').join('') || 'R';

function About({ section, set }: SectionProps) {
  const editing = useEditing();
  const name = text(section, 'name');
  return <div className="lp-section lp-about">
    <div className="lp-container lp-about-grid">
      <div className="lp-about-photo-wrap lp-reveal">
        <span className="lp-tape lp-tape-left" aria-hidden="true" />
        <span className="lp-tape lp-tape-right" aria-hidden="true" />
        <EditableImage value={text(section, 'photo')} onChange={v => set({ photo: v })} alt={name} className="lp-about-photo"
          fallback={<div className="lp-about-photo lp-about-initials" aria-hidden="true"><span>{initials(name)}</span></div>} />
        <div className="lp-about-card">
          <Text as="strong" value={name} onChange={v => set({ name: v })} placeholder="Họ tên" />
          <Text as="span" value={text(section, 'role')} onChange={v => set({ role: v })} placeholder="Vai trò" />
        </div>
      </div>
      <div className="lp-reveal">
        <div className="lp-head">
          <Text as="span" className="lp-eyebrow" value={text(section, 'eyebrow')} onChange={v => set({ eyebrow: v })} placeholder="Nhãn nhỏ" />
          <Text as="h2" className="lp-title" value={text(section, 'title')} onChange={v => set({ title: v })} placeholder="Tiêu đề" />
          <span className="lp-ornament" aria-hidden="true"><i />✦<i /></span>
        </div>
        <ItemList items={list(section, 'paragraphs')} onChange={v => set({ paragraphs: v })} className="lp-about-text" max={10}
          make={() => ({ text: '' })} addLabel="Thêm đoạn văn"
          render={(item, update) => <Text as="p" value={item.text} onChange={v => update({ text: v })} placeholder="Đoạn giới thiệu" multiline />} />
        <ItemList items={list(section, 'highlights')} onChange={v => set({ highlights: v })} className="lp-stats" itemClassName="lp-stat" max={6}
          make={() => ({ value: '10+', label: 'Thành tích' })} addLabel="Thêm con số"
          render={(item, update) => <>
            {editing ? <Text as="strong" value={item.value} onChange={v => update({ value: v })} placeholder="Con số" /> : <CountUp value={item.value} />}
            <Text as="span" value={item.label} onChange={v => update({ label: v })} placeholder="Mô tả" />
          </>} />
        <div className="lp-hobbies">
          <Text as="h3" value={text(section, 'hobbiesTitle')} onChange={v => set({ hobbiesTitle: v })} placeholder="Sở thích" />
          <ItemList items={list(section, 'hobbies')} onChange={v => set({ hobbies: v })} className="lp-chips" itemClassName="lp-chip" max={12}
            make={() => ({ icon: 'heart', text: 'Sở thích mới' })} addLabel="Thêm sở thích"
            render={(item, update) => <><ItemIcon name={item.icon} onChange={icon => update({ icon })} fallback="heart" /><Text value={item.text} onChange={v => update({ text: v })} /></>} />
        </div>
        {(text(section, 'quote') || editing) && <blockquote className="lp-quote">
          <Quote size={22} aria-hidden="true" />
          <Text as="p" value={text(section, 'quote')} onChange={v => set({ quote: v })} placeholder="Câu nói yêu thích" multiline />
        </blockquote>}
      </div>
    </div>
  </div>;
}

/** Latest published posts (cached for the page). */
let postsCache: Promise<BlogPostSummary[]> | null = null;
export function usePosts() {
  const [posts, setPosts] = useState<BlogPostSummary[] | null>(null);
  useEffect(() => {
    let alive = true;
    postsCache ??= siteApi.posts(12).catch(() => { postsCache = null; return []; });
    void postsCache.then(items => { if (alive) setPosts(items); });
    return () => { alive = false; };
  }, []);
  return posts;
}

export const formatDate = (iso: string | null, locale: string) => iso ? new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export function PostCard({ post }: { post: BlogPostSummary }) {
  const editing = useEditing();
  const { locale } = useI18n();
  const { t } = useI18n();
  const body = <>
    <div className="lp-post-cover">{safeSrc(post.coverUrl) ? <img src={safeSrc(post.coverUrl)} alt="" loading="lazy" /> : <GeneratedCover slug={post.slug} title={post.title} />}</div>
    <div className="lp-post-body">
      <div className="lp-post-meta">
        <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt, locale)}</time>
        <span><Eye size={13} aria-hidden="true" />{t('{count} lượt xem', { count: post.views.toLocaleString(locale) })}</span>
      </div>
      <h3>{post.title}</h3>
      {post.excerpt && <p>{post.excerpt}</p>}
      <div className="lp-post-foot">
        {post.author && <span className="lp-post-author"><span className="lp-avatar" aria-hidden="true">{initials(post.author)}</span>{post.author}</span>}
        <span className="lp-post-comments"><MessageSquare size={13} aria-hidden="true" />{post.commentCount}</span>
      </div>
    </div>
  </>;
  return editing ? <div className="lp-post">{body}</div> : <Link className="lp-post lp-reveal" to={`/blog/${post.slug}`}>{body}</Link>;
}

function Blog(props: SectionProps) {
  const { section, set } = props;
  const { t } = useI18n();
  const editing = useEditing();
  const posts = usePosts();
  const count = Math.min(Math.max(Number(text(section, 'count')) || 3, 1), 12);
  return <div className="lp-section lp-blog">
    <div className="lp-container">
      <SectionHead {...props} />
      {editing && <p className="ed-note">{t('Khối này tự hiện các bài viết mới nhất. Số bài hiển thị:')}{' '}
        <select value={String(count)} onChange={event => set({ count: event.target.value })} aria-label={t('Số bài hiển thị')}>
          {[1, 2, 3, 4, 6, 8].map(n => <option key={n} value={n}>{n}</option>)}
        </select></p>}
      {posts === null ? <div className="lp-post-grid">{[0, 1, 2].map(i => <div key={i} className="lp-post is-loading" />)}</div>
        : posts.length === 0 ? <p className="lp-empty">{t('Chưa có bài viết nào.')}</p>
          : <div className="lp-post-grid">{posts.slice(0, count).map(post => <PostCard key={post.id} post={post} />)}</div>}
      {posts && posts.length > 0 && <div className="lp-center"><Action to="/blog" variant="ghost">{t('Xem tất cả bài viết')}<ArrowRight size={17} aria-hidden="true" /></Action></div>}
    </div>
  </div>;
}

/** Contact details shown on the page and in the footer: only the filled ones (all of them while editing). */
export const CONTACT_FIELDS: { key: string; icon: LucideIcon; label: string; href: (v: string) => string }[] = [
  { key: 'email', icon: Mail, label: 'Email', href: v => `mailto:${v}` },
  { key: 'phone', icon: Phone, label: 'Điện thoại', href: v => `tel:${v.replace(/[^\d+]/g, '')}` },
  { key: 'zalo', icon: MessageCircle, label: 'Zalo', href: v => /^https?:/i.test(v) ? v : `https://zalo.me/${v.replace(/[^\d]/g, '')}` },
  { key: 'facebook', icon: Globe, label: 'Facebook', href: v => safeHref(v) },
  { key: 'address', icon: MapPin, label: 'Địa chỉ', href: () => '' },
];

function Contact(props: SectionProps) {
  const { section, set } = props;
  const { t } = useI18n();
  const editing = useEditing();
  const fields = CONTACT_FIELDS.filter(field => editing || text(section, field.key));
  return <div className="lp-section lp-contact">
    <div className="lp-container lp-contact-grid">
      <div className="lp-reveal">
        <SectionHead {...props} center={false} />
        <div className="lp-partner">
          <Text as="h3" value={text(section, 'partnerTitle')} onChange={v => set({ partnerTitle: v })} placeholder="Hợp tác" />
          <ItemList items={list(section, 'partnerPoints')} onChange={v => set({ partnerPoints: v })} as="ul" itemAs="li" className="lp-checks" max={10}
            make={() => ({ text: 'Hình thức hợp tác' })} addLabel="Thêm ý"
            render={(item, update) => <><CheckCircle2 size={18} aria-hidden="true" /><Text value={item.text} onChange={v => update({ text: v })} /></>} />
        </div>
        {fields.length > 0 && <ul className="lp-contact-list">
          {fields.map(field => {
            const value = text(section, field.key);
            const href = value ? safeHref(field.href(value)) : '';
            return <li key={field.key}>
              <span className="lp-contact-icon"><field.icon size={18} aria-hidden="true" /></span>
              <span><small>{t(field.label)}</small>
                {editing ? <Text value={value} onChange={v => set({ [field.key]: v })} placeholder={t('Chưa có — bấm để nhập')} />
                  : href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{value}</a> : <span>{value}</span>}
              </span>
            </li>;
          })}
        </ul>}
      </div>
      <div className="lp-form-card lp-reveal">
        <Text as="h3" value={text(section, 'formTitle')} onChange={v => set({ formTitle: v })} placeholder="Để lại thông tin liên hệ" />
        <ContactForm disabled={editing} />
      </div>
    </div>
  </div>;
}

function Cta({ section, set }: SectionProps) {
  return <div className="lp-section lp-cta-wrap">
    <div className="lp-container">
      <div className="lp-cta lp-reveal">
        <span className="lp-cta-ring lp-cta-ring-1" aria-hidden="true" />
        <span className="lp-cta-ring lp-cta-ring-2" aria-hidden="true" />
        <Text as="h2" value={text(section, 'title')} onChange={v => set({ title: v })} placeholder="Tiêu đề" />
        <Text as="p" value={text(section, 'text')} onChange={v => set({ text: v })} placeholder="Nội dung" multiline />
        <Action to="/login" variant="light"><Text value={text(section, 'buttonLabel')} onChange={v => set({ buttonLabel: v })} placeholder="Trải nghiệm ngay" /><ArrowRight size={18} aria-hidden="true" /></Action>
      </div>
    </div>
  </div>;
}

function TextBlock(props: SectionProps) {
  const { section, set } = props;
  return <div className="lp-section">
    <div className="lp-container lp-narrow">
      <div className="lp-head">
        <Text as="span" className="lp-eyebrow" value={text(section, 'eyebrow')} onChange={v => set({ eyebrow: v })} placeholder="Nhãn nhỏ" />
        <Text as="h2" className="lp-title" value={text(section, 'title')} onChange={v => set({ title: v })} placeholder="Tiêu đề" />
      </div>
      <Text as="p" className="lp-prose" value={text(section, 'body')} onChange={v => set({ body: v })} placeholder="Nội dung" multiline />
    </div>
  </div>;
}

export const SECTION_TYPES: { type: SiteSectionType; label: string; render: (props: SectionProps) => ReactNode }[] = [
  { type: 'hero', label: 'Ảnh bìa & giới thiệu', render: props => <Hero {...props} /> },
  { type: 'features', label: 'Tính năng', render: props => <Features {...props} /> },
  { type: 'about', label: 'Về giáo viên', render: props => <About {...props} /> },
  { type: 'blog', label: 'Bài viết mới', render: props => <Blog {...props} /> },
  { type: 'contact', label: 'Hợp tác & liên hệ', render: props => <Contact {...props} /> },
  { type: 'cta', label: 'Lời kêu gọi', render: props => <Cta {...props} /> },
  { type: 'text', label: 'Đoạn văn', render: props => <TextBlock {...props} /> },
];

export function SectionView(props: SectionProps) {
  const meta = SECTION_TYPES.find(entry => entry.type === props.section.type);
  return <section id={anchorOf(props.section)} className={`lp-block lp-block-${props.section.type}`}>{meta?.render(props)}</section>;
}

export type { SiteItem };
