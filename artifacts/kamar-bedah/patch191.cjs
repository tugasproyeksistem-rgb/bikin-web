const fs = require("fs");
const f = "src/App.tsx";
const s = fs.readFileSync(f, "utf8");
const lama = 'showToast(`Pengambilan lembur ${jam} jam tercatat (';
const baru = 'showToast(`Data berhasil disimpan. Pengambilan lembur ${jam} jam tercatat (';
const n = s.split(lama).length - 1;
if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x), tidak diubah"); process.exit(1); }
fs.writeFileSync(f + ".bak191", s);
fs.writeFileSync(f, s.split(lama).join(baru));
console.log("OK " + f);
