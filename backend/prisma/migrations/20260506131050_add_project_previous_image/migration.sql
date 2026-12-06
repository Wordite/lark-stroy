-- AlterTable
ALTER TABLE "project" ADD COLUMN     "previousImageId" TEXT;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_previousImageId_fkey" FOREIGN KEY ("previousImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
