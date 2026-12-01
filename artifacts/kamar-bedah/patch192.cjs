const fs = require("fs");
function baca(f) { return fs.readFileSync(f, "utf8"); }
function wajib(s, a, n, nama) { const c = s.split(a).length - 1; if (c !== n) { console.error("GAGAL " + nama + ": anchor " + c + "x (harus " + n + "x) -> " + a.slice(0, 80)); process.exit(1); } }

const FU = "src/utils/laporan-kepala-jaga-excel.ts";
const FP = "src/utils/paraf-ttd.ts";
const FK = "src/components/view-laporan-kepala-jaga.tsx";
const FA = "src/App.tsx";
if (fs.existsSync(FP)) { console.error("GAGAL: paraf-ttd.ts sudah ada (patch ini sudah pernah dijalankan?)"); process.exit(1); }

/* ===== A. file baru: paraf-ttd.ts ===== */
const PARAF = String.raw`/* Paraf digital pegawai (dari Data Pegawai > Lembur) untuk tanda tangan di laporan.
   Hanya membaca data pegawai; tidak mengubah data apa pun. Pencocokan lewat nama (huruf besar-kecil, titik, dan spasi ganda diabaikan). */
export interface ParafExcel { base64: string; ext: "png" | "jpeg" | "gif"; w: number; h: number; }

export const kunciNama = (n: unknown): string =>
  String(n || "").split(",")[0].toLowerCase().replace(/\./g, " ").replace(/\s+/g, " ").trim();

/* Kembalikan fungsi: nama -> paraf (data URL atau tautan gambar), atau "" kalau tidak ada. Hanya kecocokan nama yang persis. */
export function buatPencarianParaf(lemburPegawai: any[] | undefined): (nama: string) => string {
  const peta: Record<string, string> = {};
  (lemburPegawai || []).forEach((p: any) => {
    const k = kunciNama(p && p.name);
    if (k && p && p.paraf && !peta[k]) peta[k] = String(p.paraf);
  });
  return (nama: string) => peta[kunciNama(nama)] || "";
}

async function muatGambar(src: string): Promise<ParafExcel | null> {
  try {
    let dataUrl = String(src);
    if (!dataUrl.startsWith("data:")) {
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      dataUrl = await new Promise<string>((ok, gagal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = () => gagal(new Error("baca paraf")); fr.readAsDataURL(blob); });
    }
    const jenis = ((dataUrl.match(/^data:image\/(png|jpeg|jpg|gif)/i) || [])[1] || "png").toLowerCase();
    const ext = (jenis === "jpg" ? "jpeg" : jenis) as "png" | "jpeg" | "gif";
    const dim = await new Promise<{ w: number; h: number }>((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth || 3, h: im.naturalHeight || 1 }); im.onerror = () => res({ w: 3, h: 1 }); im.src = dataUrl; });
    return { base64: dataUrl, ext, w: dim.w, h: dim.h };
  } catch { return null; }
}

/* Siapkan gambar paraf untuk daftar nama (dipakai saat membuat Excel). Nama tanpa paraf dilewati. */
export async function siapkanParafExcel(nama: string[], cari: (n: string) => string): Promise<(n: string) => ParafExcel | null> {
  const peta: Record<string, ParafExcel> = {};
  const unik = nama.map((x) => String(x || "").trim()).filter((x, i, a) => x && a.indexOf(x) === i);
  for (const n of unik) {
    const src = cari(n);
    if (!src) continue;
    const g = await muatGambar(src);
    if (g) peta[kunciNama(n)] = g;
  }
  return (n: string) => peta[kunciNama(n)] || null;
}
`;

/* ===== B. Excel Kepala Jaga ===== */
let u = baca(FU);
const BAGI = String.raw`/* Bagi kolom 1..N jadi k blok dengan lebar kira-kira sama (untuk blok tanda tangan). */
function bagiKolom(k: number): [number, number][] {
  const total = W.reduce((a, b) => a + b, 0);
  const hasil: [number, number][] = [];
  let mulai = 1, kum = 0;
  for (let b = 1; b <= k; b++) {
    let akhir = N;
    if (b < k) {
      const target = (total * b) / k;
      akhir = mulai;
      let cum = kum + W[mulai - 1];
      while (akhir < N - (k - b) && cum + W[akhir] / 2 <= target) { akhir++; cum += W[akhir - 1]; }
    }
    hasil.push([mulai, akhir]);
    for (let c = mulai; c <= akhir; c++) kum += W[c - 1];
    mulai = akhir + 1;
  }
  return hasil;
}

`;

