const fs = require("fs");
const f = "src/App.tsx";
let s = fs.readFileSync(f, "utf8");
const cnt = (a) => s.split(a).length - 1;

const F1 = 'function lemburBaris(e: any, fmtTgl: (s: any) => any, siaga?: string): string[] {';
const P  = 'const paraf = String(e.ttd || "");';
const S1 = 'lemburSiaga(jadwalPrw,peg.name,String(daftar[i].tanggalAwal||daftar[i].jadwalDinas||""))) :';
const S2 = 'lemburSiaga(jadwalPrw,pg.name,String(daftar[i].tanggalAwal||daftar[i].jadwalDinas||""))) :';
const S3 = 'lemburSiaga(jadwal || [], peg.name, String(e.tanggalAwal || e.jadwalDinas || ""))).map(';
const J  = 'const jmlBaris = Math.max(daftar.length,20);';

const masalah = [];
for (const a of [F1, S1, S2, S3]) { const n = cnt(a); if (n !== 1) masalah.push(n + "x (harus 1x) -> " + a.slice(0, 80)); }
const nJ = cnt(J); if (nJ < 1 || nJ > 2) masalah.push(nJ + "x (harus 1 atau 2x) -> " + J);
const iF = s.indexOf(F1), iP = s.indexOf(P, iF);
if (iF < 0 || iP < 0 || iP - iF > 400) masalah.push("baris paraf di dalam lemburBaris tidak ketemu");
const i3 = s.indexOf(S3);
if (i3 >= 0 && !s.slice(i3, i3 + 900).includes("LEMBUR_PARAF")) masalah.push("tabel Preview tidak terlihat memakai LEMBUR_PARAF, perlu dilihat dulu");
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

fs.writeFileSync(f + ".bak197", s);
s = s.slice(0, iP) + 'const paraf = (adaParaf && String(e.ttd || "").trim()) ? LEMBUR_PARAF : String(e.ttd || "");' + s.slice(iP + P.length);
s = s.replace(F1, () => 'function lemburBaris(e: any, fmtTgl: (s: any) => any, siaga?: string, adaParaf?: boolean): string[] {')
     .replace(S1, () => 'lemburSiaga(jadwalPrw,peg.name,String(daftar[i].tanggalAwal||daftar[i].jadwalDinas||"")),!!peg.paraf) :')
     .replace(S2, () => 'lemburSiaga(jadwalPrw,pg.name,String(daftar[i].tanggalAwal||daftar[i].jadwalDinas||"")),!!pg.paraf) :')
     .replace(S3, () => 'lemburSiaga(jadwal || [], peg.name, String(e.tanggalAwal || e.jadwalDinas || "")), !!peg.paraf).map(');
s = s.split(J).join('const jmlBaris = daftar.length;');
fs.writeFileSync(f, s);
console.log("OK " + f);
