const fs = require("fs");
const F = "src/App.tsx";
let s = fs.readFileSync(F, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
const hit = (k) => s.split(k).length - 1;
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
if (s.includes("patch154")) { console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0); }

/* 1. pembungkus tombol Tambah Baris Lembur */
const W0 = /<div style=\{\{marginBottom:14\}\}>(\s*)<Btn full onClick=\{\(\)=>\{stopActiveSelfieStream\(\);setIsLoadingSelfie\(false\);setShowManualKeluar\(false\);setEditRow\(null\);setQuickLemburMode\(false\);setRowForm\(\{jenisEntri:"kerja"/g;
const nW = (s.match(W0) || []).length;
if (nW !== 1) gagal("tombol Tambah Baris Lembur ditemukan " + nW + "x (harus 1x).");

/* 2. CSS di akhir blok gaya (setelah blok patch150) */
const A_CSS = "        .kb-lap-kanan>*{margin-top:0!important;}" + eol + "      }";
if (hit(A_CSS) !== 1) gagal("titik CSS patch150 tidak ditemukan tepat 1x.");

/* 3. kotak Tabungan Lembur */
const T = [
  ['const warna = s === null ? "#64748B" : minus ? "#B91C1C" : "#16685F";', 'const warna = "#FFFFFF";'],
  ['const latar = s === null ? "#F8FAFC" : minus ? "#FEF2F2" : "#ECFDF5";', 'const latar = s === null ? "linear-gradient(135deg,#64748B,#94A3B8)" : minus ? "linear-gradient(135deg,#B91C1C,#EF4444)" : "linear-gradient(135deg,#0F766E,#14B8A6 60%,#34D399)";'],
  ['const garis = s === null ? "#CBD5E1" : minus ? "#FCA5A5" : "#6EE7B7";', 'const garis = "rgba(255,255,255,.35)";'],
  ['background: latar, borderRadius: 14, padding: "14px 16px" }}>', 'background: latar, borderRadius: 18, padding: "18px 18px", boxShadow: "0 10px 28px rgba(15,118,110,.35)", color: "#fff" }}>'],
  ['<div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: "#475569" }}>TABUNGAN LEMBUR</div>',
   '<div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: "rgba(255,255,255,.88)", display: "flex", alignItems: "center", gap: 6 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>TABUNGAN LEMBUR</div>'],
  ['fontSize: 30, fontWeight: 800, color: warna, marginTop: 2, lineHeight: 1.1', 'fontSize: 42, fontWeight: 800, color: warna, marginTop: 4, lineHeight: 1.05, textShadow: "0 2px 8px rgba(0,0,0,.18)"'],
  ['background: "#0086C9", border: "none", borderRadius: 10, color: "#fff", padding: "10px 20px"', 'background: "#fff", border: "none", borderRadius: 12, color: "#0F766E", padding: "11px 22px"'],
  ['<div style={{ fontSize: 11, color: "#64748B", marginTop: 6 }}>Berkurang otomatis setiap ada Pengambilan Lembur.</div>', '<div style={{ fontSize: 11, color: "rgba(255,255,255,.85)", marginTop: 8 }}>Berkurang otomatis setiap ada Pengambilan Lembur.</div>'],
  ['<div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px dashed #94A3B8" }}>', '<div style={{ marginTop: 12, padding: 14, borderRadius: 12, background: "#fff", color: "#334155" }}>'],
];
for (const [k] of T) { const c = hit(k); if (c !== 1) gagal('bagian Tabungan "' + k.slice(0, 60) + '..." ditemukan ' + c + "x (harus 1x)."); }

const CSS = [
  "",
  "",
  "      /* ── Lembur: tombol Tambah Baris Lembur mencolok (patch154) ── */",
  "      .kb-tambah-lembur>:first-child{background:linear-gradient(135deg,#F97316,#EA580C)!important;color:#fff!important;border:none!important;border-radius:14px!important;padding:16px!important;font-size:17px!important;font-weight:800!important;letter-spacing:.3px;animation:kbTombolDenyut 2.4s ease-in-out infinite;}",
  "      .kb-tambah-lembur>:first-child:active{transform:scale(.98);}",
  "      @keyframes kbTombolDenyut{0%,100%{box-shadow:0 6px 16px rgba(234,88,12,.40)}50%{box-shadow:0 6px 28px rgba(234,88,12,.80)}}",
  "      @media (prefers-reduced-motion:reduce){.kb-tambah-lembur>:first-child{animation:none;box-shadow:0 6px 16px rgba(234,88,12,.40)}}"
].join(eol);

fs.copyFileSync(F, F + ".bak154");
s = s.replace(W0, (m, g1) => m.replace('<div style={{marginBottom:14}}>', '<div className="kb-tambah-lembur" style={{marginBottom:14}}>'));
s = s.split(A_CSS).join(A_CSS + CSS);
for (const [a, b] of T) s = s.split(a).join(b);
fs.writeFileSync(F, s);
console.log("patch154 selesai. Cadangan: " + F + ".bak154");
