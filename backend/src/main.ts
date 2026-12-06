import 'dotenv/config'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'
import cookieParser from 'cookie-parser'
import * as bodyParser from 'body-parser'
import type { Request, Response, NextFunction } from 'express'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false })

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/auth')) return next()
    return bodyParser.json({ limit: '5mb' })(req, res, next)
  })
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/auth')) return next()
    return bodyParser.urlencoded({ extended: true, limit: '5mb' })(req, res, next)
  })

  app.use(cookieParser())
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))

  const origins = [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
  ].filter(Boolean) as string[]

  app.enableCors({ origin: origins, credentials: true })

  await app.listen(process.env.PORT ?? 3001)
}
bootstrap()
