const fs = require("fs");

const FN  = "../../supabase/functions/audit-log-baca/index.ts";
const VW  = "src/components/view-log-aktivitas.tsx";
const NAV = "src/constants/nav.ts";
const MG  = "src/components/menu-grup.tsx";
const APP = "src/App.tsx";

const masalah = [];
for (const p of [FN, VW]) if (fs.existsSync(p)) masalah.push("file sudah ada: " + p);
for (const p of [NAV, MG, APP]) if (!fs.existsSync(p)) masalah.push("file tidak ada: " + p);
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

let nav = fs.readFileSync(NAV, "utf8");
let mg  = fs.readFileSync(MG, "utf8");
let app = fs.readFileSync(APP, "utf8");
const cnt = (t, a) => t.split(a).length - 1;

const navLines = nav.split("\n");
const iNav = navLines.map((l, i) => l.includes('{k:"roster_gen"') ? i : -1).filter((i) => i >= 0);
if (iNav.length !== 1 || !navLines[iNav[0]].trim().endsWith("},")) masalah.push("nav.ts: baris roster_gen tidak ketemu 1x berakhir '},'");

const MG1 = 'isi: ["roster_gen", "arsip", "statistik"]';
const MG2 = 'case "pengumuman":';
if (cnt(mg, MG1) !== 1) masalah.push("menu-grup isi kelola: " + cnt(mg, MG1) + "x (harus 1x)");
if (cnt(mg, MG2) !== 1) masalah.push("menu-grup case pengumuman: " + cnt(mg, MG2) + "x (harus 1x)");

const A1 = 'import { PinScreen } from "./components/pin-screen";';
const A2 = 'if(k === "roster_gen" && role !== "admin"){';
const A3 = '{tab==="roster_gen" && role==="admin" && <ViewRosterGenerator';
if (cnt(app, A1) !== 1) masalah.push("App import PinScreen: " + cnt(app, A1) + "x (harus 1x)");
if (cnt(app, A2) !== 2) masalah.push("App penjaga roster_gen: " + cnt(app, A2) + "x (harus 2x)");
if (cnt(app, A3) !== 1) masalah.push("App render roster_gen: " + cnt(app, A3) + "x (harus 1x)");
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

const TSX = String.raw`/* Tab Log Aktivitas (khusus admin): hanya MEMBACA audit log Turso lewat
   Edge Function audit-log-baca. Tidak ada data yang ditulis atau diubah. */
import { useState, useEffect, useMemo } from "react";
import { C } from "../constants";
import { SUPA_CLIENT } from "../services/supabase";
import { DBX_PROXY_SECRET } from "../services/dropbox";

type Baris = { id: string; waktu: string; kategori: string; operator: string; aksi: string; detail: string };
const KATEGORI = ["", "KEAMANAN", "NAVIGASI", "DAFTAR_PASIEN", "JADWAL_OPERASI", "ROSTER_STAF", "LAPORAN_BACKUP", "MANAJEMEN_STAF"];
const OPERATOR = ["", "Admin", "Perawat", "Sistem", "Unknown"];
const sel: any = { padding: "8px 10px", borderRadius: 10, border: "1px solid " + C.b, fontSize: 13, fontFamily: "inherit", background: "#fff" };

export function ViewLogAktivitas({ showToast }: { showToast?: any }) {
  const [rows, setRows] = useState<Baris[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [kategori, setKategori] = useState("");
  const [operator, setOperator] = useState("");
  const [limit, setLimit] = useState(200);
  const [cari, setCari] = useState("");

  const muat = async () => {
    setLoading(true); setErr("");
    try {
      const { data, error }: any = await SUPA_CLIENT.functions.invoke("audit-log-baca", {
        body: { kategori, operator, limit },
        headers: { "x-proxy-secret": DBX_PROXY_SECRET },
      });
      if (error) throw new Error(error.message || "gagal menghubungi server");
      if (!data || !data.ok) throw new Error((data && data.msg) || "respons tidak sukses");
      setRows(Array.isArray(data.rows) ? data.rows : []);
    } catch (e: any) {
      setRows([]);
      setErr("Gagal memuat log: " + (e && e.message ? e.message : "kesalahan jaringan"));
      if (showToast) showToast("Gagal memuat log aktivitas", C.d);
    }
    setLoading(false);
  };

  useEffect(() => { muat(); }, []);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => (r.waktu + " " + r.kategori + " " + r.operator + " " + r.aksi + " " + r.detail).toLowerCase().includes(q));
  }, [rows, cari]);

  return (
    <div style={{ padding: 12 }}>
      <div style={{ fontSize: 17, fontWeight: 800, color: C.p, marginBottom: 4 }}>Log Aktivitas</div>
      <div style={{ fontSize: 12, color: C.tL, marginBottom: 12 }}>Hanya untuk admin. Mencatat peran (Admin/Perawat), bukan nama orang.</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12, alignItems: "center" }}>
        <select style={sel} value={kategori} onChange={(e) => setKategori(e.target.value)}>
          {KATEGORI.map((k) => <option key={k} value={k}>{k || "Semua kategori"}</option>)}
        </select>
        <select style={sel} value={operator} onChange={(e) => setOperator(e.target.value)}>
          {OPERATOR.map((k) => <option key={k} value={k}>{k || "Semua peran"}</option>)}
        </select>
        <select style={sel} value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
          {[100, 200, 500].map((n) => <option key={n} value={n}>{n} terbaru</option>)}
        </select>
        <button type="button" onClick={muat} disabled={loading} style={{ padding: "8px 16px", borderRadius: 10, border: "none", background: C.p, color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>{loading ? "Memuat..." : "Muat ulang"}</button>
        <input style={{ ...sel, flex: 1, minWidth: 160 }} placeholder="Cari tanggal, aksi, atau detail" value={cari} onChange={(e) => setCari(e.target.value)} />
      </div>
      {err && <div style={{ color: C.d, fontSize: 13, marginBottom: 10, fontWeight: 600 }}>{err}</div>}
      <div style={{ fontSize: 12, color: C.tL, marginBottom: 6 }}>{tampil.length} baris ditampilkan</div>
      <div style={{ overflowX: "auto", border: "1px solid " + C.b, borderRadius: 12, background: "#fff" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ background: "#F1F5F9", textAlign: "left" }}>
              <th style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>Waktu</th>
              <th style={{ padding: "8px 10px" }}>Kategori</th>
              <th style={{ padding: "8px 10px" }}>Peran</th>
              <th style={{ padding: "8px 10px" }}>Aksi</th>
              <th style={{ padding: "8px 10px" }}>Detail</th>
            </tr>
          </thead>
          <tbody>
            {tampil.map((r) => (
              <tr key={r.id} style={{ borderTop: "1px solid " + C.b }}>
                <td style={{ padding: "6px 10px", whiteSpace: "nowrap" }}>{r.waktu}</td>
                <td style={{ padding: "6px 10px" }}>{r.kategori}</td>
                <td style={{ padding: "6px 10px" }}>{r.operator}</td>
                <td style={{ padding: "6px 10px", fontWeight: 700 }}>{r.aksi}</td>
                <td style={{ padding: "6px 10px", minWidth: 220 }}>{r.detail}</td>
              </tr>
            ))}
            {!loading && tampil.length === 0 && (
              <tr><td colSpan={5} style={{ padding: 16, textAlign: "center", color: C.tL }}>Tidak ada data</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
`;

