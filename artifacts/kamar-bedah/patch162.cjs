const fs = require("fs");
function ubah(file, dari, ke) {
  const s = fs.readFileSync(file, "utf8");
  const n = s.split(dari).length - 1;
  if (n !== 1) { console.error("GAGAL " + file + ": anchor ditemukan " + n + "x (harus 1x)"); process.exit(1); }
  fs.writeFileSync(file + ".bak162", s);
  fs.writeFileSync(file, s.replace(dari, () => ke));
  console.log("OK " + file);
}

// 1. Indikator langkah: "Langkah 1 Pasien", warna ungu agar beda
ubah("src/components/langkah-bertahap.tsx",
  '<div style={{ fontSize: 15 }}>{n}</div>{lb}',
  '<div style={{ fontSize: 12, fontWeight: 800, color: "#7C3AED", letterSpacing: 0.3 }}>Langkah {n}</div><div style={{ fontSize: 12 }}>{lb}</div>');

// 2. Kolom kanan Riwayat di Laporan Harian OK diturunkan (hanya tab ini)
ubah("src/components/view-laporan-harian.tsx",
  '<div className="kb-lap-kanan">',
  '<div className="kb-lap-kanan kb-lap-kanan-turun">');

ubah("src/App.tsx",
  '.kb-lap-kanan>*{margin-top:0!important;}',
  '.kb-lap-kanan>*{margin-top:0!important;}.kb-lap-kanan-turun{margin-top:72px;}');
