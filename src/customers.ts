import { invoke } from "@tauri-apps/api/core";

export type Customer = {
  id: number;
  name: string;
  phone: string | null;
  address: string;
  note: string;
  active: boolean;
  totalDebt: number;
  unpaidDebtCount: number;
  transactionCount: number;
};

export type CustomerInput = {
  name: string;
  phone?: string | null;
  address: string;
  note: string;
  active: boolean;
};

export const customersApi = {
  list: (search = "") =>
    invoke<Customer[]>("list_customers", { search: search || null }),
  create: (input: CustomerInput) => invoke<Customer>("create_customer", { input }),
  update: (id: number, input: CustomerInput) =>
    invoke<Customer>("update_customer", { id, input }),
  deactivate: (id: number) => invoke<void>("deactivate_customer", { id }),
};