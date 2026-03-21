-- AlterTable: Add updatedAt to Comment with DEFAULT now() so existing rows get a value
ALTER TABLE "Comment" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now();

-- AlterTable: Add lifecycle timestamp columns to Issue (nullable, no default needed)
ALTER TABLE "Issue" ADD COLUMN "closedAt" TIMESTAMP(3),
ADD COLUMN "resolvedAt" TIMESTAMP(3);