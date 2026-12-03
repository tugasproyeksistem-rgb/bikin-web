const fs = require("fs");
const f = "src/App.tsx";
let s = fs.readFileSync(f, "utf8");

const PENANDA = "const buatSheetFormLembur = (";
const LAMA = "const jmlBaris = Math.max(daftar.length,20);";
const BARU = "const jmlBaris = daftar.length;";

const nP = s.split(PENANDA).length - 1;
if (nP !== 1) { console.error("GAGAL: penanda fungsi " + nP + "x (harus 1x), tidak diubah"); process.exit(1); }
const a = s.indexOf(PENANDA);
const b = s.indexOf(LAMA, a);
if (b < 0 || b - a > 4000) { console.error("GAGAL: baris jmlBaris tidak ada di dalam fungsi, tidak diubah"); process.exit(1); }

fs.writeFileSync(f + ".bak196", s);
fs.writeFileSync(f, s.slice(0, b) + BARU + s.slice(b + LAMA.length));
console.log("OK " + f);
