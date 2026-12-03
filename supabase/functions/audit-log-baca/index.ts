/* audit-log-baca: HANYA membaca audit_log_kamar_bedah di Turso.
   Dijaga header x-proxy-secret (sama dengan PROXY_SHARED_SECRET dropbox-proxy).
   Secret TURSO_URL dan TURSO_TOKEN sama dengan yang dipakai turso-audit-proxy. */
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = req.headers.get("x-proxy-secret") ?? "";
  if (!PROXY_SHARED_SECRET || secret !== PROXY_SHARED_SECRET) return json({ ok: false, msg: "Tidak diizinkan" }, 401);
  try {
    const b: any = await req.json().catch(() => ({}));
    const limit = Math.min(Math.max(parseInt(b.limit) || 200, 1), 500);
    const w: string[] = [];
    const args: any[] = [];
    if (b.kategori) { w.push("kategori = ?"); args.push(String(b.kategori)); }
    if (b.operator) { w.push("operator = ?"); args.push(String(b.operator)); }
    const sql = "SELECT id, waktu, kategori, operator, aksi, detail FROM audit_log_kamar_bedah"
      + (w.length ? " WHERE " + w.join(" AND ") : "") + " ORDER BY rowid DESC LIMIT ?";
    args.push(limit);
    const r = await TURSO.execute({ sql, args });
    const rows = r.rows.map((x: any) => ({
      id: String(x.id ?? ""), waktu: String(x.waktu ?? ""), kategori: String(x.kategori ?? ""),
      operator: String(x.operator ?? ""), aksi: String(x.aksi ?? ""), detail: String(x.detail ?? ""),
    }));
    return json({ ok: true, rows });
  } catch (_e) {
    return json({ ok: false, msg: "Gagal membaca log" }, 500);
  }
});
