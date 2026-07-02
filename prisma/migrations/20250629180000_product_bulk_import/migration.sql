-- CreateEnum
CREATE TYPE "ProductImportSource" AS ENUM ('EXCEL', 'CSV', 'PASTE', 'AI');

-- CreateEnum
CREATE TYPE "ProductImportMode" AS ENUM ('CREATE_ONLY', 'UPDATE_EXISTING', 'MERGE_DUPLICATES', 'SKIP_DUPLICATES');

-- AlterTable
ALTER TABLE "products" ADD COLUMN "vat_rate" DECIMAL(5,2),
ADD COLUMN "notes" VARCHAR(2000),
ADD COLUMN "image_url" VARCHAR(1000),
ADD COLUMN "image_thumbnail_url" VARCHAR(1000);

-- CreateTable
CREATE TABLE "product_import_history" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" VARCHAR(255) NOT NULL,
    "file_name" VARCHAR(500),
    "source" "ProductImportSource" NOT NULL,
    "mode" "ProductImportMode" NOT NULL,
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "imported_rows" INTEGER NOT NULL DEFAULT 0,
    "updated_rows" INTEGER NOT NULL DEFAULT 0,
    "failed_rows" INTEGER NOT NULL DEFAULT 0,
    "skipped_rows" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_import_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_import_history_organization_id_idx" ON "product_import_history"("organization_id");

-- CreateIndex
CREATE INDEX "product_import_history_user_id_idx" ON "product_import_history"("user_id");

-- CreateIndex
CREATE INDEX "product_import_history_created_at_idx" ON "product_import_history"("created_at");

-- AddForeignKey
ALTER TABLE "product_import_history" ADD CONSTRAINT "product_import_history_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
