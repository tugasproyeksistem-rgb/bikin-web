const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const B1 = 'const downloadExcel = (ymPilih?: any) => {';
const B2 = 'XLSX.writeFile(wb,"Lembur_"+peg.name.replace(/\\s+/g,"_")+(bulanAda.length===1?"_"+bulanAda[0]:"_semua_bulan")+".xlsx");';
const B3 = '/* All months that have data for selected staff */';
for (const a of [B1, B2, B3]) {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.error("GAGAL: anchor " + n + "x (harus 1x) -> " + a.slice(0, 80)); process.exit(1); }
}

const K1 = 'const downloadExcel = async (ymPilih?: any) => {';
const K2 = 'await tulisExcelBerParaf(wb, "Lembur_"+peg.name.replace(/\\s+/g,"_")+(bulanAda.length===1?"_"+bulanAda[0]:"_semua_bulan")+".xlsx", String(peg.paraf||""));';
const K3 = `/* Tulis Excel Preview; kalau pegawai punya paraf digital, teks "(paraf digital)" diganti foto parafnya.
     Excel tetap dibuat oleh XLSX seperti biasa; exceljs hanya menambah gambar. Kalau gagal, unduh seperti semula. */
  const tulisExcelBerParaf = async (wbX:any, namaFile:string, parafSrc:string) => {
    if(!parafSrc){ XLSX.writeFile(wbX, namaFile); return; }
    try {
      let dataUrl = String(parafSrc);
      if(!dataUrl.startsWith("data:")){
        const resp = await fetch(dataUrl);
        const blob = await resp.blob();
        dataUrl = await new Promise<string>((ok,gagal)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result)); fr.onerror=()=>gagal(new Error("baca paraf")); fr.readAsDataURL(blob); });
      }
      const jenis = ((dataUrl.match(/^data:image\\/(png|jpeg|jpg|gif)/i)||[])[1]||"png").toLowerCase();
      const ext = jenis==="jpg" ? "jpeg" : jenis;
      const dim = await new Promise<{w:number;h:number}>(res=>{ const im=new Image(); im.onload=()=>res({w:im.naturalWidth||3,h:im.naturalHeight||1}); im.onerror=()=>res({w:3,h:1}); im.src=dataUrl; });
      const skala = Math.min(78/dim.w, 28/dim.h);
      const lebar = Math.max(10, Math.round(dim.w*skala));
      const tinggi = Math.max(10, Math.round(dim.h*skala));
      const buf = XLSX.write(wbX,{bookType:"xlsx",type:"array"});
      const mod:any = await import("exceljs");
      const ExcelJS:any = mod.default || mod;
      const wb2 = new ExcelJS.Workbook();
      await wb2.xlsx.load(buf);
      const idGambar = wb2.addImage({base64: dataUrl, extension: ext});
      wb2.eachSheet((sh:any)=>{
        sh.getColumn(13).width = 13;
        sh.eachRow((row:any, nomor:number)=>{
          const sel = row.getCell(13);
          if(typeof sel.value==="string" && sel.value.toLowerCase().indexOf("paraf digital")>=0){
            sel.value = "";
            row.height = 26;
            sh.addImage(idGambar,{
              tl:{col:12+Math.max(0,(96-lebar)/2/96), row:(nomor-1)+Math.max(0,(34-tinggi)/2/34)},
              ext:{width:lebar, height:tinggi}
            });
          }
        });
      });
      const out = await wb2.xlsx.writeBuffer();
      const blobOut = new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blobOut);
      a.download = namaFile;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
    } catch(err:any) {
      XLSX.writeFile(wbX, namaFile);
      showToast("Foto paraf tidak bisa dimasukkan ke Excel, file diunduh tanpa gambar", C.w);
    }
  };

  ` + B3;

fs.writeFileSync(file + ".bak184", s);
s = s.replace(B1, () => K1).replace(B2, () => K2).replace(B3, () => K3);
fs.writeFileSync(file, s);
console.log("OK " + file);
