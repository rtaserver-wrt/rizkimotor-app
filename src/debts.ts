import { invoke } from "@tauri-apps/api/core";

export type DebtStatus = "UNPAID" | "PARTIAL" | "PAID";

export type DebtItem = {
  name: string;
  code: string;
  qty: number;
  price: number;
  lineTotal: number;
};

export type Debt = {
  id: number;
  transactionId: number;
  invoice: string;
  customerId: number;
  customerName: string;
  customerPhone: string | null;
  amount: number;
  paid: number;
  status: DebtStatus;
  dueDate: string | null;
  createdAt: string;
  transactionTotal: number;
  transactionPaid: number;
  items: DebtItem[];
};

export type DebtSummary = {
  outstanding: number;
  unpaidCount: number;
  partialCount: number;
  paidCount: number;
};

export const DEBT_STATUS_LABEL: Record<DebtStatus, string> = {
  UNPAID: "Belum Bayar",
  PARTIAL: "Dibayar Sebagian",
  PAID: "Lunas",
};

export const debtsApi = {
  list: (status?: DebtStatus | null, search = "") =>
    invoke<Debt[]>("list_debts", { status: status ?? null, search: search || null }),
  summary: () => invoke<DebtSummary>("debt_summary"),
  pay: (id: number, amount: number) => invoke<Debt>("pay_debt", { id, amount }),
  printReceipt: (id: number) => invoke<void>("print_debt_receipt", { id }),
};