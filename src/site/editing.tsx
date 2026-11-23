import { createContext, useContext, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import { siteApi } from '../api/client';
import { useI18n } from '../i18n';
import { newSiteId } from '../../shared/site-defaults';
import type { SiteItem } from '../types';
import { safeSrc } from './urls';
export { safeHref, safeSrc, stableJson } from './urls';

/** True inside the admin editor: texts become editable, lists draggable, images replaceable. */
export const EditMode = createContext(false);
export const useEditing = () => useContext(EditMode);

interface TextProps {
  value: string | undefined;
  onChange: (value: string) => void;
  as?: ElementType;
  className?: string;
  placeholder?: string;
  /** Enter makes a new line instead of finishing the edit. */
  multiline?: boolean;
  style?: CSSProperties;
}

/**
 * A text that is plain text on the website and edited in place in the editor (click, type,
 * click away). The value is committed on blur, so typing never re-renders the field.
 */
export function Text({ value = '', onChange, as: Tag = 'span', className = '', placeholder, multiline = false, style }: TextProps) {
  const editing = useEditing();
  const { t } = useI18n();
  if (!editing) return value ? <Tag className={className} style={style}>{value}</Tag> : null;
  return <Tag key={value} className={`${className} ed-text ${multiline ? 'ed-multiline' : ''}`} style={style}
    contentEditable suppressContentEditableWarning spellCheck
    role="textbox" aria-multiline={multiline || undefined} aria-label={placeholder ? t(placeholder) : t('Văn bản')}
    data-placeholder={t(placeholder ?? 'Nhập nội dung...')}
    onBlur={(event: React.FocusEvent<HTMLElement>) => {
      const next = (event.currentTarget.innerText ?? '').replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
      if (next !== value) onChange(multiline ? next : next.replace(/\s*\n\s*/g, ' '));
    }}
    onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Enter' && !multiline) { event.preventDefault(); event.currentTarget.blur(); }
      if (event.key === 'Escape') { event.currentTarget.innerText = value; event.currentTarget.blur(); }
    }}
    // Paste as plain text: no fonts, colours or links from other pages.
    onPaste={(event: React.ClipboardEvent<HTMLElement>) => {
      event.preventDefault();
      document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    }}>{value}</Tag>;
}

/** Reads a picked file as base64 and uploads it; resolves to the image URL. */
async function uploadFile(file: File) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('PNG, JPG, WEBP, GIF');
  if (file.size > 4 * 1024 * 1024) throw new Error('4 MB');
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return (await siteApi.uploadImage(file.type, data)).url;
}

/**
 * An image the admin can replace or remove. Without an image, the website shows `fallback`
 * (a drawing or initials) and the editor shows an "add image" button.
 */
export function EditableImage({ value, onChange, alt, className = '', fallback }: {
  value: string | undefined; onChange: (url: string) => void; alt: string; className?: string; fallback?: ReactNode;
}) {
  const editing = useEditing();
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const src = safeSrc(value);
  const picture = src ? <img src={src} alt={alt} className={className} loading="lazy" /> : fallback ?? null;
  if (!editing) return picture;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setError('');
    try { onChange(await uploadFile(file)); }
    catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message === '4 MB' ? t('Ảnh phải nhỏ hơn 4 MB.') : message === 'PNG, JPG, WEBP, GIF' ? t('Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF.') : message);
    }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  };

  return <div className="ed-image">
    {picture ?? <div className={`${className} ed-image-empty`}><ImagePlus size={28} aria-hidden="true" /></div>}
    <div className="ed-image-tools">
      <button type="button" className="ed-chip" onClick={() => input.current?.click()} disabled={busy}>
        {busy ? <Loader2 size={14} className="ed-spin" aria-hidden="true" /> : <ImagePlus size={14} aria-hidden="true" />}{src ? t('Đổi ảnh') : t('Thêm ảnh')}
      </button>
      {src && <button type="button" className="ed-chip" onClick={() => onChange('')} aria-label={t('Bỏ ảnh')}><X size={14} aria-hidden="true" /></button>}
    </div>
    {error && <p className="ed-image-error" role="alert">{error}</p>}
    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={event => void pick(event.target.files?.[0])} />
  </div>;
}

