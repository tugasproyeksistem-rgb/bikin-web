const fs = require("fs");
const fK = "src/components/kolom-saran-simpan.tsx";
const fA = "src/App.tsx";
let k = fs.readFileSync(fK, "utf8");
let a = fs.readFileSync(fA, "utf8");

const cek = (teks, anchor, nama) => {
  const n = teks.split(anchor).length - 1;
  return n === 1 ? null : nama + ": " + n + "x (harus 1x) -> " + anchor.slice(0, 70);
};

const K1 = "  onBlur?: (e: any) => void;";
const K2 = "export function KolomSaranSimpan({ kunci, daftar, value, onChange, style, placeholder, onFocus, onBlur }: Props) {";
const K3 = "      setTambahan(baru);";
const A1 = '<KolomSaranSimpan kunci="daftar_diagnosa_tambahan"';
const A2 = '<KolomSaranSimpan kunci="daftar_tindakan_tambahan"';

const masalah = [
  cek(k, K1, "kolom-saran"), cek(k, K2, "kolom-saran"), cek(k, K3, "kolom-saran"),
  cek(a, A1, "App.tsx"), cek(a, A2, "App.tsx"),
].filter(Boolean);

/* showToast harus satu komponen dengan pemakaian KolomSaranSimpan (tidak ada batas komponen di antaranya) */
const ref = a.indexOf('showToast("Template disimpan: "+name');
const pakai = a.indexOf(A1);
if (ref < 0 || pakai < 0 || pakai < ref) masalah.push("App.tsx: acuan scope showToast tidak ketemu");
else if (/\n(export )?(function |const [A-Z]\w*\s*[:=])/.test(a.slice(ref, pakai))) masalah.push("App.tsx: showToast kemungkinan di luar scope form Daftar, tidak diubah");

if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

fs.writeFileSync(fK + ".bak190", k);
fs.writeFileSync(fA + ".bak190", a);
k = k.replace(K1, () => K1 + "\n  showToast?: (msg: string, color?: string) => void;")
     .replace(K2, () => K2.replace("onBlur }", "onBlur, showToast }"))
     .replace(K3, () => K3 + '\n      if (showToast) showToast("Data berhasil disimpan");');
a = a.replace(A1, () => '<KolomSaranSimpan showToast={showToast} kunci="daftar_diagnosa_tambahan"')
     .replace(A2, () => '<KolomSaranSimpan showToast={showToast} kunci="daftar_tindakan_tambahan"');
fs.writeFileSync(fK, k);
fs.writeFileSync(fA, a);
console.log("OK: kolom saran Diagnosa dan Tindakan");
