const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const BARIS = 'setC(0,7,"Sisa Jam Lembur Bln Lalu : ........... + "+lemburJam(tot.kerja)+" = ........... - "+lemburJam(tot.ambil)+" = ...........");';
const GABUNG_LAMA = '[merge(0,7,0,12),merge(4,7,4,9)';
const GABUNG_BARU = '[merge(4,7,4,9)';

for (const [a, n] of [[BARIS, 2], [GABUNG_LAMA, 2]]) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error("GAGAL: anchor " + c + "x (harus " + n + "x) -> " + a.slice(0, 70)); process.exit(1); }
}

fs.writeFileSync(file + ".bak187", s);
s = s.split(BARIS).join("").split(GABUNG_LAMA).join(GABUNG_BARU);
fs.writeFileSync(file, s);
console.log("OK " + file + " (baris Sisa Jam Lembur Bln Lalu dihapus di Preview dan Rekap)");
