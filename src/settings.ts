import { invoke } from "@tauri-apps/api/core";

export type PrinterMode = "windows" | "network";

export type PrinterInfo = {
  name: string;
  isDefault: boolean;
};

export type Settings = {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  receiptFooter: string;
  printerMode: PrinterMode;
  printerName: string;
  printerIp: string;
  printerPort: number;
  paperWidth: number;
  autoPrint: boolean;
  receiptLogo: boolean;
};

export const settingsApi = {
  get: () => invoke<Settings>("get_settings"),
  save: (settings: Settings) => invoke<Settings>("save_settings", { settings }),
  listPrinters: () => invoke<PrinterInfo[]>("list_printers"),
  testPrint: () => invoke<string>("test_print"),
};

export const PAPER_LABEL: Record<number, string> = {
  58: "58 mm (32 kolom)",
  80: "80 mm (48 kolom)",
};