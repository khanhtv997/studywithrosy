import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, EyeOff, ExternalLink, GripVertical, Plus, Save, Trash2, Undo2 } from 'lucide-react';
import { siteApi } from '../../api/client';
import { useI18n } from '../../i18n';
import type { SiteContent, SiteSection, SiteSectionType } from '../../types';
import { newSection, newSiteId } from '../../../shared/site-defaults';
import { EditMode, moveItem, stableJson, useDragList } from '../editing';
import { anchorOf, SECTION_TYPES, SectionView } from '../sections';
import { forgetSiteContent, SiteFooter, SiteHeader } from '../SiteChrome';
import '../site.css';
import './site-editor.css';

const HISTORY = 60;

/** Adds a section of a chosen type at a position. */
function AddSection({ onAdd }: { onAdd: (type: SiteSectionType) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <div className={`se-add ${open ? 'is-open' : ''}`}>
    <button type="button" className="se-add-toggle" onClick={() => setOpen(v => !v)} aria-expanded={open}><Plus size={15} aria-hidden="true" />{t('Thêm khối')}</button>
    {open && <div className="se-add-menu" role="menu">
      {SECTION_TYPES.map(entry => <button key={entry.type} type="button" role="menuitem" onClick={() => { onAdd(entry.type); setOpen(false); }}>{t(entry.label)}</button>)}
    </div>}
  </div>;
}

/**
 * Editing the landing page in place: the page looks as visitors see it; texts are edited by
 * clicking them, images replaced, and sections dragged, hidden, copied, added or removed.
 */
export function SiteEditorPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [savedJson, setSavedJson] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const history = useRef<SiteContent[]>([]);
  /** The latest content, for saving right after a text field commits on blur. */
  const latest = useRef<SiteContent | null>(null);
  latest.current = content;

  useEffect(() => {
    siteApi.content()
      .then(value => { setContent(value); setSavedJson(stableJson(value.sections)); setSavedAt(value.updatedAt ?? null); })
      .catch(cause => setError(cause instanceof Error ? cause.message : String(cause)));
  }, []);

  const dirty = !!content && stableJson(content.sections) !== savedJson;

  /** Every change goes through here so it can be undone. */
  const change = useCallback((next: (prev: SiteContent) => SiteContent) => {
    setContent(prev => {
      if (!prev) return prev;
      history.current = [...history.current.slice(-(HISTORY - 1)), prev];
      return next(prev);
    });
  }, []);
  const undo = useCallback(() => { const last = history.current.pop(); if (last) setContent(last); }, []);
  const setSections = (sections: SiteSection[]) => change(prev => ({ ...prev, sections }));
  const patchSection = (id: string, patch: Partial<SiteSection>) => change(prev => ({ ...prev, sections: prev.sections.map(s => s.id === id ? { ...s, ...patch } : s) }));
  const patchData = (id: string) => (data: SiteSection['data']) => change(prev => ({ ...prev, sections: prev.sections.map(s => s.id === id ? { ...s, data: { ...s.data, ...data } } : s) }));

  const save = useCallback(async () => {
    if (!content || saving) return;
    // A text being edited commits on blur: finish it first.
    (document.activeElement as HTMLElement | null)?.blur?.();
    await new Promise(resolve => setTimeout(resolve, 0));
    setSaving(true); setError('');
    try {
      const saved = await siteApi.saveContent(latest.current ?? content);
      setSavedJson(stableJson(saved.sections));
      setSavedAt(saved.updatedAt ?? null);
      forgetSiteContent();
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setSaving(false); }
  }, [content, saving]);

  // Ctrl+S saves; Ctrl+Z undoes the last change (outside a text being typed in).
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

  const sections = content?.sections ?? [];
  const move = (from: number, to: number) => setSections(moveItem(sections, from, to));
  const drag = useDragList(sections.length, move);
  const insert = (index: number, type: SiteSectionType) => setSections([...sections.slice(0, index), newSection(type), ...sections.slice(index)]);
  const duplicate = (index: number) => {
    const copy = JSON.parse(JSON.stringify(sections[index])) as SiteSection;
    copy.id = newSiteId('sec');
    for (const value of Object.values(copy.data)) if (Array.isArray(value)) value.forEach(item => { item.id = newSiteId('it'); });
    setSections([...sections.slice(0, index + 1), copy, ...sections.slice(index + 1)]);
  };
  const remove = (index: number) => {
    const label = t(SECTION_TYPES.find(entry => entry.type === sections[index].type)?.label ?? '');
    if (window.confirm(t('Xoá khối "{name}"? Có thể bấm Hoàn tác nếu xoá nhầm.', { name: label }))) setSections(sections.filter((_, i) => i !== index));
  };
  const exit = () => { if (!dirty || window.confirm(t('Có thay đổi chưa lưu. Thoát mà không lưu?'))) navigate('/admin/site'); };
  const visible = sections.filter(s => s.visible);

  return <div className="se-page">
    <header className="se-bar">
      <button type="button" className="btn btn-secondary btn-md" onClick={exit}><ArrowLeft size={16} aria-hidden="true" />{t('Thoát')}</button>
      <div className="se-bar-title"><span>{t('Trang giới thiệu')}</span><strong>{t('Chỉnh sửa trực tiếp')}</strong></div>
      <span className={`se-status ${dirty ? 'is-dirty' : ''}`} role="status">
        {saving ? t('Đang lưu...') : dirty ? t('Có thay đổi chưa lưu') : savedAt ? t('Đã lưu') : ''}
      </span>
      <div className="se-bar-actions">
        <button type="button" className="btn btn-ghost btn-md" onClick={undo} disabled={!history.current.length} title={t('Hoàn tác (Ctrl+Z)')}><Undo2 size={16} aria-hidden="true" />{t('Hoàn tác')}</button>
        <a className="btn btn-secondary btn-md" href="/" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" />{t('Xem trang')}</a>
        <button type="button" className="btn btn-primary btn-md" onClick={() => void save()} disabled={!dirty || saving} title={t('Lưu (Ctrl+S)')}><Save size={16} aria-hidden="true" />{saving ? t('Đang lưu...') : t('Lưu thay đổi')}</button>
      </div>
    </header>
    <p className="se-hint">{t('Bấm vào chữ để sửa, rê chuột lên một khối để kéo thả, ẩn, nhân bản hoặc xoá. Nhớ bấm "Lưu thay đổi".')}</p>
    {error && <p className="form-error se-error" role="alert">{error}</p>}

    {!content ? <div className="lp-loading" role="status" /> : <EditMode.Provider value={true}>
      <div className="lp-page se-canvas">
        <SiteHeader sections={sections} inert />
        <AddSection onAdd={type => insert(0, type)} />
        {sections.map((section, index) => {
          const meta = SECTION_TYPES.find(entry => entry.type === section.type);
          const nextVisible = visible[visible.indexOf(section) + 1];
          return <div key={section.id} {...drag.item(index)}
            className={`se-frame ${section.visible ? '' : 'is-hidden'} ${drag.dragging === index ? 'is-dragging' : ''} ${drag.over === index && drag.dragging !== index ? 'is-over' : ''}`}>
            <div className="se-frame-bar" role="toolbar" aria-label={t(meta?.label ?? '')}>
              <span className="se-grip" title={t('Kéo để đổi vị trí')} {...drag.grip(index)}><GripVertical size={16} aria-hidden="true" /></span>
              <strong>{t(meta?.label ?? '')}</strong>
              {!section.visible && <em>{t('Đang ẩn')}</em>}
              <label className="se-nav-label" title={t('Tên khối trên menu đầu trang; để trống nếu không muốn hiện trên menu')}>
                {t('Menu')}
                <input value={typeof section.data.navLabel === 'string' ? section.data.navLabel : ''} placeholder={t('(không hiện)')}
                  onChange={event => patchData(section.id)({ navLabel: event.target.value })} maxLength={40} />
              </label>
              <span className="se-frame-spacer" />
              <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={t('Lên trên')} title={t('Lên trên')}><ArrowUp size={15} /></button>
              <button type="button" onClick={() => move(index, index + 1)} disabled={index === sections.length - 1} aria-label={t('Xuống dưới')} title={t('Xuống dưới')}><ArrowDown size={15} /></button>
              <button type="button" onClick={() => patchSection(section.id, { visible: !section.visible })} aria-label={section.visible ? t('Ẩn khối') : t('Hiện khối')} title={section.visible ? t('Ẩn khối') : t('Hiện khối')}>
                {section.visible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button type="button" onClick={() => duplicate(index)} aria-label={t('Nhân bản')} title={t('Nhân bản')}><Copy size={15} /></button>
              <button type="button" className="is-danger" onClick={() => remove(index)} aria-label={t('Xoá khối')} title={t('Xoá khối')}><Trash2 size={15} /></button>
            </div>
            <SectionView section={section} set={patchData(section.id)} nextAnchor={nextVisible ? anchorOf(nextVisible) : undefined} />
            <AddSection onAdd={type => insert(index + 1, type)} />
          </div>;
        })}
        <SiteFooter sections={sections} />
      </div>
    </EditMode.Provider>}
  </div>;
}
