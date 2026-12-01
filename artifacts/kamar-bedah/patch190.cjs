const fs = require("fs");
function proses(file, daftar) {
  let s = fs.readFileSync(file, "utf8");
  for (const [dari] of daftar) {
    const n = s.split(dari).length - 1;
    if (n !== 1) { console.error("GAGAL " + file + ": anchor " + n + "x (harus 1x) -> " + dari.slice(0, 80)); process.exit(1); }
  }
  fs.writeFileSync(file + ".bak190", s);
  for (const [dari, ke] of daftar) s = s.replace(dari, () => ke);
  fs.writeFileSync(file, s);
  console.log("OK " + file);
}

proses("src/components/view-laporan-harian.tsx", [[
  '{[["Petugas Shift Lama", l.lama], ["Petugas Shift Baru", l.baru], ["Mengetahui / Kepala Kamar Bedah", l.kepala]].map(([a, b]) => (',
  '{[[(l.dari && SHIFT_LABEL[l.dari] ? "Katim " + SHIFT_LABEL[l.dari] : "Petugas Shift Lama"), l.lama], [(l.ke && SHIFT_LABEL[l.ke] ? "Katim " + SHIFT_LABEL[l.ke] : "Petugas Shift Baru"), l.baru], ["Mengetahui / Kepala Kamar Bedah", l.kepala]].map(([a, b]) => ('
]]);

proses("src/utils/laporan-harian-excel.ts", [[
  '["Petugas Shift Lama", l.lama, 1, 3], ["Petugas Shift Baru", l.baru, 4, 7], ["Mengetahui / Kepala Kamar Bedah", l.kepala, 8, 10],',
  '[(({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.dari] ? "Katim Shift " + ({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.dari] : "Petugas Shift Lama"), l.lama, 1, 3], [(({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.ke] ? "Katim Shift " + ({ pagi: "Pagi", siang: "Siang", malam: "Malam" } as any)[l.ke] : "Petugas Shift Baru"), l.baru, 4, 7], ["Mengetahui / Kepala Kamar Bedah", l.kepala, 8, 10],'
]]);
