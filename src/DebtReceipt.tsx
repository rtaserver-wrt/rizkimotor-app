import { DEBT_STATUS_LABEL, type Debt } from "./debts";
import { formatRupiah } from "./products";
import type { Settings } from "./settings";
import { formatDate, formatDateTime } from "./ui";

export function DebtReceiptView({
  debt,
  settings,
}: {
  debt: Debt;
  settings: Settings | null;
}) {
  const storeName = settings?.storeName?.trim() || "RIZKI MOTOR";
  const remaining = debt.amount - debt.paid;
  return (
    <div className="receipt-paper">
      <div className="r-center">
        <div className="r-store">{storeName}</div>
        {settings?.storeAddress ? <div className="r-small">{settings.storeAddress}</div> : null}
        {settings?.storePhone ? <div className="r-small">Telp {settings.storePhone}</div> : null}
      </div>
      <div className="r-line" />
      <div className="r-center" style={{ fontWeight: 700, letterSpacing: "0.08em" }}>STRUK UTANG</div>
      <div className="r-row r-small">
        <span>No</span>
        <span>{debt.invoice}</span>
      </div>
      <div className="r-row r-small">
        <span>Tanggal</span>
        <span>{formatDateTime(debt.createdAt)}</span>
      </div>
      <div className="r-row r-small">
        <span>Pelanggan</span>
        <span>{debt.customerName}</span>
      </div>
      <div className="r-row r-small">
        <span>Status</span>
        <span>{DEBT_STATUS_LABEL[debt.status]}</span>
      </div>
      <div className="r-line" />
      <div className="r-items">
        {debt.items.map((item, index) => (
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
        <span>Total transaksi</span>
        <span>{formatRupiah(debt.transactionTotal)}</span>
      </div>
      <div className="r-row">
        <span>Dibayar saat transaksi</span>
        <span>{formatRupiah(debt.transactionPaid)}</span>
      </div>
      <div className="r-row">
        <span>Total utang</span>
        <span>{formatRupiah(debt.amount)}</span>
      </div>
      <div className="r-row">
        <span>Sudah dibayar</span>
        <span>{formatRupiah(debt.paid)}</span>
      </div>
      <div className="r-row r-total">
        <span>SISA UTANG</span>
        <span>{formatRupiah(remaining)}</span>
      </div>
      {debt.dueDate ? (
        <div className="r-row r-small">
          <span>Jatuh tempo</span>
          <span>{formatDate(debt.dueDate)}</span>
        </div>
      ) : null}
      <div className="r-line" />
      <div className="r-center r-small">
        {settings?.receiptFooter?.trim() || "Terima kasih atas kunjungan Anda."}
      </div>
    </div>
  );
}