# Rizki Motor POS — project chart

App: desktop Tauri POS for a motorcycle spare-parts shop in Indonesia.
Screens: Login, Setup, Dashboard, Kasir (POS), Transaksi, Produk, Kategori, Barcode, Pelanggan, Utang, Pengguna, Pengaturan.

## Direction

A working counter tool, not a SaaS landing page. The room is a busy shop: the screen should read like a ledger and a price board — dense, legible, quick to scan under fluorescent light. The dark "plate" surfaces with a warm orange accent come from the shop's sign, not from a generic dark-dashboard template.

- **Light** is the default working mode: warm paper surface, ink text, orange as the single action color.
- **Dark** is used at night and in the back office: olive-black surfaces, same orange, no neon.
- Numbers are the product. Currency and stock values get the largest optical weight on a screen; labels stay quiet.

## Visual rules

| Element | Rule |
| --- | --- |
| Color | One accent (burnt orange, `#b0430f` light / `#f2872f` dark). Red, green, amber only for debt, success, and low stock — never decoration. |
| Surfaces | Cards sit on the page, separated by a hairline border and a soft shadow. No glass, no gradients on controls. |
| Type | Display face for headings and money; mono for codes, invoices, prices, and small status labels. Body never below 0.75rem. |
| Corners | 10–14 px on cards, 8–10 px on inputs and buttons. Pills only for status. |
| Motion | 120–180 ms ease for hover and state; no entrance animations, no glow. |
| Icons | 14–18 px line icons, always paired with a label except icon-only row actions (which carry `aria-label`). |
| Density | Desktop-first at 900×600 minimum. Tables scroll inside their card, page header and toolbar stay put. |

## Voice

Indonesian, plain, shop-floor language: "Uang dibayar", "Stok menipis", "Belum lunas". No marketing sentences, no "Selamat datang di..." paragraphs. Errors name the problem and the next action; they never print SQL.

## Known allowances

- Receipt and barcode print previews keep their own black-and-white print style.
- The brand mark keeps its orange gradient; it is the one decorative element.
