const fs = require("fs");
const f = "src/App.tsx";
let s = fs.readFileSync(f, "utf8");

const J  = 'VERIFIKASI SELESAI LEMBUR (GPS &amp; ANTI-MANIPULASI WAKTU)';
const KS = '{(rowForm.jenisEntri||"kerja")!=="ambil" && (<LF label="Keterangan">';
const TS = '<LF label={(rowForm.jenisEntri||"kerja")==="ambil"?"Tanda Tangan (inisial nama)":"Tanda Tangan (nama/paraf)"}>';

const masalah = [];
for (const a of [J, KS, TS]) {
  const n = s.split(a).length - 1;
  if (n !== 1) masalah.push("anchor " + n + "x (harus 1x) -> " + a.slice(0, 70));
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

const iJ = s.indexOf(J);
const iK = s.indexOf(KS), eK = s.indexOf("</LF>)}", iK) + "</LF>)}".length;
const iT = s.indexOf(TS), eT = s.indexOf("</LF>", iT) + "</LF>".length;
const blokK = s.slice(iK, eK), blokT = s.slice(iT, eT);

if (!(iJ < iK && iK < iT) || blokK.length > 500 || !blokK.includes("Catatan tambahan") || !blokK.includes("keterangan:e.target.value")
    || blokT.length > 700 || !blokT.includes("ttd:e.target.value") || !blokT.includes("Nama atau paraf")
    || !s.slice(eK, iT).includes('label="Paraf Digital"')) {
  console.error("GAGAL: isi blok tidak sesuai dugaan (K " + blokK.length + ", T " + blokT.length + " karakter), tidak diubah");
  process.exit(1);
}

const KET = ' <span style={{fontWeight:600,fontSize:11,color:"#64748b"}}>(hanya digunakan saat login di awal di tombol input lembur)</span>';
const NOTIF = '{peg && !peg.paraf && (<div style={{gridColumn:"1 / -1",fontSize:12,color:"#92400e",background:"#FEF3C7",borderRadius:8,padding:"8px 12px",fontWeight:600,lineHeight:"1.4"}}><IkPeringatan size={15} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Paraf digital belum dibuat. Buat dulu di Data Pegawai Lembur (tombol Buat Paraf), supaya tanda tangan terpasang otomatis saat baris disimpan.</div>)}';

fs.writeFileSync(f + ".bak192", s);
/* dari belakang ke depan supaya indeks tidak bergeser */
s = s.slice(0, iT) + s.slice(eT);
s = s.slice(0, iK) + NOTIF + s.slice(eK);
s = s.slice(0, iJ) + J + KET + s.slice(iJ + J.length);
fs.writeFileSync(f, s);
console.log("OK " + f);
