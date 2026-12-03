const fs = require("fs");
const FB = "../../supabase/functions/audit-log-baca/index.ts";
const FP = "../../supabase/functions/turso-audit-proxy/index.ts";

const masalah = [];
const isi = {};
for (const f of [FB, FP]) {
  if (!fs.existsSync(f)) { masalah.push("file tidak ada: " + f); continue; }
  isi[f] = fs.readFileSync(f, "utf8");
  if (!isi[f].includes("npm:@libsql/client")) masalah.push("import libsql tidak ketemu di " + f + " (mungkin sudah diganti)");
}
if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

const KOMMON = String.raw`const PROXY_SHARED_SECRET = Deno.env.get("PROXY_SHARED_SECRET") ?? "";
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "*";
const TURSO_BASE = (Deno.env.get("TURSO_URL") ?? "").trim().replace(/^libsql:\/\//, "https://").replace(/\/+$/, "");
const TURSO_TOKEN = (Deno.env.get("TURSO_TOKEN") ?? "").trim();

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, x-proxy-secret, x-client-info, apikey, x-supabase-api-version",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const bersih = (e: unknown) =>
  String((e as any)?.message ?? e).replace(/eyJ[\w.-]+/g, "***").replace(/(libsql|https):\/\/\S+/g, "***").slice(0, 200);

/* Panggil API HTTP Turso langsung (tanpa library). Semua argumen dikirim sebagai teks. */
async function turso(sql: string, args: string[] = []) {
  const res = await fetch(TURSO_BASE + "/v2/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TURSO_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [
      { type: "execute", stmt: { sql, args: args.map((v) => ({ type: "text", value: v })) } },
      { type: "close" },
    ] }),
  });
  const j: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error("Turso HTTP " + res.status + ": " + bersih(JSON.stringify(j)));
  const r = j && j.results && j.results[0];
  if (!r || r.type !== "ok") throw new Error("Turso: " + bersih(r && r.error && r.error.message));
  return r.response.result;
}
`;

const BACA = String.raw`/* audit-log-baca: HANYA membaca audit_log_kamar_bedah di Turso (lewat API HTTP).
   Dijaga header x-proxy-secret (PROXY_SHARED_SECRET). */
` + KOMMON + String.raw`
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = req.headers.get("x-proxy-secret") ?? "";
  if (!PROXY_SHARED_SECRET || secret !== PROXY_SHARED_SECRET) return json({ ok: false, msg: "Tidak diizinkan" }, 401);
  try {
    const b: any = await req.json().catch(() => ({}));
    const limit = Math.min(Math.max(parseInt(b.limit) || 200, 1), 500);
    const w: string[] = [];
    const args: string[] = [];
    if (b.kategori) { w.push("kategori = ?"); args.push(String(b.kategori)); }
    if (b.operator) { w.push("operator = ?"); args.push(String(b.operator)); }
    const sql = "SELECT id, waktu, kategori, operator, aksi, detail FROM audit_log_kamar_bedah"
      + (w.length ? " WHERE " + w.join(" AND ") : "") + " ORDER BY rowid DESC LIMIT " + limit;
    const r: any = await turso(sql, args);
    const nama: string[] = (r.cols || []).map((c: any) => c.name);
    const rows = (r.rows || []).map((row: any[]) => {
      const o: any = {};
      nama.forEach((n, i) => { const c = row[i]; o[n] = c && c.value != null ? String(c.value) : ""; });
      return o;
    });
    return json({ ok: true, rows });
  } catch (e) {
    const p = bersih(e);
    console.error("[audit-log-baca]", p);
    return json({ ok: false, msg: "Gagal membaca log", pesan: p }, 500);
  }
});
`;

const TULIS = String.raw`/* turso-audit-proxy: menulis audit log ke Turso (INSERT OR IGNORE) lewat API HTTP.
   Dijaga header x-proxy-secret (PROXY_SHARED_SECRET). */
` + KOMMON + String.raw`
const potong = (v: unknown, n: number) => String(v ?? "").slice(0, n);
let siap = false;
async function pastikanTabel() {
  if (siap) return;
  await turso("CREATE TABLE IF NOT EXISTS audit_log_kamar_bedah (id TEXT PRIMARY KEY, waktu TEXT, kategori TEXT, operator TEXT, aksi TEXT, detail TEXT, metadata TEXT)");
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
    await turso(
      "INSERT OR IGNORE INTO audit_log_kamar_bedah (id, waktu, kategori, operator, aksi, detail, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [potong(b.id, 64), potong(b.waktu, 40), potong(b.kategori, 40), potong(b.operator, 20), potong(b.aksi, 80), potong(b.detail, 1000), potong(JSON.stringify(b.metadata ?? {}), 4000)]
    );
    return json({ ok: true });
  } catch (e) {
    const p = bersih(e);
    console.error("[turso-audit-proxy]", p);
    return json({ ok: false, msg: "Gagal menyimpan log", pesan: p }, 500);
  }
});
`;

for (const f of [FB, FP]) fs.writeFileSync(f + ".bak203", isi[f]);
fs.writeFileSync(FB, BACA);
fs.writeFileSync(FP, TULIS);
console.log("OK: kedua fungsi memakai API HTTP Turso (cadangan .bak203)");
