import { BarChart3 as IkGrafik, Download as IkUnduh } from "lucide-react"; /* patch97 */
/* src/components/view-statistik.tsx
   Tab "Statistik" — ringkasan angka, grafik operasi per dokter/bulan/kamar,
   rekapitulasi tindakan & diagnosa, dan export Excel multi-sheet. Dipindah
   dari App.tsx (langkah 6 refactor — pisah View/layar besar, batch 4),
   TIDAK ADA perubahan logika, termasuk seluruh FIX AUDIT di dalamnya. */

import { useState } from "react";
import { AmbilLogMedis } from "../services/supabase";
import * as XLSX from "xlsx";
import { C, OT, STS } from "../constants";
import { fNow, todayDate, sanitizeCellForExcel } from "../utils";
import { Row, Card, SH, MiniBar } from "./primitives";
import { StatistikBulanan } from "./statistik-bulanan";

import { kelompokTindakan, kelompokDiagnosa } from "../data/kelompok-rekap";

/* Rekap per kelompok utama; ketuk kelompok untuk melihat nama lengkap di dalamnya. */
function RekapKelompok({ judul, data, totalOps, fnKelompok, satuan }: { judul: string; data: [string, number][]; totalOps: number; fnKelompok: (n: string) => string; satuan: string }) {
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const grup: Record<string, { total: number; isi: [string, number][] }> = {};
  data.forEach(([nama, val]) => {
    const g = fnKelompok(nama);
    const o = grup[g] || (grup[g] = { total: 0, isi: [] });
    o.total += val;
    o.isi.push([nama, val]);
  });
  const daftar = Object.entries(grup).sort((a, b) => {
    if (a[0] === "Lainnya") return 1;
    if (b[0] === "Lainnya") return -1;
    return b[1].total - a[1].total;
  });
  return (
    <Card>
      <SH label={judul} color="#0284C7"/>
      <div style={{fontSize:11,color:C.tL,marginBottom:10}}>{daftar.length} kelompok · {data.length} nama {satuan} · {totalOps} operasi · ketuk kelompok untuk melihat rinciannya</div>
      {daftar.map(([nama, g], i) => {
        const pct = totalOps > 0 ? Math.round((g.total / totalOps) * 100) : 0;
        const barColor = ["#0284C7","#0369A1","#38BDF8","#6366F1","#0EA5E9","#2563EB","#7DD3FC","#1D4ED8"][i % 8];
        const buka = terbuka === nama;
        return (
          <div key={nama} style={{marginBottom:8}}>
            <div role="button" tabIndex={0} onClick={() => setTerbuka(buka ? null : nama)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setTerbuka(buka ? null : nama); }} style={{cursor:"pointer"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                <div style={{fontSize:12,fontWeight:600,color:C.t,flex:1,marginRight:8,display:"flex",alignItems:"center",gap:6,minWidth:0}}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0,transform:buka?"rotate(90deg)":"none",transition:"transform .15s"}}><path d="m9 6 6 6-6 6"/></svg>
                  <span style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{nama}</span>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                  <span style={{fontSize:13,fontWeight:800,color:barColor}}>{g.total}</span>
                  <span style={{fontSize:10,color:C.tL}}>({pct}%)</span>
                </div>
              </div>
              <div style={{background:"#f1f5f9",borderRadius:6,height:8,overflow:"hidden"}}>
                <div style={{height:"100%",background:barColor,borderRadius:6,width:pct + "%",transition:"width .4s"}}/>
              </div>
            </div>
            {buka && (
              <div style={{margin:"6px 0 4px 14px",paddingLeft:10,borderLeft:"2px solid #CBD5E1"}}>
                {g.isi.map(([n, v]) => (
                  <div key={n} style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:11,color:C.t,padding:"2px 0"}}>
                    <span style={{flex:1,minWidth:0,overflowWrap:"anywhere"}}>{n}</span>
                    <span style={{fontWeight:700,flexShrink:0}}>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}

/* Jendela admin: daftar jadwal lama yang belum ditandai (status masih Terjadwal, tanggal sudah lewat).
   Tiap jadwal bisa ditandai Selesai atau Batal; ada juga tombol Tandai semua Selesai. Hanya status yang diubah. */
function DaftarBelumDitandai({daftar, nArsip, sibuk, onTutup, onUbah}: {daftar: any[]; nArsip: number; sibuk: boolean; onTutup: () => void; onUbah: (d: any[], st: "done"|"batal", massal: boolean) => void}) {
  const fTgl = (s: any) => { const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + "/" + m[2] + "/" + m[1] : String(s || "-"); };
  const semua = () => {
    if (!daftar.length || sibuk) return;
    if (!window.confirm("Tandai " + daftar.length + " jadwal sebagai SELESAI?\n\nHanya status yang diubah. Tindakan ini tidak bisa dibatalkan sekaligus.")) return;
    onUbah(daftar, "done", true);
  };
  return (
    <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(15,23,42,.55)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:12}} onClick={() => { if (!sibuk) onTutup(); }}>
      <div onClick={(e) => e.stopPropagation()} style={{background:"#fff",borderRadius:16,width:"100%",maxWidth:620,maxHeight:"88vh",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,.3)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,padding:"14px 16px",borderBottom:"1px solid #E2E8F0"}}>
          <div style={{flex:1}}>
            <div style={{fontSize:15,fontWeight:800,color:"#E65100"}}>Belum Ditandai ({daftar.length})</div>
            <div style={{fontSize:11,color:"#64748B",marginTop:2}}>Jadwal lama yang statusnya masih Terjadwal. Pilih Selesai atau Batal untuk tiap jadwal.</div>
          </div>
          <button type="button" disabled={sibuk} onClick={onTutup} style={{background:"#F1F5F9",border:"none",borderRadius:10,padding:"8px 12px",cursor:sibuk?"default":"pointer",fontWeight:700,fontFamily:"inherit"}}>Tutup</button>
        </div>
        <div style={{padding:"10px 16px",borderBottom:"1px solid #E2E8F0"}}>
          <button type="button" disabled={sibuk || daftar.length === 0} onClick={semua}
            style={{width:"100%",background:sibuk||daftar.length===0?"#94A3B8":"#16A34A",color:"#fff",border:"none",borderRadius:10,padding:"11px 14px",fontSize:14,fontWeight:800,cursor:sibuk||daftar.length===0?"default":"pointer",fontFamily:"inherit"}}>
            {sibuk ? "Menyimpan..." : "Tandai semua Selesai (" + daftar.length + ")"}
          </button>
          {nArsip > 0 && <div style={{fontSize:11,color:"#64748B",marginTop:6}}>{nArsip} jadwal lain ada di arsip dan tidak ikut diubah.</div>}
        </div>
        <div style={{overflowY:"auto",padding:"8px 16px 14px"}}>
          {daftar.length === 0 && <div style={{textAlign:"center",padding:24,color:"#64748B",fontSize:13}}>Semua jadwal lama sudah ditandai.</div>}
          {daftar.map((o: any) => (
            <div key={o.id} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 0",borderBottom:"1px solid #F1F5F9"}}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:700,color:"#0F172A",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{o.patient || "-"}</div>
                <div style={{fontSize:11,color:"#64748B",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{fTgl(o.date)} {o.time || ""} · {o.procedure || "-"}</div>
              </div>
              <button type="button" disabled={sibuk} onClick={() => onUbah([o], "done", false)}
                style={{background:"#22C55E",color:"#fff",border:"none",borderRadius:8,padding:"7px 11px",fontSize:12,fontWeight:800,cursor:sibuk?"default":"pointer",fontFamily:"inherit",opacity:sibuk?0.6:1}}>Selesai</button>
              <button type="button" disabled={sibuk} onClick={() => onUbah([o], "batal", false)}
                style={{background:"#fff",color:"#DC2626",border:"1.5px solid #DC2626",borderRadius:8,padding:"6px 11px",fontSize:12,fontWeight:800,cursor:sibuk?"default":"pointer",fontFamily:"inherit",opacity:sibuk?0.6:1}}>Batal</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ViewStatistik({ops, archive, setOps, upsertOneToSupa, showToast, role}: {ops: any[]; archive: any[]; setOps?: any; upsertOneToSupa?: any; showToast?: any; role?: string}) {
  const [range, setRange] = useState<"all"|"30"|"90">("all");
  const [exporting, setExporting] = useState(false);
  const [bulanPrw, setBulanPrw] = useState<string>("");
  const [bukaBelum, setBukaBelum] = useState(false);
  const [sibukBelum, setSibukBelum] = useState(false);
  /* Ubah status jadwal lama (admin): pola yang sama dengan tombol Selesai di kartu — setOps lalu upsertOneToSupa("kb_operasi").
     Yang gagal disimpan dikembalikan ke status semula. Dikirim 8 sekaligus. */
  const ubahBelum = async (target: any[], statusBaru: "done"|"batal", massal: boolean) => {
    if (!setOps || !upsertOneToSupa || target.length === 0) return;
    setSibukBelum(true);
    try {
      const nowIso = new Date().toISOString();
      const asli: Record<string, any> = {};
      const petaBaru: Record<string, any> = {};
      target.forEach((o: any) => { asli[o.id] = o; petaBaru[o.id] = { ...o, status: statusBaru, updated_at: nowIso }; });
      const baru: any[] = target.map((o: any) => petaBaru[o.id]);
      setOps((p: any[]) => p.map((x: any) => (petaBaru[x.id] ? petaBaru[x.id] : x)));
      const gagal: any[] = [];
      for (let i = 0; i < baru.length; i += 8) {
        const hasil = await Promise.all(baru.slice(i, i + 8).map(async (o: any) => {
          try { const res = await upsertOneToSupa("kb_operasi", o); return { o, ok: !!(res && res.ok), err: res && res.error }; }
          catch (e: any) { return { o, ok: false, err: e && e.message }; }
        }));
        hasil.forEach((h: any) => { if (!h.ok) gagal.push(h); });
      }
      if (gagal.length) {
        const gagalPeta: Record<string, boolean> = {};
        gagal.forEach((h: any) => { gagalPeta[h.o.id] = true; });
        setOps((p: any[]) => p.map((x: any) => (gagalPeta[x.id] ? asli[x.id] : x)));
        if (showToast) showToast(gagal.length + " jadwal gagal disimpan dan dikembalikan: " + (gagal[0].err || "error"), C.d);
      }
      const sukses = baru.length - gagal.length;
      if (sukses > 0) {
        if (showToast) showToast(sukses + " jadwal ditandai " + (statusBaru === "done" ? "Selesai" : "Batal"), C.s);
        try { AmbilLogMedis("JADWAL_OPERASI", "Admin", massal ? "TANDAI_MASSAL" : "TANDAI_SATU", "Admin mengubah status jadwal lama yang belum ditandai", { jumlah: sukses, status: statusBaru }); } catch { /* log gagal tidak menghalangi */ }
      }
    } finally {
      setSibukBelum(false);
    }
  };
  const COLORS = ["#1F5A52","#075985","#E65100","#7B1FA2","#2E7D32","#C62828","#00838F","#E91E63"];

  const allOps = [...ops, ...(archive.flatMap((a:any)=>a.ops||[]))];
  const now = new Date();
  const filtered = allOps.filter(op => {
    if(range==="all") return true;
    const d = new Date(op.date+"T00:00:00");
    const days = range==="30"?30:90;
    const diff = now.getTime()-d.getTime();
    /* PENTING: harus cek diff>=0 JUGA, bukan hanya diff<=range.
       Tanpa batas bawah ini, operasi yang TERJADWAL DI MASA DEPAN (status
       "scheduled") punya diff negatif, yang selalu <= days*ms berapa pun
       besarnya — akibatnya operasi bulan depan/tahun depan tetap lolos
       filter "30 Hari" / "90 Hari" dan mencemari statistik. */
    return diff >= 0 && diff <= days*24*60*60*1000;
  });

  const total = filtered.length;
  const selesai = filtered.filter((o:any)=>o.status==="done").length;
  const batal = filtered.filter((o:any)=>o.status==="batal").length;
  const berlangsung = filtered.filter((o:any)=>o.status==="ongoing").length;
  const hariIni = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  const terjadwal = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") >= hariIni).length;
  const belumDitandai = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") < hariIni).length;
  const belumDaftar = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") < hariIni && ops.some((x:any)=>x.id===o.id)).sort((a:any,b:any)=>String(a.date||"").localeCompare(String(b.date||""))||String(a.time||"").localeCompare(String(b.time||"")));
  const belumDiArsip = belumDitandai - belumDaftar.length;
  const adminStat = role === "admin";
  const cyto = filtered.filter((o:any)=>o.opType==="cyto").length;
  const elektif = filtered.filter((o:any)=>o.opType==="elektif").length;
  const semi = filtered.filter((o:any)=>o.opType==="semi").length;

  /* statistik perawat per bulan: jumlah sebagai asisten, instrumen, onloop, RR/Katim (jadwal batal tidak dihitung) */
  const NAMA_BLN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const labelBulan = (b:string) => { const p = b.split("-"); return (NAMA_BLN[parseInt(p[1],10)-1] || p[1]) + " " + p[0]; };
  const bulanList: string[] = Array.from(new Set(allOps.map((o:any)=>String(o.date||"").slice(0,7)).filter((x:string)=>/^\d{4}-\d{2}$/.test(x)))).sort().reverse();
  const bulanIni = hariIni.slice(0,7);
  const bulanAktif = bulanPrw && bulanList.includes(bulanPrw) ? bulanPrw : (bulanList.includes(bulanIni) ? bulanIni : (bulanList[0] || ""));
  const pecahNama = (v:any): string[] => String(v||"").split(/[\n;\/&+|]+/).map((x:string)=>x.replace(/\s+/g," ").trim()).filter((x:string)=>x!=="" && x!=="-");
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
  /* gabungkan variasi ejaan nama: abaikan gelar depan/belakang, titik, huruf besar-kecil; nama yang ditampilkan = versi bernilai terbesar */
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
  }).sort((a:any,b:any)=>b.total-a.total||a.nama.localeCompare(b.nama,"id"));
  const totPrw = rowsPrw.reduce((t,r)=>({asisten:t.asisten+r.asisten,instrumen:t.instrumen+r.instrumen,onloop:t.onloop+r.onloop,rr:t.rr+r.rr,total:t.total+r.total}),{asisten:0,instrumen:0,onloop:0,rr:0,total:0});

  // Per surgeon
  const bySurgeon: Record<string,number> = {};
  filtered.forEach((o:any)=>{ if(o.surgeon) bySurgeon[o.surgeon]=(bySurgeon[o.surgeon]||0)+1; });

  // Per room
  const byRoom: Record<string,number> = {};
  filtered.forEach((o:any)=>{ if(o.room) byRoom[o.room]=(byRoom[o.room]||0)+1; });
  const roomData = Object.entries(byRoom).sort((a,b)=>b[1]-a[1]).map(([label,value],i)=>({label,value,color:COLORS[i%COLORS.length]}));

  // Per month (last 6 months)
  const monthMap: Record<string,number> = {};
  filtered.forEach((o:any)=>{
    /* FIX #5: Cek tipe dan panjang string sebelum .slice() — jika o.date null/undefined
       (dari data migrasi lama), .slice() akan crash "Cannot read properties of null".
       Perlu typeof === "string" DAN panjang >= 7, bukan sekadar truthy check. */
    if(typeof o.date !== "string" || o.date.length < 7) return;
    const m = o.date.slice(0,7);
    monthMap[m]=(monthMap[m]||0)+1;
  });
  const monthData = Object.entries(monthMap).sort(([a],[b])=>a.localeCompare(b)).slice(-6).map(([key,value])=>{
    const [y,m]=key.split("-");
    const names=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
    return {label:names[parseInt(m)-1]+" "+y.slice(2), value, color:C.p};
  });

  // Per anesthesiologist
  const byAnest: Record<string,number> = {};
  filtered.forEach((o:any)=>{ if(o.anesthesiologist) byAnest[o.anesthesiologist]=(byAnest[o.anesthesiologist]||0)+1; });

  // Gabungkan nama yang sama beda huruf besar/kecil (hanya saat menghitung, data asli tidak diubah)
  const gabungNama = (arr:any[]):Record<string,number> => {
    const grup: Record<string,{n:number,v:Record<string,number>}> = {};
    arr.forEach((x:any)=>{
      const asli = String(x||"").replace(/\s+/g," ").trim();
      if(!asli) return;
      const k = asli.toLowerCase();
      const g = grup[k] || (grup[k] = {n:0,v:{}});
      g.n++; g.v[asli] = (g.v[asli]||0)+1;
    });
    const out: Record<string,number> = {};
    Object.values(grup).forEach((g)=>{
      const label = Object.entries(g.v).sort((a,b)=>b[1]-a[1])[0][0];
      out[label] = (out[label]||0) + g.n;
    });
    return out;
  };

  // Agregasi Tindakan (procedure)
  const byProcedure: Record<string,number> = {};
  Object.assign(byProcedure, gabungNama(filtered.map((o:any)=>o.procedure)));
  const procedureData = Object.entries(byProcedure).sort((a,b)=>b[1]-a[1]);

  // Agregasi Diagnosa
  const byDiagnosis: Record<string,number> = {};
  Object.assign(byDiagnosis, gabungNama(filtered.map((o:any)=>o.diagnosis)));
  const diagnosisData = Object.entries(byDiagnosis).sort((a,b)=>b[1]-a[1]);

  const exportToExcel = () => {
    setExporting(true);
    try {
      const wb = XLSX.utils.book_new();
      const rangeLabel = range==="all"?"Semua Data":range==="30"?"30 Hari Terakhir":"90 Hari Terakhir";

      /* ── Sheet 1: Ringkasan ── */
      const summaryRows = [
        ["LAPORAN STATISTIK KAMAR BEDAH"],
        ["Rumah Sakit Panti Rini"],
        ["Diekspor pada:", fNow()],
        ["Rentang Data:", rangeLabel],
        [""],
        ["RINGKASAN UMUM",""],
        ["Total Operasi", total],
        ["Operasi Selesai", selesai],
        ["Batal / Tunda", batal],
        ["Berlangsung", berlangsung],
        ["Terjadwal", terjadwal],
        ["Belum Ditandai", belumDitandai],
        [""],
        ["JENIS OPERASI",""],
        ["Elektif", elektif],
        ["Semi-Elektif", semi],
        ["CYTO / Emergency", cyto],
        [""],
        ["TINGKAT KEBERHASILAN",""],
        ["Persentase Selesai", total>0?Math.round((selesai/total)*100)+"%":"0%"],
        ["Persentase Batal",   total>0?Math.round((batal/total)*100)+"%":"0%"],
      ];
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
      wsSummary["!cols"] = [{wch:30},{wch:20}];
      XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");

      /* ── Sheet 2: Per Bulan ── */
      if(monthData.length>0) {
        const monthRows = [["Bulan","Jumlah Operasi"],...monthData.map(d=>[d.label,d.value])];
        const wsMonth = XLSX.utils.aoa_to_sheet(monthRows);
        wsMonth["!cols"] = [{wch:20},{wch:20}];
        XLSX.utils.book_append_sheet(wb, wsMonth, "Per Bulan");
      }

      /* ── Sheet 3: Per Dokter Bedah ── */
      if(Object.keys(bySurgeon).length>0) {
        const surgRows = [["Dokter Bedah / Operator","Jumlah Operasi"],...Object.entries(bySurgeon).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,v])];
        const wsSurg = XLSX.utils.aoa_to_sheet(surgRows);
        wsSurg["!cols"] = [{wch:35},{wch:20}];
        XLSX.utils.book_append_sheet(wb, wsSurg, "Per Dokter Bedah");
      }

      /* ── Sheet 4: Per Dokter Anestesi ── */
      if(Object.keys(byAnest).length>0) {
        const anRows = [["Dokter Anestesi","Jumlah Operasi"],...Object.entries(byAnest).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,v])];
        const wsAn = XLSX.utils.aoa_to_sheet(anRows);
        wsAn["!cols"] = [{wch:35},{wch:20}];
        XLSX.utils.book_append_sheet(wb, wsAn, "Per Dokter Anestesi");
      }

      /* ── Sheet 5: Per Kamar ── */
      if(Object.keys(byRoom).length>0) {
        const roomRows = [["Kamar Operasi","Jumlah Operasi"],...Object.entries(byRoom).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,v])];
        const wsRoom = XLSX.utils.aoa_to_sheet(roomRows);
        wsRoom["!cols"] = [{wch:25},{wch:20}];
        XLSX.utils.book_append_sheet(wb, wsRoom, "Per Kamar");
      }

      /* ── Sheet 6: Data Detail semua operasi ── */
      const headers = ["No","Tanggal","Jam","Pasien","Usia","No RM","Jenis","Diagnosa","Tindakan","Kamar","Dokter Bedah","Dokter Anestesi","Asisten","PERAWAT Instrumen","P.Anestesi","Onloop","RR/Katim","Alergi","Gol.Darah","Status"];
      /* FIX AUDIT #33 (HIGH — CSV/Excel Formula Injection, CWE-1236):
         sebelumnya kolom bebas-teks (pasien, diagnosa, tindakan, nama staf,
         dll) ditulis MENTAH ke aoa_to_sheet, padahal field ini bisa diisi
         manual atau auto-fill OCR (data eksternal). Kalau ada nilai yang
         diawali "=", "+", "-", atau "@", Excel akan menafsirkannya sebagai
         formula saat file dibuka (bisa dipakai untuk RCE/DDE atau eksfiltrasi
         data via =WEBSERVICE(...)). sanitizeCellForExcel() sudah dipakai di
         modul lembur — sekarang diterapkan juga di sini agar konsisten. */
      const detailRows = filtered.map((op:any,i:number)=>[
        i+1, op.date||"", op.time||"",
        sanitizeCellForExcel(op.patient||""), op.age||"", sanitizeCellForExcel(op.rm||""),
        OT[op.opType as keyof typeof OT]?.label||"Elektif",
        sanitizeCellForExcel(op.diagnosis||""), sanitizeCellForExcel(op.procedure||""), sanitizeCellForExcel(op.room||""),
        sanitizeCellForExcel(op.surgeon||""), sanitizeCellForExcel(op.anesthesiologist||""),
        sanitizeCellForExcel(op.assistantNurse||""), sanitizeCellForExcel(op.circulatingNurse||""),
        sanitizeCellForExcel(op.anesthesiaNurse||""), sanitizeCellForExcel(op.onloopNurse||""),
        sanitizeCellForExcel(op.rrKatim||""), sanitizeCellForExcel(op.allergy||""), op.bloodType||"",
        STS[op.status as keyof typeof STS]?.l||op.status||""
      ]);
      const wsDetail = XLSX.utils.aoa_to_sheet([headers,...detailRows]);
      wsDetail["!cols"] = [
        {wch:5},{wch:12},{wch:8},{wch:25},{wch:6},{wch:12},{wch:12},
        {wch:30},{wch:35},{wch:18},{wch:28},{wch:28},
        {wch:22},{wch:22},{wch:22},{wch:22},{wch:22},
        {wch:15},{wch:10},{wch:14}
      ];
      XLSX.utils.book_append_sheet(wb, wsDetail, "Data Lengkap");

      const filename = `Statistik_OR_PantiRini_${todayDate()}.xlsx`;
      XLSX.writeFile(wb, filename);
    } finally {
      setExporting(false);
    }
  };

  const StatBox = ({label,value,bg,color}: any) => (
    <div style={{background:bg,borderRadius:12,padding:"14px 16px",textAlign:"center",border:`1px solid ${color}33`}}>
      <div style={{fontSize:28,fontWeight:800,color}}>{value}</div>
      <div style={{fontSize:11,color,fontWeight:600,marginTop:2}}>{label}</div>
    </div>
  );

  return (
    <div>
      <Row title="Statistik Operasi"/>
      {bukaBelum && adminStat && (
        <DaftarBelumDitandai daftar={belumDaftar} nArsip={belumDiArsip} sibuk={sibukBelum} onTutup={()=>setBukaBelum(false)} onUbah={ubahBelum}/>
      )}
      <div style={{display:"flex",gap:6,marginBottom:14,background:C.gBg,borderRadius:12,padding:4}}>
        {[{v:"all",l:"Semua"},{v:"30",l:"30 Hari"},{v:"90",l:"90 Hari"}].map(r=>(
          <button key={r.v} onClick={()=>setRange(r.v as any)} style={{flex:1,padding:"8px 4px",borderRadius:10,border:"none",background:range===r.v?C.white:"none",color:range===r.v?C.p:C.g,fontSize:12,fontWeight:range===r.v?700:500,cursor:"pointer",boxShadow:range===r.v?"0 1px 6px rgba(0,0,0,.1)":"none"}}>{r.l}</button>
        ))}
      </div>
      <button
        onClick={exportToExcel}
        disabled={exporting||total===0}
        style={{width:"100%",marginBottom:14,padding:"12px",borderRadius:12,border:"1.5px solid #217346",background:exporting||total===0?"#eee":"#217346",color:exporting||total===0?C.g:"#fff",fontSize:13,fontWeight:700,cursor:exporting||total===0?"not-allowed":"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:8,opacity:total===0?.5:1,transition:"opacity .15s"}}
      >
        {exporting
          ? <><span style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⟳</span> Mengekspor...</>
          : <><IkUnduh size={15} strokeWidth={2.2} style={{verticalAlign:"-2px",marginRight:6}}/>Ekspor Excel (.xlsx) — {total} operasi</>
        }
      </button>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      <StatistikBulanan ops={ops} archive={archive}/>

      <Card>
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

      {/* Ringkasan */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8,marginBottom:12}}>
        <StatBox label="Total Operasi" value={total} bg={C.pBg} color={C.p}/>
        <StatBox label="Selesai" value={selesai} bg={C.sBg} color={C.s}/>
        <StatBox label="Batal/Tunda" value={batal} bg={C.dBg} color={C.d}/>
        <StatBox label="CYTO/Emergency" value={cyto} bg="#FFCDD2" color="#B71C1C"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:14}}>
        <StatBox label="Terjadwal" value={terjadwal} bg={C.iBg} color={C.i}/>
        <StatBox label="Berlangsung" value={berlangsung} bg={C.pBg} color={C.pL}/>
        {adminStat && belumDaftar.length>0 ? (
          <div onClick={()=>setBukaBelum(true)} role="button" style={{cursor:"pointer"}}>
            <StatBox label="Belum Ditandai" value={belumDitandai} bg="#FFF3E0" color="#E65100"/>
            <div style={{textAlign:"center",fontSize:10,color:"#E65100",fontWeight:700,marginTop:3}}>Ketuk untuk menandai</div>
          </div>
        ) : <StatBox label="Belum Ditandai" value={belumDitandai} bg="#FFF3E0" color="#E65100"/>}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8,marginBottom:14}}>
        <StatBox label="Elektif" value={elektif} bg="#E8F5E9" color="#388E3C"/>
        <StatBox label="Semi-Elektif" value={semi} bg="#FFF3E0" color="#E65100"/>
      </div>

      <div style={{fontSize:11,color:C.tL,marginTop:-6,marginBottom:12,lineHeight:1.5}}>Angka mencakup semua jadwal pada periode yang dipilih, termasuk arsip. Terjadwal = hari ini dan ke depan. Jadwal yang sudah lewat tapi belum ditandai selesai masuk Belum Ditandai. Elektif, Semi-Elektif, dan CYTO dihitung dari jenis operasi, terpisah dari status.</div>

      {/* Jenis */}
      <Card>
        <SH label="Jenis Operasi"/>
        <MiniBar data={[
          {label:"Elektif",value:elektif,color:"#075985"},
          {label:"Semi-Elektif",value:semi,color:"#E65100"},
          {label:"CYTO/Emergency",value:cyto,color:"#B71C1C"},
        ]}/>
      </Card>

      {/* Per bulan */}
      {monthData.length>0 && (
        <Card>
          <SH label="Operasi per Bulan"/>
          <MiniBar data={monthData}/>
        </Card>
      )}



      {/* ── Rekapitulasi Tindakan (per kelompok) ── */}
      {procedureData.length>0 && <RekapKelompok judul="Rekapitulasi Tindakan Medis" data={procedureData} totalOps={filtered.length} fnKelompok={kelompokTindakan} satuan="tindakan"/>}

      {/* ── Rekapitulasi Diagnosa (per kelompok) ── */}
      {diagnosisData.length>0 && <RekapKelompok judul="Rekapitulasi Diagnosa" data={diagnosisData} totalOps={filtered.length} fnKelompok={kelompokDiagnosa} satuan="diagnosa"/>}

      {/* Per kamar */}
      {roomData.length>0 && (
        <Card>
          <SH label="Operasi per Kamar"/>
          <MiniBar data={roomData}/>
        </Card>
      )}

      {/* Tingkat keberhasilan */}
      {total>0 && (
        <Card>
          <SH label="Tingkat Keberhasilan"/>
          <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:8}}>
            <div style={{flex:1}}>
              <div style={{fontSize:32,fontWeight:800,color:C.s}}>{Math.round((selesai/total)*100)}%</div>
              <div style={{fontSize:11,color:C.tL,marginTop:2}}>Operasi berhasil dari total {total}</div>
            </div>
            <div style={{flex:2}}>
              <div style={{background:"#F0F4F8",borderRadius:8,height:18,overflow:"hidden"}}>
                <div style={{height:"100%",background:`linear-gradient(90deg,${C.s},${C.pL})`,width:`${Math.round((selesai/total)*100)}%`,borderRadius:8,transition:"width .5s"}}/>
              </div>
              {batal>0 && <div style={{height:8}}/>}
              {batal>0 && <div style={{background:"#F0F4F8",borderRadius:8,height:12,overflow:"hidden"}}>
                <div style={{height:"100%",background:C.d,width:`${Math.round((batal/total)*100)}%`,borderRadius:8}}/>
              </div>}
            </div>
          </div>
          <div style={{display:"flex",gap:10,fontSize:11}}>
            <span style={{color:C.s}}>■ Selesai {selesai}</span>
            {batal>0 && <span style={{color:C.d}}>■ Batal {batal}</span>}
            {terjadwal>0 && <span style={{color:C.i}}>■ Terjadwal {terjadwal}</span>}
          </div>
        </Card>
      )}

      

      {total===0 && (
        <Card>
          <div style={{textAlign:"center",padding:32,color:C.tL}}>
            <div style={{fontSize:40,marginBottom:8}}><IkGrafik size={44} strokeWidth={1.7} style={{color:"#0369A1"}}/></div>
            <div style={{fontSize:14,fontWeight:600}}>Belum ada data operasi</div>
            <div style={{fontSize:12,marginTop:4}}>Daftarkan jadwal operasi untuk melihat statistik</div>
          </div>
        </Card>
      )}
    </div>
  );
}
