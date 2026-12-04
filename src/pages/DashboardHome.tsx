import { useCallback, useEffect, useState } from "react";
import type { ModuleKey } from "../auth";
import { formatRupiah } from "../products";
import { PAYMENT_LABEL, salesApi, type DashboardStats, type SaleSummary } from "../sales";
import { debtsApi, type DebtSummary } from "../debts";
import { ErrorState, formatDateTime } from "../ui";
import { humanError } from "../errors";
import {
  IconArrowRight,
  IconPackage,
  IconPackagePlus,
  IconReceipt,
  IconTrend,
} from "../icons";

const dayParts = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return { name: value, number: "" };
  return {
    name: date.toLocaleDateString("id-ID", { weekday: "short" }),
    number: date.toLocaleDateString("id-ID", { day: "2-digit" }),
  };
};

export default function DashboardHome({ onNavigate }: { onNavigate: (key: ModuleKey) => void }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [debts, setDebts] = useState<DebtSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [debtsError, setDebtsError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setStatsError(null);
    setDebtsError(false);
    salesApi
      .dashboardStats()
      .then(setStats)
      .catch((err) => setStatsError(humanError(err)))
      .finally(() => setLoading(false));
    debtsApi
      .summary()
      .then(setDebts)
      .catch(() => setDebtsError(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const daily = stats?.daily ?? [];
  const maxDaily = Math.max(1, ...daily.map((point) => point.revenue));
  const average = stats && stats.todayCount > 0 ? Math.round(stats.todayRevenue / stats.todayCount) : 0;
  const unpaidDebts = (debts?.unpaidCount ?? 0) + (debts?.partialCount ?? 0);
  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="page dashboard-page">
      <header className="page-head dashboard-head">
        <div>
          <h1>Dashboard</h1>
          <p>Pantau penjualan, stok, dan aktivitas toko hari ini.</p>
        </div>
        <div className="page-actions">
          <span className="date-chip">{todayLabel}</span>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate("kasir")}>
            <IconReceipt size={15} /> Buka Kasir
          </button>
        </div>
      </header>

      {loading ? (
        <div className="loading-row">
          <span className="spinner" aria-hidden="true" />
          <span>Memuat ringkasan...</span>
        </div>
      ) : statsError ? (
        <section className="card">
          <ErrorState title="Ringkasan gagal dimuat" description={statsError} onRetry={load} />
        </section>
      ) : stats ? (
        <>
          <section className="dashboard-overview" aria-label="Ringkasan hari ini">
            <article className="revenue-panel">
              <div className="revenue-top">
                <div>
                  <p className="revenue-label">Pendapatan hari ini</p>
                  <p className="revenue-amount">{formatRupiah(stats.todayRevenue)}</p>
                </div>
                <span className="revenue-badge">
                  <IconTrend size={14} />
                  {stats.todayCount} transaksi
                </span>
              </div>

              <div className="revenue-stats">
                <div>
                  <span>Rata-rata / transaksi</span>
                  <strong>{formatRupiah(average)}</strong>
                </div>
                <div>
                  <span>Pendapatan bulan ini</span>
                  <strong>{formatRupiah(stats.monthRevenue)}</strong>
                </div>
                <div>
                  <span>Transaksi bulan ini</span>
                  <strong>{stats.monthCount}</strong>
                </div>
              </div>

              <div className="chart-block">
                <div className="chart-head">
                  <span>Penjualan 7 hari terakhir</span>
                  <strong>Puncak {formatRupiah(maxDaily)}</strong>
                </div>
                <div className="revenue-chart" role="img" aria-label="Grafik penjualan tujuh hari terakhir">
                  {daily.map((point, index) => {
                    const part = dayParts(point.date);
                    const height = Math.max(5, Math.round((point.revenue / maxDaily) * 100));
                    const isToday = index === daily.length - 1;
                    return (
                      <div
                        className={`chart-column ${isToday ? "today" : ""}`}
                        key={point.date}
                        title={`${part.name} ${part.number}: ${formatRupiah(point.revenue)} (${point.count} transaksi)`}
                      >
                        <div className="chart-track">
                          <div className="chart-fill" style={{ height: `${height}%` }} />
                        </div>
                        <span className="chart-day">{part.name}</span>
                        <span className="chart-date">{part.number}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>

            <div className="metric-stack">
              <button type="button" className="metric-tile" onClick={() => onNavigate("transaksi")}>
                <span className="metric-copy">
                  <span>Transaksi hari ini</span>
                  <strong>{stats.todayCount}</strong>
                  <small>dari {stats.totalTransactions} transaksi total</small>
                </span>
                <IconArrowRight className="metric-arrow" size={15} />
              </button>

              <button type="button" className="metric-tile" onClick={() => onNavigate("produk")}>
                <span className="metric-copy">
                  <span>Produk aktif</span>
                  <strong>{stats.productCount}</strong>
                  <small>tersebar di {stats.categoryCount} kategori</small>
                </span>
                <IconArrowRight className="metric-arrow" size={15} />
              </button>

              <button type="button" className="metric-tile" onClick={() => onNavigate("utang")}>
                <span className="metric-copy">
                  <span>Utang berjalan</span>
                  <strong>{debtsError ? "—" : formatRupiah(debts?.outstanding ?? 0)}</strong>
                  <small>{debtsError ? "Data utang tidak dapat dimuat" : `${unpaidDebts} catatan belum lunas`}</small>
                </span>
                <IconArrowRight className="metric-arrow" size={15} />
              </button>
            </div>
          </section>

          <div className="dashboard-columns">
            <section className="card recent-card">
              <div className="card-head">
                <div>
                  <h2>Transaksi terakhir</h2>
                  <p className="card-subtitle">Penjualan yang baru selesai diproses.</p>
                </div>
                <button type="button" className="card-link" onClick={() => onNavigate("transaksi")}>
                  Lihat semua <IconArrowRight size={13} />
                </button>
              </div>
              {stats.recent.length === 0 ? (
                <div className="mini-empty">
                  <IconReceipt size={22} />
                  <p>Belum ada transaksi.</p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate("kasir")}>
                    Mulai transaksi
                  </button>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table compact-table">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Pelanggan</th>
                        <th>Metode</th>
                        <th className="num">Total</th>
                        <th className="num">Waktu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent.slice(0, 6).map((sale: SaleSummary) => (
                        <tr key={sale.id}>
                          <td>
                            <p className="mono strong">{sale.invoice}</p>
                            <p className="table-sub">Kasir {sale.cashierName}</p>
                          </td>
                          <td>{sale.customerName ?? <span className="muted">Umum</span>}</td>
                          <td><span className={`method-tag method-${sale.method}`}>{PAYMENT_LABEL[sale.method]}</span></td>
                          <td className="num strong nowrap">{formatRupiah(sale.total)}</td>
                          <td className="num nowrap muted">{formatDateTime(sale.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="dashboard-side-stack">
              <section className="card">
                <div className="card-head">
                  <div>
                    <h2>Stok perlu perhatian</h2>
                    <p className="card-subtitle">Produk yang sudah menipis atau habis.</p>
                  </div>
                  <button type="button" className="card-link" onClick={() => onNavigate("produk")}>
                    Kelola
                  </button>
                </div>
                {stats.lowStock.length === 0 ? (
                  <div className="mini-empty compact">
                    <IconPackage size={20} />
                    <p>Semua stok aman.</p>
                  </div>
                ) : (
                  <div className="stock-list">
                    {stats.lowStock.slice(0, 5).map((item) => (
                      <button
                        type="button"
                        className="stock-row"
                        key={item.id}
                        onClick={() => onNavigate("produk")}
                      >
                        <span className={`stock-dot ${item.stock <= 0 ? "out" : "low"}`} />
                        <span className="stock-info">
                          <strong>{item.name}</strong>
                          <small>{item.categoryName ?? item.code}</small>
                        </span>
                        <span className={`stock-count ${item.stock <= 0 ? "out" : "low"}`}>
                          {item.stock <= 0 ? "Habis" : `${item.stock} / min ${item.minStock}`}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {stats.lowStock.length > 0 ? (
                  <div className="card-pad" style={{ paddingTop: 0 }}>
                    <button type="button" className="btn btn-soft btn-sm btn-block" onClick={() => onNavigate("shopping")}>
                      <IconPackagePlus size={14} /> Buat Daftar Belanja
                    </button>
                  </div>
                ) : null}
              </section>

              <section className="card top-products-card">
                <div className="card-head">
                  <div>
                    <h2>Produk terlaris</h2>
                    <p className="card-subtitle">Paling banyak terjual.</p>
                  </div>
                </div>
                {stats.topProducts.length === 0 ? (
                  <div className="mini-empty compact">
                    <IconTrend size={20} />
                    <p>Belum ada data penjualan.</p>
                  </div>
                ) : (
                  <ol className="rank-list">
                    {stats.topProducts.slice(0, 4).map((item, index) => (
                      <li key={item.name}>
                        <span className="rank-number">{String(index + 1).padStart(2, "0")}</span>
                        <span className="rank-info">
                          <strong>{item.name}</strong>
                          <small>{item.qty} terjual</small>
                        </span>
                        <span className="rank-revenue">{formatRupiah(item.revenue)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}