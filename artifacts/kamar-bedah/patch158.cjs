/* patch158.cjs — Form Daftar: Simpan boleh walau ada kolom ✱ kosong (dengan peringatan
   "Simpan Saja / Lengkapi Dulu"), tanggal lahir wajib untuk operasi >= 1 Jan 2027, dan
   daftar merah "DATA PASIEN BELUM LENGKAP" di Home (ketuk nama -> Edit di langkah yang kurang).

   TIDAK mengubah format data tersimpan: tidak ada kolom/tabel baru di Supabase.
   Status "belum lengkap" dihitung langsung dari isian yang sudah ada.

   Syarat: patch157 sudah terpasang.
   Pakai (dari folder artifacts/kamar-bedah):  node patch158.cjs
   Cadangan otomatis: src/App.tsx.bak158
   Kalau satu titik sambung saja tidak cocok, script berhenti dan TIDAK menulis apa pun. */

const fs = require("fs");
const path = require("path");

const APP = path.join(__dirname, "src", "App.tsx");
const F_UTIL = path.join(__dirname, "src", "utils", "kelengkapan.ts");
const F_KOMP = path.join(__dirname, "src", "components", "data-belum-lengkap.tsx");

function gagal(pesan) { console.error(pesan); process.exit(1); }

if (!fs.existsSync(APP)) gagal("src/App.tsx tidak ditemukan. Jalankan dari folder artifacts/kamar-bedah.");
if (fs.existsSync(F_UTIL) || fs.existsSync(F_KOMP)) gagal("File kelengkapan.ts / data-belum-lengkap.tsx sudah ada. Patch ini sepertinya sudah pernah dipasang. Dibatalkan.");

let src = fs.readFileSync(APP, "utf8");
const EOL = src.includes("\r\n") ? "\r\n" : "\n";
const fixEol = (s) => s.replace(/\r?\n/g, EOL);

if (!src.includes("kb-langkah-bar")) gagal("patch157 belum terpasang (kb-langkah-bar tidak ditemukan). Dibatalkan.");
if (src.includes("tampilKonfirm")) gagal("Patch158 sudah pernah dipasang. Dibatalkan.");

const countOf = (re) => {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  return (src.match(new RegExp(re.source, flags)) || []).length;
};
const mustBeOne = (nama, re) => {
  const n = countOf(re);
  if (n !== 1) gagal("TITIK SAMBUNG '" + nama + "' ditemukan " + n + " kali (harus 1). Dibatalkan, tidak ada yang diubah.");
};

// ============================================================== file baru 1
const ISI_UTIL = String.raw`/* src/utils/kelengkapan.ts
   Aturan "data belum lengkap": dipakai form Daftar (indikator langkah) dan daftar merah di Home.
   Hanya MENGHITUNG dari isian yang sudah tersimpan — tidak mengubah data apa pun. */

// Operasi bertanggal SEBELUM ini tidak dihitung di daftar Home (supaya data lama tidak membanjiri).
export const MULAI_DAFTAR_BELUM_LENGKAP = "2026-11-24";
// Tanggal lahir wajib untuk operasi bertanggal sejak tanggal ini.
export const MULAI_WAJIB_BARU = "2027-01-01";

export const NAMA_LANGKAH = ["Pasien", "Tindakan", "Dokter", "Perawat"];

// Penanda langkah form yang harus dibuka saat Edit dibuka dari daftar Home
// (diisi komponen Home, dibaca lalu dikosongkan oleh form Daftar).
export const bukaEdit: { langkah: number } = { langkah: 0 };

export const wajibBaru = (tanggalOperasi?: string): boolean => String(tanggalOperasi || "") >= MULAI_WAJIB_BARU;

export interface KurangItem { langkah: number; kolom: string }

export const kurangData = (o: any): KurangItem[] => {
  const x: KurangItem[] = [];
  if (!o) return x;
  const kosong = (v: any) => !String(v ?? "").trim();
  if (kosong(o.patient)) x.push({ langkah: 1, kolom: "Nama pasien" });
  if (kosong(o.rm)) x.push({ langkah: 1, kolom: "No. RM" });
  if (wajibBaru(o.date) && kosong(o.tglLahir)) x.push({ langkah: 1, kolom: "Tanggal lahir" });
  if (o.implant === "ya" && kosong(o.kelompokImplant)) x.push({ langkah: 1, kolom: "Kelompok implant" });
  if (kosong(o.diagnosis)) x.push({ langkah: 2, kolom: "Diagnosa" });
  if (kosong(o.procedure)) x.push({ langkah: 2, kolom: "Nama tindakan" });
  if (kosong(o.date)) x.push({ langkah: 2, kolom: "Tanggal" });
  if (kosong(o.time)) x.push({ langkah: 2, kolom: "Jam mulai" });
  if (kosong(o.surgeon)) x.push({ langkah: 3, kolom: "Dokter operator" });
  return x;
};
`;

