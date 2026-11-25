/* src/components/langkah-bertahap.tsx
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
              <div style={{ fontSize: 12, fontWeight: 800, color: "#7C3AED", letterSpacing: 0.3 }}>Langkah {n}</div><div style={{ fontSize: 12 }}>{lb}</div>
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
          <button type="button" onClick={() => pindah(langkah + 1)} style={{ flex: 2, padding: "14px", borderRadius: 10, border: "none", background: "#EA580C", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Lanjut →</button>
        )}
      </div>
    </>
  );
}
