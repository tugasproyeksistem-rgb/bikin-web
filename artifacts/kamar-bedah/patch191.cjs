const fs = require("fs");
const file = "src/components/view-laporan-kepala-jaga.tsx";
let s = fs.readFileSync(file, "utf8");

const KATIM = String.raw`/* Nama Katim tiap shift pada satu tanggal, diambil dari Laporan Harian OK tanggal itu (tanpa mengubah data tersimpan).
   Petugas shift lama = Katim shift asal serah terima. Petugas shift baru = Katim shift tujuan, kecuali serah terima
   melewati pergantian hari (siang ke pagi, malam ke pagi) karena itu Katim hari berikutnya. */
function susunKatim(listHarian: LaporanHarian[], tgl: string, v1: any): Record<string, string> {
  const urut = ["pagi", "siang", "malam"];
  const hasil: Record<string, string> = {};
  const hariIni: any[] = (listHarian || []).filter((l: any) => l && l.tanggal === tgl);
  const semua: any[] = v1 ? hariIni.concat([v1]) : hariIni;
  const isi = (k: any, v: any) => { const s = String(v || "").trim(); if (k && s && !hasil[String(k)]) hasil[String(k)] = s; };
  semua.forEach((l: any) => isi(l.dari, l.lama));
  semua.forEach((l: any) => { if (urut.indexOf(String(l.ke)) > urut.indexOf(String(l.dari))) isi(l.ke, l.baru); });
  return hasil;
}

`;

const TTD = String.raw`      <div style={{ display: "flex", gap: 10, marginTop: 22, fontSize: 15, textAlign: "center" }}>
        {[
          ...(String(d.shiftTeks || "").indexOf("Malam") >= 0 ? ["pagi", "siang", "malam"] : ["pagi", "siang"]).map((k: string) => ({ judul: "Katim " + (SHIFT_LABEL as any)[k], nama: String((katim || {})[k] || "") })),
          { judul: "Mengetahui / Kepala Kamar Bedah", nama: String(L?.kepala || "") },
        ].map((it: { judul: string; nama: string }) => {
          const paraf = parafDari && it.nama ? parafDari(it.nama) : "";
          return (
            <div key={it.judul} style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{it.judul}</div>
              <div style={{ height: 78, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {paraf ? <img src={paraf} alt="paraf" style={{ maxHeight: 74, maxWidth: "92%", objectFit: "contain" }} /> : null}
              </div>
              <div style={{ borderTop: "1px solid #111", paddingTop: 3 }}>Nama Jelas: <b>{it.nama || "........................"}</b></div>
            </div>
          );
        })}
      </div>`;

/* ---- penggantian satu baris (harus tepat 1 baris cocok) ---- */
let baris = s.split("\n");
function ubahBaris(cocok, ganti, nama) {
  const idx = [];
  baris.forEach((b, i) => { if (cocok(b.trim())) idx.push(i); });
  if (idx.length !== 1) { console.error("GAGAL: baris '" + nama + "' ditemukan " + idx.length + "x (harus 1x)"); process.exit(1); }
  const i = idx[0];
  const sisip = (baris[i].match(/^\s*/) || [""])[0];
  if (ganti === null) baris.splice(i, 1);
  else baris.splice(i, 1, ...ganti.map((g) => sisip + g));
}
ubahBaris((t) => t === '{baris("Shift", d.shiftTeks, "38%")}', null, "baris Shift");
ubahBaris((t) => t.startsWith('{baris("Serah terima", L ?'), null, "baris Serah terima");
ubahBaris((t) => t === 'out.push(`Tanggal: ${tanggalPanjang(d.tanggal)}`, `Shift: ${d.shiftTeks}`);', ['out.push("Tanggal: " + tanggalPanjang(d.tanggal));'], "teks Tanggal dan Shift");
ubahBaris((t) => t.startsWith('out.push(`Serah terima:'), null, "teks Serah terima");
ubahBaris((t) => t.startsWith('out.push(`Petugas Shift Lama:'), [
  'const urutK = String(d.shiftTeks || "").indexOf("Malam") >= 0 ? ["pagi", "siang", "malam"] : ["pagi", "siang"];',
  'urutK.forEach((k) => out.push("Katim " + (SHIFT_LABEL as any)[k] + ": " + String((katim || {})[k] || "-")));',
  'out.push("Mengetahui / Kepala Kamar Bedah: " + x(L?.kepala));',
], "teks Petugas Shift");
ubahBaris((t) => t.startsWith('if ((r.perawat || []).length) out.push('), [
  baris.find((b) => b.trim().startsWith('if ((r.perawat || []).length) out.push(')).trim(),
  'if (r.keterangan) out.push("   Keterangan: " + r.keterangan);',
], "teks Perawat");
s = baris.join("\n");