// ============================================================== file baru 2
const ISI_KOMP = String.raw`/* src/components/data-belum-lengkap.tsx
   Daftar merah di Home: pasien yang kolom bertanda ✱ nya belum lengkap. Tetap tampil walau operasi sudah
   selesai; hilang otomatis begitu semua kolom wajib terisi. Ketuk nama -> Edit terbuka di langkah yang kurang. */
import { useState, useMemo } from "react";
import { maskName } from "../utils";
import { kurangData, bukaEdit, MULAI_DAFTAR_BELUM_LENGKAP, NAMA_LANGKAH } from "../utils/kelengkapan";

export function DataBelumLengkap({ ops, onBuka, privacyMode }: any) {
  const [semua, setSemua] = useState<boolean>(false);

  const daftar = useMemo(() => {
    return (ops || [])
      .filter((o: any) => o && o.status !== "batal" && String(o.date || "") >= MULAI_DAFTAR_BELUM_LENGKAP)
      .map((o: any) => ({ o, k: kurangData(o) }))
      .filter((z: any) => z.k.length > 0)
      .sort((a: any, b: any) => String(b.o.date || "").localeCompare(String(a.o.date || "")) || String(b.o.time || "").localeCompare(String(a.o.time || "")));
  }, [ops]);

  if (daftar.length === 0) return null;
  const tampil = semua ? daftar : daftar.slice(0, 5);

  return (
    <div role="alert" style={{ border: "3px solid #DC2626", borderRadius: 14, background: "#FEF2F2", padding: "12px 14px", marginBottom: 14, boxShadow: "0 0 0 4px rgba(220,38,38,.12)" }}>
      <div style={{ fontSize: 16, fontWeight: 900, color: "#991B1B" }}>⚠ DATA PASIEN BELUM LENGKAP ({daftar.length})</div>
      <div style={{ fontSize: 12, color: "#7F1D1D", marginTop: 2 }}>Ketuk nama untuk melengkapi. Nama hilang otomatis setelah semua kolom ✱ terisi.</div>
      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
        {tampil.map(({ o, k }: any) => {
          const langkahKurang: number[] = Array.from(new Set<number>(k.map((x: any) => x.langkah))).sort((a: number, b: number) => a - b);
          const nama = privacyMode ? maskName(String(o.patient || "-"), true) : String(o.patient || "(tanpa nama)");
          const tgl = String(o.date || "").split("-").reverse().join("-");
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => { bukaEdit.langkah = langkahKurang[0]; if (onBuka) onBuka(o); }}
              style={{ textAlign: "left", width: "100%", background: "#fff", border: "2px solid #FCA5A5", borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontFamily: "inherit" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#7F1D1D" }}>{nama}</span>
                <span style={{ fontSize: 11, color: "#991B1B", flexShrink: 0 }}>{tgl}</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 5 }}>
                {langkahKurang.map((n: number) => (
                  <span key={n} style={{ background: "#DC2626", color: "#fff", borderRadius: 999, padding: "2px 9px", fontSize: 11, fontWeight: 800 }}>Langkah {n} · {NAMA_LANGKAH[n - 1]}</span>
                ))}
              </div>
              <div style={{ fontSize: 12, color: "#7F1D1D", marginTop: 4 }}>Belum diisi: {k.map((x: any) => x.kolom).join(", ")}</div>
            </button>
          );
        })}
      </div>
      {daftar.length > 5 && (
        <button type="button" onClick={() => setSemua(!semua)} style={{ marginTop: 10, border: "none", background: "#DC2626", color: "#fff", borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
          {semua ? "Ringkas daftar" : "Lihat semua (" + daftar.length + ")"}
        </button>
      )}
    </div>
  );
}
`;

