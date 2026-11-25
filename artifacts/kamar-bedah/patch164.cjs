const fs = require("fs");

function ubahFile(file, daftar) {
  let s = fs.readFileSync(file, "utf8");
  for (const [dari] of daftar) {
    const n = s.split(dari).length - 1;
    if (n !== 1) { console.error("GAGAL " + file + ": anchor ditemukan " + n + "x -> " + dari.slice(0, 70)); process.exit(1); }
  }
  fs.writeFileSync(file + ".bak164", s);
  for (const [dari, ke] of daftar) s = s.replace(dari, () => ke);
  fs.writeFileSync(file, s);
  console.log("OK " + file + " (" + daftar.length + " perubahan)");
}

ubahFile("src/components/pin-screen.tsx", [
  // panel brand (layar lebar)
  ['<div style={{fontSize:13,fontWeight:700,letterSpacing:3,textTransform:"uppercase",opacity:.75,marginBottom:12}}>RS Panti Rini</div>', ''],
  // kartu login: tulisan kecil di atas judul
  ['<div style={{fontSize:11,fontWeight:700,color:C.g,letterSpacing:2,textTransform:"uppercase",marginBottom:4}}>RS Panti Rini</div>', ''],
  // kartu login: tulisan di bawah judul (dari konstanta HOSPITAL)
  ['<div style={{fontSize:11,color:C.tL,marginTop:6}}>{HOSPITAL}</div>', ''],
  // HOSPITAL tidak dipakai lagi di file ini
  ['import { C, HOSPITAL, PIN_MAX_ATTEMPTS,', 'import { C, PIN_MAX_ATTEMPTS,'],
]);

ubahFile("src/App.tsx", [
  // banner header
  ['<div style={{fontSize:10,fontWeight:800,color:"#1F2937",letterSpacing:2,textTransform:"uppercase",marginBottom:1}}>Rumah Sakit Panti Rini</div>', ''],
]);
