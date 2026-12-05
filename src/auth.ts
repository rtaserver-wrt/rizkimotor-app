import { invoke } from "@tauri-apps/api/core";

export type Role = "owner" | "admin" | "pegawai";

export type AuthUser = {
  id: number;
  username: string;
  name: string;
  role: Role;
  active: boolean;
  /** Foto profil sebagai data URL. Kosong berarti memakai inisial. */
  avatar?: string | null;
};

export type AuthStatus = {
  needsSetup: boolean;
  requiresSync: boolean;
  user: AuthUser | null;
};

export type NewUser = {
  name: string;
  username: string;
  password: string;
  role: Exclude<Role, "owner">;
};

export type UpdateUser = {
  name: string;
  username: string;
  role: Role;
  password: string;
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  pegawai: "Pegawai",
};

export type ModuleKey =
  | "dashboard"
  | "kasir"
  | "produk"
  | "kategori"
  | "barcode"
  | "shopping"
  | "transaksi"
  | "laporan"
  | "pelanggan"
  | "utang"
  | "pengguna"
  | "pengaturan";

export type Module = {
  key: ModuleKey;
  label: string;
  icon: IconName;
  roles: Role[];
};

export type IconName =
  | "dashboard"
  | "cart"
  | "package"
  | "tag"
  | "barcode"
  | "shopping"
  | "receipt"
  | "users"
  | "customer"
  | "wallet"
  | "chart"
  | "settings";

// Hak akses per modul. Ubah daftar role di sini untuk mengatur menu tiap role.
export const MODULES: Module[] = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard", roles: ["owner", "admin"] },
  { key: "kasir", label: "POS / Kasir", icon: "cart", roles: ["owner", "admin", "pegawai"] },
  { key: "produk", label: "Produk", icon: "package", roles: ["owner", "admin"] },
  { key: "kategori", label: "Kategori", icon: "tag", roles: ["owner", "admin"] },
  { key: "barcode", label: "Cetak Barcode", icon: "barcode", roles: ["owner", "admin"] },
  { key: "shopping", label: "Daftar Belanja", icon: "shopping", roles: ["owner", "admin"] },
  { key: "transaksi", label: "Transaksi", icon: "receipt", roles: ["owner", "admin", "pegawai"] },
  { key: "laporan", label: "Laporan", icon: "chart", roles: ["owner", "admin"] },
  { key: "pelanggan", label: "Pelanggan", icon: "customer", roles: ["owner", "admin"] },
  { key: "utang", label: "Utang Piutang", icon: "wallet", roles: ["owner", "admin"] },
  { key: "pengguna", label: "Pengguna", icon: "users", roles: ["owner"] },
  { key: "pengaturan", label: "Pengaturan", icon: "settings", roles: ["owner", "admin"] },
];

export const modulesFor = (role: Role) => MODULES.filter((m) => m.roles.includes(role));

export const authApi = {
  status: () => invoke<AuthStatus>("auth_status"),
  setupOwner: (name: string, username: string, password: string) =>
    invoke<AuthUser>("setup_owner", { name, username, password }),
  login: (username: string, password: string, remember: boolean) =>
    invoke<AuthUser>("login", { username, password, remember }),
  updateMyAvatar: (avatar: string | null) =>
    invoke<AuthUser>("update_my_avatar", { avatar }),
  logout: () => invoke<void>("logout"),
  listUsers: () => invoke<AuthUser[]>("list_users"),
  createUser: (input: NewUser) => invoke<AuthUser>("create_user", { input }),
  updateUser: (id: number, input: UpdateUser) =>
    invoke<AuthUser>("update_user", { id, input }),
  setUserActive: (id: number, active: boolean) =>
    invoke<void>("set_user_active", { id, active }),
  changeMyPassword: (oldPassword: string, newPassword: string) =>
    invoke<void>("change_my_password", { oldPassword, newPassword }),
};