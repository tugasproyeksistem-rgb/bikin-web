const fs = require("fs");

function ubah(file, daftar) {
  let s = fs.readFileSync(file, "utf8");
  for (const [dari] of daftar) {
    const n = s.split(dari).length - 1;
    if (n !== 1) { console.error("GAGAL " + file + ": anchor ditemukan " + n + "x -> " + dari); process.exit(1); }
  }
  fs.writeFileSync(file + ".bak169", s);
  for (const [dari, ke] of daftar) s = s.replace(dari, () => ke);
  fs.writeFileSync(file, s);
  console.log("OK " + file);
}

ubah("public/service-worker.js", [
  ['const CACHE_NAME = "kamar-bedah-shell-v1";', 'const CACHE_NAME = "kamar-bedah-shell-v2";'],
]);

ubah("public/manifest.json", [
  ['"src": "/icon-192.png"', '"src": "/icon-192.png?v=2"'],
  ['"src": "/icon-512.png"', '"src": "/icon-512.png?v=2"'],
  ['"src": "/icon-maskable-512.png"', '"src": "/icon-maskable-512.png?v=2"'],
]);

ubah("index.html", [
  ['<link rel="icon" type="image/svg+xml" href="/favicon.svg" />', '<link rel="icon" type="image/png" href="/icon-192.png?v=2" />'],
]);
