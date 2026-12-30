-- Demo mode: marks the public demo accounts so they stay separate from real ones.
-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'DEMO_AI_REQUESTED';

-- AlterTable
ALTER TABLE "user" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
