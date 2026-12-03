const fs = require("fs");
const f = "src/App.tsx";
let s = fs.readFileSync(f, "utf8");

const MULAI = '{peg && peg.paraf && (<LF label="Paraf Digital">';
const n = s.split(MULAI).length - 1;
if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x), tidak diubah"); process.exit(1); }

const a = s.indexOf(MULAI);
const AKHIR = "</LF>)}";
const b = s.indexOf(AKHIR, a) + AKHIR.length;
const blok = s.slice(a, b);
if (b <= a || blok.length > 3000 || !blok.includes("Pakai paraf digital") || !blok.includes("Lepas")
    || !blok.includes("Kolom tanda tangan dikosongkan") || blok.includes("label=\"Keterangan\"")) {
  console.error("GAGAL: isi blok tidak sesuai dugaan (" + blok.length + " karakter), tidak diubah");
  process.exit(1);
}

const BARU = '{peg && peg.paraf && (<LF label="Paraf Digital"><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}><img src={peg.paraf} alt="paraf" style={{height:44,maxWidth:140,background:"#fff",border:"1px solid #CBD5E1",borderRadius:8,padding:2}}/>{(!editRow || rowForm.ttd===LEMBUR_PARAF) && <span style={{fontSize:12,fontWeight:700,color:C.s}}>✓ Terpasang otomatis</span>}</div></LF>)}';

fs.writeFileSync(f + ".bak193", s);
fs.writeFileSync(f, s.slice(0, a) + BARU + s.slice(b));
console.log("OK " + f + " (blok lama " + blok.length + " karakter diganti)");
