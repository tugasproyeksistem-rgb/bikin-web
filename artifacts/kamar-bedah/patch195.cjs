const fs = require("fs");
const f = "src/App.tsx";
let s = fs.readFileSync(f, "utf8");

const A1 = 'const sisipParafKeSheet = async (wb2:any, sh:any, dataUrl:string, cache:Record<string,any>) => {';
const A2 = 'info = {id: wb2.addImage({base64: dataUrl, extension: ext}), lebar:';
const A3 = 'sh.addImage(info.id,{';
const masalah = [];
for (const a of [A1, A2, A3]) {
  const n = s.split(a).length - 1;
  if (n !== 1) masalah.push("anchor " + n + "x (harus 1x) -> " + a.slice(0, 70));
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

const HELPER = String.raw`/* Paraf di Excel: ratakan ke latar putih supaya tetap terbaca di Excel tema gelap. Hanya untuk file Excel. */
  const ratakanParaf = (src:string): Promise<string> => new Promise<string>(res=>{
    try {
      const im = new Image();
      im.onload = ()=>{
        try {
          const w = im.naturalWidth||360, h = im.naturalHeight||140;
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const cx = cv.getContext("2d");
          if(!cx){ res(src); return; }
          cx.fillStyle = "#FFFFFF"; cx.fillRect(0,0,w,h); cx.drawImage(im,0,0,w,h);
          res(cv.toDataURL("image/png"));
        } catch { res(src); }
      };
      im.onerror = ()=>res(src);
      im.src = src;
    } catch { res(src); }
  });
  `;

fs.writeFileSync(f + ".bak195", s);
s = s.replace(A1, () => HELPER + A1)
     .replace(A2, () => 'info = {id: wb2.addImage({base64: await ratakanParaf(dataUrl), extension: "png"}), lebar:')
     .replace(A3, () => 'sel.fill = {type:"pattern",pattern:"solid",fgColor:{argb:"FFFFFFFF"}};\n        sh.addImage(info.id,{');
fs.writeFileSync(f, s);
console.log("OK " + f);
