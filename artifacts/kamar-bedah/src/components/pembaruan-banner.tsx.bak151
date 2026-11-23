/* src/components/pembaruan-banner.tsx
   Banner "Pembaruan Sistem" di Home. Tampil 2x24 jam sejak rilis lalu hilang otomatis (tanpa tombol tutup). */

import { useEffect, useState } from "react";
import { Bell as IkBel } from "lucide-react";
import { PEMBARUAN, DURASI_MS } from "./pembaruan";

export function PembaruanBanner() {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const aktif = PEMBARUAN.filter(p => now < new Date(p.rilis).getTime() + DURASI_MS);
  if (aktif.length === 0) return null;

  return (
    <>
      {aktif.map(p => (
        <div key={p.id} style={{ marginBottom: 16, padding: "14px 16px", borderRadius: 14, background: "linear-gradient(135deg,#4C1D95,#0284C7)", color: "#fff", boxShadow: "0 4px 16px rgba(76,29,149,.25)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <IkBel size={16} strokeWidth={2.2} />
            <div style={{ flex: 1, fontSize: 14, fontWeight: 800 }}>Pembaruan Sistem · {p.tanggal}</div>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.55 }}>
            {p.poin.map((x, i) => (
              <li key={i}><b>{x.judul}:</b> {x.isi}</li>
            ))}
          </ul>
          {p.penutup && <div style={{ marginTop: 8, fontSize: 12, opacity: 0.9 }}>{p.penutup}</div>}
        </div>
      ))}
    </>
  );
}
