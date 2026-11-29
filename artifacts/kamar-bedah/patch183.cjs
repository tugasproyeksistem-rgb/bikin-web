const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

function hitung(a) { return s.split(a).length - 1; }
function cek(a, harus) {
  const n = hitung(a);
  if (n !== harus) { console.error("GAGAL: anchor " + n + "x (harus " + harus + "x) -> " + a.slice(0, 80)); process.exit(1); }
}

/* 1. state global + baca/simpan di kamar_bedah_config (key baru lembur_pengesah) */
const A1 = 'const [kepBidang, setKepBidang] = useState("");';
const K1 = A1 + `
  const [pengesah, setPengesah] = useState<{kepRuang:string;kepBidang:string}>({kepRuang:"",kepBidang:""});
  useEffect(()=>{
    let batal = false;
    const muat = async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key","lembur_pengesah");
        if(!batal && !r.error){
          const v = (r.data||[])[0]?.value;
          let j: any = {};
          if(v){ try{ j = JSON.parse(v)||{}; }catch{ j = {}; } }
          setPengesah({kepRuang:String(j.kepRuang||""), kepBidang:String(j.kepBidang||"")});
        }
      } catch { /* offline: pakai nilai per bulan */ }
    };
    muat();
    window.addEventListener("focus", muat);
    return () => { batal = true; window.removeEventListener("focus", muat); };
  },[]);
  const simpanPengesah = async (kr:string, kb:string): Promise<boolean> => {
    try {
      const {error}: any = await SUPA_CLIENT.from("kamar_bedah_config").upsert({key:"lembur_pengesah", value:JSON.stringify({kepRuang:kr, kepBidang:kb})},{onConflict:"key"});
      if(error){ showToast("Gagal menyimpan tanda tangan pejabat: "+(error.message||"error"), C.d); return false; }
      setPengesah({kepRuang:kr, kepBidang:kb});
      return true;
    } catch { showToast("Gagal menyimpan tanda tangan pejabat", C.d); return false; }
  };`;

/* 2. isian di kartu memakai nilai global (menimpa nilai per bulan kalau global terisi) */
const A2 = `      setKepRuang(""); setKepBidang("");
    }
  },[key, lemburData]);`;
const K2 = A2 + `
  useEffect(()=>{
    if(pengesah.kepRuang) setKepRuang(pengesah.kepRuang);
    if(pengesah.kepBidang) setKepBidang(pengesah.kepBidang);
  },[pengesah, key, lemburData]);`;

/* 3. tombol Simpan: simpan global dulu, lalu jalur lama per bulan tetap jalan */
const A3 = 'const saveSigs = async () => {';
const K3 = `const saveSigs = async () => {
    const okG = await simpanPengesah(kepRuang, kepBidang);
    if(!key){ if(okG) showToast("Tanda tangan tersimpan untuk semua pegawai",C.s); return; }
    await saveSigsBulan();
  };
  const saveSigsBulan = async () => {`;

[A1, A2, A3].forEach(a => cek(a, 1));

/* 4. Preview/JPG, Excel Preview, dan Rekap memakai nilai global (kalau kosong, pakai nilai per bulan) */
const ganti = [
  ['kepRuang:String(((lemburData[selPeg+"_"+ym]||{}).kepRuang)||"")',  'kepRuang:pengesah.kepRuang||String(((lemburData[selPeg+"_"+ym]||{}).kepRuang)||"")', 1],
  ['kepBidang:String(((lemburData[selPeg+"_"+ym]||{}).kepBidang)||"")','kepBidang:pengesah.kepBidang||String(((lemburData[selPeg+"_"+ym]||{}).kepBidang)||"")', 1],
  ['const ketRuangX = String(((lemburData[selPeg+"_"+ym]||{}).kepRuang)||"");',  'const ketRuangX = String(pengesah.kepRuang||((lemburData[selPeg+"_"+ym]||{}).kepRuang)||"");', 1],
  ['const ketBidangX = String(((lemburData[selPeg+"_"+ym]||{}).kepBidang)||"");','const ketBidangX = String(pengesah.kepBidang||((lemburData[selPeg+"_"+ym]||{}).kepBidang)||"");', 1],
  ['kepRuang:rec2.kepRuang||"", kepBidang:rec2.kepBidang||""', 'kepRuang:pengesah.kepRuang||rec2.kepRuang||"", kepBidang:pengesah.kepBidang||rec2.kepBidang||""', 2],
];
ganti.forEach(([a,,n]) => cek(a, n));

fs.writeFileSync(file + ".bak183", s);
s = s.replace(A1, () => K1).replace(A2, () => K2).replace(A3, () => K3);
ganti.forEach(([a, b]) => { s = s.split(a).join(b); });
fs.writeFileSync(file, s);
console.log("OK " + file);
