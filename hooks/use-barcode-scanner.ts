"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import {
  findProductByBarcode,
  normalizeScannedBarcode,
  type BarcodeLookupProduct,
} from "@/lib/barcode/find-product";
import {
  playScanErrorSound,
  playScanSuccessSound,
} from "@/lib/barcode/scanner-utils";

export interface UseBarcodeScannerOptions<T extends BarcodeLookupProduct> {
  products: T[];
  onMatch: (product: T, barcode: string) => void;
  onUnknown?: (barcode: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
}

export function useBarcodeScanner<T extends BarcodeLookupProduct>({
  products,
  onMatch,
  onUnknown,
  autoFocus = false,
  disabled = false,
}: UseBarcodeScannerOptions<T>) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const focus = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const clear = useCallback(() => {
    setValue("");
    inputRef.current?.focus();
  }, []);

  const processScan = useCallback(
    (raw: string) => {
      const barcode = normalizeScannedBarcode(raw);
      if (!barcode) return;

      const match = findProductByBarcode(products, barcode);
      if (match) {
        playScanSuccessSound();
        onMatch(match, barcode);
        setValue("");
        inputRef.current?.focus();
        return;
      }

      playScanErrorSound();
      onUnknown?.(barcode);
      inputRef.current?.focus();
    },
    [products, onMatch, onUnknown],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        processScan(value);
      }
      if (event.key === "Escape") {
        event.preventDefault();
        clear();
      }
    },
    [value, processScan, clear],
  );

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, [autoFocus, disabled]);

  return {
    value,
    setValue,
    inputRef,
    focus,
    clear,
    processScan,
    handleKeyDown,
  };
}
