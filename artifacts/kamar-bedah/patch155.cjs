const fs = require("fs");
const F = "src/App.tsx";
let s = fs.readFileSync(F, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
const L = (t) => t.replace(/\n/g, eol);
const hit = (k) => s.split(k).length - 1;
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
const hitRe = (re) => (s.match(re) || []).length;
if (s.includes("patch155")) { console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0); }

/* a. tombol Tambah Baris Lembur: mulai dengan jenis kosong */
const A1 = 'setEditRow(null);setQuickLemburMode(false);setRowForm({jenisEntri:"kerja",tanggalAwal:""';
if (hit(A1) !== 1) gagal("tombol Tambah Baris Lembur ditemukan " + hit(A1) + "x (harus 1x).");

/* b. dropdown Jenis Entri */
const RE_DD = /<div style=\{\{gridColumn:"1 \/ -1"\}\}>\s*<LF label="Jenis Entri" req>[\s\S]*?<\/LF>\s*<\/div>/g;
if (hitRe(RE_DD) !== 1) gagal("dropdown Jenis Entri ditemukan " + hitRe(RE_DD) + "x (harus 1x).");

/* c. grid isian: kelas penanda saat jenis belum dipilih */
const RE_GRID = /(<SH label=\{editRow\?"Edit Baris":"Tambah Baris Lembur"\} color=\{C\.p\}\/>\s*)<div style=\{\{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10\}\}>/g;
if (hitRe(RE_GRID) !== 1) gagal("grid form tambah baris ditemukan " + hitRe(RE_GRID) + "x (harus 1x).");

/* d. label tanggal */
const A4 = '<LF label="Tanggal Awal Lembur (opsional, bisa diisi nanti)">';
if (hit(A4) !== 1) gagal("label Tanggal Awal Lembur ditemukan " + hit(A4) + "x (harus 1x).");

/* e. blok khusus ambil: Tanggal Akhir + Jam Pengambilan */
const RE_AMBIL = /\{\(rowForm\.jenisEntri\|\|"kerja"\)==="ambil" && \(\s*<>\s*<LF label="Tanggal Akhir Lembur">[\s\S]*?<\/LF>\s*<LF label="Jam Pengambilan \(opsional\)">[\s\S]*?<\/LF>\s*<\/>\s*\)\}/g;
if (hitRe(RE_AMBIL) !== 1) gagal("blok tanggal akhir dan jam pengambilan ditemukan " + hitRe(RE_AMBIL) + "x (harus 1x).");

/* f. Keterangan */
const RE_KET = /<LF label="Keterangan">\s*(<input style=\{iS\} placeholder="Catatan tambahan\.\.\." [^\n]*?\/>)\s*<\/LF>/g;
if (hitRe(RE_KET) !== 1) gagal("isian Keterangan ditemukan " + hitRe(RE_KET) + "x (harus 1x).");

/* g. tanda tangan */
const A7 = '<LF label="Tanda Tangan (nama/paraf)">';
const A8 = 'placeholder="Nama atau paraf"';
if (hit(A7) !== 1) gagal("label Tanda Tangan ditemukan " + hit(A7) + "x (harus 1x).");
if (hit(A8) !== 1) gagal("placeholder Tanda Tangan ditemukan " + hit(A8) + "x (harus 1x).");

/* h. tombol Simpan */
const A9 = 'onClick={()=>saveEntry()} disabled={isLoadingSelfie} style={{flex:2}}';
if (hit(A9) !== 1) gagal("tombol Simpan ditemukan " + hit(A9) + "x (harus 1x).");

/* i. CSS */
const A10 = "      @media (prefers-reduced-motion:reduce){.kb-tambah-lembur>:first-child{animation:none;box-shadow:0 6px 16px rgba(234,88,12,.40)}}";
if (hit(A10) !== 1) gagal("titik CSS patch154 ditemukan " + hit(A10) + "x (harus 1x).");

