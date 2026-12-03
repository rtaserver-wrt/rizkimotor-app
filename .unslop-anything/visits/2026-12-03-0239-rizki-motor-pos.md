# Rizki Motor POS — review 2026-12-03 02:39

Dr. Unslopovich's diagnosis
Verdict: A handsome tool cabinet with three drawers that quietly report zero when they jam.
Stack: Tauri 2 + React 19 + TypeScript, desktop Windows (min window 900×600), local SQLite
Reviewed: Dashboard, POS / Kasir, Produk, Transaksi, Pelanggan, Utang, Cetak Barcode, Pengaturan, login. Tasks: read today's sales and debt, ring up a sale, detect a thermal printer. Running dev build at 1280 light and dark, 1100, 900, 450 (200% proxy), 1920; plus source.
Score: 13/24 Admitted — Task path 3 · Truth 1 · Native fit 3 · States 2 · Access 2 · Specificity 2
Performance: Not profiled. Leads: no LIMIT or paging on list_products (src-tauri/src/products.rs:435) while Cetak Barcode renders a Barcode128 SVG per row; search swaps the table for a spinner on each query (CustomersPage.tsx:27-34, DebtsPage.tsx:22-32); dashboard refetches every stat on each mount; bundle 321 KB JS / 60 KB CSS.

## Critical
- src/pages/DashboardHome.tsx:35-38, 151-156 — a failed debt summary is swallowed and the tile states “Rp 0 / 0 catatan belum lunas”; reproduced by rejecting debt_summary. Owner reads zero receivables when the database is unavailable -> keep the last known value or show “Tidak dapat dimuat” with a retry, never a zero.
- src/pages/ProductsPage.tsx:112, 326-333 (same shape in CustomersPage.tsx:32, DebtsPage.tsx:30, TransactionsPage.tsx:26, BarcodePage.tsx:36, KasirPage.tsx:65/301) — a failed load falls through to the empty state; reproduced with list_products rejected and the screen said “Belum ada produk — Tambahkan sparepart pertama Anda”. A broken database looks like a new shop -> dedicated error state with retry; empty copy only when the query succeeded and returned nothing.
- src/pages/DashboardHome.tsx:66-71 — when dashboard_stats fails, the raw error sits above “Memuat ringkasan...” forever. No retry, no exit -> error panel with a “Coba lagi” action that calls both stats and debts.
- src/theme.css:899-902 — the selected printer row hard-codes #211205 text; in dark mode its background is rgba(249,122,31,0.14) over #17181d, measured 1.18:1. Verified in dark Pengaturan: “EPSON TM-T82” and its “Printer default Windows” line are unreadable -> use --text / --text-secondary for the row and keep #211205 only on the solid icon.

