const fs = require("fs");
const file = "src/App.tsx";
let s = fs.readFileSync(file, "utf8");

const cek = (str, label) => {
  const n = s.split(str).length - 1;
  if (n !== 1) { console.error("GAGAL: " + label + " ditemukan " + n + "x (harus 1x)"); process.exit(1); }
};

const A_TYPE = "bulan: { ym: string; label: string; daftar: any[] }[]";
const A_CALL = "({ym,label:ymLabel(ym),daftar:";
const A_TAB  = "TABUNGAN LEMBUR : {lemburTabTeks(tabungan === undefined ? null : tabungan)}</td>";
const A_X1   = 'setC(rs+1,0,"Kepala Seksi",true); setC(rs+1,9,"Kepala Sub Seksi",true);';
const A_X2   = 'setC(rs+5,0,"( ........................ )"); setC(rs+5,9,"( ........................ )");';
[[A_TYPE,"tipe bulan Preview"],[A_CALL,"data bulan untuk Preview"],[A_TAB,"baris Tabungan Preview"],
 [A_X1,"label tanda tangan Excel"],[A_X2,"garis nama tanda tangan Excel"]].forEach(([a, l]) => cek(a, l));

fs.writeFileSync(file + ".bak180", s);
const ganti = (dari, ke) => { s = s.replace(dari, () => ke); };

// 1. Preview/JPG: data nama kepala ruang dan kepala bidang per bulan
ganti(A_TYPE, "bulan: { ym: string; label: string; daftar: any[]; kepRuang?: string; kepBidang?: string }[]");
ganti(A_CALL, '({ym,label:ymLabel(ym),kepRuang:String(((lemburData[selPeg+"_"+ym]||{}).kepRuang)||""),kepBidang:String(((lemburData[selPeg+"_"+ym]||{}).kepBidang)||""),daftar:');

// 2. Preview/JPG: blok Mengetahui di bawah tabel
ganti(A_TAB, String.raw`TABUNGAN LEMBUR : {lemburTabTeks(tabungan === undefined ? null : tabungan)}</td>
                        </tr>
                        <tr>
                          <td colSpan={13} style={{ border: "none", padding: "18px 8px 8px", background: "#fff" }}>
                            <div style={{ display: "flex", justifyContent: "space-around", gap: 20, textAlign: "center", fontSize: 12, color: "#0f172a" }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 700 }}>Mengetahui,</div>
                                <div>Kepala Ruang</div>
                                <div style={{ height: 56 }} />
                                <div style={{ fontWeight: 800, textDecoration: "underline" }}>{b.kepRuang || "(........................)"}</div>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 700 }}>Mengetahui,</div>
                                <div>Kepala Bidang</div>
                                <div style={{ height: 56 }} />
                                <div style={{ fontWeight: 800, textDecoration: "underline" }}>{b.kepBidang || "(........................)"}</div>
                              </div>
                            </div>
                          </td>`);

// 3. Excel: label dan nama
ganti(A_X1, 'setC(rs+1,0,"Kepala Ruang",true); setC(rs+1,9,"Kepala Bidang",true);');
ganti(A_X2, 'const ketRuangX = String(((lemburData[selPeg+"_"+ym]||{}).kepRuang)||""); const ketBidangX = String(((lemburData[selPeg+"_"+ym]||{}).kepBidang)||""); setC(rs+5,0,ketRuangX?"( "+ketRuangX+" )":"( ........................ )"); setC(rs+5,9,ketBidangX?"( "+ketBidangX+" )":"( ........................ )");');

fs.writeFileSync(file, s);
console.log("OK " + file);
