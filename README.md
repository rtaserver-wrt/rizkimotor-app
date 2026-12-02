# Rizki Motor POS

Aplikasi point of sale (POS) desktop untuk toko sparepart motor, dibangun dengan Tauri 2, React 19, TypeScript, dan SQLite. Tampilan berbahasa Indonesia dengan mode terang dan gelap.

## Fitur

- Login dengan peran **Owner**, **Admin**, dan **Pegawai**; menu menyesuaikan peran.
- Dashboard: ringkasan pendapatan, grafik penjualan 7 hari, stok menipis, produk terlaris, dan transaksi terakhir.
- POS/Kasir: pencarian nama/kode, filter kategori, harga normal & reseller, item manual, diskon, pembayaran tunai/QRIS/transfer/kartu, serta utang pelanggan.
- Produk: CRUD, gambar, stok minimum, penyesuaian stok, riwayat pergerakan stok, dan kode otomatis `RM-0001` bila SKU dikosongkan.
- Kategori dua tingkat (kategori & sub-kategori) beserta jumlah produk.
- Cetak barcode Code128 dan label barcode; opsi cetak harga normal (Rp) dan/atau kode harga normal/reseller (A=0 sampai J=9; deretan nol disingkat, mis. 100000 menjadi BA5).
- Transaksi: filter tanggal/pencarian, detail struk, cetak ulang.
- Pelanggan dan utang piutang: pembayaran sebagian, status lunas, total outstanding.
- Pengguna: tambah, edit, reset password, aktif/nonaktifkan akun.
- Pengaturan toko, printer thermal (Windows spooler atau jaringan IP:9100), lebar kertas 58/80 mm, cetak otomatis, dan ganti password.

## Menjalankan

Prasyarat: Node.js 20+, Rust stable, dan WebView2 (Windows 10/11).

```bash
npm install
npm run tauri dev
```

Build installer Windows:

```bash
npm run tauri build
```

Hasil build ada di `src-tauri/target/release/bundle/` (MSI dan NSIS).

## Penyimpanan data

Database SQLite tersimpan di `%APPDATA%\com.rizkimotor.app\rizkimotor.db` dan tidak terhapus saat aplikasi diperbarui. Cadangkan file tersebut secara berkala.

## Teknologi

- Tauri 2 + Rust (rusqlite, argon2)
- React 19 + TypeScript + Vite
- Cetak thermal via Windows spooler RAW atau TCP printer jaringan
