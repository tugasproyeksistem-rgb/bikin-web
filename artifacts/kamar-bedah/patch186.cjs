const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const BARU_PREVIEW = String.raw`/* ===== Gaya + foto paraf untuk Excel form lembur (dipakai Preview dan Rekap). Hanya tampilan; data tidak diubah. ===== */
  const GARIS_TIPIS: any = {top:{style:"thin",color:{argb:"FF9CA3AF"}},bottom:{style:"thin",color:{argb:"FF9CA3AF"}},left:{style:"thin",color:{argb:"FF9CA3AF"}},right:{style:"thin",color:{argb:"FF9CA3AF"}}};
  const gayaiSheetFormLembur = (sh:any): boolean => {
    const teks = (r:number, c:number): string => {
      const v: any = sh.getRow(r).getCell(c).value;
      if(v===null||v===undefined) return "";
      if(typeof v==="object") return v.richText ? v.richText.map((t:any)=>t.text).join("") : (v.result!==undefined ? String(v.result) : "");
      return String(v);
    };
    let rJumlah = 0;
    for(let r=7;r<=300;r++){ if(teks(r,1)==="Jumlah"){ rJumlah = r; break; } }
    if(!rJumlah || teks(rJumlah+1,1)!=="TABUNGAN LEMBUR") return false;
    const kotak = (r:number, c:number, warna:string|null, tebal:boolean, tengah:boolean, ukuran?:number) => {
      const sel: any = sh.getRow(r).getCell(c);
      sel.border = GARIS_TIPIS;
      if(warna) sel.fill = {type:"pattern",pattern:"solid",fgColor:{argb:"FF"+warna}};
      sel.font = {name:"Calibri",bold:tebal,size:ukuran||11,color:{argb:"FF111827"}};
      sel.alignment = {horizontal:tengah?"center":"left",vertical:"middle"};
    };
    for(let r=5;r<=6;r++) for(let c=1;c<=13;c++) kotak(r,c,"E0F2F1",true,true);
    for(let r=7;r<rJumlah;r++){
      const ambil = teks(r,11)!=="" || teks(r,12)!=="";
      for(let c=1;c<=13;c++) kotak(r,c,ambil?"FFF4ED":null,false,!(c===7||c===12));
      const baris: any = sh.getRow(r);
      if(!baris.height || baris.height<26) baris.height = 26;
    }
    for(let c=1;c<=13;c++) kotak(rJumlah,c,null,true,true);
    for(let c=1;c<=11;c++) kotak(rJumlah+1,c,"FFF9C4",true,false,12);
    const tebalSel = (r:number, c:number, garis:boolean) => {
      const sel: any = sh.getRow(r).getCell(c);
      if(sel.value) sel.font = {name:"Calibri",bold:true,underline:garis,size:11,color:{argb:"FF111827"}};
    };
    tebalSel(rJumlah+3,1,false);
    tebalSel(rJumlah+8,1,true); tebalSel(rJumlah+8,10,true);
    return true;
  };
  const muatParafUrl = async (src:string): Promise<string> => {
    let dataUrl = String(src);
    if(!dataUrl.startsWith("data:")){
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      dataUrl = await new Promise<string>((ok,gagal)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result)); fr.onerror=()=>gagal(new Error("baca paraf")); fr.readAsDataURL(blob); });
    }
    return dataUrl;
  };
  const sisipParafKeSheet = async (wb2:any, sh:any, dataUrl:string, cache:Record<string,any>) => {
    let info: any = cache[dataUrl];
    if(!info){
      const jenis = ((dataUrl.match(/^data:image\/(png|jpeg|jpg|gif)/i)||[])[1]||"png").toLowerCase();
      const ext = jenis==="jpg" ? "jpeg" : jenis;
      const dim = await new Promise<{w:number;h:number}>(res=>{ const im=new Image(); im.onload=()=>res({w:im.naturalWidth||3,h:im.naturalHeight||1}); im.onerror=()=>res({w:3,h:1}); im.src=dataUrl; });
      const skala = Math.min(78/dim.w, 28/dim.h);
      info = {id: wb2.addImage({base64: dataUrl, extension: ext}), lebar: Math.max(10, Math.round(dim.w*skala)), tinggi: Math.max(10, Math.round(dim.h*skala))};
      cache[dataUrl] = info;
    }
    sh.getColumn(13).width = 13;
    sh.eachRow((row:any, nomor:number)=>{
      const sel = row.getCell(13);
      if(typeof sel.value==="string" && sel.value.toLowerCase().indexOf("paraf digital")>=0){
        sel.value = "";
        row.height = 26;
        sh.addImage(info.id,{
          tl:{col:12+Math.max(0,(96-info.lebar)/2/96), row:(nomor-1)+Math.max(0,(34-info.tinggi)/2/34)},
          ext:{width:info.lebar, height:info.tinggi}
        });
      }
    });
  };
  const unduhWorkbookExcel = async (wb2:any, namaFile:string) => {
    const out = await wb2.xlsx.writeBuffer();
    const blobOut = new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blobOut);
    a.download = namaFile;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  };

  /* Excel Preview: sheet form diberi garis dan warna seperti JPG; kalau pegawai punya paraf digital, teks "(paraf digital)"
     diganti foto parafnya. Kalau gagal, unduh polos seperti semula. */
  const tulisExcelBerParaf = async (wbX:any, namaFile:string, parafSrc:string) => {
    try {
      const buf = XLSX.write(wbX,{bookType:"xlsx",type:"array"});
      const mod:any = await import("exceljs");
      const ExcelJS:any = mod.default || mod;
      const wb2 = new ExcelJS.Workbook();
      await wb2.xlsx.load(buf);
      let dataUrl = "";
      if(parafSrc){ try { dataUrl = await muatParafUrl(parafSrc); } catch { dataUrl = ""; } }
      const cache: Record<string,any> = {};
      for(const sh of wb2.worksheets){
        if(!gayaiSheetFormLembur(sh)) continue;
        if(dataUrl){ try { await sisipParafKeSheet(wb2, sh, dataUrl, cache); } catch { /* sheet ini tanpa gambar */ } }
      }
      await unduhWorkbookExcel(wb2, namaFile);
    } catch {
      XLSX.writeFile(wbX, namaFile);
      showToast("Gaya dan foto paraf tidak bisa dimasukkan ke Excel, file diunduh polos", C.w);
    }
  };`;

