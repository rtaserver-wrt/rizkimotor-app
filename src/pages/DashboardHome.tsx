import { useEffect, useState } from "react";
import type { ModuleKey } from "../auth";
import { formatRupiah } from "../products";
import { salesApi, type DashboardStats, type SaleSummary } from "../sales";
import { debtsApi, type DebtSummary } from "../debts";
import { formatDateTime } from "../ui";
import {
  IconAlert,
  IconChart,
  IconClock,
  IconPackage,
  IconReceipt,
  IconTrend,
  IconWallet,
} from "../icons";

export default function DashboardHome({ onNavigate }: { onNavigate: (key: ModuleKey) => void }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [debts, setDebts] = useState<DebtSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    salesApi
      .dashboardStats()
      .then(setStats)
      .catch((err) => setError(String(err)));
    debtsApi
      .summary()
      .then(setDebts)
      .catch(() => undefined);
  }, []);

  const maxDaily = Math.max(1, ...(stats?.daily.map((point) => point.revenue) ?? [1]));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Ringkasan aktivitas toko hari ini.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={() => onNavigate("kasir")}>
            <IconReceipt size={15} /> Buka Kasir
          </button>
        </div>
      </header>

      {error ? <p className="error">{error}</p> : null}
      {!stats ? (
        <div className="loading-row">
          <span className="spinner" aria-hidden="true" />
          <span>Memuat ringkasan...</span>
        </div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Ringkasan statistik">
            <button type="button" className="card stat-card" onClick={() => onNavigate("produk")}>
              <div className="stat-icon brand"><IconPackage size={18} /></div>
              <div>
                <p className="stat-label">Total Produk</p>
                <p className="stat-value">{stats.productCount}</p>
                <p className="stat-sub">{stats.categoryCount} kategori</p>
              </div>
            </button>
            <button type="button" className="card stat-card" onClick={() => onNavigate("transaksi")}>
              <div className="stat-icon blue"><IconClock size={18} /></div>
              <div>
                <p className="stat-label">Transaksi Hari Ini</p>
                <p className="stat-value">{stats.todayCount}</p>
                <p className="stat-sub">dari {stats.totalTransactions} total</p>
              </div>
            </button>
            <button type="button" className="card stat-card" onClick={() => onNavigate("transaksi")}>
              <div className="stat-icon green"><IconTrend size={18} /></div>
              <div>
                <p className="stat-label">Pendapatan Hari Ini</p>
                <p className="stat-value">{formatRupiah(stats.todayRevenue)}</p>
                <p className="stat-sub">Total {formatRupiah(stats.totalRevenue)}</p>
              </div>
            </button>
            <button type="button" className="card stat-card" onClick={() => onNavigate("utang")}>
              <div className="stat-icon amber"><IconWallet size={18} /></div>
              <div>
                <p className="stat-label">Utang Berjalan</p>
                <p className="stat-value">{formatRupiah(debts?.outstanding ?? 0)}</p>
                <p className="stat-sub">
                  {(debts?.unpaidCount ?? 0) + (debts?.partialCount ?? 0)} catatan belum lunas
                </p>
              </div>
            </button>
          </section>

          <div className="dash-grid">
            <section className="card">
              <div className="card-head">
                <span className="section-title"><IconClock size={14} /> Penjualan 7 Hari</span>
                <span className="badge badge-brand">{formatRupiah(stats.monthRevenue)}</span>
              </div>
              <div className="card-pad">
                <div className="bar-chart" aria-hidden="true">
                  {stats.daily.map((point, index) => (
                    <div
                      key={point.date}
                      className={`bar ${index === stats.daily.length - 1 ? "today" : ""}`}
                      style={{ height: `${Math.max(6, (point.revenue / maxDaily) * 100)}%` }}
                      title={`${point.date}: ${formatRupiah(point.revenue)}`}
                    />
                  ))}
                </div>
                {stats.daily.map((point) => (
                  <div className="kv" key={point.date}>
                    <span>{new Date(point.date + "T00:00:00").toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short" })}</span>
                    <strong>{formatRupiah(point.revenue)} <span className="muted small">({point.count})</span></strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <span className="section-title"><IconAlert size={14} /> Stok Menipis</span>
                <button type="button" className="card-link" onClick={() => onNavigate("produk")}>
                  Kelola
                </button>
              </div>
              <div className="card-pad">
                {stats.lowStock.length === 0 ? (
                  <p className="muted small">Semua stok masih aman.</p>
                ) : (
                  <div className="mini-list">
                    {stats.lowStock.map((item) => (
                      <div className="mini-item" key={item.id}>
                        <div className="mini-item-main">
                          <p>{item.name}</p>
                          <span>{item.categoryName ?? "Tanpa kategori"} · min {item.minStock}</span>
                        </div>
                        <span className={`badge ${item.stock <= 0 ? "badge-danger" : "badge-warning"}`}>
                          {item.stock <= 0 ? "Habis" : `${item.stock} sisa`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <span className="section-title"><IconChart size={14} /> Produk Terlaris</span>
              </div>
              <div className="card-pad">
                {stats.topProducts.length === 0 ? (
                  <p className="muted small">Belum ada penjualan.</p>
                ) : (
                  <div className="mini-list">
                    {stats.topProducts.map((product) => (
                      <div className="mini-item" key={product.name}>
                        <div className="mini-item-main">
                          <p>{product.name}</p>
                          <span>{product.qty} terjual</span>
                        </div>
                        <span className="small mono">{formatRupiah(product.revenue)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="card">
            <div className="card-head">
              <span className="section-title"><IconReceipt size={14} /> Transaksi Terakhir</span>
              <button type="button" className="card-link" onClick={() => onNavigate("transaksi")}>
                Lihat semua
              </button>
            </div>
            {stats.recent.length === 0 ? (
              <p className="muted small" style={{ padding: "1rem" }}>Belum ada transaksi.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Kasir</th>
                      <th>Pelanggan</th>
                      <th className="num">Item</th>
                      <th className="num">Total</th>
                      <th className="num">Waktu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recent.map((sale: SaleSummary) => (
                      <tr key={sale.id}>
                        <td className="mono">{sale.invoice}</td>
                        <td>{sale.cashierName}</td>
                        <td>{sale.customerName ?? "-"}</td>
                        <td className="num">{sale.itemCount}</td>
                        <td className="num">{formatRupiah(sale.total)}</td>
                        <td className="num nowrap">{formatDateTime(sale.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}