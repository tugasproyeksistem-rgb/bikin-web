const fs = require("fs");
const file = "src/components/view-statistik.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_STATE = 'const [exporting, setExporting] = useState(false);';
const A_TJ    = 'const terjadwal = filtered.filter((o:any)=>o.status==="scheduled").length;';
const A_SEMI  = 'const semi = filtered.filter((o:any)=>o.opType==="semi").length;';
const A_XLS   = '["Terjadwal", terjadwal],';
const A_ELEK  = '<StatBox label="Elektif" value={elektif} bg="#E8F5E9" color="#388E3C"/>';
const A_JENIS = '{/* Jenis */}';
const A_KOSONG = '{total===0 && (';
[[A_STATE,"state exporting"],[A_TJ,"terjadwal"],[A_SEMI,"semi"],[A_XLS,"baris Excel Terjadwal"],
 [A_ELEK,"kotak Elektif"],[A_JENIS,"komentar Jenis"],[A_KOSONG,"total===0"]].forEach(([a, l]) => cek(a, l));

fs.writeFileSync(file + ".bak171", s);
const ganti = (dari, ke) => { s = s.replace(dari, () => ke); };

// 1. state pilihan bulan statistik perawat
ganti(A_STATE, A_STATE + '\n  const [bulanPrw, setBulanPrw] = useState<string>("");');

// 2. Terjadwal hanya hari ini dan ke depan; yang lewat masuk Belum Ditandai
ganti(A_TJ, String.raw`const hariIni = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  const terjadwal = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") >= hariIni).length;
  const belumDitandai = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") < hariIni).length;`);

// 3. hitungan statistik perawat per bulan
ganti(A_SEMI, A_SEMI + "\n" + String.raw`
  /* statistik perawat per bulan: jumlah sebagai asisten, instrumen, onloop, RR/Katim (jadwal batal tidak dihitung) */
  const NAMA_BLN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const labelBulan = (b:string) => { const p = b.split("-"); return (NAMA_BLN[parseInt(p[1],10)-1] || p[1]) + " " + p[0]; };
  const bulanList: string[] = Array.from(new Set(allOps.map((o:any)=>String(o.date||"").slice(0,7)).filter((x:string)=>/^\d{4}-\d{2}$/.test(x)))).sort().reverse();
  const bulanAktif = bulanPrw && bulanList.includes(bulanPrw) ? bulanPrw : (bulanList[0] || "");
  const pecahNama = (v:any): string[] => String(v||"").split(/[\n;\/&+]+/).map((x:string)=>x.replace(/\s+/g," ").trim()).filter((x:string)=>x!=="" && x!=="-");
  const prwMap: Record<string,{nama:string;asisten:number;instrumen:number;onloop:number;rr:number}> = {};
  allOps.forEach((o:any)=>{
    if(String(o.date||"").slice(0,7)!==bulanAktif || o.status==="batal") return;
    const tambah = (v:any, k:"asisten"|"instrumen"|"onloop"|"rr") => {
      const dipakai = new Set<string>();
      pecahNama(v).forEach((nm:string)=>{
        const key = nm.toLowerCase();
        if(dipakai.has(key)) return;
        dipakai.add(key);
        if(!prwMap[key]) prwMap[key] = {nama:nm,asisten:0,instrumen:0,onloop:0,rr:0};
        prwMap[key][k] += 1;
      });
    };
    tambah(o.assistantNurse,"asisten"); tambah(o.circulatingNurse,"instrumen"); tambah(o.onloopNurse,"onloop"); tambah(o.rrKatim,"rr");
  });
  const rowsPrw = Object.values(prwMap).map(r=>({...r,total:r.asisten+r.instrumen+r.onloop+r.rr})).sort((a,b)=>b.total-a.total||a.nama.localeCompare(b.nama,"id"));
  const totPrw = rowsPrw.reduce((t,r)=>({asisten:t.asisten+r.asisten,instrumen:t.instrumen+r.instrumen,onloop:t.onloop+r.onloop,rr:t.rr+r.rr,total:t.total+r.total}),{asisten:0,instrumen:0,onloop:0,rr:0,total:0});`);

