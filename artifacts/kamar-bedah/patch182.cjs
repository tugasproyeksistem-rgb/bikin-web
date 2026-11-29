const fs = require("fs");
const file = "src/App.tsx";
const s = fs.readFileSync(file, "utf8");

const A1 = 'const [supaLemburBusy, setSupaLemburBusy] = useState(false);';
const A2 = 'const downloadRekapExcel = () => {';
const A3 = '<Btn onClick={downloadRekapExcel} style={{background:"#075985",color:"#fff",whiteSpace:"nowrap"}}>⬇ Download Excel Rekap</Btn>';
for (const a of [A1, A2, A3]) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.error("GAGAL: anchor " + n + "x -> " + a.slice(0, 70)); process.exit(1); }
}

const K1 = A1 + '\n  const [rekapBusy, setRekapBusy] = useState(false);';

const K2 = `const downloadRekapExcel = async () => {
    if(rekapBusy) return;
    setRekapBusy(true);
    try {
      let ld: Record<string,any> = lemburData;
      let dariServer = false;
      try {
        const r: any = await withTimeout(
          Promise.resolve(SUPA_CLIENT.from("kb_lembur_data").select("id,data").like("id","%"+rekapYM)) as Promise<any>,
          15000, "Ambil data lembur"
        );
        if(r?.error) throw new Error(r.error.message || "Gagal membaca Supabase");
        const segar: Record<string,any> = {};
        (r?.data||[]).forEach((row:any)=>{ segar[row.id] = typeof row.data==="string" ? JSON.parse(row.data) : row.data; });
        ld = {...lemburData, ...segar};
        dariServer = true;
      } catch(err:any) {
        showToast("Server tidak bisa dihubungi, rekap memakai data di perangkat ini", C.w);
      }
      const baris = lemburPegawai.map((p:any)=>{
        const rec2: any = ld[p.id+"_"+rekapYM] || {entries:[]};
        const ents: any[] = rec2.entries || [];
        const totalMinsKerja = ents.reduce((s2:number,e:any)=>{
          if(e.jenisEntri==="ambil") return s2;
          if(!e.jamMasuk||!e.jamKeluar) return s2;
          const [h1,m1]=e.jamMasuk.split(":").map(Number);
          const [h2,m2]=e.jamKeluar.split(":").map(Number);
          let m=(h2*60+m2)-(h1*60+m1); if(m<0) m+=24*60; return s2+(m>0?m:0);
        },0);
        const totalMinsAmbil = ents.reduce((s2:number,e:any)=>{
          if(e.jenisEntri!=="ambil") return s2;
          return s2 + Math.round((Number(e.jumlahJamAmbil)||0)*60);
        },0);
        const totalMins = totalMinsKerja - totalMinsAmbil;
        return {id:p.id, name:p.name, nik:p.nik||"—", jumlahHari:ents.length, totalMins, totalMinsKerja, totalMinsAmbil, entries:ents, kepRuang:rec2.kepRuang||"", kepBidang:rec2.kepBidang||"", tabungan:tabunganMenitPeg(p)};
      });
      downloadRekapExcelCore(baris);
      if(dariServer) showToast("Rekap diunduh dari data server terbaru", C.s);
    } finally {
      setRekapBusy(false);
    }
  };

  const downloadRekapExcelCore = (rekapRows: any[]) => {`;

const K3 = '<Btn onClick={downloadRekapExcel} disabled={rekapBusy} style={{background:rekapBusy?"#07598588":"#075985",color:"#fff",whiteSpace:"nowrap"}}>{rekapBusy?"Mengambil data...":"⬇ Download Excel Rekap"}</Btn>';

fs.writeFileSync(file + ".bak182", s);
fs.writeFileSync(file, s.replace(A1, () => K1).replace(A2, () => K2).replace(A3, () => K3));
console.log("OK " + file);
