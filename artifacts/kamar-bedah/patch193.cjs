const fs = require("fs");
function baca(f) { return fs.readFileSync(f, "utf8"); }
function wajib(s, a, n, nama) { const c = s.split(a).length - 1; if (c !== n) { console.error("GAGAL " + nama + ": anchor " + c + "x (harus " + n + "x) -> " + a.slice(0, 80)); process.exit(1); } }

const FE = "src/utils/laporan-harian-excel.ts";
const FV = "src/components/view-laporan-harian.tsx";
if (!fs.existsSync("src/utils/paraf-ttd.ts")) { console.error("GAGAL: src/utils/paraf-ttd.ts belum ada. Jalankan patch192.cjs dulu."); process.exit(1); }

/* ===== A. Excel Laporan Harian OK: foto paraf di blok tanda tangan ===== */
let e = baca(FE);
const PARAF_EXCEL = String.raw`c.border = { top: { style: "thin" } };
    const p = nm && info && info.parafUntuk ? info.parafUntuk(String(nm)) : null;
    if (p) {
      let lebarBlok = 0;
      for (let k = c1; k <= c2; k++) lebarBlok += W[k - 1] * 7 + 5;
      const skala = Math.min((lebarBlok * 0.9) / p.w, 74 / p.h);
      const iw = Math.max(10, Math.round(p.w * skala)), ih = Math.max(10, Math.round(p.h * skala));
      let sisa = (lebarBlok - iw) / 2, col = c1 - 1;
      for (let k = c1; k <= c2; k++) { const px = W[k - 1] * 7 + 5; if (sisa < px) { col = k - 1 + sisa / px; break; } sisa -= px; }
      const idGambar = wb.addImage({ base64: p.base64, extension: p.ext });
      ws.addImage(idGambar, { tl: { col, row: r2.number - 1 + Math.max(0, (112 - ih) / 2) / 112 }, ext: { width: iw, height: ih } });
    }`;
const E = [
  ['import type { LaporanHarian } from "./laporan-harian";', 'import type { LaporanHarian } from "./laporan-harian";\nimport type { ParafExcel } from "./paraf-ttd";'],
  ['export interface InfoExcel { cytoIds?: Set<string>; perawatMap?: Record<string, string[]>; }',
   'export interface InfoExcel { cytoIds?: Set<string>; perawatMap?: Record<string, string[]>; parafUntuk?: (nama: string) => ParafExcel | null; }'],
  ['r2.height = 56;', 'r2.height = 84;'],
  ['c.border = { top: { style: "thin" } };', PARAF_EXCEL],
];
E.forEach(([a], i) => wajib(e, a, 1, "excel harian#" + i));
E.forEach(([dari, ke]) => { e = e.split(dari).join(ke); });

/* ===== B. tampilan Laporan Harian OK ===== */
let v = baca(FV);
const BANGUN = String.raw`const keEff: ShiftKey = (form.ke || shiftBerikut(form.shift, malamAktif)) as ShiftKey;
  const cariParaf = buatPencarianParaf(lemburPegawai);
  /* Susun workbook Excel Laporan Harian OK; foto paraf Katim dan Kepala Kamar Bedah diambil dari Data Pegawai. */
  const bangunWbLH = async (list: any[]) => {
    const nama: string[] = [];
    list.forEach((l: any) => { [l.lama, l.baru, l.kepala].forEach((n: any) => { if (n) nama.push(String(n)); }); });
    const cari = await siapkanParafExcel(nama, cariParaf);
    return buatWorkbookLaporanLengkap(list, { cytoIds, perawatMap, parafUntuk: cari });
  };`;
const RUANG = String.raw`<div style={{ height: 78, display: "flex", alignItems: "center", justifyContent: "center" }}>{parafDari && b && parafDari(String(b)) ? <img src={parafDari(String(b))} alt="paraf" style={{ maxHeight: 74, maxWidth: "92%", objectFit: "contain" }} /> : null}</div>`;
const IMPOR = 'import { buatWorkbookLaporanLengkap } from "../utils/laporan-harian-excel";';
const V = [
  [IMPOR, IMPOR + '\nimport { buatPencarianParaf, siapkanParafExcel } from "../utils/paraf-ttd";', 1],
  ['function Lembar({ l, mask, cytoIds, perawatMap }: { l: LaporanHarian; mask: (s: string) => string; cytoIds?: Set<string>; perawatMap?: Record<string, string[]> }) {',
   'function Lembar({ l, mask, cytoIds, perawatMap, parafDari }: { l: LaporanHarian; mask: (s: string) => string; cytoIds?: Set<string>; perawatMap?: Record<string, string[]>; parafDari?: (nama: string) => string }) {', 1],
  ['<div style={{ height: 52 }} />', RUANG, 1],
  ['export function ViewLaporanHarian({ ops, staff, showToast, role, privacyMode, upsertOneToSupa, deleteFromSupa, dbxCfg }: any) {',
   'export function ViewLaporanHarian({ ops, staff, lemburPegawai, showToast, role, privacyMode, upsertOneToSupa, deleteFromSupa, dbxCfg }: any) {', 1],
  ['const keEff: ShiftKey = (form.ke || shiftBerikut(form.shift, malamAktif)) as ShiftKey;', BANGUN, 1],
  ['<Lembar cytoIds={cytoIds} perawatMap={perawatMap} l={pratinjau} mask={mask} />', '<Lembar cytoIds={cytoIds} perawatMap={perawatMap} l={pratinjau} mask={mask} parafDari={cariParaf} />', 1],
  ['const buf = await buatWorkbookLaporanLengkap(filterLaporan(semua, "tanggal", tgl), { cytoIds, perawatMap }).xlsx.writeBuffer();',
   'const buf = await (await bangunWbLH(filterLaporan(semua, "tanggal", tgl))).xlsx.writeBuffer();', 1],
  ['buatWorkbookLaporanLengkap(list, { cytoIds, perawatMap }).xlsx.writeBuffer().then(', 'bangunWbLH(list).then((wb) => wb.xlsx.writeBuffer()).then(', 2],
];
V.forEach(([a, , n], i) => wajib(v, a, n, "tampilan harian#" + i));
V.forEach(([dari, ke]) => { v = v.split(dari).join(ke); });

/* ===== tulis (setelah semua pengecekan lolos) ===== */
[[FE, e], [FV, v]].forEach(([f, isi]) => {
  if (!fs.existsSync(f + ".bak193")) fs.writeFileSync(f + ".bak193", baca(f));
  fs.writeFileSync(f, isi);
  console.log("OK " + f);
});
