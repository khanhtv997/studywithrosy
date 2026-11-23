import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, LogIn, Menu, X } from 'lucide-react';
import { siteApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import { homeFor } from '../layouts/navigation';
import { BrandLogo } from '../components/ui/BrandLogo';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import type { SiteContent, SiteSection } from '../types';
import { defaultSiteContent } from '../../shared/site-defaults';
import { anchorOf, CONTACT_FIELDS } from './sections';
import { safeHref } from './editing';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/600-italic.css';
import './site.css';

/** The landing page content, loaded once per visit; the default page if the server cannot be reached. */
let contentCache: Promise<SiteContent> | null = null;
export function useSiteContent() {
  const [content, setContent] = useState<SiteContent | null>(null);
  useEffect(() => {
    let alive = true;
    contentCache ??= siteApi.content().catch(() => { contentCache = null; return defaultSiteContent(); });
    void contentCache.then(value => { if (alive) setContent(value); });
    return () => { alive = false; };
  }, []);
  return content;
}
/** After the editor saves, the next visit loads the new content. */
export const forgetSiteContent = () => { contentCache = null; };

/** Menu entries: visible sections that have a menu name. On other pages they link back to the landing page. */
function navLinks(sections: SiteSection[], onLanding: boolean) {
  return sections.filter(section => section.visible && typeof section.data.navLabel === 'string' && section.data.navLabel.trim())
    .map(section => ({ label: String(section.data.navLabel), href: `${onLanding ? '' : '/'}#${anchorOf(section)}` }));
}

/** The blog section already has a menu entry, so no separate "Blog" link is needed. */
const hasBlogInMenu = (sections: SiteSection[]) =>
  sections.some(section => section.visible && section.type === 'blog' && typeof section.data.navLabel === 'string' && section.data.navLabel.trim());

export function SiteHeader({ sections, onLanding = true, inert = false }: { sections: SiteSection[]; onLanding?: boolean; inert?: boolean }) {
  const { currentUser } = useApp();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const links = navLinks(sections, onLanding);
  const blogInMenu = hasBlogInMenu(sections);

  useEffect(() => {
    if (inert) return;
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [inert]);

  return <header className={`lp-header ${scrolled ? 'is-scrolled' : ''} ${inert ? 'is-static' : ''}`} inert={inert || undefined}>
    <div className="lp-container lp-header-row">
      <Link to="/" className="lp-brand" onClick={() => setOpen(false)}>
        <span className="lp-brand-logo"><BrandLogo size={36} /></span>
        <span className="lp-brand-text"><strong>EduPath</strong><small>Study with Rosy</small></span>
      </Link>
      <nav className={`lp-nav ${open ? 'is-open' : ''}`} aria-label={t('Menu trang')}>
        {links.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</a>)}
        {!blogInMenu && <Link to="/blog" onClick={() => setOpen(false)} className="lp-nav-blog">{t('Blog')}</Link>}
      </nav>
      <div className="lp-header-actions">
        <LanguageSwitcher className="lp-lang" />
        {currentUser
          ? <Link to={homeFor(currentUser.role)} className="lp-btn lp-btn-primary lp-btn-sm">{t('Vào trang học tập')}<ArrowRight size={16} aria-hidden="true" /></Link>
          : <Link to="/login" className="lp-btn lp-btn-primary lp-btn-sm"><LogIn size={16} aria-hidden="true" />{t('Đăng nhập')}</Link>}
        <button type="button" className="lp-menu-toggle" aria-label={open ? t('Đóng menu') : t('Mở menu')} aria-expanded={open} onClick={() => setOpen(v => !v)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </div>
  </header>;
}

export function SiteFooter({ sections }: { sections: SiteSection[] }) {
  const { t } = useI18n();
  const contact = sections.find(section => section.type === 'contact');
  const details = contact ? CONTACT_FIELDS.map(field => ({ field, value: typeof contact.data[field.key] === 'string' ? String(contact.data[field.key]) : '' })).filter(entry => entry.value) : [];
  return <footer className="lp-footer">
    <div className="lp-container lp-footer-grid">
      <div>
        <div className="lp-brand lp-brand-light">
          <span className="lp-brand-logo"><BrandLogo size={34} /></span>
          <span className="lp-brand-text"><strong>EduPath</strong><small>Study with Rosy</small></span>
        </div>
        <p className="lp-footer-text">{t('Nền tảng học và dạy tiếng Anh cho học sinh THCS – THPT.')}</p>
      </div>
      <div>
        <h3>{t('Khám phá')}</h3>
        <ul>
          {navLinks(sections, true).map(link => <li key={link.href}><a href={`/${link.href}`}>{link.label}</a></li>)}
          {!hasBlogInMenu(sections) && <li><Link to="/blog">{t('Blog')}</Link></li>}
          <li><Link to="/login">{t('Đăng nhập')}</Link></li>
        </ul>
      </div>
      {details.length > 0 && <div>
        <h3>{t('Liên hệ')}</h3>
        <ul className="lp-footer-contact">
          {details.map(({ field, value }) => {
            const href = safeHref(field.href(value));
            return <li key={field.key}><field.icon size={15} aria-hidden="true" />{href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{value}</a> : <span>{value}</span>}</li>;
          })}
        </ul>
      </div>}
    </div>
    <div className="lp-container lp-footer-bottom">© {new Date().getFullYear()} EduPath · Study with Rosy</div>
  </footer>;
}
