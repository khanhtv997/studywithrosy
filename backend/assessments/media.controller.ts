import { BadRequestException, Body, Controller, Inject, Post } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AppUser } from '../../shared/types';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import { validate } from '../common/validate';
import { DatabaseService } from '../database/database.service';

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

const mediaSchema = z.object({
  mime: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm']),
  /** Base64 file contents (without the data: prefix). */
  data: z.string().min(10).max(21_000_000),
});

/** Checks the file's leading bytes against the declared type, so a renamed file is refused. */
function looksLike(mime: string, bytes: Buffer) {
  const hex = bytes.subarray(0, 12).toString('hex');
  const ascii = (from: number, to: number) => bytes.subarray(from, to).toString('ascii');
  switch (mime) {
    case 'image/png': return hex.startsWith('89504e470d0a1a0a');
    case 'image/jpeg': return hex.startsWith('ffd8ff');
    case 'image/gif': return hex.startsWith('47494638');
    case 'image/webp': return hex.startsWith('52494646') && ascii(8, 12) === 'WEBP';
    case 'audio/mpeg': return hex.startsWith('494433') || /^fff[bf23]/.test(hex);
    case 'audio/mp4': case 'audio/x-m4a': return ascii(4, 8) === 'ftyp';
    case 'audio/wav': case 'audio/x-wav': return hex.startsWith('52494646') && ascii(8, 12) === 'WAVE';
    case 'audio/ogg': return hex.startsWith('4f676753');
    case 'audio/webm': return hex.startsWith('1a45dfa3');
    default: return false;
  }
}

/**
 * Pictures and recordings for questions (signs, listening sections). Files are kept in the same
 * table as the website's images and served from /api/site/assets/:id, which needs no sign-in,
 * so a student taking the test can load them.
 */
@Roles('admin', 'teacher')
@Controller('media')
export class MediaController {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  @Post() async upload(@Body() body: unknown, @CurrentUser() user: AppUser) {
    const { mime, data } = validate(mediaSchema, body);
    const bytes = Buffer.from(data, 'base64');
    const audio = mime.startsWith('audio/');
    const max = audio ? MAX_AUDIO_BYTES : MAX_IMAGE_BYTES;
    if (!bytes.length || bytes.length > max) throw new BadRequestException(audio ? 'Audio must be smaller than 15 MB' : 'Image must be smaller than 4 MB');
    if (!looksLike(mime, bytes)) throw new BadRequestException('The file does not match its type');
    const id = randomUUID();
    await this.db.query('INSERT INTO site_assets (id, mime, data, size, created_by) VALUES ($1, $2, $3, $4, $5)', [id, mime, bytes, bytes.length, user.id]);
    return { id, url: `/api/site/assets/${id}` };
  }
}
