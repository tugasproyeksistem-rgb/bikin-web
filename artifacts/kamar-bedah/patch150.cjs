const fs = require("fs");
const APP = "src/App.tsx";
const HAR = "src/components/view-laporan-harian.tsx";
const KJ = "src/components/view-laporan-kepala-jaga.tsx";

const rd = (p) => fs.readFileSync(p, "utf8");
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
const hit = (s, k) => s.split(k).length - 1;

let app = rd(APP), har = rd(HAR), kj = rd(KJ);
const eolApp = app.includes("\r\n") ? "\r\n" : "\n";
const eolHar = har.includes("\r\n") ? "\r\n" : "\n";
const eolKj = kj.includes("\r\n") ? "\r\n" : "\n";

if (app.includes("patch150") || har.includes("kb-lap-2kol") || kj.includes("kb-lap-2kol")) {
  console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0);
}

/* 1. CSS di App.tsx (setelah blok patch149) */
const ANCH_CSS = "        .kbShell{max-width:none!important;border-radius:0!important;min-height:100vh!important;}" + eolApp + "      }";
if (hit(app, ANCH_CSS) !== 1) gagal("titik CSS patch149 tidak ditemukan tepat 1x.");
const CSS = [
  "",
  "",
  "      /* ── Laporan: riwayat kolom kanan (patch150) ── */",
  "      @media(min-width:1280px){",
  "        .kb-lap-2kol{display:flex;gap:16px;align-items:flex-start;}",
  "        .kb-lap-kiri{flex:1;min-width:0;}",
  "        .kb-lap-kanan{width:360px;flex:none;}",
  "        .kb-lap-kanan>*{margin-top:0!important;}",
  "      }"
].join(eolApp);
app = app.replace(ANCH_CSS, ANCH_CSS + CSS);

/* 2. Laporan Harian OK */
if (hit(har, "<RiwayatBulanan ") !== 1) gagal("RiwayatBulanan di view-laporan-harian tidak tepat 1x.");
const reOpenH = /<div style=\{\{ paddingBottom: 24 \}\}>(\s*<Card>\s*<SH label="Laporan Harian OK" \/>)/g;
if ((har.match(reOpenH) || []).length !== 1) gagal("pembuka Laporan Harian OK tidak ditemukan tepat 1x.");
har = har.replace(reOpenH, (m, g1) => '<div className="kb-lap-2kol" style={{ paddingBottom: 24 }}>' + eolHar + '      <div className="kb-lap-kiri">' + g1);
const reBlokH = /      <RiwayatBulanan judul="Riwayat per bulan"[\s\S]*?onExcelBulan=\{excelBulan\} \/>\r?\n/;
const mH = reBlokH.exec(har);
if (!mH) gagal("blok RiwayatBulanan Laporan Harian tidak ditemukan.");
const blokH = mH[0];
let sebelumH = har.slice(0, mH.index);
let sesudahH = har.slice(mH.index + blokH.length);
const reTutupH = /\r?\n    <\/div>\r?\n  \);/;
const tH = reTutupH.exec(sesudahH);
if (!tH) gagal("penutup pembungkus Laporan Harian tidak ditemukan.");
sesudahH = sesudahH.slice(0, tH.index) + eolHar + "      </div>" + eolHar + '      <div className="kb-lap-kanan">' + eolHar + blokH.replace(/\r?\n$/, "") + eolHar + "      </div>" + sesudahH.slice(tH.index);
har = sebelumH + sesudahH;

/* 3. Laporan Kepala Jaga */
if (hit(kj, "<RiwayatBulanan ") !== 1) gagal("RiwayatBulanan di view-laporan-kepala-jaga tidak tepat 1x.");
const reOpenK = /<div style=\{\{ paddingBottom: 24 \}\}>(\s*<Card>\s*<SH label="Laporan Kepala Jaga" \/>)/g;
if ((kj.match(reOpenK) || []).length !== 1) gagal("pembuka Laporan Kepala Jaga tidak ditemukan tepat 1x.");
kj = kj.replace(reOpenK, (m, g1) => '<div className="kb-lap-2kol" style={{ paddingBottom: 24 }}>' + eolKj + '      <div className="kb-lap-kiri">' + g1);
const reBlokK = /      <RiwayatBulanan judul="Riwayat tersimpan per bulan"[\s\S]*?onExcelBulan=\{excelBulan\} \/>\r?\n/;
const mK = reBlokK.exec(kj);
if (!mK) gagal("blok RiwayatBulanan Kepala Jaga tidak ditemukan.");
const blokK = mK[0];
kj = kj.slice(0, mK.index) + "      </div>" + eolKj + '      <div className="kb-lap-kanan">' + eolKj + blokK.replace(/\r?\n$/, "") + eolKj + "      </div>" + eolKj + kj.slice(mK.index + blokK.length);

/* tulis semua (setelah semua pengecekan lolos) */
fs.copyFileSync(APP, APP + ".bak150");
fs.copyFileSync(HAR, HAR + ".bak150");
fs.copyFileSync(KJ, KJ + ".bak150");
fs.writeFileSync(APP, app);
fs.writeFileSync(HAR, har);
fs.writeFileSync(KJ, kj);
console.log("patch150 selesai. Cadangan: *.bak150");
