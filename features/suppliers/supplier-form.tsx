"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  createSupplierAction,
  updateSupplierAction,
  uploadSupplierLogoAction,
} from "@/actions/suppliers";
import { SupplierAvatar } from "@/components/supplier-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildSupplierFormSchema,
  type SupplierFormValues,
  type SupplierValidationMessages,
} from "@/lib/validations/supplier";
import type { SerializedSupplier } from "@/types/suppliers";

interface SupplierFormLabels {
  sectionBasic: string;
  sectionContact: string;
  sectionAddress: string;
  sectionCommercial: string;
  companyName: string;
  logo: string;
  logoHint: string;
  contactName: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  vatNumber: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  paymentTerms: string;
  currency: string;
  notes: string;
  isActive: string;
  submitCreate: string;
  submitUpdate: string;
  cancel: string;
  successCreate: string;
  successUpdate: string;
  errorGeneric: string;
}

interface SupplierFormProps {
  mode: "create" | "edit";
  supplier?: SerializedSupplier;
  labels: SupplierFormLabels;
  validationMessages: SupplierValidationMessages;
}

export function SupplierForm({
  mode,
  supplier,
  labels,
  validationMessages,
}: SupplierFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [logoPreview, setLogoPreview] = useState<{
    logoUrl?: string | null;
    logoThumbnailUrl?: string | null;
  }>({
    logoUrl: supplier?.logoUrl,
    logoThumbnailUrl: supplier?.logoThumbnailUrl,
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingFileRef = useRef<File | null>(null);
  const schema = buildSupplierFormSchema(validationMessages);

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      companyName: supplier?.companyName ?? "",
      contactName: supplier?.contactName ?? "",
      email: supplier?.email ?? "",
      phone: supplier?.phone ?? "",
      mobile: supplier?.mobile ?? "",
      website: supplier?.website ?? "",
      vatNumber: supplier?.vatNumber ?? "",
      address: supplier?.address ?? "",
      city: supplier?.city ?? "",
      postalCode: supplier?.postalCode ?? "",
      country: supplier?.country ?? "Croatia",
      paymentTerms: supplier?.paymentTerms ?? "",
      currency: supplier?.currency ?? "EUR",
      notes: supplier?.notes ?? "",
      isActive: supplier?.isActive ?? true,
      logoUrl: supplier?.logoUrl,
      logoThumbnailUrl: supplier?.logoThumbnailUrl,
    },
  });

  const { register, handleSubmit, watch, setValue, formState: { errors } } = form;
  const companyName = watch("companyName");

  const onFileSelect = (file: File) => {
    pendingFileRef.current = file;
    setLogoPreview({
      logoUrl: URL.createObjectURL(file),
      logoThumbnailUrl: URL.createObjectURL(file),
    });
  };

  const onSubmit = (values: SupplierFormValues) => {
    startTransition(async () => {
      const payload = {
        ...values,
        logoUrl: logoPreview.logoUrl ?? values.logoUrl,
        logoThumbnailUrl: logoPreview.logoThumbnailUrl ?? values.logoThumbnailUrl,
      };

      const result =
        mode === "create"
          ? await createSupplierAction(payload)
          : await updateSupplierAction(supplier!.id, payload);

      if (!result.success) {
        toast.error(result.error ?? labels.errorGeneric);
        return;
      }

      const supplierId = mode === "create" ? result.data!.id : supplier!.id;

      if (pendingFileRef.current) {
        const fd = new FormData();
        fd.append("file", pendingFileRef.current);
        const upload = await uploadSupplierLogoAction(supplierId, fd);
        if (!upload.success) {
          toast.error(!upload.success ? upload.error : labels.errorGeneric);
        }
      }

      toast.success(mode === "create" ? labels.successCreate : labels.successUpdate);
      router.push(`/dashboard/suppliers/${supplierId}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader><CardTitle>{labels.sectionBasic}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>{labels.companyName}</Label>
            <Input {...register("companyName")} />
            {errors.companyName && (
              <p className="text-sm text-destructive">{errors.companyName.message}</p>
            )}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>{labels.logo}</Label>
            <div className="flex items-center gap-4">
              <SupplierAvatar
                companyName={companyName || "Supplier"}
                logoUrl={logoPreview.logoUrl}
                logoThumbnailUrl={logoPreview.logoThumbnailUrl}
                size="lg"
              />
              <div>
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="size-4" />{labels.logo}
                </Button>
                <p className="mt-1 text-xs text-muted-foreground">{labels.logoHint}</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onFileSelect(file);
                  }}
                />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={watch("isActive")}
              onChange={(e) => setValue("isActive", e.target.checked)}
              className="size-4 rounded border"
            />
            <Label htmlFor="isActive">{labels.isActive}</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{labels.sectionContact}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>{labels.contactName}</Label><Input {...register("contactName")} /></div>
          <div className="space-y-2"><Label>{labels.email}</Label><Input type="email" {...register("email")} /></div>
          <div className="space-y-2"><Label>{labels.phone}</Label><Input {...register("phone")} /></div>
          <div className="space-y-2"><Label>{labels.mobile}</Label><Input {...register("mobile")} /></div>
          <div className="space-y-2 sm:col-span-2"><Label>{labels.website}</Label><Input {...register("website")} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{labels.sectionAddress}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2"><Label>{labels.address}</Label><Input {...register("address")} /></div>
          <div className="space-y-2"><Label>{labels.city}</Label><Input {...register("city")} /></div>
          <div className="space-y-2"><Label>{labels.postalCode}</Label><Input {...register("postalCode")} /></div>
          <div className="space-y-2"><Label>{labels.country}</Label><Input {...register("country")} /></div>
          <div className="space-y-2"><Label>{labels.vatNumber}</Label><Input {...register("vatNumber")} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{labels.sectionCommercial}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>{labels.paymentTerms}</Label><Input {...register("paymentTerms")} /></div>
          <div className="space-y-2"><Label>{labels.currency}</Label><Input {...register("currency")} maxLength={3} /></div>
          <div className="space-y-2 sm:col-span-2"><Label>{labels.notes}</Label><Textarea rows={3} {...register("notes")} /></div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isPending}>
          {labels.cancel}
        </Button>
        <Button type="submit" disabled={isPending}>
          {mode === "create" ? labels.submitCreate : labels.submitUpdate}
        </Button>
      </div>
    </form>
  );
}
