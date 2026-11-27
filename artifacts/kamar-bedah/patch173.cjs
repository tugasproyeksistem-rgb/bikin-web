const fs = require("fs");
const file = "src/components/view-statistik.tsx";
let s = fs.readFileSync(file, "utf8");

const A_ROWS = 'const rowsPrw = Object.values(prwMap).map(r=>({...r,total:r.asisten+r.instrumen+r.onloop+r.rr})).sort((a,b)=>b.total-a.total||a.nama.localeCompare(b.nama,"id"));';
const n = s.split(A_ROWS).length - 1;
if (n !== 1) { console.error("GAGAL: baris rowsPrw ditemukan " + n + "x (harus 1x)"); process.exit(1); }

fs.writeFileSync(file + ".bak173", s);

const BARU = String.raw`/* gabungkan variasi ejaan nama: abaikan gelar depan/belakang, titik, huruf besar-kecil; nama yang ditampilkan = versi bernilai terbesar */
  const bacaNama = (nm:string) => {
    const m = nm.match(/^(sr|br|ns|sdr|sdri|ny|tn|bd|bpk|ibu)\.?\s+(.*)$/i);
    const tanpaGelarBelakang = (m ? m[2] : nm).split(",")[0];
    const dasar = tanpaGelarBelakang.toLowerCase().replace(/[.\u00a0]/g," ").replace(/\s+/g," ").trim();
    return { gelar: m ? m[1].toLowerCase() : "", dasar };
  };
  const semuaPrw: any[] = Object.values(prwMap).map(r=>({...r,total:r.asisten+r.instrumen+r.onloop+r.rr}));
  semuaPrw.forEach((r:any)=>{ const b = bacaNama(r.nama); r._gelar = b.gelar; r._dasar = b.dasar; });
  const grupPrw: Record<string, any[]> = {};
  semuaPrw.filter((r:any)=>r._gelar).forEach((r:any)=>{ const k = r._dasar + "|" + r._gelar; (grupPrw[k] = grupPrw[k] || []).push(r); });
  semuaPrw.filter((r:any)=>!r._gelar).forEach((r:any)=>{
    const calon = Object.keys(grupPrw).filter((k:string)=>k.split("|")[0]===r._dasar);
    if(calon.length===0){ const k = r._dasar + "|"; (grupPrw[k] = grupPrw[k] || []).push(r); return; }
    calon.sort((a:string,b:string)=>grupPrw[b].reduce((t:number,x:any)=>t+x.total,0)-grupPrw[a].reduce((t:number,x:any)=>t+x.total,0));
    grupPrw[calon[0]].push(r);
  });
  const rowsPrw: any[] = Object.values(grupPrw).map((anggota:any[])=>{
    const utama = anggota.slice().sort((a:any,b:any)=>b.total-a.total)[0];
    return anggota.reduce((t:any,x:any)=>({...t,asisten:t.asisten+x.asisten,instrumen:t.instrumen+x.instrumen,onloop:t.onloop+x.onloop,rr:t.rr+x.rr,total:t.total+x.total}),{nama:utama.nama,asisten:0,instrumen:0,onloop:0,rr:0,total:0});
  }).sort((a:any,b:any)=>b.total-a.total||a.nama.localeCompare(b.nama,"id"));`;

s = s.replace(A_ROWS, () => BARU);
fs.writeFileSync(file, s);
console.log("OK " + file);
