-- AlterTable
ALTER TABLE "organizations" ADD COLUMN "low_stock_alerts_enabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "products" ADD COLUMN "reorder_quantity" DECIMAL(12,3) NOT NULL DEFAULT 0;
ALTER TABLE "products" ADD COLUMN "preferred_supplier_id" TEXT;

-- CreateTable
CREATE TABLE "product_warehouse_settings" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "minimum_stock" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "reorder_quantity" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "preferred_supplier_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_warehouse_settings_pkey" PRIMARY KEY ("id")
);

-- Backfill warehouse settings from existing products
INSERT INTO "product_warehouse_settings" (
    "id",
    "organization_id",
    "product_id",
    "location_id",
    "minimum_stock",
    "reorder_quantity",
    "preferred_supplier_id",
    "created_at",
    "updated_at"
)
SELECT
    gen_random_uuid()::text,
    p."organization_id",
    p."id",
    p."location_id",
    p."minimum_stock",
    p."reorder_quantity",
    p."preferred_supplier_id",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "products" p;

-- CreateIndex
CREATE UNIQUE INDEX "product_warehouse_settings_product_id_location_id_key" ON "product_warehouse_settings"("product_id", "location_id");

-- CreateIndex
CREATE INDEX "product_warehouse_settings_organization_id_idx" ON "product_warehouse_settings"("organization_id");

-- CreateIndex
CREATE INDEX "product_warehouse_settings_location_id_idx" ON "product_warehouse_settings"("location_id");

-- CreateIndex
CREATE INDEX "product_warehouse_settings_preferred_supplier_id_idx" ON "product_warehouse_settings"("preferred_supplier_id");

-- CreateIndex
CREATE INDEX "products_preferred_supplier_id_idx" ON "products"("preferred_supplier_id");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_preferred_supplier_id_fkey" FOREIGN KEY ("preferred_supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_warehouse_settings" ADD CONSTRAINT "product_warehouse_settings_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_warehouse_settings" ADD CONSTRAINT "product_warehouse_settings_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_warehouse_settings" ADD CONSTRAINT "product_warehouse_settings_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "storage_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_warehouse_settings" ADD CONSTRAINT "product_warehouse_settings_preferred_supplier_id_fkey" FOREIGN KEY ("preferred_supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
