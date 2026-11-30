const fs = require("fs");
const file = "src/components/view-jadwal.tsx";
let s = fs.readFileSync(file, "utf8");

const KOMPONEN = String.raw`/* Banner "OPERASI CYTO / EMERGENCY AKTIF": tiap nama bisa disembunyikan dari banner (disimpan global di
   kamar_bedah_config, key "cyto_sembunyi"). Hanya menyembunyikan tampilan banner; status kartu pasien tidak berubah. */
function CytoBanner({cytoActive, privacyMode, showToast}:{cytoActive:any[]; privacyMode:any; showToast:any}) {
  const [sembunyi, setSembunyi] = useState<string[]>([]);
  const [lihatSemua, setLihatSemua] = useState(false);
  useEffect(() => {
    let batal = false;
    const muat = async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key", "cyto_sembunyi");
        if (!batal && !r.error) {
          const v = (r.data || [])[0]?.value;
          let j: any = {};
          if (v) { try { j = JSON.parse(v) || {}; } catch { j = {}; } }
          setSembunyi(Array.isArray(j.ids) ? j.ids.map((x: any) => String(x)) : []);
        }
      } catch { /* offline: banner tampil lengkap */ }
    };
    muat();
    const t = setInterval(muat, 60000);
    window.addEventListener("focus", muat);
    return () => { batal = true; clearInterval(t); window.removeEventListener("focus", muat); };
  }, []);
  const simpan = async (ids: string[]): Promise<boolean> => {
    try {
      const { error }: any = await SUPA_CLIENT.from("kamar_bedah_config").upsert({ key: "cyto_sembunyi", value: JSON.stringify({ ids }) }, { onConflict: "key" });
      if (error) { showToast("Gagal menyimpan: " + (error.message || "error"), C.d); return false; }
      setSembunyi(ids);
      return true;
    } catch { showToast("Gagal menyimpan pengaturan banner", C.d); return false; }
  };
  const sembunyikan = async (o: any) => {
    if (!window.confirm("Sembunyikan dari banner?\n" + maskName(o.patient, privacyMode) + "\n\nStatus kartu pasien tidak berubah. Banner ini hilang untuk semua pengguna.")) return;
    const aktifIds = cytoActive.map((x: any) => String(x.id));
    const baru = sembunyi.concat([String(o.id)]).filter((x: string, i: number, a: string[]) => a.indexOf(x) === i && aktifIds.indexOf(x) >= 0);
    await simpan(baru);
  };
  const pulihkan = async (o: any) => { await simpan(sembunyi.filter((x: string) => x !== String(o.id))); };
  if (cytoActive.length === 0) return null;
  const tampil = lihatSemua ? cytoActive : cytoActive.filter((o: any) => sembunyi.indexOf(String(o.id)) < 0);
  const nSembunyi = cytoActive.filter((o: any) => sembunyi.indexOf(String(o.id)) >= 0).length;
  const tautan: any = { background: "none", border: "none", color: "#B71C1C", textDecoration: "underline", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit", padding: 0 };
  if (tampil.length === 0) {
    return (
      <div style={{background:"#FFF3E0",borderRadius:10,padding:"8px 14px",marginBottom:12,border:"1.5px solid #FB8C00",fontSize:12,color:"#E65100",fontWeight:700}}>
        {nSembunyi} operasi cyto disembunyikan dari banner{" "}
        <button type="button" onClick={() => setLihatSemua(true)} style={tautan}>Tampilkan</button>
      </div>
    );
  }
  return (
    <div style={{background:"#FFCDD2",borderRadius:10,padding:"10px 14px",marginBottom:12,border:"2px solid #F44336"}}>
      <div style={{fontSize:13,fontWeight:800,color:"#B71C1C",marginBottom:4}}><IkPeringatan size={15} strokeWidth={2.4} style={{verticalAlign:"-2px",marginRight:6}}/>OPERASI CYTO / EMERGENCY AKTIF</div>
      {tampil.length>1 && (
        <div style={{marginBottom:6,color:"#B71C1C",fontSize:11,fontWeight:700}}>
          <Marquee speed={tampil.length*4}>
            {tampil.map((o:any)=>"● "+maskName(o.patient,privacyMode)+" ("+o.time+" WIB)").join("　★　")}
          </Marquee>
        </div>
      )}
      {tampil.map((o:any)=>{
        const tersembunyi = sembunyi.indexOf(String(o.id)) >= 0;
        return (
          <div key={o.id} style={{fontSize:12,color:"#B71C1C",display:"flex",alignItems:"flex-start",gap:8,opacity:tersembunyi?0.6:1,marginBottom:2}}>
            <div style={{flex:1}}>• {maskName(o.patient,privacyMode)} — {o.procedure} ({o.time} WIB){tersembunyi?" · disembunyikan":""}</div>
            <button type="button" title={tersembunyi?"Tampilkan lagi di banner":"Sembunyikan dari banner"} onClick={() => (tersembunyi ? pulihkan(o) : sembunyikan(o))}
              style={{background:"rgba(255,255,255,.6)",border:"1px solid #F44336",borderRadius:8,color:"#B71C1C",cursor:"pointer",padding:"2px 8px",fontSize:11,fontWeight:700,fontFamily:"inherit",display:"flex",alignItems:"center",flexShrink:0}}>
              {tersembunyi ? "Pulihkan" : <IkX size={13} strokeWidth={2.6}/>}
            </button>
          </div>
        );
      })}
      {nSembunyi > 0 && (
        <div style={{marginTop:6,fontSize:11,color:"#B71C1C",fontWeight:700}}>
          {lihatSemua
            ? <button type="button" onClick={() => setLihatSemua(false)} style={tautan}>Sembunyikan lagi yang disembunyikan</button>
            : <>{nSembunyi} operasi cyto disembunyikan — <button type="button" onClick={() => setLihatSemua(true)} style={tautan}>Tampilkan</button></>}
        </div>
      )}
    </div>
  );
}

`;

