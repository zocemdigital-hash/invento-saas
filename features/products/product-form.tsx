"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  createProductAction,
  updateProductAction,
} from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildProductFormSchema,
  type ProductFormValues,
  type ProductValidationMessages,
} from "@/lib/validations/product";
import type { SerializedProduct } from "@/types/products";

interface FormOption {
  id: string;
  name: string;
}

interface SupplierOption {
  id: string;
  companyName: string;
  logoUrl?: string | null;
  logoThumbnailUrl?: string | null;
}

interface ProductFormLabels {
  name: string;
  sku: string;
  barcode: string;
  category: string;
  supplier: string;
  supplierNone: string;
  location: string;
  unit: string;
  purchasePrice: string;
  sellingPrice: string;
  minimumStock: string;
  reorderQuantity: string;
  preferredSupplier: string;
  currentStock: string;
  submitCreate: string;
  submitUpdate: string;
  cancel: string;
  sectionBasic: string;
  sectionPricing: string;
  sectionStock: string;
  selectPlaceholder: string;
  successCreate: string;
  successUpdate: string;
  errorGeneric: string;
}

interface ProductFormProps {
  mode: "create" | "edit";
  product?: SerializedProduct;
  initialBarcode?: string;
  categories: FormOption[];
  suppliers: SupplierOption[];
  locations: FormOption[];
  labels: ProductFormLabels;
  validationMessages: ProductValidationMessages;
}

export function ProductForm({
  mode,
  product,
  initialBarcode,
  categories,
  suppliers,
  locations,
  labels,
  validationMessages,
}: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const schema = buildProductFormSchema(validationMessages);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name ?? "",
      sku: product?.sku ?? "",
      barcode: product?.barcode ?? initialBarcode ?? "",
      categoryId: product?.categoryId ?? "",
      supplierId: product?.supplierId ?? suppliers[0]?.id ?? "",
      locationId: product?.locationId ?? "",
      unit: product?.unit ?? "",
      purchasePrice: product?.purchasePrice ?? 0,
      sellingPrice: product?.sellingPrice ?? 0,
      minimumStock: product?.minimumStock ?? 0,
      reorderQuantity: product?.reorderQuantity ?? 0,
      preferredSupplierId: product?.preferredSupplierId ?? "",
      currentStock: product?.currentStock ?? 0,
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = form;

  const onSubmit = (values: ProductFormValues) => {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createProductAction(values)
          : await updateProductAction(product!.id, values);

      if (result.success) {
        toast.success(
          mode === "create" ? labels.successCreate : labels.successUpdate,
        );
        router.push(
          mode === "create" && result.data?.id
            ? `/dashboard/products/${result.data.id}`
            : `/dashboard/products/${product!.id}`,
        );
        router.refresh();
        return;
      }

      toast.error(result.error || labels.errorGeneric);

      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          setError(field as keyof ProductFormValues, { message });
        }
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-lg font-medium">{labels.sectionBasic}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">{labels.name}</Label>
            <Input id="name" {...register("name")} aria-invalid={!!errors.name} />
            {errors.name ? (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sku">{labels.sku}</Label>
            <Input id="sku" {...register("sku")} aria-invalid={!!errors.sku} />
            {errors.sku ? (
              <p className="text-sm text-destructive">{errors.sku.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="barcode">{labels.barcode}</Label>
            <Input
              id="barcode"
              {...register("barcode")}
              aria-invalid={!!errors.barcode}
            />
            {errors.barcode ? (
              <p className="text-sm text-destructive">{errors.barcode.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>{labels.category}</Label>
            <Select
              value={watch("categoryId")}
              onValueChange={(value) =>
                setValue("categoryId", value, { shouldValidate: true })
              }
            >
              <SelectTrigger aria-invalid={!!errors.categoryId}>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId ? (
              <p className="text-sm text-destructive">
                {errors.categoryId.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>{labels.supplier}</Label>
            <Select
              value={watch("supplierId")}
              onValueChange={(value) =>
                setValue("supplierId", value, { shouldValidate: true })
              }
            >
              <SelectTrigger aria-invalid={!!errors.supplierId}>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.supplierId ? (
              <p className="text-sm text-destructive">{errors.supplierId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>{labels.location}</Label>
            <Select
              value={watch("locationId")}
              onValueChange={(value) =>
                setValue("locationId", value, { shouldValidate: true })
              }
            >
              <SelectTrigger aria-invalid={!!errors.locationId}>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.locationId ? (
              <p className="text-sm text-destructive">
                {errors.locationId.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="unit">{labels.unit}</Label>
            <Input id="unit" {...register("unit")} aria-invalid={!!errors.unit} />
            {errors.unit ? (
              <p className="text-sm text-destructive">{errors.unit.message}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">{labels.sectionPricing}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="purchasePrice">{labels.purchasePrice}</Label>
            <Input
              id="purchasePrice"
              type="number"
              step="0.01"
              min="0"
              {...register("purchasePrice", { valueAsNumber: true })}
              aria-invalid={!!errors.purchasePrice}
            />
            {errors.purchasePrice ? (
              <p className="text-sm text-destructive">
                {errors.purchasePrice.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sellingPrice">{labels.sellingPrice}</Label>
            <Input
              id="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              {...register("sellingPrice", { valueAsNumber: true })}
              aria-invalid={!!errors.sellingPrice}
            />
            {errors.sellingPrice ? (
              <p className="text-sm text-destructive">
                {errors.sellingPrice.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">{labels.sectionStock}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="minimumStock">{labels.minimumStock}</Label>
            <Input
              id="minimumStock"
              type="number"
              step="0.001"
              min="0"
              {...register("minimumStock", { valueAsNumber: true })}
              aria-invalid={!!errors.minimumStock}
            />
            {errors.minimumStock ? (
              <p className="text-sm text-destructive">
                {errors.minimumStock.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reorderQuantity">{labels.reorderQuantity}</Label>
            <Input
              id="reorderQuantity"
              type="number"
              step="0.001"
              min="0"
              {...register("reorderQuantity", { valueAsNumber: true })}
              aria-invalid={!!errors.reorderQuantity}
            />
            {errors.reorderQuantity ? (
              <p className="text-sm text-destructive">
                {errors.reorderQuantity.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="preferredSupplierId">{labels.preferredSupplier}</Label>
            <Select
              value={watch("preferredSupplierId") || "none"}
              onValueChange={(v) =>
                setValue("preferredSupplierId", v === "none" ? "" : v)
              }
            >
              <SelectTrigger id="preferredSupplierId">
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{labels.supplierNone}</SelectItem>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currentStock">{labels.currentStock}</Label>
            <Input
              id="currentStock"
              type="number"
              step="0.001"
              min="0"
              {...register("currentStock", { valueAsNumber: true })}
              aria-invalid={!!errors.currentStock}
            />
            {errors.currentStock ? (
              <p className="text-sm text-destructive">
                {errors.currentStock.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isPending}>
          {mode === "create" ? labels.submitCreate : labels.submitUpdate}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => router.back()}
        >
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
