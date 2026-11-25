/* patch160.cjs — Revisi tampilan multistep:
   1) Laporan Harian OK: dari 4 langkah jadi 2 langkah
        1 Shift & Operasi        : tanggal/shift/dari-ke, 1. Ringkasan, 2. Jadwal operasi, 3. Rencana operasi
        2 Kondisi & Serah Terima : 4. Peralatan, 5. Stok, 6. Kejadian, 7. Serah terima (+ Preview), Unduh Excel
   2) Tombol "Lanjut" berwarna ORANYE (#EA580C) di tab Laporan Harian OK dan tab Daftar.
   3) Tombol "Lihat preview laporan" berwarna UNGU (#7C3AED).
   MURNI TAMPILAN: isian, validasi, simpan, dan format data tidak diubah.
   Merah sengaja tidak dipakai karena sudah jadi warna peringatan (kotak "Data belum lengkap").

   Syarat: patch157 dan patch159 sudah terpasang.
   Pakai (dari folder artifacts/kamar-bedah):  node patch160.cjs
   Cadangan otomatis: App.tsx.bak160, view-laporan-harian.tsx.bak160, langkah-bertahap.tsx.bak160
   Kalau satu titik sambung saja tidak cocok, script berhenti dan TIDAK menulis apa pun. */

const fs = require("fs");
const path = require("path");

const APP = path.join(__dirname, "src", "App.tsx");
const VIEW = path.join(__dirname, "src", "components", "view-laporan-harian.tsx");
const KOMP = path.join(__dirname, "src", "components", "langkah-bertahap.tsx");

function gagal(pesan) { console.error(pesan); process.exit(1); }

for (const f of [APP, VIEW, KOMP]) {
  if (!fs.existsSync(f)) gagal("File tidak ditemukan: " + f + ". Jalankan dari folder artifacts/kamar-bedah (dan pastikan patch157 + patch159 sudah terpasang).");
}

const ORANYE = "#EA580C";
const UNGU = "#7C3AED";

const baca = (f) => fs.readFileSync(f, "utf8");
const dokumen = {
  app: { f: APP, src: baca(APP) },
  view: { f: VIEW, src: baca(VIEW) },
  komp: { f: KOMP, src: baca(KOMP) },
};

if (dokumen.view.src.includes('"Kondisi & Serah Terima"')) gagal("Patch160 sepertinya sudah pernah dipasang (2 langkah sudah ada). Dibatalkan.");

const pastikanSatu = (nama, d, re) => {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  const n = (d.src.match(new RegExp(re.source, flags)) || []).length;
  if (n !== 1) gagal("TITIK SAMBUNG '" + nama + "' ditemukan " + n + " kali (harus 1). Dibatalkan, tidak ada yang diubah.");
};

// ------------------------------------------------------------ titik sambung
const reLanjutDaftar = /<Btn full onClick=\{\(\)=>pindahLangkah\(langkah\+1\)\} style=\{\{flex:2,padding:"14px",fontSize:15\}\}>Lanjut →<\/Btn>/;
const reProps = /labels=\{\["Shift", "Operasi", "Kondisi", "Serah Terima"\]\} groups=\{\[\[0, 1\], \[2, 3\], \[4, 5, 6\], \[7, 8\]\]\}/;
const rePreview = /<Btn full onClick=\{keAtasPreview\}>([\s\S]*?)<\/Btn>/;
const reLanjutKomp = /border: "none", background: w, color: "#fff"/;

pastikanSatu("tombol Lanjut tab Daftar", dokumen.app, reLanjutDaftar);
pastikanSatu("props FormBertahap Laporan Harian", dokumen.view, reProps);
pastikanSatu("tombol Lihat preview laporan", dokumen.view, rePreview);
pastikanSatu("tombol Lanjut di langkah-bertahap", dokumen.komp, reLanjutKomp);

// ================================================================== terapkan
dokumen.app.src = dokumen.app.src.replace(reLanjutDaftar, () =>
  '<button type="button" onClick={()=>pindahLangkah(langkah+1)} style={{flex:2,padding:"14px",borderRadius:10,border:"none",background:"' + ORANYE + '",color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Lanjut →</button>');

dokumen.view.src = dokumen.view.src.replace(reProps, () =>
  'labels={["Shift & Operasi", "Kondisi & Serah Terima"]} groups={[[0, 1, 2, 3], [4, 5, 6, 7, 8]]}');

dokumen.view.src = dokumen.view.src.replace(rePreview, (m, isi) =>
  '<button type="button" onClick={keAtasPreview} style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "none", background: "' + UNGU + '", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>' + isi + '</button>');

dokumen.komp.src = dokumen.komp.src.replace(reLanjutKomp, () => 'border: "none", background: "' + ORANYE + '", color: "#fff"');

// ===================================================================== tulis
for (const k of Object.keys(dokumen)) {
  fs.copyFileSync(dokumen[k].f, dokumen[k].f + ".bak160");
  fs.writeFileSync(dokumen[k].f, dokumen[k].src, "utf8");
}

console.log("Patch160 terpasang. Cadangan: *.bak160 di samping tiap file.");
console.log("  diubah : src/App.tsx, src/components/view-laporan-harian.tsx, src/components/langkah-bertahap.tsx");
console.log("Berikutnya: typecheck, build, commit, deploy seperti biasa.");
