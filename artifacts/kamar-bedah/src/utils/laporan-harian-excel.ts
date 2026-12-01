/* Excel Laporan Harian OK mengikuti preview: satu sheet per laporan, Times New Roman 14. */
import ExcelJS from "exceljs";
import { ALAT_BUTIR, SHIFT_LABEL, fmtTgl, tanggalPanjang, rencanaHariPenuh, urutLaporanTurun, judulKandidat, KOSONG_OPERASI } from "./laporan-harian";
import type { LaporanHarian } from "./laporan-harian";
import type { ParafExcel } from "./paraf-ttd";

const NAMA = "Times New Roman";
const W = [14, 9, 24, 24, 24, 10, 14, 30, 20, 26];
const N = W.length;
const LEBAR_NILAI = W.slice(3).reduce((a, b) => a + b, 0);
const TIPIS: Partial<ExcelJS.Borders> = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
const ABU: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEEEEE" } };
const sx = (v: string): string => (/^[=+\-@\t\r]/.test(v) ? "'" + v : v);
const t = (v: unknown): string => sx(String(v ?? ""));
const font = (bold = false, size = 14): Partial<ExcelJS.Font> => ({ name: NAMA, size, bold });
const kond = (v: string): string => (v === "baik" ? "Baik" : v === "tidak" ? "Tidak baik" : "-");

function tinggi(teks: string[], lebar: number[]): number {
  let baris = 1;
  teks.forEach((s, i) => {
    const per = Math.max(4, Math.floor((lebar[i] || 10) * 0.85));
    const n = s.split("\n").reduce((a, p) => a + Math.max(1, Math.ceil(p.length / per)), 0);
    baris = Math.max(baris, n);
  });
  return Math.max(22, baris * 19);
}

function judul(ws: ExcelJS.Worksheet, teks: string, besar = false): void {
  const r = ws.addRow([teks]);
  ws.mergeCells(r.number, 1, r.number, N);
  const c = r.getCell(1);
  c.font = font(true, besar ? 16 : 14);
  c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  r.height = 24;
}

function bagian(ws: ExcelJS.Worksheet, teks: string): void {
  ws.addRow([]);
  const r = ws.addRow([teks]);
  ws.mergeCells(r.number, 1, r.number, N);
  for (let i = 1; i <= N; i++) { r.getCell(i).border = TIPIS; r.getCell(i).fill = ABU; }
  const c = r.getCell(1);
  c.font = font(true);
  c.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
  r.height = 24;
}

function kv(ws: ExcelJS.Worksheet, label: string, nilai: unknown): void {
  const isi = t(nilai);
  const r = ws.addRow([label]);
  ws.mergeCells(r.number, 1, r.number, 3);
  ws.mergeCells(r.number, 4, r.number, N);
  r.getCell(4).value = isi;
  for (let i = 1; i <= N; i++) r.getCell(i).border = TIPIS;
  r.getCell(1).font = font(true);
  r.getCell(4).font = font();
  r.getCell(1).alignment = { vertical: "middle", wrapText: true };
  r.getCell(4).alignment = { vertical: "middle", wrapText: true };
  r.height = tinggi([isi], [LEBAR_NILAI]);
}

function tabel(ws: ExcelJS.Worksheet, head: string[], rows: unknown[][], minimal: number): void {
  const h = ws.addRow(head);
  h.height = 24;
  h.eachCell({ includeEmpty: true }, (c) => {
    c.font = font(true);
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = TIPIS;
    c.fill = ABU;
  });
  if (!rows.length) {
    const k = ws.addRow([KOSONG_OPERASI]);
    ws.mergeCells(k.number, 1, k.number, N);
    for (let i = 1; i <= N; i++) k.getCell(i).border = TIPIS;
    k.getCell(1).font = { name: NAMA, size: 14, italic: true };
    k.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
    k.height = 24;
    return;
  }
  const total = Math.max(minimal, rows.length);
  for (let i = 0; i < total; i++) {
    const nilai: string[] = rows[i] ? rows[i].map(t) : head.map(() => "");
    const r = ws.addRow(nilai);
    r.height = tinggi(nilai, W);
    r.eachCell({ includeEmpty: true }, (c) => {
      c.font = font();
      c.alignment = { vertical: "middle", wrapText: true };
      c.border = TIPIS;
    });
  }
}

export interface InfoExcel { cytoIds?: Set<string>; perawatMap?: Record<string, string[]>; parafUntuk?: (nama: string) => ParafExcel | null; }

/* Tandai baris cyto: teks "OPERASI CYTO" huruf besar, tebal, merah di kolom yang diberikan. */
function tandaiCyto(ws: ExcelJS.Worksheet, barisAwal: number, flags: boolean[], kolom: number): void {
  flags.forEach((cyto, i) => {
    if (!cyto) return;
    const c = ws.getCell(barisAwal + i, kolom);
    const teks = String(c.value ?? "");
    c.value = { richText: [
      ...(teks ? [{ text: teks + "\n", font: font() }] : []),
      { text: "OPERASI CYTO", font: { name: NAMA, size: 14, bold: true, color: { argb: "FFDC2626" } } },
    ] };
    const r = ws.getRow(barisAwal + i);
    r.height = Math.max(Number(r.height) || 22, 22) + 19;
  });
}

