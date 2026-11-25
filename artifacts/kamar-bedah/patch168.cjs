const fs = require("fs");
const file = "src/components/view-rekening.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_KI = 'export interface KatCfg { daftar: { k: string; l: string }[]; item: Record<string, Partial<Record<Sek, Baris[]>>>; }';
const A_KR = 'return { daftar: daftar.length > 0 ? daftar : KAT_BAWAAN.map((x) => ({ ...x })), item };';
const A_HASIL = 'const hasil = terapkanJenis(rek, masterGabung(masterRef.current, katRef.current, kt), cfgRef.current, j);';
const A_USE = '{admin && <PengaturanJenis master={master} cfg={cfgJenis} onSimpan={simpanCfg} onTambah={tambahItemMaster} />}';
const A_START = "function PengaturanJenis(";
const A_END = "/* pengaturan admin: tambah kategori baru dan isi item tambahan per kategori */";
[[A_KI, "KatCfg"], [A_KR, "return katDari"], [A_HASIL, "terapkanJenis di pilihJenis"], [A_USE, "pemakaian PengaturanJenis"],
 [A_START, "awal PengaturanJenis"], [A_END, "awal PengaturanKategori"]].forEach(([a, l]) => cek(a, l));

const i0 = s.indexOf(A_START), i1 = s.indexOf(A_END);
if (i0 < 0 || i1 < 0 || i1 <= i0) { console.error("GAGAL: urutan PengaturanJenis/PengaturanKategori tidak sesuai"); process.exit(1); }

fs.writeFileSync(file + ".bak168", s);

