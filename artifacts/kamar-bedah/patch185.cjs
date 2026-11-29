const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");
const helper = fs.readFileSync("p185_helper.txt", "utf8").replace(/\s+$/, "");
const ganti  = fs.readFileSync("p185_ganti.txt", "utf8").replace(/\s+$/, "");

const C1 = 'const downloadRekapExcelCore = (rekapRows: any[]) => {';
const C2 = 'downloadRekapExcelCore(baris);';
const C3a = '/* Detail sheets per employee */';
const C3b = 'XLSX.writeFile(wb,`RekapLembur_${rekapYM}.xlsx`);';
for (const a of [C1, C2, C3a, C3b]) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x) -> " + a.slice(0, 80)); process.exit(1); }
}
const a = s.indexOf(C3a), b = s.indexOf(C3b) + C3b.length;
const blok = s.slice(a, b);
if (b <= a || blok.length > 4500 || !blok.includes("Tgl Awal Lembur") || !blok.includes("rekapRows.forEach")) {
  console.error("GAGAL: blok sheet lama tidak sesuai dugaan (" + blok.length + " karakter), tidak diubah"); process.exit(1);
}

fs.writeFileSync(file + ".bak185", s);
s = s.slice(0, a) + ganti + s.slice(b);
s = s.replace(C1, () => helper).replace(C2, () => "await " + C2);
fs.writeFileSync(file, s);
console.log("OK " + file + " (blok lama " + blok.length + " karakter diganti)");
