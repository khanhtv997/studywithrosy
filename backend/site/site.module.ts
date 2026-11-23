import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { SiteAdminController, SiteController } from './site.controller';
import { SiteService } from './site.service';

@Module({ imports: [NotificationsModule], controllers: [SiteController, SiteAdminController], providers: [SiteService] })
export class SiteModule {}
