import { useRef, useState } from "react";
import { authApi, ROLE_LABEL, type AuthUser } from "../auth";
import { humanError } from "../errors";
import { readCompressedImage } from "../image";
import { Modal, useToast } from "../ui";

type Props = {
  open: boolean;
  user: AuthUser;
  onClose: () => void;
  onSaved: (user: AuthUser) => void;
};

const initialsOf = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function ProfileDialog({ open, user, onClose, onSaved }: Props) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  async function apply(avatar: string | null) {
    setBusy(true);
    try {
      onSaved(await authApi.updateMyAvatar(avatar));
      toast("success", avatar ? "Foto profil diperbarui." : "Foto profil dihapus.");
    } catch (err) {
      toast("error", humanError(err));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const data = await readCompressedImage(file);
      setBusy(false);
      await apply(data);
    } catch (err) {
      setBusy(false);
      toast("error", humanError(err));
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Modal
      open={open}
      title="Profil saya"
      subtitle={`${ROLE_LABEL[user.role]} · @${user.username}`}
      onClose={onClose}
    >
      <div className="profile-head">
        <div className="profile-photo">
          {user.avatar ? (
            <img src={user.avatar} alt={`Foto profil ${user.name}`} />
          ) : (
            <span aria-hidden="true">{initialsOf(user.name) || "RM"}</span>
          )}
        </div>
        <div className="profile-copy">
          <strong>{user.name}</strong>
          <span>Foto ini tampil di menu samping dan daftar pengguna.</span>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(event) => void pick(event.target.files?.[0])}
      />

      <div className="profile-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Menyimpan..." : user.avatar ? "Ganti foto" : "Unggah foto"}
        </button>
        {user.avatar ? (
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => void apply(null)}
          >
            Hapus foto
          </button>
        ) : null}
      </div>
      <p className="profile-hint">JPG atau PNG, maksimal 8 MB. Foto diperkecil otomatis agar aplikasi tetap ringan.</p>
    </Modal>
  );
}
