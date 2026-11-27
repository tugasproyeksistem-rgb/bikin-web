const fs = require("fs");
const file = "src/components/view-statistik.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_NAMA  = String.raw`split(/[\n;\/&+]+/)`;
const A_AKTIF = 'const bulanAktif = bulanPrw && bulanList.includes(bulanPrw) ? bulanPrw : (bulanList[0] || "");';
const A_SH    = '<SH label="Statistik Perawat per Bulan"/>';
const A_SB    = '<StatistikBulanan ops={ops} archive={archive}/>';
[[A_NAMA, "pemisah nama"], [A_AKTIF, "bulanAktif"], [A_SH, "kartu Statistik Perawat"], [A_SB, "StatistikBulanan"]]
  .forEach(([a, l]) => cek(a, l));

// ambil blok kartu perawat (dari <Card> sebelum judul sampai </Card> pertama sesudahnya)
const iSh = s.indexOf(A_SH);
const iCard = s.lastIndexOf("<Card>", iSh);
const iEnd = s.indexOf("</Card>", iSh);
if (iCard < 0 || iEnd < 0) { console.error("GAGAL: batas kartu perawat tidak ketemu"); process.exit(1); }
const blok = s.slice(iCard, iEnd + "</Card>".length);
if (blok.split("<Card>").length !== 2) { console.error("GAGAL: blok kartu tidak seperti dugaan"); process.exit(1); }

fs.writeFileSync(file + ".bak172", s);

// 1. pemisah nama: tambah tanda |
s = s.replace(A_NAMA, () => String.raw`split(/[\n;\/&+|]+/)`);

// 2. bulan otomatis: bulan berjalan kalau ada datanya, kalau tidak bulan terbaru
s = s.replace(A_AKTIF, () => 'const bulanIni = hariIni.slice(0,7);\n  const bulanAktif = bulanPrw && bulanList.includes(bulanPrw) ? bulanPrw : (bulanList.includes(bulanIni) ? bulanIni : (bulanList[0] || ""));');

// 3. pindahkan kartu: hapus dari posisi lama, sisipkan tepat di bawah StatistikBulanan
s = s.replace(blok, () => "");
s = s.replace(A_SB, () => A_SB + "\n\n      " + blok);

fs.writeFileSync(file, s);
console.log("OK " + file);
