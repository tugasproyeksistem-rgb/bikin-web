/* Tab Log Aktivitas (khusus admin): hanya MEMBACA audit log Turso lewat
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
