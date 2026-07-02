"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";

import { updateProductBarcodeAction } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  generateEAN13,
  normalizeBarcodeValue,
  renderBarcodeDataUrl,
  type BarcodeFormat,
} from "@/lib/barcode/scanner-utils";
import { openLabelPrintWindow } from "@/lib/barcode/label-print";
import type { BarcodeLabelSize } from "@/types/audit";

interface ProductBarcodePanelLabels {
  title: string;
  format: string;
  generate: string;
  preview: string;
  download: string;
  printLabels: string;
  labelSize: string;
  a4: string;
  thermal: string;
  showName: string;
  showSku: string;
  showBarcode: string;
  showPrice: string;
  saved: string;
  saveBarcode: string;
  error: string;
  formats: Record<BarcodeFormat, string>;
}

interface ProductBarcodePanelProps {
  productId: string;
  productName: string;
  sku: string | null;
  barcode: string | null;
  sellingPrice: number;
  labels: ProductBarcodePanelLabels;
}

export function ProductBarcodePanel({
  productId,
  productName,
  sku,
  barcode: initialBarcode,
  sellingPrice,
  labels,
}: ProductBarcodePanelProps) {
  const [format, setFormat] = useState<BarcodeFormat>("CODE128");
  const [barcodeValue, setBarcodeValue] = useState(
    initialBarcode ?? generateEAN13(productId),
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [labelSize, setLabelSize] = useState<BarcodeLabelSize>("A4");
  const [showName, setShowName] = useState(true);
  const [showSku, setShowSku] = useState(true);
  const [showBarcodeText, setShowBarcodeText] = useState(true);
  const [showPrice, setShowPrice] = useState(false);
  const [isPending, startTransition] = useTransition();

  const refreshPreview = useCallback(async () => {
    const normalized = normalizeBarcodeValue(barcodeValue, format);
    const url = await renderBarcodeDataUrl(normalized, format);
    setPreviewUrl(url);
  }, [barcodeValue, format]);

  useEffect(() => {
    void refreshPreview();
  }, [refreshPreview]);

  const generateBarcode = () => {
    const next =
      format === "EAN13"
        ? generateEAN13(Date.now().toString())
        : format === "QRCODE"
          ? `PRD:${productId}:${Date.now()}`
          : `PRD-${sku ?? productId.slice(0, 8)}`;
    setBarcodeValue(next);
  };

  const saveBarcode = () =>
    startTransition(async () => {
      const result = await updateProductBarcodeAction(productId, barcodeValue);
      if (!result.success) {
        toast.error(labels.error);
        return;
      }
      toast.success(labels.saved);
    });

  const downloadPng = () => {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `${productName.replace(/\s+/g, "-")}-barcode.png`;
    a.click();
  };

  const printLabels = () => {
    if (!previewUrl) return;
    openLabelPrintWindow({
      productName,
      sku,
      barcode: barcodeValue,
      price: showPrice ? sellingPrice : null,
      imageUrl: previewUrl,
      labelSize,
      showName,
      showSku,
      showBarcode: showBarcodeText,
      showPrice,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{labels.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{labels.format}</Label>
            <Select
              value={format}
              onValueChange={(v) => setFormat(v as BarcodeFormat)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(labels.formats) as BarcodeFormat[]).map((f) => (
                  <SelectItem key={f} value={f}>
                    {labels.formats[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{labels.labelSize}</Label>
            <Select
              value={labelSize}
              onValueChange={(v) => setLabelSize(v as BarcodeLabelSize)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="A4">{labels.a4}</SelectItem>
                <SelectItem value="THERMAL">{labels.thermal}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={generateBarcode}>
            {labels.generate}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={saveBarcode}
            disabled={isPending}
          >
            {labels.saveBarcode}
          </Button>
        </div>

        {previewUrl ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">{labels.preview}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={labels.preview}
              className="max-h-40 object-contain"
            />
            <code className="text-xs">{barcodeValue}</code>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showName}
              onChange={(e) => setShowName(e.target.checked)}
              className="size-4 rounded border"
            />
            {labels.showName}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showSku}
              onChange={(e) => setShowSku(e.target.checked)}
              className="size-4 rounded border"
            />
            {labels.showSku}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showBarcodeText}
              onChange={(e) => setShowBarcodeText(e.target.checked)}
              className="size-4 rounded border"
            />
            {labels.showBarcode}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showPrice}
              onChange={(e) => setShowPrice(e.target.checked)}
              className="size-4 rounded border"
            />
            {labels.showPrice}
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={downloadPng}>
            <Download className="size-4" />
            {labels.download}
          </Button>
          <Button type="button" variant="outline" onClick={printLabels}>
            <Printer className="size-4" />
            {labels.printLabels}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
