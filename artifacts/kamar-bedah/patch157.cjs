/* patch157.cjs — Form Daftar (grup Operasi) jadi multistep 4 langkah.
   MURNI TAMPILAN: semua field, state data, nama field, dan cara simpan ke
   Supabase TIDAK diubah. Validasi simpan juga belum diubah (tahap berikutnya).

   Pakai (dari folder artifacts/kamar-bedah):
     node patch157.cjs
   Cadangan otomatis: src/App.tsx.bak157
   Kalau satu saja titik sambung tidak cocok, script berhenti dan TIDAK menulis apa pun. */

const fs = require("fs");
const path = require("path");

const APP = path.join(__dirname, "src", "App.tsx");
if (!fs.existsSync(APP)) {
  console.error("src/App.tsx tidak ditemukan. Jalankan dari folder artifacts/kamar-bedah.");
  process.exit(1);
}

let src = fs.readFileSync(APP, "utf8");
const EOL = src.includes("\r\n") ? "\r\n" : "\n";
const fixEol = (s) => s.replace(/\r?\n/g, EOL);

if (src.includes("kb-langkah-bar")) {
  console.error("Patch ini sudah pernah dipasang (kb-langkah-bar sudah ada). Dibatalkan.");
  process.exit(1);
}
if (!/import\s*(?:React\s*,\s*)?\{[^}]*\buseEffect\b[^}]*\}\s*from\s*["']react["']/.test(src)) {
  console.error("useEffect tidak terdeteksi di import react. Dibatalkan, kabari saya baris import react di App.tsx.");
  process.exit(1);
}

const countOf = (re) => {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  return (src.match(new RegExp(re.source, flags)) || []).length;
};
const mustBeOne = (nama, re) => {
  const n = countOf(re);
  if (n !== 1) {
    console.error("TITIK SAMBUNG '" + nama + "' ditemukan " + n + " kali (harus 1). Dibatalkan, tidak ada yang diubah.");
    process.exit(1);
  }
};

// ---------------------------------------------------------------- blok kode
const BLOK_STATE = String.raw`  /* ===== MULTISTEP FORM DAFTAR (patch157) — murni tampilan ===== */
  const [langkah,setLangkah]=useState<number>(1);
  const [cobaSimpan,setCobaSimpan]=useState<boolean>(false);
  useEffect(()=>{ setLangkah(1); setCobaSimpan(false); },[editingOp?.id]);
  const LABEL_LANGKAH=["Pasien","Tindakan","Dokter","Perawat"];
  // Cerminan aturan wajib yang SEKARANG berlaku di saveOpFn (tidak menambah aturan baru).
  const kurangPerLangkah=():Record<number,string[]>=>{
    const f:any=opForm||{};
    const k:Record<number,string[]>={1:[],2:[],3:[],4:[]};
    if(!f.patient||!String(f.patient).trim()) k[1].push("Nama pasien");
    if(!f.rm||!String(f.rm).trim()) k[1].push("No. RM");
    if(implantAktif() && f.implant==="ya" && !f.kelompokImplant) k[1].push("Kelompok implant");
    if(!f.diagnosis||!String(f.diagnosis).trim()) k[2].push("Diagnosa");
    if(!f.procedure||!String(f.procedure).trim()) k[2].push("Tindakan");
    if(!f.date) k[2].push("Tanggal");
    if(!f.time) k[2].push("Jam");
    if(!f.surgeon) k[3].push("Dokter operator");
    return k;
  };
  const pindahLangkah=(n:number)=>{
    setLangkah(Math.max(1,Math.min(4,n)));
    setTimeout(()=>{ try{ document.getElementById("kb-langkah-bar")?.scrollIntoView({behavior:"smooth",block:"start"}); }catch{ /* abaikan */ } },60);
  };
  const klikSimpan=()=>{
    const k=kurangPerLangkah();
    const p=[1,2,3,4].find(n=>k[n].length>0);
    setCobaSimpan(true);
    if(p) pindahLangkah(p);
    saveOp();
  };`;

