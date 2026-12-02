import { useCallback, useEffect, useState } from "react";
import { IconPrint, IconReceipt, IconSearch } from "../icons";
import { formatRupiah } from "../products";
import { PAYMENT_LABEL, PRICE_LABEL, salesApi, type Sale, type SaleSummary } from "../sales";
import { formatDateTime, useToast } from "../ui";
import { Modal } from "../ui";
import { ReceiptView } from "../Receipt";
import { settingsApi, type Settings } from "../settings";

export default function TransactionsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<SaleSummary[]>([]);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Sale | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [printing, setPrinting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    salesApi
      .listSales({ search, from: from || undefined, to: to || undefined })
      .then(setRows)
      .catch((err) => toast("error", String(err)))
      .finally(() => setLoading(false));
  }, [search, from, to, toast]);

  useEffect(() => {
    const timer = window.setTimeout(load, 220);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    settingsApi.get().then(setSettings).catch(() => undefined);
  }, []);

  const openDetail = async (id: number) => {
    try {
      setDetail(await salesApi.getSaleDetail(id));
    } catch (err) {
      toast("error", String(err));
    }
  };

  const print = async (sale: Sale) => {
    setPrinting(true);
    try {
      await salesApi.printReceipt(sale.id);
      toast("success", "Struk dikirim ke printer.");
    } catch (err) {
      toast("error", String(err));
    } finally {
      setPrinting(false);
    }
  };

  const total = rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Transaksi</h1>
          <p>Riwayat penjualan dan cetak ulang struk.</p>
        </div>
        <div className="page-actions">
          <span className="badge badge-neutral">{rows.length} transaksi</span>
          <span className="badge badge-brand">{formatRupiah(total)}</span>
        </div>
      </header>

      <div className="toolbar">
        <div className="search-box">
          <IconSearch size={15} />
          <input
            className="input"
            placeholder="Cari invoice, pelanggan, kasir..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <label className="row small muted">
          <span>Dari</span>
          <input className="input" type="date" style={{ maxWidth: 160 }} value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label className="row small muted">
          <span>Sampai</span>
          <input className="input" type="date" style={{ maxWidth: 160 }} value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
        {from || to || search ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setSearch("");
              setFrom("");
              setTo("");
            }}
          >
            Reset
          </button>
        ) : null}
      </div>

      <section className="card">
        {loading ? (
          <div className="loading-row"><span className="spinner" /> Memuat transaksi...</div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconReceipt size={30} /></div>
            <p className="empty-title">Belum ada transaksi</p>
            <p className="empty-description">Transaksi dari kasir akan muncul di sini.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Waktu</th>
                  <th>Kasir</th>
                  <th>Pelanggan</th>
                  <th>Metode</th>
                  <th className="num">Item</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((sale) => (
                  <tr key={sale.id} onClick={() => openDetail(sale.id)} style={{ cursor: "pointer" }}>
                    <td className="mono">{sale.invoice}</td>
                    <td className="nowrap small">{formatDateTime(sale.createdAt)}</td>
                    <td>{sale.cashierName}</td>
                    <td>{sale.customerName ?? <span className="muted">-</span>}</td>
                    <td>
                      <span className={`badge ${sale.method === "utang" ? "badge-warning" : "badge-neutral"}`}>
                        {PAYMENT_LABEL[sale.method]}
                      </span>
                    </td>
                    <td className="num">{sale.itemCount}</td>
                    <td className="num nowrap">{formatRupiah(sale.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={detail !== null}
        title="Detail Transaksi"
        subtitle={detail ? detail.invoice : undefined}
        onClose={() => setDetail(null)}
        wide
      >
        {detail ? (
          <div className="stack">
            <div className="row" style={{ flexWrap: "wrap" }}>
              <span className="badge badge-brand">{PAYMENT_LABEL[detail.method]}</span>
              <span className="badge badge-neutral">{PRICE_LABEL[detail.priceType]}</span>
              {detail.customerName ? <span className="badge badge-neutral">{detail.customerName}</span> : null}
              <span className="small muted" style={{ marginLeft: "auto" }}>{formatDateTime(detail.createdAt)}</span>
            </div>
            <ReceiptView sale={detail} settings={settings} />
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setDetail(null)}>Tutup</button>
              <button type="button" className="btn btn-primary" onClick={() => print(detail)} disabled={printing}>
                <IconPrint size={15} /> {printing ? "Mencetak..." : "Cetak Ulang"}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}