const fs = require("fs");
const NEW = '"Data berhasil disimpan"';

const daftar = [
  ["src/App.tsx", 'showToast("Template disimpan: "+name', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Baris disimpan & tersinkron"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Tanda tangan tersimpan untuk semua pegawai"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Tanda tangan tersimpan & tersinkron"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Tabungan lembur tersimpan & tersinkron"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast(url ? "Paraf tersimpan & tersinkron" : "Paraf dihapus"', 'showToast(url ? ' + NEW + ' : "Paraf dihapus"'],
  ["src/App.tsx", 'showToast(""+nw.length+" data monitoring "+formDate+" disimpan & tersinkron"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Pengaturan standar disimpan"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Jadwal berhasil disimpan permanen ke database pusat."', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast(`"${name}" (NIK: ${nik}) disimpan ke Supabase!`', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("PIN tersimpan ke Supabase — berlaku di semua perangkat"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Jadwal diperbarui & tersimpan ke Supabase"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Jadwal tersimpan ke Supabase"', 'showToast(' + NEW],
  ["src/App.tsx", 'showToast("Permintaan disimpan & tersinkron"', 'showToast(' + NEW],
  ["src/components/pembaruan-admin.tsx", 'showToast(ubah ? "Perubahan disimpan"', 'showToast(ubah ? ' + NEW],
  ["src/components/view-beset-jadwal.tsx", 'showToast("Warna perawat tersimpan"', 'showToast(' + NEW],
  ["src/components/view-beset-jadwal.tsx", 'showToast("Beset jadwal tersimpan"', 'showToast(' + NEW],
  ["src/components/view-implan.tsx", 'showToast("Data implant tersimpan (Supabase dan Excel di Dropbox)"', 'showToast(' + NEW],
  ["src/components/view-jadwal-ok.tsx", 'showToast("Jadwal operasi tersimpan"', 'showToast(' + NEW],
  ["src/components/view-laporan-harian.tsx", 'showToast("Laporan harian tersimpan"', 'showToast(' + NEW],
  ["src/components/view-laporan-kepala-jaga.tsx", 'showToast("Laporan kepala jaga tersimpan"', 'showToast(' + NEW],
  ["src/components/view-mutu-ok.tsx", 'showToast("Pemantauan mutu tersimpan (Supabase dan Excel di Dropbox)"', 'showToast(' + NEW],
  ["src/components/view-rekening.tsx", 'showToast("Rekening tersimpan"', 'showToast(' + NEW],
  ["src/components/view-rekening.tsx", 'showToast("Pengaturan jenis pembiusan disimpan"', 'showToast(' + NEW],
  ["src/components/view-rekening.tsx", 'showToast("Kategori disimpan"', 'showToast(' + NEW],
  ["src/components/view-staf.tsx", 'showToast("Staf berhasil ditambahkan & tersinkron"', 'showToast(' + NEW],
];

const isi = {};
const masalah = [];
for (const [f, lama] of daftar) {
  if (!(f in isi)) {
    if (!fs.existsSync(f)) { masalah.push("file tidak ada: " + f); isi[f] = null; continue; }
    isi[f] = fs.readFileSync(f, "utf8");
  }
  if (isi[f] === null) continue;
  const n = isi[f].split(lama).length - 1;
  if (n !== 1) masalah.push(n + "x (harus 1x) di " + f + " -> " + lama.slice(0, 70));
}
if (masalah.length) {
  console.error("GAGAL, tidak ada file yang diubah:\n- " + masalah.join("\n- "));
  process.exit(1);
}

const asli = {};
for (const f of Object.keys(isi)) asli[f] = isi[f];
for (const [f, lama, baru] of daftar) isi[f] = isi[f].split(lama).join(baru);
for (const f of Object.keys(isi)) {
  fs.writeFileSync(f + ".bak187", asli[f]);
  fs.writeFileSync(f, isi[f]);
}
console.log("OK: " + daftar.length + " notifikasi diseragamkan di " + Object.keys(isi).length + " file");
