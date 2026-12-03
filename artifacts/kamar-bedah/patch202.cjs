const fs = require("fs");
const berkas = [
  ["../../supabase/functions/audit-log-baca/index.ts", 'return json({ ok: false, msg: "Gagal membaca log" }, 500);', "audit-log-baca", "Gagal membaca log"],
  ["../../supabase/functions/turso-audit-proxy/index.ts", 'return json({ ok: false, msg: "Gagal menyimpan log" }, 500);', "turso-audit-proxy", "Gagal menyimpan log"],
];
const C1 = "} catch (_e) {";

const masalah = [];
const isi = {};
for (const [f, r] of berkas) {
  if (!fs.existsSync(f)) { masalah.push("file tidak ada: " + f); continue; }
  isi[f] = fs.readFileSync(f, "utf8");
  for (const a of [C1, r]) {
    const n = isi[f].split(a).length - 1;
    if (n !== 1) masalah.push(n + "x (harus 1x) di " + f + " -> " + a);
  }
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

for (const [f, r, nama, msg] of berkas) {
  fs.writeFileSync(f + ".bak202", isi[f]);
  const c2 = '} catch (e) {\n    const p = String((e as any)?.message ?? e).replace(/eyJ[\\w.-]+/g, "***").replace(/libsql:\\/\\/\\S+/g, "***").slice(0, 160);\n    console.error("[' + nama + ']", p);';
  const r2 = 'return json({ ok: false, msg: "' + msg + '", kode: String((e as any)?.code ?? (e as any)?.name ?? ""), pesan: p }, 500);';
  fs.writeFileSync(f, isi[f].replace(C1, () => c2).replace(r, () => r2));
}
console.log("OK: 2 fungsi mencatat penyebab error");
