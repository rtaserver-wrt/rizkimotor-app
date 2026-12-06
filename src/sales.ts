import { invoke } from "@tauri-apps/api/core";

export type PaymentMethod = "tunai" | "transfer" | "qris" | "kartu" | "utang";

export type PriceType = "normal" | "reseller";

export const PRICE_LABEL: Record<PriceType, string> = {
  normal: "Normal",
  reseller: "Reseller",
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  tunai: "Tunai",
  transfer: "Transfer",
  qris: "QRIS",
  kartu: "Kartu",
  utang: "Utang",
};

export type CashierProduct = {
  id: number;
  code: string;
  name: string;
  secondName: string;
  categoryId: number | null;
  categoryName: string | null;
  parentCategoryName: string | null;
  description: string;
  image: string;
  sellPrice: number;
  resellerPrice: number | null;
  stock: number;
  minStock: number;
};

/// Satu baris keranjang. `productId` kosong berarti item manual.
export type CartLine = {
  productId?: number | null;
  name?: string;
  code?: string;
  price?: number;
  qty: number;
};

export type CheckoutInput = {
  items: CartLine[];
  discount: number;
  paid: number;
  method: PaymentMethod;
  customerId: number | null;
  note: string;
};

export type SaleDraftItem = {
  productId: number | null;
  code: string;
  name: string;
  price: number;
  qty: number;
  stock: number;
  reseller: boolean;
};

export type SaleDraftInput = {
  title: string;
  discount: number;
  items: SaleDraftItem[];
};

export type SaleDraft = {
  id: number;
  title: string;
  cashierName: string;
  discount: number;
  subtotal: number;
  total: number;
  itemCount: number;
  items: SaleDraftItem[];
  createdAt: string;
  updatedAt: string;
};

export type SaleItem = {
  productId: number;
  code: string;
  name: string;
  price: number;
  qty: number;
  lineTotal: number;
};

export type Sale = {
  id: number;
  invoice: string;
  cashierName: string;
  customerId: number | null;
  customerName: string | null;
  customerPhone: string | null;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  change: number;
  method: PaymentMethod;
  priceType: PriceType;
  note: string;
  createdAt: string;
  items: SaleItem[];
};

export type SaleSummary = {
  id: number;
  invoice: string;
  cashierName: string;
  customerName: string | null;
  total: number;
  method: PaymentMethod;
  priceType: PriceType;
  createdAt: string;
  itemCount: number;
};

export type TodaySummary = { count: number; total: number };

export type SaleFilter = { search?: string; from?: string; to?: string };

export const salesApi = {
  listCashierProducts: (search: string) =>
    invoke<CashierProduct[]>("list_cashier_products", { search }),
  checkout: (input: CheckoutInput) => invoke<Sale>("checkout", { input }),
  listDrafts: () => invoke<SaleDraft[]>("list_sale_drafts"),
  saveDraft: (input: SaleDraftInput) => invoke<SaleDraft>("save_sale_draft", { input }),
  deleteDraft: (id: number) => invoke<void>("delete_sale_draft", { id }),
  listSales: (filter: SaleFilter = {}) =>
    invoke<SaleSummary[]>("list_sales", {
      search: filter.search ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
    }),
  getSaleDetail: (id: number) => invoke<Sale>("get_sale_detail", { id }),
  todaySummary: () => invoke<TodaySummary>("today_summary"),
  dashboardStats: () => invoke<DashboardStats>("dashboard_stats"),
  printReceipt: (id: number) => invoke<void>("print_receipt", { saleId: id }),
};

export type LowStockItem = {
  id: number;
  code: string;
  name: string;
  stock: number;
  minStock: number;
  categoryName: string | null;
};

export type TopProduct = { name: string; qty: number; revenue: number };

export type DailyPoint = { date: string; revenue: number; count: number };

export type DashboardStats = {
  todayRevenue: number;
  todayCount: number;
  monthRevenue: number;
  monthCount: number;
  totalRevenue: number;
  totalTransactions: number;
  productCount: number;
  categoryCount: number;
  customerCount: number;
  lowStock: LowStockItem[];
  topProducts: TopProduct[];
  recent: SaleSummary[];
  daily: DailyPoint[];
};