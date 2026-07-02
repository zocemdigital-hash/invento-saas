import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";
import Link from "next/link";
import { Eye, Package, Pencil } from "lucide-react";

import { SupplierAvatar } from "@/components/supplier-avatar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductSortLink } from "@/features/products/products-filters";
import { DeleteProductDialog } from "@/features/products/delete-product-dialog";
import { StockLevelBadge } from "@/features/low-stock/stock-level-badge";
import { getStockLevel } from "@/lib/stock-status";
import type { SerializedProduct } from "@/types/products";

interface ProductsTableLabels {
  name: string;
  sku: string;
  category: string;
  supplier: string;
  stock: string;
  unit: string;
  purchasePrice: string;
  sellingPrice: string;
  location: string;
  actions: string;
  view: string;
  edit: string;
  lowStock: string;
  statusHealthy: string;
  statusLow: string;
  statusCritical: string;
  noSku: string;
}

interface ProductsTableProps {
  products: SerializedProduct[];
  labels: ProductsTableLabels;
  deleteLabels: {
    title: string;
    description: string;
    confirm: string;
    cancel: string;
    success: string;
    error: string;
  };
  searchParams: Record<string, string | undefined>;
  sort: string;
  order: string;
}

function formatStock(value: number, unit: string): string {
  return `${value} ${unit}`;
}

export function ProductsTable({
  products,
  labels,
  deleteLabels,
  searchParams,
  sort,
  order,
}: ProductsTableProps) {
  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">
              <ProductSortLink
                field="name"
                currentSort={sort}
                currentOrder={order}
                searchParams={searchParams}
              >
                {labels.name}
              </ProductSortLink>
            </TableHead>
            <TableHead>{labels.sku}</TableHead>
            <TableHead>{labels.category}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.supplier}</TableHead>
            <TableHead>{labels.location}</TableHead>
            <TableHead>
              <ProductSortLink
                field="currentStock"
                currentSort={sort}
                currentOrder={order}
                searchParams={searchParams}
              >
                {labels.stock}
              </ProductSortLink>
            </TableHead>
            <TableHead className="hidden md:table-cell">
              {labels.purchasePrice}
            </TableHead>
            <TableHead className="hidden lg:table-cell">
              {labels.sellingPrice}
            </TableHead>
            <TableHead className="pr-4 text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const stockLevel = getStockLevel(
              product.currentStock,
              product.minimumStock,
            );

            return (
              <TableRow key={product.id}>
                <TableCell className="pl-4 font-medium">
                  <div className="flex flex-col gap-1">
                    <span>{product.name}</span>
                    <StockLevelBadge
                      level={stockLevel}
                      labels={{
                        healthy: labels.statusHealthy,
                        low: labels.statusLow,
                        critical: labels.statusCritical,
                      }}
                    />
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {product.sku ?? labels.noSku}
                </TableCell>
                <TableCell>{product.category.name}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {product.supplier ? (
                    <div className="flex items-center gap-2">
                      <SupplierAvatar
                        companyName={product.supplier.companyName}
                        logoUrl={product.supplier.logoUrl}
                        logoThumbnailUrl={product.supplier.logoThumbnailUrl}
                        size="sm"
                      />
                      <span className="truncate max-w-[120px] text-sm">
                        {product.supplier.companyName}
                      </span>
                    </div>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>{product.location.name}</TableCell>
                <TableCell>
                  {formatStock(product.currentStock, product.unit)}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  {formatCurrency(product.purchasePrice)}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {formatCurrency(product.sellingPrice)}
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" className="size-8" asChild>
                      <Link href={`/dashboard/products/${product.id}`}>
                        <Eye className="size-4" />
                        <span className="sr-only">{labels.view}</span>
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" asChild>
                      <Link href={`/dashboard/products/${product.id}/edit`}>
                        <Pencil className="size-4" />
                        <span className="sr-only">{labels.edit}</span>
                      </Link>
                    </Button>
                    <DeleteProductDialog
                      productId={product.id}
                      productName={product.name}
                      labels={deleteLabels}
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export function ProductsTableEmpty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full border bg-background">
        <Package className="size-5 text-muted-foreground" />
      </span>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