const PILIH = L(`{(()=>{
                      const jp = rowForm.jenisEntri === "" ? "" : (rowForm.jenisEntri || "kerja");
                      const hariIni = (()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");})();
                      const jamSkrg = new Date().toTimeString().slice(0,5);
                      return (
                        <div style={{gridColumn:"1 / -1"}}>
                          <div style={{fontSize:12,fontWeight:700,color:C.tL,marginBottom:6}}>{jp===""?"Pilih jenis input":"Jenis input"}</div>
                          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                            <button type="button" onClick={()=>setRowForm((p:any)=>({...p,jenisEntri:"kerja"}))} style={{flex:"1 1 160px",padding:"18px 12px",borderRadius:14,border:"none",cursor:"pointer",fontSize:16,fontWeight:800,color:"#fff",background:"linear-gradient(135deg,#0F766E,#14B8A6)",boxShadow:jp==="kerja"?"0 0 0 4px rgba(20,184,166,.35), 0 6px 16px rgba(15,118,110,.35)":"0 4px 12px rgba(15,118,110,.25)",opacity:jp==="ambil"?0.5:1}}>Input Lembur</button>
                            <button type="button" onClick={()=>setRowForm((p:any)=>({...p,jenisEntri:"ambil",tanggalAwal:p.tanggalAwal||hariIni,jamPengambilan:p.jamPengambilan||jamSkrg}))} style={{flex:"1 1 160px",padding:"18px 12px",borderRadius:14,border:"none",cursor:"pointer",fontSize:16,fontWeight:800,color:"#fff",background:"linear-gradient(135deg,#F97316,#EA580C)",boxShadow:jp==="ambil"?"0 0 0 4px rgba(249,115,22,.35), 0 6px 16px rgba(234,88,12,.35)":"0 4px 12px rgba(234,88,12,.25)",opacity:jp==="kerja"?0.5:1}}>Input Ambil Jam Lembur</button>
                          </div>
                        </div>
                      );
                    })()}`);

const AMBIL_BARU = L(`{(rowForm.jenisEntri||"kerja")==="ambil" && (
                      <LF label="Jam Pengambilan">
                        <input style={iS} type="time" value={rowForm.jamPengambilan||""} onChange={e=>setRowForm((p:any)=>({...p,jamPengambilan:e.target.value}))}/>
                      </LF>
                    )}`.replace(/: any/g, ": any"));

fs.copyFileSync(F, F + ".bak155");
s = s.split(A1).join('setEditRow(null);setQuickLemburMode(false);setRowForm({jenisEntri:"",tanggalAwal:""');
s = s.replace(RE_DD, () => PILIH);
s = s.replace(RE_GRID, (m, g1) => g1 + '<div className={rowForm.jenisEntri===""?"kb-pilih-jenis":undefined} style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>');
s = s.split(A4).join('<LF label={(rowForm.jenisEntri||"kerja")==="ambil"?"Tanggal Pengambilan":"Tanggal Awal Lembur (opsional, bisa diisi nanti)"}>');
s = s.replace(RE_AMBIL, () => AMBIL_BARU);
s = s.replace(RE_KET, (m, g1) => '{(rowForm.jenisEntri||"kerja")!=="ambil" && (<LF label="Keterangan">' + g1 + '</LF>)}');
s = s.split(A7).join('<LF label={(rowForm.jenisEntri||"kerja")==="ambil"?"Tanda Tangan (inisial nama)":"Tanda Tangan (nama/paraf)"}>');
s = s.split(A8).join('placeholder={(rowForm.jenisEntri||"kerja")==="ambil"?"Inisial nama":"Nama atau paraf"}');
s = s.split(A9).join('onClick={()=>saveEntry()} disabled={isLoadingSelfie || rowForm.jenisEntri===""} style={{flex:2}}');
s = s.split(A10).join(A10 + eol + "      /* ── Lembur: sebelum jenis input dipilih, hanya dua tombol pilihan yang tampil (patch155) ── */" + eol + "      .kb-pilih-jenis>*:not(:first-child){display:none!important;}");
fs.writeFileSync(F, s);
console.log("patch155 selesai. Cadangan: " + F + ".bak155");
