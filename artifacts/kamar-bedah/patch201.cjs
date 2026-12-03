const fs = require("fs");
const files = [
  "../../supabase/functions/audit-log-baca/index.ts",
  "../../supabase/functions/turso-audit-proxy/index.ts",
];
const LAMA = 'import { createClient } from "npm:@libsql/client";';
const BARU = 'import { createClient } from "npm:@libsql/client@0.14.0/web";';

const masalah = [];
const isi = {};
for (const f of files) {
  if (!fs.existsSync(f)) { masalah.push("file tidak ada: " + f); continue; }
  isi[f] = fs.readFileSync(f, "utf8");
  const n = isi[f].split(LAMA).length - 1;
  if (n !== 1) masalah.push(n + "x (harus 1x) di " + f);
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

for (const f of files) {
  fs.writeFileSync(f + ".bak201", isi[f]);
  fs.writeFileSync(f, isi[f].split(LAMA).join(BARU));
}
console.log("OK: import libsql diganti ke versi web di " + files.length + " fungsi");
