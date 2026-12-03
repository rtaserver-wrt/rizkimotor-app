# Rizki Motor POS — treat pass 2 2026-12-03 13:44

Direction: unchanged (chart: a counter tool that reads like a ledger and a price board). This pass closes what pass 1 left open on the dashboard and re-runs the detector. Scope: dashboard stat column only; no business logic, data flow, or brand changed.

## Fixed
- **Dashboard stat tiles** (Transaksi hari ini, Produk aktif, Utang berjalan): removed the tinted icon squares that the review flagged as the generic dashboard look. Numbers and the trailing arrow now carry the tile. Removed the unused `.metric-icon` rules, the debt-tile amber icon rule, and the now-unused icon imports. The `.debt-tile` class was dropped with them.

## Verification
- `npx tsc --noEmit` clean.
- Live check at 1280 light: stat tiles render as text plus arrow; layout and card heights unchanged; no console errors.
- Detector (`detect.js --platform web src`): 21 findings in 5 of 36 files (same set as pass 1; this pass removed no detector hits, because the icon tiles were not a rule hit). Remaining hits are the decided allowances below.

## Kept deliberately (detector hits)
- tracked-caps-label (11): sidebar group labels, table headers, and the revenue and stat-tile labels are the ledger device the chart allows.
- clickable-div (5): BarcodePage and TransactionsPage rows keep their click as a mouse convenience; the invoice and product names are already real buttons. Dashboard sidebar backdrop is waived in the review.
- glow-shadow (brand mark), hover-scale (1 px lift), status-dot (stock dot with text status), reduced-motion (covered in theme.css): waived in the review.

## Not profiled
- Performance was not profiled in either pass. Leads from the review remain open and are backend-side or behavioral: no LIMIT/paging on `list_products`, per-row Barcode128 SVG on Cetak Barcode, and the dashboard refetching every stat on mount. Changing them would touch data flow, so they are left as leads.

## Not checked
- Dark mode and narrow widths were not re-screenshotted in this pass; the change only removes elements and rules, and the tile uses the same tokens as before.