const BARU_REKAP = String.raw`/* Excel Rekap: tiap sheet form pegawai diberi garis dan warna seperti JPG, dan foto parafnya dimasukkan.
     Sheet "Rekap Lembur" di depan tidak diubah. Kalau gagal, unduh polos seperti semula. */
  const tulisExcelParafPerSheet = async (wbX:any, namaFile:string, parafPerSheet:Record<string,string>) => {
    try {
      const buf = XLSX.write(wbX,{bookType:"xlsx",type:"array"});
      const mod:any = await import("exceljs");
      const ExcelJS:any = mod.default || mod;
      const wb2 = new ExcelJS.Workbook();
      await wb2.xlsx.load(buf);
      const cache: Record<string,any> = {};
      for(const sh of wb2.worksheets){
        if(!gayaiSheetFormLembur(sh)) continue;
        const src = parafPerSheet[sh.name];
        if(src){ try { const du = await muatParafUrl(src); await sisipParafKeSheet(wb2, sh, du, cache); } catch { /* paraf pegawai ini dilewati */ } }
      }
      await unduhWorkbookExcel(wb2, namaFile);
    } catch {
      XLSX.writeFile(wbX, namaFile);
      showToast("Gaya dan foto paraf tidak bisa dimasukkan ke Excel, file diunduh polos", C.w);
    }
  };`;

const S1 = '/* Tulis Excel Preview; kalau pegawai punya paraf digital';
const E1 = '/* All months that have data for selected staff */';
const S2 = '/* Tulis Excel Rekap; tiap sheet pegawai yang punya paraf digital';
const E2 = 'const downloadRekapExcelCore = async (rekapRows: any[]) => {';
for (const a of [S1, E1, S2, E2]) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x) -> " + a.slice(0, 80)); process.exit(1); }
}

function ganti(teks, mulai, akhir, baru, kata) {
  const a = teks.indexOf(mulai), b = teks.indexOf(akhir);
  const blok = teks.slice(a, b);
  if (a < 0 || b <= a || blok.length > 6500 || !blok.includes(kata)) {
    console.error("GAGAL: blok " + kata + " tidak sesuai dugaan (" + blok.length + " karakter), tidak diubah"); process.exit(1);
  }
  return teks.slice(0, a) + baru + "\n\n  " + teks.slice(b);
}

fs.writeFileSync(file + ".bak186", s);
s = ganti(s, S2, E2, BARU_REKAP, "const tulisExcelParafPerSheet");
s = ganti(s, S1, E1, BARU_PREVIEW, "const tulisExcelBerParaf");
fs.writeFileSync(file, s);
console.log("OK " + file);
