const fs = require("fs");
const APP = "src/App.tsx";
const src = fs.readFileSync(APP, "utf8");
const eol = src.includes("\r\n") ? "\r\n" : "\n";

if (src.includes("patch149")) { console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0); }

const ANCHOR = "        .kb-content{padding:28px 40px 48px;}" + eol + "      }";
const n = src.split(ANCHOR).length - 1;
if (n !== 1) { console.error("GAGAL: titik sisip ditemukan " + n + "x (harus 1x). Tidak ada yang diubah."); process.exit(1); }

const BLOK = [
  "",
  "",
  "      /* ── Full layar desktop (patch149) ── */",
  "      @media(min-width:1024px){",
  "        body{padding:0!important;}",
  "        #root{max-width:none!important;}",
  "        .kbShell{max-width:none!important;border-radius:0!important;min-height:100vh!important;}",
  "      }"
].join(eol);

fs.copyFileSync(APP, APP + ".bak149");
fs.writeFileSync(APP, src.replace(ANCHOR, ANCHOR + BLOK));
console.log("patch149 selesai. Cadangan: " + APP + ".bak149");
