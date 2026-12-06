import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'
import { ServeStaticModule } from '@nestjs/serve-static'
import { ThrottlerModule } from '@nestjs/throttler'
import { join } from 'path'
import { AuthModule } from '@thallesp/nestjs-better-auth'
import { authAdmin } from './lib/auth/auth'
import { PrismaService } from './prisma/prisma.service'
import { PrismaModule } from './prisma/prisma.module'
import { MediaModule } from './media/media.module'
import { SessionModule } from './session/session.module'
import { RoleModule } from './role/role.module'
import { UsersModule } from './users/users.module'
import { FooterModule } from './footer/footer.module'
import { CleanupModule } from './cleanup'
import { PermissionModule } from './permission/permission.module'
import { HealthModule } from './health/health.module'
import { ProjectModule } from './project/project.module'
import { ActivityModule } from './activity/activity.module'
import { ServiceModule } from './service/service.module'
import { NewsModule } from './news/news.module'
import { PageModule } from './page/page.module'
import { LeadModule } from './lead/lead.module'
import { HomeContentModule } from './home-content/home-content.module'
import { ContactsModule } from './contacts/contacts.module'
import { RoleGuard } from './utils/guards/role.guard'
import { ActivityMiddleware } from './middleware/activity.middleware'

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'short', ttl: 1000, limit: 8 },
        { name: 'medium', ttl: 10000, limit: 20 },
        { name: 'long', ttl: 60000, limit: 60 },
      ],
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: { index: false, maxAge: '1y' },
    }),
    AuthModule.forRoot({ auth: authAdmin, disableGlobalAuthGuard: true }),
    PrismaModule,
    PermissionModule,
    MediaModule,
    SessionModule,
    RoleModule,
    UsersModule,
    FooterModule,
    CleanupModule,
    HealthModule,
    ProjectModule,
    ActivityModule,
    ServiceModule,
    NewsModule,
    PageModule,
    LeadModule,
    HomeContentModule,
    ContactsModule,
  ],
  providers: [
    PrismaService,
    ActivityMiddleware,
    { provide: APP_GUARD, useClass: RoleGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ActivityMiddleware).forRoutes('*')
  }
}