/** Moves one entry of a list to another position. */
export function moveItem<T>(list: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** Drag-and-drop state shared by a list: which entry is held, and where it would land. */
export function useDragList(length: number, onMove: (from: number, to: number) => void) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [armed, setArmed] = useState<number | null>(null);
  const end = () => { setDragging(null); setOver(null); setArmed(null); };
  return {
    dragging, over,
    /** Props for the grip: only pressing the grip makes the entry draggable, so text inside stays selectable. */
    grip: (index: number) => ({
      onPointerDown: () => setArmed(index),
      onPointerUp: () => setArmed(null),
    }),
    // Lists sit inside other lists (items inside a section): the list being dragged handles the
    // events and stops them, so the outer list does not move too.
    item: (index: number) => ({
      draggable: armed === index,
      onDragStart: (event: React.DragEvent) => {
        if (armed !== index) return;
        event.stopPropagation();
        setDragging(index); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(index));
      },
      onDragOver: (event: React.DragEvent) => { if (dragging === null) return; event.preventDefault(); event.stopPropagation(); if (over !== index) setOver(index); },
      onDrop: (event: React.DragEvent) => {
        if (dragging === null) return;
        event.preventDefault(); event.stopPropagation();
        if (index < length && dragging !== index) onMove(dragging, index);
        end();
      },
      onDragEnd: (event: React.DragEvent) => { if (dragging !== null) event.stopPropagation(); end(); },
    }),
  };
}

/** Grip, up, down and delete for one entry of an editable list. */
export function ItemTools({ index, count, grip, onMove, onRemove, label }: {
  index: number; count: number; grip: ReturnType<ReturnType<typeof useDragList>['grip']>;
  onMove: (from: number, to: number) => void; onRemove?: () => void; label: string;
}) {
  const { t } = useI18n();
  return <div className="ed-item-tools" role="group" aria-label={label}>
    <span className="ed-grip" title={t('Kéo để đổi vị trí')} {...grip}><GripVertical size={14} aria-hidden="true" /></span>
    <button type="button" onClick={() => onMove(index, index - 1)} disabled={index === 0} aria-label={t('Lên trên')} title={t('Lên trên')}><ArrowUp size={13} /></button>
    <button type="button" onClick={() => onMove(index, index + 1)} disabled={index === count - 1} aria-label={t('Xuống dưới')} title={t('Xuống dưới')}><ArrowDown size={13} /></button>
    {onRemove && <button type="button" className="is-danger" onClick={onRemove} aria-label={t('Xoá')} title={t('Xoá')}><Trash2 size={13} /></button>}
  </div>;
}

/**
 * A list of items (feature cards, stats, hobbies...). On the website it is just the items; in the
 * editor each item can be dragged, moved, removed, and new ones added.
 */
export function ItemList({ items, onChange, render, make, addLabel, className = '', itemClassName = '', as: Tag = 'div', itemAs: ItemTag = 'div', max = 40 }: {
  items: SiteItem[] | undefined;
  onChange: (items: SiteItem[]) => void;
  render: (item: SiteItem, update: (patch: Partial<SiteItem>) => void, index: number) => ReactNode;
  make: () => Omit<SiteItem, 'id'>;
  addLabel: string;
  className?: string;
  itemClassName?: string;
  as?: ElementType;
  itemAs?: ElementType;
  max?: number;
}) {
  const editing = useEditing();
  const { t } = useI18n();
  const list = Array.isArray(items) ? items : [];
  const move = (from: number, to: number) => onChange(moveItem(list, from, to));
  const drag = useDragList(list.length, move);
  const update = (index: number) => (patch: Partial<SiteItem>) => onChange(list.map((item, i) => i === index ? { ...item, ...patch } as SiteItem : item));
  if (!editing) return <Tag className={className}>{list.map((item, index) => <ItemTag key={item.id} className={itemClassName}>{render(item, () => {}, index)}</ItemTag>)}</Tag>;

  return <>
    <Tag className={`${className} ed-list`}>
      {list.map((item, index) => <ItemTag key={item.id} {...drag.item(index)}
        className={`${itemClassName} ed-item ${drag.dragging === index ? 'is-dragging' : ''} ${drag.over === index && drag.dragging !== index ? 'is-over' : ''}`}>
        <ItemTools index={index} count={list.length} grip={drag.grip(index)} onMove={move} label={t('Mục {n}', { n: index + 1 })}
          onRemove={() => onChange(list.filter((_, i) => i !== index))} />
        {render(item, update(index), index)}
      </ItemTag>)}
    </Tag>
    {list.length < max && <button type="button" className="ed-add" onClick={() => onChange([...list, { id: newSiteId('it'), ...make() } as SiteItem])}>
      <Plus size={15} aria-hidden="true" />{addLabel}
    </button>}
  </>;
}
