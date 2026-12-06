import { Module } from '@nestjs/common'
import { FooterController } from './footer.controller'
import { FooterService } from './footer.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [FooterController],
  providers: [FooterService],
})
export class FooterModule {}
