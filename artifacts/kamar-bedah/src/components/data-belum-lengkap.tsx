/* src/components/data-belum-lengkap.tsx
   Daftar merah di Home: pasien yang kolom bertanda ✱ nya belum lengkap. Tetap tampil walau operasi sudah
   selesai; hilang otomatis begitu semua kolom wajib terisi. Ketuk nama -> Edit terbuka di langkah yang kurang. */
import { useState, useMemo } from "react";
import { maskName } from "../utils";
import { kurangData, bukaEdit, MULAI_DAFTAR_BELUM_LENGKAP, NAMA_LANGKAH } from "../utils/kelengkapan";

export function DataBelumLengkap({ ops, onBuka, privacyMode }: any) {
  const [semua, setSemua] = useState<boolean>(false);

  const daftar = useMemo(() => {
    return (ops || [])
      .filter((o: any) => o && o.status !== "batal" && String(o.date || "") >= MULAI_DAFTAR_BELUM_LENGKAP)
      .map((o: any) => ({ o, k: kurangData(o) }))
      .filter((z: any) => z.k.length > 0)
      .sort((a: any, b: any) => String(b.o.date || "").localeCompare(String(a.o.date || "")) || String(b.o.time || "").localeCompare(String(a.o.time || "")));
  }, [ops]);

  if (daftar.length === 0) return null;
  const tampil = semua ? daftar : daftar.slice(0, 5);

  return (
    <div role="alert" style={{ border: "3px solid #DC2626", borderRadius: 14, background: "#FEF2F2", padding: "12px 14px", marginBottom: 14, boxShadow: "0 0 0 4px rgba(220,38,38,.12)" }}>
      <div style={{ fontSize: 16, fontWeight: 900, color: "#991B1B" }}>⚠ DATA PASIEN BELUM LENGKAP ({daftar.length})</div>
      <div style={{ fontSize: 12, color: "#7F1D1D", marginTop: 2 }}>Ketuk nama untuk melengkapi. Nama hilang otomatis setelah semua kolom ✱ terisi.</div>
      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
        {tampil.map(({ o, k }: any) => {
          const langkahKurang: number[] = Array.from(new Set<number>(k.map((x: any) => x.langkah))).sort((a: number, b: number) => a - b);
          const nama = privacyMode ? maskName(String(o.patient || "-"), true) : String(o.patient || "(tanpa nama)");
          const tgl = String(o.date || "").split("-").reverse().join("-");
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => { bukaEdit.langkah = langkahKurang[0]; if (onBuka) onBuka(o); }}
              style={{ textAlign: "left", width: "100%", background: "#fff", border: "2px solid #FCA5A5", borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontFamily: "inherit" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#7F1D1D" }}>{nama}</span>
                <span style={{ fontSize: 11, color: "#991B1B", flexShrink: 0 }}>{tgl}</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 5 }}>
                {langkahKurang.map((n: number) => (
                  <span key={n} style={{ background: "#DC2626", color: "#fff", borderRadius: 999, padding: "2px 9px", fontSize: 11, fontWeight: 800 }}>Langkah {n} · {NAMA_LANGKAH[n - 1]}</span>
                ))}
              </div>
              <div style={{ fontSize: 12, color: "#7F1D1D", marginTop: 4 }}>Belum diisi: {k.map((x: any) => x.kolom).join(", ")}</div>
            </button>
          );
        })}
      </div>
      {daftar.length > 5 && (
        <button type="button" onClick={() => setSemua(!semua)} style={{ marginTop: 10, border: "none", background: "#DC2626", color: "#fff", borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
          {semua ? "Ringkas daftar" : "Lihat semua (" + daftar.length + ")"}
        </button>
      )}
    </div>
  );
}
