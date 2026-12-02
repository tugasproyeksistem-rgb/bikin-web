const fs = require("fs");
const f = "src/components/view-jadwal.tsx";
let s = fs.readFileSync(f, "utf8");

const GAGAL = 'showToast(`Gagal: ${res?.error||"error"}`,C.d); } });';
const SUKSES = 'showToast(`Gagal: ${res?.error||"error"}`,C.d); } else { showToast("Data berhasil disimpan",C.s); } });';

const penanda = ['"MULAI_OPERASI"', '"SELESAI_OPERASI"', '"AKTIFKAN_OPERASI"'];
const masalah = [];
for (const p of penanda) {
  const n = s.split(p).length - 1;
  if (n !== 1) { masalah.push("penanda " + p + " " + n + "x (harus 1x)"); continue; }
  const i = s.indexOf(p);
  const j = s.indexOf(GAGAL, i);
  if (j < 0 || j - i > 700) masalah.push("baris upsert setelah " + p + " tidak ketemu dekat penanda");
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

fs.writeFileSync(f + ".bak189", s);
for (const p of penanda) {
  const i = s.indexOf(p);
  const j = s.indexOf(GAGAL, i);
  s = s.slice(0, j) + SUKSES + s.slice(j + GAGAL.length);
}
fs.writeFileSync(f, s);
console.log("OK " + f + " (3 tombol: Mulai, Selesai, Aktifkan)");
