/* =====================================================================
   PINTU Kukar: bagian "Hari ini" di beranda
   Daftar pendek berisi hal yang perlu dikerjakan pegawai yang sedang masuk.
   Sumber: aksi "hariIni" di Apps Script dan Google Sheet status publikasi DLS.
   Pemakaian: window.PINTU_HARI_INI.tampil(wadah, H). Aman dipanggil berulang.
   ===================================================================== */
(function () {
  "use strict";
  var MENIT = 60000, HARI_MS = 86400000;
  var MAKS = 6, MAKS_DLS = 3, MAKS_MONEV = 3, BATAS_DLS = 14, BATAS_MONEV = 3, LAMA_CAIR = 30;
  var UMUR = 15 * MENIT, UMUR_SEBAGIAN = 3 * MENIT, JEDA_GAGAL = MENIT, TUNGGU_DLS = 6000;
  var KUNCI = "pintu-hari-ini|", KUNCI_UKUR = "pintu-hari-ini-ukur";
  var HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  var BULAN_KATA = {};
  [["jan", "januari", "january"], ["feb", "februari", "pebruari", "february"], ["mar", "maret", "march"], ["apr", "april"], ["mei", "may"], ["jun", "juni", "june"],
    ["jul", "juli", "july"], ["agu", "ags", "agt", "agust", "agustus", "aug", "august"], ["sep", "sept", "september"], ["okt", "oktober", "oct", "october"],
    ["nov", "nop", "november", "nopember"], ["des", "desember", "dec", "december"]].forEach(function (l, i) { l.forEach(function (k) { BULAN_KATA[k] = i; }); });

  /* ---------------- tanggal ---------------- */
  function tglSah(th, bl, hr) {
    if (th < 100) th += 2000;
    if (th < 2020 || th > 2099) return null;
    var d = new Date(th, bl, hr);
    return d.getMonth() === bl && d.getDate() === hr ? d : null;
  }
  /* Membaca tanggal yang ditulis orang: "Date(2027,1,26)" dari gviz (bulan mulai 0), "26 Februari 2027",
     "Jumat, 26 Feb 2027", "26/02/2027", "26-2-27", "2027-02-26", "Feb 26, 2027", nomor seri Sheet.
     "Februari 2027" tanpa tanggal dianggap akhir bulan, sama dengan tglIndo di app.js. */
  function bacaTgl(x) {
    if (x == null || x === "") return null;
    if (typeof x === "number") return x > 43000 && x < 73000 ? new Date(1899, 11, 30 + Math.floor(x)) : null;
    var t = String(x).toLowerCase().replace(/\s+/g, " ").trim(), m;
    if ((m = /^date\((\d{4}), ?(\d{1,2}), ?(\d{1,2})/.exec(t))) return tglSah(+m[1], +m[2], +m[3]);
    if ((m = /(?:^|\D)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(t))) return tglSah(+m[1], +m[2] - 1, +m[3]);
    if ((m = /(?:^|\D)(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/.exec(t))) return tglSah(+m[3], +m[2] - 1, +m[1]) || tglSah(+m[3], +m[1] - 1, +m[2]);
    var kata = /[a-z]{3,}/g, hasil = null, k;
    while (!hasil && (k = kata.exec(t))) {
      if (!Object.prototype.hasOwnProperty.call(BULAN_KATA, k[0])) continue;
      var bl = BULAN_KATA[k[0]], depan = t.slice(0, k.index), ekor = t.slice(k.index + k[0].length), a, b;
      if ((a = /^\W*(\d{1,2}),? (\d{4})(?!\d)/.exec(ekor))) { hasil = tglSah(+a[2], bl, +a[1]); continue; }
      a = /^[^\da-z]*(\d{4}|\d{2})(?!\d)/.exec(ekor);
      if (!a) continue;
      b = /(?:^|\D)(\d{1,2})[^\da-z]*$/.exec(depan);
      if (b) hasil = tglSah(+a[1], bl, +b[1]);
      else { var awal = tglSah(+a[1], bl, 1); hasil = awal && new Date(awal.getFullYear(), bl + 1, 0); }
    }
    return hasil;
  }
  function selisihHari(a, b) { return Math.round((a - b) / HARI_MS); }
  /* Mundur n hari kerja dari tanggal d. Hari kerja = Senin sampai Jumat.
     Libur nasional dan cuti bersama TIDAK dihitung, jadi pada pekan yang ada liburnya
     tenggat sebenarnya bisa lebih awal dari yang tampil. */
  function mundurHariKerja(d, n) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    while (n > 0) { x.setDate(x.getDate() - 1); if (x.getDay() % 6) n--; }
    return x;
  }
  function tglTeks(d, tanpaTahun) { return d.getDate() + " " + BULAN[d.getMonth()] + (tanpaTahun ? "" : " " + d.getFullYear()); }
  function sisaTeks(n) { return n < 0 ? -n + " hari lewat" : n === 0 ? "Hari ini" : n === 1 ? "Besok" : n + " hari lagi"; }
  function gabung(l) { return l.length < 2 ? l.join("") : l.length === 2 ? l.join(" dan ") : l.slice(0, -1).join(", ") + ", dan " + l[l.length - 1]; }

  /* ---------------- menyusun baris ----------------
     Satu baris: { s: sumber, u: urutan (kecil = lebih mendesak), w: waktu, n: nada warna, j: judul, r: rincian, ke: tujuan }
     Ribuan pada u: 1 lewat tenggat, 2 jatuh tempo sampai 3 hari, 3 masih menunggu, 4 tanpa tenggat. */
  function barisPerjadin(p, kini) {
    /* perjalanan dari tahun anggaran yang sudah lewat tidak bisa dicairkan lagi */
    var belum = ((p && p.ada && p.belum) || []).filter(function (b) { var d = bacaTgl(b.selesai || b.mulai); return !d || d.getFullYear() >= kini.getFullYear(); }), tua = null, x = null;
    belum.forEach(function (b) {
      var d = bacaTgl(b.selesai || b.mulai), h = d ? selisihHari(kini, d) : null;
      if (h != null && h >= 0 && (tua == null || h > tua)) { tua = h; x = { ket: b.ket, tgl: d }; }
    });
    if (tua == null) return [];   /* belum ada perjalanan yang selesai, jadi belum ada yang ditunggu */
    var ket = String(x.ket || "").replace(/\s+/g, " ").trim();
    return [{ s: "perjadin", u: tua > LAMA_CAIR ? 1000 : 3000, w: tua ? tua + " hari menunggu" : "Baru selesai", n: tua > LAMA_CAIR ? "lewat" : "",
      j: belum.length + " perjalanan dinasmu belum cair",
      r: (belum.length > 1 ? "Terlama: " : "") + (ket ? ket.slice(0, 90) + ", " : "") + "selesai " + tglTeks(x.tgl), ke: "#/surat/pencairan" }];
  }

  function rapiKolom(k) { return String(k == null ? "" : k).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function kolomDls(nama) {
    var k = nama.map(rapiKolom);
    function cari(pola, kecuali) { for (var i = 0; i < k.length; i++) if (pola.test(k[i]) && !(kecuali && kecuali.test(k[i]))) return i; return -1; }
    function pertama() { for (var i = 0; i < arguments.length; i++) if (arguments[i] > -1) return arguments[i]; return -1; }
    var bukanTahap = /target|batas|tenggat|jadwal|catatan|keterangan|link|nomor/, bukanRilis = /pola|acuan|realisasi|catatan|status|sprp|spnsr|draf/;
    return {
      judul: pertama(cari(/judul/), cari(/publikasi/, /nomor|\bno\b|katalog|status|jenis|tim|target|tanggal/)),
      tim: cari(/\btim\b|penyusun/),
      sprp: cari(/\bsprp\b/, bukanTahap),
      draft: cari(/\bdraft?\b|\bnaskah\b/, bukanTahap),
      spnsr: cari(/\bspnsr\b/, bukanTahap),
      status: pertama(cari(/^status$/), cari(/\bstatus\b/)),
      rilis: pertama(cari(/(target|jadwal|rencana)\b.*\b(rilis|terbit)/, bukanRilis), cari(/\b(rilis|terbit)\b/, bukanRilis))
    };
  }
  /* jawaban gviz -> { kolom: [nama], baris: [[{v, f}]] } */
  function tabelGviz(r) {
    var kol = r.table.cols.map(function (c) { return String((c && c.label) || "").trim(); });
    var isi = r.table.rows.map(function (row) { return (row.c || []).map(function (c) { return c ? { v: c.v, f: c.f } : null; }); });
    for (var i = 0; i < 5 && kolomDls(kol).judul < 0 && isi.length; i++) kol = isi.shift().map(selTeks);   /* judul kolom ikut terbaca sebagai isi */
    return { kolom: kol, baris: isi };
  }
  function selTeks(c) { return !c ? "" : String(c.f != null ? c.f : c.v == null ? "" : c.v).trim(); }
  function selTgl(c) { return c ? bacaTgl(c.v) || bacaTgl(c.f) : null; }
  function isiTahap(c) {   /* sel SPRP/Draft/SPNSR: OK, Revisi, -, kosong, tanggal terima, tautan */
    var t = selTeks(c).toLowerCase();
    if (!t || !/[a-z0-9✓✔√]/.test(t) || t === "0" || t === "x") return "";
    if (/revisi|perbaik/.test(t)) return "revisi";
    return /belum|tidak|false|menunggu|kosong|perlu/.test(t) ? "" : "ok";
  }
  function batasTahap(langkah) {
    var b = { sprp: 5, draft: 5, spnsr: 3 };
    (langkah || []).forEach(function (l) {
      var n = /(\d+)\s*hari kerja/i.exec(l.batas || ""), nm = rapiKolom(l.nama);
      if (n) ["sprp", "draft", "spnsr"].forEach(function (k) { if (nm.indexOf(k) === 0) b[k] = +n[1]; });
    });
    return b;
  }
  function barisDls(tabel, langkah, kini) {
    var K = kolomDls(tabel.kolom), batas = batasTahap(langkah), hasil = [];
    if (K.judul < 0 || K.rilis < 0) throw new Error("Kolom judul atau target rilis tidak ada.");
    tabel.baris.forEach(function (b) {
      var judul = selTeks(b[K.judul]), rilis = selTgl(b[K.rilis]), st = K.status > -1 ? selTeks(b[K.status]).toLowerCase() : "";
      if (!judul || !rilis || /batal|ditunda/.test(st) || (/rilis|terbit/.test(st) && !/menunggu|belum|siap/.test(st))) return;
      /* kolom Status dipakai kalau sel tahapnya belum sempat diisi */
      var siap = /siap|menunggu rilis/.test(st) && !/belum/.test(st), dariStatus = { sprp: siap || /sprp ok|diperiksa|revisi|spnsr/.test(st), draft: siap || /diperiksa|spnsr/.test(st), spnsr: siap || /spnsr ok/.test(st) };
      var kurang = [], dekat = null;
      ["sprp", "draft", "spnsr"].forEach(function (k) {
        var isi = K[k] > -1 ? isiTahap(b[K[k]]) : "";
        if (isi === "ok" || (!isi && dariStatus[k])) return;
        var tgl = mundurHariKerja(rilis, batas[k]), ulang = isi === "revisi" || (k === "draft" && /revisi/.test(st));
        kurang.push({ nama: (ulang ? "revisi " : "") + (k === "draft" ? "draft" : k.toUpperCase()), sisa: selisihHari(tgl, kini) });
        if (dekat == null || kurang[kurang.length - 1].sisa < dekat) dekat = kurang[kurang.length - 1].sisa;
      });
      var tim = K.tim > -1 ? selTeks(b[K.tim]) : "", tugas, rinci = judul + ", rilis " + tglTeks(rilis, rilis.getFullYear() === kini.getFullYear()) +
        (/^(tim|subbag|seksi|fungsi)/i.test(tim) ? ". " + tim.slice(0, 50) : "");   /* hanya nama tim; kalau kolomnya berisi nama orang, tidak ditampilkan */
      if (kurang.length) tugas = "Kirim " + gabung(kurang.filter(function (x) { return x.sisa <= Math.max(dekat, 0); }).map(function (x) { return x.nama; }));
      else {   /* semua berkas sudah masuk: hanya diingatkan bila hari rilisnya sudah lewat */
        dekat = selisihHari(rilis, kini);
        if (dekat >= 0) return;
        tugas = "Publikasi belum tercatat rilis";
      }
      if (dekat > BATAS_DLS) return;
      hasil.push({ s: "dls", u: dekat < 0 ? 1100 + Math.max(dekat, -90) / 100 : (dekat <= 3 ? 2000 : 3100) + dekat, w: sisaTeks(dekat), n: dekat < 0 ? "lewat" : dekat <= 3 ? "dekat" : "", j: tugas, r: rinci, ke: "#/dls" });
    });
    return hasil;
  }

  function barisMonev(tim, kini) {
    var hasil = [];
    (tim || []).forEach(function (t) {
      var lewat = 0, dekat = 0, paling = null, nama = "";
      (t.kegiatan || []).forEach(function (k) {
        if (k.target > 0 && k.realisasi >= k.target) return;
        var d = bacaTgl(k.deadline), s = d ? selisihHari(d, kini) : null;
        if (s == null || s > BATAS_MONEV) return;
        if (s < 0) lewat++; else dekat++;   /* paling = yang paling lama lewat, atau yang paling dekat bila belum ada yang lewat */
        if (paling == null || s < paling) { paling = s; nama = String(k.nama || "").replace(/\s+/g, " ").trim(); }
      });
      if (paling == null) return;
      var lain = (lewat || dekat) - 1;
      hasil.push({ s: "monev", u: paling < 0 ? 1200 + Math.max(paling, -90) / 100 : 2000.5 + paling, w: sisaTeks(paling), n: paling < 0 ? "lewat" : "dekat",
        j: (lewat || dekat) + " kegiatan monev " + (lewat ? "lewat tenggat" : "jatuh tempo"),
        r: String(t.nama || "Tim kerja") + ": " + nama.slice(0, 90) + (lain ? " dan " + lain + " lagi" : "") + (lewat && dekat ? ". " + dekat + " lainnya segera jatuh tempo" : ""), ke: "#/monev/tim/" + encodeURIComponent(t.id) });
    });
    return hasil;
  }

  /* Sama dengan evTahunPilih, evKelompok, dan evStatus di app.js, tanpa rincian per syarat:
     satu butir dianggap kosong bila belum ada bukti sama sekali, baik untuk syarat maupun foldernya. */
  function barisBukti(kunci, semua, kini) {
    semua = semua || [];
    if (!semua.length) return [];
    var th = kini.getFullYear(), tahun = semua.map(function (e) { return e.tahun; }), ada = {}, juara = null;
    if (tahun.indexOf(th) < 0) th = Math.max.apply(null, tahun);
    kunci.forEach(function (k) { ada[String(k).split("|").slice(0, 2).join("|")] = 1; });
    semua.forEach(function (e) {
      if (e.tahun !== th) return;
      var kel = e.kelompok && e.kelompok.length ? e.kelompok : ((semua.filter(function (x) { return x.id === e.mengikuti; })[0] || {}).kelompok || []), butir = 0, kosong = 0;
      kel.forEach(function (k) { k.butir.forEach(function (b) { butir++; if (!ada[e.id + "|" + b.kode] && !(b.situs && !e.mengikuti)) kosong++; }); });
      if (kosong && (!juara || kosong > juara.kosong)) juara = { nama: e.singkat || e.nama, kosong: kosong, butir: butir };
    });
    return juara ? [{ s: "bukti", u: 4001, w: th === kini.getFullYear() ? "Tahun ini" : "Tahun " + th, n: "", j: juara.kosong + " butir " + juara.nama + " belum ada bukti",
      r: "Dari " + juara.butir + " butir di Satu Bukti " + th, ke: "#/evaluasi" }] : [];
  }

  function barisLayanan(l) {
    var a = +l.tindak || 0, b = +l.kosong || 0;
    if (!a && !b) return [];
    return [{ s: "layanan", u: a ? 3050 : 4000, w: "Bulan ini", n: "", j: a ? a + " layanan PST perlu tindak lanjut" : b + " layanan PST belum diberi topik",
      r: a && b ? b + " layanan belum diberi topik" : "Dari " + (+l.bulan || a + b) + " layanan yang tercatat", ke: "#/layanan" }];
  }

  /* Tiap sumber yang punya tenggat atau sedang ditunggu dijamin kebagian satu baris, supaya satu tim yang
     menumpuk tidak menutup yang lain. Sisanya diisi menurut urutan; yang tidak muat jadi tautan di bawah daftar. */
  function pilih(semua) {
    var urut = semua.slice().sort(function (a, b) { return a.u - b.u; }), jumlah = {}, pakai = [], batas = { dls: MAKS_DLS, monev: MAKS_MONEV };
    urut.forEach(function (x) { if (x.u < 4000 && !jumlah[x.s]) { jumlah[x.s] = 1; pakai.push(x); } });
    urut.forEach(function (x) { if (pakai.length < MAKS && pakai.indexOf(x) < 0 && (jumlah[x.s] || 0) < (batas[x.s] || 1)) { jumlah[x.s] = (jumlah[x.s] || 0) + 1; pakai.push(x); } });
    function sisa(s) { return semua.filter(function (x) { return x.s === s; }).length - (jumlah[s] || 0); }
    var lebih = [];
    if (sisa("dls") > 0) lebih.push({ t: sisa("dls") + " publikasi lain di DLS Filehouse", ke: "#/dls" });
    if (sisa("monev") > 0) lebih.push({ t: sisa("monev") + " tim lain di Monev", ke: "#/monev" });
    urut.forEach(function (x) { if (!batas[x.s] && !jumlah[x.s]) lebih.push({ t: x.j, ke: x.ke }); });
    return { baris: pakai.sort(function (a, b) { return a.u - b.u; }), lebih: lebih };
  }

  /* res: jawaban hariIni atau null bila gagal. dls: { tabel } | { galat: true } | null bila sheet belum diatur. */
  function susun(res, dls, opsi) {
    var kini = bacaTgl(res && res.kini) || opsi.kini, semua = [], gagal = [];
    function coba(nama, ada, fn) {
      if (!ada) { gagal.push(nama); return; }
      try { semua = semua.concat(fn()); } catch (e) { gagal.push(nama); }
    }
    res = res || {};
    coba("perjalanan dinas", res.perjadin, function () { return barisPerjadin(res.perjadin, kini); });
    if (dls) coba("status publikasi", dls.tabel, function () { return barisDls(dls.tabel, opsi.langkah, kini); });
    coba("monev tim", res.monev, function () { return barisMonev(res.monev, kini); });
    coba("Satu Bukti", res.bukti, function () { return barisBukti(res.bukti, opsi.evaluasi, kini); });
    coba("layanan PST", res.layanan, function () { return barisLayanan(res.layanan); });
    var p = pilih(semua);
    return { kini: kini.getTime(), baris: p.baris, lebih: p.lebih, gagal: gagal, kosongSemua: gagal.length === (dls ? 5 : 4) };
  }

  /* ---------------- Google Sheet status publikasi (gviz JSONP, sama caranya dengan halaman DLS) ---------------- */
  function idSheet(x) { var t = String(x || "").trim(), m = t.match(/\/d\/([\w-]{20,})/); return m ? m[1] : /^[\w-]{20,}$/.test(t) ? t : ""; }
  function ambilDls() {
    var id = idSheet(((window.PINTU_DLS || {}).publikasi || {}).statusSheet);
    if (!id) return Promise.resolve(null);
    return new Promise(function (ok) {
      var nama = "__hariIni" + Date.now() + Math.floor(Math.random() * 1000), s = document.createElement("script"), usai = false;
      function tutup(hasil) {
        if (usai) return;
        usai = true; clearTimeout(jam); s.remove();
        window[nama] = function () { delete window[nama]; };   /* jawaban yang datang terlambat tidak boleh jadi galat */
        ok(hasil);
      }
      var jam = setTimeout(function () { tutup({ galat: true }); }, TUNGGU_DLS);
      window[nama] = function (r) { try { tutup({ tabel: tabelGviz(r) }); } catch (e) { tutup({ galat: true }); } };
      s.onerror = function () { tutup({ galat: true }); };
      s.onload = function () { tutup({ galat: true }); };   /* termuat tapi tidak memanggil balik: sheet tertutup atau diminta masuk */
      s.src = "https://docs.google.com/spreadsheets/d/" + id + "/gviz/tq?tqx=out:json;responseHandler:" + nama;
      document.head.appendChild(s);
    });
  }

  /* ---------------- simpanan di tab ini ---------------- */
  var ingat = {}, wadah = null, proses = null, jeda = { id: "", sampai: 0 };   /* jeda: sesudah gagal total, jangan langsung mengulang */
  function baca(id) {
    if (ingat[id]) return ingat[id];
    try { var d = JSON.parse(sessionStorage.getItem(KUNCI + id) || "null"); return d && d.v === 1 ? d : null; } catch (e) { return null; }
  }
  function taruh(id, d) {
    d.v = 1; d.waktu = Date.now(); ingat = {}; ingat[id] = d;
    try { sessionStorage.setItem(KUNCI + id, JSON.stringify(d)); } catch (e) { /* cukup di ingatan */ }
  }
  function bersihkan(kecuali) {
    Object.keys(ingat).forEach(function (k) { if (k !== kecuali) delete ingat[k]; });
    try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf(KUNCI) === 0 && k !== KUNCI + kecuali) sessionStorage.removeItem(k); }); } catch (e) { /* abaikan */ }
  }
  /* tinggi terakhir bagian ini (angka saja), supaya kerangka berikutnya sama tinggi dan isi di bawahnya tidak bergeser */
  function ukur(baru) {
    try {
      if (baru) { localStorage.setItem(KUNCI_UKUR, JSON.stringify(baru)); return baru; }
      return JSON.parse(localStorage.getItem(KUNCI_UKUR) || "null") || {};
    } catch (e) { return {}; }
  }

  /* ---------------- gambar ---------------- */
  function pasang(w, H) {
    if (w._hiPasang && w.querySelector(".hi-isi")) return;
    w._hiPasang = true;
    w.classList.add("hi");
    w.setAttribute("aria-labelledby", "hi-judul");
    if (w.tagName !== "SECTION") w.setAttribute("role", "region");
    w.innerHTML = '<div class="bagian-kepala hi-kepala"><div class="hi-nama"><h2 id="hi-judul">Hari ini</h2><p class="hi-tgl"></p></div>' +
      '<div class="hi-alat"><span class="hi-baca"></span><button class="hi-perbarui" type="button" aria-label="Perbarui daftar hari ini">' + H.ic("cycle") + "Perbarui</button></div></div>" +
      '<div class="hi-isi"></div><p class="sr" role="status"></p>';
    w.querySelector(".hi-perbarui").addEventListener("click", function () { if (!proses) muat(w, w._hiH, true); });
  }
  function tulisTgl(w, d) { w.querySelector(".hi-tgl").textContent = HARI[d.getDay()] + ", " + tglTeks(d); }
  function kerangka(w) {
    var isi = w.querySelector(".hi-isi"), u = ukur(), sama = u.l === window.innerWidth && u.t > 0, n = sama ? Math.max(1, Math.min(MAKS, u.n || 1)) : 3, html = "";
    for (var i = 0; i < n; i++) html += '<li class="hi-baris hi-rangka"><i></i><i></i></li>';
    isi.style.minHeight = sama ? u.t + "px" : "";
    isi.innerHTML = '<ul class="daftar" aria-hidden="true">' + html + "</ul>";
    w.querySelector("[role=status]").textContent = "Memuat daftar hari ini";
  }
  function gambar(w, H, id, d) {
    w._hi = id + "|" + d.waktu;
    w.hidden = !!d.lama;
    if (d.lama) return;
    pasang(w, H);
    var isi = w.querySelector(".hi-isi"), esc = H.esc, jam = new Date(d.waktu);
    tulisTgl(w, new Date(d.kini));
    w.querySelector(".hi-baca").textContent = "Dibaca " + ("0" + jam.getHours()).slice(-2) + "." + ("0" + jam.getMinutes()).slice(-2);
    var kalimat = d.kosongSemua ? "Daftar hari ini belum terbaca. Periksa internet, lalu tekan Perbarui." : d.gagal.length ? "Dari yang terbaca, tidak ada yang mendesak hari ini." : "Tidak ada yang mendesak hari ini.";
    var html = d.baris.length
      ? '<ul class="daftar">' + d.baris.map(function (b) {
        return '<li><a class="hi-baris" href="' + esc(b.ke) + '"><span class="hi-tugas">' + esc(b.j) + '</span> <span class="hi-ket"><b class="hi-waktu' + (b.n ? " " + b.n : "") + '">' + esc(b.w) + '</b> <span class="hi-rinci">' + esc(b.r) + "</span></span>" + H.ic("right") + "</a></li>";
      }).join("") + "</ul>"
      : '<p class="hi-kosong">' + esc(kalimat) + "</p>";
    var kaki = d.lebih.map(function (l) { return '<a class="tautan-panah" href="' + esc(l.ke) + '">' + esc(l.t) + H.ic("arrow") + "</a>"; }).join("") +
      (d.gagal.length && !d.kosongSemua ? '<p class="hi-gagal">Belum terbaca: ' + esc(gabung(d.gagal)) + ".</p>" : "");
    isi.style.minHeight = "";
    isi.innerHTML = html + (kaki ? '<div class="hi-kaki">' + kaki + "</div>" : "");
    if (isi.offsetHeight) ukur({ l: window.innerWidth, t: isi.offsetHeight, n: d.baris.length });
  }

  /* ---------------- memuat ---------------- */
  function sibuk(w, ya) {
    w.setAttribute("aria-busy", ya ? "true" : "false");
    var b = w.querySelector(".hi-perbarui");
    if (b) b.setAttribute("aria-disabled", ya ? "true" : "false");   /* bukan disabled, supaya fokus papan ketik tidak lepas */
  }
  /* Server lama: aksi belum ada. Pengguna biasa mendapat penolakan peran lebih dulu, karena server lama
     memeriksa peran sebelum mengenali aksinya; server baru tidak pernah meminta peran untuk hariIni. */
  function serverLama(e) { return !!e && (e.kode === "peran" || /aksi tidak dikenal/i.test(e.message || "")); }
  function muat(w, H, paksa) {
    var id = String(H.saya.id), p = proses = { id: id, w: w }, diam = w.hidden, dls = diam ? null : ambilDls();
    if (!diam) sibuk(w, true);
    H.panggil("hariIni").then(function (r) { return { r: r }; }, function (e) { return { e: e || {} }; }).then(function (a) {
      if (proses !== p) return;
      if (a.e && a.e.kode === "sesi") { proses = null; sibuk(p.w, false); return; }   /* app.js sudah kembali ke halaman masuk */
      if (serverLama(a.e)) {
        proses = null;
        taruh(id, { lama: true, umur: UMUR });
        ukur({ l: window.innerWidth, t: 0, n: 0 });
        gambar(p.w, H, id, baca(id));
        return;
      }
      return (dls || ambilDls()).then(function (b) {
        if (proses !== p) return;
        proses = null;
        var d = susun(a.r || null, b, { kini: awalHari(new Date()), langkah: ((window.PINTU_DLS || {}).publikasi || {}).langkah,
          evaluasi: (H.evaluasi && H.evaluasi()) || window.PINTU_EVALUASI }), dulu = baca(id), kabar;
        if (d.kosongSemua) {
          jeda = { id: id, sampai: Date.now() + JEDA_GAGAL };
          if (dulu && !dulu.lama && !dulu.kosongSemua) {   /* daftar sebelumnya lebih berguna daripada kalimat gagal */
            sibuk(p.w, false);
            if (paksa && H.toast) H.toast("Belum bisa diperbarui. Coba lagi sebentar.", "alert");
            return;
          }
        }
        d.umur = d.gagal.length ? UMUR_SEBAGIAN : UMUR;
        if (d.kosongSemua) { if (diam) return; d.umur = JEDA_GAGAL; }
        taruh(id, d);
        gambar(p.w, H, id, d);
        sibuk(p.w, false);
        kabar = p.w.querySelector("[role=status]");
        if (kabar) kabar.textContent = paksa ? "Daftar hari ini diperbarui, " + d.baris.length + " hal." : "";
      });
    }).catch(function () { if (proses === p) proses = null; sibuk(p.w, false); });
  }
  function awalHari(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  function tampil(w, H) {
    var id = String((H && H.saya && H.saya.id) || "");
    if (!w || !id || !H.panggil) return;
    wadah = w; w._hiH = H;
    if (proses && proses.id !== id) proses = null;
    bersihkan(id);
    var d = baca(id), umur = d ? Date.now() - d.waktu : 0, segar = d && umur >= 0 && umur < d.umur;
    if (d && w._hi !== id + "|" + d.waktu) gambar(w, H, id, d);
    if (segar || (jeda.id === id && Date.now() < jeda.sampai)) return;
    if (!d && w._hi !== id + "|muat") {
      w._hi = id + "|muat";
      w.hidden = ukur().t === 0;   /* terakhir kali servernya masih lama: periksa diam-diam, tanpa kerangka yang lalu hilang */
      if (!w.hidden) { pasang(w, H); tulisTgl(w, new Date()); w.querySelector(".hi-baca").textContent = ""; kerangka(w); }
    }
    if (proses) { proses.w = w; if (!w.hidden) sibuk(w, true); return; }
    muat(w, H, false);
  }

  window.PINTU_HARI_INI = {
    tampil: tampil,
    bersihkan: function () {   /* dipanggil saat keluar atau sesi berakhir: daftar orang sebelumnya tidak boleh tertinggal di layar */
      proses = null; jeda = { id: "", sampai: 0 }; bersihkan("");
      if (wadah) { wadah.innerHTML = ""; wadah.hidden = true; wadah._hi = ""; }
    },
    alat: { bacaTgl: bacaTgl, mundurHariKerja: mundurHariKerja, kolomDls: kolomDls, tabelGviz: tabelGviz, barisDls: barisDls, susun: susun, pilih: pilih }
  };
})();
