/* =====================================================================
   PINTU Kukar — Jalur Bukti (sub-menu Satu Bukti)
   Peta gaya KRL: satu jalur = satu dokumen bukti dukung, satu stasiun = satu butir
   penilaian (ZI, PEKPPP, PPID, SAKIP) yang bisa memakai dokumen itu.
   Data statis: assets/data/jalur-bukti.json (katalog + tata letak peta, disusun dari
   instrumen ZI LKE 6403, checklist PEKPPP, kuesioner monev KIP, dan kriteria SAKIP).
   ===================================================================== */
(function () {
  "use strict";
  var EVS = ["ZI", "PEKPPP", "PPID", "SAKIP"];
  var EVC = { ZI: "var(--jb-zi)", PEKPPP: "var(--jb-pk)", PPID: "var(--jb-dd)", SAKIP: "var(--jb-sk)" };
  var EVH = { ZI: "Z", PEKPPP: "P", PPID: "D", SAKIP: "S" };
  var EVF = { ZI: "Zona Integritas", PEKPPP: "PEKPPP (pelayanan publik)", PPID: "PPID (keterbukaan informasi)", SAKIP: "SAKIP (akuntabilitas kinerja)" };
  var TC = { Y: "var(--jb-y)", C: "var(--jb-c)", M: "var(--jb-m)" };
  var TN = { Y: "Yakin", C: "Perlu dicek", M: "Perlu koreksi manual" };
  var RANK = { Y: 3, C: 2, M: 1 };
  var ROM = ["i", "ii", "iii", "iv", "v", "vi", "vii"];
  var VIEWS = [["ZI", "ZI"], ["PEKPPP", "PEKPPP"], ["PPID", "PPID"], ["SAKIP", "SAKIP"], ["LINTAS", "Lintas kegiatan"]];

  var D = null, J = {}, SL = {}, SEV = {}, muat = false, galat = "", antre = [];
  var S = { view: "ZI", sel: null, q: "", filt: { Y: true, C: true, M: true } };
  var vb = { x: 0, y: 0, w: 100, h: 100 };
  var root = null, ro = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function q1(sel) { return root ? root.querySelector(sel) : null; }
  function qa(sel) { return root ? Array.prototype.slice.call(root.querySelectorAll(sel)) : []; }
  function short(s, n) { s = String(s || "").replace(/\s+/g, " "); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  var CW = { ".": 2.7, "–": 6.2, " ": 3 };
  function tw(t, sz) { var w = 0; for (var i = 0; i < t.length; i++) { var ch = t[i]; w += CW[ch] != null ? CW[ch] : /\d/.test(ch) ? 6.1 : /[A-Z]/.test(ch) ? 6.9 : 5.7; } return w * (sz || 12) / 12; }
  function onView(lid, v) { return J[lid].stops.filter(function (s) { return D.stasiun[s.st].ev === v; }).length >= 2; }

  function siapkan(d) {
    D = d;
    D.jalur.forEach(function (j, i) { j.i = i; J[j.id] = j; j.stops.forEach(function (s) { (SL[s.st] = SL[s.st] || []).push(j.id); }); });
    Object.keys(SL).forEach(function (s) { var set = {}; SL[s].forEach(function (l) { J[l].ev.forEach(function (e) { set[e] = 1; }); }); SEV[s] = Object.keys(set); });
  }
  function ambil(versi, lanjut) {
    if (D) { lanjut(); return; }
    antre.push(lanjut);
    if (muat) return;
    muat = true; galat = "";
    fetch("assets/data/jalur-bukti.json?v=" + encodeURIComponent(versi || "1")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { siapkan(d); muat = false; var a = antre; antre = []; a.forEach(function (f) { f(); }); })
      .catch(function () { muat = false; galat = "Data peta jalur gagal dimuat. Periksa koneksi lalu coba lagi."; var a = antre; antre = []; a.forEach(function (f) { f(); }); });
  }

  /* ---------- kerangka ---------- */
  function kerangka() {
    var all = [], n = { Y: 0, C: 0, M: 0 };
    D.jalur.forEach(function (j) { j.stops.forEach(function (s) { all.push(s); n[s.tk]++; }); });
    var lintas = D.jalur.filter(function (j) { return j.lintas; }).length;
    var top = D.jalur.slice().sort(function (a, b) { return b.stops.length - a.stops.length; }).slice(0, 3);
    var tabs = VIEWS.map(function (v) {
      var k = v[0];
      var c = k === "LINTAS" ? lintas : D.jalur.filter(function (j) { return onView(j.id, k); }).length;
      var dot = k === "LINTAS" ? "" : '<span class="jb-evdot" style="background:' + EVC[k] + '"></span>';
      return '<button type="button" role="tab" data-jb-v="' + k + '" aria-selected="false">' + dot + v[1] + "<small>" + c + " jalur</small></button>";
    }).join("");
    var tot = all.length;
    return '<div class="jb">' +
      '<div class="jb-ringkas"><p class="jb-lede">Cukup disiapkan sekali, lalu dipakai di semua stasiunnya. Paling banyak dipakai: <b>' +
      top.map(function (j) { return esc(j.label) + " (" + j.stops.length + " butir)"; }).join(", ") + "</b>.</p>" +
      '<div class="jb-kpi"><div><strong>' + D.jalur.length + '</strong><span>dokumen dipakai ulang</span></div><div><strong>' + lintas + '</strong><span>lintas kegiatan</span></div><div><strong>' + Object.keys(SL).length + "</strong><span>butir terhubung</span></div></div>" +
      '<div class="jb-mix"><span>' + tot + ' keterkaitan butir–dokumen:</span><span class="jb-bar">' + ["Y", "C", "M"].map(function (k) { return '<i style="width:' + (n[k] / tot * 100) + "%;background:" + TC[k] + '"></i>'; }).join("") + "</span>" +
      ["Y", "C", "M"].map(function (k) { return '<span class="jb-key"><i style="background:' + TC[k] + '"></i>' + n[k] + " " + TN[k].toLowerCase() + "</span>"; }).join("") + "</div></div>" +
      '<div class="jb-tabs" role="tablist" aria-label="Pilih peta">' + tabs + "</div>" +
      '<div class="jb-tools">' +
      ["Y", "C", "M"].map(function (k) { return '<button type="button" class="jb-chip" data-jb-f="' + k + '" aria-pressed="' + S.filt[k] + '"><i style="background:' + TC[k] + '"></i>' + TN[k] + "</button>"; }).join("") +
      '<input class="jb-cari" id="jb-q" type="search" placeholder="Cari butir atau dokumen, mis. LAKIN atau 4.2.d" aria-label="Cari butir atau dokumen" value="' + esc(S.q) + '">' +
      '<div class="jb-zoom"><button type="button" data-jb-z="-1" aria-label="Perkecil">−</button><button type="button" data-jb-z="1" aria-label="Perbesar">+</button><button type="button" data-jb-z="0" aria-label="Pas layar">⤢</button></div></div>' +
      '<div class="jb-kerja"><div class="jb-wadah"><div class="jb-peta" id="jb-peta"><svg id="jb-svg" aria-label="Peta jalur bukti dukung"></svg></div><div class="jb-strip" id="jb-strip" hidden></div><div class="jb-legenda" id="jb-legenda"></div><div class="jb-tip" id="jb-tip" hidden></div></div>' +
      '<aside class="jb-panel" id="jb-panel" aria-live="polite"></aside></div>' +
      '<details class="jb-catatan"><summary>Cara membaca, tingkat keyakinan, dan sumber data</summary><div class="jb-catatan-isi">' +
      "<div><h3>Cara membaca</h3><ul><li><b>Jalur</b> adalah satu dokumen induk. Stasiun yang dilewati adalah butir penilaian yang bisa memakai dokumen yang sama.</li><li><b>Warna jalur</b> menunjukkan tingkat keyakinan. Ruas antara dua stasiun memakai warna yang paling lemah dari kedua ujungnya.</li><li><b>Kotak kecil berhuruf</b> di samping kode butir (Z ZI, P PEKPPP, D PPID, S SAKIP) berarti butir itu juga terhubung ke kegiatan lain; lihat tab <b>Lintas kegiatan</b>.</li><li>Klik jalur atau stasiun untuk melihat bukti yang diminta tiap butir, alasan penilaian, dan apakah file yang sama sudah ada di folder Kukar.</li></ul></div>" +
      '<div><h3>Tingkat keyakinan</h3><ul><li><b style="color:var(--jb-y)">Yakin</b>: dokumen yang sama disebut eksplisit di instrumen kedua butir. Butir itu bisa saja masih butuh dokumen lain.</li><li><b style="color:var(--jb-c)">Perlu dicek</b>: dokumennya sama, tetapi ada beda tahun, periode, format (file, tautan, atau unggahan medsos), atau cakupan.</li><li><b style="color:var(--jb-m)">Perlu koreksi manual</b>: kaitan ditarik dari kesamaan topik; instrumen tidak menyebut dokumen yang sama. PIC perlu memutuskan.</li><li><b>Sudah ada di folder</b>: file bernama sama ditemukan di folder bukti Kukar untuk butir-butir itu. <b>Tautan PPID sama</b>: isian monev KIP Kukar memakai link yang sama.</li></ul></div>' +
      "<div><h3>Sumber dan batasan</h3><ul><li><b>ZI</b>: LKE 6403 (kolom bukti dukung dan daftar file di folder tiap butir).</li><li><b>PEKPPP</b>: checklist instrumen dari BPS Provinsi (31 indikator beserta sub-bukti).</li><li><b>PPID</b>: kuesioner monev keterbukaan informasi beserta isian dan tautan Kukar.</li><li><b>SAKIP</b>: kriteria PermenPANRB 88/2021 dengan data dukung per kriteria dari pedoman evaluasi AKIP Kemendikbudristek (2022), ditambah isi folder Monitoring Kinerja Triwulanan Kukar. Nomor kriteria di LKE Inspektorat BPS bisa berbeda; cocokkan lewat judul kriteria.</li><li>Disusun " + esc(D.meta && D.meta.dibuat ? tglIndo(D.meta.dibuat) : "") + ".</li></ul></div></div></details></div>";
  }
  function tglIndo(iso) { var b = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]; var p = String(iso).split("-"); return p.length === 3 ? (+p[2]) + " " + b[+p[1] - 1] + " " + p[0] : iso; }

  function pasangAcara() {
    q1(".jb-tabs").onclick = function (e) { var b = e.target.closest("button"); if (b) pilihView(b.getAttribute("data-jb-v"), true); };
    qa(".jb-chip").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-jb-f"); S.filt[k] = !S.filt[k]; b.setAttribute("aria-pressed", S.filt[k]); paint(); }; });
    q1("#jb-q").oninput = function (e) { S.q = e.target.value.trim().toLowerCase(); S.sel = null; paint(); panel(); };
    q1(".jb-zoom").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; var z = +b.getAttribute("data-jb-z"); if (z === 0) fit(); else zoomAt(z > 0 ? 1.35 : 1 / 1.35); };
    setupPan();
    if (ro) ro.disconnect();
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!root || !document.body.contains(root)) { ro.disconnect(); return; } if (S.view === "LINTAS") drawStrip(); else fit(); }); ro.observe(q1(".jb-wadah")); }
  }
  function pilihView(v, ubahHash) {
    if (S.sel && S.sel.t === "l" && v !== "LINTAS" && !onView(S.sel.id, v)) S.sel = null;
    if (S.sel && S.sel.t === "s" && D.stasiun[S.sel.id].ev !== v) S.sel = null;
    S.view = v;
    if (ubahHash && history.replaceState) history.replaceState(null, "", "#/evaluasi/jalur/" + v.toLowerCase());
    qa(".jb-tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-jb-v") === v ? "true" : "false"); });
    var net = v !== "LINTAS";
    q1("#jb-peta").hidden = !net; q1("#jb-strip").hidden = net; q1(".jb-zoom").style.visibility = net ? "visible" : "hidden";
    if (net) drawNet(); else drawStrip();
    legend(); paint(); panel();
  }

  /* ---------- peta jaringan per kegiatan ---------- */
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
      out.push('<text class="lbl" x="' + s.lx + '" y="' + s.ly + '" data-s="' + esc(sid) + '">' + esc(s.t) + "</text>");
      var oth = (SEV[sid] || []).filter(function (e) { return e !== S.view; });
      var x = s.lx + tw(s.t) + 4, y = s.ly - 10;
      oth.forEach(function (e) { out.push('<g class="tr" data-s="' + esc(sid) + '"><rect class="g' + e + '" x="' + x + '" y="' + y + '" width="11" height="11" rx="2"/><text x="' + (x + 5.5) + '" y="' + (y + 8.6) + '" class="ink-putih" font-size="8.5" font-weight="700" text-anchor="middle">' + EVH[e] + "</text></g>"); x += 13; });
    });
    out.push("</g>");
    q1("#jb-svg").innerHTML = out.join("");
    fit();
  }
  function fit() {
    if (!D || S.view === "LINTAS" || !root) return;
    var b = D.peta[S.view].box, el = q1("#jb-peta"), cw = el.clientWidth || 800, ch = el.clientHeight || 600;
    var bw = b[2] - b[0], bh = b[3] - b[1], k = Math.min(cw / bw, ch / bh);
    vb.w = cw / k; vb.h = ch / k; vb.x = b[0] - (vb.w - bw) / 2; vb.y = b[1] - (vb.h - bh) / 2; setVB();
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
    var g = t.closest("[data-s],[data-l]"); if (!g) return null;
    return g.getAttribute("data-s") ? { t: "s", id: g.getAttribute("data-s") } : { t: "l", id: g.getAttribute("data-l") };
  }
  var hovL = null;
  function unhov() { if (hovL) qa('#jb-svg .e[data-l="' + hovL + '"]').forEach(function (x) { x.classList.remove("hov"); }); hovL = null; }
  function letakTip(e, h) {
    var tip = q1("#jb-tip"), r = q1(".jb-wadah").getBoundingClientRect();
    tip.innerHTML = h; tip.hidden = false;
    var x = e.clientX - r.left + 14; if (x + 300 > r.width) x = Math.max(8, e.clientX - r.left - 310);
    tip.style.left = x + "px"; tip.style.top = (e.clientY - r.top + 14) + "px";
  }
  function hover(e) {
    var t = target(e); unhov();
    if (!t) { q1("#jb-tip").hidden = true; return; }
    if (t.t === "l") { hovL = t.id; qa('#jb-svg .e[data-l="' + t.id + '"]').forEach(function (x) { x.classList.add("hov"); }); var j = J[t.id]; letakTip(e, "<b>" + esc(j.nama) + "</b><br>" + j.stops.length + " butir · " + j.ev.join(", ")); }
    else { var s = D.stasiun[t.id]; letakTip(e, "<b>" + esc(s.ev) + " " + esc(s.kode) + "</b> · " + (SL[t.id] || []).length + " jalur<br>" + esc(short(s.judul, 120))); }
  }
  function pick(e) {
    var t = target(e);
    S.sel = t && !(S.sel && S.sel.t === t.t && S.sel.id === t.id) ? t : null;
    q1("#jb-tip").hidden = true; paint(); panel();
  }
  function matches() {
    if (!S.q) return [];
    var out = [], v = S.view;
    D.jalur.forEach(function (j) { if ((j.nama + " " + j.label + " " + j.ket).toLowerCase().indexOf(S.q) >= 0 && (v === "LINTAS" ? j.lintas : onView(j.id, v))) out.push({ t: "l", id: j.id }); });
    Object.keys(D.stasiun).forEach(function (sid) {
      var s = D.stasiun[sid];
      if (v !== "LINTAS" && (s.ev !== v || !D.peta[v].stasiun[sid])) return;
      if ((s.kode + " " + s.judul + " " + (s.bukti || []).join(" ")).toLowerCase().indexOf(S.q) >= 0) out.push({ t: "s", id: sid });
    });
    return out;
  }
  function paint() {
    if (!root) return;
    if (S.view === "LINTAS") { paintStrip(); return; }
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

  /* ---------- diagram rute lintas kegiatan ---------- */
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
      if (row.g) { o.push('<text class="ink-redup" x="8" y="' + (row.y + 20) + '" font-size="13" font-weight="700">' + esc(row.g) + "</text>"); return; }
      var r = row.r, j = J[r.l], yy = row.y + RH / 2;
      o.push('<g class="trow" data-l="' + r.l + '"><rect class="row-bg" x="0" y="' + row.y + '" width="' + W + '" height="' + RH + '" rx="6"/>');
      var idx = []; cols.forEach(function (c, i) { if (r.per[c]) idx.push(i); });
      for (var k = 0; k < idx.length - 1; k++) {
        var a = cols[idx[k]], b = cols[idx[k + 1]];
        var c = RANK[r.per[a].c] <= RANK[r.per[b].c] ? r.per[a].c : r.per[b].c;
        o.push('<line class="e t' + c + '" data-c="' + c + '" x1="' + cx(idx[k]) + '" y1="' + yy + '" x2="' + cx(idx[k + 1]) + '" y2="' + yy + '" style="stroke-width:5.5px"/>');
        for (var m = idx[k] + 1; m < idx[k + 1]; m++) o.push('<circle class="s' + cols[m] + ' bg" cx="' + cx(m) + '" cy="' + yy + '" r="3.2" stroke-width="1.6"/>');
      }
      var bw = tw(j.label, 11) + 14;
      o.push('<rect class="badge-lj" x="8" y="' + (yy - 9) + '" width="' + bw + '" height="18" rx="9"/><text class="ink-bg" x="' + (8 + bw / 2) + '" y="' + (yy + 4) + '" font-size="11" font-weight="700" text-anchor="middle">' + esc(j.label) + "</text>");
      if (!narrow) o.push('<text class="ink-redup" x="' + (16 + bw) + '" y="' + (yy + 4.5) + '" font-size="12.5">' + esc(short(j.nama, Math.max(8, Math.floor((LW - bw - 30) / 6)))) + "</text>");
      idx.forEach(function (i) {
        var p = r.per[cols[i]];
        o.push('<circle class="sst s' + cols[i] + '" cx="' + cx(i) + '" cy="' + yy + '" r="11"/><text class="ink" x="' + cx(i) + '" y="' + (yy + 4.3) + '" font-size="12" font-weight="700" text-anchor="middle">' + p.n + "</text>");
        if (!narrow && CWd > 150) {
          var codes = p.st.map(function (s) { return D.stasiun[s].kode.replace("-", "–"); });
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
      var j = J[g.getAttribute("data-l")];
      letakTip(e, "<b>" + esc(j.nama) + "</b><br>" + j.ev.map(function (ev) { return ev + ": " + j.stops.filter(function (s) { return D.stasiun[s.st].ev === ev; }).length; }).join(" · ") + " butir");
    });
    svg.addEventListener("mouseleave", function () { q1("#jb-tip").hidden = true; });
    paintStrip();
  }
  function paintStrip() {
    var svg = q1("#jb-stripsvg"); if (!svg) return;
    var m = null;
    if (S.q) { m = {}; matches().forEach(function (x) { if (x.t === "l") m[x.id] = 1; else (SL[x.id] || []).forEach(function (l) { m[l] = 1; }); }); }
    Array.prototype.slice.call(svg.querySelectorAll(".trow")).forEach(function (g) {
      var id = g.getAttribute("data-l"), es = Array.prototype.slice.call(g.querySelectorAll(".e"));
      es.forEach(function (e) { e.classList.toggle("off", !S.filt[e.getAttribute("data-c")]); });
      var visible = !es.length || es.some(function (e) { return S.filt[e.getAttribute("data-c")]; });
      g.style.opacity = !visible ? 0.25 : m && !m[id] ? 0.18 : 1;
      g.querySelector(".row-bg").classList.toggle("on", !!(S.sel && S.sel.t === "l" && S.sel.id === id));
    });
  }

  /* ---------- legenda & panel ---------- */
  function legend() {
    var ln = ["Y", "C", "M"].map(function (k) { return '<span class="jb-key"><i style="background:' + TC[k] + '"></i>' + TN[k] + "</span>"; }).join("");
    q1("#jb-legenda").innerHTML = S.view === "LINTAS"
      ? '<div class="jb-baris">' + ln + '</div><div class="jb-baris"><span class="jb-key"><svg width="22" height="22"><circle class="sst sZI" cx="11" cy="11" r="8" stroke-width="2.5"/><text class="ink" x="11" y="14.5" font-size="10" text-anchor="middle" font-weight="700">3</text></svg>jumlah butir di kegiatan itu</span><span class="jb-key"><svg width="22" height="12"><line class="tY" x1="0" y1="6" x2="22" y2="6" stroke-width="4"/><circle class="sPEKPPP bg" cx="11" cy="6" r="3" stroke-width="1.5"/></svg>lewat tanpa berhenti</span></div>'
      : '<div class="jb-baris">' + ln + '</div><div class="jb-baris"><span class="jb-key"><svg width="16" height="16"><circle class="st" cx="8" cy="8" r="6" stroke-width="2"/></svg>butir</span><span class="jb-key"><svg width="26" height="12"><rect class="gSAKIP" x="0" y="0" width="11" height="11" rx="2"/><rect class="gPPID" x="13" y="0" width="11" height="11" rx="2"/></svg>juga ke kegiatan lain: Z ZI · P PEKPPP · D PPID · S SAKIP</span></div><div class="jb-baris jb-redup">Geser untuk memindah peta · tombol + / − atau Ctrl + gulir untuk perbesar</div>';
  }
  function evTag(e) { return '<span class="jb-tag" style="background:' + EVC[e] + '">' + e + "</span>"; }
  function stopText(s) {
    var v = D.stasiun[s.st];
    if (s.slot && s.slot.length) return s.slot.map(function (i) { return "(" + ROM[i - 1] + ") " + esc(v.bukti[i - 1]); }).join("<br>");
    if (v.ev === "SAKIP") return esc(v.judul) + '<br><span class="jb-redup">Data dukung: ' + esc(v.bukti.join("; ")) + "</span>";
    return esc(v.judul);
  }
  function proofs(s) {
    var o = [];
    if (s.folder) o.push('<span class="jb-bukti" title="' + esc(s.folder.join(" | ")) + '">Sudah ada di folder Kukar: ' + esc(short(s.folder[0], 60)) + (s.folder.length > 1 ? " (+" + (s.folder.length - 1) + ")" : "") + "</span>");
    if (s.linkSama) o.push('<span class="jb-bukti">Tautan PPID sama: ' + esc(short(s.linkSama[0].replace(/^https?:\/\//, ""), 60)) + "</span>");
    return o.join(" ");
  }
  function lineCard(j) {
    var n = { Y: 0, C: 0, M: 0 }; j.stops.forEach(function (s) { n[s.tk]++; });
    return '<button type="button" class="jb-item" data-go-l="' + j.id + '"><span class="jb-t">' + esc(j.nama) + '</span><span class="jb-s">' + j.stops.length + " butir · " + j.ev.join(", ") +
      ' · <span style="color:var(--jb-y)">' + n.Y + '</span>/<span style="color:var(--jb-c)">' + n.C + '</span>/<span style="color:var(--jb-m)">' + n.M + "</span></span></button>";
  }
  function panel() {
    var P = q1("#jb-panel"), h = "";
    if (S.sel && S.sel.t === "l") h = lineDetail(J[S.sel.id]);
    else if (S.sel && S.sel.t === "s") h = stationDetail(S.sel.id);
    else if (S.q) {
      var m = matches();
      h = "<h2>Hasil pencarian</h2><p class=\"jb-redup\">" + (m.length ? m.length + " hasil di tab ini." : "Tidak ada yang cocok di tab ini. Coba tab lain atau kata yang lebih pendek.") + '</p><div class="jb-daftar">' +
        m.slice(0, 40).map(function (x) { return x.t === "l" ? lineCard(J[x.id]) : '<button type="button" class="jb-item" data-go-s="' + esc(x.id) + '"><span class="jb-t">' + evTag(D.stasiun[x.id].ev) + " " + esc(D.stasiun[x.id].kode) + '</span><span class="jb-s">' + esc(short(D.stasiun[x.id].judul, 110)) + "</span></button>"; }).join("") + "</div>";
    } else {
      var list = D.jalur.filter(function (j) { return S.view === "LINTAS" ? j.lintas : onView(j.id, S.view); }).sort(function (a, b) { return b.stops.length - a.stops.length; });
      h = (S.view === "LINTAS"
        ? "<h2>Lintas kegiatan</h2><p>Setiap baris satu dokumen. Lingkaran di kolom kegiatan berisi jumlah butir yang memakai dokumen itu. Kolom diurutkan supaya jalur paling sedikit melompati kegiatan.</p>"
        : "<h2>" + EVF[S.view] + "</h2><p>Jalur yang punya minimal dua butir " + S.view + ". Klik jalur atau stasiun di peta, atau pilih dari daftar.</p>") +
        "<h3>" + list.length + ' jalur, terbanyak dipakai dulu</h3><div class="jb-daftar">' + list.map(lineCard).join("") + "</div>";
    }
    P.innerHTML = h; P.scrollTop = 0;
    Array.prototype.slice.call(P.querySelectorAll("[data-go-l]")).forEach(function (b) { b.onclick = function () { S.sel = { t: "l", id: b.getAttribute("data-go-l") }; paint(); panel(); }; });
    Array.prototype.slice.call(P.querySelectorAll("[data-go-s]")).forEach(function (b) { b.onclick = function () { bukaStasiun(b.getAttribute("data-go-s")); }; });
    Array.prototype.slice.call(P.querySelectorAll("[data-kembali]")).forEach(function (b) { b.onclick = function () { S.sel = null; paint(); panel(); }; });
  }
  function bukaStasiun(sid) {
    var ev = D.stasiun[sid].ev;
    if (S.view !== ev && D.peta[ev].stasiun[sid]) { S.sel = null; pilihView(ev, true); }
    S.sel = { t: "s", id: sid }; paint(); panel();
  }
  function lineDetail(j) {
    var n = { Y: 0, C: 0, M: 0 }; j.stops.forEach(function (s) { n[s.tk]++; });
    var h = '<button type="button" class="jb-kembali" data-kembali>← Daftar jalur</button><h2>' + esc(j.nama) + '</h2><p class="jb-redup">' + esc(j.tema) + " · " + j.stops.length + " butir · " + j.ev.join(", ") + "</p><p>" + esc(j.ket) + "</p>" +
      '<p class="jb-redup"><span style="color:var(--jb-y)">' + n.Y + ' yakin</span> · <span style="color:var(--jb-c)">' + n.C + ' perlu dicek</span> · <span style="color:var(--jb-m)">' + n.M + " koreksi manual</span>. Butir pertama adalah rujukan dokumen induk.</p>";
    EVS.forEach(function (e) {
      var ss = j.stops.filter(function (s) { return D.stasiun[s.st].ev === e; }); if (!ss.length) return;
      h += "<h3>" + evTag(e) + " " + ss.length + " butir</h3>";
      h += ss.map(function (s) {
        var v = D.stasiun[s.st], ref = s === j.stops[0];
        return '<div class="jb-stop"><span class="jb-dot" style="background:' + TC[s.tk] + '" title="' + TN[s.tk] + '"></span><div><button type="button" class="jb-kode" data-go-s="' + esc(s.st) + '">' + esc(v.kode) + '</button> <span class="jb-redup jb-kecil">' + esc(short(v.kel, 46)) + (ref ? " · rujukan" : "") + '</span><div class="jb-teks">' + stopText(s) + "</div>" +
          (s.alasan.length ? '<div class="jb-alasan">' + esc(s.alasan.join(" ")) + "</div>" : "") + proofs(s) + "</div></div>";
      }).join("");
    });
    return h;
  }
  function stationDetail(sid) {
    var v = D.stasiun[sid];
    var h = '<button type="button" class="jb-kembali" data-kembali>← Daftar jalur</button><p style="margin:0">' + evTag(v.ev) + ' <span class="jb-redup">' + esc(v.kel) + "</span></p><h2>" + esc(v.kode) + "</h2>" + (v.ev === "SAKIP" ? "" : "<p>" + esc(v.judul) + "</p>");
    if (v.ev === "ZI") h += "<h3>Bukti yang diminta LKE</h3>" + v.bukti.map(function (b, i) { return '<p class="jb-teks">(' + ROM[i] + ") " + esc(b) + "</p>"; }).join("");
    if (v.ev === "PEKPPP") h += (v.kriteria ? '<p class="jb-redup jb-teks">Kriteria: ' + esc(v.kriteria) + "</p>" : "") + (v.bukti.length ? "<h3>Sub-bukti</h3>" + v.bukti.map(function (b, i) { return '<p class="jb-teks">' + (i + 1) + ". " + esc(b) + "</p>"; }).join("") : "");
    if (v.ev === "SAKIP") h += "<h3>Kriteria</h3>" + v.kriteria.map(function (k) { return '<p class="jb-teks"><b>' + esc(k.no) + "</b> " + esc(k.teks) + '<br><span class="jb-redup">Data dukung: ' + esc(k.dd) + "</span></p>"; }).join("");
    if (v.ev === "PPID") {
      if (v.induk) h += '<p class="jb-redup jb-teks">Pertanyaan induk: ' + esc(v.induk) + "</p>";
      if (v.rincian) h += v.rincian.map(function (r) { return '<p class="jb-teks"><b>' + esc(r.kode) + "</b> " + esc(r.teks) + "</p>"; }).join("");
      if (v.link && v.link.length) h += "<h3>Tautan di isian Kukar</h3>" + v.link.slice(0, 6).map(function (l) { return '<p class="jb-teks jb-pecah"><a href="' + esc(l) + '" target="_blank" rel="noopener">' + esc(l.replace(/^https?:\/\//, "")) + "</a></p>"; }).join("");
    }
    var ls = (SL[sid] || []).map(function (id) { return J[id]; });
    h += "<h3>" + ls.length + " jalur lewat stasiun ini</h3>";
    h += ls.map(function (j) {
      var me = j.stops.filter(function (s) { return s.st === sid; })[0], others = j.stops.filter(function (s) { return s.st !== sid; });
      return '<div class="jb-stop"><span class="jb-dot" style="background:' + TC[me.tk] + '" title="' + TN[me.tk] + '"></span><div><button type="button" class="jb-kode" data-go-l="' + j.id + '">' + esc(j.nama) + "</button>" +
        (me.slot.length && v.ev === "ZI" ? '<span class="jb-redup jb-kecil"> · bukti (' + me.slot.map(function (i) { return ROM[i - 1]; }).join(", ") + ")</span>" : "") +
        (me.alasan.length ? '<div class="jb-alasan">' + esc(me.alasan.join(" ")) + "</div>" : "") + proofs(me) +
        '<div class="jb-chips">' + others.map(function (s) { return '<button type="button" class="jb-mini" data-go-s="' + esc(s.st) + '" style="border-color:' + TC[s.tk] + '">' + EVH[D.stasiun[s.st].ev] + " " + esc(D.stasiun[s.st].kode) + "</button>"; }).join("") + "</div></div></div>";
    }).join("");
    return h;
  }

  /* ---------- pintu masuk dari app.js ---------- */
  window.PintuJalur = {
    /* el: wadah; sub: zi|pekppp|ppid|sakip|lintas; versi: penanda rilis untuk cache data */
    tampil: function (el, sub, versi) {
      if (!versi) { var sc = document.querySelector('script[src*="jalur.js"]'), mv = sc && /[?&]v=([\w-]+)/.exec(sc.getAttribute("src")); versi = mv ? mv[1] : "1"; }
      var v = String(sub || "").toUpperCase();
      if (!VIEWS.some(function (x) { return x[0] === v; })) v = S.view || "ZI";
      if (D && root && el.contains(root) && document.body.contains(root)) { if (v !== S.view) pilihView(v, false); return; }
      el.innerHTML = '<p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Memuat peta jalur bukti…</p>';
      ambil(versi, function () {
        if (!document.body.contains(el)) return;
        if (galat) { el.innerHTML = '<div class="kosong"><p>' + esc(galat) + '</p><p><button class="tombol" type="button" data-jb-ulang>Coba lagi</button></p></div>'; el.querySelector("[data-jb-ulang]").onclick = function () { window.PintuJalur.tampil(el, sub, versi); }; return; }
        el.innerHTML = kerangka();
        root = el.querySelector(".jb");
        pasangAcara();
        pilihView(v, false);
      });
    }
  };
})();
