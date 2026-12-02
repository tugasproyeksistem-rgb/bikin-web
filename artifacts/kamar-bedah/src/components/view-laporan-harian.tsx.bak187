import { Check as IkCek, AlertTriangle as IkPeringatan, Save as IkSimpan, Printer as IkPrinter, ClipboardCopy as IkSalin, Pencil as IkEdit, X as IkX, Eye as IkMata } from "lucide-react"; /* patch95 */
/* src/components/view-laporan-harian.tsx
   Tab "Laporan Harian OK" — laporan serah terima antar shift. Data jadwal
   diambil dari daftar operasi (ops), isian lain manual. Preview bergaya
   formulir kertas, bisa diunduh PDF/JPG. Disimpan ke Supabase
   (kb_laporan_harian), Excel bulanan ke Dropbox, dan log audit ke Turso
   (tanpa nama pasien). Aturan shift ada di utils/laporan-harian.ts. */

import { useState, useEffect, useMemo, useRef } from "react";
import * as XLSX from "xlsx";
import html2canvas from "html2canvas";
import { C, iS } from "../constants";
import { maskName } from "../utils";
import { SUPA_CLIENT, AmbilLogMedis } from "../services/supabase";
import { dropboxUploadExcel } from "../services/dropbox";
import { Card, SH, LF, Btn, Toggle } from "./primitives";
import type { ShiftKey, LaporanHarian, JadwalRow, RencanaRow, KandidatRow } from "../utils/laporan-harian";
import { FormBertahap } from "./langkah-bertahap";
import {
  SHIFT_URUT, SHIFT_LABEL, STOK_OPSI, STATUS_OPSI, ALAT_BUTIR,
  pad2, isoLokal, tanggalPanjang, fmtTgl, namaHari, shiftDariJam, shiftBerikut, tanggalTujuan,
  susunJadwal, susunRencana, susunKandidat, susunKandidatLusa, pakaiKandidatLusa, tglLusa, judulKandidat, KOSONG_OPERASI, rencanaHariPenuh, susunRencanaHariPenuh, buatTeksLaporan, buatPdfDariJpeg, filterLaporan, urutLaporanTurun,
} from "../utils/laporan-harian";

import { buatWorkbookLaporanLengkap } from "../utils/laporan-harian-excel";
import { buatPencarianParaf, siapkanParafExcel } from "../utils/paraf-ttd";
import { RiwayatBulanan } from "./riwayat-bulanan";
import { downloadElementAsWord } from "../utils/word-export";
import { dropboxUploadBytes } from "../services/dropbox";

const DRAFT_KEY = "kb_laporan_harian_draft_v1";

interface FormState {
  tanggal: string; shift: ShiftKey; dari: ShiftKey | ""; ke: ShiftKey | "";
  jumlahManual: string; totalManual: string; cyto: "" | "ya" | "tidak";
  ov: Record<string, any>;
  alat: Record<string, string>; alatLain: string; alatCatatan: string;
  instrumen: string; implan: string; alkesDipakai: string; alkesPersediaan: string; pa: string; stokLain: string; stokCatatan: string;
  kejadian: "" | "ya" | "tidak"; uraian: string;
  lama: string; baru: string; kepala: string;
}
function formAwal(tanggal: string, shift: ShiftKey): FormState {
  return { tanggal, shift, dari: "", ke: "", jumlahManual: "", totalManual: "", cyto: "", ov: {}, alat: {}, alatLain: "", alatCatatan: "",
    instrumen: "", implan: "", alkesDipakai: "", alkesPersediaan: "", pa: "", stokLain: "", stokCatatan: "", kejadian: "", uraian: "", lama: "", baru: "", kepala: "" };
}

