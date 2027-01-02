/* =====================================================================
   PINTU Kukar: Latihan mitra (#/latihan dan #/latihan/KODE)
   Pegawai membuat kelas dan membagikan tautannya ke mitra. Mitra berlatih
   di PINTAR Kukar tanpa akun; nama dan skornya terbaca di halaman ini.
   Dimuat oleh app.js saat halamannya dibuka.
   ===================================================================== */
(function () {
  "use strict";
  var SITUS = "https://pintar.datakukar.com/latihan/";
  var AMBANG = 80;       /* pilihan kantor, bukan aturan resmi BPS */
  var HALAMAN = 80;      /* mitra yang tampil sebelum tombol "Tampilkan lagi" */
  var TEMA_AWAL = 6;
  var BATAS_HASIL = 4000; /* server hanya mengirim 4.000 hasil terbaru */
  var SEGAR_MS = 60000;
  var MODUL = [
    { id: "dasar", nama: "Dasar wawancara", pendek: "Dasar", lisan: "dasar wawancara" },
    { id: "kerja", nama: "Sakernas: bekerja atau tidak", pendek: "Sakernas", lisan: "Sakernas (bekerja atau tidak)" },
    { id: "ruta", nama: "Susenas: rumah tangga dan konsumsi", pendek: "Susenas", lisan: "Susenas (rumah tangga dan konsumsi)" },
    { id: "padi", nama: "Ubinan dan KSA", pendek: "Ubinan dan KSA", lisan: "ubinan dan KSA" }
  ];
  var STATUS = {
    ulang: { t: "Perlu ulang", urut: 0 },
    belum: { t: "Belum lengkap", urut: 1 },
    siap: { t: "Siap", urut: 2 }
  };
  var URUT = [["bantu", "Yang perlu dibantu dulu"], ["rendah", "Skor terendah"], ["tinggi", "Skor tertinggi"], ["baru", "Latihan terbaru"], ["nama", "Nama A sampai Z"]];

  var L = { H: null, v: null, arg: "", siapa: "", data: null, rekap: {}, muat: false, galat: "", jam: 0, giliran: 0,
    q: "", urut: "bantu", saring: "semua", tampil: HALAMAN, semuaTema: false, baru: "", sorotBaru: false };

  /* ---------------- data ---------------- */
  function kunciNama(s) {
    s = String(s || "").toLowerCase();
    if (s.normalize) s = s.normalize("NFC");
    return s.replace(/\s+/g, "");
  }
  function modulKelas(k) {
    var ada = String(k.modul || "").split(",").map(function (x) { return x.trim(); });
    var pilih = MODUL.filter(function (m) { return ada.indexOf(m.id) > -1; });
    return pilih.length ? pilih : MODUL;   /* kosong berarti semua modul, sama seperti di server */
  }
  /* dari beberapa cara tulis nama yang sama, pakai yang hurufnya paling rapi */
  function rapiNama(n) { return (/[a-z]/.test(n) && /[A-Z]/.test(n) ? 2 : 0) + (/\s/.test(n.trim()) ? 1 : 0); }
  function temaDari(teks) {
    var sudah = {}, hasil = [];
    String(teks || "").split(";").forEach(function (t) {
      t = t.replace(/\s+/g, " ").trim();
      if (!t || sudah[t.toLowerCase()]) return;
      sudah[t.toLowerCase()] = 1; hasil.push(t);
    });
    return hasil;
  }
  function susunMitra(k, hasil) {
    var mod = modulKelas(k), peta = {}, daftar = [];
    hasil.forEach(function (h) {
      var kn = kunciNama(h.nama), skor = Number(h.skor), m;
      if (!kn || h.skor === "" || isNaN(skor) || !mod.some(function (x) { return x.id === h.modul; })) return;
      m = peta[kn];
      if (!m) { m = peta[kn] = { kunci: kn, nama: h.nama, hasil: [], modul: {} }; daftar.push(m); }
      if (rapiNama(h.nama) >= rapiNama(m.nama)) m.nama = h.nama;
      m.hasil.push({ id: h.id, nama: h.nama, waktu: h.waktu, modul: h.modul, skor: skor, benar: h.benar, jumlah: h.jumlah, menit: h.menit, tema: temaDari(h.lemah) });
    });
    daftar.forEach(function (m) {
      var total = 0, n = 0, kurang = false;
      /* waktu dari server hanya sampai menit; yang menitnya sama mengikuti urutan baris di Spreadsheet */
      m.hasil = m.hasil.map(function (h, i) { return { h: h, i: i }; })
        .sort(function (a, b) { return a.h.waktu < b.h.waktu ? -1 : a.h.waktu > b.h.waktu ? 1 : a.i - b.i; }).map(function (x) { return x.h; });
      m.hasil.forEach(function (h) {
        var x = m.modul[h.modul] || (m.modul[h.modul] = { akhir: 0, terbaik: 0, n: 0 });
        x.akhir = h.skor; x.n++; if (h.skor > x.terbaik) x.terbaik = h.skor;
      });
      m.belum = mod.filter(function (x) { return !m.modul[x.id]; });
      mod.forEach(function (x) { var s = m.modul[x.id]; if (s) { total += s.akhir; n++; if (s.akhir < AMBANG) kurang = true; } });
      m.total = total; m.n = n; m.rata = total / n;
      m.waktu = m.hasil[m.hasil.length - 1].waktu;
      m.status = kurang ? "ulang" : m.belum.length ? "belum" : "siap";
    });
    return daftar;
  }
  function susunTema(k, mitra) {
    var peta = {}, ikut = {};
    mitra.forEach(function (m) {
      var sudah = {};
      Object.keys(m.modul).forEach(function (id) { ikut[id] = (ikut[id] || 0) + 1; });
      m.hasil.forEach(function (h) {
        h.tema.forEach(function (t) {
          var kn = h.modul + "|" + t.toLowerCase(), x = peta[kn] || (peta[kn] = { nama: t, modul: h.modul, orang: 0, kali: 0 });
          x.kali++;
          if (!sudah[kn]) { sudah[kn] = 1; x.orang++; }
        });
      });
    });
    return Object.keys(peta).map(function (kn) { var x = peta[kn]; x.dari = ikut[x.modul]; return x; })
      .sort(function (a, b) { return b.orang - a.orang || b.kali - a.kali || a.nama.localeCompare(b.nama, "id"); });
  }
  function pakaiData(res) {
    var per = {};
    L.data = { kelas: res.kelas || [], hasil: res.hasil || [] };
    L.jam = Date.now(); L.galat = ""; L.rekap = {};
    L.data.hasil.forEach(function (h) { (per[h.kelas] = per[h.kelas] || []).push(h); });
    L.data.kelas.forEach(function (k) {
      var mitra = susunMitra(k, per[k.id] || []), total = 0, n = 0, r = { mitra: mitra, siap: 0, ulang: 0, belum: 0 };
      mitra.forEach(function (m) { total += m.total; n += m.n; r[m.status]++; });
      r.rata = n ? Math.round(total / n) : null;
      r.tema = susunTema(k, mitra);
      L.rekap[k.id] = r;
    });
  }
  function kelasCari(kode) { return ((L.data && L.data.kelas) || []).filter(function (k) { return k.id === kode; })[0] || null; }
  function bolehAtur(k) { return k.oleh === L.H.saya.id || L.H.peranMin("pengelola"); }
  function pesanGalat(e, aksi) {
    var p = (e && e.message) || "Permintaan gagal.";
    /* server lama menolak peran lebih dulu sebelum mengenali aksinya; server baru tidak pernah meminta peran untuk membaca */
    return /tidak dikenal/i.test(p) || (aksi === "latihan" && e && e.kode === "peran")
      ? "Server PINTU belum diperbarui, jadi latihan mitra belum bisa dipakai. Admin perlu menempel Kode.gs terbaru di Apps Script, lalu pilih Terapkan, Kelola deployment, Versi baru."
      : p;
  }
  /* jawaban yang datang terlambat tidak boleh menimpa data yang lebih baru */
  function minta(aksi, isi) {
    var g = ++L.giliran;
    return L.H.panggil(aksi, isi || {}).then(function (res) { if (g === L.giliran) { L.muat = false; pakaiData(res); } return res; },
      function (e) { if (g === L.giliran) L.muat = false; throw new Error(pesanGalat(e, aksi)); });
  }
  function muatAwal() {
    L.muat = true; L.galat = "";
    gambar();
    minta("latihan").then(gambar, function (e) { if (!L.data) L.galat = e.message; gambar(); });
  }
  function muatUlang(tombol) {
    if (L.muat) return;
    L.muat = true;
    if (tombol) { tombol.disabled = true; tombol.innerHTML = L.H.ic("cycle") + "Memuat…"; }
    minta("latihan").then(function () { gambar(); if (tombol) L.H.toast("Hasil terbaru sudah dimuat", "check"); },
      function (e) { if (tombol) { gambar(); L.H.toast(e.message, "alert"); } });
  }

  /* ---------------- teks ---------------- */
  function tautan(k) { return SITUS + "?k=" + encodeURIComponent(k.id); }
  function rangkai(daftar) {
    if (daftar.length < 2) return daftar.join("");
    return daftar.slice(0, -1).join(", ") + (daftar.length > 2 ? "," : "") + " dan " + daftar[daftar.length - 1];
  }
  function pesanUndangan(k) {
    return "Yth. Bapak/Ibu mitra BPS Kutai Kartanegara,\n" +
      "Mohon mengerjakan latihan singkat *" + k.nama.replace(/\*/g, "") + "* sebelum turun lapangan. Materinya " + rangkai(modulKelas(k).map(function (m) { return m.lisan; })) + ".\n" +
      "Buka tautan ini di HP, lalu tulis nama lengkap: " + tautan(k) + "\n" +
      "Kode kelasnya *" + k.id + "*. Latihan boleh diulang sampai lancar. Terima kasih.";
  }
  function dua(n) { return n < 10 ? "0" + n : "" + n; }
  function waktuTeks(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(String(t || "")), d = new Date(), jam;
    if (!m) return "";
    jam = m[4] ? m[4] + "." + m[5] : "";
    if (m[1] + "-" + m[2] + "-" + m[3] === d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate())) return "Hari ini" + (jam ? " " + jam : "");
    return +m[3] + " " + L.H.BULAN[+m[2] - 1] + (+m[1] === d.getFullYear() ? "" : " " + m[1]) + (jam ? ", " + jam : "");
  }
  function jamTeks(ms) { var d = new Date(ms); return dua(d.getHours()) + "." + dua(d.getMinutes()); }
  function catatanAmbang() {
    return '<p class="lm-catatan">' + L.H.ic("info") + "<span>Mitra ditandai siap kalau skor terakhirnya minimal " + AMBANG + " di semua modul kelas. Angka " + AMBANG + " adalah pilihan kantor, bukan aturan resmi BPS.</span></p>";
  }
  function catatanBatas() {
    return L.data.hasil.length >= BATAS_HASIL ? '<p class="lm-catatan">' + L.H.ic("alert") + "<span>Yang terbaca di sini hanya " + L.H.angka(BATAS_HASIL) + " hasil terbaru dari semua kelas. Hasil kelas lama bisa jadi tidak lengkap.</span></p>" : "";
  }
  function tombolMuat() {
    return '<button class="tombol hantu" id="lm-muat" type="button" data-lm="muat">' + L.H.ic("cycle") + 'Muat ulang</button><span class="lm-jam">Dibaca pukul ' + jamTeks(L.jam) + "</span>";
  }
  function tautanCoba() {
    return '<a class="tombol hantu" id="lm-coba" href="' + SITUS + '" target="_blank" rel="noopener">' + L.H.ic("external") + "Coba latihannya sendiri</a>";
  }
  function pilStatus(s) { return '<span class="lm-status lm-' + s + '">' + STATUS[s].t + "</span>"; }
  function pilKelas(k) { return '<span class="lm-status lm-' + (k.aktif ? "siap" : "belum") + '">' + (k.aktif ? "Terbuka" : "Ditutup") + "</span>"; }

  /* ---------------- halaman daftar kelas ---------------- */
  function htmlDaftar() {
    var H = L.H, esc = H.esc, kelas, buka = 0, kepala;
    kepala = function (adaTombol) {
      return '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/virtual-office">Virtual Office</a><span aria-hidden="true">/</span>Latihan mitra</p>' +
        '<h1>Latihan mitra</h1><p class="kepala-sub">Buat kelas, kirim tautannya ke mitra, lalu lihat siapa yang sudah siap turun lapangan dan konsep mana yang masih sering salah.</p>' +
        '<div class="lm-aksi">' + (adaTombol ? '<button class="tombol" id="lm-buat" type="button" data-lm="buat">' + H.ic("plus") + "Buat kelas</button>" : "") + tautanCoba() + "</div></div></section>";
    };
    if (!L.data) return kepala(false) + '<div class="bungkus isi-halaman">' + htmlTunggu() + "</div>";
    kelas = L.data.kelas.slice().sort(function (a, b) { return (b.aktif ? 1 : 0) - (a.aktif ? 1 : 0) || (a.dibuat < b.dibuat ? 1 : a.dibuat > b.dibuat ? -1 : 0); });
    if (!kelas.length) {
      return kepala(false) + '<div class="bungkus isi-halaman"><section class="lm-mulai"><h2>Belum ada kelas</h2>' +
        "<ol><li>Buat kelas, misalnya satu kelas untuk satu pelatihan petugas.</li><li>Salin pesan undangan, lalu kirim ke grup WhatsApp mitra.</li><li>Lihat skor mitra di sini begitu mereka selesai berlatih.</li></ol>" +
        '<button class="tombol" id="lm-buat" type="button" data-lm="buat">' + H.ic("plus") + "Buat kelas pertama</button></section>" + catatanAmbang() + "</div>";
    }
    kelas.forEach(function (k) { if (k.aktif) buka++; });
    return kepala(true) + '<div class="bungkus isi-halaman"><section class="lm-bagian"><div class="lm-judul"><h2>' + H.angka(kelas.length) + " kelas, " + (buka ? H.angka(buka) + " masih terbuka" : "semua sudah ditutup") + '</h2><div class="lm-muat">' + tombolMuat() + "</div></div>" +
      '<div class="lm-bingkai"><table class="tabel lm-tabel lm-kelas" role="table"><thead role="rowgroup"><tr role="row">' +
      '<th role="columnheader" scope="col">Kelas</th><th role="columnheader" scope="col">Kode</th><th role="columnheader" scope="col" class="ka">Mitra</th><th role="columnheader" scope="col" class="ka">Rata-rata skor terakhir</th><th role="columnheader" scope="col">Keadaan</th><th role="columnheader" scope="col"><span class="sr">Aksi</span></th></tr></thead><tbody role="rowgroup">' +
      kelas.map(function (k) {
        var r = L.rekap[k.id];
        return '<tr role="row"><td role="cell" class="lm-k-nama"><a id="lm-k-' + esc(k.id) + '" href="#/latihan/' + esc(k.id) + '">' + esc(k.nama) + "</a><small>" + esc(modulKelas(k).map(function (m) { return m.pendek; }).join(", ")) + "</small></td>" +
          '<td role="cell" class="lm-k-kode" data-l="Kode">' + esc(k.id) + "</td>" +
          '<td role="cell" class="ka" data-l="Mitra">' + H.angka(r.mitra.length) + "</td>" +
          '<td role="cell" class="ka" data-l="Rata-rata skor terakhir">' + (r.rata == null ? '<span class="lm-redup">belum ada</span>' : r.rata) + "</td>" +
          '<td role="cell" class="lm-k-status">' + pilKelas(k) + "</td>" +
          '<td role="cell" class="lm-k-aksi"><div>' + (k.aktif ? '<button class="tombol hantu" id="lm-salin-' + esc(k.id) + '" type="button" data-lm="salin-tautan" data-k="' + esc(k.id) + '">' + H.ic("copy") + 'Salin tautan<span class="sr"> ' + esc(k.nama) + "</span></button>" : "") +
          tombolAktif(k) + "</div></td></tr>";
      }).join("") + "</tbody></table></div></section>" + catatanBatas() + catatanAmbang() + "</div>";
  }
  function tombolAktif(k, panjang) {
    if (!bolehAtur(k)) return "";
    return '<button class="tombol hantu" id="lm-aktif-' + L.H.esc(k.id) + '" type="button" data-lm="aktif" data-k="' + L.H.esc(k.id) + '">' + (panjang ? (k.aktif ? "Tutup kelas" : "Buka kelas lagi") + "</button>" : (k.aktif ? "Tutup" : "Buka lagi") + '<span class="sr"> kelas ' + L.H.esc(k.nama) + "</span></button>");
  }
  function htmlTunggu() {
    if (!L.galat) return '<p class="gerbang-muat" role="status"><span class="putar" aria-hidden="true"></span>Memuat kelas latihan…</p>';
    return '<div class="kosong" role="alert"><p>' + L.H.esc(L.galat) + '</p><p class="kosong-aksi"><button class="tombol" id="lm-ulang" type="button" data-lm="ulang">Coba lagi</button></p></div>';
  }

  /* ---------------- halaman satu kelas ---------------- */
  function htmlKelas(kode) {
    var H = L.H, esc = H.esc, k = kelasCari(kode), r, jejak, sub;
    jejak = function (ujung) { return '<p class="jejak"><a href="#/virtual-office">Virtual Office</a><span aria-hidden="true">/</span><a href="#/latihan">Latihan mitra</a><span aria-hidden="true">/</span>' + ujung + "</p>"; };
    if (!k) {
      return '<section class="kepala-halaman"><div class="bungkus">' + jejak("Kelas " + esc(kode)) + "<h1>Kelas " + esc(kode) + '</h1></div></section><div class="bungkus isi-halaman">' +
        (L.data ? '<div class="kosong"><p>Tidak ada kelas dengan kode ' + esc(kode) + '. Periksa lagi kodenya.</p><p class="kosong-aksi"><a class="tombol" href="#/latihan">Lihat semua kelas</a></p></div>' : htmlTunggu()) + "</div>";
    }
    r = L.rekap[kode];
    sub = !r.mitra.length ? "Belum ada mitra yang mengirim hasil."
      : (r.siap === r.mitra.length ? "Semua " + H.angka(r.siap) + " mitra siap turun lapangan." : r.siap ? H.angka(r.siap) + " dari " + H.angka(r.mitra.length) + " mitra siap turun lapangan." : "Belum ada yang siap dari " + H.angka(r.mitra.length) + " mitra.") +
        " Rata-rata skor terakhir " + r.rata + ".";
    return '<section class="kepala-halaman"><div class="bungkus">' + jejak("Kelas " + esc(k.id)) + "<h1>" + esc(k.nama) + "</h1>" +
      '<p class="kepala-sub lm-sub">' + sub + "</p>" +
      '<p class="lm-modul">' + pilKelas(k) + "<span>" + esc(modulKelas(k).map(function (m) { return m.nama; }).join("; ")) + "</span></p>" +
      '<div class="lm-aksi">' + tombolMuat() + "</div></div></section>" +
      '<div class="bungkus isi-halaman">' + (r.mitra.length
        ? '<div class="lm-atas">' + htmlTema(k, r) + htmlBagi(k, r) + "</div>" + htmlMitra(k, r)
        : htmlBagi(k, r) + '<div class="kosong"><h3>Belum ada hasil</h3><p>' + (k.aktif ? "Nama mitra muncul di sini setelah mereka menyelesaikan latihan. Kalau sudah ada yang selesai, tekan Muat ulang." : "Kelas ini ditutup sebelum ada mitra yang mengirim hasil.") + "</p></div>") +
      catatanBatas() + catatanAmbang() + "</div>";
  }
  function htmlBagi(k, r) {
    var H = L.H, esc = H.esc, atur = bolehAtur(k);
    return '<section class="lm-kartu lm-bagi' + (r.mitra.length ? "" : " lm-bagi-lebar") + '" aria-labelledby="lm-bagi-j"><div><h2 id="lm-bagi-j" tabindex="-1">' + (!k.aktif ? "Kelas sudah ditutup" : L.baru === k.id ? "Kelas jadi. Kirim tautannya ke mitra" : "Kirim ke mitra") + "</h2>" +
      '<p class="lm-kode"><span>Kode kelas</span><b aria-label="' + esc(k.id.split("").join(" ")) + '">' + esc(k.id) + "</b></p>" +
      (k.aktif
        ? '<p class="lm-tautan">' + esc(tautan(k)) + "</p>" +
          '<div class="lm-tombol"><button class="tombol" id="lm-undangan" type="button" data-lm="salin-undangan" data-k="' + esc(k.id) + '">' + H.ic("copy") + "Salin pesan undangan</button>" +
          '<button class="tombol hantu" id="lm-tautan" type="button" data-lm="salin-tautan" data-k="' + esc(k.id) + '">' + H.ic("link") + "Salin tautan</button></div></div>" +
          '<details class="lm-pesan"' + (r.mitra.length ? "" : " open") + "><summary>Isi pesan undangan</summary><p>" + esc(pesanUndangan(k)) + "</p></details>"
        : '<p class="lm-ket">Tautannya tidak bisa dipakai lagi dan hasil baru tidak tersimpan. Hasil yang sudah masuk tetap ada di sini.' + (atur ? "" : " Kelas hanya bisa dibuka lagi oleh pembuatnya atau pengelola PINTU.") + "</p></div>") +
      (atur ? '<div class="lm-atur">' + tombolAktif(k, true) + '<button class="tombol hantu" id="lm-ganti" type="button" data-lm="ganti" data-k="' + esc(k.id) + '">' + H.ic("pencil") + "Ganti nama</button></div>" : "") + "</section>";
  }
  function htmlTema(k, r) {
    var H = L.H, esc = H.esc, banyak = modulKelas(k).length > 1, tampil = L.semuaTema ? r.tema : r.tema.slice(0, TEMA_AWAL);
    return '<section class="lm-kartu" aria-labelledby="lm-tema-j"><h2 id="lm-tema-j">Yang paling sering salah</h2>' + (!r.tema.length
      ? '<p class="lm-ket">Belum ada tema yang salah dari hasil yang masuk.</p>'
      : '<p class="lm-saran">Bahas lagi saat briefing: <b>' + esc(rangkai(r.tema.slice(0, 3).map(function (t) { return t.nama; }))) + "</b>.</p>" +
        '<ol class="lm-tema">' + tampil.map(function (t) {
          var m = MODUL.filter(function (x) { return x.id === t.modul; })[0];
          return '<li><span class="lm-t-nama">' + esc(t.nama) + (banyak ? " <small>" + esc(m.pendek) + "</small>" : "") + '</span><span class="lm-t-jml">' + H.angka(t.orang) + " dari " + H.angka(t.dari) + " mitra</span>" +
            '<span class="lm-batang" aria-hidden="true"><i style="width:' + Math.max(2, Math.round(t.orang / (t.dari || 1) * 100)) + '%"></i></span></li>';
        }).join("") + "</ol>" +
        (r.tema.length > TEMA_AWAL ? '<button class="tombol hantu" id="lm-semua-tema" type="button" data-lm="semua-tema" aria-expanded="' + L.semuaTema + '">' + (L.semuaTema ? "Tampilkan lebih sedikit" : "Tampilkan semua " + H.angka(r.tema.length) + " tema") + "</button>" : "") +
        '<p class="lm-ket">Dihitung per mitra yang pernah salah di tema itu, dari semua latihannya.</p>') + "</section>";
  }
  function htmlMitra(k, r) {
    var H = L.H, esc = H.esc, n = r.mitra.length;
    return '<section class="lm-bagian" aria-labelledby="lm-mitra-j"><div class="lm-judul"><h2 id="lm-mitra-j">Hasil per mitra</h2><button class="tombol hantu" id="lm-csv" type="button" data-lm="csv">' + H.ic("download") + "Unduh CSV</button></div>" +
      '<div class="lm-bar" role="img" aria-label="' + r.siap + " siap, " + r.ulang + " perlu ulang, " + r.belum + ' belum lengkap">' + ["siap", "ulang", "belum"].map(function (s) { return r[s] ? '<i class="lm-' + s + '" style="flex-grow:' + r[s] + '"></i>' : ""; }).join("") + "</div>" +
      '<div class="lm-alat"><div class="chips terang" role="group" aria-label="Saring menurut keadaan">' +
      [["semua", "Semua", n], ["siap", "Siap", r.siap], ["ulang", "Perlu ulang", r.ulang], ["belum", "Belum lengkap", r.belum]].map(function (c) {
        return '<button class="chip" id="lm-s-' + c[0] + '" type="button" data-lm="saring" data-nilai="' + c[0] + '" aria-pressed="' + (L.saring === c[0]) + '">' + (c[0] === "semua" ? "" : '<i class="lm-titik lm-' + c[0] + '" aria-hidden="true"></i>') + c[1] + " " + H.angka(c[2]) + "</button>";
      }).join("") + "</div>" +
      '<div class="lm-cari"><label class="kotak-saring" for="lm-q">' + H.ic("search") + '<span class="sr">Cari nama mitra</span><input id="lm-q" type="search" placeholder="Cari nama mitra" value="' + esc(L.q) + '" autocomplete="off"></label>' +
      '<label class="sr" for="lm-urut">Urutkan</label><select class="pilih" id="lm-urut">' + URUT.map(function (u) { return '<option value="' + u[0] + '"' + (L.urut === u[0] ? " selected" : "") + ">" + u[1] + "</option>"; }).join("") + "</select></div></div>" +
      '<p class="lm-jml" id="lm-jml" role="status"></p><div id="lm-daftar"></div>' +
      '<p class="lm-catatan">' + H.ic("users") + "<span>Nama yang sama digabung tanpa melihat huruf besar dan spasi. Dua orang yang namanya persis sama ikut tergabung, jadi minta mitra menulis nama lengkap. Mitra yang belum pernah mengirim hasil tidak muncul di sini, cocokkan dengan daftar peserta.</span></p></section>";
  }
  function urutkan(daftar) {
    return daftar.slice().sort(function (a, b) {
      var nama = a.nama.localeCompare(b.nama, "id", { numeric: true });
      if (L.urut === "nama") return nama;
      if (L.urut === "rendah") return a.rata - b.rata || nama;
      if (L.urut === "tinggi") return b.rata - a.rata || nama;
      if (L.urut === "baru") return a.waktu < b.waktu ? 1 : a.waktu > b.waktu ? -1 : nama;
      return STATUS[a.status].urut - STATUS[b.status].urut || a.rata - b.rata || nama;
    });
  }
  function isiMitra() {
    var H = L.H, esc = H.esc, el = H.$("#lm-daftar", L.v), k = kelasCari(L.arg), r, mod, kata, q, cocok, tampil;
    if (!el || !k) return;
    r = L.rekap[k.id]; mod = modulKelas(k); q = kunciNama(L.q); kata = L.q.toLowerCase().split(/\s+/).filter(Boolean);
    cocok = urutkan(r.mitra.filter(function (m) {
      if (L.saring !== "semua" && m.status !== L.saring) return false;
      return !q || m.kunci.indexOf(q) > -1 || kata.every(function (w) { return m.nama.toLowerCase().indexOf(w) > -1; });
    }));
    tampil = cocok.slice(0, L.tampil);
    H.$("#lm-jml", L.v).textContent = !cocok.length ? "" : (cocok.length === r.mitra.length ? H.angka(cocok.length) + " mitra" : H.angka(cocok.length) + " dari " + H.angka(r.mitra.length) + " mitra") + (tampil.length < cocok.length ? ", tampil " + H.angka(tampil.length) : "") + ". Angka tebal adalah skor terakhir.";
    if (!cocok.length) {
      el.innerHTML = '<div class="kosong"><p>' + (q ? "Tidak ada nama yang cocok dengan “" + esc(L.q.trim()) + "”" + (L.saring === "semua" ? "." : " di saringan ini.") : "Tidak ada mitra dengan keadaan ini.") + '</p><p class="kosong-aksi"><button class="tombol hantu" id="lm-lepas" type="button" data-lm="lepas">Tampilkan semua mitra</button></p></div>';
      return;
    }
    el.innerHTML = '<div class="lm-bingkai"><table class="tabel lm-tabel lm-mitra" role="table" aria-labelledby="lm-mitra-j"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Nama</th>' +
      mod.map(function (m) { return '<th role="columnheader" scope="col" class="ka">' + esc(m.pendek) + "</th>"; }).join("") +
      '<th role="columnheader" scope="col" class="ka">Latihan</th><th role="columnheader" scope="col">Terakhir</th><th role="columnheader" scope="col">Keadaan</th></tr></thead><tbody role="rowgroup">' +
      tampil.map(function (m) {
        return '<tr role="row"><td role="cell" class="lm-m-nama"><button type="button" id="lm-m-' + esc(m.kunci) + '" data-lm="riwayat" data-k="' + esc(m.kunci) + '" aria-haspopup="dialog">' + esc(m.nama) + "</button></td>" +
          mod.map(function (x) {
            var s = m.modul[x.id];
            return '<td role="cell" class="ka lm-skor" data-l="' + esc(x.pendek) + '">' + (s ? "<span><b" + (s.akhir < AMBANG ? ' class="lm-kurang"' : "") + ">" + s.akhir + "</b> <small>terbaik " + s.terbaik + "</small></span>" : '<span class="lm-redup">belum</span>') + "</td>";
          }).join("") +
          '<td role="cell" class="ka lm-banyak" data-l="Latihan">' + H.angka(m.hasil.length) + '</td><td role="cell" class="lm-waktu" data-l="Terakhir">' + esc(waktuTeks(m.waktu)) + '</td><td role="cell" class="lm-m-status">' + pilStatus(m.status) + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      (tampil.length < cocok.length ? '<div class="daftar-lagi"><button class="tombol hantu" id="lm-lagi" type="button" data-lm="lagi">Tampilkan lagi</button></div>' : "");
  }

  /* ---------------- menggambar ---------------- */
  function gambar() {
    var H = L.H, v = L.v, aktif = document.activeElement, id = aktif && v.contains(aktif) ? aktif.id : "", akar, pos = null, lama = window.scrollY, tujuan;
    if (id === "lm-q") pos = aktif.selectionStart;
    v.innerHTML = '<div class="lm" data-arg="' + H.esc(L.arg) + '">' + (L.arg ? htmlKelas(L.arg) : htmlDaftar()) + "</div>";
    akar = v.firstChild;
    if (L.arg && L.data) isiMitra();
    akar.addEventListener("click", klik);
    akar.addEventListener("input", function (e) { if (e.target.id === "lm-q") { L.q = e.target.value; L.tampil = HALAMAN; isiMitra(); } });
    akar.addEventListener("change", function (e) { if (e.target.id === "lm-urut") { L.urut = e.target.value; L.tampil = HALAMAN; isiMitra(); } });
    if (L.sorotBaru && L.baru === L.arg) { L.sorotBaru = false; tujuan = H.$("#lm-bagi-j", v); if (tujuan) tujuan.focus({ preventScroll: true }); }
    else if (id) {
      tujuan = document.getElementById(id);
      if (tujuan) { tujuan.focus({ preventScroll: true }); if (pos != null) try { tujuan.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } }
      window.scrollTo(0, lama);
    }
  }
  function klik(e) {
    var t = e.target.closest("[data-lm]"), H = L.H, a, k;
    if (!t) return;
    a = t.getAttribute("data-lm"); k = kelasCari(t.getAttribute("data-k") || L.arg);
    if (a === "buat") dialogBuat();
    else if (a === "ganti") dialogGanti(k);
    else if (a === "ulang") muatAwal();
    else if (a === "muat") muatUlang(t);
    else if (a === "salin-tautan") H.salin(tautan(k), "Tautan kelas disalin");
    else if (a === "salin-undangan") H.salin(pesanUndangan(k), "Pesan undangan disalin. Tempel di WhatsApp");
    else if (a === "aktif") ubahAktif(t, k);
    else if (a === "semua-tema") { L.semuaTema = !L.semuaTema; gambar(); }
    else if (a === "saring") {
      L.saring = t.getAttribute("data-nilai"); L.tampil = HALAMAN;
      H.$$("[data-lm='saring']", L.v).forEach(function (b) { b.setAttribute("aria-pressed", b === t ? "true" : "false"); });
      isiMitra();
    }
    else if (a === "lepas") { L.saring = "semua"; L.q = ""; gambar(); H.$("#lm-q", L.v).focus(); }
    else if (a === "lagi") {
      a = L.tampil; L.tampil += HALAMAN; isiMitra();
      t = H.$$(".lm-m-nama button", L.v)[a]; if (t) t.focus({ preventScroll: true });
    }
    else if (a === "riwayat") dialogRiwayat(t.getAttribute("data-k"), "");
    else if (a === "csv") unduhCsv(k);
  }
  function ubahAktif(t, k) {
    var H = L.H, tutup = k.aktif, isi = t.innerHTML;
    t.disabled = true; t.textContent = tutup ? "Menutup…" : "Membuka…";
    minta("latihanKelasSimpan", { id: k.id, aktif: !tutup }).then(function () {
      t.disabled = false; gambar();
      fokusId("lm-aktif-" + k.id);
      H.toast(tutup ? "Kelas ditutup" : "Kelas dibuka lagi", "check");
    }, function (e) { t.disabled = false; t.innerHTML = isi; H.toast(e.message, "alert"); });
  }
  function fokusId(id) { var b = document.getElementById(id); if (b && L.v.contains(b)) b.focus({ preventScroll: true }); }

  /* ---------------- dialog ---------------- */
  function kirimForm(f, kerja) {
    var b = L.H.$("[data-simpan]", f), label = b.textContent, g = L.H.$(".galat", f);
    b.disabled = true; b.textContent = "Menyimpan…"; g.hidden = true;
    kerja().catch(function (e) { b.disabled = false; b.textContent = label; L.H.galatForm(f, e.message); });
  }
  function dialogBuat() {
    var H = L.H, f;
    H.bukaDialog('<form id="lm-form" class="lm-dlg" novalidate>' + H.kepalaDlg("Buat kelas", "Satu kelas untuk satu pelatihan atau satu kelompok petugas") +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' +
      '<div class="isian"><label for="lm-nama">Nama kelas</label><input id="lm-nama" type="text" maxlength="80" autocomplete="off" placeholder="Pelatihan Sakernas Februari 2027" aria-describedby="lm-nama-k"><span class="petunjuk" id="lm-nama-k">Mitra melihat nama ini saat membuka tautan.</span></div>' +
      '<fieldset class="lm-pilihan"><legend>Modul latihan</legend>' + MODUL.map(function (m) { return '<label><input type="checkbox" name="lm-modul" value="' + m.id + '"><span>' + H.esc(m.nama) + "</span></label>"; }).join("") +
      '<span class="petunjuk">Boleh lebih dari satu. Modul tidak bisa diubah setelah kelas jadi.</span></fieldset></div>' + H.kakiDlg("", "Buat kelas") + "</form>");
    f = H.$("#lm-form");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var nama = H.$("#lm-nama", f).value.trim(), modul = H.$$("input[name='lm-modul']", f).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (nama.length < 3) { H.galatForm(f, "Tulis nama kelas, misalnya Pelatihan Sakernas Februari 2027."); H.$("#lm-nama", f).focus(); return; }
      if (!modul.length) { H.galatForm(f, "Pilih minimal satu modul latihan."); H.$("input[name='lm-modul']", f).focus(); return; }
      kirimForm(f, function () {
        return minta("latihanKelasSimpan", { nama: nama, modul: modul }).then(function (res) {
          if (document.body.contains(f)) H.tutupDialog();
          L.baru = res.kode || ""; L.sorotBaru = !!res.kode;
          H.toast("Kelas dibuat", "check");
          if (res.kode && !L.v.hidden) location.hash = "#/latihan/" + res.kode; else gambar();   /* sudah pindah halaman: jangan ditarik kembali */
        });
      });
    });
  }
  function dialogGanti(k) {
    var H = L.H, f;
    H.bukaDialog('<form id="lm-form" class="lm-dlg" novalidate>' + H.kepalaDlg("Ganti nama kelas", "Kode dan tautannya tetap sama") +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p><div class="isian"><label for="lm-nama">Nama kelas</label><input id="lm-nama" type="text" maxlength="80" autocomplete="off" value="' + H.esc(k.nama) + '"></div></div>' + H.kakiDlg("", "Simpan nama") + "</form>");
    f = H.$("#lm-form");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var nama = H.$("#lm-nama", f).value.trim();
      if (nama.length < 3) { H.galatForm(f, "Nama kelas minimal 3 huruf."); H.$("#lm-nama", f).focus(); return; }
      kirimForm(f, function () {
        return minta("latihanKelasSimpan", { id: k.id, nama: nama }).then(function () { H.tutupDialog(); gambar(); fokusId("lm-ganti"); H.toast("Nama kelas diganti", "check"); });
      });
    });
  }
  function dialogRiwayat(kunci, kabar) {
    var H = L.H, esc = H.esc, r = L.rekap[L.arg], m = r && r.mitra.filter(function (x) { return x.kunci === kunci; })[0], boleh = H.peranMin("pengelola"), akar;
    if (!m) { H.tutupDialog(); return; }
    H.bukaDialog('<div class="lm-dlg">' + H.kepalaDlg(m.nama, H.angka(m.hasil.length) + " latihan" + (m.belum.length ? ". Belum dikerjakan: " + esc(rangkai(m.belum.map(function (x) { return x.nama; }))) : "")) +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p><p class="lm-kabar" role="status" tabindex="-1">' + esc(kabar) + '</p><ul class="lm-riwayat">' +
      m.hasil.slice().reverse().map(function (h) {
        var x = MODUL.filter(function (y) { return y.id === h.modul; })[0];
        return '<li><div class="lm-r-skor"><b' + (h.skor < AMBANG ? ' class="lm-kurang"' : "") + ">" + h.skor + "</b><small>" + esc(h.benar) + "/" + esc(h.jumlah) + ' benar</small></div><div class="lm-r-isi"><b>' + esc(x.nama) + "</b><span>" + esc(waktuTeks(h.waktu)) +
          (Number(h.menit) > 0 ? ", " + Number(h.menit).toLocaleString("id-ID") + " menit" : "") + (h.nama !== m.nama ? ", ditulis “" + esc(h.nama) + "”" : "") + "</span>" +
          (h.tema.length ? "<span>Salah di: " + esc(h.tema.join(", ")) + "</span>" : "") + "</div>" +
          (boleh ? '<div class="lm-r-aksi"><button class="tombol hantu" type="button" data-hapus="' + esc(h.id) + '">' + H.ic("trash") + 'Hapus<span class="sr"> hasil ' + esc(x.pendek) + " " + esc(waktuTeks(h.waktu)) + "</span></button></div>" : "") + "</li>";
      }).join("") + "</ul></div>" + H.kakiDlg("", "").replace(">Batal<", ">Tutup<") + "</div>");
    akar = H.$(".lm-dlg", document.getElementById("dlg") || document);
    if (kabar) H.$(".lm-kabar", akar).focus();
    akar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-hapus], [data-yakin], [data-urung]"), kotak, id, g = H.$(".galat", akar);
      if (!b) return;
      kotak = b.closest(".lm-r-aksi");
      if (b.hasAttribute("data-hapus")) {
        kotak.dataset.isi = kotak.innerHTML;
        kotak.innerHTML = '<span>Hapus hasil ini? Tidak bisa dikembalikan.</span><button class="tombol bahaya yakin" type="button" data-yakin="' + esc(b.getAttribute("data-hapus")) + '">Ya, hapus</button><button class="tombol hantu" type="button" data-urung>Jangan</button>';
        kotak.classList.add("lm-tanya"); H.$("[data-urung]", kotak).focus();
      } else if (b.hasAttribute("data-urung")) {
        kotak.innerHTML = kotak.dataset.isi; kotak.classList.remove("lm-tanya"); H.$("button", kotak).focus();
      } else {
        id = b.getAttribute("data-yakin"); g.hidden = true;
        H.$$("button", kotak).forEach(function (x) { x.disabled = true; }); b.textContent = "Menghapus…";
        minta("latihanHapus", { id: id }).then(function () {
          gambar();
          if (L.rekap[L.arg] && L.rekap[L.arg].mitra.some(function (x) { return x.kunci === kunci; })) { dialogRiwayat(kunci, "Hasil dihapus."); return; }
          H.tutupDialog(); H.toast("Hasil dihapus", "check");
        }, function (er) {
          kotak.innerHTML = kotak.dataset.isi; kotak.classList.remove("lm-tanya");
          g.textContent = er.message; g.hidden = false; g.scrollIntoView({ block: "nearest" });
        });
      }
    });
  }

  /* ---------------- CSV ---------------- */
  /* sel yang diawali = + - @ bisa dijalankan Excel sebagai rumus, jadi diberi tanda petik di depan */
  function sel(x) {
    var s = String(x == null ? "" : x);
    if (/^\s*[=+\-@]/.test(s)) s = "'" + s;
    return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function susunCsv(k) {
    var mod = modulKelas(k), baris = [["Nama mitra"]], awal = baris[0];
    mod.forEach(function (m) { awal.push(m.pendek + " terakhir", m.pendek + " terbaik"); });
    awal.push("Jumlah latihan", "Latihan terakhir", "Keadaan", "Belum dikerjakan", "Pernah salah di tema");
    urutkan(L.rekap[k.id].mitra).forEach(function (m) {
      var b = [m.nama], tema = {};
      mod.forEach(function (x) { var s = m.modul[x.id]; b.push(s ? s.akhir : "", s ? s.terbaik : ""); });
      m.hasil.forEach(function (h) { h.tema.forEach(function (t) { tema[t] = 1; }); });
      b.push(m.hasil.length, m.waktu, STATUS[m.status].t, m.belum.map(function (x) { return x.pendek; }).join(", "), Object.keys(tema).join(", "));
      baris.push(b);
    });
    return "\ufeff" + baris.map(function (b) { return b.map(sel).join(";"); }).join("\r\n");
  }
  function unduhCsv(k) {
    var d = new Date(), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([susunCsv(k)], { type: "text/csv;charset=utf-8" }));
    a.download = "latihan-" + k.id + "-" + d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate()) + ".csv";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    L.H.toast("CSV diunduh, " + L.H.angka(L.rekap[k.id].mitra.length) + " mitra", "download");
  }

  /* ---------------- pintu masuk ----------------
     app.js memanggil ini setiap kali halaman digambar ulang, juga saat daftar berkas
     diperbarui di latar. Kalau isinya sudah tampil, jangan digambar lagi supaya
     ketikan dan posisi gulir tidak hilang. */
  function tampil(v, H, arg) {
    var kode = String(arg || "").trim().toUpperCase(), sama = L.v === v && L.arg === kode && v.firstChild && v.firstChild.className === "lm";
    if (L.siapa !== H.saya.id) { L.siapa = H.saya.id; L.data = null; L.rekap = {}; L.galat = ""; L.muat = false; L.giliran++; sama = false; }
    if (L.arg !== kode) { L.q = ""; L.saring = "semua"; L.tampil = HALAMAN; L.semuaTema = false; if (L.baru !== kode) L.baru = ""; }
    L.H = H; L.v = v; L.arg = kode;
    if (!L.data) {
      if (L.muat) { if (!sama) gambar(); }
      else if (!sama || !L.galat) muatAwal();
      return;
    }
    if (!sama) gambar();
    if (Date.now() - L.jam > SEGAR_MS) muatUlang(null);
  }
  window.PINTU_LATIHAN = { tampil: tampil };
})();
