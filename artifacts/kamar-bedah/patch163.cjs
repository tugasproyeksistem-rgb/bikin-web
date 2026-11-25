const fs = require("fs");
const file = "src/App.tsx";
const dari = '<div style={{fontSize:15}}>{n}</div>{lb}{merah?" ●":""}';
const ke = '<div style={{fontSize:12,fontWeight:800,color:merah?C.d:"#7C3AED",letterSpacing:0.3}}>Langkah {n}</div><div style={{fontSize:12}}>{lb}{merah?" ●":""}</div>';
const s = fs.readFileSync(file, "utf8");
const n = s.split(dari).length - 1;
if (n !== 1) { console.error("GAGAL: anchor ditemukan " + n + "x (harus 1x)"); process.exit(1); }
fs.writeFileSync(file + ".bak163", s);
fs.writeFileSync(file, s.replace(dari, () => ke));
console.log("OK " + file);
