const fs = require("fs");
const f = "src/App.tsx";
let s = fs.readFileSync(f, "utf8");

const L1 = 'const src = (!editRow && peg && peg.paraf && !String(src0.ttd||"").trim()) ? {...src0, ttd: LEMBUR_PARAF} : src0;';
const B1 = 'const src = (peg && peg.paraf && !String(src0.ttd||"").trim()) ? {...src0, ttd: LEMBUR_PARAF} : src0;';
const L2 = '{(!editRow || rowForm.ttd===LEMBUR_PARAF) && <span style={{fontSize:12,fontWeight:700,color:C.s}}>✓ Terpasang otomatis</span>}';
const B2 = '{(!String(rowForm.ttd||"").trim() || rowForm.ttd===LEMBUR_PARAF) && <span style={{fontSize:12,fontWeight:700,color:C.s}}>✓ Terpasang otomatis</span>}';

const masalah = [];
for (const a of [L1, L2]) {
  const n = s.split(a).length - 1;
  if (n !== 1) masalah.push("anchor " + n + "x (harus 1x) -> " + a.slice(0, 70));
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

fs.writeFileSync(f + ".bak194", s);
fs.writeFileSync(f, s.replace(L1, () => B1).replace(L2, () => B2));
console.log("OK " + f);