const BARU = `function PengaturanJenis(props: { master: Master; cfg: SembunyiJenis; kat: KatCfg; onSimpan: (c: SembunyiJenis) => void; onSimpanKat: (c: KatCfg) => void; onTambah: (sec: Sek, nama: string, satuan: string) => void }) {
  const { master, cfg, kat, onSimpan, onSimpanKat, onTambah } = props;
  const [buka, setBuka] = useState(false);
  const [jenis, setJenis] = useState<string>("");
  const [kategori, setKategori] = useState<string | null>(null);
  const [draft, setDraft] = useState<SembunyiJenis>(cfg);
  const [dk, setDk] = useState<Record<string, Record<Sek, string[]>>>(kat.sembunyi || {});
  const [nama, setNama] = useState("");
  const [satuan, setSatuan] = useState("");
  const [sek, setSek] = useState<Sek>("lain");
  useEffect(() => { setDraft(cfg); }, [cfg]);
  useEffect(() => { setDk(kat.sembunyi || {}); }, [kat]);
  const kunci = jenis + "|" + (kategori || "");
  const sb: Record<Sek, string[]> = kategori && dk[kunci] ? sembunyiDari({ [jenis]: dk[kunci] }, jenis) : sembunyiDari(draft, jenis);
  const setSb = (n: Record<Sek, string[]>) => {
    if (kategori) setDk({ ...dk, [kunci]: n });
    else setDraft({ ...draft, [jenis]: n });
  };
  const toggle = (sc: Sek, id: string) => {
    const lama = sb[sc];
    setSb({ ...sb, [sc]: lama.includes(id) ? lama.filter((x) => x !== id) : [...lama, id] });
  };
  const mg = masterGabung(master, kat, kategori || "");
  const siap = jenis !== "" && kategori !== null;
  const simpan = () => {
    if (kategori) onSimpanKat({ ...kat, sembunyi: dk });
    else onSimpan(draft);
  };
  const samakanBawaan = () => {
    const sisa = { ...dk };
    delete sisa[kunci];
    setDk(sisa);
  };
  return (
    <div style={kartu}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: KEL }}>Pengaturan jenis pembiusan (admin)</div>
        <button type="button" style={tbl("#4f46e5")} onClick={() => setBuka(!buka)}>{buka ? "Tutup" : "Buka"}</button>
      </div>
      {buka && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>Urutan: pilih jenis pembiusan, lalu kategori, baru daftar obat, cairan/alat, dan bahan habis pakai tampil. Centang item yang tampil untuk kombinasi itu. Berlaku untuk formulir yang dibuat setelah disimpan; rekening yang sudah tersimpan tidak berubah.</div>
          <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>1. Jenis pembiusan</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {JENIS_BIUS.map((j) => (
              <button key={j.k} type="button" style={tbl("#4f46e5", jenis === j.k)} onClick={() => { setJenis(j.k); setKategori(null); }}>{j.l}</button>
            ))}
          </div>
          {jenis !== "" && (
            <>
              <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>2. Kategori tindakan</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                <button type="button" style={tbl("#4f46e5", kategori === "")} onClick={() => setKategori("")}>Bawaan (semua kategori)</button>
                {kat.daftar.map((kt) => (
                  <button key={kt.k} type="button" style={tbl("#4f46e5", kategori === kt.k)} onClick={() => setKategori(kt.k)}>{kt.l}</button>
                ))}
              </div>
            </>
          )}
          {!siap && <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 12 }}>Pilih jenis pembiusan dan kategori untuk menampilkan daftar.</div>}
          {siap && (
            <>
              {kategori && !dk[kunci] && <div style={{ fontSize: 12, color: "#92400e", marginBottom: 8 }}>Kategori ini belum punya pengaturan sendiri, sekarang mengikuti pengaturan bawaan jenis pembiusan. Ubah centang lalu simpan untuk membuat pengaturan khusus kategori ini.</div>}
              {SEK_LIST.map((sk) => (
                <div key={sk.k} style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>{sk.l} ({mg[sk.k].filter((m) => !sb[sk.k].includes(m.id)).length}/{mg[sk.k].length} tampil)</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 2 }}>
                    {mg[sk.k].map((m) => (
                      <label key={m.id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, padding: "2px 0" }}>
                        <input type="checkbox" checked={!sb[sk.k].includes(m.id)} onChange={() => toggle(sk.k, m.id)} />
                        <span>{m.n}{m.u ? " (" + m.u + ")" : ""}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                <button type="button" style={tbl("#4f46e5", true)} onClick={simpan}>Simpan pengaturan</button>
                <button type="button" style={tbl("#6b7280")} onClick={() => setSb(sembunyiKosong())}>Tampilkan semua untuk pilihan ini</button>
                {kategori && dk[kunci] && <button type="button" style={tbl("#b45309")} onClick={samakanBawaan}>Samakan dengan bawaan jenis</button>}
              </div>
            </>
          )}
          <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>Tambah item baru ke daftar (tampil di semua jenis, bisa dicabut centangnya)</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <input value={nama} placeholder="Nama item" onChange={(ev) => setNama(ev.target.value)} style={{ ...inp, flex: "2 1 160px" }} />
            <input value={satuan} placeholder="satuan" onChange={(ev) => setSatuan(ev.target.value)} style={{ ...inp, flex: "0 1 90px" }} />
            <select value={sek} onChange={(ev) => setSek(ev.target.value as Sek)} style={inp}>
              {SEK_LIST.map((sk) => <option key={sk.k} value={sk.k}>{sk.l}</option>)}
            </select>
            <button type="button" style={tbl("#059669")} onClick={() => { if (nama.trim()) { onTambah(sek, nama, satuan); setNama(""); setSatuan(""); } }}>Tambah</button>
          </div>
        </div>
      )}
    </div>
  );
}

`;

s = s.slice(0, i0) + BARU + s.slice(i1);

s = s.replace(A_KI, () => 'export interface KatCfg { daftar: { k: string; l: string }[]; item: Record<string, Partial<Record<Sek, Baris[]>>>; sembunyi?: Record<string, Record<Sek, string[]>>; }');
s = s.replace(A_KR, () => 'const sembunyi = o && o.sembunyi && typeof o.sembunyi === "object" ? o.sembunyi : {};\n  return { daftar: daftar.length > 0 ? daftar : KAT_BAWAAN.map((x) => ({ ...x })), item, sembunyi };');
s = s.replace(A_HASIL, () => 'const sbKat = kt && katRef.current.sembunyi ? katRef.current.sembunyi[j + "|" + kt] : undefined;\n    const efektif: SembunyiJenis = sbKat ? { ...cfgRef.current, [j]: sbKat } : cfgRef.current;\n    const hasil = terapkanJenis(rek, masterGabung(masterRef.current, katRef.current, kt), efektif, j);');
s = s.replace(A_USE, () => '{admin && <PengaturanJenis master={master} cfg={cfgJenis} kat={katCfg} onSimpan={simpanCfg} onSimpanKat={simpanKat} onTambah={tambahItemMaster} />}');

fs.writeFileSync(file, s);
console.log("OK " + file);
