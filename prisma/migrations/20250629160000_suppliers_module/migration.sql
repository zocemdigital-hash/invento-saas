-- AlterTable
ALTER TABLE "suppliers" ADD COLUMN "logo_url" VARCHAR(1000),
ADD COLUMN "logo_thumbnail_url" VARCHAR(1000),
ADD COLUMN "mobile" VARCHAR(50),
ADD COLUMN "website" VARCHAR(500),
ADD COLUMN "vat_number" VARCHAR(50),
ADD COLUMN "address" VARCHAR(500),
ADD COLUMN "city" VARCHAR(100),
ADD COLUMN "postal_code" VARCHAR(20),
ADD COLUMN "country" VARCHAR(100),
ADD COLUMN "payment_terms" VARCHAR(255),
ADD COLUMN "currency" VARCHAR(3) NOT NULL DEFAULT 'EUR',
ADD COLUMN "notes" VARCHAR(2000),
ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "suppliers_is_active_idx" ON "suppliers"("is_active");
CREATE INDEX "suppliers_deleted_at_idx" ON "suppliers"("deleted_at");
CREATE INDEX "suppliers_country_idx" ON "suppliers"("country");
