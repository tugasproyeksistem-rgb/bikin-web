/* backup-simpan: menerima file backup TERENKRIPSI dari GitHub Actions dan menyimpannya ke Dropbox.
   Dijaga BACKUP_UPLOAD_SECRET (terpisah dari PROXY_SHARED_SECRET). */
const RAHASIA = Deno.env.get("BACKUP_UPLOAD_SECRET") ?? "";
const APP_KEY = Deno.env.get("DROPBOX_APP_KEY") ?? "";
const APP_SECRET = Deno.env.get("DROPBOX_APP_SECRET") ?? "";
const REFRESH = Deno.env.get("DROPBOX_REFRESH_TOKEN") ?? "";
const b0 = (Deno.env.get("DROPBOX_BASE_PATH") ?? "").trim().replace(/\/+$/, "");
const BASE = b0 && !b0.startsWith("/") ? "/" + b0 : b0;
const FOLDER = BASE + "/backup-database";
const MAX_BYTES = 60 * 1024 * 1024;
const SIMPAN = 30;
const POLA = /^kamar-bedah-\d{8}-\d{4}\.dump\.gpg$/;

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const bersih = (e: unknown) => String((e as any)?.message ?? e).replace(/eyJ[\w.-]+/g, "***").slice(0, 200);

async function tokenDropbox(): Promise<string> {
  const res = await fetch("https://api.dropboxapi.com/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: REFRESH, client_id: APP_KEY, client_secret: APP_SECRET }),
  });
  const j: any = await res.json().catch(() => null);
  if (!res.ok || !j || !j.access_token) throw new Error("token Dropbox gagal: HTTP " + res.status);
  return j.access_token;
}

async function bersihkanLama(token: string): Promise<number> {
  const h = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  const res = await fetch("https://api.dropboxapi.com/2/files/list_folder", { method: "POST", headers: h, body: JSON.stringify({ path: FOLDER, limit: 500 }) });
  if (!res.ok) return -1;
  const j: any = await res.json();
  const nama: string[] = (j.entries || []).filter((e: any) => e[".tag"] === "file" && POLA.test(e.name)).map((e: any) => e.name).sort().reverse();
  let n = 0;
  for (const x of nama.slice(SIMPAN)) {
    const d = await fetch("https://api.dropboxapi.com/2/files/delete_v2", { method: "POST", headers: h, body: JSON.stringify({ path: FOLDER + "/" + x }) });
    if (d.ok) n++;
  }
  return n;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, msg: "Metode tidak didukung" }, 405);
  const s = req.headers.get("x-backup-secret") ?? "";
  if (!RAHASIA || s !== RAHASIA) return json({ ok: false, msg: "Tidak diizinkan" }, 401);
  try {
    const nama = req.headers.get("x-file-name") ?? "";
    if (!POLA.test(nama)) return json({ ok: false, msg: "Nama file tidak valid" }, 400);
    const buf = new Uint8Array(await req.arrayBuffer());
    if (buf.length < 1024) return json({ ok: false, msg: "File terlalu kecil" }, 400);
    if (buf.length > MAX_BYTES) return json({ ok: false, msg: "File terlalu besar" }, 413);
    const awal = new TextDecoder().decode(buf.slice(0, 5));
    if (awal === "PGDMP" || awal.startsWith("--")) return json({ ok: false, msg: "File tidak terenkripsi, ditolak" }, 400);
    const token = await tokenDropbox();
    const path = FOLDER + "/" + nama;
    const up = await fetch("https://content.dropboxapi.com/2/files/upload", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/octet-stream", "Dropbox-API-Arg": JSON.stringify({ path, mode: "add", autorename: true, mute: true }) },
      body: buf,
    });
    if (!up.ok) throw new Error("upload Dropbox gagal: HTTP " + up.status + " " + (await up.text()).slice(0, 120));
    let dihapus = -1;
    try { dihapus = await bersihkanLama(token); } catch (_e) { /* pembersihan opsional */ }
    return json({ ok: true, path, bytes: buf.length, dihapus });
  } catch (e) {
    const p = bersih(e);
    console.error("[backup-simpan]", p);
    return json({ ok: false, msg: "Gagal menyimpan backup", pesan: p }, 500);
  }
});
