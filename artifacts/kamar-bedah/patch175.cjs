const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_LB  = 'm ? lemburJam(m) : "", "", String(e.keperluanLembur || e.keterangan || "")';
const A_KET = '{(rowForm.jenisEntri||"kerja")!=="ambil" && (<LF label="Keterangan">';
[[A_LB, "baris lembur (Transp)"], [A_KET, "isian Keterangan"]].forEach(([a, l]) => cek(a, l));

fs.writeFileSync(file + ".bak175", s);

// 1. kolom Transp di Preview, Excel, dan JPG
s = s.replace(A_LB, () => 'm ? lemburJam(m) : "", String(e.transportasi || ""), String(e.keperluanLembur || e.keterangan || "")');

// 2. isian Transportasi di formulir (hanya lembur kerja)
s = s.replace(A_KET, () =>
  '{(rowForm.jenisEntri||"kerja")!=="ambil" && (<LF label="Transportasi (opsional)"><input style={iS} inputMode="numeric" placeholder="cth: 25000 (kosongkan jika tidak ada)" value={rowForm.transportasi||""} onChange={e=>setRowForm((p:any)=>({...p,transportasi:e.target.value}))}/></LF>)}\n                    ' + A_KET);

fs.writeFileSync(file, s);
console.log("OK " + file);