const BLOK_INDIKATOR = String.raw`<div id="kb-langkah-bar" style={{display:"flex",gap:6,marginBottom:12}}>
        {(()=>{
          const kurang=kurangPerLangkah();
          return LABEL_LANGKAH.map((lb,i)=>{
            const n=i+1;
            const aktif=langkah===n;
            const merah=(cobaSimpan||n<langkah)&&kurang[n].length>0;
            return (
              <button key={n} type="button" onClick={()=>pindahLangkah(n)} style={{flex:1,padding:"8px 2px",borderRadius:10,border:"2px solid "+(merah?C.d:aktif?C.p:C.b),background:aktif?C.p+"14":"#FAFBFD",color:merah?C.d:aktif?C.p:C.g,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit",lineHeight:1.35}}>
                <div style={{fontSize:15}}>{n}</div>{lb}{merah?" ●":""}
              </button>
            );
          });
        })()}
      </div>
      <style>{".kb-steps[data-l='1']>*:not(:nth-child(2)){display:none}.kb-steps[data-l='2']>*:not(:nth-child(1)){display:none}.kb-steps[data-l='3']>*:not(:nth-child(3)){display:none}.kb-steps[data-l='4']>*:not(:nth-child(4)){display:none}"}</style>
      <div className="kb-steps" data-l={langkah}>
      `;

const BLOK_TOMBOL = String.raw`</div>
      <div style={{display:"flex",gap:10}}>
        {langkah>1 && <Btn full outline color={C.g} onClick={()=>pindahLangkah(langkah-1)} style={{flex:1,padding:"14px",fontSize:14}}>← Kembali</Btn>}
        {langkah<4
          ? <Btn full onClick={()=>pindahLangkah(langkah+1)} style={{flex:2,padding:"14px",fontSize:15}}>Lanjut →</Btn>
          : <Btn full onClick={klikSimpan} style={{flex:2,padding:"14px",fontSize:15}}>{editingOp?"Simpan Perubahan":"Simpan Jadwal"}</Btn>}
      </div>
      <Btn full outline color={C.g} onClick={()=>{resetOp();setLangkah(1);setCobaSimpan(false);setTab("jadwal");}} style={{marginTop:10,padding:"10px",fontSize:13}}>Batal</Btn>`;

// ------------------------------------------------------------ titik sambung
const reState = /(const \[editingOp,setEditingOp\]\s*=\s*useState<any>\(pendingEditOp \|\| null\);)/;
const reSaveOp = /(const saveOp\s*=\s*\(\)\s*=>\s*saveOpFn\(\{opForm, editingOp, setOpErrors, setDupWarn, )resetOp(, ocrOriginalValues\}\);)/;
const reCardAwal = /<Card>(\s*)<SH label="① Jenis Operasi & Tindakan"\/>/;
const reLabelPasien = /<SH label="② Data Pasien"\/>/;
const reBarisTombol = /<div style=\{\{display:"flex",gap:10\}\}>\s*<Btn full onClick=\{saveOp\}[^\r\n]*<\/Btn>\s*<Btn full outline color=\{C\.g\} onClick=\{\(\)=>\{resetOp\(\);setTab\("jadwal"\);\}\}[^\r\n]*Batal<\/Btn>\s*<\/div>/;

mustBeOne("state editingOp", reState);
mustBeOne("saveOp", reSaveOp);
mustBeOne("awal Card Jenis Operasi", reCardAwal);
mustBeOne("label Data Pasien", reLabelPasien);
mustBeOne("baris tombol Simpan/Batal", reBarisTombol);

// --------------------------------------------------------------- terapkan
src = src.replace(reState, (m) => m + EOL + fixEol(BLOK_STATE));
src = src.replace(reSaveOp, (m, a, b) => a + "resetOp: ()=>{ resetOp(); setLangkah(1); setCobaSimpan(false); }" + b);
src = src.replace(reCardAwal, (m, ws) => fixEol(BLOK_INDIKATOR) + '<Card>' + ws + '<SH label="② Jenis Operasi & Tindakan"/>');
src = src.replace(reLabelPasien, () => '<SH label="① Data Pasien"/>');
src = src.replace(reBarisTombol, () => fixEol(BLOK_TOMBOL));

fs.copyFileSync(APP, APP + ".bak157");
fs.writeFileSync(APP, src, "utf8");

console.log("Patch157 terpasang. Cadangan: src/App.tsx.bak157");
console.log("Berikutnya: typecheck, build, commit, deploy seperti biasa.");
