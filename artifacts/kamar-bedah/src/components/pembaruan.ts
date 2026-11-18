/* src/components/pembaruan.ts
   Daftar pembaruan untuk banner di Home. Update berikutnya: tambah satu entri di PEMBARUAN.
   rilis = waktu mulai tampil; banner hilang otomatis 2x24 jam setelahnya. */

export const DURASI_MS = 2 * 24 * 60 * 60 * 1000;

export type Pembaruan = {
  id: string;
  rilis: string;
  tanggal: string;
  poin: { judul: string; isi: string }[];
  penutup?: string;
};

export const PEMBARUAN: Pembaruan[] = [
  {
    id: "2026-11-18",
    rilis: "2026-11-18T15:04:11.000Z",
    tanggal: "18 November 2026",
    poin: [
      { judul: "Tabungan Lembur", isi: "saldo setiap pegawai tampil di Data Pegawai dan Pencatatan Lembur, serta berkurang otomatis saat ada pengambilan." },
      { judul: "Ambil Jam Lembur", isi: "tersedia di layar Masuk/Pulang, dengan tanggal dan jam otomatis atau manual." },
      { judul: "Riwayat Laporan", isi: "kini berbentuk kalender, cukup pilih tanggal untuk membuka laporan." },
    ],
    penutup: "Kendala atau masukan dapat disampaikan kepada admin.",
  },
];