function tambahSheet(wb: ExcelJS.Workbook, l: LaporanHarian, nama: string, info?: InfoExcel): void {
  const ws = wb.addWorksheet(nama, { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = W.map((w) => ({ width: w }));
  judul(ws, "LAPORAN HARIAN KAMAR BEDAH", true);
  judul(ws, "RS Panti Rini");
  ws.addRow([]);
  kv(ws, "Tanggal", tanggalPanjang(l.tanggal));
  kv(ws, "Shift", SHIFT_LABEL[l.shift]);
  kv(ws, "Serah terima", `${SHIFT_LABEL[l.dari]} ke ${SHIFT_LABEL[l.ke]}`);
  kv(ws, "Jumlah operasi", l.jumlahOperasi);
  kv(ws, "Operasi darurat / cyto", l.adaCyto === "ya" ? "Ya" : "Tidak");
  kv(ws, "Total pasien", l.totalPasien);

  bagian(ws, "JADWAL OPERASI");
  const awalJ = ws.rowCount;
  tabel(ws, ["No", "Jam", "Nama Pasien", "Jenis Operasi", "Dokter Operator", "Dokter Anestesi", "Perawat", "Status", "Catatan"],
    l.jadwal.map((r, i) => [String(i + 1), r.jam, r.pasien, r.jenis, r.operator, r.anestesi, ((info && info.perawatMap && info.perawatMap[String(r.opId)]) || []).join("\n"), r.status, r.catatan]), 10);
  tandaiCyto(ws, awalJ + 2, l.jadwal.map((r) => !!r.cyto || !!(info && info.cytoIds && info.cytoIds.has(String(r.opId)))), 9);

  bagian(ws, `RENCANA OPERASI — ${rencanaHariPenuh(l.dari, l.ke) ? "Semua operasi besok" : SHIFT_LABEL[l.ke]}, ${tanggalPanjang(l.tanggalRencana)}`);
  const awalR = ws.rowCount;
  tabel(ws, ["Tanggal", "Jam", "Dokter Operator", "Dokter Anestesi", "Nama", "Umur", "Kamar", "Jenis Operasi", "Alkes", "Keterangan"],
    l.rencana.map((r) => [fmtTgl(r.tanggal), r.jam, r.operator, r.anestesi, r.pasien, r.umur, r.kamar, r.jenis, r.alkes, r.keterangan]), 4);
  tandaiCyto(ws, awalR + 2, l.rencana.map((r) => !!(info && info.cytoIds && info.cytoIds.has(String(r.opId)))), 10);

  bagian(ws, judulKandidat(l));
  const awalK = ws.rowCount;
  tabel(ws, ["Tanggal", "Jam", "Dokter", "Nama", "Umur", "Jenis Operasi", "Keterangan"],
    l.kandidat.map((r) => [fmtTgl(r.tanggal), r.jam, r.dokter, r.pasien, r.umur, r.jenis, r.keterangan]), 3);
  tandaiCyto(ws, awalK + 2, l.kandidat.map((r) => !!(info && info.cytoIds && info.cytoIds.has(String(r.opId)))), 7);

  bagian(ws, "KONDISI PERALATAN & KAMAR");
  ALAT_BUTIR.forEach((b) => kv(ws, b.l, kond(l.alat[b.k])));
  kv(ws, "Lain-lain", l.alatLain);
  kv(ws, "Catatan", l.alatCatatan);

  bagian(ws, "STOK & BAHAN");
  kv(ws, "Instrumen", l.instrumen);
  kv(ws, "Implan / Bahan Habis Pakai", l.implan);
  kv(ws, "Alkes yang dipakai", l.alkesDipakai);
  kv(ws, "Alkes persediaan", l.alkesPersediaan);
  kv(ws, "PA", l.pa);
  kv(ws, "Lain-lain", l.stokLain);
  kv(ws, "Catatan", l.stokCatatan);

  bagian(ws, "KEJADIAN / INSIDEN / KENDALA");
  kv(ws, "Ada kejadian?", l.kejadian === "ya" ? "Ya" : "Tidak");
  kv(ws, "Jika ada, jelaskan", l.kejadian === "ya" ? l.uraian : "-");

  ws.addRow([]);
  const r1 = ws.addRow([]);
  const r2 = ws.addRow([]);
  const r3 = ws.addRow([]);
  r2.height = 84;
  const blok: [string, string, number, number][] = [
    [(({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.dari] ? "Katim Shift " + ({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.dari] : "Petugas Shift Lama"), l.lama, 1, 3], [(({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.ke] ? "Katim Shift " + ({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.ke] : "Petugas Shift Baru"), l.baru, 4, 7], ["Mengetahui / Kepala Kamar Bedah", l.kepala, 8, 10],
  ];
  blok.forEach(([jdl, nm, c1, c2]) => {
    [r1, r2, r3].forEach((r) => ws.mergeCells(r.number, c1, r.number, c2));
    const a = r1.getCell(c1);
    a.value = jdl; a.font = font(true); a.alignment = { horizontal: "center", vertical: "middle" };
    const c = r3.getCell(c1);
    c.value = "Nama Jelas: " + (t(nm) || "........................");
    c.font = font(true); c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = { top: { style: "thin" } };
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
    }
  });
}

export function buatWorkbookLaporanLengkap(list: LaporanHarian[], info?: InfoExcel): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  const urut = [...list].sort((a, b) => -urutLaporanTurun(a, b));
  if (!urut.length) {
    const ws = wb.addWorksheet("Laporan");
    ws.addRow(["Belum ada laporan harian"]).getCell(1).font = font(true);
    return wb;
  }
  const dipakai = new Set<string>();
  urut.forEach((l) => {
    const dasar = `${fmtTgl(l.tanggal)} ${SHIFT_LABEL[l.shift]}`;
    let nama = dasar.slice(0, 31);
    let n = 2;
    while (dipakai.has(nama.toLowerCase())) nama = `${dasar} (${n++})`.slice(0, 31);
    dipakai.add(nama.toLowerCase());
    tambahSheet(wb, l, nama, info);
  });
  return wb;
}
