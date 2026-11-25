const fs = require("fs");
const file = "src/components/view-rekening.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};
const ganti = (dari, ke) => { s = s.replace(dari, () => ke); };

const A_TIPE   = "implant: ItemImp[]; jenisBius?: string;";
const A_SEMB   = "export type SembunyiJenis = Record<string, Record<Sek, string[]>>;";
const A_ADMIN  = 'const admin = role === "admin";';
const A_MUAT   = "/* muat rekening pasien terpilih */";
const A_PJ1    = "const pilihJenis = (j: string) => {";
const A_PJ2    = "setRek(terapkanJenis(rek, masterRef.current, cfgRef.current, j));";
const A_TMB    = "const tambahItemMaster = (sec: Sek, nama: string, satuan: string) => {";
const A_VR     = "export function ViewRekening(";
const A_PENG   = "{admin && <PengaturanJenis master={master} cfg={cfgJenis} onSimpan={simpanCfg} onTambah={tambahItemMaster} />}";
const A_KARTU1 = "{op && !muat && rek && f && !rek.jenisBius && !tersimpan && (";
const A_BTN    = "onClick={() => pilihJenis(j.k)}";
const A_KARTU2 = "{op && !muat && rek && f && (rek.jenisBius || tersimpan) && (";
const A_LABEL  = "<div style={label}>Jenis pembiusan</div>";
[[A_TIPE,"tipe Rek"],[A_SEMB,"SembunyiJenis"],[A_ADMIN,"admin"],[A_MUAT,"muat rekening"],[A_PJ1,"pilihJenis"],
 [A_PJ2,"terapkanJenis di pilihJenis"],[A_TMB,"tambahItemMaster"],[A_VR,"ViewRekening"],[A_PENG,"PengaturanJenis"],
 [A_KARTU1,"kartu pilih jenis"],[A_BTN,"tombol jenis"],[A_KARTU2,"kartu formulir"],[A_LABEL,"label jenis"]
].forEach(([a, l]) => cek(a, l));

fs.writeFileSync(file + ".bak167", s);

// 1. tipe: kolom kategori (opsional, rekening lama tidak terpengaruh)
ganti(A_TIPE, A_TIPE + " kategori?: string;");

// 2. tipe, bawaan, dan penggabung item kategori
ganti(A_SEMB, A_SEMB + `

/* kategori tindakan: daftar kategori + item tambahan per kategori (key kamar_bedah_config "rekening_kategori") */
export interface KatCfg { daftar: { k: string; l: string }[]; item: Record<string, Partial<Record<Sek, Baris[]>>>; }
const KAT_BAWAAN: { k: string; l: string }[] = [
  { k: "ortopedi", l: "Ortopedi" }, { k: "obsgyn", l: "Obsgyn" }, { k: "mata", l: "Mata" }, { k: "laparatomi", l: "Laparatomi" }, { k: "umum", l: "Umum" },
];
const katBawaan = (): KatCfg => ({ daftar: KAT_BAWAAN.map((x) => ({ ...x })), item: {} });
const katDari = (o: any): KatCfg => {
  const daftar = o && Array.isArray(o.daftar) ? o.daftar.filter((x: any) => x && typeof x.k === "string" && typeof x.l === "string") : [];
  const item = o && o.item && typeof o.item === "object" ? o.item : {};
  return { daftar: daftar.length > 0 ? daftar : KAT_BAWAAN.map((x) => ({ ...x })), item };
};
/* daftar utama + item tambahan kategori terpilih (tanpa mengubah master yang tersimpan) */
const masterGabung = (m: Master, kc: KatCfg, kat: string): Master => {
  const ex = kat ? kc.item[kat] : undefined;
  if (!ex) return m;
  const gab = (sec: Sek): Baris[] => {
    const tambah = (ex[sec] || []).filter((x) => !m[sec].some((d) => norm(d.n) === norm(x.n)));
    return [...m[sec], ...tambah];
  };
  return { ...m, anest: gab("anest"), tengah: gab("tengah"), lain: gab("lain") };
};`);

