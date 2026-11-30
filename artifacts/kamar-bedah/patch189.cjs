const fs = require("fs");

const KOMPONEN = String.raw`/* Jendela admin: daftar jadwal lama yang belum ditandai (status masih Terjadwal, tanggal sudah lewat).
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

`;

const UBAH = String.raw`const [bukaBelum, setBukaBelum] = useState(false);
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
  };`;

function baca(f) { return fs.readFileSync(f, "utf8"); }
function cek(s, a, n) {
  const c = s.split(a).length - 1;
  if (c !== n) { console.error("GAGAL: anchor " + c + "x (harus " + n + "x) -> " + a.slice(0, 80)); process.exit(1); }
}

const F1 = "src/components/view-statistik.tsx";
const F2 = "src/App.tsx";
let s1 = baca(F1), s2 = baca(F2);

const IMP   = 'import { useState } from "react";';
const SIG   = 'export function ViewStatistik({ops, archive}: {ops: any[]; archive: any[]}) {';
const STATE = 'const [bulanPrw, setBulanPrw] = useState<string>("");';
const BELUM = 'const belumDitandai = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") < hariIni).length;';
const ROW   = '<Row title="Statistik Operasi"/>';
const BOX   = '<StatBox label="Belum Ditandai" value={belumDitandai} bg="#FFF3E0" color="#E65100"/>';
const CALL  = '<ViewStatistik ops={ops} archive={archive}/>';
[IMP, SIG, STATE, BELUM, ROW, BOX].forEach(a => cek(s1, a, 1));
cek(s2, CALL, 1);
if (s1.includes("DaftarBelumDitandai")) { console.error("GAGAL: patch sepertinya sudah pernah dijalankan"); process.exit(1); }

fs.writeFileSync(F1 + ".bak189", s1);
fs.writeFileSync(F2 + ".bak189", s2);

s1 = s1.replace(IMP, () => IMP + '\nimport { AmbilLogMedis } from "../services/supabase";');
s1 = s1.replace(SIG, () => KOMPONEN + 'export function ViewStatistik({ops, archive, setOps, upsertOneToSupa, showToast, role}: {ops: any[]; archive: any[]; setOps?: any; upsertOneToSupa?: any; showToast?: any; role?: string}) {');
s1 = s1.replace(STATE, () => STATE + "\n  " + UBAH);
s1 = s1.replace(BELUM, () => BELUM + `
  const belumDaftar = filtered.filter((o:any)=>o.status==="scheduled" && String(o.date||"") < hariIni && ops.some((x:any)=>x.id===o.id)).sort((a:any,b:any)=>String(a.date||"").localeCompare(String(b.date||""))||String(a.time||"").localeCompare(String(b.time||"")));
  const belumDiArsip = belumDitandai - belumDaftar.length;
  const adminStat = role === "admin";`);
s1 = s1.replace(ROW, () => ROW + `
      {bukaBelum && adminStat && (
        <DaftarBelumDitandai daftar={belumDaftar} nArsip={belumDiArsip} sibuk={sibukBelum} onTutup={()=>setBukaBelum(false)} onUbah={ubahBelum}/>
      )}`);
s1 = s1.replace(BOX, () => `{adminStat && belumDaftar.length>0 ? (
          <div onClick={()=>setBukaBelum(true)} role="button" style={{cursor:"pointer"}}>
            ${BOX}
            <div style={{textAlign:"center",fontSize:10,color:"#E65100",fontWeight:700,marginTop:3}}>Ketuk untuk menandai</div>
          </div>
        ) : ${BOX}}`);
s2 = s2.replace(CALL, () => '<ViewStatistik ops={ops} archive={archive} setOps={setOps} upsertOneToSupa={upsertOneToSupa} showToast={showToast} role={role}/>');

fs.writeFileSync(F1, s1);
fs.writeFileSync(F2, s2);
console.log("OK " + F1 + " dan " + F2);