/* Dropdown nama petugas: bisa disaring sambil mengetik, ketikan manual tetap boleh */
function PilihNama({ value, onChange, daftar, placeholder }: { value: string; onChange: (v: string) => void; daftar: string[]; placeholder?: string }) {
  const [buka, setBuka] = useState(false);
  const [aktif, setAktif] = useState(-1);
  const wrap = useRef<HTMLDivElement>(null);
  const cocok = daftar.includes(value);
  const q = cocok ? "" : value.trim().toLowerCase();
  const hasil = daftar.filter((n) => !q || n.toLowerCase().includes(q));
  const tampil = buka && hasil.length > 0;
  useEffect(() => {
    const tutup = (e: Event) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setBuka(false); };
    document.addEventListener("mousedown", tutup);
    document.addEventListener("touchstart", tutup);
    return () => { document.removeEventListener("mousedown", tutup); document.removeEventListener("touchstart", tutup); };
  }, []);
  const pilih = (n: string) => { onChange(n); setBuka(false); setAktif(-1); };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setBuka(true); setAktif((a) => Math.min(a + 1, hasil.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAktif((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && tampil && aktif >= 0 && hasil[aktif]) { e.preventDefault(); pilih(hasil[aktif]); }
    else if (e.key === "Escape") setBuka(false);
  };
  return (
    <div ref={wrap} style={{ position: "relative" }}>
      <input style={{ ...iS, paddingRight: 38 }} value={value} placeholder={placeholder} autoComplete="off"
        onFocus={() => setBuka(true)} onKeyDown={onKey}
        onChange={(e) => { onChange(e.target.value); setBuka(true); setAktif(-1); }} />
      <button type="button" tabIndex={-1} aria-label="Buka daftar nama" onClick={() => setBuka((b) => !b)}
        style={{ position: "absolute", right: 4, top: 4, bottom: 4, width: 32, border: "none", background: "transparent", cursor: "pointer", color: C.tL, fontSize: 12, transition: "transform .2s ease", transform: tampil ? "rotate(180deg)" : "rotate(0deg)" }}>▼</button>
      <div style={{
        position: "absolute", left: 0, right: 0, top: "calc(100% + 6px)", zIndex: 40, background: "#fff", border: "1px solid " + C.b,
        borderRadius: 12, boxShadow: "0 10px 28px rgba(15,23,42,.16)", maxHeight: 224, overflowY: "auto", WebkitOverflowScrolling: "touch",
        opacity: tampil ? 1 : 0, transform: tampil ? "translateY(0)" : "translateY(-6px)", visibility: tampil ? "visible" : "hidden",
        pointerEvents: tampil ? "auto" : "none", transition: "opacity .16s ease, transform .16s ease, visibility .16s",
      }}>
        {hasil.map((n, i) => (
          <div key={n} onMouseDown={(e) => e.preventDefault()} onClick={() => pilih(n)} onMouseEnter={() => setAktif(i)}
            style={{ padding: "11px 14px", fontSize: 14, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
              background: aktif === i ? "#EEF2F7" : "#fff", fontWeight: n === value ? 700 : 500, color: C.t, borderBottom: i < hasil.length - 1 ? "1px solid #F1F5F9" : "none" }}>
            <span>{n}</span>{n === value && <span style={{ color: C.s }}><IkCek size={14} strokeWidth={2.8}/></span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Pilih({ value, onChange, opsi }: { value: string; onChange: (v: string) => void; opsi: { v: string; l: string; c?: string; off?: boolean }[] }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {opsi.map((o) => {
        const on = value === o.v; const warna = o.c || C.p;
        return (
          <button key={o.v} type="button" disabled={o.off} onClick={() => onChange(o.v)}
            style={{ flex: 1, minWidth: 74, padding: "8px 10px", borderRadius: 10, border: `1.5px solid ${on ? warna : C.b}`, background: on ? warna : "#FAFBFD",
              color: on ? "#fff" : (o.off ? C.tL : C.t), fontSize: 13, fontWeight: 700, cursor: o.off ? "not-allowed" : "pointer", opacity: o.off ? 0.5 : 1, fontFamily: "inherit" }}>
            {o.l}
          </button>
        );
      })}
    </div>
  );
}

/* ── Lembar preview bergaya formulir kertas (juga dipakai untuk PDF/JPG) ── */
function Lembar({ l, mask, cytoIds, perawatMap, parafDari }: { l: LaporanHarian; mask: (s: string) => string; cytoIds?: Set<string>; perawatMap?: Record<string, string[]>; parafDari?: (nama: string) => string }) {
  const th: React.CSSProperties = { border: "1px solid #111", padding: "4px 5px", fontSize: 11, fontWeight: 700, textAlign: "center", background: "#EEF2F7" };
  const td: React.CSSProperties = { border: "1px solid #111", padding: "4px 5px", fontSize: 11, verticalAlign: "top", height: 20 };
  const judul = (t: string) => <div style={{ fontWeight: 800, fontSize: 13, margin: "14px 0 5px" }}>{t}</div>;
  const tabel = (head: string[], rows: React.ReactNode[][], minRows: number) => {
    const isi = [...rows];
    while (isi.length < minRows) isi.push(head.map(() => ""));
    return (
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>{head.map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
        <tbody>{rows.length ? isi.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={td}>{c}</td>)}</tr>) : <tr><td colSpan={head.length} style={{ ...td, textAlign: "center", fontStyle: "italic" }}>{KOSONG_OPERASI}</td></tr>}</tbody>
      </table>
    );
  };
  const kond = (v: string) => (v === "baik" ? "Baik" : v === "tidak" ? "Tidak baik" : "-");
  const adaCyto = (opId: string) => !!cytoIds && cytoIds.has(String(opId));
  const perawatSel = (opId: string): React.ReactNode => {
    const t = (perawatMap && perawatMap[String(opId)]) || [];
    return t.length ? <div>{t.map((x, k) => <div key={k}>{x}</div>)}</div> : "";
  };
  const cytoCatatan = (cyto: boolean, teks: string): React.ReactNode => cyto
    ? <div>{teks && <div>{teks}</div>}<div style={{ color: "#DC2626", fontWeight: 800, textTransform: "uppercase" }}>OPERASI CYTO</div></div>
    : teks;
  const baris = (a: string, b: string) => <tr><td style={{ ...td, width: "34%", fontWeight: 700 }}>{a}</td><td style={td}>{b}</td></tr>;
  return (
    <div className="kb-lembar" style={{ width: 794, boxSizing: "border-box", padding: 28, background: "#fff", color: "#111", fontFamily: "'Times New Roman',Times,serif" }}>
      <style>{".kb-lembar table,.kb-lembar th,.kb-lembar td{font-size:14px !important;font-family:Times New Roman,Times,serif !important}"}</style>
      <div style={{ textAlign: "center", fontWeight: 800, fontSize: 17 }}>LAPORAN HARIAN KAMAR BEDAH</div>
      <div style={{ textAlign: "center", fontSize: 14, marginBottom: 10 }}>RS Panti Rini</div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {baris("Tanggal", tanggalPanjang(l.tanggal))}
        {baris("Shift", SHIFT_LABEL[l.shift])}
        {baris("Serah terima", `${SHIFT_LABEL[l.dari]} ke ${SHIFT_LABEL[l.ke]}`)}
        {baris("Jumlah operasi", l.jumlahOperasi)}
        {baris("Operasi darurat / cyto", l.adaCyto === "ya" ? "Ya" : "Tidak")}
        {baris("Total pasien", l.totalPasien)}
      </tbody></table>
      {judul("JADWAL OPERASI")}
      {tabel(["No", "Jam", "Nama Pasien", "Jenis Operasi", "Dokter Operator", "Dokter Anestesi", "Perawat", "Status", "Catatan"],
        l.jadwal.map((r, i) => [String(i + 1), r.jam, mask(r.pasien), r.jenis, r.operator, r.anestesi, perawatSel(r.opId), r.status, cytoCatatan(!!r.cyto || adaCyto(r.opId), r.catatan)]), 10)}
      {judul(`RENCANA OPERASI — ${rencanaHariPenuh(l.dari, l.ke) ? "Semua operasi besok" : SHIFT_LABEL[l.ke]}, ${tanggalPanjang(l.tanggalRencana)}`)}
      {tabel(["Tanggal", "Jam", "Dokter Operator", "Dokter Anestesi", "Nama", "Umur", "Kamar", "Jenis Operasi", "Alkes", "Keterangan"],
        l.rencana.map((r) => [fmtTgl(r.tanggal), r.jam, r.operator, r.anestesi, mask(r.pasien), r.umur, r.kamar, r.jenis, r.alkes, cytoCatatan(adaCyto(r.opId), r.keterangan)]), 4)}
      {judul(judulKandidat(l))}
      {tabel(["Tanggal", "Jam", "Dokter", "Nama", "Umur", "Jenis Operasi", "Keterangan"],
        l.kandidat.map((r) => [fmtTgl(r.tanggal), r.jam, r.dokter, mask(r.pasien), r.umur, r.jenis, cytoCatatan(adaCyto(r.opId), r.keterangan)]), 3)}
      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}><tbody><tr>
      <td style={{ width: "50%", verticalAlign: "top", paddingRight: 8, border: "none" }}>
      {judul("KONDISI PERALATAN & KAMAR")}
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {ALAT_BUTIR.map((b) => <tr key={b.k}>{[<td key="a" style={{ ...td, width: "34%", fontWeight: 700 }}>{b.l}</td>, <td key="b" style={td}>{kond(l.alat[b.k])}</td>]}</tr>)}
        {baris("Lain-lain", l.alatLain)}
        {baris("Catatan", l.alatCatatan)}
      </tbody></table>
      </td>
      <td style={{ width: "50%", verticalAlign: "top", paddingLeft: 8, border: "none" }}>
      {judul("STOK & BAHAN")}
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {baris("Instrumen", l.instrumen)}
        {baris("Implan / Bahan Habis Pakai", l.implan)}
        {baris("Alkes yang dipakai", l.alkesDipakai)}
        {baris("Alkes persediaan", l.alkesPersediaan)}
        {baris("PA", l.pa)}
        {baris("Lain-lain", l.stokLain)}
        {baris("Catatan", l.stokCatatan)}
      </tbody></table>
      </td></tr></tbody></table>
      {judul("KEJADIAN / INSIDEN / KENDALA")}
      <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
        {baris("Ada kejadian?", l.kejadian === "ya" ? "Ya" : "Tidak")}
        {baris("Jika ada, jelaskan", l.kejadian === "ya" ? l.uraian : "-")}
      </tbody></table>
      <div style={{ display: "flex", gap: 10, marginTop: 22, fontSize: 14, textAlign: "center" }}>
        {[[(l.dari && SHIFT_LABEL[l.dari] ? "Katim " + SHIFT_LABEL[l.dari] : "Petugas Shift Lama"), l.lama], [(l.ke && SHIFT_LABEL[l.ke] ? "Katim " + SHIFT_LABEL[l.ke] : "Petugas Shift Baru"), l.baru], ["Mengetahui / Kepala Kamar Bedah", l.kepala]].map(([a, b]) => (
          <div key={a} style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>{a}</div>
            <div style={{ height: 78, display: "flex", alignItems: "center", justifyContent: "center" }}>{parafDari && b && parafDari(String(b)) ? <img src={parafDari(String(b))} alt="paraf" style={{ maxHeight: 74, maxWidth: "92%", objectFit: "contain" }} /> : null}</div>
            <div style={{ borderTop: "1px solid #111", paddingTop: 3 }}>Nama Jelas: <b>{b || "........................"}</b></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ViewLaporanHarian({ ops, staff, lemburPegawai, showToast, role, privacyMode, upsertOneToSupa, deleteFromSupa, dbxCfg }: any) {
  const [malamAktif, setMalamAktif] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [laporanList, setLaporanList] = useState<LaporanHarian[]>([]);
  const [pratinjau, setPratinjau] = useState<LaporanHarian | null>(null);
  const [lihatSaja, setLihatSaja] = useState(false);
  const [busy, setBusy] = useState(false);
  const lembarRef = useRef<HTMLDivElement>(null);
  const [dlMode, setDlMode] = useState<"tanggal" | "bulan" | "tahun">("bulan");
  const hariIni = isoLokal(now);
  const [dlTgl, setDlTgl] = useState(hariIni);
  const [dlBln, setDlBln] = useState(hariIni.slice(0, 7));
  const [dlThn, setDlThn] = useState(hariIni.slice(0, 4));

  const [form, setForm] = useState<FormState>(() => {
    const n = new Date(); const t = isoLokal(n);
    const awal = formAwal(t, shiftDariJam(`${pad2(n.getHours())}:${pad2(n.getMinutes())}`, false));
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) { const d = JSON.parse(raw); if (d && d.tanggal === t) return { ...awal, ...d }; }
    } catch { /* draf rusak — abaikan */ }
    return awal;
  });
  const set = (patch: Partial<FormState>) => setForm((p) => ({ ...p, ...patch }));
  const setOv = (key: string, patch: Record<string, any>) => setForm((p) => ({ ...p, ov: { ...p.ov, [key]: { ...(p.ov[key] || {}), ...patch } } }));

  const mask = (s: string) => maskName(s, privacyMode);

  /* jam berjalan (24 jam) */
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i); }, []);
  /* draf otomatis di perangkat */
  useEffect(() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch { /* storage penuh/diblokir */ } }, [form]);

  /* muat awal + realtime */
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r = await SUPA_CLIENT.from("kb_laporan_harian").select("data").order("updated_at", { ascending: false });
        if (!batal && r.data) setLaporanList(r.data.map((x: any) => x.data).filter(Boolean));
        const c = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key", "laporan_harian_cfg");
        const v = c.data?.[0]?.value;
        if (v && !batal) { const p = typeof v === "string" ? JSON.parse(v) : v; setMalamAktif(!!p?.malamAktif); }
      } catch { /* offline — pakai state lokal */ }
    })();
    const ch = SUPA_CLIENT.channel("kb-laporan-harian-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_laporan_harian" }, (p: any) => {
        if (p.eventType === "DELETE") { const id = p.old?.id; if (id) setLaporanList((x) => x.filter((r) => r.id !== id)); }
        else if (p.new?.data) { const d = p.new.data as LaporanHarian; setLaporanList((x) => [d, ...x.filter((r) => r.id !== d.id)]); }
      }).subscribe();
    return () => { batal = true; SUPA_CLIENT.removeChannel(ch); };
  }, []);

  const simpanCfg = async (v: boolean) => {
    setMalamAktif(v);
    if (!v && form.shift === "malam") set({ shift: "siang" });
    const { error } = await SUPA_CLIENT.from("kamar_bedah_config").upsert({ key: "laporan_harian_cfg", value: JSON.stringify({ malamAktif: v }) }, { onConflict: "key" });
    showToast(error ? "Pengaturan shift malam gagal disimpan ke server" : (v ? "Shift Malam diaktifkan" : "Shift Malam dinonaktifkan"), error ? C.d : C.s);
  };

  /* ── turunan dari form & data operasi ── */
  const dariEff: ShiftKey = (form.dari || form.shift) as ShiftKey;
  const keEff: ShiftKey = (form.ke || shiftBerikut(form.shift, malamAktif)) as ShiftKey;
  const cariParaf = buatPencarianParaf(lemburPegawai);
  /* Susun workbook Excel Laporan Harian OK; foto paraf Katim dan Kepala Kamar Bedah diambil dari Data Pegawai. */
  const bangunWbLH = async (list: any[]) => {
    const nama: string[] = [];
    list.forEach((l: any) => { [l.lama, l.baru, l.kepala].forEach((n: any) => { if (n) nama.push(String(n)); }); });
    const cari = await siapkanParafExcel(nama, cariParaf);
    return buatWorkbookLaporanLengkap(list, { cytoIds, perawatMap, parafUntuk: cari });
  };
  const tglRencana = tanggalTujuan(form.tanggal, dariEff, keEff);

  const jadwalAuto = useMemo(() => susunJadwal(ops, form.tanggal, form.shift, malamAktif), [ops, form.tanggal, form.shift, malamAktif]);
  const jadwal: JadwalRow[] = useMemo(() => jadwalAuto.map((r) => { const o = form.ov["j:" + r.opId] || {}; return { ...r, status: o.status ?? r.status, catatan: o.catatan ?? r.catatan }; }), [jadwalAuto, form.ov]);
  const penuh = rencanaHariPenuh(dariEff, keEff);
  const rencanaAuto = useMemo(() => penuh ? susunRencanaHariPenuh(ops, tglRencana) : susunRencana(ops, tglRencana, keEff, malamAktif), [ops, tglRencana, keEff, malamAktif, penuh]);
  const rencana: RencanaRow[] = useMemo(() => rencanaAuto.map((r) => { const o = form.ov["r:" + r.opId] || {}; return { ...r, alkes: o.alkes ?? r.alkes, keterangan: o.keterangan ?? r.keterangan }; }), [rencanaAuto, form.ov]);
  const lusa = pakaiKandidatLusa(form.shift, malamAktif);
  const kandidat: KandidatRow[] = useMemo(() => lusa ? susunKandidatLusa(ops, form.tanggal) : susunKandidat(ops, form.tanggal), [ops, form.tanggal, lusa]);
  const cytoIds = useMemo(() => new Set<string>((ops || []).filter((o: any) => o && o.opType === "cyto").map((o: any) => String(o.id))), [ops]);
  const perawatMap = useMemo(() => {
    const m: Record<string, string[]> = {};
    (ops || []).forEach((o: any) => {
      if (!o) return;
      const pasang: [string, any][] = [["Asisten", o.assistantNurse], ["Instrumen", o.circulatingNurse], ["Anestesi", o.anesthesiaNurse], ["Onloop", o.onloopNurse], ["RR/Katim", o.rrKatim]];
      m[String(o.id)] = pasang.filter(([, v]) => String(v || "").trim()).map(([k, v]) => k + ": " + String(v).trim());
    });
    return m;
  }, [ops]);

  const jumlahOperasi = form.jumlahManual !== "" ? form.jumlahManual : String(jadwal.length);
  const totalPasien = form.totalManual !== "" ? form.totalManual : String(jadwal.filter((r) => r.status !== "Batal").length);
  const adaCyto: "ya" | "tidak" = (form.cyto || (jadwal.some((r) => r.cyto) ? "ya" : "tidak")) as "ya" | "tidak";

  const validasi = (): string => {
    if (!form.tanggal) return "Tanggal belum diisi";
    if (form.shift === "malam" && !malamAktif) return "Shift Malam sedang dinonaktifkan";
    const belum = ALAT_BUTIR.filter((b) => !form.alat[b.k]);
    if (belum.length) return "Kondisi peralatan belum dipilih: " + belum.map((b) => b.l).join(", ");
    if (!form.instrumen || !form.implan) return "Pilihan Instrumen dan Implan/BHP belum dipilih";
    if (!form.kejadian) return "Pilih Ada Kejadian: Ya atau Tidak";
    if (form.kejadian === "ya" && !form.uraian.trim()) return "Jelaskan kejadian yang terjadi";
    if (!form.lama.trim() || !form.baru.trim()) return "Nama Petugas Shift Lama dan Shift Baru wajib diisi";
    return "";
  };

  const bangunLaporan = (): LaporanHarian => {
    const id = `${form.tanggal}_${form.shift}`;
    const sudah = laporanList.find((x) => x.id === id);
    const iso = new Date().toISOString();
    return {
      id, tanggal: form.tanggal, hari: namaHari(form.tanggal), shift: form.shift, dari: dariEff, ke: keEff, tanggalRencana: tglRencana,
      jumlahOperasi, adaCyto, totalPasien, jadwal, rencana, kandidat, tanggalKandidat: lusa ? tglLusa(form.tanggal) : undefined,
      alat: form.alat, alatLain: form.alatLain, alatCatatan: form.alatCatatan,
      instrumen: form.instrumen, implan: form.implan, alkesDipakai: form.alkesDipakai, alkesPersediaan: form.alkesPersediaan, pa: form.pa,
      stokLain: form.stokLain, stokCatatan: form.stokCatatan, kejadian: form.kejadian as "ya" | "tidak", uraian: form.uraian,
      lama: form.lama.trim(), baru: form.baru.trim(), kepala: form.kepala.trim(),
      operator: role === "admin" ? "Admin" : "Perawat", createdAt: sudah?.createdAt || iso, updated_at: iso,
    };
  };

  const keAtasPreview = () => {
    const err = validasi();
    if (err) { showToast(err, C.w); return; }
    { setLihatSaja(false); setPratinjau(bangunLaporan()); }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const simpan = async () => {
    if (!pratinjau) return;
    setBusy(true);
    const l = pratinjau;
    const semua = [l, ...laporanList.filter((x) => x.id !== l.id)];
    setLaporanList(semua);
    const res = await upsertOneToSupa("kb_laporan_harian", l);
    if (!res?.ok) showToast(`Gagal menyimpan ke server: ${res?.error || "error"} (tersimpan di perangkat ini)`, C.d);
    else showToast("Laporan harian tersimpan", C.s);
    try {
      const folder = (dbxCfg?.path || "/kamarbedah/").replace(/[^/]+$/, "");
      const tgl = l.tanggal;
      const buf = await (await bangunWbLH(filterLaporan(semua, "tanggal", tgl))).xlsx.writeBuffer();
      const d = await dropboxUploadBytes(`${folder}LaporanHarian_${tgl}.xlsx`, buf as unknown as ArrayBuffer);
      if (!d?.ok) showToast("Excel ke Dropbox gagal: " + (d?.msg || "error"), C.w);
    } catch { showToast("Excel ke Dropbox gagal", C.w); }
    AmbilLogMedis("LAPORAN_HARIAN", l.operator, "SIMPAN_LAPORAN_HARIAN",
      `Laporan harian ${l.tanggal} ${SHIFT_LABEL[l.shift]} disimpan`, { id: l.id, shift: l.shift, jumlahOperasi: l.jumlahOperasi });
    if (res?.ok) {
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* abaikan */ }
      const n = new Date();
      setForm(formAwal(isoLokal(n), shiftDariJam(pad2(n.getHours()) + ":" + pad2(n.getMinutes()), malamAktif)));
      setLihatSaja(true);
    }
    setBusy(false);
  };

  const cetak = () => {
    const el = lembarRef.current;
    if (!el) { showToast("Lembar belum siap dicetak", C.w); return; }
    const ifr = document.createElement("iframe");
    ifr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(ifr);
    const w = ifr.contentWindow;
    if (!w) { ifr.remove(); return; }
    w.document.open();
    w.document.write("<!doctype html><html><head><meta charset='utf-8'><title>Laporan Harian OK</title><style>@page{size:A4;margin:6mm}body{margin:0}.kb-lembar{zoom:0.94}</style></head><body>" + el.innerHTML + "</body></html>");
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); setTimeout(() => ifr.remove(), 3000); }, 400);
  };
  const ambilCanvas = async () => {
    const el = lembarRef.current;
    if (!el) throw new Error("Lembar belum siap");
    return html2canvas(el, { backgroundColor: "#ffffff", scale: 2 });
  };
  const namaFile = (ext: string) => `LaporanHarianOK_${pratinjau?.tanggal}_${pratinjau?.shift}.${ext}`;
  const unduhJpg = async () => {
    setBusy(true);
    try {
      const cv = await ambilCanvas();
      const a = document.createElement("a");
      a.href = cv.toDataURL("image/jpeg", 0.92); a.download = namaFile("jpg"); a.click();
      showToast("JPG diunduh", C.s);
    } catch (e: any) { showToast("Gagal membuat JPG: " + (e?.message || "error"), C.d); }
    setBusy(false);
  };
  const unduhPdf = async () => {
    setBusy(true);
    try {
      const cv = await ambilCanvas();
      const PW = 595.28; const PH = 841.89;
      const tinggiHal = Math.floor((cv.width * PH) / PW);
      const hal: { jpeg: Uint8Array; w: number; h: number }[] = [];
      for (let y = 0; y < cv.height; y += tinggiHal) {
        const h = Math.min(tinggiHal, cv.height - y);
        const part = document.createElement("canvas");
        part.width = cv.width; part.height = h;
        const ctx = part.getContext("2d");
        if (!ctx) throw new Error("Canvas tidak tersedia");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, part.width, h);
        ctx.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
        const bin = atob(part.toDataURL("image/jpeg", 0.92).split(",")[1]);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        hal.push({ jpeg: arr, w: part.width, h });
      }
      const url = URL.createObjectURL(buatPdfDariJpeg(hal));
      const a = document.createElement("a");
      a.href = url; a.download = namaFile("pdf"); a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast("PDF diunduh", C.s);
    } catch (e: any) { showToast("Gagal membuat PDF: " + (e?.message || "error"), C.d); }
    setBusy(false);
  };

  const salinTeks = async () => {
    if (!pratinjau) return;
    try { await navigator.clipboard.writeText(buatTeksLaporan(pratinjau, mask)); showToast("Teks laporan disalin", C.s); }
    catch { showToast("Gagal menyalin teks", C.w); }
  };

  const unduhExcel = () => {
    const nilai = dlMode === "tanggal" ? dlTgl : dlMode === "bulan" ? dlBln : dlThn;
    const list = filterLaporan(laporanList, dlMode, nilai);
    if (!list.length) { showToast("Tidak ada laporan harian untuk " + nilai, C.w); return; }
    bangunWbLH(list).then((wb) => wb.xlsx.writeBuffer()).then((buf) => {
      const url = URL.createObjectURL(new Blob([buf as unknown as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const a = document.createElement("a");
      a.href = url; a.download = `LaporanHarianOK_${nilai}.xlsx`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }).catch((e) => showToast("Gagal membuat Excel: " + ((e as any)?.message || "error"), C.d));
    showToast(`Excel diunduh (${list.length} laporan)`, C.s);
  };

  const buka = (l: LaporanHarian) => {
    const ov: Record<string, any> = {};
    l.jadwal.forEach((r) => { ov["j:" + r.opId] = { status: r.status, catatan: r.catatan }; });
    l.rencana.forEach((r) => { ov["r:" + r.opId] = { alkes: r.alkes, keterangan: r.keterangan }; });
    setForm({
      ...formAwal(l.tanggal, l.shift), dari: l.dari, ke: l.ke, jumlahManual: l.jumlahOperasi, totalManual: l.totalPasien, cyto: l.adaCyto, ov,
      alat: l.alat || {}, alatLain: l.alatLain || "", alatCatatan: l.alatCatatan || "", instrumen: l.instrumen || "", implan: l.implan || "",
      alkesDipakai: l.alkesDipakai || "", alkesPersediaan: l.alkesPersediaan || "", pa: l.pa || "", stokLain: l.stokLain || "", stokCatatan: l.stokCatatan || "",
      kejadian: l.kejadian || "", uraian: l.uraian || "", lama: l.lama || "", baru: l.baru || "", kepala: l.kepala || "",
    });
    setPratinjau(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const aksiRef = useRef<any>({});
  const unduhWord = () => {
    const el = lembarRef.current;
    if (!el) { showToast("Lembar belum siap", C.w); return; }
    downloadElementAsWord(el, namaFile("doc"));
    showToast("Word diunduh", C.s);
  };
  aksiRef.current = { unduhPdf, unduhWord };
  const itemRiwayat = laporanList.map((l) => ({ id: String(l.id), tanggal: String(l.tanggal), label: SHIFT_LABEL[l.shift], ket: l.jumlahOperasi + " operasi", urut: ["pagi", "siang", "malam"].indexOf(l.shift), data: l }));
  const unduhXlsxLH = (list: LaporanHarian[], nama: string) => {
    bangunWbLH(list).then((wb) => wb.xlsx.writeBuffer()).then((buf) => {
      const url = URL.createObjectURL(new Blob([buf as unknown as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const a = document.createElement("a");
      a.href = url; a.download = nama; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast("Excel diunduh", C.s);
    }).catch((e) => showToast("Gagal membuat Excel: " + ((e as any)?.message || "error"), C.d));
  };
  const unduhRiwayat = (it: any, fmt: "excel" | "word" | "pdf") => {
    const l = it.data as LaporanHarian;
    if (fmt === "excel") { unduhXlsxLH([l], "LaporanHarianOK_" + l.tanggal + "_" + l.shift + ".xlsx"); return; }
    setLihatSaja(true); setPratinjau(l);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => { if (fmt === "pdf") aksiRef.current.unduhPdf(); else aksiRef.current.unduhWord(); }, 900);
  };
  const excelBulan = (list: any[], bulan: string) => unduhXlsxLH(list.map((x: any) => x.data), "LaporanHarianOK_" + bulan + ".xlsx");
  const hapus = async (l: LaporanHarian) => {
    if (!window.confirm(`Hapus laporan ${fmtTgl(l.tanggal)} ${SHIFT_LABEL[l.shift]}?`)) return;
    const res = await deleteFromSupa?.("kb_laporan_harian", l.id);
    if (res && res.ok === false) { showToast("Gagal menghapus: " + (res.error || "error"), C.d); return; }
    setLaporanList((x) => x.filter((r) => r.id !== l.id));
    showToast("Laporan dihapus", C.s);
  };

  const ta = { ...iS, minHeight: 60, resize: "vertical", lineHeight: 1.6 } as React.CSSProperties;
  const jamSekarang = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

  /* ══════════ PREVIEW ══════════ */
  if (pratinjau) {
    return (
      <div style={{ paddingBottom: 24 }}>
        <Card>
          <SH label="Preview Laporan Harian OK" />
          {lihatSaja
            ? <div style={{ fontSize: 14, fontWeight: 700, color: "#166534", background: "#DCFCE7", borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}><IkCek size={15} strokeWidth={2.8} style={{verticalAlign:"-2px",marginRight:6}}/>Laporan sudah tersimpan. Gunakan Print, PDF, JPG, atau Salin teks.</div>
            : <div style={{ fontSize: 20, fontWeight: 800, color: "#fff", background: "#DC2626", borderRadius: 10, padding: "14px 12px", marginBottom: 12, textAlign: "center", lineHeight: 1.4 }}><IkPeringatan size={22} strokeWidth={2.6} style={{verticalAlign:"-2px",marginRight:8}}/>HARAP DISIMPAN!<div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>Tekan tombol Simpan sebelum keluar dari halaman ini</div></div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!lihatSaja && <Btn onClick={simpan} disabled={busy}><IkSimpan size={15} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Simpan</Btn>}
            <Btn outline onClick={cetak} disabled={busy}><IkPrinter size={15} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Print</Btn>
            <Btn outline onClick={unduhPdf} disabled={busy}>⬇ PDF</Btn>
            <Btn outline onClick={unduhJpg} disabled={busy}>⬇ JPG</Btn>
            <Btn outline onClick={salinTeks} disabled={busy}><IkSalin size={15} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Salin teks</Btn>
            {lihatSaja
              ? <><Btn outline onClick={() => buka(pratinjau)} disabled={busy}><IkEdit size={15} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Edit</Btn><Btn outline onClick={() => setPratinjau(null)} disabled={busy}><IkX size={15} strokeWidth={2.4} style={{verticalAlign:"-2px",marginRight:5}}/>Tutup</Btn></>
              : <Btn outline onClick={() => setPratinjau(null)} disabled={busy}>← Kembali edit</Btn>}
          </div>
        </Card>
        <div style={{ overflowX: "auto", marginTop: 12, background: "#E5E7EB", padding: 8, borderRadius: 10 }}>
          <div ref={lembarRef} style={{ width: 794 }}><Lembar cytoIds={cytoIds} perawatMap={perawatMap} l={pratinjau} mask={mask} parafDari={cariParaf} /></div>
        </div>
      </div>
    );
  }

  /* ══════════ FORM ══════════ */
  const riwayat = [...laporanList].sort(urutLaporanTurun).slice(0, 8);
  const daftarPerawat: string[] = Array.from(new Set<string>((staff || []).filter((x: any) => x.type !== "surgeon" && x.type !== "anesthesiologist").map((x: any) => String(x.name || "").split(",")[0].trim()).filter(Boolean))).sort((a: string, b: string) => a.localeCompare(b, "id"));
  return (
    <div className="kb-lap-2kol" style={{ paddingBottom: 24 }}>
      <div className="kb-lap-kiri">
      

      <FormBertahap labels={["Shift & Operasi", "Kondisi & Serah Terima"]} groups={[[0, 1, 2, 3], [4, 5, 6, 7, 8]]} warna={C.p}>
      

      <Card>
        <SH label="Laporan Harian OK" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{tanggalPanjang(hariIni)}</div>
          <div style={{ fontWeight: 800, fontSize: 18, color: C.p }}>{jamSekarang} WIB</div>
        </div>
        <LF label="Tanggal laporan">
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input style={iS} type="date" value={form.tanggal} onChange={(e) => e.target.value && set({ tanggal: e.target.value })} />
            {form.tanggal !== hariIni && <Btn sm outline onClick={() => set({ tanggal: hariIni })}>Hari ini</Btn>}
          </div>
          <div style={{ fontSize: 12, color: C.tL, marginTop: 4 }}>{namaHari(form.tanggal)}</div>
        </LF>
        <LF label="Shift">
          <Pilih value={form.shift} onChange={(v) => set({ shift: v as ShiftKey })}
            opsi={SHIFT_URUT.map((s) => ({ v: s, l: s === "malam" && !malamAktif ? "Malam (nonaktif)" : SHIFT_LABEL[s].replace("Shift ", ""), off: s === "malam" && !malamAktif }))} />
        </LF>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><LF label="Dari shift">
            <select style={iS} value={dariEff} onChange={(e) => set({ dari: e.target.value as ShiftKey })}>
              {SHIFT_URUT.map((s) => <option key={s} value={s} disabled={s === "malam" && !malamAktif}>{SHIFT_LABEL[s]}</option>)}
            </select></LF></div>
          <div style={{ flex: 1 }}><LF label="Ke shift">
            <select style={iS} value={keEff} onChange={(e) => set({ ke: e.target.value as ShiftKey })}>
              {SHIFT_URUT.map((s) => <option key={s} value={s} disabled={s === "malam" && !malamAktif}>{SHIFT_LABEL[s]}</option>)}
            </select></LF></div>
        </div>
        {role === "admin" && <Toggle value={malamAktif} onChange={(v: any) => simpanCfg(typeof v === "boolean" ? v : !malamAktif)} label="Shift Malam aktif" sub="Matikan jika tidak ada dinas malam" />}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label="1. Ringkasan" />
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><LF label="Jumlah operasi">
            <input style={iS} inputMode="numeric" value={jumlahOperasi} onChange={(e) => set({ jumlahManual: e.target.value.replace(/\D/g, "") })} />
            {form.jumlahManual !== "" && <button type="button" onClick={() => set({ jumlahManual: "" })} style={{ background: "none", border: "none", color: C.p, fontSize: 11, cursor: "pointer", padding: 0 }}>↺ otomatis</button>}
          </LF></div>
          <div style={{ flex: 1 }}><LF label="Total pasien (shift ini)">
            <input style={iS} inputMode="numeric" value={totalPasien} onChange={(e) => set({ totalManual: e.target.value.replace(/\D/g, "") })} />
            {form.totalManual !== "" && <button type="button" onClick={() => set({ totalManual: "" })} style={{ background: "none", border: "none", color: C.p, fontSize: 11, cursor: "pointer", padding: 0 }}>↺ otomatis</button>}
          </LF></div>
        </div>
        <LF label="Operasi darurat / cyto">
          <Pilih value={adaCyto} onChange={(v) => set({ cyto: v as "ya" | "tidak" })} opsi={[{ v: "ya", l: "Ya", c: C.d }, { v: "tidak", l: "Tidak" }]} />
        </LF>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label={`2. Jadwal operasi — ${SHIFT_LABEL[form.shift]}`} />
        <div style={{ fontSize: 12, color: C.tL, marginBottom: 8 }}>Di sistem ada {(ops || []).filter((o: any) => o && o.date === form.tanggal).length} operasi pada {fmtTgl(form.tanggal)}; {jadwal.length} masuk {SHIFT_LABEL[form.shift]}.</div>
        {!jadwal.length && <div style={{ fontSize: 13, color: C.tL }}>Tidak ada operasi terdaftar pada shift ini.</div>}
        {jadwal.map((r) => (
          <div key={r.opId} style={{ border: `1px solid ${C.b}`, borderRadius: 10, padding: 10, marginBottom: 8 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{r.jam || "--:--"} • {mask(r.pasien)}{r.cyto ? " • CYTO" : ""}</div>
            <div style={{ fontSize: 12, color: C.tL, margin: "2px 0 6px" }}>{r.jenis} | Operator: {r.operator || "-"} | Anestesi: {r.anestesi || "-"}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <select style={{ ...iS, flex: 1 }} value={r.status} onChange={(e) => setOv("j:" + r.opId, { status: e.target.value })}>
                {STATUS_OPSI.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input style={{ ...iS, flex: 2 }} placeholder="Catatan (opsional)" value={r.catatan} onChange={(e) => setOv("j:" + r.opId, { catatan: e.target.value })} />
            </div>
          </div>
        ))}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label={`3. Rencana operasi — ${penuh ? "Semua operasi besok" : SHIFT_LABEL[keEff]}, ${tanggalPanjang(tglRencana)}`} />
        {!rencana.length && <div style={{ fontSize: 13, color: C.tL }}>Belum ada operasi terdaftar pada shift tujuan.</div>}
        {rencana.map((r) => (
          <div key={r.opId} style={{ border: `1px solid ${C.b}`, borderRadius: 10, padding: 10, marginBottom: 8 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{r.jam || "--:--"} • {mask(r.pasien)}{r.umur ? ` (${r.umur})` : ""} • Kamar {r.kamar || "-"}</div>
            <div style={{ fontSize: 12, color: C.tL, margin: "2px 0 6px" }}>{r.jenis} | Operator: {r.operator || "-"} | Anestesi: {r.anestesi || "-"}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input style={{ ...iS, flex: 1 }} placeholder="Alkes yang dipakai" value={r.alkes} onChange={(e) => setOv("r:" + r.opId, { alkes: e.target.value })} />
              <input style={{ ...iS, flex: 1 }} placeholder="Keterangan" value={r.keterangan} onChange={(e) => setOv("r:" + r.opId, { keterangan: e.target.value })} />
            </div>
          </div>
        ))}
        <div style={{ fontSize: 12, color: C.tL, marginTop: 4 }}>{`Kandidat (${lusa ? "operasi lusa" : "operasi besok"}, otomatis): ${kandidat.length} operasi — tampil di preview.`}</div>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label="4. Kondisi peralatan & kamar" />
        {ALAT_BUTIR.map((b) => (
          <LF key={b.k} label={b.l}>
            <Pilih value={form.alat[b.k] || ""} onChange={(v) => set({ alat: { ...form.alat, [b.k]: v } })} opsi={[{ v: "baik", l: "Baik", c: C.s }, { v: "tidak", l: "Tidak baik", c: C.d }]} />
          </LF>
        ))}
        <LF label="Lain-lain"><input style={iS} value={form.alatLain} onChange={(e) => set({ alatLain: e.target.value })} /></LF>
        <LF label="Catatan"><textarea style={ta} value={form.alatCatatan} onChange={(e) => set({ alatCatatan: e.target.value })} /></LF>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label="5. Stok & bahan" />
        <LF label="Instrumen"><Pilih value={form.instrumen} onChange={(v) => set({ instrumen: v })} opsi={STOK_OPSI.map((s) => ({ v: s, l: s }))} /></LF>
        <LF label="Implan / Bahan habis pakai"><Pilih value={form.implan} onChange={(v) => set({ implan: v })} opsi={STOK_OPSI.map((s) => ({ v: s, l: s }))} /></LF>
        <LF label="Alkes yang dipakai"><input style={iS} value={form.alkesDipakai} onChange={(e) => set({ alkesDipakai: e.target.value })} /></LF>
        <LF label="Alkes persediaan"><input style={iS} value={form.alkesPersediaan} onChange={(e) => set({ alkesPersediaan: e.target.value })} /></LF>
        <LF label="PA"><input style={iS} value={form.pa} onChange={(e) => set({ pa: e.target.value })} /></LF>
        <LF label="Lain-lain"><input style={iS} value={form.stokLain} onChange={(e) => set({ stokLain: e.target.value })} /></LF>
        <LF label="Catatan"><textarea style={ta} value={form.stokCatatan} onChange={(e) => set({ stokCatatan: e.target.value })} /></LF>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label="6. Kejadian / insiden / kendala" />
        <LF label="Ada kejadian?"><Pilih value={form.kejadian} onChange={(v) => set({ kejadian: v as "ya" | "tidak" })} opsi={[{ v: "ya", l: "Ya", c: C.d }, { v: "tidak", l: "Tidak" }]} /></LF>
        {form.kejadian === "ya" && <LF label="Jika ada, jelaskan"><textarea style={ta} value={form.uraian} onChange={(e) => set({ uraian: e.target.value })} /></LF>}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label="7. Serah terima" />
        <LF label="Petugas shift lama (nama jelas)"><PilihNama value={form.lama} onChange={(v) => set({ lama: v })} daftar={daftarPerawat} placeholder="Pilih atau ketik nama" /></LF>
        <LF label="Petugas shift baru (nama jelas)"><PilihNama value={form.baru} onChange={(v) => set({ baru: v })} daftar={daftarPerawat} placeholder="Pilih atau ketik nama" /></LF>
        <LF label="Mengetahui / Kepala Kamar Bedah (nama jelas)"><PilihNama value={form.kepala} onChange={(v) => set({ kepala: v })} daftar={daftarPerawat} placeholder="Pilih atau ketik nama" /></LF>
        <button type="button" onClick={keAtasPreview} style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "none", background: "#7C3AED", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}><IkMata size={16} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Lihat preview laporan</button>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <SH label="Unduh Excel per tanggal / bulan / tahun" />
        <div style={{ marginTop: 12 }}>
          <Pilih value={dlMode} onChange={(v) => setDlMode(v as "tanggal" | "bulan" | "tahun")} opsi={[{ v: "tanggal", l: "Per tanggal" }, { v: "bulan", l: "Per bulan" }, { v: "tahun", l: "Per tahun" }]} />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            {dlMode === "tanggal" && <input style={iS} type="date" value={dlTgl} onChange={(e) => setDlTgl(e.target.value)} />}
            {dlMode === "bulan" && <input style={iS} type="month" value={dlBln} onChange={(e) => setDlBln(e.target.value)} />}
            {dlMode === "tahun" && <input style={iS} inputMode="numeric" maxLength={4} value={dlThn} onChange={(e) => setDlThn(e.target.value.replace(/\D/g, ""))} />}
            <Btn onClick={unduhExcel}>⬇ Excel</Btn>
          </div>
        </div>
      </Card>
      </FormBertahap>
      </div>
      <div className="kb-lap-kanan kb-lap-kanan-turun">
      <RiwayatBulanan judul="Riwayat per bulan" items={itemRiwayat} role={role} sibuk={busy}
        kosongTeks="Belum ada laporan harian tersimpan di bulan ini."
        onBuka={(it: any) => { setLihatSaja(true); setPratinjau(it.data); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        onUnduh={unduhRiwayat}
        onHapus={(it: any) => hapus(it.data)}
        onExcelBulan={excelBulan} />
      </div>
    </div>
  );
}