// 4. Excel: tambah baris Belum Ditandai (baris lain tidak berubah)
ganti(A_XLS, A_XLS + '\n        ["Belum Ditandai", belumDitandai],');

// 5. kotak: Belum Ditandai di baris Terjadwal, lalu Elektif + Semi-Elektif
ganti(A_ELEK, [
  '<StatBox label="Belum Ditandai" value={belumDitandai} bg="#FFF3E0" color="#E65100"/>',
  '      </div>',
  '      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8,marginBottom:14}}>',
  '        ' + A_ELEK,
  '        <StatBox label="Semi-Elektif" value={semi} bg="#FFF3E0" color="#E65100"/>',
].join("\n"));

// 6. keterangan arti kotak
ganti(A_JENIS, [
  '<div style={{fontSize:11,color:C.tL,marginTop:-6,marginBottom:12,lineHeight:1.5}}>Angka mencakup semua jadwal pada periode yang dipilih, termasuk arsip. Terjadwal = hari ini dan ke depan. Jadwal yang sudah lewat tapi belum ditandai selesai masuk Belum Ditandai. Elektif, Semi-Elektif, dan CYTO dihitung dari jenis operasi, terpisah dari status.</div>',
  '',
  '      ' + A_JENIS,
].join("\n"));

// 7. kartu statistik perawat
ganti(A_KOSONG, String.raw`<Card>
        <SH label="Statistik Perawat per Bulan"/>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:10}}>
          <select value={bulanAktif} onChange={(ev)=>setBulanPrw(ev.target.value)} style={{padding:"8px 10px",borderRadius:10,border:"1.5px solid #9CA3AF",fontSize:13,fontFamily:"inherit",background:"#fff"}}>
            {bulanList.map((b:string)=><option key={b} value={b}>{labelBulan(b)}</option>)}
          </select>
          <span style={{fontSize:11,color:C.tL}}>Jadwal batal tidak dihitung</span>
        </div>
        {rowsPrw.length===0 ? (
          <div style={{fontSize:13,color:C.tL,padding:"8px 0"}}>Belum ada data perawat pada bulan ini.</div>
        ) : (
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead>
                <tr style={{background:"#F3F4F6"}}>
                  <th style={{textAlign:"left",padding:"6px 8px"}}>Perawat</th>
                  <th style={{textAlign:"center",padding:"6px 4px"}}>Asisten</th>
                  <th style={{textAlign:"center",padding:"6px 4px"}}>Instrumen</th>
                  <th style={{textAlign:"center",padding:"6px 4px"}}>Onloop</th>
                  <th style={{textAlign:"center",padding:"6px 4px"}}>RR/Katim</th>
                  <th style={{textAlign:"center",padding:"6px 4px"}}>Total</th>
                </tr>
              </thead>
              <tbody>
                {rowsPrw.map((r:any)=>(
                  <tr key={r.nama} style={{borderBottom:"1px solid #E5E7EB"}}>
                    <td style={{padding:"6px 8px"}}>{r.nama}</td>
                    <td style={{textAlign:"center",padding:"6px 4px"}}>{r.asisten}</td>
                    <td style={{textAlign:"center",padding:"6px 4px"}}>{r.instrumen}</td>
                    <td style={{textAlign:"center",padding:"6px 4px"}}>{r.onloop}</td>
                    <td style={{textAlign:"center",padding:"6px 4px"}}>{r.rr}</td>
                    <td style={{textAlign:"center",padding:"6px 4px",fontWeight:800}}>{r.total}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{background:"#F3F4F6",fontWeight:800}}>
                  <td style={{padding:"6px 8px"}}>Total {labelBulan(bulanAktif)}</td>
                  <td style={{textAlign:"center",padding:"6px 4px"}}>{totPrw.asisten}</td>
                  <td style={{textAlign:"center",padding:"6px 4px"}}>{totPrw.instrumen}</td>
                  <td style={{textAlign:"center",padding:"6px 4px"}}>{totPrw.onloop}</td>
                  <td style={{textAlign:"center",padding:"6px 4px"}}>{totPrw.rr}</td>
                  <td style={{textAlign:"center",padding:"6px 4px"}}>{totPrw.total}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>

      ` + A_KOSONG);

fs.writeFileSync(file, s);
console.log("OK " + file);
