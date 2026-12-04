import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { humanError } from "../errors";
import {
  IconAlert,
  IconCheck,
  IconEdit,
  IconPackage,
  IconPackagePlus,
  IconPlus,
  IconPrint,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconX,
} from "../icons";
import { formatRupiah, productsApi, stockLevel, type Product } from "../products";
import {
  PURCHASE_STATUS_LABEL,
  printPurchaseOrder,
  purchaseApi,
  type PurchaseOrder,
  type PurchaseOrderSummary,
  type PurchaseStatus,
  type StoreInfo,
} from "../purchases";
import { settingsApi, type Settings } from "../settings";
import { ConfirmDialog, EmptyState, ErrorState, Modal, digitsOnly, formatDate, formatDateTime, todayInput, useToast } from "../ui";

type DraftLine = {
  key: string;
  productId: number | null;
  code: string;
  name: string;
  qty: string;
  costPrice: number;
  stock: number | null;
  minStock: number | null;
};

const lineKey = () => `line-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const lineTotal = (line: DraftLine) => (Number(digitsOnly(line.qty)) || 0) * line.costPrice;

const statusClass = (status: PurchaseStatus) =>
  status === "RECEIVED" ? "badge-success" : status === "ORDERED" ? "badge-warning" : "badge-neutral";

const stockBadge = (product: Product) => {
  const level = stockLevel(product);
  return {
    label: level === "habis" ? "Habis" : level === "menipis" ? "Menipis" : "Aman",
    className: level === "habis" ? "badge-danger" : level === "menipis" ? "badge-warning" : "badge-success",
    level,
  };
};

const defaultStore: StoreInfo = { name: "Rizki Motor", address: "", phone: "" };
const storeFromSettings = (settings: Settings | null): StoreInfo =>
  settings
    ? { name: settings.storeName, address: settings.storeAddress, phone: settings.storePhone }
    : defaultStore;

const draftFromOrder = (order: PurchaseOrder, products: Product[]): DraftLine[] =>
  order.items.map((item) => {
    const product = item.productId ? products.find((row) => row.id === item.productId) : undefined;
    return {
      key: lineKey(),
      productId: item.productId,
      code: item.code,
      name: item.name,
      qty: String(item.qty),
      costPrice: item.costPrice,
      stock: product ? product.stock : null,
      minStock: product ? product.minStock : null,
    };
  });

export default function PurchasesPage() {
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<PurchaseOrderSummary[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"low" | "all">("low");

  const [editing, setEditing] = useState<PurchaseOrder | null>(null);
  const [supplierName, setSupplierName] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");
  const [orderDate, setOrderDate] = useState(todayInput());
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [switchOrder, setSwitchOrder] = useState<PurchaseOrderSummary | null>(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualQty, setManualQty] = useState("1");
  const [manualCost, setManualCost] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);

  const [receiving, setReceiving] = useState<PurchaseOrderSummary | null>(null);
  const [deleting, setDeleting] = useState<PurchaseOrderSummary | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    Promise.all([productsApi.listProducts(""), purchaseApi.list("")])
      .then(([productRows, orderRows]) => {
        setProducts(productRows.filter((product) => product.active));
        setOrders(orderRows);
      })
      .catch((err) => setLoadError(humanError(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    settingsApi
      .get()
      .then(setSettings)
      .catch(() => {
        // Header surat pesanan tetap memakai nama toko bawaan bila pengaturan gagal dimuat.
      });
  }, [load]);

  const refreshOrders = useCallback(async () => {
    try {
      setOrders(await purchaseApi.list(""));
    } catch (err) {
      toast("error", humanError(err));
    }
  }, [toast]);

  const lowStock = useMemo(
    () => products.filter((product) => product.stock <= product.minStock),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products
      .filter((product) => mode === "all" || product.stock <= product.minStock)
      .filter(
        (product) =>
          !query ||
          product.name.toLowerCase().includes(query) ||
          (product.secondName ?? "").toLowerCase().includes(query) ||
          product.code.toLowerCase().includes(query),
      )
      .sort((a, b) => {
        if (a.stock !== b.stock) return a.stock - b.stock;
        return a.name.localeCompare(b.name, "id");
      });
  }, [products, search, mode]);

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + lineTotal(line), 0),
    [lines],
  );
  const totalQty = useMemo(
    () => lines.reduce((sum, line) => sum + (Number(digitsOnly(line.qty)) || 0), 0),
    [lines],
  );
  const readOnly = editing?.status === "RECEIVED";
  const store = useMemo(() => storeFromSettings(settings), [settings]);

  const resetDraft = () => {
    setEditing(null);
    setSupplierName("");
    setSupplierPhone("");
    setSupplierAddress("");
    setOrderDate(todayInput());
    setNote("");
    setLines([]);
    setSearch("");
  };

  const draftHasContent =
    lines.length > 0 ||
    supplierName.trim() !== "" ||
    supplierPhone.trim() !== "" ||
    supplierAddress.trim() !== "" ||
    note.trim() !== "";

  const isDirty = useMemo(() => {
    if (!editing) return draftHasContent;
    const currentItems = lines
      .map((line) => [line.productId, line.code, line.name, Number(digitsOnly(line.qty)) || 0, line.costPrice].join("|"))
      .sort();
    const savedItems = editing.items
      .map((item) => [item.productId, item.code, item.name, item.qty, item.costPrice].join("|"))
      .sort();
    return (
      JSON.stringify({
        supplierName: supplierName.trim(),
        supplierPhone: supplierPhone.trim(),
        supplierAddress: supplierAddress.trim(),
        orderDate,
        note: note.trim(),
        items: currentItems,
      }) !==
      JSON.stringify({
        supplierName: editing.supplierName,
        supplierPhone: editing.supplierPhone,
        supplierAddress: editing.supplierAddress,
        orderDate: editing.orderDate,
        note: editing.note,
        items: savedItems,
      })
    );
  }, [draftHasContent, editing, lines, note, orderDate, supplierAddress, supplierName, supplierPhone]);

  const requestReset = () => {
    if (isDirty) {
      setResetOpen(true);
      return;
    }
    resetDraft();
  };

  const requestOpenOrder = (order: PurchaseOrderSummary) => {
    if (isDirty && editing?.id !== order.id) {
      setSwitchOrder(order);
      return;
    }
    void openOrder(order.id);
  };

  const suggestedQty = (product: Product) => Math.max(1, product.minStock - product.stock);

  const addProduct = (product: Product) => {
    if (readOnly) return;
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) =>
          line.key === existing.key
            ? { ...line, qty: String((Number(digitsOnly(line.qty)) || 0) + suggestedQty(product)) }
            : line,
        );
      }
      return [
        ...current,
        {
          key: lineKey(),
          productId: product.id,
          code: product.code,
          name: product.name,
          qty: String(suggestedQty(product)),
          costPrice: product.costPrice,
          stock: product.stock,
          minStock: product.minStock,
        },
      ];
    });
  };

  const addAllLowStock = () => {
    if (readOnly) return;
    setLines((current) => {
      const ids = new Set(current.map((line) => line.productId).filter((id): id is number => id !== null));
      const additions = lowStock
        .filter((product) => !ids.has(product.id))
        .map<DraftLine>((product) => ({
          key: lineKey(),
          productId: product.id,
          code: product.code,
          name: product.name,
          qty: String(suggestedQty(product)),
          costPrice: product.costPrice,
          stock: product.stock,
          minStock: product.minStock,
        }));
      return [...current, ...additions];
    });
  };

  const updateQty = (key: string, value: string) => {
    const qty = digitsOnly(value).slice(0, 6);
    setLines((current) => current.map((line) => (line.key === key ? { ...line, qty } : line)));
  };

  const removeLine = (key: string) => {
    if (readOnly) return;
    setLines((current) => current.filter((line) => line.key !== key));
  };

  const openManual = () => {
    setManualName("");
    setManualQty("1");
    setManualCost("");
    setManualError(null);
    setManualOpen(true);
  };

  const submitManual = (event: FormEvent) => {
    event.preventDefault();
    const name = manualName.trim();
    const qty = Number(digitsOnly(manualQty));
    const cost = Number(digitsOnly(manualCost)) || 0;
    if (!name) {
      setManualError("Nama barang wajib diisi.");
      return;
    }
    if (qty <= 0) {
      setManualError("Jumlah barang minimal 1.");
      return;
    }
    setLines((current) => [
      ...current,
      {
        key: lineKey(),
        productId: null,
        code: "",
        name,
        qty: String(qty),
        costPrice: cost,
        stock: null,
        minStock: null,
      },
    ]);
    setManualOpen(false);
  };

  const openOrder = async (id: number) => {
    setBusyId(id);
    try {
      const order = await purchaseApi.get(id);
      setEditing(order);
      setSupplierName(order.supplierName);
      setSupplierPhone(order.supplierPhone);
      setSupplierAddress(order.supplierAddress);
      setOrderDate(order.orderDate);
      setNote(order.note);
      setLines(draftFromOrder(order, products));
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setBusyId(null);
    }
  };

  const buildInput = () => ({
    supplierName: supplierName.trim(),
    supplierPhone: supplierPhone.trim(),
    supplierAddress: supplierAddress.trim(),
    orderDate,
    note: note.trim(),
    items: lines.map((line) => ({
      productId: line.productId,
      name: line.productId ? undefined : line.name,
      code: line.productId ? undefined : line.code,
      qty: Number(digitsOnly(line.qty)) || 0,
      costPrice: line.costPrice,
    })),
  });

  const saveDraft = async (printAfter: boolean) => {
    if (editing?.status === "RECEIVED") {
      if (printAfter) printPurchaseOrder(editing, store);
      return;
    }
    if (lines.length === 0) {
      toast("error", "Tambahkan minimal satu barang ke daftar belanja.");
      return;
    }
    if (lines.some((line) => (Number(digitsOnly(line.qty)) || 0) <= 0)) {
      toast("error", "Jumlah setiap barang minimal 1.");
      return;
    }
    setSaving(true);
    try {
      const saved = await purchaseApi.save(editing?.id ?? null, buildInput());
      setEditing(saved);
      setLines(draftFromOrder(saved, products));
      await refreshOrders();
      toast("success", editing ? "Daftar belanja diperbarui." : "Daftar belanja disimpan.");
      if (printAfter) printPurchaseOrder(saved, store);
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setSaving(false);
    }
  };

  const printSaved = async (id: number) => {
    setBusyId(id);
    try {
      const order = await purchaseApi.get(id);
      printPurchaseOrder(order, store);
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setBusyId(null);
    }
  };

  const markOrdered = async (order: PurchaseOrderSummary) => {
    setBusyId(order.id);
    try {
      const updated = await purchaseApi.markOrdered(order.id);
      if (editing?.id === order.id) {
        setEditing(updated);
      }
      await refreshOrders();
      toast("success", `${updated.number} ditandai sudah dipesan.`);
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmReceive = async () => {
    if (!receiving) return;
    setConfirmBusy(true);
    try {
      const updated = await purchaseApi.receive(receiving.id);
      if (editing?.id === receiving.id) {
        setEditing(updated);
      }
      await refreshOrders();
      toast("success", `Barang dari ${updated.number} sudah masuk stok.`);
      setReceiving(null);
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setConfirmBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setConfirmBusy(true);
    try {
      await purchaseApi.remove(deleting.id);
      if (editing?.id === deleting.id) resetDraft();
      await refreshOrders();
      toast("success", "Daftar belanja dihapus.");
      setDeleting(null);
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Daftar Belanja</h1>
          <p>Susun kebutuhan barang yang habis atau menipis, lalu cetak sebagai surat pesanan supplier.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={requestReset}>
            <IconPlus size={15} /> Daftar baru
          </button>
          <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
            <IconRefresh size={15} /> Muat ulang
          </button>
        </div>
      </header>

      <div className="purchase-layout">
        <div className="purchase-main">
          <section className="card">
            <div className="card-head purchase-card-head">
              <div>
                <h2>Pilih Barang</h2>
                <p className="card-subtitle">Klik barang untuk menambah. Klik lagi untuk menambah jumlah.</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={openManual} disabled={readOnly}>
                <IconPlus size={14} /> Barang manual
              </button>
            </div>
            <div className="card-pad purchase-toolbar">
              <div className="search-box">
                <IconSearch size={15} />
                <input
                  className="input"
                  aria-label="Cari barang"
                  placeholder="Cari nama atau kode barang..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <div className="filter-pills">
                <button type="button" className={mode === "low" ? "active" : ""} onClick={() => setMode("low")}>
                  Perlu Dibeli ({lowStock.length})
                </button>
                <button type="button" className={mode === "all" ? "active" : ""} onClick={() => setMode("all")}>
                  Semua Produk
                </button>
              </div>
              {mode === "low" && lowStock.length > 0 ? (
                <button type="button" className="btn btn-soft btn-sm" onClick={addAllLowStock} disabled={readOnly}>
                  <IconPackagePlus size={14} /> Tambah semua
                </button>
              ) : null}
            </div>
            {loading ? (
              <div className="loading-row"><span className="spinner" /> Memuat produk...</div>
            ) : loadError ? (
              <ErrorState title="Data produk gagal dimuat" description={loadError} onRetry={load} />
            ) : visibleProducts.length === 0 ? (
              <EmptyState
                icon={<IconPackage size={28} />}
                title={mode === "low" ? "Tidak ada barang yang perlu dibeli" : "Produk tidak ditemukan"}
                description={
                  mode === "low"
                    ? "Semua stok masih di atas batas minimum. Pilih Semua Produk untuk menambah barang lain."
                    : "Coba kata kunci lain atau tambahkan barang manual."
                }
              />
            ) : (
              <div className="purchase-product-grid">
                {visibleProducts.map((product) => {
                  const badge = stockBadge(product);
                  const selectedLine = lines.find((line) => line.productId === product.id);
                  const selected = Boolean(selectedLine);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      className={`purchase-product ${badge.level === "habis" ? "out" : ""} ${selected ? "selected" : ""}`}
                      onClick={() => addProduct(product)}
                      disabled={readOnly}
                      aria-pressed={selected}
                      title={selected ? "Tambah lagi ke daftar" : "Tambah ke daftar belanja"}
                    >
                      <div className="purchase-product-top">
                        <span className={`badge ${badge.className}`}>{badge.label}</span>
                        {selected ? (
                          <span className="purchase-selected">
                            <IconCheck size={13} />
                            <span>{selectedLine?.qty}</span>
                          </span>
                        ) : (
                          <IconPlus size={15} />
                        )}
                      </div>
                      <p className="purchase-product-name">{product.name}</p>
                      {product.secondName ? (
                        <p className="purchase-product-alt" title={product.secondName}>{product.secondName}</p>
                      ) : null}
                      <p className="purchase-product-code">{product.code}</p>
                      <div className="purchase-product-foot">
                        <span>Stok {product.stock} · Min {product.minStock}</span>
                        <strong>{formatRupiah(product.costPrice)}</strong>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="purchase-panel">
          <section className="card purchase-editor" aria-labelledby="purchase-editor-title">
            <div className="purchase-editor-head">
              <div className="purchase-editor-title">
                <p className="purchase-editor-eyebrow">{editing ? "Daftar tersimpan" : "Daftar baru"}</p>
                <h2 id="purchase-editor-title">{editing ? editing.number : "Daftar Belanja"}</h2>
              </div>
              {editing ? (
                <span className={`badge ${isDirty ? "badge-warning" : statusClass(editing.status)}`}>
                  {isDirty ? "Belum disimpan" : PURCHASE_STATUS_LABEL[editing.status]}
                </span>
              ) : (
                <span className={`badge ${lines.length === 0 ? "badge-neutral" : "badge-brand"}`}>
                  {lines.length === 0 ? "Belum ada barang" : "Belum disimpan"}
                </span>
              )}
            </div>

            {readOnly ? (
              <div className="purchase-readonly">
                <IconAlert size={15} />
                <span>Daftar ini sudah diterima. Isinya tidak bisa diubah, tetapi masih bisa dicetak.</span>
              </div>
            ) : null}

            <div className="purchase-editor-body">
              <div className="purchase-form">
                <label className="field">
                  <span>Nama supplier</span>
                  <input className="input" name="supplierName" autoComplete="organization" value={supplierName} onChange={(event) => setSupplierName(event.target.value)} placeholder="Contoh: CV Sumber Jaya" disabled={readOnly} />
                </label>
                <div className="purchase-form-row">
                  <label className="field">
                    <span>Telepon supplier</span>
                    <input className="input" name="supplierPhone" type="tel" autoComplete="tel" value={supplierPhone} onChange={(event) => setSupplierPhone(event.target.value)} placeholder="Opsional" disabled={readOnly} />
                  </label>
                  <label className="field">
                    <span>Tanggal pesanan</span>
                    <input className="input" name="orderDate" type="date" value={orderDate} onChange={(event) => setOrderDate(event.target.value)} disabled={readOnly} />
                  </label>
                </div>
                <label className="field">
                  <span>Alamat supplier</span>
                  <textarea className="textarea" value={supplierAddress} onChange={(event) => setSupplierAddress(event.target.value)} placeholder="Opsional" rows={2} disabled={readOnly} />
                </label>
                <label className="field">
                  <span>Catatan</span>
                  <textarea className="textarea" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: Mohon dikirim sebelum akhir minggu" rows={2} disabled={readOnly} />
                </label>
              </div>

              <div className="purchase-lines-head">
                <span>Barang yang dibeli</span>
                <span className="muted">{lines.length} jenis · {totalQty} pcs</span>
              </div>

              <div className="purchase-lines">
                {lines.length === 0 ? (
                  <div className="pos-empty">
                    Belum ada barang. Pilih dari daftar barang atau tambahkan barang manual.
                  </div>
                ) : (
                  lines.map((line) => (
                    <div className="purchase-line" key={line.key}>
                      <div className="purchase-line-top">
                        <div className="purchase-line-info">
                          <p>{line.name}</p>
                          <span>
                            {line.code || "Manual"}
                            {line.stock !== null ? ` · stok ${line.stock}` : ""}
                          </span>
                        </div>
                        {!readOnly ? (
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => removeLine(line.key)} title="Hapus barang" aria-label={`Hapus ${line.name}`}>
                            <IconX size={14} />
                          </button>
                        ) : null}
                      </div>
                      <div className="purchase-line-bottom">
                        <label className="purchase-qty">
                          <span>Qty</span>
                          <input
                            className="input"
                            inputMode="numeric"
                            value={line.qty}
                            onChange={(event) => updateQty(line.key, event.target.value)}
                            disabled={readOnly}
                            aria-label={`Jumlah ${line.name}`}
                          />
                        </label>
                        <div className="purchase-line-price">
                          <span>{formatRupiah(line.costPrice)}</span>
                          <strong>{formatRupiah(lineTotal(line))}</strong>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="purchase-total-box">
              <div className="cart-total-row">
                <span>Jumlah barang</span>
                <strong>{totalQty} pcs</strong>
              </div>
              <div className="cart-total-row">
                <span>Total estimasi</span>
                <strong>{formatRupiah(total)}</strong>
              </div>
              <p className="field-help">Harga memakai harga beli produk. Barang manual memakai harga yang diisi.</p>
            </div>

            <div className="purchase-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void saveDraft(false)}
                disabled={saving || readOnly || lines.length === 0}
              >
                {saving ? "Menyimpan..." : "Simpan daftar"}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void saveDraft(true)}
                disabled={saving || lines.length === 0 || (readOnly && !editing)}
              >
                <IconPrint size={15} /> {saving ? "Memproses..." : "Cetak surat pesanan"}
              </button>
            </div>
          </section>
        </aside>
      </div>

      <section className="card purchase-history" aria-labelledby="purchase-history-title">
        <div className="card-head">
          <div>
            <h2 id="purchase-history-title">Riwayat Daftar Belanja</h2>
            <p className="card-subtitle">Daftar yang sudah disimpan bisa dibuka, dicetak ulang, atau diterima stoknya.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => void refreshOrders()} title="Muat ulang riwayat" aria-label="Muat ulang riwayat">
            <IconRefresh size={15} />
          </button>
        </div>
            {orders.length === 0 ? (
              <EmptyState
                icon={<IconPackagePlus size={28} />}
                title="Belum ada daftar belanja"
                description="Tambahkan barang di atas, lalu simpan atau cetak surat pesanan."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table purchases-table" aria-labelledby="purchase-history-title">
                  <caption className="sr-only">Riwayat daftar belanja yang sudah disimpan</caption>
                  <thead>
                    <tr>
                      <th>No. Pesanan</th>
                      <th>Tanggal</th>
                      <th>Supplier</th>
                      <th className="num">Item</th>
                      <th className="num">Estimasi</th>
                      <th>Status</th>
                      <th className="actions">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="purchase-history-number">
                          <button type="button" className="card-link mono" onClick={() => requestOpenOrder(order)} disabled={busyId === order.id}>
                            {order.number}
                          </button>
                          <p className="small muted">Dibuat {formatDateTime(order.createdAt)}</p>
                        </td>
                        <td className="nowrap purchase-history-date">{formatDate(order.orderDate)}</td>
                        <td className="purchase-history-supplier">{order.supplierName || <span className="muted">Belum diisi</span>}</td>
                        <td className="num purchase-history-items">{order.itemCount} jenis</td>
                        <td className="num purchase-history-total">{formatRupiah(order.total)}</td>
                        <td className="purchase-history-status">
                          <span className={`badge ${statusClass(order.status)}`}>{PURCHASE_STATUS_LABEL[order.status]}</span>
                        </td>
                        <td className="actions purchase-row-actions purchase-history-actions">
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => requestOpenOrder(order)} disabled={busyId === order.id} title="Buka daftar" aria-label="Buka daftar">
                            <IconEdit size={14} />
                          </button>
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => void printSaved(order.id)} disabled={busyId === order.id} title="Cetak surat pesanan" aria-label="Cetak surat pesanan">
                            <IconPrint size={14} />
                          </button>
                          {order.status === "DRAFT" ? (
                            <button type="button" className="btn btn-secondary btn-sm purchase-row-status-action" onClick={() => void markOrdered(order)} disabled={busyId === order.id}>
                              <IconCheck size={14} /> Tandai dipesan
                            </button>
                          ) : null}
                          {order.status === "ORDERED" ? (
                            <button type="button" className="btn btn-primary btn-sm purchase-row-status-action" onClick={() => setReceiving(order)} disabled={busyId === order.id}>
                              <IconPackagePlus size={14} /> Barang datang
                            </button>
                          ) : null}
                          {order.status !== "RECEIVED" ? (
                            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleting(order)} disabled={busyId === order.id} title="Hapus daftar" aria-label="Hapus daftar" style={{ color: "var(--red)" }}>
                              <IconTrash size={14} />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

      <Modal
        open={manualOpen}
        title="Tambah barang manual"
        subtitle="Untuk barang yang belum ada di katalog atau belum memiliki kode."
        onClose={() => setManualOpen(false)}
      >
        <form onSubmit={submitManual} className="stack">
          <label className="field">
            <span>Nama barang</span>
            <input className="input" value={manualName} onChange={(event) => setManualName(event.target.value)} placeholder="Contoh: Oli mesin 1 liter" autoFocus data-modal-initial />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Jumlah</span>
              <input className="input" inputMode="numeric" value={manualQty} onChange={(event) => setManualQty(digitsOnly(event.target.value).slice(0, 6))} />
            </label>
            <label className="field">
              <span>Harga estimasi</span>
              <input className="input" inputMode="numeric" value={manualCost} onChange={(event) => setManualCost(digitsOnly(event.target.value).slice(0, 12))} placeholder="0" />
            </label>
          </div>
          <p className="field-help">Barang manual tidak menambah stok produk saat barang datang. Tambahkan stok produk secara terpisah bila sudah masuk katalog.</p>
          {manualError ? <p className="error">{manualError}</p> : null}
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setManualOpen(false)}>Batal</button>
            <button type="submit" className="btn btn-primary"><IconPlus size={14} /> Tambahkan</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={switchOrder !== null}
        title="Buka daftar lain?"
        description={
          switchOrder
            ? `Perubahan pada ${editing ? editing.number : "daftar yang sedang disusun"} belum disimpan dan akan hilang.`
            : ""
        }
        confirmLabel="Buka daftar"
        cancelLabel="Tetap di sini"
        busy={false}
        onConfirm={() => {
          const next = switchOrder;
          setSwitchOrder(null);
          if (next) void openOrder(next.id);
        }}
        onClose={() => setSwitchOrder(null)}
      />

      <ConfirmDialog
        open={resetOpen}
        title="Buang daftar dari layar?"
        description="Barang, supplier, dan catatan yang belum disimpan akan hilang. Daftar yang sudah tersimpan tetap ada di riwayat."
        confirmLabel="Buang dari layar"
        cancelLabel="Tetap di sini"
        busy={false}
        onConfirm={() => {
          resetDraft();
          setResetOpen(false);
        }}
        onClose={() => setResetOpen(false)}
      />

      <ConfirmDialog
        open={receiving !== null}
        title="Barang sudah datang?"
        description={
          receiving
            ? `Stok produk pada ${receiving.number} akan otomatis bertambah sesuai jumlah pesanan. Tindakan ini tidak bisa dibatalkan.`
            : ""
        }
        confirmLabel="Ya, tambah stok"
        cancelLabel="Belum"
        tone="primary"
        busy={confirmBusy}
        onConfirm={() => void confirmReceive()}
        onClose={() => setReceiving(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus daftar belanja?"
        description={deleting ? `${deleting.number} akan dihapus permanen. Stok tidak berubah.` : ""}
        confirmLabel="Hapus"
        busy={confirmBusy}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}