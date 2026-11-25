/* src/utils/kelengkapan.ts
   Aturan "data belum lengkap": dipakai form Daftar (indikator langkah) dan daftar merah di Home.
   Hanya MENGHITUNG dari isian yang sudah tersimpan — tidak mengubah data apa pun. */

// Operasi bertanggal SEBELUM ini tidak dihitung di daftar Home (supaya data lama tidak membanjiri).
export const MULAI_DAFTAR_BELUM_LENGKAP = "2026-11-24";
// Tanggal lahir wajib untuk operasi bertanggal sejak tanggal ini.
export const MULAI_WAJIB_BARU = "2027-01-01";

export const NAMA_LANGKAH = ["Pasien", "Tindakan", "Dokter", "Perawat"];

// Penanda langkah form yang harus dibuka saat Edit dibuka dari daftar Home
// (diisi komponen Home, dibaca lalu dikosongkan oleh form Daftar).
export const bukaEdit: { langkah: number } = { langkah: 0 };

export const wajibBaru = (tanggalOperasi?: string): boolean => String(tanggalOperasi || "") >= MULAI_WAJIB_BARU;

export interface KurangItem { langkah: number; kolom: string }

export const kurangData = (o: any): KurangItem[] => {
  const x: KurangItem[] = [];
  if (!o) return x;
  const kosong = (v: any) => !String(v ?? "").trim();
  if (kosong(o.patient)) x.push({ langkah: 1, kolom: "Nama pasien" });
  if (kosong(o.rm)) x.push({ langkah: 1, kolom: "No. RM" });
  if (wajibBaru(o.date) && kosong(o.tglLahir)) x.push({ langkah: 1, kolom: "Tanggal lahir" });
  if (o.implant === "ya" && kosong(o.kelompokImplant)) x.push({ langkah: 1, kolom: "Kelompok implant" });
  if (kosong(o.diagnosis)) x.push({ langkah: 2, kolom: "Diagnosa" });
  if (kosong(o.procedure)) x.push({ langkah: 2, kolom: "Nama tindakan" });
  if (kosong(o.date)) x.push({ langkah: 2, kolom: "Tanggal" });
  if (kosong(o.time)) x.push({ langkah: 2, kolom: "Jam mulai" });
  if (kosong(o.surgeon)) x.push({ langkah: 3, kolom: "Dokter operator" });
  return x;
};
