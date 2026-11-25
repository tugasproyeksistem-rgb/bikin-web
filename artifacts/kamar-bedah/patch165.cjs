const fs = require("fs");
const file = "src/App.tsx";
const dari = '<div style={{fontSize:13,opacity:.8,marginBottom:20}}>Rumah Sakit Panti Rini</div>\n';
const s = fs.readFileSync(file, "utf8");
const n = s.split(dari).length - 1;
if (n !== 1) { console.error("GAGAL: anchor ditemukan " + n + "x (harus 1x)"); process.exit(1); }
fs.writeFileSync(file + ".bak165", s);
fs.writeFileSync(file, s.replace(dari, () => ""));
console.log("OK " + file);
