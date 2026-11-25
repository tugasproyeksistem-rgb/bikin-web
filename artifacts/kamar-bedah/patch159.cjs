/* patch159.cjs — Tab "Laporan Harian OK": form dibuat 4 langkah supaya tidak panjang ke bawah.
     1 Shift   : tanggal, shift, dari/ke  +  1. Ringkasan
     2 Operasi : 2. Jadwal operasi  +  3. Rencana operasi
     3 Kondisi : 4. Peralatan & kamar  +  5. Stok & bahan  +  6. Kejadian
     4 Serah Terima : 7. Serah terima (+ tombol Lihat preview)  +  Unduh Excel
   MURNI TAMPILAN: semua isian, state, validasi, simpan, dan format data TIDAK diubah.
   Semua kartu tetap ada di halaman (hanya disembunyikan per langkah), jadi tidak ada data yang hilang.

   Pakai (dari folder artifacts/kamar-bedah):  node patch159.cjs
   Cadangan otomatis: src/components/view-laporan-harian.tsx.bak159
   Kalau satu titik sambung saja tidak cocok, script berhenti dan TIDAK menulis apa pun. */

const fs = require("fs");
const path = require("path");

const VIEW = path.join(__dirname, "src", "components", "view-laporan-harian.tsx");
const KOMP = path.join(__dirname, "src", "components", "langkah-bertahap.tsx");

function gagal(pesan) { console.error(pesan); process.exit(1); }

if (!fs.existsSync(VIEW)) gagal("src/components/view-laporan-harian.tsx tidak ditemukan. Jalankan dari folder artifacts/kamar-bedah.");
if (fs.existsSync(KOMP)) gagal("langkah-bertahap.tsx sudah ada. Patch ini sepertinya sudah pernah dipasang. Dibatalkan.");

let src = fs.readFileSync(VIEW, "utf8");
if (src.includes("FormBertahap")) gagal("view-laporan-harian.tsx sudah memakai FormBertahap. Dibatalkan.");

const countOf = (re) => {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  return (src.match(new RegExp(re.source, flags)) || []).length;
};
const mustBeOne = (nama, re) => {
  const n = countOf(re);
  if (n !== 1) gagal("TITIK SAMBUNG '" + nama + "' ditemukan " + n + " kali (harus 1). Dibatalkan, tidak ada yang diubah.");
};

const ISI_KOMP = String.raw`/* src/components/langkah-bertahap.tsx
   Pembungkus form bertahap: indikator langkah yang bisa diketuk, tombol Kembali/Lanjut, dan hanya
   satu kelompok kartu yang tampil sekali waktu. Semua kartu tetap ter-render (hanya disembunyikan),
   sehingga isian dan state di dalamnya tidak hilang saat pindah langkah. */
import { useState, Children } from "react";
import type { ReactNode } from "react";

interface Props {
  labels: string[];        // nama tiap langkah di indikator
  groups: number[][];      // indeks anak (kartu) yang tampil di tiap langkah
  warna?: string;          // warna utama (hex)
  children: ReactNode;
}

export function FormBertahap({ labels, groups, warna, children }: Props) {
  const [langkah, setLangkah] = useState<number>(1);
  const w = warna || "#0369A1";
  const anak = Children.toArray(children);
  const total = labels.length;

  const pindah = (n: number) => {
    setLangkah(Math.max(1, Math.min(total, n)));
    setTimeout(() => {
      try { document.getElementById("kb-langkah-bar-lh")?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* abaikan */ }
    }, 60);
  };

  return (
    <>
      <div id="kb-langkah-bar-lh" style={{ display: "flex", gap: 6, marginBottom: 12 }}>
        {labels.map((lb, i) => {
          const n = i + 1;
          const aktif = langkah === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => pindah(n)}
              style={{ flex: 1, padding: "8px 2px", borderRadius: 10, border: "2px solid " + (aktif ? w : "#D1D5DB"), background: aktif ? w + "14" : "#FAFBFD", color: aktif ? w : "#6B7280", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", lineHeight: 1.35 }}
            >
              <div style={{ fontSize: 15 }}>{n}</div>{lb}
            </button>
          );
        })}
      </div>

      {groups.map((g, i) => (
        <div key={i} style={{ display: langkah === i + 1 ? "block" : "none" }}>
          {g.map((j) => anak[j])}
        </div>
      ))}

      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        {langkah > 1 && (
          <button type="button" onClick={() => pindah(langkah - 1)} style={{ flex: 1, padding: "14px", borderRadius: 10, border: "2px solid #9CA3AF", background: "#fff", color: "#374151", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>← Kembali</button>
        )}
        {langkah < total && (
          <button type="button" onClick={() => pindah(langkah + 1)} style={{ flex: 2, padding: "14px", borderRadius: 10, border: "none", background: w, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Lanjut →</button>
        )}
      </div>
    </>
  );
}
`;

// ------------------------------------------------------------ titik sambung
const reImport = /import type \{ ShiftKey, LaporanHarian, JadwalRow, RencanaRow, KandidatRow \} from "\.\.\/utils\/laporan-harian";/;
const reAwal = /<div className="kb-lap-kiri">(\s*)<Card>(\s*)<SH label="Laporan Harian OK" \/>/;
const reAkhir = /(<\/Card>)(\s*)(<\/div>)(\s*)(<div className="kb-lap-kanan">)/;

mustBeOne("import tipe laporan-harian", reImport);
mustBeOne("awal kolom kiri form", reAwal);
mustBeOne("akhir kolom kiri form", reAkhir);

// Pengaman: harus tepat 9 kartu di antara dua titik sambung (indeks kelompok bergantung pada ini).
{
  const a = src.search(reAwal);
  const b = src.search(reAkhir);
  if (a < 0 || b < 0 || b <= a) gagal("Urutan titik sambung tidak masuk akal. Dibatalkan.");
  const tengah = src.slice(a, b + 7); // termasuk </Card> terakhir
  const jumlahKartu = (tengah.match(/<Card[\s>]/g) || []).length;
  if (jumlahKartu !== 9) gagal("Jumlah kartu di form = " + jumlahKartu + " (harus 9). Dibatalkan, kabari saya.");
}

// ================================================================== terapkan
src = src.replace(reImport, (m) => m + '\nimport { FormBertahap } from "./langkah-bertahap";');

src = src.replace(reAwal, (m, w1, w2) =>
  '<div className="kb-lap-kiri">' + w1 +
  '<FormBertahap labels={["Shift", "Operasi", "Kondisi", "Serah Terima"]} groups={[[0, 1], [2, 3], [4, 5, 6], [7, 8]]} warna={C.p}>' + w1 +
  '<Card>' + w2 + '<SH label="Laporan Harian OK" />');

src = src.replace(reAkhir, (m, c, w1, d1, w2, kanan) => c + w1 + "</FormBertahap>" + w1 + d1 + w2 + kanan);

// Samakan akhir baris dengan file asli (CRLF/LF) untuk sisipan import
if (src.includes("\r\n")) src = src.replace(/\r?\n/g, "\r\n");

fs.copyFileSync(VIEW, VIEW + ".bak159");
fs.writeFileSync(VIEW, src, "utf8");
fs.writeFileSync(KOMP, ISI_KOMP, "utf8");

console.log("Patch159 terpasang.");
console.log("  diubah : src/components/view-laporan-harian.tsx (cadangan: .bak159)");
console.log("  baru   : src/components/langkah-bertahap.tsx");
console.log("Berikutnya: typecheck, build, commit, deploy seperti biasa.");
