const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");
const dari = 'jumlahJamAmbil: "", keperluanLembur: "", keterangan: "", ttd: ""';
const n = s.split(dari).length - 1;
if (n !== 2) { console.error("GAGAL: entri absen ditemukan " + n + "x (harus 2x)"); process.exit(1); }
fs.writeFileSync(file + ".bak178", s);
s = s.split(dari).join('jumlahJamAmbil: "", keperluanLembur: "", keterangan: "", ttd: (peg && peg.paraf ? LEMBUR_PARAF : "")');
fs.writeFileSync(file, s);
console.log("OK " + file + " (2 perubahan)");
