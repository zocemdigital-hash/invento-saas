"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CameraScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScan: (code: string) => void;
  labels: {
    title: string;
    hint: string;
    close: string;
  };
}

export function CameraScannerDialog({
  open,
  onOpenChange,
  onScan,
  labels,
}: CameraScannerDialogProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function start() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode("barcode-scanner-region");
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decoded) => {
            if (cancelled) return;
            onScan(decoded);
            onOpenChange(false);
          },
          () => {},
        );
      } catch {
        setError("Camera unavailable");
      }
    }

    start();

    return () => {
      cancelled = true;
      scannerRef.current?.stop().catch(() => {});
      scannerRef.current = null;
    };
  }, [open, onScan, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="size-5" />
            {labels.title}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{labels.hint}</p>
        <div
          id="barcode-scanner-region"
          ref={containerRef}
          className="overflow-hidden rounded-lg border bg-black min-h-[240px]"
        />
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : null}
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          <X className="size-4" />
          {labels.close}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
