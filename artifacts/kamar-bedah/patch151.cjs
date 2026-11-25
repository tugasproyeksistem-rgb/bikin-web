const fs = require("fs");
const APP = "src/App.tsx";
const src = fs.readFileSync(APP, "utf8");
const hit = (s, k) => s.split(k).length - 1;
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
if (src.includes("PembaruanAdmin")) { console.log("Sudah terpasang."); process.exit(0); }
const IMP = 'import { ViewPengumuman } from "./components/view-pengumuman";';
const REN = '{tab==="pengumuman" && <ViewPengumuman staff={staff} showToast={showToast} role={role}/>}';
if (hit(src, IMP) !== 1) gagal("titik import tidak tepat 1x.");
if (hit(src, REN) !== 1) gagal("titik render tidak tepat 1x.");
const eol = src.includes("\r\n") ? "\r\n" : "\n";
fs.copyFileSync(APP, APP + ".bak151");
let out = src.replace(IMP, IMP + eol + 'import { PembaruanAdmin } from "./components/pembaruan-admin";');
out = out.replace(REN, '{tab==="pengumuman" && <><ViewPengumuman staff={staff} showToast={showToast} role={role}/><PembaruanAdmin role={role} showToast={showToast}/></>}');
fs.writeFileSync(APP, out);
console.log("App.tsx diubah. Cadangan: " + APP + ".bak151");
