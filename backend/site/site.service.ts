import { BadRequestException, HttpException, HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import { validate } from '../common/validate';
import type { AppUser } from '../../shared/types';
import type { BlogPost, BlogPostInput, BlogPostSummary, ContactMessage, SiteContent, UploadedAsset } from '../../shared/site';
import { defaultBlogPost, defaultSiteContent } from '../../shared/site-defaults';
import { blogPack } from '../../shared/blog-pack';
import { assetSchema, blogPostSchema, contactSchema, messageUpdateSchema, siteContentSchema } from './site.dto';

const LANDING = 'landing';
/** Marks that the first pack of blog posts has been added (see shared/blog-pack.ts). */
const BLOG_PACK = 'blog-pack-1';
const MAX_ASSET_BYTES = 4 * 1024 * 1024;
/** Contact form: at most this many messages per address per hour (kept in memory). */
const CONTACT_LIMIT = 5;

const SUMMARY_COLUMNS = `id, slug, title, excerpt, cover_url AS "coverUrl", published, published_at AS "publishedAt",
  created_at AS "createdAt", updated_at AS "updatedAt"`;

/** "Gặp gỡ cô Rosy!" -> "gap-go-co-rosy". */
export function slugify(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'bai-viet';
}

/** Checks the first bytes so an upload really is the image type it claims to be. */
function looksLike(mime: string, bytes: Buffer) {
  const hex = bytes.subarray(0, 12).toString('hex');
  if (mime === 'image/png') return hex.startsWith('89504e470d0a1a0a');
  if (mime === 'image/jpeg') return hex.startsWith('ffd8ff');
  if (mime === 'image/gif') return hex.startsWith('47494638');
  if (mime === 'image/webp') return hex.startsWith('52494646') && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
  return false;
}

@Injectable()
export class SiteService {
  private seeded: Promise<void> | null = null;
  private readonly contactHits = new Map<string, number[]>();

  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  /**
   * The first time the site is used: the default landing page and the introduction post. Each
   * pack of ready-made blog posts is added once (marked by its own key), so posts an admin
   * deletes later do not come back.
   */
  private ensureSeeded() {
    this.seeded ??= this.db.transaction(async () => {
      const inserted = await this.db.query(`INSERT INTO site_content (key, data) VALUES ($1, $2::jsonb) ON CONFLICT DO NOTHING RETURNING key`,
        [LANDING, JSON.stringify(defaultSiteContent())]);
      if (inserted.length) await this.insertPosts([defaultBlogPost()], 0);
      const pack = await this.db.query(`INSERT INTO site_content (key, data) VALUES ($1, '{}'::jsonb) ON CONFLICT DO NOTHING RETURNING key`, [BLOG_PACK]);
      if (pack.length) await this.insertPosts(blogPack(), 1);
    }).catch(error => { this.seeded = null; throw error; });
    return this.seeded;
  }

  /** Published posts, dated a few days apart (the first is the newest); a slug already in use is skipped. */
  private async insertPosts(posts: BlogPostInput[], firstDaysAgo: number) {
    for (const [index, post] of posts.entries()) {
      await this.db.query(
        `INSERT INTO blog_posts (id, slug, title, excerpt, cover_url, blocks, published, published_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, now() - make_interval(days => $8), now() - make_interval(days => $8), now() - make_interval(days => $8))
         ON CONFLICT (slug) DO NOTHING`,
        [`post-${randomUUID()}`, post.slug, post.title, post.excerpt, post.coverUrl, JSON.stringify(post.blocks), post.published, firstDaysAgo + index * 3]);
    }
  }

  // ---------- Landing page ----------

  async content(): Promise<SiteContent> {
    await this.ensureSeeded();
    const [row] = await this.db.query<{ data: SiteContent; updated_at: string }>('SELECT data, updated_at FROM site_content WHERE key = $1', [LANDING]);
    return row ? { sections: row.data.sections ?? [], updatedAt: row.updated_at } : { ...defaultSiteContent(), updatedAt: null };
  }

  async saveContent(body: unknown, user: AppUser): Promise<SiteContent> {
    const data = validate(siteContentSchema, body);
    const [row] = await this.db.query<{ updated_at: string }>(
      `INSERT INTO site_content (key, data, updated_by) VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_by = EXCLUDED.updated_by, updated_at = now() RETURNING updated_at`,
      [LANDING, JSON.stringify(data), user.id]);
    return { sections: data.sections as SiteContent['sections'], updatedAt: row.updated_at };
  }

  // ---------- Blog ----------

  async publishedPosts(limit = 50): Promise<BlogPostSummary[]> {
    await this.ensureSeeded();
    return this.db.query<BlogPostSummary>(
      `SELECT ${SUMMARY_COLUMNS} FROM blog_posts WHERE published ORDER BY published_at DESC, id LIMIT $1`, [Math.min(Math.max(limit, 1), 100)]);
  }

  async publishedPost(slug: string): Promise<BlogPost> {
    const [post] = await this.db.query<BlogPost>(`SELECT ${SUMMARY_COLUMNS}, blocks FROM blog_posts WHERE slug = $1 AND published`, [slug]);
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async allPosts(): Promise<BlogPostSummary[]> {
    await this.ensureSeeded();
    return this.db.query<BlogPostSummary>(`SELECT ${SUMMARY_COLUMNS} FROM blog_posts ORDER BY updated_at DESC, id`);
  }

  async post(id: string): Promise<BlogPost> {
    const [post] = await this.db.query<BlogPost>(`SELECT ${SUMMARY_COLUMNS}, blocks FROM blog_posts WHERE id = $1`, [id]);
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  /** A slug no other post uses: "bai-viet", "bai-viet-2", ... */
  private async freeSlug(wanted: string, exceptId: string | null) {
    const base = slugify(wanted);
    const taken = new Set((await this.db.query<{ slug: string }>(
      `SELECT slug FROM blog_posts WHERE (slug = $1 OR slug LIKE $1 || '-%') AND id IS DISTINCT FROM $2`, [base, exceptId])).map(r => r.slug));
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
  }

  async createPost(): Promise<BlogPost> {
    const id = `post-${randomUUID()}`;
    const slug = await this.freeSlug(`bai-viet-moi-${Date.now().toString(36)}`, null);
    await this.db.query(
      `INSERT INTO blog_posts (id, slug, title, excerpt, blocks) VALUES ($1, $2, $3, '', $4::jsonb)`,
      [id, slug, 'Bài viết mới', JSON.stringify([{ id: 'b-1', type: 'paragraph', text: '' }])]);
    return this.post(id);
  }

  async savePost(id: string, body: unknown): Promise<BlogPost> {
    const data = validate(blogPostSchema, body);
    const old = await this.post(id);
    // A new post's placeholder address follows the title until the admin sets one.
    const placeholder = /^bai-viet-moi-[a-z0-9]+$/.test(data.slug) && data.slug === old.slug;
    const slug = await this.freeSlug(placeholder || !data.slug ? data.title : data.slug, id);
    await this.db.query(
      `UPDATE blog_posts SET slug=$2, title=$3, excerpt=$4, cover_url=$5, blocks=$6::jsonb, published=$7,
         published_at = CASE WHEN $7 THEN COALESCE(published_at, now()) ELSE published_at END, updated_at=now()
       WHERE id=$1`,
      [id, slug, data.title, data.excerpt, data.coverUrl || null, JSON.stringify(data.blocks), data.published]);
    return this.post(id);
  }

  async deletePost(id: string) {
    const rows = await this.db.query('DELETE FROM blog_posts WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) throw new NotFoundException('Post not found');
    return { success: true };
  }

  // ---------- Images ----------

  async uploadAsset(body: unknown, user: AppUser): Promise<UploadedAsset> {
    const { mime, data } = validate(assetSchema, body);
    const bytes = Buffer.from(data, 'base64');
    if (!bytes.length || bytes.length > MAX_ASSET_BYTES) throw new BadRequestException('Image must be smaller than 4 MB');
    if (!looksLike(mime, bytes)) throw new BadRequestException('The file is not a valid image');
    const id = randomUUID();
    await this.db.query('INSERT INTO site_assets (id, mime, data, size, created_by) VALUES ($1, $2, $3, $4, $5)', [id, mime, bytes, bytes.length, user.id]);
    return { id, url: `/api/site/assets/${id}` };
  }

  async asset(id: string) {
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new NotFoundException('Image not found');
    const [row] = await this.db.query<{ mime: string; data: Buffer }>('SELECT mime, data FROM site_assets WHERE id = $1', [id]);
    if (!row) throw new NotFoundException('Image not found');
    return row;
  }

  // ---------- Contact form ----------

  private allowContact(address: string) {
    const now = Date.now();
    const recent = (this.contactHits.get(address) ?? []).filter(time => now - time < 3_600_000);
    if (recent.length >= CONTACT_LIMIT) return false;
    recent.push(now);
    this.contactHits.set(address, recent);
    if (this.contactHits.size > 5000) this.contactHits.clear();
    return true;
  }

  async contact(body: unknown, address: string) {
    const data = validate(contactSchema, body);
    // Bots fill every field, people never see this one: pretend it worked.
    if (data.website) return { success: true };
    if (!this.allowContact(address)) throw new HttpException('Too many messages. Please try again later.', HttpStatus.TOO_MANY_REQUESTS);
    const id = `msg-${randomUUID()}`;
    await this.db.query('INSERT INTO contact_messages (id, name, contact, organization, kind, message) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, data.name, data.contact, data.organization, data.kind, data.message]);
    const admins = await this.db.query<{ id: string }>(`SELECT id FROM users WHERE role = 'admin' AND active AND approval = 'approved'`);
    const kind = data.kind === 'partnership' ? 'Hợp tác' : data.kind === 'study' ? 'Đăng ký học' : 'Liên hệ';
    await this.notifications.notifyUsers(admins.map(a => a.id), {
      type: 'contact_message',
      title: `${kind}: ${data.name}`,
      body: `${data.contact} · ${data.message.slice(0, 140)}`,
      link: '/admin/site?tab=messages',
    });
    return { success: true };
  }

  messages(): Promise<ContactMessage[]> {
    return this.db.query<ContactMessage>(
      `SELECT id, name, contact, organization, kind, message, read_at IS NOT NULL AS read, created_at AS "createdAt"
       FROM contact_messages ORDER BY created_at DESC, id LIMIT 300`);
  }

  async updateMessage(id: string, body: unknown) {
    const { read } = validate(messageUpdateSchema, body);
    const rows = await this.db.query(`UPDATE contact_messages SET read_at = CASE WHEN $2 THEN COALESCE(read_at, now()) END WHERE id = $1 RETURNING id`, [id, read]);
    if (!rows.length) throw new NotFoundException('Message not found');
    return { success: true };
  }

  async deleteMessage(id: string) {
    const rows = await this.db.query('DELETE FROM contact_messages WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) throw new NotFoundException('Message not found');
    return { success: true };
  }
}
