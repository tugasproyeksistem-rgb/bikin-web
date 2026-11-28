const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_REK   = "/* Rekap: compute per-employee summary for rekapYM */";
const A_TTDIN = 'value={rowForm.ttd||""} onChange={e=>setRowForm((p:any)=>({...p,ttd:e.target.value}))}/>';
const A_LFTTD = '<LF label={(rowForm.jenisEntri||"kerja")==="ambil"?"Tanda Tangan (inisial nama)":"Tanda Tangan (nama/paraf)"}>';
const A_TDTBL = '>{e.ttd||"·"}</td>';
const A_SRC   = "const src = formOverride || rowForm;";
const A_AMBIL = 'jumlahJamAmbil: String(jam), keperluanLembur: keperluan, keterangan: "", ttd: ""';
const A_TAB   = '<div style={{marginTop:12}}><TabunganInput saldo={tabunganMenitPeg(p)} onSimpan={(menit:number)=>simpanTabungan(p,menit)}/></div>';
const A_PRE   = '{lemburBaris(e, fmtTgl).map((v, c) => <td key={c} style={{ ...LEMBUR_TD, textAlign: c === 6 || c === 11 ? "left" : "center" }}>{v}</td>)}';
const A_FN    = "function lemburTabTeks(m: number | null): string {";
[[A_REK,"komentar Rekap"],[A_TTDIN,"isian tanda tangan"],[A_LFTTD,"label tanda tangan"],[A_TDTBL,"sel tanda tangan tabel"],
 [A_SRC,"src formOverride"],[A_AMBIL,"entri Ambil Jam Lembur"],[A_TAB,"TabunganInput Data Pegawai"],
 [A_PRE,"baris Preview"],[A_FN,"lemburTabTeks"]].forEach(([a, l]) => cek(a, l));

fs.writeFileSync(file + ".bak176", s);
const ganti = (dari, ke) => { s = s.replace(dari, () => ke); };

// 1. penanda + komponen pembuat paraf (modul)
ganti(A_FN, String.raw`const LEMBUR_PARAF = "(paraf digital)";
function ParafInput(props: { ada: string; info: (m: string) => void; onSimpan: (url: string) => Promise<boolean> }) {
  const { ada, info, onSimpan } = props;
  const [buka, setBuka] = useState(false);
  const [busy, setBusy] = useState(false);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const adaGambar = useRef(false);
  const posisi = useRef<{ x: number; y: number } | null>(null);
  const titik = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = cvRef.current as HTMLCanvasElement;
    const r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * cv.width / r.width, y: (ev.clientY - r.top) * cv.height / r.height };
  };
  const mulai = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = cvRef.current;
    const c = cv ? cv.getContext("2d") : null;
    if (!cv || !c) return;
    ev.preventDefault();
    try { cv.setPointerCapture(ev.pointerId); } catch { /* abaikan */ }
    const p = titik(ev);
    posisi.current = p;
    c.lineWidth = 2.6; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#0f172a";
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 0.1, p.y + 0.1); c.stroke();
    adaGambar.current = true;
  };
  const gerak = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = cvRef.current;
    const c = cv ? cv.getContext("2d") : null;
    if (!cv || !c || !posisi.current) return;
    const p = titik(ev);
    c.beginPath(); c.moveTo(posisi.current.x, posisi.current.y); c.lineTo(p.x, p.y); c.stroke();
    posisi.current = p;
  };
  const selesai = () => { posisi.current = null; };
  const bersih = () => {
    const cv = cvRef.current;
    const c = cv ? cv.getContext("2d") : null;
    if (cv && c) c.clearRect(0, 0, cv.width, cv.height);
    adaGambar.current = false;
  };
  const simpan = async () => {
    const cv = cvRef.current;
    if (!cv || !adaGambar.current) { info("Gambar paraf dulu di kotak"); return; }
    const url = cv.toDataURL("image/png");
    if (url.length > 60000) { info("Paraf terlalu rumit, buat lebih sederhana"); return; }
    setBusy(true);
    const ok = await onSimpan(url);
    setBusy(false);
    if (ok) setBuka(false);
  };
  const hapus = async () => {
    if (!window.confirm("Hapus paraf digital pegawai ini?")) return;
    setBusy(true);
    await onSimpan("");
    setBusy(false);
  };
  const tbn: React.CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 8, background: "#fff", color: "#334155", padding: "6px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700, fontFamily: "inherit" };
  return (
    <div style={{ borderTop: "1px dashed #CBD5E1", paddingTop: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>Paraf Digital</div>
        {ada ? <img src={ada} alt="paraf" style={{ height: 40, maxWidth: 130, background: "#fff", border: "1px solid #CBD5E1", borderRadius: 8, padding: 2 }} /> : <span style={{ fontSize: 12, color: "#94A3B8" }}>belum dibuat</span>}
        <button type="button" onClick={() => setBuka(!buka)} style={tbn}>{buka ? "Tutup" : ada ? "Ubah Paraf" : "Buat Paraf"}</button>
        {ada && !buka && <button type="button" disabled={busy} onClick={hapus} style={{ ...tbn, color: "#B91C1C" }}>Hapus</button>}
      </div>
      {buka && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: "#64748B", marginBottom: 6 }}>Gambar paraf di kotak dengan jari atau mouse. Dibuat sekali, lalu dipakai otomatis di formulir lembur.</div>
          <canvas ref={cvRef} width={360} height={140} onPointerDown={mulai} onPointerMove={gerak} onPointerUp={selesai} onPointerLeave={selesai} onPointerCancel={selesai}
            style={{ width: "100%", maxWidth: 360, height: "auto", touchAction: "none", background: "#fff", border: "2px dashed #94A3B8", borderRadius: 10, display: "block" }} />
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button type="button" disabled={busy} onClick={simpan} style={{ ...tbn, background: "#16685F", color: "#fff", border: "none" }}>{busy ? "Menyimpan..." : "Simpan Paraf"}</button>
            <button type="button" disabled={busy} onClick={bersih} style={tbn}>Hapus Coretan</button>
          </div>
        </div>
      )}
    </div>
  );
}
` + A_FN);

