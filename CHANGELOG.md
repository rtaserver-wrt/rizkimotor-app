# Changelog

Semua perubahan penting pada **Rizki Motor POS** didokumentasikan di berkas ini.
Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/lang/id/).

## [Unreleased]

## [0.1.1] - 2026-12-03

### Diperbaiki

- Ikon aplikasi dan installer disegarkan dari logo Rizki Motor sehingga tidak lagi memakai ikon bawaan Tauri.
- Ikon NSIS installer dan uninstaller kini memakai `icons/icon.ico` milik aplikasi.
- Versi dinaikkan agar Windows memperbarui cache ikon dan shortcut setelah pemasangan ulang.

## [0.1.0] - 2026-12-03

### Ditambahkan

- Login dengan peran **Owner**, **Admin**, dan **Pegawai**. Menu dan aksi menyesuaikan peran; sesi tersimpan sehingga tidak perlu login ulang setiap membuka aplikasi.
- Dashboard berisi ringkasan pendapatan, grafik penjualan 7 hari, stok menipis, produk terlaris, dan transaksi terakhir.
- POS/Kasir: pencarian nama atau kode, filter kategori, harga normal dan reseller, item manual, diskon, pembayaran tunai/QRIS/transfer/kartu, serta utang pelanggan.
- Produk: CRUD, gambar produk, stok minimum, penyesuaian stok, riwayat pergerakan stok, dan kode otomatis `RM-0001` bila SKU dikosongkan.
- Kategori dua tingkat (kategori dan sub-kategori) beserta jumlah produk.
- Cetak barcode Code128 dan label barcode, dengan opsi harga normal dan/atau kode harga normal/reseller (A=0 sampai J=9; deretan nol disingkat, misalnya 100000 menjadi BA5).
- Transaksi: filter tanggal dan pencarian, detail struk, serta cetak ulang.
- Pelanggan dan utang piutang: pembayaran sebagian, status lunas, dan total outstanding.
- Pengguna: tambah, edit, reset password, foto profil, serta aktif/nonaktifkan akun.
- Laporan penjualan untuk Owner dan Admin dengan periode **mingguan**, **bulanan**, **tahunan**, atau **rentang tanggal kustom**.
- Ringkasan laporan: omzet, item terjual, rata-rata transaksi, diskon, metode pembayaran, produk terlaris, grafik tren, dan daftar transaksi.
- **Ekspor CSV** seluruh transaksi pada periode terpilih. Berkas memakai UTF-8 dengan BOM dan pemisah `;` agar langsung terbaca di Excel Indonesia.
- **Cetak laporan A4** atau simpan sebagai PDF, lengkap dengan header toko, ringkasan, metode pembayaran, produk terlaris, dan tabel transaksi.
- Pengaturan toko, logo pada struk, printer thermal, lebar kertas 58/80 mm, cetak otomatis, dan ganti password.
- Dukungan printer jaringan **IP:9100** di Windows, macOS, dan Linux.
- Build rilis untuk **Windows x64**, **macOS universal (Apple Silicon + Intel)**, dan **Linux x64** dalam bentuk NSIS, MSI, portable EXE, DMG, AppImage, DEB, dan RPM.
- CI GitHub Actions: pemeriksaan tipe dan build frontend di Node 22 & 24, serta clippy dan test Rust di Windows.
- Workflow rilis otomatis dari tag `v*`, lengkap dengan changelog, checksum SHA-256, dan catatan pemasangan.
- Konfigurasi Dependabot untuk npm, Cargo, dan GitHub Actions.

### Diubah

- Seluruh antarmuka menggunakan bahasa Indonesia dengan mode terang dan gelap.
- Penyimpanan data menggunakan SQLite di folder data aplikasi sesuai platform.
- Build rilis tidak memakai code signing (unsigned) agar dapat dibagikan tanpa sertifikat.

### Diperbaiki

- Peringatan clippy pada modul autentikasi, produk, printer, dan pengaturan agar CI tetap hijau.
- Konfigurasi Dependabot yang sebelumnya tidak memiliki ecosystem valid.

### Keamanan

- Password disimpan sebagai hash Argon2.
- Reset riwayat penjualan hanya untuk Owner, wajib mengetik `RESET`, dan ditolak selama masih ada utang belum lunas.
- Reset hanya menghapus data penjualan dan utang; produk, stok, pelanggan, pengguna, dan pengaturan tetap utuh.
