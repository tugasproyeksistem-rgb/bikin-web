const fs = require("fs");
const F = "src/components/view-rekening.tsx";
let s = fs.readFileSync(F, "utf8");
const hit = (k) => s.split(k).length - 1;
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
if (s.includes("Bahan Habis Pakai")) { console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0); }

const A = 'judul("Lain - Lain :")';
const B = 'tambah("Lain-lain", rek.lain)';
const C = '<Seksi judul="Lain-lain" rows={rek.lain}';
if (hit(A) !== 1) gagal("judul cetak tidak ditemukan tepat 1x.");
if (hit(B) !== 1) gagal("judul ekspor Excel tidak ditemukan tepat 1x.");
if (hit(C) !== 1) gagal("judul formulir tidak ditemukan tepat 1x.");

fs.copyFileSync(F, F + ".bak152");
s = s.split(A).join('judul("Bahan Habis Pakai :")');
s = s.split(B).join('tambah("Bahan Habis Pakai", rek.lain)');
s = s.split(C).join('<Seksi judul="Bahan Habis Pakai" rows={rek.lain}');
fs.writeFileSync(F, s);
console.log("patch152 selesai. Cadangan: " + F + ".bak152");
