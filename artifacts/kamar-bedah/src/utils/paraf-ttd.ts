/* Paraf digital pegawai (dari Data Pegawai > Lembur) untuk tanda tangan di laporan.
   Hanya membaca data pegawai; tidak mengubah data apa pun. Pencocokan lewat nama (huruf besar-kecil, titik, dan spasi ganda diabaikan). */
export interface ParafExcel { base64: string; ext: "png" | "jpeg" | "gif"; w: number; h: number; }

export const kunciNama = (n: unknown): string =>
  String(n || "").split(",")[0].toLowerCase().replace(/\./g, " ").replace(/\s+/g, " ").trim();

/* Kembalikan fungsi: nama -> paraf (data URL atau tautan gambar), atau "" kalau tidak ada. Hanya kecocokan nama yang persis. */
export function buatPencarianParaf(lemburPegawai: any[] | undefined): (nama: string) => string {
  const peta: Record<string, string> = {};
  (lemburPegawai || []).forEach((p: any) => {
    const k = kunciNama(p && p.name);
    if (k && p && p.paraf && !peta[k]) peta[k] = String(p.paraf);
  });
  return (nama: string) => peta[kunciNama(nama)] || "";
}

async function muatGambar(src: string): Promise<ParafExcel | null> {
  try {
    let dataUrl = String(src);
    if (!dataUrl.startsWith("data:")) {
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      dataUrl = await new Promise<string>((ok, gagal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = () => gagal(new Error("baca paraf")); fr.readAsDataURL(blob); });
    }
    const jenis = ((dataUrl.match(/^data:image\/(png|jpeg|jpg|gif)/i) || [])[1] || "png").toLowerCase();
    const ext = (jenis === "jpg" ? "jpeg" : jenis) as "png" | "jpeg" | "gif";
    const dim = await new Promise<{ w: number; h: number }>((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth || 3, h: im.naturalHeight || 1 }); im.onerror = () => res({ w: 3, h: 1 }); im.src = dataUrl; });
    return { base64: dataUrl, ext, w: dim.w, h: dim.h };
  } catch { return null; }
}

/* Siapkan gambar paraf untuk daftar nama (dipakai saat membuat Excel). Nama tanpa paraf dilewati. */
export async function siapkanParafExcel(nama: string[], cari: (n: string) => string): Promise<(n: string) => ParafExcel | null> {
  const peta: Record<string, ParafExcel> = {};
  const unik = nama.map((x) => String(x || "").trim()).filter((x, i, a) => x && a.indexOf(x) === i);
  for (const n of unik) {
    const src = cari(n);
    if (!src) continue;
    const g = await muatGambar(src);
    if (g) peta[kunciNama(n)] = g;
  }
  return (n: string) => peta[kunciNama(n)] || null;
}