const DENO = String.raw`/* audit-log-baca: HANYA membaca audit_log_kamar_bedah di Turso.
   Dijaga header x-proxy-secret (sama dengan PROXY_SHARED_SECRET dropbox-proxy).
   Secret TURSO_URL dan TURSO_TOKEN sama dengan yang dipakai turso-audit-proxy. */
import { createClient } from "npm:@libsql/client";

const PROXY_SHARED_SECRET = Deno.env.get("PROXY_SHARED_SECRET") ?? "";
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "*";
const TURSO = createClient({ url: Deno.env.get("TURSO_URL")!, authToken: Deno.env.get("TURSO_TOKEN")! });

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, x-proxy-secret, x-client-info, apikey, x-supabase-api-version",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = req.headers.get("x-proxy-secret") ?? "";
  if (!PROXY_SHARED_SECRET || secret !== PROXY_SHARED_SECRET) return json({ ok: false, msg: "Tidak diizinkan" }, 401);
  try {
    const b: any = await req.json().catch(() => ({}));
    const limit = Math.min(Math.max(parseInt(b.limit) || 200, 1), 500);
    const w: string[] = [];
    const args: any[] = [];
    if (b.kategori) { w.push("kategori = ?"); args.push(String(b.kategori)); }
    if (b.operator) { w.push("operator = ?"); args.push(String(b.operator)); }
    const sql = "SELECT id, waktu, kategori, operator, aksi, detail FROM audit_log_kamar_bedah"
      + (w.length ? " WHERE " + w.join(" AND ") : "") + " ORDER BY rowid DESC LIMIT ?";
    args.push(limit);
    const r = await TURSO.execute({ sql, args });
    const rows = r.rows.map((x: any) => ({
      id: String(x.id ?? ""), waktu: String(x.waktu ?? ""), kategori: String(x.kategori ?? ""),
      operator: String(x.operator ?? ""), aksi: String(x.aksi ?? ""), detail: String(x.detail ?? ""),
    }));
    return json({ ok: true, rows });
  } catch (_e) {
    return json({ ok: false, msg: "Gagal membaca log" }, 500);
  }
});
`;

const IK = 'case "log_aktivitas":\n      return <svg {...svgP}><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h3"/></svg>;\n    ';

fs.writeFileSync(NAV + ".bak199", nav);
fs.writeFileSync(MG + ".bak199", mg);
fs.writeFileSync(APP + ".bak199", app);

navLines.splice(iNav[0] + 1, 0, '  {k:"log_aktivitas", l:"Log Aktivitas", roles:["admin"]},');
fs.writeFileSync(NAV, navLines.join("\n"));

mg = mg.replace(MG1, () => 'isi: ["roster_gen", "arsip", "statistik", "log_aktivitas"]').replace(MG2, () => IK + MG2);
fs.writeFileSync(MG, mg);

app = app.replace(A1, () => A1 + '\nimport { ViewLogAktivitas } from "./components/view-log-aktivitas";')
         .split(A2).join('if((k === "roster_gen" || k === "log_aktivitas") && role !== "admin"){')
         .replace(A3, () => '{tab==="log_aktivitas" && role==="admin" && <ViewLogAktivitas showToast={showToast}/>}\n      ' + A3);
fs.writeFileSync(APP, app);

fs.mkdirSync("../../supabase/functions/audit-log-baca", { recursive: true });
fs.writeFileSync(FN, DENO);
fs.writeFileSync(VW, TSX);
console.log("OK: 4 file diubah (cadangan .bak199), 2 file baru");