/* jalur import SUPA_CLIENT: ikut yang sudah dipakai komponen lain */
const ref = fs.readFileSync("src/components/kolom-saran-simpan.tsx", "utf8");
const m = ref.match(/import\s*\{[^}]*SUPA_CLIENT[^}]*\}\s*from\s*["']([^"']+)["']/);
if (!m) { console.error("GAGAL: import SUPA_CLIENT tidak ditemukan di kolom-saran-simpan.tsx"); process.exit(1); }
const jalur = m[1];

const A1 = 'import { useState } from "react";';
const A2 = 'export function ViewJadwal(';
const A3 = '{cytoActive.length>0 && (';
const A3akhir = '<div style={{background:"#fff",borderRadius:16,padding:"14px 16px",marginBottom:14,';
for (const a of [A1, A2, A3, A3akhir]) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x) -> " + a.slice(0, 70)); process.exit(1); }
}
if (s.includes("function CytoBanner")) { console.error("GAGAL: CytoBanner sudah ada (patch sudah pernah jalan?)"); process.exit(1); }

const a = s.indexOf(A3), b = s.indexOf(A3akhir);
const blok = s.slice(a, b);
if (b <= a || blok.length > 3000 || !blok.includes("OPERASI CYTO / EMERGENCY AKTIF")) {
  console.error("GAGAL: blok banner tidak sesuai dugaan (" + blok.length + " karakter), tidak diubah"); process.exit(1);
}

fs.writeFileSync(file + ".bak188", s);
s = s.slice(0, a) + '<CytoBanner cytoActive={cytoActive} privacyMode={privacyMode} showToast={showToast}/>\n      ' + s.slice(b);
s = s.replace(A1, () => 'import { useState, useEffect } from "react";\nimport { SUPA_CLIENT } from "' + jalur + '";');
s = s.replace(A2, () => KOMPONEN + A2);
fs.writeFileSync(file, s);
console.log("OK " + file + " (import SUPA_CLIENT dari " + jalur + ")");
