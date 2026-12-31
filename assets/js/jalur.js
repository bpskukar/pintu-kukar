/* =====================================================================
   PINTU Kukar — Jalur Bukti (sub-menu Satu Bukti)
   Dua cara baca:
   1. Daftar dokumen (bawaan): pilih dokumen, langsung terlihat semua butir yang memakainya.
   2. Peta jalur: peta gaya KRL (satu jalur = satu dokumen, satu stasiun = satu butir).
   Data statis: assets/data/jalur-bukti.json, disusun dari instrumen ZI (LKE 6403),
   checklist PEKPPP, kuesioner monev KIP (PPID), dan kriteria SAKIP.
   ===================================================================== */
(function () {
  "use strict";
  var EVS = ["ZI", "PEKPPP", "PPID", "SAKIP"];
  var EVC = { ZI: "var(--jb-zi)", PEKPPP: "var(--jb-pk)", PPID: "var(--jb-dd)", SAKIP: "var(--jb-sk)" };
  var EVH = { ZI: "Z", PEKPPP: "P", PPID: "D", SAKIP: "S" };
  var EVF = { ZI: "Zona Integritas", PEKPPP: "Pelayanan publik", PPID: "Keterbukaan informasi", SAKIP: "Akuntabilitas kinerja" };
  var TC = { Y: "var(--jb-y)", C: "var(--jb-c)", M: "var(--jb-m)" };
  var TN = { Y: "Yakin", C: "Perlu dicek", M: "Perlu koreksi manual" };
  var TA = { Y: "dokumen yang sama diminta di butir ini", C: "dokumen sama, tetapi beda tahun, format, atau cakupan", M: "hanya mirip topik; PIC yang memutuskan" };
  var RANK = { Y: 3, C: 2, M: 1 };
  var ROM = ["i", "ii", "iii", "iv", "v", "vi", "vii"];
  var TEMA = { "Akuntabilitas": "Akuntabilitas kinerja", "SDM": "Sumber daya manusia", "Pelayanan": "Pelayanan publik", "Keterbukaan": "Keterbukaan informasi (PPID)", "Pengawasan": "Pengawasan", "Tatalaksana": "Tata laksana & TI", "Manajemen Perubahan": "Manajemen perubahan" };
  var URUT_TEMA = ["Akuntabilitas", "SDM", "Pelayanan", "Keterbukaan", "Pengawasan", "Tatalaksana", "Manajemen Perubahan"];
  var TABPPID = { B: "Informasi berkala", S: "Informasi setiap saat", L: "Pelayanan informasi", P: "Sarana prasarana", D: "Digitalisasi, medsos", K: "Komitmen" };
  var VIEWS = [["ZI", "ZI"], ["PEKPPP", "PEKPPP"], ["PPID", "PPID"], ["SAKIP", "SAKIP"], ["LINTAS", '<span>Lintas<span class="jb-lbr"> kegiatan</span></span>']];

  var D = null, J = {}, SL = {}, SEV = {}, muat = false, galat = "", antre = [];
  var S = { mode: "dok", dok: null, butir: null, ev: "", cari: "", view: "ZI", lt: "kota", sel: null, prev: null, q: "", filt: { Y: true, C: true, M: true } };
  var OPS = { data: "assets/data/jalur-bukti.json", hash: "#/evaluasi/jalur" };
  var SB = null;   /* sambungan ke Satu Bukti: { siap(), tahun(), status(awalan, kode) -> {st, url}, pasang(idDokumen) } */
  var STN = { belum: "Belum ada bukti", folder: "Lewat folder", rinci: "Ada bukti" }, AWAL = { ZI: "zi", PEKPPP: "pekppp", PPID: "ppid", SAKIP: "sakip" };
  /* kode yang ditampilkan sama persis dengan di Satu Bukti: kriteria SAKIP ditulis 1.b.3 */
  function kd(k) { return String(k).replace(/^(\d)([abc])(\d)/, "$1.$2.$3").replace("-", "–"); }
  function kodeSB(sid) { var v = D.stasiun[sid]; return v.kode === "R5.LHKPN" ? ["R5.4", "R5.5"] : v.rincian ? v.rincian.map(function (r) { return r.kode; }) : v.kriteria && v.ev === "SAKIP" ? v.kriteria.map(function (k) { return k.no; }) : [v.kode]; }
  /* butir yang benar-benar tersambung di satu hubungan. s.beda = pengecualian per rincian atau per nomor bukti:
     null = tidak memakai dokumen ini, [tingkat, alasan] = tingkatnya lain dari hubungan induknya. */
  function isiStop(s) {
    var v = D.stasiun[s.st], bd = s.beda || {}, ks = kodeSB(s.st);
    if (ks.length < 2) return [{ k: ks[0], tk: s.tk }];
    return ks.filter(function (k) { return bd[k] !== null; }).map(function (k) { return { k: k, tk: bd[k] ? bd[k][0] : s.tk }; });
  }
  /* B2.1, B2.2, B2.3, B2.10 -> "B2.1–B2.3, B2.10" */
  function rentang(sid, list) {
    var ks = kodeSB(sid), o = [], a = null, z = null;
    ks.concat("").forEach(function (k) { if (k && list.indexOf(k) >= 0) { if (!a) a = k; z = k; return; } if (a) { o.push(a === z ? kd(a) : kd(a) + "–" + kd(z)); a = null; } });
    return o.join(", ");
  }
  function statusSB(sid, kode) {
    if (!SB || !SB.siap()) return null;
    var r = { n: 0, ada: 0, st: "belum", url: "" }, rinci = 0;
    (kode || kodeSB(sid)).forEach(function (k) { var s = SB.status(AWAL[D.stasiun[sid].ev], k); if (!s) return; r.n++; if (!r.url || (r.stUrl !== "belum" && s.st === "belum")) { r.url = s.url; r.stUrl = s.st; } if (s.st !== "belum") r.ada++; if (s.st === "rinci") rinci++; });
    if (!r.n) return null;
    r.st = r.ada < r.n ? "belum" : rinci ? "rinci" : "folder"; r.t = r.n > 1 && r.ada && r.ada < r.n ? r.ada + " dari " + r.n + " ada bukti" : STN[r.st];
    return r;
  }
  var vb = { x: 0, y: 0, w: 100, h: 100 };
  var root = null, ro = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function q1(sel) { return root ? root.querySelector(sel) : null; }
  function qa(sel) { return root ? Array.prototype.slice.call(root.querySelectorAll(sel)) : []; }
  function each(list, f) { Array.prototype.slice.call(list).forEach(f); }
  function short(s, n) { s = String(s || "").replace(/\s+/g, " "); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  var CW = { ".": 2.7, "–": 6.2, " ": 3 };
  function tw(t, sz) { var w = 0; for (var i = 0; i < t.length; i++) { var ch = t[i]; w += CW[ch] != null ? CW[ch] : /\d/.test(ch) ? 6.1 : /[A-Z]/.test(ch) ? 6.9 : 5.7; } return w * (sz || 12) / 12; }
  function onView(lid, v) { return J[lid].stops.filter(function (s) { return D.stasiun[s.st].ev === v; }).length >= 2; }
  function kotaAktif() { return S.view === "LINTAS" && S.lt === "kota"; }
  function kunciPeta() { return S.view === "LINTAS" ? "KOTA" : S.view; }
  function distrikDari(sid) { var v = D.stasiun[sid]; if (!v) return ""; if (v.ev === "ZI") return "ZI:" + v.area; if (v.ev === "PEKPPP") return "PEKPPP:" + String(v.kode).split(".")[0]; return v.ev + ":" + String(v.kode).charAt(0); }
  function hashPeta() { return "peta/" + S.view.toLowerCase() + (S.view === "LINTAS" && S.lt === "tabel" ? "/tabel" : ""); }
  function sempit() { return window.matchMedia && window.matchMedia("(max-width: 900px)").matches; }
  var subTerakhir = null;
  function setHash(sub) { subTerakhir = sub || ""; if (history.replaceState) history.replaceState(null, "", OPS.hash + (sub ? "/" + sub : "")); }
  function subDariHash(def) { var h = location.hash || ""; if (OPS.hash && h.indexOf(OPS.hash) === 0) { try { return decodeURIComponent(h.slice(OPS.hash.length).replace(/^\//, "")); } catch (e) { return ""; } } return def || ""; }

  /* ---------- nama butir yang mudah dibaca ---------- */
  function kodeTampil(sid) {
    var v = D.stasiun[sid], k = v.kode;
    if (v.ev === "ZI") return k === "R5.LHKPN" ? "R5.4 dan R5.5 (Reform)" : k + (k[0] === "R" ? " (Reform)" : " (Pemenuhan)");
    if (v.ev === "SAKIP") return "Kriteria " + kd(k);
    if (v.ev === "PEKPPP") return "Indikator " + k;
    return kd(k) + (TABPPID[v.tab] ? " (" + TABPPID[v.tab] + ")" : "");
  }
  function judulButir(sid) {
    var v = D.stasiun[sid];
    if (v.ev === "PPID" && v.induk && !v.rincian) {
      var ind = v.induk.replace(/^Apakah badan publik\s+/i, "").replace(/\s*:\s*$/, "");
      return ind.charAt(0).toUpperCase() + ind.slice(1) + " → " + v.judul;
    }
    if (v.ev === "PPID") return v.judul.replace(/^Apakah badan publik\s+/i, function () { return ""; }).replace(/^./, function (c) { return c.toUpperCase(); });
    return v.judul;
  }
  function diminta(s) {
    var v = D.stasiun[s.st];
    if (s.slot && s.slot.length) return s.slot.map(function (i) { return (v.ev === "ZI" ? "(" + ROM[i - 1] + ") " : "") + esc(v.bukti[i - 1]); }).join("<br>");
    if (v.ev === "SAKIP") return "Data dukung: " + esc(v.bukti.join("; "));
    if (v.ev === "PEKPPP" && v.bukti.length) return esc(v.bukti.join("; "));
    return "";
  }
  function namaKunci(s, k) { var v = D.stasiun[s.st]; return kodeSB(s.st).length > 1 ? kd(k) : v.ev === "ZI" ? "bukti (" + ROM[k - 1] + ")" : "sub-bukti " + k; }
  /* rincian mana saja yang tersambung, lalu bagian yang tingkatnya berbeda */
  function rinciStop(s) {
    var v = D.stasiun[s.st], ks = kodeSB(s.st), bd = s.beda || {}, h = "";
    if (ks.length > 1) {
      var pas = isiStop(s).filter(function (x) { return !bd[x.k]; }).map(function (x) { return x.k; }), teks = {};
      (v.rincian || v.kriteria || []).forEach(function (r) { teks[r.kode || r.no] = r.teks; });
      if (pas.length) h += '<p class="jb-diminta"><span>Butirnya</span>' + (pas.length < 4 && v.rincian ? pas.map(function (k) { return "<b>" + esc(kd(k)) + "</b> " + esc(short(teks[k], 120)); }).join("<br>") : esc(rentang(s.st, pas)) + " (" + pas.length + " butir)") + "</p>";
    }
    var grup = {}, urut = [];
    Object.keys(bd).forEach(function (k) { if (!bd[k]) return; var a = bd[k].join("|"); if (!grup[a]) { grup[a] = { k: [], x: bd[k] }; urut.push(a); } grup[a].k.push(k); });
    return h + urut.map(function (a) { var x = grup[a]; return '<p class="jb-beda"><span class="jb-label-tk" style="--t:' + TC[x.x[0]] + '">' + TN[x.x[0]] + "</span> <b>" + esc(x.k.map(function (k) { return namaKunci(s, k); }).join(", ").replace(/, bukti /g, ", ")) + "</b>: " + esc(x.x[1]) + "</p>"; }).join("");
  }
  function bukti(s) {
    var o = [];
    if (s.folder) o.push('<span class="jb-bukti" title="' + esc(s.folder.join(" | ")) + '">Sudah ada di folder Kukar: ' + esc(short(s.folder[0], 70)) + (s.folder.length > 1 ? " (+" + (s.folder.length - 1) + ")" : "") + "</span>");
    if (s.linkSama) o.push('<span class="jb-bukti">Isian PPID Kukar memakai tautan yang sama</span>');
    return o.join(" ");
  }
  function pilEv(e, n) { return '<span class="jb-pil" style="--c:' + EVC[e] + '"><i></i>' + e + (n != null ? " <b>" + n + "</b>" : "") + "</span>"; }
  /* satu stasiun bisa memuat beberapa butir (mis. SAKIP 3.b.1-8), jadi yang dihitung butirnya, sama seperti di Satu Bukti.
     Butir "perlu koreksi manual" tidak ikut dihitung sebagai pemakai, kecuali diminta (semua). */
  function hitungButir(j) {
    if (j._n) return j._n;
    var n = { tk: { Y: 0, C: 0, M: 0 }, ev: {}, mirip: {}, daftar: [], jml: 0 }, lihat = {};
    ["Y", "C", "M"].forEach(function (tk) {
      j.stops.forEach(function (s) {
        var e = D.stasiun[s.st].ev;
        isiStop(s).forEach(function (x) {
          if (x.tk !== tk || lihat[e + x.k]) return;
          lihat[e + x.k] = 1; n.tk[tk]++;
          if (tk === "M") n.mirip[e] = (n.mirip[e] || 0) + 1;
          else { n.ev[e] = (n.ev[e] || 0) + 1; n.jml++; n.daftar.push([e, x.k]); }
        });
      });
    });
    return (j._n = n);
  }
  function jmlZona(j, e) { var n = hitungButir(j), a = n.ev[e] || 0, m = n.mirip[e] || 0; return (a ? a + " butir" : "") + (m ? (a ? " + " : "") + m + " perlu koreksi manual" : ""); }
  function hitungEv(j) { return hitungButir(j).ev; }
  function hitungTk(j) { return hitungButir(j).tk; }
  function jml(j) { return hitungButir(j).jml; }

  /* ---------- data ---------- */
  function siapkan(d) {
    D = d;
    D.jalur.forEach(function (j, i) { j.i = i; J[j.id] = j; j.stops.forEach(function (s) { (SL[s.st] = SL[s.st] || []).push(j.id); }); });
    /* kegiatan pemakai dan status lintas dihitung dari hubungan yang yakin atau perlu dicek saja */
    D.jalur.forEach(function (j) { var h = hitungEv(j); j.ev = EVS.filter(function (e) { return h[e]; }); j.lintas = j.ev.length > 1; });
    Object.keys(SL).forEach(function (sid) { var set = {}; SL[sid].forEach(function (l) { if (J[l].stops.some(function (x) { return x.st === sid && x.tk !== "M"; })) J[l].ev.forEach(function (e) { set[e] = 1; }); }); SEV[sid] = Object.keys(set); });
    D.jalur.forEach(function (j) {
      j.cari = (j.nama + " " + j.label + " " + (j.alias || "") + " " + j.ket).toLowerCase();
      j.cariButir = j.stops.map(function (s) { var v = D.stasiun[s.st]; return { st: s.st, t: (v.ev + " " + kodeSB(s.st).join(" ") + " " + v.kode + " " + kodeTampil(s.st) + " " + (v.ev === "ZI" ? (v.kode[0] === "R" ? "reform " : "pemenuhan ") + v.kode.slice(1) : v.ev === "SAKIP" ? kodeSB(s.st).map(kd).join(" ") : "") + " " + v.judul + " " + (v.bukti || []).join(" ")).toLowerCase() }; });
    });
  }
  function ambil(versi, lanjut) {
    if (D) { lanjut(); return; }
    antre.push(lanjut);
    if (muat) return;
    muat = true; galat = "";
    fetch(OPS.data + "?v=" + encodeURIComponent(versi || "1")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { siapkan(d); muat = false; var a = antre; antre = []; a.forEach(function (f) { f(); }); })
      .catch(function () { muat = false; galat = "Data jalur bukti gagal dimuat. Periksa koneksi lalu coba lagi."; var a = antre; antre = []; a.forEach(function (f) { f(); }); });
  }

  /* ---------- kerangka halaman ---------- */
  function kerangka() {
    var lintas = D.jalur.filter(function (j) { return j.lintas; }).length, banyak = D.jalur.filter(function (j) { return jml(j) > 1; }).length;
    var tabs = VIEWS.map(function (v) {
      var dot = v[0] === "LINTAS" ? "" : '<span class="jb-evdot" style="background:' + EVC[v[0]] + '"></span>';
      return '<button type="button" role="tab" data-jb-v="' + v[0] + '" aria-selected="false">' + dot + v[1] + "</button>";
    }).join("");
    return '<div class="jb">' +
      '<div class="jb-atas"><p class="jb-lede"><b>' + banyak + " dokumen</b> bisa dipakai di lebih dari satu butir, " + lintas + " di antaranya lintas kegiatan. Cukup disiapkan sekali, lalu dipasang di semua butirnya.</p>" +
      '<div class="jb-mode" role="tablist" aria-label="Cara melihat"><button type="button" role="tab" data-jb-mode="dok">Daftar dokumen</button><button type="button" role="tab" data-jb-mode="peta">Peta jalur</button></div></div>' +
      '<div class="jb-arti">' + ["Y", "C", "M"].map(function (k) { return '<span><i style="background:' + TC[k] + '"></i><b>' + TN[k] + "</b> " + TA[k] + "</span>"; }).join("") + "</div>" +
      /* --- mode daftar dokumen --- */
      '<section class="jb-dok" id="jb-dok">' +
      '<div class="jb-dok-alat"><label class="jb-cari-besar"><span class="jb-cari-ikon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></span>' +
      '<input id="jb-cari" type="search" autocomplete="off" placeholder="Cari dokumen atau butir, mis. SKP, penghargaan, LAKIN, 4.2.d" aria-label="Cari dokumen atau butir" value="' + esc(S.cari) + '"></label>' +
      '<div class="jb-saring" role="group" aria-label="Saring kegiatan"><button type="button" data-jb-ev="">Semua</button>' + EVS.map(function (e) { return '<button type="button" data-jb-ev="' + e + '"><span class="jb-evdot" style="background:' + EVC[e] + '"></span>' + e + "</button>"; }).join("") + "</div></div>" +
      '<div class="jb-dok-grid" id="jb-dok-grid"><nav class="jb-daftar" id="jb-daftar" aria-label="Daftar dokumen"></nav><article class="jb-detail" id="jb-detail" aria-live="polite"></article></div></section>' +
      /* --- mode peta --- */
      '<section class="jb-petamode" id="jb-petamode" hidden>' +
      '<div class="jb-tabs" role="tablist" aria-label="Pilih peta">' + tabs + "</div>" +
      '<div class="jb-tools"><div class="jb-lt" role="group" aria-label="Bentuk peta lintas kegiatan" hidden><button type="button" data-jb-lt="kota">Peta antarkota</button><button type="button" data-jb-lt="tabel">Tabel dokumen</button></div>' + ["Y", "C", "M"].map(function (k) { return '<button type="button" class="jb-chip" data-jb-f="' + k + '" aria-pressed="' + S.filt[k] + '"><i style="background:' + TC[k] + '"></i>' + TN[k] + "</button>"; }).join("") +
      '<input class="jb-cari" id="jb-q" type="search" placeholder="Cari di peta, mis. LAKIN atau 4.2.d" aria-label="Cari di peta" value="' + esc(S.q) + '">' +
      '<div class="jb-zoom"><button type="button" data-jb-z="-1" aria-label="Perkecil">−</button><button type="button" data-jb-z="1" aria-label="Perbesar">+</button><button type="button" data-jb-z="0" aria-label="Pas layar">⤢</button></div></div>' +
      '<div class="jb-kerja"><div class="jb-wadah"><div class="jb-peta" id="jb-peta"><svg id="jb-svg" aria-label="Peta jalur bukti dukung"></svg></div><div class="jb-strip" id="jb-strip" hidden></div><div class="jb-legenda" id="jb-legenda"></div><div class="jb-rute-atas" id="jb-rute-atas" hidden></div><div class="jb-tip" id="jb-tip" hidden></div></div>' +
      '<aside class="jb-panel" id="jb-panel" aria-live="polite"></aside></div></section>' +
      '<details class="jb-catatan"><summary>Dari mana datanya, dan apa batasannya</summary><div class="jb-catatan-isi">' +
      "<div><h3>Sumber</h3><ul><li><b>ZI</b>: LKE 6403 (kolom bukti dukung dan daftar berkas di folder tiap butir).</li><li><b>PEKPPP</b>: checklist instrumen dari BPS Provinsi (31 indikator beserta sub-bukti).</li><li><b>PPID</b>: kuesioner monev keterbukaan informasi beserta isian dan tautan Kukar.</li><li><b>SAKIP</b>: kriteria PermenPANRB 88/2021 dengan data dukung per kriteria dari pedoman evaluasi AKIP Kemendikbudristek (2022), ditambah isi folder pemantauan kinerja triwulanan Kukar.</li></ul></div>" +
      "<div><h3>Batasan</h3><ul><li>Nomor kriteria SAKIP di LKE Inspektorat BPS bisa berbeda; cocokkan lewat judul kriteria.</li><li>“Sudah ada di folder Kukar” berarti berkas bernama sama ditemukan di folder bukti untuk butir-butir itu. Isinya tetap perlu dicek.</li><li>Butir <b>perlu koreksi manual</b> tidak ikut dihitung dan tidak pernah disarankan otomatis di Satu Bukti.</li><li>Tingkat keyakinan disusun dari teks permintaan tiap butir. Diterima atau tidaknya bukti tetap keputusan evaluator.</li><li>Disusun " + esc(D.meta && D.meta.dibuat ? tglIndo(D.meta.dibuat) : "") + (D.meta && D.meta.diperiksa ? ", diperiksa ulang butir demi butir " + tglIndo(D.meta.diperiksa) : "") + ".</li></ul></div></div></details></div>";
  }
  function tglIndo(iso) { var b = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]; var p = String(iso).split("-"); return p.length === 3 ? (+p[2]) + " " + b[+p[1] - 1] + " " + p[0] : iso; }

  function pasangAcara() {
    each(qa(".jb-mode button"), function (b) { b.onclick = function () { gantiMode(b.getAttribute("data-jb-mode"), true); }; });
    q1("#jb-cari").oninput = function (e) { S.cari = e.target.value.trim().toLowerCase(); daftar(); };
    each(qa(".jb-saring button"), function (b) { b.onclick = function () { S.ev = b.getAttribute("data-jb-ev"); daftar(); }; });
    q1("#jb-daftar").onclick = function (e) { var b = e.target.closest("[data-d]"); if (b) bukaDok(b.getAttribute("data-d"), true); };
    q1("#jb-detail").onclick = function (e) {
      var ps = e.target.closest("[data-pasang]"); if (ps) { if (SB) SB.pasang(ps.getAttribute("data-pasang")); return; }
      var t = e.target.closest("[data-d],[data-b],[data-kembali]"); if (!t) return;
      if (t.hasAttribute("data-kembali")) { if (S.butir) { S.butir = null; detail(); setHash(S.dok ? "dok/" + S.dok : ""); gulirDetail(); } else { S.dok = null; q1("#jb-dok-grid").classList.remove("buka"); setHash(""); daftar(); } return; }
      if (t.getAttribute("data-b")) { S.butir = t.getAttribute("data-b"); detail(); setHash("butir/" + S.butir); gulirDetail(); return; }
      bukaDok(t.getAttribute("data-d"), true);
    };
    q1(".jb-tabs").onclick = function (e) { var b = e.target.closest("button"); if (b) pilihView(b.getAttribute("data-jb-v"), true); };
    q1("#jb-rute-atas").onclick = function (e) { if (e.target.closest("[data-rute-kembali]")) { S.sel = null; S.prev = null; paint(); panel(); } };
    q1(".jb-lt").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; S.lt = b.getAttribute("data-jb-lt"); S.sel = null; S.prev = null; pilihView("LINTAS", true); };
    each(qa(".jb-chip"), function (b) { b.onclick = function () { var k = b.getAttribute("data-jb-f"); S.filt[k] = !S.filt[k]; b.setAttribute("aria-pressed", S.filt[k]); paint(); }; });
    q1("#jb-q").oninput = function (e) { S.q = e.target.value.trim().toLowerCase(); S.sel = null; paint(); panel(); };
    q1(".jb-zoom").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; var z = +b.getAttribute("data-jb-z"); if (z === 0) fit(); else zoomAt(z > 0 ? 1.35 : 1 / 1.35); };
    q1("#jb-panel").onclick = function (e) {
      var t = e.target.closest("[data-d],[data-b],[data-kembali],[data-k],[data-g],[data-p],[data-kota]"); if (!t) return;
      if (t.hasAttribute("data-kembali")) { S.sel = S.prev || null; S.prev = null; paint(); panel(); return; }
      if (t.getAttribute("data-b")) {
        var rid = ruteId(), bb = t.getAttribute("data-b");
        if (rid && J[rid].stops.some(function (s) { return s.st === bb; })) { S.prev = { t: "l", id: rid }; S.sel = { t: "s", id: bb }; paint(); panel(); return; }
        bukaStasiun(bb); return;
      }
      if (t.getAttribute("data-kota")) { S.sel = null; S.prev = null; pilihView(t.getAttribute("data-kota"), true); return; }
      var baru = t.getAttribute("data-k") ? { t: "k", id: t.getAttribute("data-k") } : t.getAttribute("data-g") ? { t: "g", id: t.getAttribute("data-g") } :
        t.getAttribute("data-p") ? { t: "p", id: t.getAttribute("data-p") } : { t: "l", id: t.getAttribute("data-d") };
      S.prev = S.sel && S.sel.t !== "l" ? S.sel : (baru.t === "l" ? S.prev : null);
      S.sel = baru; paint(); panel();
    };
    setupPan();
    if (ro) ro.disconnect();
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!root || !document.body.contains(root)) { ro.disconnect(); return; } if (S.mode !== "peta") return; if (S.view === "LINTAS" && S.lt !== "kota") drawStrip(); else if (digambar.indexOf("rute:") === 0) { digambar = ""; paint(); } else fit(); }); ro.observe(q1(".jb-wadah")); }
  }
  function gantiMode(m, ubahHash) {
    S.mode = m;
    each(qa(".jb-mode button"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-jb-mode") === m ? "true" : "false"); });
    q1("#jb-dok").hidden = m !== "dok"; q1("#jb-petamode").hidden = m !== "peta";
    if (m === "peta") { pilihView(S.view, false); if (ubahHash) setHash(hashPeta()); }
    else { daftar(); if (ubahHash) setHash(S.dok ? "dok/" + S.dok : ""); }
  }

  /* =================== MODE DAFTAR DOKUMEN =================== */
  function cocok(j) {
    if (S.ev && j.ev.indexOf(S.ev) < 0) return null;
    if (!S.cari) return { butir: [] };
    var kata = S.cari.split(/\s+/).filter(Boolean);
    var namaCocok = kata.every(function (k) { return j.cari.indexOf(k) >= 0; });
    var bt = j.cariButir.filter(function (b) { return kata.every(function (k) { return b.t.indexOf(k) >= 0 || j.cari.indexOf(k) >= 0; }) && kata.some(function (k) { return b.t.indexOf(k) >= 0; }); });
    if (!namaCocok && !bt.length) return null;
    return { nama: namaCocok, butir: namaCocok ? [] : bt.map(function (b) { return b.st; }) };
  }
  function daftar() {
    each(qa(".jb-saring button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-jb-ev") === S.ev ? "true" : "false"); });
    var grup = {}, total = 0, pertama = null, urut = URUT_TEMA, judulGrup = TEMA;
    D.jalur.forEach(function (j) {
      var c = cocok(j); if (!c) return; total++;
      /* saat mencari: dokumen yang namanya cocok didahulukan, baru dokumen yang hanya disebut di teks butir */
      var g = S.cari ? (c.nama ? "nama" : "butir") : j.tema;
      (grup[g] = grup[g] || []).push({ j: j, c: c });
    });
    if (S.cari) { urut = ["nama", "butir"]; judulGrup = { nama: "Dokumen yang cocok", butir: "Kata itu juga muncul di butir dokumen lain" }; }
    var sendiri = S.cari && !total ? butirSendiri() : "";
    var h = sendiri || '<p class="jb-jumlah">' + (total ? total + " dokumen" + (S.cari || S.ev ? " cocok" : "") : "Tidak ada dokumen yang cocok. Coba kata lain, misalnya <i>laporan</i> atau <i>SK</i>.") + "</p>";
    urut.forEach(function (t) {
      var g = grup[t]; if (!g) return;
      g.sort(function (a, b) { return jml(b.j) - jml(a.j); });
      h += '<div class="jb-grup"><h3>' + esc(judulGrup[t] || t) + " <span>" + g.length + "</span></h3>";
      g.forEach(function (x) {
        var j = x.j, he = hitungEv(j); if (!pertama) pertama = j.id;
        var cocokButir = x.c.butir.length ? '<span class="jb-cocok">Cocok: ' + x.c.butir.slice(0, 3).map(function (s) { return esc(D.stasiun[s].ev + " " + kd(D.stasiun[s].kode)); }).join(", ") + (x.c.butir.length > 3 ? " +" + (x.c.butir.length - 3) : "") + "</span>" : "";
        h += '<button type="button" class="jb-dokitem" data-d="' + j.id + '"' + (S.dok === j.id ? ' aria-current="true"' : "") + '><span class="jb-dokitem-nama">' + esc(j.nama) + "</span>" +
          '<span class="jb-dokitem-meta">' + EVS.filter(function (e) { return he[e]; }).map(function (e) { return pilEv(e, he[e]); }).join("") + "</span>" + cocokButir + "</button>";
      });
      h += "</div>";
    });
    q1("#jb-daftar").innerHTML = h;
    if (!S.dok && !sempit() && pertama) { S.dok = pertama; }
    if (S.dok && !cocok(J[S.dok]) && pertama && !sempit()) S.dok = pertama;
    each(qa("#jb-daftar [data-d]"), function (b) { if (b.getAttribute("data-d") === S.dok) b.setAttribute("aria-current", "true"); });
    detail();
  }
  /* butir yang dicari ada di instrumen, tetapi dokumennya memang tidak dipakai di butir lain */
  function butirSendiri() {
    var q = S.cari.replace(/^(zi|pekppp|ppid|sakip)\s+/, ""), hasil = [];
    (window.PINTU_EVALUASI || []).forEach(function (e) { (e.kelompok || []).forEach(function (k) { k.butir.forEach(function (b) { var c = b.kode.toLowerCase(); if (c === q || kd(c) === q || c.replace(/^[pr]/, "") === q || (q.length > 3 && (b.judul + " " + (b.syarat || []).join(" ")).toLowerCase().indexOf(q) >= 0)) hasil.push([e, b]); }); }); });
    if (!hasil.length) return "";
    return '<p class="jb-jumlah">Tidak ada dokumen bersama untuk pencarian ini. ' + 'Butir ini berdiri sendiri, jadi buktinya dipasang langsung di Satu Bukti:</p><div class="jb-daftar-dok">' + hasil.slice(0, 6).map(function (x) {
      var st = SB && SB.siap() ? SB.status(x[0].id.slice(0, -4), x[1].kode) : null, u = st ? st.url : "#/evaluasi";
      return '<a class="jb-dokitem" href="' + u + '"><span class="jb-dokitem-nama">' + esc(x[0].singkat + " " + kd(x[1].kode)) + '</span><span class="jb-alasan">' + esc(short(x[1].judul, 130)) + "</span></a>";
    }).join("") + "</div>";
  }
  function bukaDok(id, ubahHash) {
    S.dok = id; S.butir = null;
    each(qa("#jb-daftar [data-d]"), function (b) { if (b.getAttribute("data-d") === id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    q1("#jb-dok-grid").classList.add("buka");
    detail();
    if (ubahHash) setHash("dok/" + id);
    gulirDetail();
  }
  function gulirDetail() {
    var d = q1("#jb-detail"); if (!d) return;
    d.scrollTop = 0;
    var r = d.getBoundingClientRect();
    if (sempit() || r.top < 0) d.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function detail() {
    var el = q1("#jb-detail");
    if (S.butir) { el.innerHTML = halamanButir(S.butir, true); return; }
    if (!S.dok) { el.innerHTML = '<div class="jb-kosong"><p>Pilih dokumen di daftar untuk melihat butir mana saja yang memakainya.</p></div>'; return; }
    el.innerHTML = halamanDok(J[S.dok], true);
  }
  /* rute dokumen: daftar butir gaya papan stasiun, dikelompokkan per kegiatan */
  function halamanDok(j, kembali) {
    var he = hitungEv(j), n = hitungTk(j);
    var h = (kembali ? '<button type="button" class="jb-kembali jb-hp" data-kembali>← Semua dokumen</button>' : "") +
      '<p class="jb-tema">' + esc(TEMA[j.tema] || j.tema) + "</p><h2>" + esc(j.nama) + '</h2><p class="jb-ket">' + esc(j.ket) + "</p>" +
      '<div class="jb-ringkasan"><div class="jb-angka"><strong>' + jml(j) + "</strong><span>butir bisa memakai dokumen ini</span></div>" +
      '<div class="jb-ringkasan-kanan"><div class="jb-pils">' + EVS.filter(function (e) { return he[e]; }).map(function (e) { return pilEv(e, he[e]); }).join("") + "</div>" +
      '<div class="jb-tk">' + ["Y", "C", "M"].filter(function (k) { return n[k]; }).map(function (k) { return '<span><i style="background:' + TC[k] + '"></i>' + n[k] + " " + TN[k].toLowerCase() + "</span>"; }).join("") + "</div></div></div>" +
      '<p class="jb-saran">' + saran(n) + "</p>";
    if (SB) {
      var tot = 0, ada = 0;
      if (SB.siap()) hitungButir(j).daftar.forEach(function (x) { var y = SB.status(AWAL[x[0]], x[1]); if (y) { tot++; if (y.st !== "belum") ada++; } });
      h += '<div class="jb-pasang"><button type="button" class="tombol" data-pasang="' + esc(j.id) + '"' + (SB.siap() ? "" : " disabled") + ">Pasang berkas untuk dokumen ini</button><span>" + (SB.siap() ? "<b>" + ada + " dari " + tot + "</b> butir " + SB.tahun() + " sudah ada buktinya" : "Memuat bukti…") + "</span></div>";
    }
    h += '<ol class="jb-rute">';
    var stops = [];
    EVS.forEach(function (e) { j.stops.forEach(function (s) { if (D.stasiun[s.st].ev === e) stops.push(s); }); });
    var evLama = null;
    stops.forEach(function (s, i) {
      var v = D.stasiun[s.st], nx = stops[i + 1];
      if (v.ev !== evLama) { evLama = v.ev; h += '<li class="jb-zona"><span class="jb-zona-tag" style="--c:' + EVC[v.ev] + '">' + v.ev + "</span><span>" + EVF[v.ev] + " · " + jmlZona(j, v.ev) + "</span></li>"; }
      var seg = nx ? (RANK[s.tk] <= RANK[nx.tk] ? s.tk : nx.tk) : null;
      var dm = diminta(s);
      h += '<li class="jb-halte" style="--t:' + TC[s.tk] + ";--seg:" + (seg ? TC[seg] : "transparent") + '"><span class="jb-titik" aria-hidden="true"></span><div class="jb-halte-isi">' +
        '<div class="jb-halte-kepala"><button type="button" class="jb-kodebtn" data-b="' + esc(s.st) + '" title="Lihat semua dokumen untuk butir ini">' + esc(kodeTampil(s.st)) + "</button>" +
        '<span class="jb-label-tk" style="--t:' + TC[s.tk] + '">' + TN[s.tk] + "</span>" + (s === j.stops[0] ? '<span class="jb-induk" title="Butir yang permintaannya jadi patokan dokumen ini">rujukan</span>' : "") + chipSB(s.st, isiStop(s).map(function (x) { return x.k; })) + "</div>" +
        '<p class="jb-halte-judul">' + esc(judulButir(s.st)) + "</p>" +
        (dm ? '<p class="jb-diminta"><span>Yang diminta</span>' + dm + "</p>" : "") +
        (s.alasan.length ? '<p class="jb-alasan">' + esc(s.alasan.join(" ")) + "</p>" : "") + rinciStop(s) + bukti(s) + "</div></li>";
    });
    return h + "</ol>";
  }
  function chipSB(sid, kode) { var x = statusSB(sid, kode); return x ? '<a class="jb-sb ' + x.st + '" href="' + x.url + '" title="Buka butir ini di Satu Bukti">' + x.t + "</a>" : ""; }
  function saran(n) {
    var p = [];
    if (n.Y) p.push("Siapkan satu berkas, lalu pakai di semua butir <b>yakin</b>.");
    if (n.C) p.push("Butir <b>perlu dicek</b>: baca catatannya dulu (bisa beda tahun atau format).");
    if (n.M) p.push("Butir <b>perlu koreksi manual</b>: putuskan bersama PIC.");
    return p.join(" ");
  }
  /* semua dokumen bersama untuk satu butir */
  /* butir di kegiatan lain yang tersambung lewat dokumen bersama: { ev: { st: {st, s, via:[{j, me, ot, tk}]} } } */
  function koneksiLain(sid) {
    var ev0 = D.stasiun[sid].ev, g = {};
    (SL[sid] || []).forEach(function (id) {
      var j = J[id], me = j.stops.filter(function (s) { return s.st === sid; })[0];
      j.stops.forEach(function (s) {
        var v = D.stasiun[s.st]; if (v.ev === ev0) return;
        var e = g[v.ev] = g[v.ev] || {}, r = e[s.st] = e[s.st] || { st: s.st, s: s, via: [] };
        r.via.push({ j: j, me: me, ot: s, tk: RANK[me.tk] < RANK[s.tk] ? me.tk : s.tk });
      });
    });
    return g;
  }
  function nomorBukti(s) {
    var v = D.stasiun[s.st]; if (!s.slot || !s.slot.length) return "";
    if (v.ev === "ZI") return "bukti " + s.slot.map(function (i) { return "(" + ROM[i - 1] + ")"; }).join(", ");
    if (v.ev === "PEKPPP") return "sub-bukti " + s.slot.join(", ");
    return "";
  }
  function urutKode(a, b) { return D.stasiun[a].kode.localeCompare(D.stasiun[b].kode, "id", { numeric: true }); }
  function ringkasLain(sid) {
    var g = koneksiLain(sid);
    return EVS.filter(function (e) { return g[e]; }).map(function (e) { return e + " " + Object.keys(g[e]).sort(urutKode).map(function (s) { return kd(D.stasiun[s].kode); }).join(", "); }).join(" · ");
  }
  function kotakKoneksi(sid) {
    var g = koneksiLain(sid), evs = EVS.filter(function (e) { return g[e]; });
    if (!evs.length) return '<div class="jb-kotak jb-hub"><h3>Terhubung ke kegiatan lain</h3><p class="jb-redup">Dokumen butir ini hanya dipakai di dalam ' + esc(D.stasiun[sid].ev) + ".</p></div>";
    return '<div class="jb-kotak jb-hub"><h3>Terhubung ke kegiatan lain</h3><p class="jb-redup">Butir di kegiatan lain yang memakai dokumen yang sama dengan butir ini.</p>' + evs.map(function (e) {
      var rows = Object.keys(g[e]).sort(urutKode).map(function (s) { return g[e][s]; });
      rows.forEach(function (r) { r.via.sort(function (a, b) { return RANK[b.tk] - RANK[a.tk]; }); });
      rows = rows.filter(function (r) { return r.via[0].tk !== "M"; }).concat(rows.filter(function (r) { return r.via[0].tk === "M"; }));
      return '<div class="jb-hub-grup"><div class="jb-hub-kepala">' + pilEv(e, rows.filter(function (r) { return r.via.some(function (x) { return x.tk !== "M"; }); }).length) + " " + esc(EVF[e]) + "</div>" + rows.map(function (r) {
        var nb = nomorBukti(r.s), minta = r.s.slot && r.s.slot.length ? diminta(r.s) : "";
        return '<div class="jb-hub-baris"><p class="jb-hub-judul"><button type="button" class="jb-hub-kode" data-b="' + esc(r.st) + '">' + esc(kodeTampil(r.st)) + "</button>" + (nb ? ' <span class="jb-hub-no">' + nb + "</span>" : "") + "</p>" +
          '<p class="jb-hub-isi">' + (minta ? "Diminta: " + minta : esc(short(judulButir(r.st), 150))) + "</p>" +
          r.via.map(function (x) { var nm = nomorBukti(x.me); return '<p class="jb-hub-via"><span class="jb-label-tk" style="--t:' + TC[x.tk] + '">' + TN[x.tk] + '</span> lewat <button type="button" class="jb-tautan" data-d="' + x.j.id + '">' + esc(x.j.nama) + "</button>" + (nm ? ' <span class="jb-redup">· di butir ini: ' + nm + "</span>" : "") + "</p>"; }).join("") + "</div>";
      }).join("") + "</div>";
    }).join("") + "</div>";
  }
  function halamanButir(sid, kembali) {
    var v = D.stasiun[sid], ls = (SL[sid] || []).map(function (id) { return J[id]; });
    var h = '<button type="button" class="jb-kembali" data-kembali>← ' + (kembali && S.dok ? "Kembali ke dokumen" : "Kembali") + "</button>" +
      '<p class="jb-tema"><span class="jb-zona-tag" style="--c:' + EVC[v.ev] + '">' + v.ev + "</span> " + esc(v.kel) + "</p><h2>" + esc(kodeTampil(sid)) + '</h2><p class="jb-ket">' + esc(judulButir(sid)) + "</p>";
    if (v.ev === "ZI") h += '<div class="jb-kotak"><h3>Bukti yang diminta LKE</h3>' + v.bukti.map(function (b, i) { return "<p>(" + ROM[i] + ") " + esc(b) + "</p>"; }).join("") + "</div>";
    if (v.ev === "PEKPPP" && v.bukti.length) h += '<div class="jb-kotak"><h3>Sub-bukti</h3>' + v.bukti.map(function (b, i) { return "<p>" + (i + 1) + ". " + esc(b) + "</p>"; }).join("") + "</div>";
    if (v.ev === "SAKIP") h += '<div class="jb-kotak"><h3>Kriteria</h3>' + v.kriteria.map(function (k) { return "<p><b>" + esc(kd(k.no)) + "</b> " + esc(k.teks) + '<br><span class="jb-redup">Data dukung: ' + esc(k.dd) + "</span></p>"; }).join("") + "</div>";
    if (v.ev === "PPID" && v.rincian) h += '<div class="jb-kotak"><h3>Rincian</h3>' + v.rincian.map(function (r) { return "<p><b>" + esc(r.kode) + "</b> " + esc(r.teks) + "</p>"; }).join("") + "</div>";
    if (v.ev === "PPID" && v.link && v.link.length) h += '<div class="jb-kotak"><h3>Tautan di isian Kukar</h3>' + v.link.slice(0, 6).map(function (l) { return '<p class="jb-pecah"><a href="' + esc(l) + '" target="_blank" rel="noopener">' + esc(l.replace(/^https?:\/\//, "")) + "</a></p>"; }).join("") + "</div>";
    if (chipSB(sid)) h += '<p class="jb-pasang">' + chipSB(sid) + "</p>";
    h += kotakKoneksi(sid);
    h += "<h3>" + ls.length + " dokumen bersama untuk butir ini</h3><div class=\"jb-daftar-dok\">";
    h += ls.map(function (j) {
      var me = j.stops.filter(function (s) { return s.st === sid; })[0], he = hitungEv(j);
      return '<button type="button" class="jb-dokitem jb-dokitem-tk" data-d="' + j.id + '" style="--t:' + TC[me.tk] + '"><span class="jb-dokitem-nama">' + esc(j.nama) + "</span>" +
        '<span class="jb-dokitem-meta"><span class="jb-label-tk" style="--t:' + TC[me.tk] + '">' + TN[me.tk] + "</span>" + EVS.filter(function (e) { return he[e]; }).map(function (e) { return pilEv(e, he[e]); }).join("") + "</span>" +
        (me.alasan.length ? '<span class="jb-alasan">' + esc(me.alasan.join(" ")) + "</span>" : "") + (me.beda ? rinciStop(me).replace(/<(\/?)p/g, "<$1span") : "") + "</button>";
    }).join("");
    return h + "</div>";
  }

  /* =================== MODE PETA JALUR =================== */
  function pilihView(v, ubahHash) {
    var kota = v === "LINTAS" && S.lt === "kota";
    if (S.sel && S.sel.t === "l" && (v === "LINTAS" ? !J[S.sel.id].lintas : !onView(S.sel.id, v))) S.sel = null;
    if (S.sel && S.sel.t === "s" && (v === "LINTAS" || D.stasiun[S.sel.id].ev !== v)) S.sel = null;
    if (S.sel && /^[kgp]$/.test(S.sel.t) && !kota) S.sel = null;
    if (!S.sel) S.prev = null;
    S.view = v;
    if (ubahHash) setHash(hashPeta());
    each(qa(".jb-tabs button"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-jb-v") === v ? "true" : "false"); });
    var net = v !== "LINTAS" || kota;
    q1("#jb-peta").hidden = !net; q1("#jb-strip").hidden = net; q1(".jb-zoom").style.visibility = net ? "visible" : "hidden";
    q1(".jb-lt").hidden = v !== "LINTAS";
    q1("#jb-rute-atas").hidden = true; digambar = "";
    each(qa(".jb-lt button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-jb-lt") === S.lt ? "true" : "false"); });
    each(qa(".jb-chip"), function (b) { b.hidden = kota; });
    var tb = q1('.jb-tabs [aria-selected="true"]'), wt = q1(".jb-tabs"); if (tb && wt && wt.scrollWidth > wt.clientWidth) wt.scrollLeft = tb.offsetLeft - (wt.clientWidth - tb.offsetWidth) / 2;
    q1("#jb-q").placeholder = kota ? "Cari dokumen atau butir, mis. SKD atau 6.4.a" : "Cari di peta, mis. LAKIN atau 4.2.d";
    legend();
    if (v !== "LINTAS") drawNet(); else if (kota) drawKota(); else drawStrip();
    paint(); panel();
  }
  function drawNet() {
    var V = D.peta[S.view], out = [];
    out.push("<g>");
    V.tepi.forEach(function (e) { out.push('<path class="e t' + e.c + '" d="M' + e.p.map(function (p) { return p.join(" "); }).join("L") + '" data-l="' + e.l + '" data-c="' + e.c + '"/>'); });
    V.tepi.forEach(function (e) { out.push('<path class="hit" d="M' + e.p.map(function (p) { return p.join(" "); }).join("L") + '" data-l="' + e.l + '" data-c="' + e.c + '"/>'); });
    out.push("</g><g>");
    V.lencana.forEach(function (b) {
      out.push('<g class="bd" data-l="' + b.l + '" data-c="' + b.c + '"><rect class="f' + b.c + '" x="' + (b.x - b.w / 2) + '" y="' + (b.y - 7.5) + '" width="' + b.w + '" height="15" rx="7.5"/><text x="' + b.x + '" y="' + (b.y + 0.5) + '" class="' + (b.c === "C" ? "ink-gelap" : "ink-putih") + '">' + esc(b.t) + "</text></g>");
    });
    out.push("</g><g>");
    Object.keys(V.stasiun).forEach(function (sid) {
      var s = V.stasiun[sid];
      out.push('<circle class="st" cx="' + s.x + '" cy="' + s.y + '" r="' + s.r + '" data-s="' + esc(sid) + '"/>');
      var lx = s.lx - (s.lp.indexOf("W") >= 0 ? (tw(kd(s.t)) - tw(s.t)) * 1.14 : 0);
      out.push('<text class="lbl" x="' + lx + '" y="' + s.ly + '" data-s="' + esc(sid) + '">' + esc(kd(s.t)) + "</text>");
      var oth = (SEV[sid] || []).filter(function (e) { return e !== S.view; });
      var x = lx + tw(kd(s.t)) * 1.14 + 4, y = s.ly - 10;
      oth.forEach(function (e) { out.push('<g class="tr" data-s="' + esc(sid) + '"><rect class="g' + e + '" x="' + x + '" y="' + y + '" width="11" height="11" rx="2"/><text x="' + (x + 5.5) + '" y="' + (y + 8.6) + '" class="ink-putih" font-size="8.5" font-weight="700" text-anchor="middle">' + EVH[e] + "</text></g>"); x += 13; });
    });
    out.push("</g>");
    q1("#jb-svg").innerHTML = out.join("");
    fit();
  }
  function fit() {
    if (!D || !root || S.mode !== "peta" || (S.view === "LINTAS" && S.lt !== "kota")) return;
    var b = kotaAktif() && digambar.indexOf("rute:") === 0 ? ruteBox : D.peta[kunciPeta()].box, el = q1("#jb-peta"), cw = el.clientWidth || 800;
    /* di layar sempit, tinggi peta antarkota mengikuti bentuk petanya (tidak menyisakan ruang kosong) */
    var hk = kotaAktif() && sempit() ? Math.round(cw * (b[3] - b[1]) / (b[2] - b[0])) + 24 + (digambar.indexOf("rute:") === 0 && q1("#jb-rute-atas") ? q1("#jb-rute-atas").offsetHeight + 18 : 0) + "px" : "";
    if (el.style.height !== hk) { el.style.height = hk; el.style.minHeight = hk ? "0" : ""; }
    /* peta selebar layar di HP: geser vertikal tetap menggulir halaman */
    var ta = hk ? "pan-y" : ""; if (el.style.touchAction !== ta) el.style.touchAction = ta;
    var ch = el.clientHeight || 600;
    /* peta antarkota: sisakan ruang untuk legenda di bawah agar tidak menutupi kota */
    var rute = kotaAktif() && digambar.indexOf("rute:") === 0, ra = q1("#jb-rute-atas");
    var th = rute && ra && !ra.hidden ? ra.offsetHeight + 18 : 0;
    var lh = kotaAktif() && !rute ? (q1("#jb-legenda").hidden ? 0 : (q1("#jb-legenda").offsetHeight || 0) + 14) : 0, ch2 = Math.max(ch - lh - th, ch * 0.5);
    var bw = b[2] - b[0], bh = b[3] - b[1], k = Math.min(cw / bw, ch2 / bh);
    vb.w = cw / k; vb.h = ch / k; vb.x = b[0] - (vb.w - bw) / 2;
    vb.y = rute ? b[1] - th / k : b[1] - (ch2 / k - bh) / 2; setVB();
  }
  function setVB() {
    var svg = q1("#jb-svg"); if (!svg) return;
    svg.setAttribute("viewBox", vb.x + " " + vb.y + " " + vb.w + " " + vb.h);
    svg.classList.toggle("far", (q1("#jb-peta").clientWidth || 800) / vb.w < 0.55);
  }
  function zoomAt(f, cx, cy) {
    var el = q1("#jb-peta"), r = el.getBoundingClientRect();
    var px = cx === undefined ? 0.5 : (cx - r.left) / r.width, py = cy === undefined ? 0.5 : (cy - r.top) / r.height;
    var nw = Math.min(Math.max(vb.w / f, 120), 6000), nh = nw * vb.h / vb.w;
    vb.x += (vb.w - nw) * px; vb.y += (vb.h - nh) * py; vb.w = nw; vb.h = nh; setVB();
  }
  function setupPan() {
    var el = q1("#jb-peta"), pts = {}, moved = false, last = null, pinch = null;
    function n() { return Object.keys(pts).length; }
    function dua() { var k = Object.keys(pts); return [pts[k[0]], pts[k[1]]]; }
    /* gulir biasa tetap menggulir halaman; Ctrl/⌘ + gulir (atau cubit di trackpad) memperbesar peta */
    el.addEventListener("wheel", function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.004), e.clientX, e.clientY); }, { passive: false });
    el.addEventListener("pointerdown", function (e) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; moved = false; last = { x: e.clientX, y: e.clientY }; if (n() === 2) { var a = dua(); pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } });
    el.addEventListener("pointermove", function (e) {
      if (pts[e.pointerId]) {
        pts[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (n() === 2 && pinch) { var a = dua(), dd = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); zoomAt(dd / pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2); pinch = dd; moved = true; return; }
        var dx = e.clientX - last.x, dy = e.clientY - last.y;
        if (Math.abs(dx) + Math.abs(dy) > 3 || moved) {
          if (!moved) { try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add("seret"); }
          moved = true; var k = vb.w / el.clientWidth; vb.x -= dx * k; vb.y -= dy * k; last = { x: e.clientX, y: e.clientY }; setVB();
        }
        return;
      }
      hover(e);
    });
    function up(e) { delete pts[e.pointerId]; if (n() < 2) pinch = null; el.classList.remove("seret"); }
    el.addEventListener("pointerup", function (e) { var m = moved; up(e); if (!m) pick(e); });
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", function () { q1("#jb-tip").hidden = true; unhov(); });
  }
  function target(e) {
    var t = document.elementFromPoint(e.clientX, e.clientY); if (!t || !root.contains(t)) return null;
    var g = t.closest("[data-s],[data-l],[data-k],[data-g],[data-kota]"); if (!g) return null;
    if (g.getAttribute("data-kota")) return { t: "kota", id: g.getAttribute("data-kota") };
    if (g.getAttribute("data-k")) return { t: "k", id: g.getAttribute("data-k") };
    if (g.getAttribute("data-g")) return { t: "g", id: g.getAttribute("data-g") };
    return g.getAttribute("data-s") ? { t: "s", id: g.getAttribute("data-s") } : { t: "l", id: g.getAttribute("data-l") };
  }
  var hovL = null;
  function unhov() { if (hovL) qa('#jb-svg .e[data-l="' + hovL + '"], #jb-svg .e[data-g="' + hovL + '"]').forEach(function (x) { x.classList.remove("hov"); }); hovL = null; }
  function letakTip(e, h) {
    var tip = q1("#jb-tip"), r = q1(".jb-wadah").getBoundingClientRect();
    tip.innerHTML = h; tip.hidden = false;
    var x = e.clientX - r.left + 14; if (x + 300 > r.width) x = Math.max(8, e.clientX - r.left - 310);
    tip.style.left = x + "px"; tip.style.top = (e.clientY - r.top + 14) + "px";
  }
  function hover(e) {
    var t = target(e); unhov();
    if (!t) { q1("#jb-tip").hidden = true; return; }
    var rid = ruteId();
    if (rid && t.t === "s") {
      var st = J[rid].stops.filter(function (s) { return s.st === t.id; })[0], v = D.stasiun[t.id];
      if (st) { letakTip(e, "<b>" + esc(v.ev + " · " + kodeTampil(t.id)) + "</b> · " + TN[st.tk] + "<br>" + (diminta(st) ? "Diminta: " + diminta(st) : esc(short(judulButir(t.id), 160))) + (st.alasan.length ? '<br><span class="jb-tip-lain">' + esc(short(st.alasan.join(" "), 180)) + "</span>" : "") + "<br><i>Klik untuk rincian butir</i>"); return; }
    }
    if (t.t === "kota") { letakTip(e, "<b>Kota " + esc(t.id) + "</b> · " + esc(EVF[t.id]) + "<br>Klik untuk membuka peta detail kota ini"); return; }
    if (t.t === "g") { hovL = t.id; qa('#jb-svg .e[data-g="' + t.id + '"]').forEach(function (x) { x.classList.add("hov"); }); var g = garisKota(t.id); letakTip(e, "<b>Jalur " + esc(g.nama) + "</b><br>" + g.dok.length + " dokumen · " + g.ev.join(", ")); return; }
    if (t.t === "k") { var k = D.peta.KOTA.stasiun[t.id]; letakTip(e, "<b>" + esc(k.ev + " · " + k.kode) + "</b> " + esc(k.nama) + "<br>" + k.dok.length + " dokumen di sini dipakai juga di kota lain"); return; }
    if (t.t === "l") { hovL = t.id; qa('#jb-svg .e[data-l="' + t.id + '"]').forEach(function (x) { x.classList.add("hov"); }); var j = J[t.id]; letakTip(e, "<b>" + esc(j.nama) + "</b><br>" + jml(j) + " butir · " + j.ev.join(", ")); }
    else { var rl = ringkasLain(t.id); letakTip(e, "<b>" + esc(D.stasiun[t.id].ev + " · " + kodeTampil(t.id)) + "</b> · " + (SL[t.id] || []).length + " dokumen<br>" + esc(short(judulButir(t.id), 120)) + (rl ? '<br><span class="jb-tip-lain">Juga di: ' + esc(rl) + "</span>" : "") + "<br><i>Klik untuk rinciannya</i>"); }
  }
  function pick(e) {
    var t = target(e);
    if (t && t.t === "kota") { S.sel = null; S.prev = null; q1("#jb-tip").hidden = true; pilihView(t.id, true); return; }
    var rid = ruteId();
    if (rid) {
      /* di rute dokumen: klik halte = rincian butir; klik halte yang sama / latar = kembali ke dokumen */
      q1("#jb-tip").hidden = true;
      if (t && t.t === "s") { S.prev = { t: "l", id: rid }; S.sel = S.sel && S.sel.t === "s" && S.sel.id === t.id ? S.prev : t; if (S.sel === S.prev) S.prev = null; }
      else if (S.sel && S.sel.t === "s") { S.sel = { t: "l", id: rid }; S.prev = null; }
      paint(); panel(); return;
    }
    S.prev = null;
    S.sel = t && !(S.sel && S.sel.t === t.t && S.sel.id === t.id) ? t : null;
    q1("#jb-tip").hidden = true; paint(); panel();
  }
  function matches() {
    if (!S.q) return [];
    var out = [], v = S.view;
    D.jalur.forEach(function (j) { if (j.cari.indexOf(S.q) >= 0 && (v === "LINTAS" ? j.lintas : onView(j.id, v))) out.push({ t: "l", id: j.id }); });
    Object.keys(D.stasiun).forEach(function (sid) {
      var s = D.stasiun[sid];
      if (v !== "LINTAS" && (s.ev !== v || !D.peta[v].stasiun[sid])) return;
      if ((kodeSB(sid).join(" ") + " " + kodeSB(sid).map(kd).join(" ") + " " + s.kode + " " + s.judul + " " + (s.bukti || []).join(" ")).toLowerCase().indexOf(S.q) >= 0) out.push({ t: "s", id: sid });
    });
    return out;
  }
  function paint() {
    if (!root || S.mode !== "peta") return;
    if (S.view === "LINTAS") { if (S.lt === "kota") paintKota(); else paintStrip(); return; }
    var svg = q1("#jb-svg"); if (!svg) return;
    qa("#jb-svg .e, #jb-svg .hit").forEach(function (p) { p.classList.toggle("off", !S.filt[p.getAttribute("data-c")]); });
    var vis = {}, visS = {};
    qa("#jb-svg .e:not(.off)").forEach(function (p) { vis[p.getAttribute("data-l")] = 1; });
    D.peta[S.view].tepi.forEach(function (e) { if (S.filt[e.c]) { visS[e.a] = 1; visS[e.b] = 1; } });
    qa("#jb-svg .bd").forEach(function (b) { b.classList.toggle("off", !vis[b.getAttribute("data-l")] || !S.filt[b.getAttribute("data-c")]); });
    qa("#jb-svg .on, #jb-svg .on2, #jb-svg .hl").forEach(function (x) { x.classList.remove("on", "on2", "hl"); });
    svg.classList.toggle("dim", !!S.sel || !!S.q);
    qa("#jb-svg [data-s]").forEach(function (x) { x.style.opacity = visS[x.getAttribute("data-s")] ? "" : 0.18; });
    var onL = {}, onS = {};
    function tandaiJalur(l) { onL[l] = 1; J[l].stops.forEach(function (s) { onS[s.st] = 1; }); }
    if (S.sel && S.sel.t === "l") tandaiJalur(S.sel.id);
    if (S.sel && S.sel.t === "s") { onS[S.sel.id] = 1; (SL[S.sel.id] || []).forEach(tandaiJalur); }
    var m = !S.sel && S.q ? matches() : [];
    m.forEach(function (x) { if (x.t === "l") tandaiJalur(x.id); else onS[x.id] = 1; });
    qa("#jb-svg .e, #jb-svg .bd").forEach(function (x) { if (onL[x.getAttribute("data-l")]) x.classList.add("on"); });
    qa("#jb-svg [data-s]").forEach(function (x) { var s = x.getAttribute("data-s"); if (onS[s]) x.classList.add("on2"); if (S.sel && S.sel.t === "s" && s === S.sel.id) x.classList.add("on"); });
    var hl = S.sel && S.sel.t === "s" ? [S.sel.id] : m.filter(function (x) { return x.t === "s"; }).map(function (x) { return x.id; });
    qa("#jb-svg circle[data-s]").forEach(function (c) { if (hl.indexOf(c.getAttribute("data-s")) >= 0) c.classList.add("hl"); });
  }
  function drawStrip() {
    if (!D || !root) return;
    var L = D.peta.LINTAS, cols = L.kolom, box = q1("#jb-strip");
    var W = box.clientWidth || 900, narrow = W < 620, LW = narrow ? 96 : Math.min(300, W * 0.27), CWd = (W - LW - 16) / cols.length;
    function cx(i) { return LW + CWd * (i + 0.5); }
    var RH = narrow ? 40 : 44, GH = 30, y = 8, rows = [], cur = null;
    L.baris.forEach(function (r) { var t = J[r.l].tema; if (t !== cur) { rows.push({ g: t, y: y }); y += GH; cur = t; } rows.push({ r: r, y: y }); y += RH; });
    var H = y + 10, o = [];
    o.push('<svg id="jb-stripsvg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '">');
    cols.forEach(function (c, i) { o.push('<line class="s' + c + '" x1="' + cx(i) + '" y1="0" x2="' + cx(i) + '" y2="' + H + '" stroke-width="2" opacity=".2"/>'); });
    rows.forEach(function (row) {
      if (row.g) { o.push('<text class="ink-redup" x="8" y="' + (row.y + 20) + '" font-size="13" font-weight="700">' + esc(TEMA[row.g] || row.g) + "</text>"); return; }
      var r = row.r, j = J[r.l], yy = row.y + RH / 2;
      o.push('<g class="trow" data-l="' + r.l + '"><rect class="row-bg" x="0" y="' + row.y + '" width="' + W + '" height="' + RH + '" rx="6"/>');
      var idx = []; cols.forEach(function (c, i) { if (r.per[c]) idx.push(i); });
      for (var k = 0; k < idx.length - 1; k++) {
        var a = cols[idx[k]], b = cols[idx[k + 1]];
        var c = RANK[r.per[a].c] <= RANK[r.per[b].c] ? r.per[a].c : r.per[b].c;
        o.push('<line class="e t' + c + '" data-c="' + c + '" x1="' + cx(idx[k]) + '" y1="' + yy + '" x2="' + cx(idx[k + 1]) + '" y2="' + yy + '" style="stroke-width:5.5px"/>');
        for (var m = idx[k] + 1; m < idx[k + 1]; m++) o.push('<circle class="s' + cols[m] + ' bg" cx="' + cx(m) + '" cy="' + yy + '" r="3.2" stroke-width="1.6"/>');
      }
      var bw = tw(j.label, 11) * 1.13 + 16;
      o.push('<rect class="badge-lj" x="8" y="' + (yy - 9) + '" width="' + bw + '" height="18" rx="9"/><text class="ink-bg" x="' + (8 + bw / 2) + '" y="' + (yy + 4) + '" font-size="11" font-weight="700" text-anchor="middle">' + esc(j.label) + "</text>");
      if (!narrow) o.push('<text class="ink-redup" x="' + (16 + bw) + '" y="' + (yy + 4.5) + '" font-size="12.5">' + esc(short(j.nama, Math.max(8, Math.floor((LW - bw - 30) / 6)))) + "</text>");
      idx.forEach(function (i) {
        var p = r.per[cols[i]];
        o.push('<circle class="sst s' + cols[i] + '" cx="' + cx(i) + '" cy="' + yy + '" r="11"/><text class="ink" x="' + cx(i) + '" y="' + (yy + 4.3) + '" font-size="12" font-weight="700" text-anchor="middle">' + (p.n || "?") + "</text>");
        if (!narrow && CWd > 150) {
          var codes = p.st.map(function (sid) { var x = j.stops.filter(function (s) { return s.st === sid; })[0]; return x.beda && kodeSB(sid).length > 1 ? rentang(sid, isiStop(x).filter(function (y) { return !p.n || y.tk !== "M"; }).map(function (y) { return y.k; })) : kd(D.stasiun[sid].kode); });
          var txt = codes.slice(0, 3).join(" · ") + (codes.length > 3 ? " +" + (codes.length - 3) : "");
          o.push('<text class="ink-redup" x="' + (cx(i) + 13) + '" y="' + (yy + 17) + '" font-size="10.5">' + esc(short(txt, Math.floor(Math.min(CWd - 30, W - cx(i) - 30) / 5))) + "</text>");
        }
      });
      o.push("</g>");
    });
    o.push("</svg>");
    var head = '<div class="jb-strip-kepala" style="grid-template-columns:' + LW + "px repeat(" + cols.length + ',minmax(0,1fr)) 16px"><div style="justify-content:flex-start;padding-left:8px">Dokumen</div>' +
      cols.map(function (c) { return '<div><span class="jb-evdot" style="background:' + EVC[c] + '"></span>' + c + "</div>"; }).join("") + "<div></div></div>";
    box.innerHTML = head + o.join("");
    var svg = box.querySelector("svg");
    svg.addEventListener("click", function (e) { var g = e.target.closest("[data-l]"); if (!g) return; var id = g.getAttribute("data-l"); S.sel = S.sel && S.sel.t === "l" && S.sel.id === id ? null : { t: "l", id: id }; paint(); panel(); });
    svg.addEventListener("mousemove", function (e) {
      var g = e.target.closest("[data-l]"); if (!g) { q1("#jb-tip").hidden = true; return; }
      var j = J[g.getAttribute("data-l")], he = hitungEv(j);
      letakTip(e, "<b>" + esc(j.nama) + "</b><br>" + j.ev.map(function (ev) { return ev + " " + he[ev]; }).join(" · ") + " butir");
    });
    svg.addEventListener("mouseleave", function () { q1("#jb-tip").hidden = true; });
    paintStrip();
  }
  function paintStrip() {
    var svg = q1("#jb-stripsvg"); if (!svg) return;
    var m = null;
    if (S.q) { m = {}; matches().forEach(function (x) { if (x.t === "l") m[x.id] = 1; else (SL[x.id] || []).forEach(function (l) { m[l] = 1; }); }); }
    each(svg.querySelectorAll(".trow"), function (g) {
      var id = g.getAttribute("data-l"), es = Array.prototype.slice.call(g.querySelectorAll(".e"));
      es.forEach(function (e) { e.classList.toggle("off", !S.filt[e.getAttribute("data-c")]); });
      var visible = !es.length || es.some(function (e) { return S.filt[e.getAttribute("data-c")]; });
      g.style.opacity = !visible ? 0.25 : m && !m[id] ? 0.18 : 1;
      g.querySelector(".row-bg").classList.toggle("on", !!(S.sel && S.sel.t === "l" && S.sel.id === id));
    });
  }

  /* =================== PETA ANTARKOTA (lintas kegiatan) =================== */
  function garisKota(t) { var g = null; D.peta.KOTA.garis.forEach(function (x) { if (x.t === t) g = x; }); return g; }
  function sw(i) { return '<i class="jb-sw kf' + i + '"></i>'; }
  function drawKota() {
    var K = D.peta.KOTA, o = [];
    o.push("<g>");
    K.kota.forEach(function (k) {
      o.push('<rect class="kotak" style="--c:' + EVC[k.ev] + '" x="' + k.x0 + '" y="' + k.y0 + '" width="' + (k.x1 - k.x0) + '" height="' + (k.y1 - k.y0) + '" rx="18"/>');
    });
    o.push("</g><g>");
    K.tepi.forEach(function (e) { var i = garisKota(e.t).i; o.push('<path class="e k' + i + '" d="M' + e.p.map(function (p) { return p.join(" "); }).join("L") + '" data-g="' + esc(e.t) + '" style="stroke-width:5.2px"/>'); });
    K.tepi.forEach(function (e) { o.push('<path class="hit" d="M' + e.p.map(function (p) { return p.join(" "); }).join("L") + '" data-g="' + esc(e.t) + '"/>'); });
    o.push("</g><g>");
    K.lencana.forEach(function (b) {
      var i = garisKota(b.t).i;
      o.push('<g class="bd" data-g="' + esc(b.t) + '"><rect class="kf' + i + '" x="' + (b.x - b.w / 2) + '" y="' + (b.y - 8) + '" width="' + b.w + '" height="16" rx="8"/><text class="kbt" x="' + b.x + '" y="' + (b.y + 0.5) + '" text-anchor="middle" font-size="10.5" font-weight="700">' + esc(b.teks) + "</text></g>");
    });
    o.push("</g><g>");
    K.kota.forEach(function (k) {
      o.push('<g class="kjudul" data-kota="' + k.ev + '"><text class="g' + k.ev + '" x="' + k.tx + '" y="' + k.ty + '" font-size="15" font-weight="700">' + esc(k.judul) + ' <tspan class="kpanah">›</tspan></text><text class="g' + k.ev + '" x="' + k.tx + '" y="' + (k.ty + 15) + '" font-size="12">' + esc(k.sub) + "</text></g>");
    });
    Object.keys(K.stasiun).forEach(function (id) {
      var s = K.stasiun[id];
      o.push('<circle class="st" cx="' + s.x + '" cy="' + s.y + '" r="' + s.r + '" data-k="' + esc(id) + '"/>');
      var t = '<text class="klbl" x="' + s.lx + '" y="' + s.ly + '" text-anchor="' + s.a + '" data-k="' + esc(id) + '"><tspan class="g' + s.ev + '" font-weight="700" font-size="12">' + esc(s.kode) + '</tspan><tspan class="kjml" font-size="12"> · ' + s.dok.length + " dok</tspan>";
      s.baris.forEach(function (b) { t += '<tspan x="' + s.lx + '" dy="15">' + esc(b) + "</tspan>"; });
      o.push(t + "</text>");
    });
    o.push("</g>");
    q1("#jb-svg").innerHTML = o.join("");
    digambar = "kota"; q1("#jb-rute-atas").hidden = true;
    fit();
  }
  /* ---------- rute satu dokumen: sampai butir & nomor bukti ---------- */
  var digambar = "", ruteBox = [0, 0, 100, 100];
  function ruteId() { if (!kotaAktif() || !S.sel) return null; if (S.sel.t === "l" && J[S.sel.id]) return S.sel.id; if (S.sel.t === "s" && S.prev && S.prev.t === "l") return S.prev.id; return null; }
  function bungkusTeks(t, n, maks) {
    var kata = String(t || "").replace(/\s+/g, " ").trim().split(" "), out = [], cur = "";
    kata.forEach(function (w) { if (cur && (cur + " " + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; });
    if (cur) out.push(cur);
    if (out.length > maks) { out = out.slice(0, maks); out[maks - 1] = short(out[maks - 1], n - 1).replace(/…?$/, "…"); }
    return out;
  }
  function kodePendek(sid) {
    var v = D.stasiun[sid];
    if (v.ev === "SAKIP") return "Kriteria " + kd(v.kode);
    if (v.ev === "PEKPPP") return "Indikator " + v.kode;
    return v.kode === "R5.LHKPN" ? "R5.4 dan R5.5" : kd(v.kode);
  }
  function teksMinta(s) {
    var v = D.stasiun[s.st];
    if (s.slot && s.slot.length) return v.bukti[s.slot[0] - 1] + (s.slot.length > 1 ? " (+" + (s.slot.length - 1) + " bukti lain)" : "");
    if (v.ev === "ZI" && v.bukti && v.bukti.length) return v.bukti.map(function (b, i) { return "(" + ROM[i] + ") " + b; }).join(" ");
    return judulButir(s.st);
  }
  function tagBukti(s) {
    var v = D.stasiun[s.st], nb = nomorBukti(s);
    if (nb) return nb;
    if (v.ev === "ZI" && v.bukti && v.bukti.length > 1) return "semua bukti (i)–(" + ROM[v.bukti.length - 1] + ")";
    if (v.ev === "PEKPPP" && v.bukti && v.bukti.length > 1) return "semua sub-bukti";
    return "";
  }
  function drawRute(id) {
    var j = J[id], g = garisKota(j.tema), ci = g ? g.i : 0, lebar = q1("#jb-peta").clientWidth || 900, PR = lebar < 520 ? 2 : lebar < 820 ? 4 : 6, DX = 168, X0 = 124, o = [], rows = [];
    EVS.forEach(function (e) { var ss = j.stops.filter(function (s) { return D.stasiun[s.st].ev === e; }); for (var i = 0; i < ss.length; i += PR) rows.push({ ev: e, ss: ss.slice(i, i + PR), awal: i === 0 }); });
    var y = 0, pos = [], zona = [], cur = null;
    rows.forEach(function (r, ri) {
      if (r.awal) { y += ri ? 100 : 72; cur = { ev: r.ev, y0: y - 72, n: 0 }; zona.push(cur); } else y += 164;
      r.ss.forEach(function (s, i) { pos.push({ s: s, x: X0 + i * DX, y: y, row: ri, z: zona.length - 1 }); cur.n++; });
      cur.y1 = y + 126; if (!rows[ri + 1] || rows[ri + 1].awal) y += 126;
    });
    var X1 = X0 + (PR - 1) * DX + 132;
    zona.forEach(function (z) {
      o.push('<rect class="kotak" style="--c:' + EVC[z.ev] + '" x="14" y="' + z.y0 + '" width="' + (X1 - 14) + '" height="' + (z.y1 - z.y0) + '" rx="16"/>');
      o.push('<text class="g' + z.ev + '" x="48" y="' + (z.y0 + 24) + '" font-size="15" font-weight="700">Kota ' + z.ev + ' <tspan font-size="12.5" font-weight="500">· ' + esc(EVF[z.ev]) + " · " + jmlZona(j, z.ev) + "</tspan></text>");
    });
    /* garis: lurus dalam satu baris, "turun & kembali ke kiri" saat ganti baris */
    var d = "M" + pos[0].x + " " + pos[0].y;
    for (var i = 1; i < pos.length; i++) {
      var p = pos[i - 1], q = pos[i];
      if (q.row === p.row) d += "L" + q.x + " " + q.y;
      else {
        var yr = q.z !== p.z ? zona[q.z].y0 - 14 : q.y - 28, xb = p.x + Math.round(DX * 0.66);
        d += "L" + xb + " " + p.y + "L" + xb + " " + yr + "L" + 32 + " " + yr + "L" + 32 + " " + q.y + "L" + q.x + " " + q.y;
      }
    }
    o.push('<path class="e k' + ci + '" d="' + d + '" style="stroke-width:6px"/>');
    pos.forEach(function (p, i) {
      var s = p.s, v = D.stasiun[s.st], induk = s === j.stops[0], nb = tagBukti(s);
      o.push('<circle class="st rt' + s.tk + '" cx="' + p.x + '" cy="' + p.y + '" r="' + (induk ? 13 : 10) + '" data-s="' + esc(s.st) + '"/>');
      if (induk) o.push('<text class="rt-induk" x="' + p.x + '" y="' + (p.y - 21) + '" text-anchor="middle">rujukan</text>');
      var t = '<text class="klbl rtl" x="' + p.x + '" y="' + (p.y + 31) + '" text-anchor="middle" data-s="' + esc(s.st) + '"><tspan class="g' + v.ev + '" font-weight="700" font-size="12.5">' + esc(s.beda && kodeSB(s.st).length > 1 ? rentang(s.st, isiStop(s).filter(function (x) { return x.tk === s.tk; }).map(function (x) { return x.k; })) : kodePendek(s.st)) + "</tspan>" + (nb ? '<tspan class="kjml" x="' + p.x + '" dy="14" font-size="11">' + esc(nb) + "</tspan>" : "");
      bungkusTeks(teksMinta(s), 27, 2).forEach(function (b) { t += '<tspan x="' + p.x + '" dy="15" font-size="11.5">' + esc(b) + "</tspan>"; });
      if (s.folder || s.linkSama) t += '<tspan class="rt-ada" x="' + p.x + '" dy="15" font-size="11">' + (s.folder ? "✓ " + esc(short(s.folder[0], 30)) : "✓ tautan sama di isian") + "</tspan>";
      o.push(t + "</text>");
    });
    q1("#jb-svg").innerHTML = o.join("");
    ruteBox = [0, -6, X1 + 14, (zona.length ? zona[zona.length - 1].y1 : 200) + 10];
    digambar = "rute:" + id;
    var ra = q1("#jb-rute-atas");
    ra.innerHTML = '<button type="button" class="jb-tbl" data-rute-kembali>← Peta antarkota</button><span class="jb-rute-nama">' + sw(ci) + "Rute dokumen: <b>" + esc(j.nama) + "</b></span>" +
      '<span class="jb-rute-arti">' + ["Y", "C", "M"].map(function (k) { return '<span><i style="border-color:' + TC[k] + '"></i>' + TN[k] + "</span>"; }).join("") + "</span>";
    ra.hidden = false;
    fit();
  }
  function paintRute() {
    var svg = q1("#jb-svg"); if (!svg) return;
    qa("#jb-svg .on, #jb-svg .hl").forEach(function (x) { x.classList.remove("on", "hl"); });
    var pilih = S.sel && S.sel.t === "s" ? S.sel.id : null;
    svg.classList.toggle("dim", !!pilih);
    qa("#jb-svg [data-s]").forEach(function (x) { if (x.getAttribute("data-s") === pilih) x.classList.add("on"); });
    qa("#jb-svg .e").forEach(function (x) { x.classList.add("on"); });
    if (pilih) qa('#jb-svg circle[data-s="' + pilih + '"]').forEach(function (c) { c.classList.add("hl"); });
  }
  function cocokKota() {
    /* hasil cari: dokumen lintas yang cocok + distrik dari butir yang cocok */
    var K = D.peta.KOTA, dok = {}, st = {};
    if (!S.q) return { dok: dok, st: st };
    D.jalur.forEach(function (j) { if (j.lintas && (j.cari.indexOf(S.q) >= 0 || j.cariButir.some(function (b) { return b.t.indexOf(S.q) >= 0; }))) dok[j.id] = 1; });
    Object.keys(D.stasiun).forEach(function (sid) {
      var s = D.stasiun[sid], k = distrikDari(sid);
      if (!K.stasiun[k] || !(SL[sid] || []).some(function (l) { return J[l].lintas; })) return;
      if ((s.ev + " " + kodeSB(sid).join(" ") + " " + kodeSB(sid).map(kd).join(" ") + " " + s.kode + " " + kodeTampil(sid) + " " + s.judul).toLowerCase().indexOf(S.q) >= 0) st[k] = 1;
    });
    return { dok: dok, st: st };
  }
  function paintKota() {
    var rid = ruteId();
    if (rid) { if (digambar !== "rute:" + rid) drawRute(rid); paintRute(); return; }
    if (digambar !== "kota") drawKota();
    var svg = q1("#jb-svg"), K = D.peta.KOTA; if (!svg) return;
    qa("#jb-svg .on, #jb-svg .on2, #jb-svg .hl").forEach(function (x) { x.classList.remove("on", "on2", "hl"); });
    var onG = {}, onK = {}, onK2 = {}, sel = S.sel;
    function pakaiDok(id, kotaSaja) { var j = J[id]; if (!j) return; onG[j.tema] = 1; (K.dok[id] || []).forEach(function (k) { if (!kotaSaja || kotaSaja.indexOf(K.stasiun[k].ev) >= 0) onK2[k] = 1; }); }
    if (sel && sel.t === "k") { onK[sel.id] = 1; K.stasiun[sel.id].dok.forEach(function (d) { pakaiDok(d); }); }
    else if (sel && sel.t === "g") { onG[sel.id] = 1; garisKota(sel.id).urut.forEach(function (k) { onK2[k] = 1; }); }
    else if (sel && sel.t === "l") { pakaiDok(sel.id); Object.keys(onK2).forEach(function (k) { onK[k] = 1; }); }
    else if (sel && sel.t === "p") { var pr = sel.id.split("|"); Object.keys(K.dok).forEach(function (d) { var e = J[d].ev; if (e.indexOf(pr[0]) >= 0 && e.indexOf(pr[1]) >= 0) pakaiDok(d, pr); }); }
    else if (S.q) { var m = cocokKota(); Object.keys(m.dok).forEach(function (d) { pakaiDok(d); }); Object.keys(m.st).forEach(function (k) { onK[k] = 1; }); Object.keys(onK2).forEach(function (k) { onK[k] = 1; }); }
    svg.classList.toggle("dim", !!sel || !!S.q);
    qa("#jb-svg .e[data-g], #jb-svg .bd[data-g]").forEach(function (x) { if (onG[x.getAttribute("data-g")]) x.classList.add("on"); });
    qa("#jb-svg [data-k]").forEach(function (x) { var k = x.getAttribute("data-k"); if (onK[k]) x.classList.add("on"); else if (onK2[k]) x.classList.add("on2"); });
    qa("#jb-svg circle[data-k]").forEach(function (c) { if (onK[c.getAttribute("data-k")]) c.classList.add("hl"); });
  }
  function itemDok(j) { var he = hitungEv(j); return '<button type="button" class="jb-dokitem" data-d="' + j.id + '"><span class="jb-dokitem-nama">' + esc(j.nama) + '</span><span class="jb-dokitem-meta">' + EVS.filter(function (e) { return he[e]; }).map(function (e) { return pilEv(e, he[e]); }).join("") + "</span></button>"; }
  function perTema(list) {
    var g = {}; list.forEach(function (j) { (g[j.tema] = g[j.tema] || []).push(j); });
    return URUT_TEMA.filter(function (t) { return g[t]; }).map(function (t) { var gk = garisKota(t); return "<h3>" + (gk ? sw(gk.i) : "") + esc(TEMA[t] || t) + ' <span class="jb-redup">' + g[t].length + '</span></h3><div class="jb-daftar-dok">' + g[t].sort(function (a, b) { return jml(b) - jml(a); }).map(itemDok).join("") + "</div>"; }).join("");
  }
  function panelKota() {
    var K = D.peta.KOTA, sel = S.sel, kb = '<button type="button" class="jb-kembali" data-kembali>← ' + (S.prev ? "Kembali" : "Peta antarkota") + "</button>";
    if (sel && sel.t === "k") {
      var s = K.stasiun[sel.id], lain = {};
      s.dok.forEach(function (d) { J[d].ev.forEach(function (e) { if (e !== s.ev) lain[e] = (lain[e] || 0) + 1; }); });
      return kb + '<p class="jb-kicker">Kota ' + esc(s.ev) + " · " + esc(EVF[s.ev]) + "</p><h2>" + esc(s.kode) + " · " + esc(s.nama) + "</h2>" +
        "<p>" + s.dok.length + " dokumen di stasiun ini dipakai juga di kota lain: " + EVS.filter(function (e) { return lain[e]; }).map(function (e) { return pilEv(e, lain[e]); }).join(" ") + "</p>" +
        '<p><button type="button" class="jb-tbl" data-kota="' + s.ev + '">Lihat peta detail Kota ' + esc(s.ev) + " ›</button></p>" +
        perTema(s.dok.map(function (d) { return J[d]; }));
    }
    if (sel && sel.t === "g") {
      var g = garisKota(sel.id), byKota = {};
      g.urut.forEach(function (k) { var st = K.stasiun[k]; (byKota[st.ev] = byKota[st.ev] || []).push(k); });
      return kb + "<h2>" + sw(g.i) + "Jalur " + esc(g.nama) + "</h2><p>" + g.dok.length + " dokumen bertema " + esc(g.nama.toLowerCase()) + " yang dipakai di lebih dari satu kota.</p>" +
        "<h3>Berhenti di</h3>" + EVS.filter(function (e) { return byKota[e]; }).map(function (e) {
          return '<div class="jb-henti">' + pilEv(e) + byKota[e].map(function (k) { var st = K.stasiun[k]; return '<button type="button" class="jb-henti-st" data-k="' + esc(k) + '">' + esc(st.kode) + "</button>"; }).join("") + "</div>";
        }).join("") +
        "<h3>Dokumen</h3><div class=\"jb-daftar-dok\">" + g.dok.map(function (d) { return J[d]; }).sort(function (a, b) { return jml(b) - jml(a); }).map(itemDok).join("") + "</div>";
    }
    if (sel && sel.t === "p") {
      var pr = sel.id.split("|"), ls = D.jalur.filter(function (j) { return j.lintas && j.ev.indexOf(pr[0]) >= 0 && j.ev.indexOf(pr[1]) >= 0; });
      return kb + "<h2>" + pilEv(pr[0]) + " ↔ " + pilEv(pr[1]) + "</h2><p>" + ls.length + " dokumen dipakai di kedua kota. Cukup disiapkan sekali.</p>" + perTema(ls);
    }
    if (S.q) {
      var m = cocokKota(), ld = Object.keys(m.dok).map(function (d) { return J[d]; });
      return "<h2>Hasil cari</h2><p>" + ld.length + " dokumen lintas kegiatan cocok dengan “" + esc(S.q) + "”.</p>" + perTema(ld);
    }
    var tot = Object.keys(K.dok).length;
    return "<h2>Peta antarkota</h2><p>Tiap kegiatan digambar sebagai <b>kota</b>. <b>Stasiun</b> = area, aspek, atau bagian di kota itu. Tiap <b>jalur berwarna</b> = kelompok dokumen (" + tot + " dokumen) yang dipakai di lebih dari satu kota. Klik stasiun untuk melihat dokumennya, atau klik nama kota untuk peta detailnya.</p>" +
      "<h3>Penghubung antarkota</h3><div class=\"jb-pasangan\">" + Object.keys(K.pasangan).map(function (p) { var pr = p.split("|"); return '<button type="button" data-p="' + p + '">' + pilEv(pr[0]) + '<span class="jb-panah">↔</span>' + pilEv(pr[1]) + "<b>" + K.pasangan[p] + "</b> dokumen</button>"; }).join("") + "</div>" +
      "<h3>" + K.garis.length + " jalur</h3><div class=\"jb-daftar-dok\">" + K.garis.map(function (g) { return '<button type="button" class="jb-dokitem" data-g="' + esc(g.t) + '"><span class="jb-dokitem-nama">' + sw(g.i) + "Jalur " + esc(g.nama) + '</span><span class="jb-dokitem-meta jb-redup">' + g.dok.length + " dokumen · " + g.ev.join(", ") + "</span></button>"; }).join("") + "</div>";
  }
  function legendKota() {
    q1("#jb-legenda").hidden = true; return;
    q1("#jb-legenda").innerHTML = '<div class="jb-baris">' + D.peta.KOTA.garis.map(function (g) { return '<span class="jb-key">' + sw(g.i) + esc(g.nama) + "</span>"; }).join("") + "</div>" +
      '<div class="jb-baris"><span class="jb-key"><svg width="16" height="16"><circle class="st" cx="8" cy="8" r="6" stroke-width="2"/></svg>stasiun = area/aspek/bagian; makin besar = makin banyak jalur</span></div><div class="jb-baris jb-redup">Klik nama kota untuk peta detailnya · geser untuk memindah · + / − untuk perbesar</div>';
  }
  function legend() {
    if (kotaAktif()) { legendKota(); return; }
    q1("#jb-legenda").hidden = false;
    var ln = ["Y", "C", "M"].map(function (k) { return '<span class="jb-key"><i style="background:' + TC[k] + '"></i>' + TN[k] + "</span>"; }).join("");
    q1("#jb-legenda").innerHTML = S.view === "LINTAS"
      ? '<div class="jb-baris">' + ln + '</div><div class="jb-baris"><span class="jb-key"><svg width="22" height="22"><circle class="sst sZI" cx="11" cy="11" r="8" stroke-width="2.5"/><text class="ink" x="11" y="14.5" font-size="10" text-anchor="middle" font-weight="700">3</text></svg>jumlah butir di kegiatan itu (? = baru mirip topik)</span><span class="jb-key"><svg width="22" height="12"><line class="tY" x1="0" y1="6" x2="22" y2="6" stroke-width="4"/><circle class="sPEKPPP bg" cx="11" cy="6" r="3" stroke-width="1.5"/></svg>lewat tanpa berhenti</span></div>'
      : '<div class="jb-baris">' + ln + '</div><div class="jb-baris"><span class="jb-key"><svg width="16" height="16"><circle class="st" cx="8" cy="8" r="6" stroke-width="2"/></svg>butir</span><span class="jb-key"><svg width="26" height="12"><rect class="gSAKIP" x="0" y="0" width="11" height="11" rx="2"/><rect class="gPPID" x="13" y="0" width="11" height="11" rx="2"/></svg>juga ke kegiatan lain: Z ZI · P PEKPPP · D PPID · S SAKIP</span></div><div class="jb-baris jb-redup">Geser untuk memindah peta · tombol + / − atau Ctrl + gulir untuk perbesar</div>';
  }
  function panel() {
    var P = q1("#jb-panel"), h = "";
    if (kotaAktif() && !(S.sel && (S.sel.t === "l" || S.sel.t === "s"))) { P.innerHTML = panelKota(); P.scrollTop = 0; return; }
    if (S.sel && S.sel.t === "l") h = '<button type="button" class="jb-kembali" data-kembali>← ' + (S.prev ? "Kembali" : "Daftar jalur") + "</button>" + halamanDok(J[S.sel.id], false);
    else if (S.sel && S.sel.t === "s") h = halamanButir(S.sel.id, false);
    else {
      var list = S.q ? matches().filter(function (x) { return x.t === "l"; }).map(function (x) { return J[x.id]; }) :
        D.jalur.filter(function (j) { return S.view === "LINTAS" ? j.lintas : onView(j.id, S.view); }).sort(function (a, b) { return jml(b) - jml(a); });
      h = (S.view === "LINTAS" ? "<h2>Lintas kegiatan</h2><p>Setiap baris satu dokumen. Angka di lingkaran = jumlah butir yang bisa memakainya di kegiatan itu. Tanda ? = baru mirip topik, belum dihitung.</p>"
        : "<h2>" + S.view + " · " + EVF[S.view] + "</h2><p>Satu garis = satu dokumen yang menyambung minimal dua butir " + S.view + ". Klik garis atau stasiun di peta, atau pilih dari daftar. Garis merah masih perlu koreksi manual, jadi butirnya tidak masuk hitungan.</p>") +
        "<h3>" + list.length + ' dokumen</h3><div class="jb-daftar-dok">' + list.map(function (j) { var he = hitungEv(j); return '<button type="button" class="jb-dokitem" data-d="' + j.id + '"><span class="jb-dokitem-nama">' + esc(j.nama) + '</span><span class="jb-dokitem-meta">' + EVS.filter(function (e) { return he[e]; }).map(function (e) { return pilEv(e, he[e]); }).join("") + "</span></button>"; }).join("") + "</div>";
    }
    P.innerHTML = h; P.scrollTop = 0;
  }
  function bukaStasiun(sid) {
    var ev = D.stasiun[sid].ev;
    if (S.view !== ev && D.peta[ev].stasiun[sid]) { S.sel = null; pilihView(ev, true); }
    S.sel = { t: "s", id: sid }; paint(); panel();
  }

  /* ---------- pintu masuk ---------- */
  function terapkanSub(sub) {
    var p = String(sub || "").split("/");
    if (!p[0]) { S.mode = "dok"; S.butir = null; if (sempit()) S.dok = null; return; }
    if (p[0] === "butir") { S.mode = "dok"; if (p[1] && D.stasiun[p[1]] && SL[p[1]]) { S.butir = p[1]; if (!S.dok || SL[p[1]].indexOf(S.dok) < 0) S.dok = SL[p[1]][0]; } }
    else if (p[0] === "dok") { S.mode = "dok"; if (p[1] && J[p[1]]) { S.dok = p[1]; S.butir = null; } }
    else if (p[0] === "peta") { S.mode = "peta"; var v = String(p[1] || "").toUpperCase(); if (VIEWS.some(function (x) { return x[0] === v; })) S.view = v; if (v === "LINTAS") S.lt = p[2] === "tabel" ? "tabel" : "kota"; }
    else if (VIEWS.some(function (x) { return x[0] === p[0].toUpperCase(); }) && p[0]) { S.mode = "peta"; S.view = p[0].toUpperCase(); }
  }
  window.PintuJalur = {
    sambung: function (sb) { SB = sb; },
    /* el: wadah; sub: "", "dok/<id>", "peta/<zi|pekppp|ppid|sakip|lintas>", "peta/lintas/tabel"; ops: {data, hash} */
    tampil: function (el, sub, versi, ops) {
      if (ops) { if (ops.data) OPS.data = ops.data; if (ops.hash != null) OPS.hash = ops.hash; }
      if (!versi) { var sc = document.querySelector('script[src*="jalur.js"]'), mv = sc && /[?&]v=([\w-]+)/.exec(sc.getAttribute("src")); versi = mv ? mv[1] : "1"; }
      sub = subDariHash(sub);
      if (D && root && el.contains(root) && document.body.contains(root)) {
        if (sub === subTerakhir && S.mode === "dok" && S.dok) detail();   /* bukti baru saja berubah */
        if (sub !== subTerakhir) { subTerakhir = sub; terapkanSub(sub); gantiMode(S.mode, false); if (S.mode === "dok") { q1("#jb-dok-grid").classList.toggle("buka", !!(sub && S.dok)); if (S.dok) { detail(); if (sub && sempit()) gulirDetail(); } } }
        return;
      }
      el.innerHTML = '<p class="gerbang-muat jb-muat"><span class="putar" aria-hidden="true"></span>Memuat jalur bukti…</p>';
      ambil(versi, function () {
        if (!document.body.contains(el)) return;
        if (galat) { el.innerHTML = '<div class="kosong"><p>' + esc(galat) + '</p><p><button class="tombol" type="button" data-jb-ulang>Coba lagi</button></p></div>'; el.querySelector("[data-jb-ulang]").onclick = function () { window.PintuJalur.tampil(el, sub, versi); }; return; }
        subTerakhir = sub; terapkanSub(sub);
        el.innerHTML = kerangka();
        root = el.querySelector(".jb");
        pasangAcara();
        gantiMode(S.mode, false);
        if (S.mode === "dok" && S.dok) { q1("#jb-dok-grid").classList.add("buka"); if (sub && sempit()) gulirDetail(); }
      });
    }
  };
})();
