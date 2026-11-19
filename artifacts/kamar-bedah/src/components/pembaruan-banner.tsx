/* src/components/pembaruan-banner.tsx
   Kartu "Pembaruan Sistem" di Home. Pesan ditulis admin (tab Pengumuman) dan disimpan di
   kamar_bedah_config (key "pembaruan"). Entri statis di pembaruan.ts tetap tampil sampai habis waktunya.
   Tanpa tombol tutup: hilang otomatis saat waktu berakhir. */

import { useEffect, useState } from "react";
import { Bell as IkBel } from "lucide-react";
import { SUPA_CLIENT } from "../services/supabase";
import { PEMBARUAN, DURASI_MS } from "./pembaruan";

export const PENUTUP_PEMBARUAN = "Kendala atau masukan dapat disampaikan kepada admin.";

export const labelTanggalId = (iso: string) => {
  try { return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }); } catch { return ""; }
};

export function KartuPembaruan({ judul, tanggal, poin, penutup }: any) {
  return (
    <div style={{ marginBottom: 16, padding: "14px 16px", borderRadius: 14, background: "linear-gradient(135deg,#4C1D95,#0284C7)", color: "#fff", boxShadow: "0 4px 16px rgba(76,29,149,.25)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <IkBel size={16} strokeWidth={2.2} />
        <div style={{ flex: 1, fontSize: 14, fontWeight: 800 }}>{judul || "Pembaruan Sistem"} · {tanggal}</div>
      </div>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.55 }}>
        {(poin || []).map((x: any, i: number) => (
          <li key={i}><b>{x.judul}</b>{x.isi ? ": " + x.isi : ""}</li>
        ))}
      </ul>
      {penutup && <div style={{ marginTop: 8, fontSize: 12, opacity: 0.9 }}>{penutup}</div>}
    </div>
  );
}

export function PembaruanBanner() {
  const [now, setNow] = useState(Date.now());
  const [dbMsg, setDbMsg] = useState<any>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let batal = false;
    const ambil = async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key", "pembaruan");
        const v = r && r.data && r.data[0] ? r.data[0].value : null;
        if (!batal) setDbMsg(v ? JSON.parse(v) : null);
      } catch { /* abaikan */ }
    };
    ambil();
    const t = setInterval(ambil, 300000);
    const saatAktif = () => { if (document.visibilityState === "visible") ambil(); };
    document.addEventListener("visibilitychange", saatAktif);
    return () => { batal = true; clearInterval(t); document.removeEventListener("visibilitychange", saatAktif); };
  }, []);

  const kartu: any[] = [];
  if (dbMsg && dbMsg.aktif !== false && now < new Date(dbMsg.berakhir).getTime()) {
    kartu.push({
      key: "db-" + dbMsg.terbit,
      judul: dbMsg.judul,
      tanggal: labelTanggalId(dbMsg.terbit),
      poin: (dbMsg.poin || []).map((x: any) => ({ judul: x.nama, isi: x.manfaat })),
      penutup: PENUTUP_PEMBARUAN,
    });
  }
  PEMBARUAN.filter(p => now < new Date(p.rilis).getTime() + DURASI_MS).forEach(p => {
    kartu.push({ key: p.id, judul: "Pembaruan Sistem", tanggal: p.tanggal, poin: p.poin, penutup: p.penutup });
  });
  const tampil = kartu.slice(0, 2);
  if (tampil.length === 0) return null;

  return (
    <>
      {tampil.map(k => (
        <KartuPembaruan key={k.key} judul={k.judul} tanggal={k.tanggal} poin={k.poin} penutup={k.penutup} />
      ))}
    </>
  );
}
