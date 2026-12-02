const fs = require("fs");
const f = "src/components/mutu-notif.tsx";
const s = fs.readFileSync(f, "utf8");
const lama = 'showToast && showToast("Pesan notifikasi disimpan", C.s)';
const baru = 'showToast && showToast("Data berhasil disimpan", C.s)';
const n = s.split(lama).length - 1;
if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x), tidak diubah"); process.exit(1); }
fs.writeFileSync(f + ".bak188", s);
fs.writeFileSync(f, s.split(lama).join(baru));
console.log("OK " + f);
