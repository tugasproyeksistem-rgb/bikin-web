/* patch161.cjs — Tab Daftar (grup Operasi): dari 4 langkah jadi 3 langkah.
     1 Pasien    : Data Pasien
     2 Tindakan  : Jenis Operasi & Tindakan
     3 Tim       : Tim Dokter + Tim Perawat  (Simpan ada di langkah ini)
   MURNI TAMPILAN: isian, validasi, simpan, dan format data tidak diubah.
   Daftar merah "Data belum lengkap" di Home ikut memakai nama langkah baru
   (dokter operator = Langkah 3 · Tim).

   Syarat: patch157, patch158, dan patch160 sudah terpasang.
   Pakai (dari folder artifacts/kamar-bedah):  node patch161.cjs
   Cadangan otomatis: App.tsx.bak161 dan kelengkapan.ts.bak161
   Kalau satu titik sambung saja tidak cocok, script berhenti dan TIDAK menulis apa pun. */

const fs = require("fs");
const path = require("path");

const APP = path.join(__dirname, "src", "App.tsx");
const KELENGKAPAN = path.join(__dirname, "src", "utils", "kelengkapan.ts");

function gagal(pesan) { console.error(pesan); process.exit(1); }

for (const f of [APP, KELENGKAPAN]) {
  if (!fs.existsSync(f)) gagal("File tidak ditemukan: " + f + ". Jalankan dari folder artifacts/kamar-bedah (patch157 dan patch158 harus sudah terpasang).");
}

const dok = {
  app: { f: APP, src: fs.readFileSync(APP, "utf8") },
  kel: { f: KELENGKAPAN, src: fs.readFileSync(KELENGKAPAN, "utf8") },
};

if (dok.kel.src.includes('["Pasien", "Tindakan", "Tim"]')) gagal("Patch161 sepertinya sudah pernah dipasang. Dibatalkan.");

const hitung = (src, teks) => src.split(teks).length - 1;
const pastikanSatu = (nama, d, teks) => {
  const n = hitung(d.src, teks);
  if (n !== 1) gagal("TITIK SAMBUNG '" + nama + "' ditemukan " + n + " kali (harus 1). Dibatalkan, tidak ada yang diubah.");
};

// ------------------------------------------------------------ titik sambung
const T_LABEL = 'const LABEL_LANGKAH=["Pasien","Tindakan","Dokter","Perawat"];';
const T_MAKS = "setLangkah(Math.max(1,Math.min(4,n)));";
const T_EFEK = "setLangkah(w>=1&&w<=4?w:1)";
const T_PANEL = "{tampilKonfirm && langkah===4 && (()=>{";
const T_CSS = ".kb-steps[data-l='3']>*:not(:nth-child(3)){display:none}.kb-steps[data-l='4']>*:not(:nth-child(4)){display:none}";
const reNav = /\{langkah<4(\s*)\?/;
const T_NAMA = 'export const NAMA_LANGKAH = ["Pasien", "Tindakan", "Dokter", "Perawat"];';

pastikanSatu("LABEL_LANGKAH", dok.app, T_LABEL);
pastikanSatu("batas langkah di pindahLangkah", dok.app, T_MAKS);
pastikanSatu("batas langkah dari Home", dok.app, T_EFEK);
pastikanSatu("panel Simpan Saja", dok.app, T_PANEL);
pastikanSatu("aturan CSS langkah 3 dan 4", dok.app, T_CSS);
{
  const n = (dok.app.src.match(new RegExp(reNav.source, "g")) || []).length;
  if (n !== 1) gagal("TITIK SAMBUNG 'tombol Lanjut/Simpan' ditemukan " + n + " kali (harus 1). Dibatalkan, tidak ada yang diubah.");
}
pastikanSatu("NAMA_LANGKAH", dok.kel, T_NAMA);

// ================================================================== terapkan
dok.app.src = dok.app.src.split(T_LABEL).join('const LABEL_LANGKAH=["Pasien","Tindakan","Tim"];');
dok.app.src = dok.app.src.split(T_MAKS).join("setLangkah(Math.max(1,Math.min(3,n)));");
dok.app.src = dok.app.src.split(T_EFEK).join("setLangkah(w>=1&&w<=3?w:1)");
dok.app.src = dok.app.src.split(T_PANEL).join("{tampilKonfirm && langkah===3 && (()=>{");
dok.app.src = dok.app.src.split(T_CSS).join(".kb-steps[data-l='3']>*:not(:nth-child(3)):not(:nth-child(4)){display:none}");
dok.app.src = dok.app.src.replace(reNav, (m, ws) => "{langkah<3" + ws + "?");
dok.kel.src = dok.kel.src.split(T_NAMA).join('export const NAMA_LANGKAH = ["Pasien", "Tindakan", "Tim"];');

// ===================================================================== tulis
for (const k of Object.keys(dok)) {
  fs.copyFileSync(dok[k].f, dok[k].f + ".bak161");
  fs.writeFileSync(dok[k].f, dok[k].src, "utf8");
}

console.log("Patch161 terpasang. Cadangan: *.bak161 di samping tiap file.");
console.log("  diubah : src/App.tsx, src/utils/kelengkapan.ts");
console.log("Berikutnya: typecheck, build, commit, deploy seperti biasa.");
