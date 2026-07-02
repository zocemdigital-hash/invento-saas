import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";
import Link from "next/link";
import { Pencil, Package } from "lucide-react";

import { SupplierAvatar } from "@/components/supplier-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SupplierProfileData = {
  id: string;
  companyName: string;
  logoUrl: string | null;
  logoThumbnailUrl: string | null;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  website: string | null;
  vatNumber: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  country: string | null;
  paymentTerms: string | null;
  currency: string;
  notes: string | null;
  isActive: boolean;
  productCount: number;
  totalPurchases: number;
  totalInventoryValue: number;
  lastPurchaseDate: string | null;
  receiptCount: number;
  receipts: Array<{
    id: string;
    receiptNumber: string;
    grandTotal: number;
    deliveryDate: string | null;
    status: string;
    createdAt: string;
  }>;
};

interface SupplierProfileLabels {
  overview: string;
  contact: string;
  products: string;
  receipts: string;
  edit: string;
  active: string;
  inactive: string;
  totalPurchases: string;
  lastPurchase: string;
  inventoryValue: string;
  productCount: string;
  receiptCount: string;
  noProducts: string;
  noReceipts: string;
  viewProduct: string;
  viewReceipt: string;
  paymentTerms: string;
  currency: string;
  vatNumber: string;
  website: string;
  purchaseOrders: string;
  openPurchaseOrders: string;
  totalPurchaseOrders: string;
  totalPurchasedValue: string;
  lastOrderDate: string;
  viewPurchaseOrders: string;
}

interface SupplierPurchaseOrderStats {
  openOrders: number;
  totalOrders: number;
  totalPurchasedValue: number;
  lastOrderDate: string | null;
}

interface SupplierProfileProps {
  profile: SupplierProfileData;
  products: Array<{
    id: string;
    name: string;
    sku: string | null;
    currentStock: unknown;
    unit: string;
    purchasePrice: unknown;
  }>;
  labels: SupplierProfileLabels;
  purchaseOrderStats?: SupplierPurchaseOrderStats;
}

export function SupplierProfile({ profile, products, labels, purchaseOrderStats }: SupplierProfileProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <SupplierAvatar
            companyName={profile.companyName}
            logoUrl={profile.logoUrl}
            logoThumbnailUrl={profile.logoThumbnailUrl}
            size="lg"
          />
          <div>
            <h2 className="text-2xl font-bold">{profile.companyName}</h2>
            <Badge className="mt-2" variant={profile.isActive ? "default" : "secondary"}>
              {profile.isActive ? labels.active : labels.inactive}
            </Badge>
          </div>
        </div>
        <Button asChild>
          <Link href={`/dashboard/suppliers/${profile.id}/edit`}>
            <Pencil className="size-4" />{labels.edit}
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: labels.productCount, value: String(profile.productCount) },
          { label: labels.totalPurchases, value: formatCurrency(profile.totalPurchases, profile.currency) },
          { label: labels.inventoryValue, value: formatCurrency(profile.totalInventoryValue, profile.currency) },
          { label: labels.lastPurchase, value: profile.lastPurchaseDate ?? "—" },
        ].map((stat) => (
          <Card key={stat.label} className="py-4">
            <CardContent className="px-4">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {purchaseOrderStats ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{labels.purchaseOrders}</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/dashboard/inventory/purchase-orders?supplier=${profile.id}`}>
                {labels.viewPurchaseOrders}
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: labels.openPurchaseOrders, value: String(purchaseOrderStats.openOrders) },
                { label: labels.totalPurchaseOrders, value: String(purchaseOrderStats.totalOrders) },
                {
                  label: labels.totalPurchasedValue,
                  value: formatCurrency(purchaseOrderStats.totalPurchasedValue, profile.currency),
                },
                { label: labels.lastOrderDate, value: purchaseOrderStats.lastOrderDate ?? "—" },
              ].map((stat) => (
                <div key={stat.label} className="space-y-1">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold">{stat.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{labels.contact}</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {profile.contactName && <p><span className="text-muted-foreground">Contact:</span> {profile.contactName}</p>}
            {profile.email && <p><span className="text-muted-foreground">Email:</span> {profile.email}</p>}
            {profile.phone && <p><span className="text-muted-foreground">Phone:</span> {profile.phone}</p>}
            {profile.mobile && <p><span className="text-muted-foreground">Mobile:</span> {profile.mobile}</p>}
            {profile.website && (
              <p>
                <span className="text-muted-foreground">{labels.website}:</span>{" "}
                <a href={profile.website} className="text-primary hover:underline" target="_blank" rel="noreferrer">
                  {profile.website}
                </a>
              </p>
            )}
            {profile.vatNumber && <p><span className="text-muted-foreground">{labels.vatNumber}:</span> {profile.vatNumber}</p>}
            {profile.paymentTerms && <p><span className="text-muted-foreground">{labels.paymentTerms}:</span> {profile.paymentTerms}</p>}
            {profile.currency && <p><span className="text-muted-foreground">{labels.currency}:</span> {profile.currency}</p>}
            {(profile.address || profile.city) && (
              <p className="pt-2">
                {[profile.address, profile.postalCode, profile.city, profile.country].filter(Boolean).join(", ")}
              </p>
            )}
            {profile.notes && <p className="pt-2 text-muted-foreground">{profile.notes}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{labels.products}</CardTitle></CardHeader>
          <CardContent>
            {products.length === 0 ? (
              <p className="text-sm text-muted-foreground">{labels.noProducts}</p>
            ) : (
              <ul className="space-y-2">
                {products.map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <Link href={`/dashboard/products/${p.id}`} className="hover:text-primary flex items-center gap-2">
                      <Package className="size-4 text-muted-foreground" />
                      {p.name}
                    </Link>
                    <span className="text-muted-foreground">{Number(p.currentStock)} {p.unit}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>{labels.receipts}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {profile.receipts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{labels.noReceipts}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profile.receipts.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <Link href={`/dashboard/inventory/goods-receipt/${r.id}`} className="font-medium hover:text-primary">
                        {r.receiptNumber}
                      </Link>
                    </TableCell>
                    <TableCell>{r.deliveryDate ?? r.createdAt.slice(0, 10)}</TableCell>
                    <TableCell>{r.status}</TableCell>
                    <TableCell className="text-right">{formatCurrency(r.grandTotal, profile.currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
