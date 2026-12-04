import { useCallback, useEffect, useState } from "react";
import { IconCustomer, IconEdit, IconPlus, IconSearch, IconX } from "../icons";
import { customersApi, type Customer, type CustomerInput } from "../customers";
import { formatRupiah } from "../products";
import { ConfirmDialog, ErrorState, Modal, digitsOnly, useToast } from "../ui";
import { humanError } from "../errors";

type FormState = {
  name: string;
  phone: string;
  address: string;
  note: string;
  active: boolean;
};

const emptyForm: FormState = { name: "", phone: "", address: "", note: "", active: true };

export default function CustomersPage() {
  const toast = useToast();
  const [rows, setRows] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState<Customer | null>(null);
  const [deactivateBusy, setDeactivateBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    customersApi
      .list(search)
      .then(setRows)
      .catch((err) => {
        const message = humanError(err);
        setLoadError(message);
      })
      .finally(() => setLoading(false));
  }, [search, toast]);

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setForm({
      name: customer.name,
      phone: customer.phone ?? "",
      address: customer.address,
      note: customer.note,
      active: customer.active,
    });
    setOpen(true);
  };

  const submit = async () => {
    const name = form.name.trim();
    if (!name) return toast("error", "Nama pelanggan wajib diisi.");
    const input: CustomerInput = {
      name,
      phone: form.phone.trim() || null,
      address: form.address.trim(),
      note: form.note.trim(),
      active: form.active,
    };
    setSaving(true);
    try {
      if (editing) {
        await customersApi.update(editing.id, input);
        toast("success", "Pelanggan diperbarui.");
      } else {
        await customersApi.create(input);
        toast("success", "Pelanggan ditambahkan.");
      }
      setOpen(false);
      load();
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async () => {
    if (!deactivating) return;
    setDeactivateBusy(true);
    try {
      await customersApi.deactivate(deactivating.id);
      toast("success", `Pelanggan "${deactivating.name}" dinonaktifkan.`);
      setDeactivating(null);
      load();
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setDeactivateBusy(false);
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Pelanggan</h1>
          <p>Data pelanggan, riwayat transaksi, dan utang.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <IconPlus size={15} /> Tambah Pelanggan
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="search-box">
          <IconSearch size={15} />
          <input
            className="input"
            aria-label="Cari nama atau telepon pelanggan"
            placeholder="Cari nama atau telepon..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <span className="small muted" style={{ marginLeft: "auto" }}>{loadError ? "—" : `${rows.length} pelanggan`}</span>
      </div>

      <section className="card">
        {loading ? (
          <div className="loading-row"><span className="spinner" /> Memuat pelanggan...</div>
        ) : loadError ? (
          <ErrorState title="Pelanggan gagal dimuat" description={loadError} onRetry={load} />
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconCustomer size={30} /></div>
            <p className="empty-title">Belum ada pelanggan</p>
            <p className="empty-description">Tambahkan pelanggan untuk transaksi utang.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table customers-table responsive-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Telepon</th>
                  <th>Alamat</th>
                  <th className="num">Transaksi</th>
                  <th className="num">Utang</th>
                  <th>Status</th>
                  <th className="actions">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((customer) => (
                  <tr key={customer.id}>
                    <td className="cell-primary">
                      <div className="product-name-cell">
                        <div className="avatar">{customer.name.slice(0, 1).toUpperCase()}</div>
                        <div>
                          <p className="name">{customer.name}</p>
                          {customer.note ? <p className="sub">{customer.note}</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="nowrap" data-label="Telepon">{customer.phone ?? <span className="muted">-</span>}</td>
                    <td className="small cell-wrap" data-label="Alamat">{customer.address || <span className="muted">-</span>}</td>
                    <td className="num" data-label="Transaksi">{customer.transactionCount}</td>
                    <td className="num" data-label="Utang">
                      {customer.totalDebt > 0 ? (
                        <span className="text-amber" style={{ fontWeight: 600 }}>{formatRupiah(customer.totalDebt)}</span>
                      ) : (
                        <span className="muted">-</span>
                      )}
                    </td>
                    <td data-label="Status">
                      {customer.active ? (
                        <span className="badge badge-success">Aktif</span>
                      ) : (
                        <span className="badge badge-neutral">Nonaktif</span>
                      )}
                    </td>
                    <td className="actions">
                      <div className="row" style={{ justifyContent: "flex-end", gap: 2 }}>
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(customer)} title="Edit" aria-label="Edit">
                          <IconEdit size={14} />
                        </button>
                        {customer.active ? (
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeactivating(customer)} title="Nonaktifkan" aria-label="Nonaktifkan" style={{ color: "var(--red)" }}>
                            <IconX size={14} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={open}
        title={editing ? "Edit Pelanggan" : "Tambah Pelanggan"}
        onClose={() => setOpen(false)}
      >
        <div className="stack">
          <label className="field">
            <span>Nama</span>
            <input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoFocus />
          </label>
          <label className="field">
            <span>Telepon</span>
            <input
              className="input"
              inputMode="tel"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: digitsOnly(event.target.value) })}
              placeholder="08xxxxxxxxxx"
            />
          </label>
          <label className="field">
            <span>Alamat</span>
            <textarea className="textarea" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
          </label>
          <label className="field">
            <span>Catatan</span>
            <input className="input" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
          </label>
          <div className="switch-row">
            <div>
              <strong style={{ fontSize: "0.78rem", display: "block" }}>Pelanggan aktif</strong>
              <span className="small muted">Hanya pelanggan aktif dapat dipilih di kasir.</span>
            </div>
            <button
              type="button"
              className={`switch ${form.active ? "on" : ""}`}
              onClick={() => setForm({ ...form, active: !form.active })}
              aria-pressed={form.active}
              aria-label="Pelanggan aktif"
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Batal</button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deactivating !== null}
        title="Nonaktifkan pelanggan?"
        description={deactivating ? `"${deactivating.name}" tidak akan muncul di kasir, tetapi riwayat transaksinya tetap tersimpan.` : ""}
        confirmLabel="Nonaktifkan"
        busy={deactivateBusy}
        onConfirm={deactivate}
        onClose={() => {
          if (!deactivateBusy) setDeactivating(null);
        }}
      />
    </div>
  );
}