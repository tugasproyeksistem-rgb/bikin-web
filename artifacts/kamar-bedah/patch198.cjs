const fs = require("fs");
const path = require("path");
const f = "src/utils/storage.ts";
const s = fs.readFileSync(f, "utf8");

const L = 'const raw = sessionStorage.getItem(PIN_LOCK_STORAGE_KEY);';
const T = 'try { sessionStorage.setItem(PIN_LOCK_STORAGE_KEY, JSON.stringify({attempts,lockedUntil})); } catch {}';
const masalah = [];
for (const a of [L, T]) {
  const n = s.split(a).length - 1;
  if (n !== 1) masalah.push(n + "x (harus 1x) -> " + a.slice(0, 80));
}

/* pastikan tidak ada pemakai lain kunci ini lewat sessionStorage (mis. hapus saat logout) */
const lain = [];
(function scan(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { scan(p); continue; }
    if (!/\.(ts|tsx)$/.test(e.name) || p.replace(/\\/g, "/") === f) continue;
    fs.readFileSync(p, "utf8").split("\n").forEach((ln, i) => {
      if (ln.includes("PIN_LOCK_STORAGE_KEY") && ln.includes("sessionStorage")) lain.push(p + ":" + (i + 1));
    });
  }
})("src");
if (lain.length) masalah.push("pemakai lain lewat sessionStorage, perlu dilihat dulu: " + lain.join(", "));

if (masalah.length) { console.error("GAGAL, tidak diubah:\n- " + masalah.join("\n- ")); process.exit(1); }

fs.writeFileSync(f + ".bak198", s);
fs.writeFileSync(f, s.split(L).join('const raw = localStorage.getItem(PIN_LOCK_STORAGE_KEY);')
                     .split(T).join('try { localStorage.setItem(PIN_LOCK_STORAGE_KEY, JSON.stringify({attempts,lockedUntil})); } catch {}'));
console.log("OK " + f);
