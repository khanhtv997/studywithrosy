/* Public website: the landing page (sections the admin edits in place) and the blog. */

export type SiteSectionType = 'hero' | 'features' | 'about' | 'blog' | 'contact' | 'cta' | 'text';

/** A repeated entry inside a section (a feature card, a hobby, a stat...). Every value is text. */
export interface SiteItem { id: string; [field: string]: string }

/**
 * One block of the landing page. `data` holds that type's texts, image URLs and item lists;
 * the page draws whatever is there and fills in sensible fallbacks for anything missing.
 */
export interface SiteSection {
  id: string;
  type: SiteSectionType;
  visible: boolean;
  data: Record<string, string | SiteItem[]>;
}

export interface SiteContent {
  sections: SiteSection[];
  updatedAt?: string | null;
}

export type BlogBlockType = 'paragraph' | 'heading' | 'quote' | 'image' | 'list';

/** A piece of a blog article. A list keeps one entry per line of `text`. */
export interface BlogBlock {
  id: string;
  type: BlogBlockType;
  text?: string;
  url?: string;
  caption?: string;
}

export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Name shown as the writer ("Cô Rosy"). */
  author: string;
  views: number;
  commentCount: number;
}

export interface BlogPost extends BlogPostSummary { blocks: BlogBlock[] }

/** A reader's comment under a post. `staff` marks comments written by a signed-in teacher or admin. */
export interface BlogComment {
  id: string;
  name: string;
  content: string;
  staff: boolean;
  hidden: boolean;
  createdAt: string;
}

/** For the admin list: the comment with its post, and the email the reader left (never shown publicly). */
export interface AdminBlogComment extends BlogComment { postId: string; postTitle: string; postSlug: string; email: string }

export interface BlogCommentInput { name: string; email?: string; content: string; website?: string }

export interface BlogPostInput {
  title: string;
  author?: string;
  slug: string;
  excerpt: string;
  coverUrl: string | null;
  blocks: BlogBlock[];
  published: boolean;
}

export type ContactKind = 'partnership' | 'study' | 'other';

/** What a visitor leaves in the contact form. `website` is a trap field that people never fill. */
export interface ContactMessageInput {
  name: string;
  contact: string;
  organization?: string;
  kind: ContactKind;
  message: string;
  website?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  contact: string;
  organization: string;
  kind: ContactKind;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface UploadedAsset { id: string; url: string }
