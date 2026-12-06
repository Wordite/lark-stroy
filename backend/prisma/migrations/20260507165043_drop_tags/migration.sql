/*
  Warnings:

  - You are about to drop the `project_tag` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tag` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "project_tag" DROP CONSTRAINT "project_tag_projectId_fkey";

-- DropForeignKey
ALTER TABLE "project_tag" DROP CONSTRAINT "project_tag_tagId_fkey";

-- DropTable
DROP TABLE "project_tag";

-- DropTable
DROP TABLE "tag";