const TTD = String.raw`const r1 = ws.addRow([]);
  const r2 = ws.addRow([]);
  const r3 = ws.addRow([]);
  r2.height = 84;
  const katim: Record<string, string> = info && info.katimUntuk ? info.katimUntuk(d) : {};
  const urutK = String(d.shiftTeks || "").indexOf("Malam") >= 0 ? ["pagi", "siang", "malam"] : ["pagi", "siang"];
  const item: [string, string][] = urutK.map((k) => ["Katim " + (SHIFT_LABEL as any)[k], String(katim[k] || "")] as [string, string]);
  item.push(["Mengetahui / Kepala Kamar Bedah", String(L?.kepala || "")]);
  const kolom = bagiKolom(item.length);
  item.forEach(([jdl, nm], i) => {
    const [c1, c2] = kolom[i];
    [r1, r2, r3].forEach((r) => ws.mergeCells(r.number, c1, r.number, c2));
    const a = r1.getCell(c1);
    a.value = jdl; a.font = font(true); a.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    const c = r3.getCell(c1);
    c.value = "Nama Jelas: " + (t(nm) || "........................");
    c.font = font(true); c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = { top: { style: "thin" } };
    const p = nm && info && info.parafUntuk ? info.parafUntuk(nm) : null;
    if (p) {
      let lebarBlok = 0;
      for (let k = c1; k <= c2; k++) lebarBlok += W[k - 1] * 7 + 5;
      const skala = Math.min((lebarBlok * 0.9) / p.w, 74 / p.h);
      const iw = Math.max(10, Math.round(p.w * skala)), ih = Math.max(10, Math.round(p.h * skala));
      let sisa = (lebarBlok - iw) / 2, col = c1 - 1;
      for (let k = c1; k <= c2; k++) { const px = W[k - 1] * 7 + 5; if (sisa < px) { col = k - 1 + sisa / px; break; } sisa -= px; }
      const idGambar = wb.addImage({ base64: p.base64, extension: p.ext });
      ws.addImage(idGambar, { tl: { col, row: r2.number - 1 + Math.max(0, (112 - ih) / 2) / 112 }, ext: { width: iw, height: ih } });
    }
  });
}

`;

const INFO = String.raw`export interface InfoExcelKJ {
  cytoIds?: Set<string>;
  /* nama Katim per shift untuk satu laporan, dan paraf yang sudah disiapkan (opsional) */
  katimUntuk?: (d: any) => Record<string, string>;
  parafUntuk?: (nama: string) => ParafExcel | null;
}`;

const ganti = [
  ['const W = [12, 9, 24, 26, 22, 22, 34];', 'const W = [12, 9, 24, 26, 22, 22, 34, 30];'],
  ['import type { LaporanHarian } from "./laporan-harian";', 'import type { LaporanHarian } from "./laporan-harian";\nimport type { ParafExcel } from "./paraf-ttd";'],
  ['export interface InfoExcelKJ { cytoIds?: Set<string>; }', INFO],
  ['const kepala = ["No", "Jam", "Nama Pasien", "Jenis Operasi", "Dokter Operator", "Dokter Anestesi", "Perawat"];',
   'const kepala = ["No", "Jam", "Nama Pasien", "Jenis Operasi", "Dokter Operator", "Dokter Anestesi", "Perawat", "Keterangan"];'],
  [String.raw`[String(i + 1), r.jam, r.pasien, r.jenis, r.operator, r.anestesi, (r.perawat || []).join("\n")]`,
   String.raw`[String(i + 1), r.jam, r.pasien, r.jenis, r.operator, r.anestesi, (r.perawat || []).join("\n"), r.keterangan]`],
  ['tandaiCyto(ws, awalB + 2, (d.besok || []).map((r: any) => ada(r.opId)), 7);',
   'if ((d.besok || []).length) { for (let rr = awalB + 1; rr <= ws.rowCount; rr++) { ws.getCell(rr, 8).border = TIPIS; ws.mergeCells(rr, 7, rr, 8); } }\n  tandaiCyto(ws, awalB + 2, (d.besok || []).map((r: any) => ada(r.opId)), 7);'],
  ['function tambahSheet(', BAGI + 'function tambahSheet('],
];

ganti.forEach(([a], i) => wajib(u, a, 1, "excel#" + i));
const MULAI = "const r1 = ws.addRow([]);";
const AKHIR = "export function buatWorkbookKepalaJaga(";
wajib(u, MULAI, 1, "blok tanda tangan Excel"); wajib(u, AKHIR, 1, "akhir blok");
const ia = u.indexOf(MULAI), ib = u.indexOf(AKHIR);
const blokU = u.slice(ia, ib);
if (ib <= ia || blokU.length > 2500 || !blokU.includes("Petugas Shift Lama")) { console.error("GAGAL: blok tanda tangan Excel tidak sesuai dugaan (" + blokU.length + " karakter)"); process.exit(1); }
u = u.slice(0, ia) + TTD + u.slice(ib);
ganti.forEach(([dari, ke]) => { u = u.split(dari).join(ke); });
let barisU = u.split("\n");
function hapusBaris(cocok, nama) {
  const idx = []; barisU.forEach((x, i) => { if (cocok(x.trim())) idx.push(i); });
  if (idx.length !== 1) { console.error("GAGAL: baris '" + nama + "' ditemukan " + idx.length + "x (harus 1x)"); process.exit(1); }
  barisU.splice(idx[0], 1);
}
hapusBaris((x) => x === 'kv(ws, "Shift", d.shiftTeks);', "kv Shift");
hapusBaris((x) => x.startsWith('kv(ws, "Serah terima"'), "kv Serah terima");
u = barisU.join("\n");