// 3. komponen pengaturan kategori (hanya dirender untuk admin)
ganti(A_VR, `/* pengaturan admin: tambah kategori baru dan isi item tambahan per kategori */
function PengaturanKategori(props: { kat: KatCfg; onSimpan: (c: KatCfg) => void }) {
  const { kat, onSimpan } = props;
  const [buka, setBuka] = useState(false);
  const [pilih, setPilih] = useState<string>("");
  const [namaKat, setNamaKat] = useState("");
  const [nama, setNama] = useState("");
  const [satuan, setSatuan] = useState("");
  const [sek, setSek] = useState<Sek>("lain");
  const aktif = pilih && kat.daftar.some((x) => x.k === pilih) ? pilih : (kat.daftar[0] ? kat.daftar[0].k : "");
  const idKu = (p: string) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const tambahKat = () => {
    const l = namaKat.trim();
    if (!l) return;
    if (kat.daftar.some((x) => norm(x.l) === norm(l))) { setNamaKat(""); return; }
    const k = idKu("k");
    onSimpan({ ...kat, daftar: [...kat.daftar, { k, l }] });
    setNamaKat(""); setPilih(k);
  };
  const tambahItem = () => {
    const n = nama.trim();
    if (!n || !aktif) return;
    const ex = kat.item[aktif] || {};
    const lama = ex[sek] || [];
    if (lama.some((x) => norm(x.n) === norm(n))) return;
    const baru: Baris = { id: idKu("i"), n, v: "", u: satuan.trim() };
    onSimpan({ ...kat, item: { ...kat.item, [aktif]: { ...ex, [sek]: [...lama, baru] } } });
    setNama(""); setSatuan("");
  };
  const hapusItem = (sk: Sek, id: string) => {
    if (!window.confirm("Hapus item ini dari kategori? Rekening yang sudah tersimpan tidak berubah.")) return;
    const ex = kat.item[aktif] || {};
    onSimpan({ ...kat, item: { ...kat.item, [aktif]: { ...ex, [sk]: (ex[sk] || []).filter((x) => x.id !== id) } } });
  };
  const ex = kat.item[aktif] || {};
  return (
    <div style={kartu}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: KEL }}>Pengaturan kategori tindakan (admin)</div>
        <button type="button" style={tbl("#4f46e5")} onClick={() => setBuka(!buka)}>{buka ? "Tutup" : "Buka"}</button>
      </div>
      {buka && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>Kategori muncul setelah jenis pembiusan dipilih. Item yang ditambahkan ke sebuah kategori hanya tampil untuk kategori itu, di formulir yang dibuat sesudahnya. Rekening yang sudah tersimpan tidak berubah.</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {kat.daftar.map((kt) => (
              <button key={kt.k} type="button" style={tbl("#4f46e5", aktif === kt.k)} onClick={() => setPilih(kt.k)}>{kt.l}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
            <input value={namaKat} placeholder="Nama kategori baru" onChange={(ev) => setNamaKat(ev.target.value)} style={{ ...inp, flex: "2 1 180px" }} />
            <button type="button" style={tbl("#059669")} onClick={tambahKat}>Tambah kategori</button>
          </div>
          {SEK_LIST.map((sk) => (
            <div key={sk.k} style={{ marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>{sk.l} ({(ex[sk.k] || []).length} item tambahan)</div>
              {(ex[sk.k] || []).map((b) => (
                <div key={b.id} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, padding: "2px 0" }}>
                  <span style={{ flex: 1 }}>{b.n}{b.u ? " (" + b.u + ")" : ""}</span>
                  <button type="button" style={tbl("#b91c1c")} onClick={() => hapusItem(sk.k, b.id)}>Hapus</button>
                </div>
              ))}
            </div>
          ))}
          <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>Tambah item ke kategori terpilih</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <input value={nama} placeholder="Nama item" onChange={(ev) => setNama(ev.target.value)} style={{ ...inp, flex: "2 1 160px" }} />
            <input value={satuan} placeholder="satuan" onChange={(ev) => setSatuan(ev.target.value)} style={{ ...inp, flex: "0 1 90px" }} />
            <select value={sek} onChange={(ev) => setSek(ev.target.value as Sek)} style={inp}>
              {SEK_LIST.map((sk) => <option key={sk.k} value={sk.k}>{sk.l}</option>)}
            </select>
            <button type="button" style={tbl("#059669")} onClick={tambahItem}>Tambah</button>
          </div>
        </div>
      )}
    </div>
  );
}

` + A_VR);

