import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { PrismaService } from '../prisma/prisma.service'
import * as fs from 'fs'
import * as path from 'path'

@Injectable()
export class CleanupService {
  private readonly logger = new Logger(CleanupService.name)
  private readonly uploadsDir = path.join(process.cwd(), 'uploads')

  constructor(private prisma: PrismaService) {}

  // Run every Sunday at 3:00 AM - cleanup orphaned files
  @Cron(CronExpression.EVERY_WEEK)
  async cleanupOrphanedFiles() {
    this.logger.log('Starting orphaned files cleanup...')

    try {
      // Get all files in uploads directory
      if (!fs.existsSync(this.uploadsDir)) {
        this.logger.log('Uploads directory does not exist, skipping cleanup')
        return
      }

      const filesInDirectory = fs.readdirSync(this.uploadsDir)

      if (filesInDirectory.length === 0) {
        this.logger.log('No files in uploads directory')
        return
      }

      // Get all media records from database
      const mediaRecords = await this.prisma.media.findMany({
        select: { filename: true },
      })

      const dbFilenames = new Set(mediaRecords.map((m) => m.filename))

      // Find orphaned files (in directory but not in database)
      const orphanedFiles = filesInDirectory.filter(
        (file) => !dbFilenames.has(file) && !file.startsWith('.')
      )

      if (orphanedFiles.length === 0) {
        this.logger.log('No orphaned files found')
        return
      }

      this.logger.log(`Found ${orphanedFiles.length} orphaned files`)

      // Delete orphaned files
      let deletedCount = 0
      let failedCount = 0

      for (const filename of orphanedFiles) {
        const filePath = path.join(this.uploadsDir, filename)

        try {
          // Check if it's a file (not a directory)
          const stats = fs.statSync(filePath)
          if (stats.isFile()) {
            fs.unlinkSync(filePath)
            deletedCount++
            this.logger.debug(`Deleted orphaned file: ${filename}`)
          }
        } catch (err) {
          failedCount++
          this.logger.error(`Failed to delete file ${filename}: ${err}`)
        }
      }

      this.logger.log(
        `Cleanup completed: ${deletedCount} files deleted, ${failedCount} failed`
      )
    } catch (err) {
      this.logger.error(`Cleanup failed: ${err}`)
    }
  }

  // Manual cleanup method (can be called from controller if needed)
  async runCleanup() {
    await this.cleanupOrphanedFiles()
    return { message: 'Cleanup completed' }
  }
}
