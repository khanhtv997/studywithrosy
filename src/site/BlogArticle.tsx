import { useState } from 'react';
import { Heading2, ImagePlus, List, Pilcrow, Plus, Quote } from 'lucide-react';
import { useI18n } from '../i18n';
import type { BlogBlock, BlogBlockType, BlogPost } from '../types';
import { newSiteId } from '../../shared/site-defaults';
import { EditableImage, ItemTools, moveItem, safeSrc, Text, useDragList, useEditing } from './editing';
import { formatDate, initials } from './sections';
import { GeneratedCover } from './GeneratedCover';
import { CalendarDays, Clock, Eye, MessageSquare } from 'lucide-react';

export const BLOCK_TYPES: { type: BlogBlockType; label: string; icon: typeof Pilcrow }[] = [
  { type: 'paragraph', label: 'Đoạn văn', icon: Pilcrow },
  { type: 'heading', label: 'Tiêu đề', icon: Heading2 },
  { type: 'list', label: 'Danh sách', icon: List },
  { type: 'quote', label: 'Trích dẫn', icon: Quote },
  { type: 'image', label: 'Ảnh', icon: ImagePlus },
];

/** Menu for adding a block after a given position. */
function AddBlock({ onAdd }: { onAdd: (type: BlogBlockType) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <div className={`ed-add-block ${open ? 'is-open' : ''}`}>
    <button type="button" className="ed-add-block-toggle" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-label={t('Thêm khối nội dung')} title={t('Thêm khối nội dung')}>
      <Plus size={15} aria-hidden="true" />
    </button>
    {open && <div className="ed-add-block-menu" role="menu">
      {BLOCK_TYPES.map(({ type, label, icon: Icon }) => <button key={type} type="button" role="menuitem" onClick={() => { onAdd(type); setOpen(false); }}>
        <Icon size={15} aria-hidden="true" />{t(label)}
      </button>)}
    </div>}
  </div>;
}

function BlockView({ block, update }: { block: BlogBlock; update: (patch: Partial<BlogBlock>) => void }) {
  const editing = useEditing();
  const { t } = useI18n();
  switch (block.type) {
    case 'heading': return <Text as="h2" value={block.text} onChange={text => update({ text })} placeholder={t('Tiêu đề mục')} />;
    case 'quote': return <blockquote><Text as="p" value={block.text} onChange={text => update({ text })} placeholder={t('Câu trích dẫn')} multiline /></blockquote>;
    case 'list': {
      const lines = (block.text ?? '').split('\n').map(line => line.trim()).filter(Boolean);
      if (editing) return <div className="ed-list-block"><small>{t('Mỗi dòng là một ý')}</small><Text as="div" className="ed-list-text" value={block.text} onChange={text => update({ text })} placeholder={t('Ý thứ nhất\nÝ thứ hai')} multiline /></div>;
      return <ul>{lines.map((line, i) => <li key={i}>{line}</li>)}</ul>;
    }
    case 'image': return <figure>
      <EditableImage value={block.url} onChange={url => update({ url })} alt={block.caption ?? ''} className="lp-article-image" />
      <Text as="figcaption" value={block.caption} onChange={caption => update({ caption })} placeholder={t('Chú thích ảnh (không bắt buộc)')} />
    </figure>;
    default: return <Text as="p" value={block.text} onChange={text => update({ text })} placeholder={t('Viết nội dung...')} multiline />;
  }
}

/**
 * A blog article. Read-only on the website; in the editor every text is editable, the cover can be
 * changed and blocks can be dragged, moved, added and removed.
 */
export function BlogArticle({ post, onChange }: { post: BlogPost; onChange?: (patch: Partial<BlogPost>) => void }) {
  const editing = useEditing();
  const { t, locale } = useI18n();
  const set = (patch: Partial<BlogPost>) => onChange?.(patch);
  const blocks = post.blocks;
  const move = (from: number, to: number) => set({ blocks: moveItem(blocks, from, to) });
  const drag = useDragList(blocks.length, move);
  const updateBlock = (index: number) => (patch: Partial<BlogBlock>) => set({ blocks: blocks.map((b, i) => i === index ? { ...b, ...patch } : b) });
  const insert = (index: number, type: BlogBlockType) => {
    const block: BlogBlock = { id: newSiteId('b'), type, text: '' };
    set({ blocks: [...blocks.slice(0, index), block, ...blocks.slice(index)] });
  };
  const cover = safeSrc(post.coverUrl);
  // About 200 words a minute.
  const words = [post.title, post.excerpt, ...blocks.map(b => `${b.text ?? ''} ${b.caption ?? ''}`)].join(' ').split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));

  return <article className="lp-article">
    <header className="lp-article-head">
      <Text as="h1" value={post.title} onChange={title => set({ title })} placeholder={t('Tiêu đề bài viết')} />
      <Text as="p" className="lp-article-lead" value={post.excerpt} onChange={excerpt => set({ excerpt })} placeholder={t('Tóm tắt ngắn (hiện ở danh sách bài viết)')} multiline />
      <div className="lp-article-meta">
        <span className="lp-article-author">
          <span className="lp-avatar" aria-hidden="true">{initials(post.author || 'R')}</span>
          <span><small>{t('Người đăng')}</small><Text as="strong" value={post.author} onChange={author => set({ author })} placeholder={t('Tên người viết')} /></span>
        </span>
        <span><CalendarDays size={15} aria-hidden="true" />{post.publishedAt ? <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, locale)}</time> : t('Chưa đăng')}</span>
        <span><Clock size={15} aria-hidden="true" />{t('{n} phút đọc', { n: minutes })}</span>
        {!editing && <span><Eye size={15} aria-hidden="true" />{t('{count} lượt xem', { count: post.views.toLocaleString(locale) })}</span>}
        {!editing && <a href="#binh-luan"><MessageSquare size={15} aria-hidden="true" />{t('{count} bình luận', { count: post.commentCount })}</a>}
      </div>
    </header>
    {cover || editing
      ? <div className="lp-article-cover"><EditableImage value={post.coverUrl ?? ''} onChange={url => set({ coverUrl: url || null })} alt="" className="lp-article-cover-img"
        fallback={<GeneratedCover slug={post.slug} title={post.title} large />} /></div>
      : <div className="lp-article-cover"><GeneratedCover slug={post.slug} title={post.title} large /></div>}
    <div className="lp-article-body">
      {editing && <AddBlock onAdd={type => insert(0, type)} />}
      {blocks.map((block, index) => editing
        ? <div key={block.id} {...drag.item(index)} className={`ed-block ed-item ${drag.dragging === index ? 'is-dragging' : ''} ${drag.over === index && drag.dragging !== index ? 'is-over' : ''}`}>
          <ItemTools index={index} count={blocks.length} grip={drag.grip(index)} onMove={move} label={t('Khối {n}', { n: index + 1 })}
            onRemove={() => set({ blocks: blocks.filter((_, i) => i !== index) })} />
          <BlockView block={block} update={updateBlock(index)} />
          <AddBlock onAdd={type => insert(index + 1, type)} />
        </div>
        : <BlockView key={block.id} block={block} update={() => {}} />)}
    </div>
  </article>;
}
