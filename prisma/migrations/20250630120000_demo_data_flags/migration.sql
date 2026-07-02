-- Demo data tagging for one-click load/clear
ALTER TABLE "organizations" ADD COLUMN "demo_data_loaded_at" TIMESTAMP(3);

ALTER TABLE "categories" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "suppliers" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "storage_locations" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "products" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "goods_receipts" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "goods_issues" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "stock_counts" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "stock_transfers" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "stock_adjustments" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "purchase_orders" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "inventory_transactions" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "audit_logs" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "categories_organization_id_is_demo_idx" ON "categories"("organization_id", "is_demo");
CREATE INDEX "products_organization_id_is_demo_idx" ON "products"("organization_id", "is_demo");
CREATE INDEX "audit_logs_organization_id_is_demo_idx" ON "audit_logs"("organization_id", "is_demo");
CREATE INDEX "inventory_transactions_is_demo_idx" ON "inventory_transactions"("is_demo");