// 4. state di komponen
ganti(A_ADMIN, A_ADMIN + `
  const [katCfg, setKatCfg] = useState<KatCfg>(katBawaan());
  const katRef = useRef<KatCfg>(katBawaan());
  const [tahapKat, setTahapKat] = useState<string>("");`);

// 5. muat config kategori + reset tahap saat ganti pasien
ganti(A_MUAT, `/* kategori tindakan (key "rekening_kategori"); gagal muat = lima kategori bawaan */
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key", "rekening_kategori");
        const v = r?.data?.[0]?.value;
        if (!batal && v) { const o = katDari(JSON.parse(v)); katRef.current = o; setKatCfg(o); }
      } catch { /* tanpa koneksi: kategori bawaan */ }
    })();
    return () => { batal = true; };
  }, []);
  useEffect(() => { setTahapKat(""); }, [op?.id]);

  ` + A_MUAT);

// 6. pilihJenis menerima kategori
ganti(A_PJ1, "const pilihJenis = (j: string, kat?: string) => {");
ganti(A_PJ2, `const kt = kat !== undefined ? kat : (rek.kategori || "");
    const hasil = terapkanJenis(rek, masterGabung(masterRef.current, katRef.current, kt), cfgRef.current, j);
    setRek(kat !== undefined ? { ...hasil, kategori: kt } : hasil);`);

// 7. simpan kategori (hanya admin)
ganti(A_TMB, `const simpanKat = async (c: KatCfg) => {
    if (!admin) return;
    katRef.current = c; setKatCfg(c);
    const r: any = await SUPA_CLIENT.from("kamar_bedah_config").upsert({ key: "rekening_kategori", value: JSON.stringify(c), updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (r && r.error) showToast("Gagal menyimpan kategori: " + (r.error.message || "error"), C.d);
    else showToast("Kategori disimpan");
  };
  ` + A_TMB);

// 8. kartu pengaturan kategori (admin)
ganti(A_PENG, A_PENG + `
      {admin && <PengaturanKategori kat={katCfg} onSimpan={simpanKat} />}`);

// 9. kartu pilih jenis: tampil hanya sebelum kategori dipilih; tombol jenis -> tahap kategori
ganti(A_KARTU1, "{op && !muat && rek && f && !rek.jenisBius && !tersimpan && !tahapKat && (");
ganti(A_BTN, "onClick={() => (katCfg.daftar.length > 0 ? setTahapKat(j.k) : pilihJenis(j.k))}");

// 10. kartu pilih kategori, sebelum formulir
ganti(A_KARTU2, `{op && !muat && rek && f && !rek.jenisBius && !tersimpan && tahapKat && (
        <div style={kartu}>
          <div style={{ fontWeight: 800, fontSize: 16, color: KEL, marginBottom: 4 }}>Pilih kategori tindakan</div>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 10 }}>Jenis pembiusan: {(JENIS_BIUS.find((x) => x.k === tahapKat) || { l: "" }).l}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
            {katCfg.daftar.map((kt) => (
              <button key={kt.k} type="button" style={{ ...tbl("#4f46e5", true), padding: "14px 20px", fontSize: 15 }} onClick={() => { pilihJenis(tahapKat, kt.k); setTahapKat(""); }}>{kt.l}</button>
            ))}
          </div>
          <button type="button" style={tbl("#6b7280")} onClick={() => setTahapKat("")}>← Ganti jenis pembiusan</button>
        </div>
      )}
      ` + A_KARTU2);

// 11. di formulir: pilihan kategori di atas jenis pembiusan (hanya kalau jenis sudah ada)
ganti(A_LABEL, `{rek.jenisBius && katCfg.daftar.length > 0 && (
              <>
                <div style={label}>Kategori tindakan</div>
                <select value={rek.kategori || ""} style={{ ...inp, width: "100%", marginBottom: 10 }} onChange={(ev) => {
                  const v = ev.target.value;
                  if (v === (rek.kategori || "")) return;
                  if (!window.confirm("Ganti kategori? Baris yang sudah berisi tetap dipertahankan, baris kosong menyesuaikan kategori baru.")) return;
                  pilihJenis(rek.jenisBius || "", v);
                }}>
                  <option value="">- belum dipilih -</option>
                  {katCfg.daftar.map((kt) => <option key={kt.k} value={kt.k}>{kt.l}</option>)}
                </select>
              </>
            )}
            ` + A_LABEL);

fs.writeFileSync(file, s);
console.log("OK " + file);
