const fs = require("fs");
const file = "src/App.tsx";
const s = fs.readFileSync(file, "utf8");

const jSupa = 'label="Download Lembur dari Supabase"';
const jDbx  = 'label="Download Lembur dari Dropbox"';
const nS = s.split(jSupa).length - 1, nD = s.split(jDbx).length - 1;
if (nS !== 1 || nD !== 1) { console.error("GAGAL: judul kartu Supabase " + nS + "x, Dropbox " + nD + "x (harus 1x semua)"); process.exit(1); }

const i = s.indexOf(jSupa);
const a = s.lastIndexOf("{/*", i);
const akhir = "{lemburPegawai.length===0 ? (";
const b = s.indexOf(akhir, s.indexOf(jDbx));
if (a < 0 || b < 0 || b <= a) { console.error("GAGAL: batas blok tidak ketemu"); process.exit(1); }

const blok = s.slice(a, b);
const aman = blok.includes("downloadLemburFromSupa") && blok.includes("downloadLemburFromDropbox")
  && !blok.includes("downloadRekapExcel") && !blok.includes("Rekap Lembur Bulanan")
  && blok.length < 6000;
if (!aman) { console.error("GAGAL: isi blok tidak sesuai dugaan (" + blok.length + " karakter), tidak diubah"); process.exit(1); }

fs.writeFileSync(file + ".bak181", s);
fs.writeFileSync(file, s.slice(0, a) + s.slice(b));
console.log("OK: dihapus " + blok.length + " karakter (kartu Supabase dan Dropbox)");
