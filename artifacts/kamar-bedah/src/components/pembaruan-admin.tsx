/* src/components/pembaruan-admin.tsx
   Formulir admin (tab Pengumuman): tulis pesan "Pembaruan Sistem" yang tampil di Home.
   Disimpan di kamar_bedah_config, key "pembaruan" (satu baris, tidak mengubah baris lain). */

import { useEffect, useState } from "react";
import { SUPA_CLIENT } from "../services/supabase";
import { C, iS } from "../constants";
import { Card, SH, Btn } from "./primitives";
import { KartuPembaruan, PENUTUP_PEMBARUAN, labelTanggalId } from "./pembaruan-banner";

const KUNCI = "pembaruan";
const PILIHAN_HARI = [1, 3, 7];
const poinKosong = () => [0, 1, 2, 3].map(() => ({ nama: "", manfaat: "" }));
const labelWaktu = (iso: string) => {
  try { return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); } catch { return ""; }
};

export function PembaruanAdmin({ role, showToast }: any) {
  const [judul, setJudul] = useState("Pembaruan Sistem");
  const [poin, setPoin] = useState<any[]>(poinKosong());
  const [hari, setHari] = useState(3);
  const [aktif, setAktif] = useState<any>(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    if (role !== "admin") return;
    let batal = false;
    (async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key", KUNCI);
        const v = r && r.data && r.data[0] ? r.data[0].value : null;
        if (!v || batal) return;
        const o = JSON.parse(v);
        if (o && o.aktif !== false && Date.now() < new Date(o.berakhir).getTime()) {
          setAktif(o);
          setJudul(o.judul || "Pembaruan Sistem");
          const p = (o.poin || []).slice(0, 4);
          while (p.length < 4) p.push({ nama: "", manfaat: "" });
          setPoin(p);
        }
      } catch { /* abaikan */ }
    })();
    return () => { batal = true; };
  }, [role]);

  if (role !== "admin") return null;

  const ubahPoin = (i: number, kolom: string, nilai: string) =>
    setPoin(poin.map((p, k) => (k === i ? { ...p, [kolom]: nilai } : p)));

  const bersih = poin
    .map(p => ({ nama: String(p.nama || "").trim(), manfaat: String(p.manfaat || "").trim() }))
    .filter(p => p.nama);

  const tulis = async (o: any) => {
    const r: any = await SUPA_CLIENT.from("kamar_bedah_config").upsert(
      { key: KUNCI, value: JSON.stringify(o), updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
    return !(r && r.error);
  };

  const simpan = async (ubah: boolean) => {
    if (!bersih.length) { if (showToast) showToast("Isi minimal satu poin (nama fitur)"); return; }
    const now = new Date();
    const o = {
      judul: judul.trim() || "Pembaruan Sistem",
      poin: bersih,
      terbit: ubah && aktif ? aktif.terbit : now.toISOString(),
      berakhir: ubah && aktif ? aktif.berakhir : new Date(now.getTime() + hari * 86400000).toISOString(),
      aktif: true,
    };
    setSibuk(true);
    const ok = await tulis(o);
    setSibuk(false);
    if (ok) { setAktif(o); if (showToast) showToast(ubah ? "Data berhasil disimpan" : "Pesan pembaruan diterbitkan"); }
    else if (showToast) showToast("Gagal menyimpan pesan pembaruan");
  };

  const tarik = async () => {
    if (!aktif) return;
    if (!window.confirm("Tarik pesan pembaruan dari Home sekarang?")) return;
    setSibuk(true);
    const ok = await tulis({ ...aktif, aktif: false });
    setSibuk(false);
    if (ok) { setAktif(null); if (showToast) showToast("Pesan pembaruan ditarik"); }
    else if (showToast) showToast("Gagal menarik pesan pembaruan");
  };

  return (
    <Card style={{ marginTop: 12 }}>
      <SH label="Pesan Pembaruan Sistem (tampil di Home)" />
      {aktif && (
        <div style={{ fontSize: 12, color: C.tL, marginBottom: 8 }}>
          Sedang tampil di Home sampai {labelWaktu(aktif.berakhir)}.
        </div>
      )}
      <div style={{ marginBottom: 8 }}>
        <input style={iS} maxLength={40} value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Judul" />
      </div>
      {poin.map((p, i) => (
        <div key={i} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <input style={{ ...iS, flex: 1, minWidth: 140 }} maxLength={40} value={p.nama} onChange={(e) => ubahPoin(i, "nama", e.target.value)} placeholder={"Nama fitur " + (i + 1) + " (contoh: Tabungan Lembur)"} />
          <input style={{ ...iS, flex: 3, minWidth: 220 }} maxLength={120} value={p.manfaat} onChange={(e) => ubahPoin(i, "manfaat", e.target.value)} placeholder="Manfaat (contoh: saldo tampil di Data Pegawai)" />
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Lama tampil:</span>
        {PILIHAN_HARI.map(h => (
          <Btn key={h} sm outline={hari !== h} onClick={() => setHari(h)}>{h} hari</Btn>
        ))}
        {aktif && <span style={{ fontSize: 11, color: C.tL }}>(berlaku untuk Terbitkan ulang)</span>}
      </div>
      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Pratinjau</div>
      {bersih.length > 0
        ? <KartuPembaruan judul={judul.trim() || "Pembaruan Sistem"} tanggal={labelTanggalId(new Date().toISOString())} poin={bersih.map(x => ({ judul: x.nama, isi: x.manfaat }))} penutup={PENUTUP_PEMBARUAN} />
        : <div style={{ fontSize: 12, color: C.tL, marginBottom: 12 }}>Isi minimal satu poin untuk melihat pratinjau.</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {!aktif && <Btn onClick={() => simpan(false)} disabled={sibuk}>Terbitkan</Btn>}
        {aktif && <Btn onClick={() => simpan(true)} disabled={sibuk}>Simpan perubahan</Btn>}
        {aktif && <Btn outline onClick={() => simpan(false)} disabled={sibuk}>Terbitkan ulang</Btn>}
        {aktif && <Btn outline onClick={tarik} disabled={sibuk}>Tarik pesan</Btn>}
      </div>
    </Card>
  );
}
