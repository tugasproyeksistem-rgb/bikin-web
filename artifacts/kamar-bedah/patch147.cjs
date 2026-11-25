const fs = require("fs");
const path = require("path");

const APP = path.join("src", "App.tsx");
const DATA = path.join("src", "components", "pembaruan.ts");
const BANNER = path.join("src", "components", "pembaruan-banner.tsx");

const IMPORT_ANCHOR = 'import { HomeRingkas } from "./components/home-ringkas";';
const JSX_ANCHOR = "<BesetBanner setTab={setTab}/>";

const src = fs.readFileSync(APP, "utf8");
const eol = src.includes("\r\n") ? "\r\n" : "\n";

if (src.includes("PembaruanBanner")) {
  console.log("Sudah terpasang, tidak ada yang diubah.");
  process.exit(0);
}
const hitung = (s, k) => s.split(k).length - 1;
if (hitung(src, IMPORT_ANCHOR) !== 1) { console.error("GAGAL: titik import tidak ditemukan tepat 1x. Tidak ada yang diubah."); process.exit(1); }
if (hitung(src, JSX_ANCHOR) !== 1) { console.error("GAGAL: titik BesetBanner tidak ditemukan tepat 1x. Tidak ada yang diubah."); process.exit(1); }
if (fs.existsSync(DATA) || fs.existsSync(BANNER)) { console.error("GAGAL: file pembaruan sudah ada. Tidak ada yang diubah."); process.exit(1); }

const dataTs = `/* src/components/pembaruan.ts
   Daftar pembaruan untuk banner di Home. Update berikutnya: tambah satu entri di PEMBARUAN.
   rilis = waktu mulai tampil; banner hilang otomatis 2x24 jam setelahnya. */

export const DURASI_MS = 2 * 24 * 60 * 60 * 1000;

export type Pembaruan = {
  id: string;
  rilis: string;
  tanggal: string;
  poin: { judul: string; isi: string }[];
  penutup?: string;
};

export const PEMBARUAN: Pembaruan[] = [
  {
    id: "2026-11-18",
    rilis: "${new Date().toISOString()}",
    tanggal: "18 November 2026",
    poin: [
      { judul: "Tabungan Lembur", isi: "saldo setiap pegawai tampil di Data Pegawai dan Pencatatan Lembur, serta berkurang otomatis saat ada pengambilan." },
      { judul: "Ambil Jam Lembur", isi: "tersedia di layar Masuk/Pulang, dengan tanggal dan jam otomatis atau manual." },
      { judul: "Riwayat Laporan", isi: "kini berbentuk kalender, cukup pilih tanggal untuk membuka laporan." },
    ],
    penutup: "Kendala atau masukan dapat disampaikan kepada admin.",
  },
];
`.replace(/\n/g, eol);

const bannerTsx = `/* src/components/pembaruan-banner.tsx
   Banner "Pembaruan Sistem" di Home. Tampil 2x24 jam sejak rilis, bisa ditutup (disimpan di perangkat). */

import { useEffect, useState } from "react";
import { Bell as IkBel, X as IkX } from "lucide-react";
import { PEMBARUAN, DURASI_MS } from "./pembaruan";

const KUNCI = "kb_pembaruan_tutup";

function bacaTutup(): string[] {
  try {
    const r = localStorage.getItem(KUNCI);
    const a = r ? JSON.parse(r) : [];
    return Array.isArray(a) ? a : [];
  } catch { return []; }
}

export function PembaruanBanner() {
  const [now, setNow] = useState(Date.now());
  const [tutup, setTutup] = useState<string[]>(bacaTutup);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const aktif = PEMBARUAN.filter(p => !tutup.includes(p.id) && now < new Date(p.rilis).getTime() + DURASI_MS);
  if (aktif.length === 0) return null;

  const tutupBanner = (id: string) => {
    const baru = [...tutup, id];
    setTutup(baru);
    try { localStorage.setItem(KUNCI, JSON.stringify(baru)); } catch { /* abaikan */ }
  };

  return (
    <>
      {aktif.map(p => (
        <div key={p.id} style={{ marginBottom: 16, padding: "14px 16px", borderRadius: 14, background: "linear-gradient(135deg,#4C1D95,#0284C7)", color: "#fff", boxShadow: "0 4px 16px rgba(76,29,149,.25)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <IkBel size={16} strokeWidth={2.2} />
            <div style={{ flex: 1, fontSize: 14, fontWeight: 800 }}>Pembaruan Sistem · {p.tanggal}</div>
            <button type="button" onClick={() => tutupBanner(p.id)} aria-label="Tutup" style={{ border: "none", background: "transparent", color: "#fff", cursor: "pointer", lineHeight: 1 }}>
              <IkX size={18} strokeWidth={2.4} />
            </button>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.55 }}>
            {p.poin.map((x, i) => (
              <li key={i}><b>{x.judul}:</b> {x.isi}</li>
            ))}
          </ul>
          {p.penutup && <div style={{ marginTop: 8, fontSize: 12, opacity: 0.9 }}>{p.penutup}</div>}
        </div>
      ))}
    </>
  );
}
`.replace(/\n/g, eol);

fs.copyFileSync(APP, APP + ".bak147");
fs.writeFileSync(DATA, dataTs);
fs.writeFileSync(BANNER, bannerTsx);

let out = src.replace(IMPORT_ANCHOR, IMPORT_ANCHOR + eol + 'import { PembaruanBanner } from "./components/pembaruan-banner";');
out = out.replace(JSX_ANCHOR, JSX_ANCHOR + eol + "          <PembaruanBanner/>");
fs.writeFileSync(APP, out);
console.log("patch147 selesai. Cadangan: " + APP + ".bak147");
