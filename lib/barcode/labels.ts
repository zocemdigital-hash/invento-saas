import type { createTranslator } from "@/lib/i18n/translator";

export function getBarcodeSearchLabels(
  t: ReturnType<typeof createTranslator>,
) {
  return {
    searchProduct: t("barcode.searchProduct"),
    selectPlaceholder: t("barcode.selectPlaceholder"),
    barcodeHint: t("barcode.barcodeHint"),
    cameraScan: t("barcode.cameraScan"),
    cameraTitle: t("barcode.cameraTitle"),
    cameraHint: t("barcode.cameraHint"),
    close: t("common.cancel"),
    notFoundTitle: t("barcode.notFoundTitle"),
    notFoundDescription: t("barcode.notFoundDescription"),
    createProduct: t("barcode.createProduct"),
    scanAgain: t("barcode.scanAgain"),
  };
}