// ======================================================= blok untuk App.tsx
const BLOK_PANEL = String.raw`{tampilKonfirm && langkah===4 && (()=>{
        const k=kurangPerLangkah();
        const wajibUtama=!String(opForm?.patient||"").trim()||!opForm?.date||(implantAktif()&&opForm?.implant==="ya"&&!opForm?.kelompokImplant);
        return (
          <div role="alert" style={{border:"3px solid #EA580C",borderRadius:14,background:"#FFF7ED",padding:"12px 14px",marginBottom:12}}>
            <div style={{fontSize:15,fontWeight:900,color:"#9A3412"}}>Ada kolom bertanda ✱ yang belum diisi</div>
            <div style={{marginTop:6,fontSize:13,color:"#431407",lineHeight:1.6}}>
              {[1,2,3,4].filter(n=>k[n].length>0).map(n=>(<div key={n}><b>Langkah {n} ({LABEL_LANGKAH[n-1]}):</b> {k[n].join(", ")}</div>))}
            </div>
            <div style={{marginTop:6,fontSize:12,color:"#9A3412"}}>{wajibUtama?"Nama pasien, tanggal, dan kelompok implant (jika memilih Ya) wajib diisi agar data bisa disimpan.":"Data tetap bisa disimpan sekarang. Nama pasien akan tampil di daftar merah di Home sampai semua kolom terisi."}</div>
            <div style={{display:"flex",gap:8,marginTop:10}}>
              <Btn full onClick={()=>{ setTampilKonfirm(false); const p=[1,2,3,4].find(n=>k[n].length>0); if(p) pindahLangkah(p); }} style={{flex:1,padding:"10px",fontSize:13}}>Lengkapi Dulu</Btn>
              {!wajibUtama && <Btn full outline color={C.g} onClick={()=>{ setTampilKonfirm(false); saveOp(); }} style={{flex:1,padding:"10px",fontSize:13}}>Simpan Saja</Btn>}
            </div>
          </div>
        );
      })()}
      `;

