const fs = require("fs");
const FN = "../../supabase/functions/turso-audit-proxy/index.ts";
const SB = "src/services/supabase.ts";

const masalah = [];
if (fs.existsSync(FN)) masalah.push("file sudah ada: " + FN);
if (!fs.existsSync(SB)) masalah.push("file tidak ada: " + SB);
let s = fs.existsSync(SB) ? fs.readFileSync(SB, "utf8") : "";
const A = 'SUPA_CLIENT.functions.invoke("turso-audit-proxy", {';
const n = s.split(A).length - 1;
if (n !== 1) masalah.push("anchor invoke turso-audit-proxy: " + n + "x (harus 1x)");
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

const DENO = String.raw`/* turso-audit-proxy: menulis audit log ke Turso (INSERT OR IGNORE).
   Dijaga header x-proxy-secret (PROXY_SHARED_SECRET). Secret TURSO_URL dan
   TURSO_TOKEN hanya hidup di server. */
import { createClient } from "npm:@libsql/client";

const PROXY_SHARED_SECRET = Deno.env.get("PROXY_SHARED_SECRET") ?? "";
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "*";
const TURSO = createClient({ url: Deno.env.get("TURSO_URL")!, authToken: Deno.env.get("TURSO_TOKEN")! });

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, x-proxy-secret, x-client-info, apikey, x-supabase-api-version",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const potong = (v: unknown, n: number) => String(v ?? "").slice(0, n);

let siap = false;
async function pastikanTabel() {
  if (siap) return;
  await TURSO.execute(
    "CREATE TABLE IF NOT EXISTS audit_log_kamar_bedah (id TEXT PRIMARY KEY, waktu TEXT, kategori TEXT, operator TEXT, aksi TEXT, detail TEXT, metadata TEXT)"
  );
  siap = true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = req.headers.get("x-proxy-secret") ?? "";
  if (!PROXY_SHARED_SECRET || secret !== PROXY_SHARED_SECRET) return json({ ok: false, msg: "Tidak diizinkan" }, 401);
  try {
    const b: any = await req.json().catch(() => ({}));
    if (!b.id || !b.aksi) return json({ ok: false, msg: "Data tidak lengkap" }, 400);
    await pastikanTabel();
    await TURSO.execute({
      sql: "INSERT OR IGNORE INTO audit_log_kamar_bedah (id, waktu, kategori, operator, aksi, detail, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)",
      args: [potong(b.id, 64), potong(b.waktu, 40), potong(b.kategori, 40), potong(b.operator, 20), potong(b.aksi, 80), potong(b.detail, 1000), potong(JSON.stringify(b.metadata ?? {}), 4000)],
    });
    return json({ ok: true });
  } catch (_e) {
    return json({ ok: false, msg: "Gagal menyimpan log" }, 500);
  }
});
`;

fs.writeFileSync(SB + ".bak200", s);
s = s.replace(A, () => A + '\n      headers: { "x-proxy-secret": (import.meta as any).env?.VITE_PROXY_SHARED_SECRET || "" },');
fs.writeFileSync(SB, s);
fs.mkdirSync("../../supabase/functions/turso-audit-proxy", { recursive: true });
fs.writeFileSync(FN, DENO);
console.log("OK: supabase.ts diubah (cadangan .bak200), turso-audit-proxy dibuat");
