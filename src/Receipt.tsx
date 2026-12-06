import { formatRupiah } from "./products";
import { formatDate, formatDateTime } from "./ui";
import type { Sale, SaleSummary } from "./sales";
import type { Settings } from "./settings";

export function ReceiptView({
  sale,
  settings,
}: {
  sale: Sale;
  settings: Settings | null;
}) {
  const storeName = settings?.storeName?.trim() || "RIZKI MOTOR";
  const itemsTotal = sale.items.reduce((sum, item) => sum + item.lineTotal, 0);
  return (
    <div className="receipt-paper">
      <div className="r-center">
        <div className="r-store">{storeName}</div>
        {settings?.storeAddress ? <div className="r-small">{settings.storeAddress}</div> : null}
        {settings?.storePhone ? <div className="r-small">Telp {settings.storePhone}</div> : null}
      </div>
      <div className="r-line" />
      <div className="r-row r-small">
        <span>No</span>
        <span>{sale.invoice}</span>
      </div>
      <div className="r-row r-small">
        <span>Tanggal</span>
        <span>{formatDateTime(sale.createdAt)}</span>
      </div>
      <div className="r-row r-small">
        <span>Kasir</span>
        <span>{sale.cashierName}</span>
      </div>
      {sale.customerName ? (
        <div className="r-row r-small">
          <span>Pelanggan</span>
          <span>{sale.customerName}</span>
        </div>
      ) : null}
      <div className="r-line" />
      <div className="r-items">
        {sale.items.map((item, index) => (
          <div key={`${item.name}-${index}`} style={{ marginBottom: 4 }}>
            <div className="r-item-name">{item.name.toUpperCase()}</div>
            <div className="r-row r-small">
              <span>
                {item.qty} x {formatRupiah(item.price)}
              </span>
              <span>{formatRupiah(item.lineTotal)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="r-line" />
      <div className="r-row">
        <span>Subtotal</span>
        <span>{formatRupiah(itemsTotal)}</span>
      </div>
      {sale.discount > 0 ? (
        <div className="r-row">
          <span>Diskon</span>
          <span>-{formatRupiah(sale.discount)}</span>
        </div>
      ) : null}
      <div className="r-row r-total">
        <span>TOTAL</span>
        <span>{formatRupiah(sale.total)}</span>
      </div>
      <div className="r-row">
        <span>Bayar ({sale.method})</span>
        <span>{formatRupiah(sale.paid)}</span>
      </div>
      <div className="r-row">
        <span>Kembali</span>
        <span>{formatRupiah(sale.change)}</span>
      </div>
      {sale.paid < sale.total ? (
        <div className="r-row">
          <span>Sisa utang</span>
          <span>{formatRupiah(sale.total - sale.paid)}</span>
        </div>
      ) : null}
      {sale.note ? <div className="r-small">Catatan: {sale.note}</div> : null}
      <div className="r-line" />
      <div className="r-center r-small">
        {settings?.receiptFooter?.trim() || "Terima kasih atas kunjungan Anda."}
      </div>
    </div>
  );
}

export function SaleRow({
  sale,
  onOpen,
}: {
  sale: SaleSummary;
  onOpen: (id: number) => void;
}) {
  return (
    <tr>
      <td>
        <button type="button" className="card-link mono" onClick={() => onOpen(sale.id)}>
          {sale.invoice}
        </button>
      </td>
      <td>{sale.cashierName}</td>
      <td>{sale.customerName ?? "-"}</td>
      <td className="num">{sale.itemCount}</td>
      <td className="num">{formatRupiah(sale.total)}</td>
      <td className="num nowrap">{formatDate(sale.createdAt)}</td>
    </tr>
  );
}