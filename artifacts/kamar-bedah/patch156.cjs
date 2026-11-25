const fs = require("fs");
const F = "src/App.tsx";
let s = fs.readFileSync(F, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
const L = (t) => t.replace(/\n/g, eol);
const hit = (k) => s.split(k).length - 1;
const hitRe = (re) => (s.match(re) || []).length;
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
if (s.includes("PreviewLembur")) { console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0); }

const RE_FN = /const downloadExcel = \(\) => \{[\s\S]*?showToast\("File Excel berhasil diunduh",C\.s\);\s*\};/g;
const A_INS = "/* Kotak Tabungan Lembur per pegawai: besar dan jelas; diisi manual, saldo berkurang otomatis oleh entri Pengambilan Lembur */";
const RE_IMP = /<button onClick=\{\(\)=>fileRef\.current\?\.click\(\)\}[^\n]*<\/button>/g;
if (hitRe(RE_FN) !== 1) gagal("fungsi downloadExcel ditemukan " + hitRe(RE_FN) + "x (harus 1x).");
if (hit(A_INS) !== 1) gagal("titik sisip komponen ditemukan " + hit(A_INS) + "x (harus 1x).");
if (hitRe(RE_IMP) !== 1) gagal("tombol Import Excel ditemukan " + hitRe(RE_IMP) + "x (harus 1x).");

const NEW_FN = L(`const downloadExcel = () => {
    if(!peg||!selPeg){showToast("Pilih pegawai terlebih dahulu",C.w);return;}
    const bulanAda: string[] = Object.keys(lemburData).filter((k:string)=>k.startsWith(selPeg+"_")).map((k:string)=>k.slice(selPeg.length+1)).filter((ym:string)=>(((lemburData[selPeg+"_"+ym]||{}).entries)||[]).length>0).sort();
    if(!bulanAda.length){showToast("Belum ada data lembur",C.w);return;}
    const wb = XLSX.utils.book_new();
    const merge = (r1:number,c1:number,r2:number,c2:number)=>({s:{r:r1,c:c1},e:{r:r2,c:c2}});
    bulanAda.forEach((ym:string)=>{
      const daftar = lemburUrut(((lemburData[selPeg+"_"+ym]||{}).entries)||[]);
      const tot = lemburTotal(daftar);
      const ws: any = XLSX.utils.aoa_to_sheet([]);
      const setC = (r:number,c:number,v:any,bold?:boolean,center?:boolean,border?:boolean,bg?:string,fs?:number)=>{
        ws[XLSX.utils.encode_cell({r,c})] = xlsxCell(v,bold,center,border,bg,fs);
      };
      setC(0,0,"Lembur Bulan",true); setC(0,2,": "+ymLabel(ym));
      setC(1,0,"Nama",true); setC(1,2,": "+peg.name);
      setC(2,0,"Nik",true); setC(2,2,": "+(peg.nik||"-"));
      setC(0,7,"Sisa Jam Lembur Bln Lalu : ........... + "+lemburJam(tot.kerja)+" = ........... - "+lemburJam(tot.ambil)+" = ...........");
      const HDR = "E0F2F1";
      ["Tgl","Siaga","Awal","Akhir","Jam L","Transp","Jenis"].forEach((h:string,i:number)=>{ setC(4,i,h,true,true,true,HDR); setC(5,i,"",true,true,true,HDR); });
      setC(4,7,"Lembur di Gaji",true,true,true,HDR); setC(4,8,"",true,true,true,HDR); setC(4,9,"",true,true,true,HDR);
      ["Awal","Akhir","Jam L"].forEach((h:string,i:number)=>setC(5,7+i,h,true,true,true,HDR));
      setC(4,10,"Ambil Jam Lembur",true,true,true,HDR); setC(4,11,"",true,true,true,HDR);
      setC(5,10,"Sisa Jam Lembur",true,true,true,HDR); setC(5,11,"Keterangan",true,true,true,HDR);
      setC(4,12,"Paraf",true,true,true,HDR); setC(5,12,"",true,true,true,HDR);
      const jmlBaris = Math.max(daftar.length,20);
      for(let i=0;i<jmlBaris;i++){
        const b: string[] = i<daftar.length ? lemburBaris(daftar[i],fDMY) : ["","","","","","","","","","","","",""];
        b.forEach((v:string,c:number)=>setC(6+i,c,v,false,!(c===6||c===11),true,i<daftar.length&&daftar[i].jenisEntri==="ambil"?"FFF4ED":undefined));
      }
      const rt = 6+jmlBaris;
      for(let c=0;c<13;c++) setC(rt,c,c===0?"Jumlah":c===4?lemburJam(tot.kerja):c===10?lemburJam(tot.ambil):"",true,true,true);
      const rs = rt+2;
      setC(rs,0,"Mengetahui",true); setC(rs+1,0,"Kepala Seksi",true); setC(rs+1,9,"Kepala Sub Seksi",true);
      setC(rs+5,0,"( ........................ )"); setC(rs+5,9,"( ........................ )");
      const mg: any[] = [merge(0,7,0,12),merge(4,7,4,9),merge(4,10,4,11),merge(4,12,5,12)];
      for(let c=0;c<7;c++) mg.push(merge(4,c,5,c));
      ws["!merges"] = mg;
      ws["!cols"] = [{wch:12},{wch:8},{wch:8},{wch:8},{wch:8},{wch:8},{wch:34},{wch:8},{wch:8},{wch:8},{wch:16},{wch:34},{wch:10}];
      ws["!ref"] = XLSX.utils.encode_range({s:{r:0,c:0},e:{r:rs+5,c:12}});
      XLSX.utils.book_append_sheet(wb,ws,ymLabel(ym).slice(0,31));
    });
    XLSX.writeFile(wb,"Lembur_"+peg.name.replace(/\\s+/g,"_")+(bulanAda.length===1?"_"+bulanAda[0]:"_semua_bulan")+".xlsx");
    showToast("File Excel berhasil diunduh",C.s);
  };`);