/* ---- penggantian teks biasa ---- */
function cek(a, n) {
  const c = s.split(a).length - 1;
  if (n === 0 ? c < 1 : c !== n) { console.error("GAGAL: anchor " + c + "x -> " + a.slice(0, 80)); process.exit(1); }
}
const ganti = [
  ['function buatTeks(d: any, mask: (s: string) => string): string {', 'function buatTeks(d: any, mask: (s: string) => string, katim?: Record<string, string>): string {', 1],
  ['function Lembar2({ d, mask, cytoIds }: { d: any; mask: (s: string) => string; cytoIds?: Set<string> }) {',
   KATIM + 'function Lembar2({ d, mask, cytoIds, katim, parafDari }: { d: any; mask: (s: string) => string; cytoIds?: Set<string>; katim?: Record<string, string>; parafDari?: (nama: string) => string }) {', 1],
  ['const kepalaTabel = ["No", "Jam", "Nama Pasien", "Jenis Operasi", "Dokter Operator", "Dokter Anestesi", "Perawat"];',
   'const kepalaTabel = ["No", "Jam", "Nama Pasien", "Jenis Operasi", "Dokter Operator", "Dokter Anestesi", "Perawat", "Keterangan"];', 1],
  ['const kepalaLebar = ["5%", "8%", "17%", "20%", "14%", "14%", "22%"];',
   'const kepalaLebar = ["4%", "7%", "14%", "17%", "13%", "12%", "18%", "15%"];', 1],
  ['[String(i + 1), r.jam, pasienCyto(r.opId, mask(r.pasien)), r.jenis, r.operator, r.anestesi, perawatSel(r.perawat)]',
   '[String(i + 1), r.jam, pasienCyto(r.opId, mask(r.pasien)), r.jenis, r.operator, r.anestesi, perawatSel(r.perawat), r.keterangan || ""]', 1],
  ['const tampil: any = lihat || live;', 'const tampil: any = lihat || live;\n  const katim = susunKatim(harian, String(tampil.tanggal), tampil.v1);', 1],
  ['<Lembar2 d={tampil} mask={mask} cytoIds={cytoIds} />', '<Lembar2 d={tampil} mask={mask} cytoIds={cytoIds} katim={katim} />', 1],
  ['buatTeks(tampil, mask)', 'buatTeks(tampil, mask, katim)', 0],
];
ganti.forEach(([a, , n]) => cek(a, n));

/* ---- blok tanda tangan: dari <div ... marginTop: 22 ...> sampai awal ViewLaporanKepalaJaga ---- */
const MULAI = '<div style={{ display: "flex", gap: 10, marginTop: 22, fontSize: 15, textAlign: "center" }}>';
const AKHIR = 'export function ViewLaporanKepalaJaga(';
cek(MULAI, 1); cek(AKHIR, 1);
const a = s.indexOf(MULAI), b = s.indexOf(AKHIR);
const blok = s.slice(a, b);
if (b <= a || blok.length > 2000 || !blok.includes("Petugas Shift Lama")) { console.error("GAGAL: blok tanda tangan tidak sesuai dugaan (" + blok.length + " karakter), tidak diubah"); process.exit(1); }

fs.writeFileSync(file + ".bak191", fs.readFileSync(file, "utf8"));
s = s.slice(0, a) + TTD.replace(/^\s+/, "") + "\n    </div>\n  );\n}\n\n" + s.slice(b);
ganti.forEach(([dari, ke]) => { s = s.split(dari).join(ke); });
fs.writeFileSync(file, s);
console.log("OK " + file);
