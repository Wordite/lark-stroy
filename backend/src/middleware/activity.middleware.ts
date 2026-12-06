import { Injectable, NestMiddleware } from '@nestjs/common'
import { Request, Response, NextFunction } from 'express'
import { PrismaService } from '../prisma/prisma.service'
import { authAdmin } from '../lib/auth/auth'
import { fromNodeHeaders } from 'better-auth/node'

@Injectable()
export class ActivityMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    try {
      const session = await authAdmin.api.getSession({
        headers: fromNodeHeaders(req.headers),
      })

      if (session?.user?.id) {
        await this.prisma.user.update({
          where: { id: session.user.id },
          data: { updatedAt: new Date() },
        })

        if (session.session?.id) {
          await this.prisma.session.update({
            where: { id: session.session.id },
            data: { updatedAt: new Date() },
          })
        }
      }
    } catch (error) {
      console.warn('Activity middleware error:', error)
    }

    next()
  }
}