/* ===== C. komponen Laporan Kepala Jaga ===== */
let k = baca(FK);
const BANGUN = String.raw`const katim = susunKatim(harian, String(tampil.tanggal), tampil.v1);
  const cariParaf = buatPencarianParaf(lemburPegawai);
  /* Susun workbook Excel Kepala Jaga: nama Katim dari Laporan Harian OK dan foto paraf dari Data Pegawai. */
  const bangunWbKJ = async (list: any[]) => {
    const katimUntuk = (d: any) => susunKatim(harian, String(d.tanggal), d.v1);
    const nama: string[] = [];
    list.forEach((d: any) => {
      const kt = katimUntuk(d);
      Object.keys(kt).forEach((x) => nama.push(kt[x]));
      if (d.v1 && d.v1.kepala) nama.push(String(d.v1.kepala));
    });
    const cari = await siapkanParafExcel(nama, cariParaf);
    return buatWorkbookKepalaJaga(list, { cytoIds, katimUntuk, parafUntuk: cari });
  };`;
const IMPOR = 'import { buatWorkbookKepalaJaga } from "../utils/laporan-kepala-jaga-excel";';
const K = [
  [IMPOR, IMPOR + '\nimport { buatPencarianParaf, siapkanParafExcel } from "../utils/paraf-ttd";'],
  ["export function ViewLaporanKepalaJaga({ ops, roster, staff, showToast, role, privacyMode, dbxCfg }: any) {", "export function ViewLaporanKepalaJaga({ ops, roster, staff, lemburPegawai, showToast, role, privacyMode, dbxCfg }: any) {"],
  ["const katim = susunKatim(harian, String(tampil.tanggal), tampil.v1);", BANGUN],
  ["<Lembar2 d={tampil} mask={mask} cytoIds={cytoIds} katim={katim} />", "<Lembar2 d={tampil} mask={mask} cytoIds={cytoIds} katim={katim} parafDari={cariParaf} />"],
  ["const buf = await buatWorkbookKepalaJaga([snap], { cytoIds }).xlsx.writeBuffer();", "const buf = await (await bangunWbKJ([snap])).xlsx.writeBuffer();"],
  ["const buf = await buatWorkbookKepalaJaga([tampil], { cytoIds }).xlsx.writeBuffer();", "const buf = await (await bangunWbKJ([tampil])).xlsx.writeBuffer();"],
  ["buatWorkbookKepalaJaga([tampil], { cytoIds }).xlsx.writeBuffer().then(", "bangunWbKJ([tampil]).then((wb) => wb.xlsx.writeBuffer()).then("],
  ["buatWorkbookKepalaJaga(list, { cytoIds }).xlsx.writeBuffer()", "bangunWbKJ(list).then((wb) => wb.xlsx.writeBuffer())"],
];
K.forEach(([a], i) => wajib(k, a, 1, "komponen#" + i));
K.forEach(([dari, ke]) => { k = k.split(dari).join(ke); });

/* ===== D. App.tsx: teruskan data pegawai lembur ke kedua laporan ===== */
let ap = baca(FA);
const A = [
  ["<LaporanPilihTab roster={roster} ops={ops}", "<LaporanPilihTab lemburPegawai={lemburPegawai} roster={roster} ops={ops}"],
  ["<LaporanOKTab roster={roster} ops={ops}", "<LaporanOKTab lemburPegawai={lemburPegawai} roster={roster} ops={ops}"],
];
A.forEach(([a], i) => wajib(ap, a, 1, "App#" + i));
A.forEach(([dari, ke]) => { ap = ap.split(dari).join(ke); });

/* ===== tulis semua (setelah semua pengecekan lolos) ===== */
[[FU, u], [FK, k], [FA, ap]].forEach(([f, isi]) => {
  if (!fs.existsSync(f + ".bak192")) fs.writeFileSync(f + ".bak192", baca(f));
  fs.writeFileSync(f, isi);
  console.log("OK " + f);
});
fs.writeFileSync(FP, PARAF + "\n");
console.log("OK " + FP + " (file baru)");
