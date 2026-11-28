const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const jumlah = (str) => s.split(str).length - 1;
const cek = (str, label) => {
  const n = jumlah(str);
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_DL      = "const downloadExcel = () => {";
const A_BULANF  = '.filter((ym:string)=>(((lemburData[selPeg+"_"+ym]||{}).entries)||[]).length>0).sort();';
const A_MG      = "const mg: any[] = [merge(0,7,0,12),merge(4,7,4,9),merge(4,10,4,11),merge(4,12,5,12)];";
const A_RS      = "const rs = rt+2;";
const A_CALL    = "<PreviewLembur peg={peg} fmtTgl={fDMY} onDownload={downloadExcel}";
const A_BTN1    = '<button onClick={downloadExcel} style={{flex:1,background:"#F4F6F8"';
const A_CARDBTN = '<Btn full onClick={downloadExcel} style={{background:"#075985",color:"#fff"}}>';
const A_TH      = "const LEMBUR_TH: React.CSSProperties =";
const A_PTYPE   = "onDownload: () => void; fmtTgl: (s: any) => any }";
const A_DESTR   = "const { peg, bulan, onDownload, fmtTgl } = props;";
const A_BTNX    = 'onClick={onDownload} style={{ background: "#16685F"';
const A_BTNEND  = 'fontFamily: "inherit" }}>Download Excel</button>';
const A_KOSONG  = '{bulan.length === 0 && <div style={{ fontSize: 13, color: "#64748B", padding: "16px 0" }}>Belum ada data lembur.</div>}';
const A_MAP     = "{bulan.map((b) => {";
const A_BLOK    = '<div key={b.ym} style={{ marginBottom: 18 }}>';
const A_JUDUL   = '<div style={{ fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>Lembur Bulan:';
const A_TD2     = "<td colSpan={2} style={LEMBUR_TD}></td>";

[[A_DL,"downloadExcel"],[A_BULANF,"filter bulanAda"],[A_MG,"daftar merge Excel"],[A_RS,"const rs"],[A_CALL,"pemanggilan PreviewLembur"],
 [A_BTN1,"tombol Download halaman utama"],[A_CARDBTN,"tombol kartu Unduh Dokumen"],[A_TH,"LEMBUR_TH"],[A_PTYPE,"tipe props Preview"],
 [A_DESTR,"destructuring Preview"],[A_BTNX,"tombol Excel di Preview"],[A_BTNEND,"akhir tombol Excel"],[A_KOSONG,"pesan kosong Preview"],
 [A_MAP,"bulan.map"],[A_BLOK,"blok bulan"],[A_JUDUL,"judul bulan"],[A_TD2,"sel akhir baris Jumlah"]]
  .forEach(([a, l]) => cek(a, l));

// batas tombol lama yang dihapus
const iB = s.indexOf(A_BTN1);
const eB = s.indexOf("</button>", iB);
if (eB < 0) { console.error("GAGAL: penutup tombol lama tidak ketemu"); process.exit(1); }
const blokBtn = s.slice(iB, eB + "</button>".length);
if (blokBtn.split("<button").length !== 2) { console.error("GAGAL: blok tombol lama tidak seperti dugaan"); process.exit(1); }

const iC = s.indexOf(A_CARDBTN);
const cS = s.lastIndexOf("<Card", iC);
const cE = s.indexOf("</Card>", iC);
if (cS < 0 || cE < 0) { console.error("GAGAL: batas kartu Unduh Dokumen tidak ketemu"); process.exit(1); }
const blokCard = s.slice(cS, cE + "</Card>".length);
if (blokCard.split("<Card").length !== 2 || blokCard.indexOf("Unduh Dokumen Lembur") < 0) { console.error("GAGAL: blok kartu Unduh bukan yang dimaksud"); process.exit(1); }

fs.writeFileSync(file + ".bak174", s);
const ganti = (dari, ke) => { s = s.replace(dari, () => ke); };

// 1. hapus dua tombol download lama
s = s.replace(blokBtn, () => "");
s = s.replace(blokCard, () => "");

// 2. downloadExcel menerima bulan terpilih (klik tombol lain yang mengirim event diabaikan)
ganti(A_DL, 'const downloadExcel = (ymPilih?: any) => {\n    const ymSel = typeof ymPilih === "string" ? ymPilih : "";');
ganti(A_BULANF, '.filter((ym:string)=>(((lemburData[selPeg+"_"+ym]||{}).entries)||[]).length>0).filter((ym:string)=>!ymSel||ym===ymSel).sort();');

// 3. baris Tabungan Lembur di Excel
ganti(A_RS, 'for(let c=0;c<=10;c++) setC(rt+1,c,c===0?"TABUNGAN LEMBUR":c===4?lemburTabTeks(tabunganMenitPeg(peg)):"",true,false,true,"FFF9C4",12);\n      const rs = rt+3;');
ganti(A_MG, A_MG + " mg.push(merge(rt+1,0,rt+1,3)); mg.push(merge(rt+1,4,rt+1,10));");

// 4. fungsi teks tabungan (modul)
ganti(A_TH, String.raw`function lemburTabTeks(m: number | null): string {
  if (m === null || m === undefined) return "belum diisi";
  const a = Math.abs(m);
  return (m < 0 ? "-" : "") + Math.floor(a / 60) + " jam " + (a % 60) + " menit";
}
` + A_TH);

// 5. Preview: props, pilihan bulan, Excel/JPG, baris Tabungan
ganti(A_CALL, "<PreviewLembur peg={peg} fmtTgl={fDMY} tabungan={tabunganMenitPeg(peg)} onDownload={downloadExcel}");
ganti(A_PTYPE, "onDownload: (ym?: string) => void; fmtTgl: (s: any) => any; tabungan?: number | null }");
ganti(A_DESTR, String.raw`const { peg, bulan, onDownload, fmtTgl, tabungan } = props;
  const [ymPil, setYmPil] = useState<string>("");
  const [jpgBusy, setJpgBusy] = useState(false);
  const refTabel = useRef<HTMLDivElement>(null);
  const bulanUrut = [...bulan].sort((a, b) => b.ym.localeCompare(a.ym));
  const ymAktif = ymPil && bulanUrut.some((x) => x.ym === ymPil) ? ymPil : (bulanUrut[0] ? bulanUrut[0].ym : "");
  const bulanTampil = bulanUrut.filter((x) => x.ym === ymAktif);
  const unduhJpg = async () => {
    const el = refTabel.current;
    if (!el || jpgBusy) return;
    setJpgBusy(true);
    try {
      const cv = await html2canvas(el, {
        backgroundColor: "#ffffff", scale: 2, windowWidth: 1100,
        onclone: (d: Document) => {
          const t = d.querySelector("[data-lembur-jpg]") as HTMLElement | null;
          if (t) { t.style.width = "1000px"; t.style.padding = "12px"; }
          d.querySelectorAll("div").forEach((n: Element) => { const h = n as HTMLElement; if (h.style && h.style.overflowX === "auto") h.style.overflowX = "visible"; });
        },
      });
      const a = document.createElement("a");
      a.href = cv.toDataURL("image/jpeg", 0.92);
      a.download = "Lembur_" + String(peg.name || "pegawai").replace(/\s+/g, "_") + "_" + ymAktif + ".jpg";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    } catch (err) { console.error("Gagal membuat JPG lembur", err); }
    setJpgBusy(false);
  };`);
ganti(A_BTNX, 'onClick={() => onDownload(ymAktif)} style={{ background: "#16685F"');
ganti(A_BTNEND, A_BTNEND + `
                <button type="button" disabled={jpgBusy || !ymAktif} onClick={unduhJpg} style={{ background: "#0369A1", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 700, padding: "9px 16px", cursor: "pointer", fontFamily: "inherit", opacity: jpgBusy || !ymAktif ? 0.6 : 1 }}>{jpgBusy ? "Membuat JPG..." : "Download JPG"}</button>`);
ganti(A_KOSONG, A_KOSONG + `
            {bulanUrut.length > 0 && (
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>Pilih bulan:</span>
                <select value={ymAktif} onChange={(ev) => setYmPil(ev.target.value)} style={{ padding: "8px 10px", borderRadius: 10, border: "1.5px solid #9CA3AF", fontSize: 13, fontFamily: "inherit", background: "#fff" }}>
                  {bulanUrut.map((x) => <option key={x.ym} value={x.ym}>{x.label}</option>)}
                </select>
              </div>
            )}`);
ganti(A_MAP, "{bulanTampil.map((b) => {");
ganti(A_BLOK, '<div key={b.ym} ref={refTabel} data-lembur-jpg="1" style={{ marginBottom: 18, background: "#fff" }}>');
ganti(A_JUDUL, '<div style={{ fontSize: 12, color: "#64748B", marginBottom: 2 }}>{peg.name} · NIK: {peg.nik || "-"}</div>\n                  ' + A_JUDUL);
ganti(A_TD2, A_TD2 + `
                        </tr>
                        <tr>
                          <td colSpan={13} style={{ ...LEMBUR_TD, textAlign: "left", background: "#FFF9C4", fontSize: 14, fontWeight: 800, color: "#16685F", padding: "8px 10px" }}>TABUNGAN LEMBUR : {lemburTabTeks(tabungan === undefined ? null : tabungan)}</td>`);

fs.writeFileSync(file, s);
console.log("OK " + file);
