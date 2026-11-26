const fs = require("fs");

function ubah(file, daftar) {
  let s = fs.readFileSync(file, "utf8");
  for (const [dari] of daftar) {
    const n = s.split(dari).length - 1;
    if (n !== 1) { console.error("GAGAL " + file + ": anchor ditemukan " + n + "x -> " + dari.slice(0, 90)); process.exit(1); }
  }
  fs.writeFileSync(file + ".bak170", s);
  for (const [dari, ke] of daftar) s = s.replace(dari, () => ke);
  fs.writeFileSync(file, s);
  console.log("OK " + file + " (" + daftar.length + " perubahan)");
}

const JUDUL = "Sistem Koordinasi Kamar Bedah";
const DESK = "Sistem koordinasi jadwal operasi, lembur, dan monitoring kamar bedah.";
const LAMA_DESK = "Sistem Kamar Bedah - RS Panti Rini — built on Replit. Update this description to reflect the app.";

ubah("index.html", [
  ["<title>Sistem Kamar Bedah - RS Panti Rini</title>", "<title>" + JUDUL + "</title>"],
  ['<meta name="description" content="' + LAMA_DESK + '" />', '<meta name="description" content="' + DESK + '" />'],
  ['<meta property="og:title" content="Sistem Kamar Bedah - RS Panti Rini" />', '<meta property="og:title" content="' + JUDUL + '" />'],
  ['<meta property="og:description" content="' + LAMA_DESK + '" />', '<meta property="og:description" content="' + DESK + '" />'],
  ['<meta name="twitter:title" content="Sistem Kamar Bedah - RS Panti Rini" />', '<meta name="twitter:title" content="' + JUDUL + '" />'],
  ['<meta name="twitter:description" content="' + LAMA_DESK + '" />', '<meta name="twitter:description" content="' + DESK + '" />'],
]);

ubah("public/manifest.json", [
  ['"name": "Sistem Kamar Bedah - RS Panti Rini"', '"name": "' + JUDUL + '"'],
  ['"description": "Sistem koordinasi jadwal operasi, lembur, dan monitoring kamar bedah RS Panti Rini"', '"description": "' + DESK.replace(/\.$/, "") + '"'],
]);