## Noticeable
- src/theme.css:32, 641-649 and src/App.css:162 — white on --primary #d8551b measures 4.01:1 on “Tambah Produk / Simpan Pengaturan”; the pressed “Normal” price button is 3.31:1, orange links 3.46-3.98:1, green “Reseller” 4.0:1, red “0” 2.59:1. The most-used controls are the least legible in light mode -> darken the text-bearing primary or use the dark-theme dark-on-orange treatment; introduce -deep variants for small status text.
- src/theme.css:452, 889, 1013; src/App.css:393, 479 — micro type runs at 0.56-0.66rem (8.96-10.56 px); the dashboard has 89 text nodes under 12 px and the printer badge and price-code labels sit at 9 px. On a shop monitor this is squint work -> floor labels at 0.7rem (11.2 px), 0.75rem for anything read repeatedly.
- src/pages/KasirPage.tsx:264, 597, 659; ProductsPage.tsx:286; CustomersPage.tsx:115; DebtsPage.tsx:110; TransactionsPage.tsx:77; BarcodePage.tsx:135 — eight fields lean on a placeholder or a neighbouring <span> that is not a <label> (the cashier amount field included) -> add aria-label or a real label; placeholder disappears the moment typing starts.
- src/pages/TransactionsPage.tsx:134 and BarcodePage.tsx:197 — rows open a detail dialog on click but are not focusable and show no affordance -> put a real button in the invoice/product cell (keep the row click as a convenience).
- src/ui.tsx:84-131 — the modal never traps Tab, never restores the opener, and does not lock the page behind it; only a form with autoFocus lands inside by luck -> focus the first control, loop Tab inside, restore on close, lock body scroll.
- src/pages/KasirPage.tsx:239-241 — with auto print on, a print failure is discarded (catch(() => undefined)); the cashier gets “Transaksi tersimpan” and walks away with no receipt -> surface a persistent warning with a retry.
- src-tauri/src/products.rs:205-263 with src/pages/*.tsx String(err) toasts — rusqlite text reaches the cashier verbatim (“UNIQUE constraint failed...”); the UI has no Indonesian mapping -> map known failures (duplicate code, locked DB, printer offline) to plain sentences.
- src/ui.tsx:63-66 — errors use the polite status toast and vanish after 4.2 s; checkout and print failures deserve longer -> role=alert / assertive for errors and keep them until dismissed.
- src/pages/AuthPages.tsx:19-46 — the login is a landing page: tracked-caps kicker, marketing headline, three check bullets, and a static “Siap melayani pelanggan” dot that checks nothing. Half of a 1100 px window is spent selling the app to the person already holding the password -> replace with a compact brand strip and keep the form the hero; drop the invented status.
- Cross-screen: 14 tracked-caps label rules (theme.css:238, 390, 707, 891, 972, 1013; App.css:218, 254, 393, 425, 465, 479, 615) plus an icon in a tinted square on every dashboard stat row (DashboardHome.tsx:132, 142, 152) — the tasteful generated look. Nothing here says spare parts except the copy -> cut micro-caps to one level (section labels), drop the three icon tiles, let the numbers and the orange rule do the work.

## Minor
- index.html:1-14 + src/ui.tsx:169-172 — no pre-paint theme script, so a dark-mode launch paints light first; add an inline data-theme set in <head>.
- src/pages/Dashboard.tsx:37 — refreshKey is declared and never changed; dead state.
- src/pages/ProductsPage.tsx:211 and friends use window.confirm; in WebView2 these are unthemed and Enter confirms -> an in-app confirm dialog with the destructive action last.
- No color-scheme on :root, so native date pickers and select popups stay light in dark mode.
- src/pages/TransactionsPage.tsx:26 and CustomersPage.tsx:27-34 — the loading state unmounts the table on each query, so results flicker and scroll position is lost; keep the table and dim it.

## Ask first
- Reworking the login screen removes a brand moment (AuthPages.tsx:19-46). Proposed: one narrow brand column, no bullets, no status dot.
- Lowering --primary for contrast touches the brand orange (theme.css:32). Proposed: keep #d8551b for surfaces, use #b0430f for text-bearing fills, or dark text on orange as in dark mode.
- Raising the micro type scale changes density across every screen. Proposed floor 0.7rem, which costs a little vertical room in tables and cards.

## Waived
- clickable-div on the sidebar backdrop (Dashboard.tsx:95) — it duplicates Escape and the close button, and has no content of its own.
- glow-shadow on the brand mark (theme.css:220) — part of the mark, not a decorative tell.
- hover-scale (1 px lift, theme.css:636) — a state cue on a button tile, not a card parade.
- reduced-motion (App.css:550) — theme.css:818 already neutralises every animation and transition under prefers-reduced-motion.

## Not checked
- Real Tauri window in WebView2 (reviewed the Vite dev build in Chromium), Windows display scaling, and the largest OS text setting.
- Physical printer output: no printers installed and the Windows Print Spooler is stopped; the detection success state was exercised with the dev mock, the failure state by rejecting the command.
- Screen reader pass (names and order checked from the accessibility tree only), and performance profiling.
- Phones: the app ships desktop only (minWidth 900); 450 px was used only as a 200% zoom proxy.

## Evidence notes
- DOM probe at 1280/1100/900/450/1920: no horizontal overflow, no clipped text, no unnamed controls outside the search fields; contrast totals 10-34 per screen.
- Simulated failures: list_products rejected -> empty state (Products); debt_summary rejected -> Rp 0 tile (Dashboard).
- Detector: 32 hits in 29 files — placeholder-label 8, clickable-div 5, tracked-caps-label 14, reduced-motion 1 (covered in theme.css), glow-shadow 1, hover-scale 1, status-dot 2.

---

# Treat — 2026-12-03 04:10

Direction (chart: `.unslop-anything/chart.md`): a counter tool that reads like a ledger and a price board. Keep the olive/orange plate identity; fix truthfulness, contrast, and keyboard reach before touching taste. No business logic, data flow, navigation, or dependencies changed.

## Fixed

Critical
- **Failed loads no longer masquerade as empty shops.** Every list screen (Produk, Pelanggan, Utang, Transaksi, Barcode, Kasir, Pengguna, Kategori, Pengaturan) now keeps `loadError` and renders `ErrorState` with a `Coba lagi` retry; toolbar counts show “—” while the query is failed. Verified by rejecting `list_products`: error card + retry, and retry restores 8 rows.
- **Dashboard truth.** `dashboard_stats` failure shows “Ringkasan gagal dimuat” with retry instead of an endless spinner; `debt_summary` failure shows “—” and “Data utang tidak dapat dimuat” instead of “Rp 0 / 0 catatan belum lunas”.
- **Printer row in dark mode** now uses `--text` / `--text-secondary` (was hard-coded #211205 at 1.18:1).
- **App startup failure** (`auth_status`) renders a branded card with the mapped message and a retry, not a bare red line.

Noticeable
- **Contrast:** light tokens darkened (primary #b0430f, red #b42318, green #0e6b4f, amber #8f5500, tertiary #6d6356); dark tertiary raised to #948d80; skip link now inverts with the theme; avatar gradient darkened for white initials. Measured 0 failures on all 10 screens in both themes (probe with transitions disabled — see note).
- **Micro type:** every font-size below 12 px raised to 0.75rem across App.css and theme.css. 0 text nodes under 12 px on every screen (the only exception is SVG barcode digits, which scale with the label).
- **Fields:** all placeholder-only inputs now have a label or `aria-label`; audit of every visible control finds 0 unnamed interactive elements on all 10 screens and in the product modal.
- **Rows:** invoice and product names are real buttons (`.row-link`) that open the same detail; row click stays as a mouse convenience.
- **Modal:** focus trap, initial focus, Escape, focus restore verified live (opener receives focus back), `html.modal-open` scroll lock.
- **Destructive confirms:** `window.confirm` replaced by `ConfirmDialog` on Produk, Kategori, Pengguna and Pelanggan; cancel is the initial focus, the destructive button is last. Confirmed live.
- **Print failure:** auto-print rejection now raises a persistent error toast with the mapped reason.
- **Raw errors:** `humanError()` maps UNIQUE / FOREIGN KEY / NOT NULL / locked DB / malformed DB / spooler / printer-not-found to Indonesian sentences, falls back to a generic line and drops technical dumps; wired through every page, auth, settings and the app shell.
- **Toasts:** errors use `role="alert"`, an alert icon and stay until dismissed; success/info still auto-dismiss at 4.2 s.
- **Login:** marketing aside, bullets, kicker and fake status dot removed. Single card with a brand strip (RM mark, name, “Point of Sale · Bengkel”) and the form as the hero.
- **Pre-paint theme:** inline script in `index.html` reads `rizkimotor.theme` (and the OS preference) before first paint.
- Dead `refreshKey` removed from `Dashboard.tsx`.

## Not done / kept deliberately
- Sidebar group labels (UTAMA, PENJUALAN, KATALOG, SISTEM), “Pendapatan hari ini” and the payment total keep mono tracked caps: they are the ledger/price-board device in the chart, not an eyebrow above every section. 11 tracked-caps hits remain for that reason.
- Clickable rows keep `onClick` (detector flag) although the same action is now a real button; sidebar backdrop stays (waived in review).
- Brand-mark glow, 1 px tile lift, decorative stock dot with a text status, reduced-motion false positive: unchanged, waived in the review.
- Login screen still does not show a “caps lock” hint; not in scope.

## Verification
- `npx tsc --noEmit` clean; `cargo test` 32 passed.
- Detector: 20 hits / 30 files (was 32 / 29): tracked-caps 11, clickable-div 5, reduced-motion 1, glow-shadow 1, status-dot 1, hover-scale 1. No placeholder-label hits.
- Live checks at 1280: login, dashboard light + dark, produk error + retry, confirm dialog (focus in Batal, Escape restores Hapus), focus trap, product modal labels, cashier dark.
- Contrast probe: 0 failures and 0 text nodes < 12 px on Dashboard, Kasir, Transaksi, Pelanggan, Utang, Produk, Kategori, Barcode, Pengguna, Pengaturan in both themes.

Note for future probes: the preview tab renders offscreen, so CSS transitions freeze at their start value. A first measurement reported 23 false failures (nav labels, tiles, card links) because colours were mid-transition; injecting `* { transition: none }` before measuring gives the settled values. The earlier review's “false alarm” note about transitions is the same phenomenon.
