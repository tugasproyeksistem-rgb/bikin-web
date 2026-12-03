/* turso-audit-proxy: menulis audit log ke Turso (INSERT OR IGNORE).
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