// ============================================================ titik sambung
const reImport = /import \{ ImplanPengingat \} from "\.\/components\/implan-pengingat";/;
const reStateCoba = /const \[cobaSimpan,setCobaSimpan\]=useState<boolean>\(false\);/;
const reEffect = /useEffect\(\(\)=>\{ setLangkah\(1\); setCobaSimpan\(false\); \},\[editingOp\?\.id\]\);/;
const reKurang = /(?:\/\/ Cerminan[^\r\n]*\r?\n\s*)?const kurangPerLangkah=\(\):Record<number,string\[\]>=>\{[\s\S]*?return k;\s*\};/;
const reKlik = /const klikSimpan=\(\)=>\{\s*const k=kurangPerLangkah\(\);\s*const p=\[1,2,3,4\]\.find\(n=>k\[n\]\.length>0\);\s*setCobaSimpan\(true\);\s*if\(p\) pindahLangkah\(p\);\s*saveOp\(\);\s*\};/;
const reRmErr = /if\(!opForm\.rm\|\|!String\(opForm\.rm\)\.trim\(\)\) e\.rm="No\. RM wajib";/;
const reBlokir = /if\(Object\.keys\(e\)\.length\)\{showToast\("Lengkapi field yang wajib ✱",C\.d\);return;\}/;
const reLabelLahir = /<LF label="Tanggal Lahir">/;
const rePanel = /<div style=\{\{display:"flex",gap:10\}\}>\s*\{langkah>1 && <Btn/;
const reHome = /<ImplanPengingat ops=\{ops\} setTab=\{setTab\} privacyMode=\{privacyMode\}\/>/;

mustBeOne("import ImplanPengingat", reImport);
mustBeOne("state cobaSimpan", reStateCoba);
mustBeOne("useEffect reset langkah", reEffect);
mustBeOne("kurangPerLangkah", reKurang);
mustBeOne("klikSimpan", reKlik);
mustBeOne("baris error RM di saveOpFn", reRmErr);
mustBeOne("blokir simpan di saveOpFn", reBlokir);
mustBeOne("label Tanggal Lahir", reLabelLahir);
mustBeOne("awal baris tombol langkah", rePanel);
mustBeOne("ImplanPengingat di Home", reHome);

// ================================================================== terapkan
src = src.replace(reImport, (m) =>
  m + EOL +
  'import { DataBelumLengkap } from "./components/data-belum-lengkap";' + EOL +
  'import { kurangData, wajibBaru, bukaEdit } from "./utils/kelengkapan";');

src = src.replace(reStateCoba, (m) => m + EOL + "  const [tampilKonfirm,setTampilKonfirm]=useState<boolean>(false);");

src = src.replace(reEffect, () =>
  "useEffect(()=>{ const w=bukaEdit.langkah; bukaEdit.langkah=0; setLangkah(w>=1&&w<=4?w:1); setCobaSimpan(false); },[editingOp?.id]);" + EOL +
  "  useEffect(()=>{ setTampilKonfirm(false); },[langkah]);");

src = src.replace(reKurang, () => fixEol(
  "const kurangPerLangkah=():Record<number,string[]>=>{\n" +
  "    const k:Record<number,string[]>={1:[],2:[],3:[],4:[]};\n" +
  "    kurangData(opForm||{}).forEach(z=>{ k[z.langkah].push(z.kolom); });\n" +
  "    return k;\n" +
  "  };"));

src = src.replace(reKlik, () => fixEol(
  "const klikSimpan=()=>{\n" +
  "    const k=kurangPerLangkah();\n" +
  "    const total=[1,2,3,4].reduce((s,n)=>s+k[n].length,0);\n" +
  "    setCobaSimpan(true);\n" +
  "    if(total>0){ setTampilKonfirm(true); return; }\n" +
  "    saveOp();\n" +
  "  };"));

src = src.replace(reRmErr, (m) => m + ' if(wajibBaru(opForm.date) && !String(opForm.tglLahir||"").trim()) e.tglLahir="Tanggal lahir wajib";');

src = src.replace(reBlokir, () =>
  'if(e.patient||e.date||e.kelompokImplant){showToast("Nama pasien, tanggal, dan kelompok implant (jika dipilih) wajib diisi agar data bisa disimpan ✱",C.d);return;} if(Object.keys(e).length) setOpErrors({});');

src = src.replace(reLabelLahir, () => '<LF label="Tanggal Lahir" req={wajibBaru(opForm.date)}>');

src = src.replace(rePanel, (m) => fixEol(BLOK_PANEL) + m);

src = src.replace(reHome, (m) => '<DataBelumLengkap ops={ops} privacyMode={privacyMode} onBuka={startEditOp}/>' + EOL + "          " + m);

// ===================================================================== tulis
fs.copyFileSync(APP, APP + ".bak158");
fs.writeFileSync(APP, src, "utf8");
fs.writeFileSync(F_UTIL, ISI_UTIL, "utf8");
fs.writeFileSync(F_KOMP, ISI_KOMP, "utf8");

console.log("Patch158 terpasang.");
console.log("  diubah : src/App.tsx (cadangan: src/App.tsx.bak158)");
console.log("  baru   : src/utils/kelengkapan.ts, src/components/data-belum-lengkap.tsx");
console.log("Berikutnya: typecheck, build, commit, deploy seperti biasa.");
