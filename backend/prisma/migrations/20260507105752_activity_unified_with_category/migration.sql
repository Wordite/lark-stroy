/*
  Warnings:

  - You are about to drop the column `categoryId` on the `home_block` table. All the data in the column will be lost.
  - You are about to drop the column `categoryId` on the `project` table. All the data in the column will be lost.
  - You are about to drop the `project_category` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `activityId` to the `project` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "home_block" DROP CONSTRAINT "home_block_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "project" DROP CONSTRAINT "project_categoryId_fkey";

-- DropIndex
DROP INDEX "project_categoryId_idx";

-- AlterTable
ALTER TABLE "activity" ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#f97316',
ADD COLUMN     "iconHeight" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "iconWidth" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "realizationSteps" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "sliderLimit" INTEGER NOT NULL DEFAULT 8,
ADD COLUMN     "sliderMode" "HomeBlockSliderMode" NOT NULL DEFAULT 'latest_by_category';

-- AlterTable
ALTER TABLE "home_block" DROP COLUMN "categoryId",
ADD COLUMN     "activityId" TEXT;

-- AlterTable
ALTER TABLE "project" DROP COLUMN "categoryId",
ADD COLUMN     "activityId" TEXT NOT NULL;

-- DropTable
DROP TABLE "project_category";

-- CreateTable
CREATE TABLE "activity_what_we_build_point" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "iconId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "activity_what_we_build_point_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_manual_project" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "activity_manual_project_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "activity_what_we_build_point_activityId_idx" ON "activity_what_we_build_point"("activityId");

-- CreateIndex
CREATE INDEX "activity_manual_project_activityId_idx" ON "activity_manual_project"("activityId");

-- CreateIndex
CREATE UNIQUE INDEX "activity_manual_project_activityId_projectId_key" ON "activity_manual_project"("activityId", "projectId");

-- CreateIndex
CREATE INDEX "project_activityId_idx" ON "project"("activityId");

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_what_we_build_point" ADD CONSTRAINT "activity_what_we_build_point_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_what_we_build_point" ADD CONSTRAINT "activity_what_we_build_point_iconId_fkey" FOREIGN KEY ("iconId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_manual_project" ADD CONSTRAINT "activity_manual_project_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_manual_project" ADD CONSTRAINT "activity_manual_project_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_block" ADD CONSTRAINT "home_block_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
