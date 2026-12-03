# Rizki Motor POS

Aplikasi point of sale (POS) desktop untuk toko sparepart motor, dibangun dengan Tauri 2, React 19, TypeScript, dan SQLite. Tampilan berbahasa Indonesia dengan mode terang dan gelap, berjalan di Windows 10/11.

## Fitur

- Login dengan peran **Owner**, **Admin**, dan **Pegawai**; menu menyesuaikan peran. Sesi tersimpan sehingga tidak perlu login ulang setiap membuka aplikasi.
- Dashboard: ringkasan pendapatan, grafik penjualan 7 hari, stok menipis, produk terlaris, dan transaksi terakhir.
- POS/Kasir: pencarian nama/kode, filter kategori, harga normal & reseller, item manual, diskon, pembayaran tunai/QRIS/transfer/kartu, serta utang pelanggan.
- Produk: CRUD, gambar, stok minimum, penyesuaian stok, riwayat pergerakan stok, dan kode otomatis `RM-0001` bila SKU dikosongkan.
- Kategori dua tingkat (kategori & sub-kategori) beserta jumlah produk.
- Cetak barcode Code128 dan label barcode; opsi cetak harga normal (Rp) dan/atau kode harga normal/reseller (A=0 sampai J=9; deretan nol disingkat, mis. 100000 menjadi BA5).
- Transaksi: filter tanggal/pencarian, detail struk, cetak ulang.
- Laporan penjualan (Owner & Admin): periode mingguan, bulanan, tahunan, atau rentang tanggal kustom; ringkasan omzet, item terjual, rata-rata transaksi, diskon, metode pembayaran, produk terlaris, grafik tren, dan daftar transaksi.
  - **Ekspor CSV** seluruh transaksi periode terpilih ke `Documents\Rizki Motor\Laporan` (UTF-8, pemisah `;` agar langsung terbaca di Excel Indonesia).
  - **Cetak laporan** dalam format A4 atau simpan sebagai PDF.
- Reset riwayat penjualan (khusus Owner, menu Pengaturan): wajib mengetik `RESET` dan ditolak selama masih ada utang belum lunas. Reset hanya menghapus transaksi, rincian item, dan catatan utang; stok, produk, pelanggan, pengguna, dan pengaturan tetap utuh.
- Pelanggan dan utang piutang: pembayaran sebagian, status lunas, total outstanding.
- Pengguna: tambah, edit, reset password, foto profil, aktif/nonaktifkan akun.
- Pengaturan toko, logo toko pada struk, printer thermal (Windows spooler atau jaringan IP:9100), lebar kertas 58/80 mm, cetak otomatis, dan ganti password.

## Hak akses

| Modul | Owner | Admin | Pegawai |
| --- | :---: | :---: | :---: |
| Dashboard, POS/Kasir, Transaksi | ✅ | ✅ | ✅ |
| Laporan penjualan | ✅ | ✅ | — |
| Produk, Kategori, Cetak Barcode | ✅ | ✅ | — |
| Pelanggan, Utang Piutang | ✅ | ✅ | — |
| Pengguna | ✅ | — | — |
| Pengaturan | ✅ | ✅ | ✅ (ganti password saja) |
| Reset riwayat penjualan | ✅ | — | — |

## Menjalankan

Prasyarat: Node.js 20+ , Rust stable (edition 2024, rustc 1.85+), dan WebView2 (Windows 10/11).

```bash
npm install
npm run tauri dev
```

Build installer Windows:

```bash
npm run tauri build
```

Hasil build ada di `src-tauri/target/release/bundle/` (MSI dan NSIS).

## Pengujian

```bash
npx tsc --noEmit                                       # pemeriksaan tipe frontend
cargo test --manifest-path src-tauri/Cargo.toml        # unit test backend
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

CI GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) menjalankan pemeriksaan tipe dan build frontend di Node 20 & 22, serta format, clippy, dan test Rust di Windows.

## Struktur proyek

```
src/                    Antarmuka React
  pages/                Halaman: DashboardHome, POS, Transaksi, Laporan, dll.
  auth.ts, sales.ts     Tipe, API, dan aturan hak akses
  reports.ts            Periode laporan, CSV, dan cetak A4
  devMock.ts            Data tiruan saat `npm run dev` di browser
src-tauri/
  src/*.rs              Perintah Tauri (auth, products, sales, debts, reports, printer, settings)
  migrations dibangun di masing-masing modul via `init_schema`
.github/                Workflow CI dan konfigurasi Dependabot
```

## Penyimpanan data

Database SQLite tersimpan di `%APPDATA%\com.rizkimotor.app\rizkimotor.db` dan tidak terhapus saat aplikasi diperbarui. Cadangkan file tersebut secara berkala, terutama sebelum melakukan reset riwayat penjualan.

Laporan CSV disimpan di `%USERPROFILE%\Documents\Rizki Motor\Laporan`, dengan cadangan di `%APPDATA%\com.rizkimotor.app\Laporan` bila folder Dokumen tidak dapat ditulis.

## Teknologi

- Tauri 2 + Rust (rusqlite bundled, argon2 untuk hash password)
- React 19 + TypeScript + Vite
- Cetak thermal via Windows spooler RAW atau TCP printer jaringan
- GitHub Actions CI dengan Dependabot untuk npm, Cargo, dan actions
