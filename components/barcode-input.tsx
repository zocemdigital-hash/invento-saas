"use client";

import { forwardRef, useImperativeHandle } from "react";
import { Barcode } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useBarcodeScanner,
  type UseBarcodeScannerOptions,
} from "@/hooks/use-barcode-scanner";
import type { BarcodeLookupProduct } from "@/lib/barcode/find-product";
import { cn } from "@/lib/utils";

export interface BarcodeInputHandle {
  focus: () => void;
  clear: () => void;
}

interface BarcodeInputProps<T extends BarcodeLookupProduct>
  extends UseBarcodeScannerOptions<T> {
  label: string;
  placeholder: string;
  className?: string;
  inputClassName?: string;
}

function BarcodeInputInner<T extends BarcodeLookupProduct>(
  {
    label,
    placeholder,
    products,
    onMatch,
    onUnknown,
    autoFocus = false,
    disabled = false,
    className,
    inputClassName,
  }: BarcodeInputProps<T>,
  ref: React.ForwardedRef<BarcodeInputHandle>,
) {
  const scanner = useBarcodeScanner({
    products,
    onMatch,
    onUnknown,
    autoFocus,
    disabled,
  });

  useImperativeHandle(ref, () => ({
    focus: scanner.focus,
    clear: scanner.clear,
  }));

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor="barcode-scanner-input">{label}</Label>
      <div className="relative max-w-md">
        <Input
          id="barcode-scanner-input"
          ref={scanner.inputRef}
          value={scanner.value}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode="text"
          className={cn("pr-9", inputClassName)}
          onChange={(event) => scanner.setValue(event.target.value)}
          onKeyDown={scanner.handleKeyDown}
        />
        <Barcode
          className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      </div>
    </div>
  );
}

export const BarcodeInput = forwardRef(BarcodeInputInner) as <
  T extends BarcodeLookupProduct,
>(
  props: BarcodeInputProps<T> & { ref?: React.ForwardedRef<BarcodeInputHandle> },
) => ReturnType<typeof BarcodeInputInner>;