// 2. fungsi simpan paraf (tepat sebelum Rekap, di dalam ViewLembur)
ganti(A_REK, String.raw`const simpanParaf = async (pg: any, url: string): Promise<boolean> => {
    const upd: any = { ...pg, paraf: url };
    if (!url) delete upd.paraf;
    showToast("Menyimpan paraf...", C.p);
    const res = await upsertOneToSupa?.("kb_lembur_pegawai", upd);
    if (!res?.ok) { showToast("Gagal menyimpan paraf: " + (res?.error || "kesalahan tidak diketahui"), C.d); return false; }
    setLemburPegawai((prev: any[]) => prev.map((x: any) => (x.id === pg.id ? upd : x)));
    showToast(url ? "Paraf tersimpan & tersinkron" : "Paraf dihapus", C.s);
    return true;
  };

  ` + A_REK);

// 3. kartu Data Pegawai: pembuat paraf
ganti(A_TAB, A_TAB + '\n                  <div style={{marginTop:10}}><ParafInput ada={p.paraf||""} info={(m:string)=>showToast(m,C.w)} onSimpan={(url:string)=>simpanParaf(p,url)}/></div>');

// 4. formulir lembur: tombol pakai paraf + isian tanda tangan menyesuaikan
ganti(A_LFTTD, String.raw`{peg && peg.paraf && (<LF label="Paraf Digital"><div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}><img src={peg.paraf} alt="paraf" style={{height:44,maxWidth:140,background:"#fff",border:"1px solid #CBD5E1",borderRadius:8,padding:2}}/>{rowForm.ttd===LEMBUR_PARAF ? (<><span style={{fontSize:12,fontWeight:700,color:C.s}}>✓ Terpasang</span><button type="button" onClick={()=>setRowForm((p:any)=>({...p,ttd:""}))} style={{background:"#fff",border:"1px solid #CBD5E1",borderRadius:8,color:"#334155",padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"inherit"}}>Lepas</button></>) : (<button type="button" onClick={()=>setRowForm((p:any)=>({...p,ttd:LEMBUR_PARAF}))} style={{background:C.pBg,border:"1px solid "+C.p+"33",borderRadius:8,color:C.p,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"inherit"}}>Pakai paraf digital</button>)}</div>{!editRow && rowForm.ttd!==LEMBUR_PARAF && <div style={{fontSize:11,color:C.tL,marginTop:6}}>Kolom tanda tangan dikosongkan: paraf digital dipasang otomatis saat baris baru disimpan.</div>}</LF>)}
                    ` + A_LFTTD);
ganti(A_TTDIN, 'value={rowForm.ttd===LEMBUR_PARAF?LEMBUR_PARAF:(rowForm.ttd||"")} disabled={rowForm.ttd===LEMBUR_PARAF} onChange={e=>setRowForm((p:any)=>({...p,ttd:e.target.value}))}/>');

// 5. otomatis: baris BARU yang tanda tangannya kosong memakai paraf digital
ganti(A_SRC, 'const src0 = formOverride || rowForm;\n    const src = (!editRow && peg && peg.paraf && !String(src0.ttd||"").trim()) ? {...src0, ttd: LEMBUR_PARAF} : src0;');
ganti(A_AMBIL, 'jumlahJamAmbil: String(jam), keperluanLembur: keperluan, keterangan: "", ttd: (peg && peg.paraf ? LEMBUR_PARAF : "")');

// 6. tampilan: tabel daftar lembur dan Preview/JPG menampilkan gambar paraf
ganti(A_TDTBL, '>{e.ttd===LEMBUR_PARAF ? (peg && peg.paraf ? <img src={peg.paraf} alt="paraf" style={{height:28,maxWidth:90,verticalAlign:"middle"}}/> : e.ttd) : (e.ttd||"·")}</td>');
ganti(A_PRE, '{lemburBaris(e, fmtTgl).map((v, c) => <td key={c} style={{ ...LEMBUR_TD, textAlign: c === 6 || c === 11 ? "left" : "center" }}>{c === 12 && e.ttd === LEMBUR_PARAF && peg.paraf ? <img src={peg.paraf} alt="paraf" style={{ height: 30, maxWidth: 90 }} /> : v}</td>)}');

fs.writeFileSync(file, s);
console.log("OK " + file);
