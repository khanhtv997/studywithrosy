import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Put, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { PublicUser } from '../users/users.service';
import { SiteService } from './site.service';

/**
 * The visitor's address, for the contact-form limit. nginx sets X-Real-IP and appends the real
 * address to X-Forwarded-For; earlier entries of that header come from the visitor and can be faked.
 */
function clientAddress(req: Request) {
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real.trim()) return real.trim();
  const forwarded = req.headers['x-forwarded-for'];
  const last = (Array.isArray(forwarded) ? forwarded.join(',') : forwarded)?.split(',').map(part => part.trim()).filter(Boolean).pop();
  return last || req.socket.remoteAddress || 'unknown';
}

/** Public website: anyone can read it and send the contact form. */
@Controller('site')
export class SiteController {
  constructor(@Inject(SiteService) private readonly site: SiteService) {}

  @Public() @Get() content() { return this.site.content(); }
  @Public() @Get('posts') posts(@Query('limit') limit?: string) { return this.site.publishedPosts(Number(limit) || 50); }
  @Public() @Get('posts/:slug') post(@Param('slug') slug: string) { return this.site.publishedPost(slug); }
  @Public() @Post('contact') contact(@Body() body: unknown, @Req() req: Request) { return this.site.contact(body, clientAddress(req)); }
  @Public() @Post('posts/:slug/view') view(@Param('slug') slug: string) { return this.site.recordView(slug); }
  @Public() @Get('posts/:slug/comments') comments(@Param('slug') slug: string) { return this.site.comments(slug); }
  @Public() @Post('posts/:slug/comments') comment(@Param('slug') slug: string, @Body() body: unknown, @Req() req: Request) {
    return this.site.addComment(slug, body, clientAddress(req), null);
  }
  /** Signed-in users comment under their account name. */
  @Post('posts/:slug/comments/me') commentAsUser(@Param('slug') slug: string, @Body() body: unknown, @Req() req: Request, @CurrentUser() user: PublicUser) {
    return this.site.addComment(slug, body, clientAddress(req), user);
  }

  @Public() @Get('assets/:id') async asset(@Param('id') id: string, @Res() res: Response) {
    const file = await this.site.asset(id);
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.data);
  }
}

/** Editing the website: admins only. */
@Roles('admin')
@Controller('site/admin')
export class SiteAdminController {
  constructor(@Inject(SiteService) private readonly site: SiteService) {}

  @Put('content') saveContent(@Body() body: unknown, @CurrentUser() user: PublicUser) { return this.site.saveContent(body, user); }
  @Get('posts') posts() { return this.site.allPosts(); }
  @Post('posts') createPost(@CurrentUser() user: PublicUser) { return this.site.createPost(user); }
  @Get('posts/:id') post(@Param('id') id: string) { return this.site.post(id); }
  @Put('posts/:id') savePost(@Param('id') id: string, @Body() body: unknown) { return this.site.savePost(id, body); }
  @Delete('posts/:id') deletePost(@Param('id') id: string) { return this.site.deletePost(id); }
  @Post('assets') upload(@Body() body: unknown, @CurrentUser() user: PublicUser) { return this.site.uploadAsset(body, user); }
  @Get('messages') messages() { return this.site.messages(); }
  @Patch('messages/:id') updateMessage(@Param('id') id: string, @Body() body: unknown) { return this.site.updateMessage(id, body); }
  @Delete('messages/:id') deleteMessage(@Param('id') id: string) { return this.site.deleteMessage(id); }
  @Get('comments') comments() { return this.site.adminComments(); }
  @Patch('comments/:id') updateComment(@Param('id') id: string, @Body() body: unknown) { return this.site.updateComment(id, body); }
  @Delete('comments/:id') deleteComment(@Param('id') id: string) { return this.site.deleteComment(id); }
}
