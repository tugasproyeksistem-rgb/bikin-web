const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");
const dari = '<input style={iS} inputMode="numeric" placeholder="cth: 25000 (kosongkan jika tidak ada)"';
const n = s.split(dari).length - 1;
if (n !== 1) { console.error("GAGAL: isian transportasi ditemukan " + n + "x (harus 1x)"); process.exit(1); }
fs.writeFileSync(file + ".bak177", s);
s = s.replace(dari, () => '<input style={iS} placeholder="cth: 25000 atau Ojek online (kosongkan jika tidak ada)"');
fs.writeFileSync(file, s);
console.log("OK " + file);
