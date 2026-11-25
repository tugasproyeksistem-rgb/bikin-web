const fs = require("fs");
const F = "src/components/view-rekening.tsx";
let s = fs.readFileSync(F, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
const L = (t) => t.replace(/\n/g, eol);
const hit = (k) => s.split(k).length - 1;
const gagal = (m) => { console.error("GAGAL: " + m + " Tidak ada yang diubah."); process.exit(1); };
if (s.includes("PengaturanJenis")) { console.log("Sudah terpasang, tidak ada yang diubah."); process.exit(0); }

const A1 = "anest: Baris[]; tengah: Baris[]; lain: Baris[]; benang: Baris[]; implant: ItemImp[];";
const A3 = "const masterBawaan = (): Master => ({ id: MASTER_ID, anest: DEF_ANEST, tengah: DEF_TENGAH, lain: DEF_LAIN });";
const A4 = "export function ViewRekening({ ops, showToast, privacyMode, upsertOneToSupa, role }: any) {";
const A5 = "const [master, setMaster] = useState<Master>(masterBawaan());";
const A6 = "/* muat rekening pasien terpilih */";
const A7 = "setDirty(false); setMuat(false);";
const A8 = "/* admin: susunan obat, cairan/alat, dan lain-lain di formulir ini jadi master untuk pasien baru */";
const A9 = "{op && !muat && rek && f && (";
const A10 = '<div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>';
const A11 = '{admin && <button type="button" style={tbl("#b45309")}';
const A12 = '{op && muat && <div style={{ ...kartu, color: "#6b7280" }}>Memuat rekening...</div>}';
const semua = [[A1, "A1 tipe Rek"], [A3, "A3 masterBawaan"], [A4, "A4 ViewRekening"], [A5, "A5 state master"], [A6, "A6 muat rekening"], [A7, "A7 setMuat"], [A8, "A8 komentar master"], [A9, "A9 tampil formulir"], [A10, "A10 toolbar"], [A11, "A11 tombol master"], [A12, "A12 memuat"]];
for (const [k, n] of semua) { const c = hit(k); if (c !== 1) gagal(n + " ditemukan " + c + "x (harus 1x)."); }

/* A1: isian opsional jenis pembiusan */
const R1 = A1 + " jenisBius?: string;";

/* A3: konstanta dan fungsi jenis pembiusan */
const R3 = A3 + L(`

/* ───────── jenis pembiusan ───────── */
export const JENIS_BIUS: { k: string; l: string }[] = [
  { k: "lokal", l: "Lokal Anestesi" }, { k: "general", l: "General Anestesi" }, { k: "regional", l: "Regional Anestesi" },
];
export type SembunyiJenis = Record<string, Record<Sek, string[]>>;
const SEK_LIST: { k: Sek; l: string }[] = [
  { k: "anest", l: "Obat-obat Anaesthesi" }, { k: "tengah", l: "Cairan, set, dan alat" }, { k: "lain", l: "Bahan Habis Pakai" },
];
const sembunyiKosong = (): Record<Sek, string[]> => ({ anest: [], tengah: [], lain: [] });
const sembunyiDari = (c: SembunyiJenis, j: string): Record<Sek, string[]> => {
  const x: any = c && c[j] ? c[j] : {};
  return { anest: Array.isArray(x.anest) ? x.anest : [], tengah: Array.isArray(x.tengah) ? x.tengah : [], lain: Array.isArray(x.lain) ? x.lain : [] };
};
/* susun ulang tiga bagian sesuai jenis pembiusan; baris yang sudah berisi atau buatan sendiri tidak pernah dibuang */
const terapkanJenis = (r: Rek, m: Master, c: SembunyiJenis, j: string): Rek => {
  const sb = sembunyiDari(c, j);
  const susun = (sec: Sek): Baris[] => {
    const tampil = m[sec].filter((x) => !sb[sec].includes(x.id));
    const rows = r[sec];
    const dipakai = new Set<string>();
    const hasil: Baris[] = tampil.map((x) => {
      const ada = rows.find((y) => norm(y.n) === norm(x.n));
      if (ada) { dipakai.add(ada.id); return ada; }
      return salin([x])[0];
    });
    rows.forEach((y) => {
      const terisi = String(y.v || "").trim() !== "" || (y.t === "pilih" && String(y.p || "").trim() !== "");
      const dariMaster = m[sec].some((x) => norm(x.n) === norm(y.n));
      if (!dipakai.has(y.id) && (terisi || !dariMaster)) hasil.push(y);
    });
    return hasil;
  };
  return { ...r, jenisBius: j, anest: susun("anest"), tengah: susun("tengah"), lain: susun("lain") };
};`);

/* A4: kartu pengaturan admin */
const R4 = L(`/* pengaturan admin: item yang tampil untuk tiap jenis pembiusan */
function PengaturanJenis(props: { master: Master; cfg: SembunyiJenis; onSimpan: (c: SembunyiJenis) => void; onTambah: (sec: Sek, nama: string, satuan: string) => void }) {
  const { master, cfg, onSimpan, onTambah } = props;
  const [buka, setBuka] = useState(false);
  const [jenis, setJenis] = useState<string>(JENIS_BIUS[0].k);
  const [draft, setDraft] = useState<SembunyiJenis>(cfg);
  const [nama, setNama] = useState("");
  const [satuan, setSatuan] = useState("");
  const [sek, setSek] = useState<Sek>("lain");
  useEffect(() => { setDraft(cfg); }, [cfg]);
  const sb = sembunyiDari(draft, jenis);
  const toggle = (s: Sek, id: string) => {
    const lama = sb[s];
    setDraft({ ...draft, [jenis]: { ...sb, [s]: lama.includes(id) ? lama.filter((x) => x !== id) : [...lama, id] } });
  };
  return (
    <div style={kartu}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: KEL }}>Pengaturan jenis pembiusan (admin)</div>
        <button type="button" style={tbl("#4f46e5")} onClick={() => setBuka(!buka)}>{buka ? "Tutup" : "Buka"}</button>
      </div>
      {buka && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>Centang item yang tampil untuk jenis pembiusan yang dipilih. Berlaku untuk formulir yang dibuat setelah disimpan; rekening yang sudah tersimpan tidak berubah.</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {JENIS_BIUS.map((j) => (
              <button key={j.k} type="button" style={tbl("#4f46e5", jenis === j.k)} onClick={() => setJenis(j.k)}>{j.l}</button>
            ))}
          </div>
          {SEK_LIST.map((sk) => (
            <div key={sk.k} style={{ marginBottom: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: KEL, marginBottom: 4 }}>{sk.l} ({master[sk.k].filter((m) => !sb[sk.k].includes(m.id)).length}/{master[sk.k].length} tampil)</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 2 }}>
                {master[sk.k].map((m) => (
                  <label key={m.id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, padding: "2px 0" }}>
                    <input type="checkbox" checked={!sb[sk.k].includes(m.id)} onChange={() => toggle(sk.k, m.id)} />
                    <span>{m.n}{m.u ? " (" + m.u + ")" : ""}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            <button type="button" style={tbl("#4f46e5", true)} onClick={() => onSimpan(draft)}>Simpan pengaturan</button>
            <button type="button" style={tbl("#6b7280")} onClick={() => setDraft({ ...draft, [jenis]: sembunyiKosong() })}>Tampilkan semua untuk jenis ini</button>
          </div>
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

`) + A4;

/* A5: state tambahan */
const R5 = A5 + L(`
  const [tersimpan, setTersimpan] = useState(false);
  const [cfgJenis, setCfgJenis] = useState<SembunyiJenis>({});
  const cfgRef = useRef<SembunyiJenis>({});`);

/* A6: muat pengaturan jenis pembiusan */
const R6 = L(`/* pengaturan item per jenis pembiusan (1 baris di kamar_bedah_config, key "rekening_jenis_bius") */
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const r: any = await SUPA_CLIENT.from("kamar_bedah_config").select("value").eq("key", "rekening_jenis_bius");
        const v = r?.data?.[0]?.value;
        if (!batal && v) { const o = JSON.parse(v); if (o && typeof o === "object") { cfgRef.current = o; setCfgJenis(o); } }
      } catch { /* tanpa koneksi: semua item tampil */ }
    })();
    return () => { batal = true; };
  }, []);

  `) + A6;

/* A7: tandai rekening sudah pernah tersimpan */
const R7 = A7 + " setTersimpan(!!data);";

/* A8: fungsi pilih jenis, simpan pengaturan, tambah item */
const R8 = L(`const pilihJenis = (j: string) => {
    if (!rek) return;
    setRek(terapkanJenis(rek, masterRef.current, cfgRef.current, j));
    setDirty(true);
  };
  const simpanCfg = async (c: SembunyiJenis) => {
    cfgRef.current = c; setCfgJenis(c);
    const r: any = await SUPA_CLIENT.from("kamar_bedah_config").upsert({ key: "rekening_jenis_bius", value: JSON.stringify(c), updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (r && r.error) showToast("Gagal menyimpan pengaturan: " + (r.error.message || "error"), C.d);
    else showToast("Pengaturan jenis pembiusan disimpan");
  };
  const tambahItemMaster = (sec: Sek, nama: string, satuan: string) => {
    const n = nama.trim();
    if (!admin || !n) return;
    const m = masterRef.current;
    if (m[sec].some((x) => norm(x.n) === norm(n))) { showToast("Item sudah ada di daftar"); return; }
    void simpanMaster({ ...m, [sec]: [...m[sec], { id: idBaru(), n, v: "", u: satuan.trim() }] }, "Item ditambahkan ke daftar");
  };
  `) + A8;

/* A9: layar pilihan jenis, lalu formulir hanya setelah jenis dipilih (atau rekening lama) */
const R9 = L(`{op && !muat && rek && f && !rek.jenisBius && !tersimpan && (
        <div style={kartu}>
          <div style={{ fontWeight: 800, fontSize: 16, color: KEL, marginBottom: 10 }}>Pilih jenis pembiusan</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {JENIS_BIUS.map((j) => (
              <button key={j.k} type="button" style={{ ...tbl("#4f46e5", true), padding: "14px 20px", fontSize: 15 }} onClick={() => pilihJenis(j.k)}>{j.l}</button>
            ))}
          </div>
        </div>
      )}
      `) + "{op && !muat && rek && f && (rek.jenisBius || tersimpan) && (";

/* A10: kolom jenis pembiusan di dalam formulir */
const R10 = L(`<div style={{ marginBottom: 10 }}>
            <div style={label}>Jenis pembiusan</div>
            <select value={rek.jenisBius || ""} style={{ ...inp, width: "100%" }} onChange={(ev) => {
              const v = ev.target.value;
              if (!v || v === rek.jenisBius) return;
              if (rek.jenisBius && !window.confirm("Ganti jenis pembiusan? Baris yang sudah berisi tetap dipertahankan, baris kosong menyesuaikan jenis baru.")) return;
              pilihJenis(v);
            }}>
              <option value="">- belum dipilih -</option>
              {JENIS_BIUS.map((j) => <option key={j.k} value={j.k}>{j.l}</option>)}
            </select>
          </div>
          `) + A10;

/* A11: sembunyikan tombol master untuk formulir berjenis */
const R11 = '{admin && !rek.jenisBius && <button type="button" style={tbl("#b45309")}';

/* A12: kartu pengaturan admin */
const R12 = L(`{admin && <PengaturanJenis master={master} cfg={cfgJenis} onSimpan={simpanCfg} onTambah={tambahItemMaster} />}
      `) + A12;

fs.copyFileSync(F, F + ".bak153");
const ganti = (a, b) => { s = s.split(a).join(b); };
ganti(A1, R1); ganti(A3, R3); ganti(A4, R4); ganti(A5, R5); ganti(A6, R6); ganti(A7, R7);
ganti(A8, R8); ganti(A9, R9); ganti(A10, R10); ganti(A11, R11); ganti(A12, R12);
fs.writeFileSync(F, s);
console.log("patch153 selesai. Cadangan: " + F + ".bak153");
