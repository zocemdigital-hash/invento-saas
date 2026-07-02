-- CreateTable
CREATE TABLE "dashboard_layouts" (
    "id" TEXT NOT NULL,
    "user_id" VARCHAR(255) NOT NULL,
    "organization_id" TEXT NOT NULL,
    "widget_order" JSONB NOT NULL DEFAULT '[]',
    "hidden_widgets" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dashboard_layouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dashboard_layouts_user_id_organization_id_key" ON "dashboard_layouts"("user_id", "organization_id");

-- CreateIndex
CREATE INDEX "dashboard_layouts_organization_id_idx" ON "dashboard_layouts"("organization_id");

-- AddForeignKey
ALTER TABLE "dashboard_layouts" ADD CONSTRAINT "dashboard_layouts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