const HELPERS = L(`/* ── Format formulir kertas lembur: dipakai Preview dan Download Excel (data hanya dibaca, tidak diubah) ── */
function lemburMenit(e: any): number {
  if (!e || !e.jamMasuk || !e.jamKeluar) return 0;
  const [h1, m1] = String(e.jamMasuk).split(":").map(Number);
  const [h2, m2] = String(e.jamKeluar).split(":").map(Number);
  let m = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (!Number.isFinite(m)) return 0;
  if (m < 0) m += 24 * 60;
  return m > 0 ? m : 0;
}
function lemburJam(menit: number): string {
  return String(Math.round(menit / 60 * 100) / 100).replace(".", ",");
}
function lemburHHMM(iso: any): string {
  if (!iso) return "";
  const d = new Date(String(iso));
  if (isNaN(d.getTime())) return "";
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
function lemburUrut(daftar: any[]): any[] {
  return [...daftar].sort((a: any, b: any) => String(a.tanggalAwal || a.jadwalDinas || "").localeCompare(String(b.tanggalAwal || b.jadwalDinas || "")));
}
function lemburTotal(daftar: any[]): { kerja: number; ambil: number } {
  let kerja = 0, ambil = 0;
  daftar.forEach((e: any) => {
    if (e.jenisEntri === "ambil") ambil += Math.round((Number(e.jumlahJamAmbil) || 0) * 60);
    else kerja += lemburMenit(e);
  });
  return { kerja, ambil };
}
function lemburBaris(e: any, fmtTgl: (s: any) => any): string[] {
  const tgl = String(fmtTgl(String(e.tanggalAwal || e.jadwalDinas || "")) || "");
  const paraf = String(e.ttd || "");
  if (e.jenisEntri === "ambil") {
    const jam = Number(e.jumlahJamAmbil) || 0;
    const ket = (e.jamPengambilan ? "Jam " + e.jamPengambilan + (e.keperluanLembur ? " - " : "") : "") + String(e.keperluanLembur || "");
    return [tgl, "", "", "", "", "", "", "", "", "", jam ? String(jam).replace(".", ",") : "", ket, paraf];
  }
  const m = lemburMenit(e);
  return [tgl, lemburHHMM(e.dibuatPada), String(e.jamMasuk || ""), String(e.jamKeluar || ""), m ? lemburJam(m) : "", "", String(e.keperluanLembur || e.keterangan || ""), "", "", "", "", "", paraf];
}
const LEMBUR_TH: React.CSSProperties = { padding: "5px 6px", border: "1px solid #94A3B8", background: "#E0F2F1", fontSize: 11, fontWeight: 700, color: "#16685F", textAlign: "center", whiteSpace: "nowrap" };
const LEMBUR_TD: React.CSSProperties = { padding: "4px 6px", border: "1px solid #CBD5E1", fontSize: 11, textAlign: "center" };
function PreviewLembur(props: { peg: any; bulan: { ym: string; label: string; daftar: any[] }[]; onDownload: () => void; fmtTgl: (s: any) => any }) {
  const [buka, setBuka] = useState(false);
  const { peg, bulan, onDownload, fmtTgl } = props;
  return (
    <>
      <button type="button" onClick={() => setBuka(true)} style={{ flex: 1, background: "#F4F6F8", border: "1px solid #CBD5E1", borderRadius: 10, color: "#475569", fontSize: 11, fontWeight: 700, padding: "8px 10px", cursor: "pointer", fontFamily: "inherit" }}>Preview Data Lembur</button>
      {buka && (
        <div onClick={() => setBuka(false)} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 100001, background: "rgba(15,23,42,.55)", overflowY: "auto", padding: 12 }}>
          <div onClick={(ev) => ev.stopPropagation()} style={{ background: "#fff", borderRadius: 16, maxWidth: 1100, margin: "0 auto", padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#16685F" }}>Preview Data Lembur</div>
                <div style={{ fontSize: 12, color: "#64748B" }}>{peg.name} · NIK: {peg.nik || "-"}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={onDownload} style={{ background: "#16685F", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 700, padding: "9px 16px", cursor: "pointer", fontFamily: "inherit" }}>Download Excel</button>
                <button type="button" onClick={() => setBuka(false)} style={{ background: "#fff", border: "2px solid #CBD5E1", borderRadius: 10, color: "#475569", fontSize: 13, fontWeight: 700, padding: "9px 16px", cursor: "pointer", fontFamily: "inherit" }}>Tutup</button>
              </div>
            </div>
            {bulan.length === 0 && <div style={{ fontSize: 13, color: "#64748B", padding: "16px 0" }}>Belum ada data lembur.</div>}
            {bulan.map((b) => {
              const urut = lemburUrut(b.daftar);
              const tot = lemburTotal(urut);
              return (
                <div key={b.ym} style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>Lembur Bulan: {b.label} · lembur {lemburJam(tot.kerja)} jam · diambil {lemburJam(tot.ambil)} jam</div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ borderCollapse: "collapse", minWidth: 900, width: "100%" }}>
                      <thead>
                        <tr>
                          {["Tgl", "Siaga", "Awal", "Akhir", "Jam L", "Transp", "Jenis"].map((h) => <th key={h} rowSpan={2} style={LEMBUR_TH}>{h}</th>)}
                          <th colSpan={3} style={LEMBUR_TH}>Lembur di Gaji</th>
                          <th colSpan={2} style={LEMBUR_TH}>Ambil Jam Lembur</th>
                          <th rowSpan={2} style={LEMBUR_TH}>Paraf</th>
                        </tr>
                        <tr>
                          {["Awal", "Akhir", "Jam L", "Sisa Jam Lembur", "Keterangan"].map((h) => <th key={h} style={LEMBUR_TH}>{h}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {urut.map((e: any, i: number) => (
                          <tr key={e.id || i} style={{ background: e.jenisEntri === "ambil" ? "#FFF4ED" : "#fff" }}>
                            {lemburBaris(e, fmtTgl).map((v, c) => <td key={c} style={{ ...LEMBUR_TD, textAlign: c === 6 || c === 11 ? "left" : "center" }}>{v}</td>)}
                          </tr>
                        ))}
                        <tr>
                          <td colSpan={4} style={{ ...LEMBUR_TD, fontWeight: 800, textAlign: "right" }}>Jumlah</td>
                          <td style={{ ...LEMBUR_TD, fontWeight: 800 }}>{lemburJam(tot.kerja)}</td>
                          <td colSpan={5} style={LEMBUR_TD}></td>
                          <td style={{ ...LEMBUR_TD, fontWeight: 800 }}>{lemburJam(tot.ambil)}</td>
                          <td colSpan={2} style={LEMBUR_TD}></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

`);

const NEW_BTN = '<PreviewLembur peg={peg} fmtTgl={fDMY} onDownload={downloadExcel} bulan={Object.keys(lemburData).filter((k:string)=>k.startsWith(selPeg+"_")).map((k:string)=>k.slice(selPeg.length+1)).sort().map((ym:string)=>({ym,label:ymLabel(ym),daftar:((lemburData[selPeg+"_"+ym]||{}).entries)||[]})).filter((b:any)=>b.daftar.length>0)}/>';

fs.copyFileSync(F, F + ".bak156");
s = s.replace(RE_FN, () => NEW_FN);
s = s.split(A_INS).join(HELPERS + A_INS);
s = s.replace(RE_IMP, () => NEW_BTN);
fs.writeFileSync(F, s);
console.log("patch156 selesai. Cadangan: " + F + ".bak156");
