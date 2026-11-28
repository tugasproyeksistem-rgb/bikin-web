const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_RF    = "const [rowForm, setRowForm] = useState<any>({});";
const A_FN    = "function lemburTabTeks(m: number | null): string {";
const A_LBDEF = "function lemburBaris(e: any, fmtTgl: (s: any) => any): string[] {";
const A_LBRET = 'return [tgl, lemburHHMM(e.dibuatPada), String(e.jamMasuk || ""),';
const A_XLS   = "lemburBaris(daftar[i],fDMY)";
const A_CALL  = "<PreviewLembur peg={peg} fmtTgl={fDMY} tabungan={tabunganMenitPeg(peg)}";
const A_PTYPE = "fmtTgl: (s: any) => any; tabungan?: number | null }";
const A_DEST  = "const { peg, bulan, onDownload, fmtTgl, tabungan } = props;";
const A_ROW   = "{lemburBaris(e, fmtTgl).map((v, c) =>";
[[A_RF,"state rowForm"],[A_FN,"lemburTabTeks"],[A_LBDEF,"definisi lemburBaris"],[A_LBRET,"return lemburBaris"],
 [A_XLS,"pemakaian lemburBaris di Excel"],[A_CALL,"pemanggilan PreviewLembur"],[A_PTYPE,"tipe props Preview"],
 [A_DEST,"destructuring Preview"],[A_ROW,"baris Preview"]].forEach(([a, l]) => cek(a, l));

fs.writeFileSync(file + ".bak179", s);
const ganti = (dari, ke) => { s = s.replace(dari, () => ke); };

// 1. ambil jadwal perawat (baca saja) di ViewLembur
ganti(A_RF, A_RF + String.raw`
  const [jadwalPrw, setJadwalPrw] = useState<any[]>([]);
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kb_jadwal_perawat").select("data");
        if (!batal) setJadwalPrw((r?.data || []).map((x: any) => x.data).filter(Boolean));
      } catch { /* tanpa koneksi: kolom Siaga dikosongkan */ }
    })();
    return () => { batal = true; };
  }, []);`);

// 2. fungsi pencari kode dinas (modul)
ganti(A_FN, String.raw`void lemburHHMM;
const LEMBUR_SIAGA_OK = ["P", "PG", "S", "SG", "LG"];
function lemburNormNama(nm: any): string {
  const x = String(nm || "").split(",")[0].toLowerCase().replace(/[.\u00a0]/g, " ").replace(/\s+/g, " ").trim();
  return x.replace(/^(sr|br|ns|sdr|sdri|ny|tn|bd|bpk|ibu)\s+/, "");
}
function lemburSiaga(jadwal: any[], nama: any, tgl: string): string {
  const m = String(tgl || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m || !Array.isArray(jadwal)) return "";
  const th = Number(m[1]), bl = Number(m[2]), hr = Number(m[3]);
  const j = jadwal.find((d: any) => d && Number(d.tahun) === th && Number(d.bulan) === bl);
  if (!j || !Array.isArray(j.perawat)) return "";
  const target = lemburNormNama(nama);
  if (!target) return "";
  let calon = j.perawat.filter((p: any) => lemburNormNama(p && p.nama) === target);
  if (calon.length === 0) {
    const t1 = target.split(" ");
    calon = j.perawat.filter((p: any) => {
      const n = lemburNormNama(p && p.nama);
      if (!n) return false;
      const n1 = n.split(" ");
      return t1.every((w: string) => n1.includes(w)) || n1.every((w: string) => t1.includes(w));
    });
  }
  if (calon.length !== 1) return "";
  const k = String((calon[0] && calon[0].kode && calon[0].kode[hr - 1]) || "").trim().toUpperCase();
  return LEMBUR_SIAGA_OK.includes(k) ? k : "";
}
` + A_FN);

// 3. lemburBaris menerima kode siaga; kolom Siaga = kode dinas
ganti(A_LBDEF, "function lemburBaris(e: any, fmtTgl: (s: any) => any, siaga?: string): string[] {");
ganti(A_LBRET, 'return [tgl, String(siaga || ""), String(e.jamMasuk || ""),');

// 4. Excel
ganti(A_XLS, 'lemburBaris(daftar[i],fDMY,lemburSiaga(jadwalPrw,peg.name,String(daftar[i].tanggalAwal||daftar[i].jadwalDinas||"")))');

// 5. Preview (dan JPG)
ganti(A_CALL, "<PreviewLembur peg={peg} fmtTgl={fDMY} tabungan={tabunganMenitPeg(peg)} jadwal={jadwalPrw}");
ganti(A_PTYPE, "fmtTgl: (s: any) => any; tabungan?: number | null; jadwal?: any[] }");
ganti(A_DEST, "const { peg, bulan, onDownload, fmtTgl, tabungan, jadwal } = props;");
ganti(A_ROW, '{lemburBaris(e, fmtTgl, lemburSiaga(jadwal || [], peg.name, String(e.tanggalAwal || e.jadwalDinas || ""))).map((v, c) =>');

fs.writeFileSync(file, s);
console.log("OK " + file);
