import { Module } from '@nestjs/common'
import { SessionController } from './session.controller'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [SessionController],
})
export class SessionModule {}

