-- Some existing databases received these changes through prisma db push.
BEGIN;

-- AlterTable
ALTER TABLE "lead" ADD COLUMN IF NOT EXISTS "hidden" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE IF NOT EXISTS "page" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "lead_note" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "authorId" TEXT,
    "authorName" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "lead_blacklist" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "reason" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_blacklist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "page_slug_key" ON "page"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "page_published_idx" ON "page"("published");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "lead_note_leadId_idx" ON "lead_note"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "lead_blacklist_phone_key" ON "lead_blacklist"("phone");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "lead_blacklist_phone_idx" ON "lead_blacklist"("phone");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "lead_phone_idx" ON "lead"("phone");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "lead_hidden_idx" ON "lead"("hidden");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = '"lead_note"'::regclass
          AND conname = 'lead_note_leadId_fkey'
    ) THEN
        ALTER TABLE "lead_note" ADD CONSTRAINT "lead_note_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

COMMIT;
