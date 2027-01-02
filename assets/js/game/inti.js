/* =====================================================================
   PINTU Kukar — Main: halaman game pegawai dan alat bersama semua game.
   Dimuat hanya saat halaman #/virtual-office dibuka.
   Tiap game = satu berkas di assets/js/game/<id>.js yang memanggil
     PINTU_GAME.daftarkan("<id>", function mulai(api) { ... })
   Skor disimpan di perangkat masing-masing (localStorage), tidak dikirim.
   ===================================================================== */
(function () {
  "use strict";
  var DAFTAR = [
    { id: "kota", judul: "Virtual Office BPS Kukar", ket: "Kantor BPS Kukar dalam bentuk 3D. Jaga loket PST dan layani tamu dari PINTAR Kukar lewat suara atau tulisan, ngobrol dengan sesama pegawai, lalu keliling Tenggarong, Samarinda, dan semua kecamatan Kukar naik motor atau mobil.", lama: "sesukamu", jenis: "Kantor dan kota 3D, online", warna: "#1E7F4F", tiga: true, rekor: "{n} penemuan", bagian: ["laga-data", "jelajah-data", "jelajah-landmark", "kota-peta", "kota-fasad", "kota-dunia", "kota-wilayah", "kota-data", "kota-mobil", "kota-pasca", "kota-rupa", "kota-isi", "kota-bunyi", "kota-layar", "kota-tempat", "kota-lalin", "bola-data", "kota-dalam", "kota-relai", "kota-daring", "kota-obrol", "kota-layanan", "kota-tes"] },
    { id: "bola", judul: "Liga Statistik", ket: "Sepak bola 11 lawan 11 antartim kerja BPS Kukar, pemainnya sesuai SK Tim Kerja 2026. Pilih mode original atau pakai jurus statistik. Lawan komputer, turnamen, berdua di satu laptop, atau online lewat kode room.", lama: "4\u201310 menit", jenis: "Sepak bola 3D", warna: "#1F7A3D", tiga: true, rekor: "{n} kemenangan", bagian: ["laga-data", "bola-data", "laga-stat", "bola-mesin", "bola-orang", "bola-stadion", "bola-tampil", "bola-suara"] },
    { id: "laga", judul: "Adu Jurus", ket: "Duel satu lawan satu antarpegawai dengan jurus statistik, dari kurva normal sampai random forest. Lawan komputer, berdua di satu laptop, atau buat room dan bagikan kodenya untuk main online.", lama: "2\u20133 menit", jenis: "Duel 1 lawan 1", warna: "#B4531A", tiga: true, rekor: "{n} kemenangan", bagian: ["laga-data", "laga-orang", "laga-mesin", "laga-efek", "laga-stat", "laga-adegan", "laga-pasca", "laga-tampil"] },
    { id: "jelajah", judul: "Keliling Kabupaten", ket: "Naik motor santai dari Tenggarong sampai hulu dan pesisir Kukar. Singgah di Mahakam, museum, jembatan, danau, sampai Tabang, dan kumpulkan cap paspornya.", lama: "sesukamu", jenis: "Jalan-jalan 3D", warna: "#1E7F4F", tiga: true, rekor: "{n} tempat dikunjungi", bagian: ["jelajah-data", "jelajah-dunia", "jelajah-landmark", "jelajah-antar"] },
    { id: "touring", judul: "Touring Kukar", ket: "Naik motor menyusuri Mahakam, kebun sawit, dan perbukitan. Ambil kuesioner, hindari truk dan lubang.", lama: "2\u20135 menit", jenis: "Balap 3D", warna: "#C2410C", tiga: true },
    { id: "kejar", judul: "Kejar Responden", ket: "Datangi rumah yang lampunya menyala, hindari soang, dan penuhi target sebelum magrib.", lama: "2\u20135 menit", jenis: "Aksi kampung", warna: "#0F766E", tiga: true },
    { id: "beres", judul: "Beres Arsip", ket: "Beri kata kunci pada berkas kantor yang namanya tidak jelas, supaya mudah ditemukan di PINTU.", ketPengguna: "Beri kata kunci pada berkas kantor yang namanya tidak jelas. Hasilnya jadi usulan untuk pengelola PINTU.", lama: "3\u20135 menit", jenis: "Main sambil kerja", warna: "#1C5AA3" }
  ];
  /* three.js 0.170.0 (MIT). Diperiksa sidik jarinya sebelum dijalankan. */
  var TIGA = { sri: "sha384-IDC7sAMAIMB/TZ6dgKKPPAKZ2bXXXP8+FBMBC8cU319eBhKITx+PaalhfDkDNH28",
    url: ["https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js", "https://unpkg.com/three@0.170.0/build/three.module.min.js"] };
  var pabrik = {}, H = null, wadah = null, aktif = null, tigaJanji = null, muatJanji = {};
  var esc = function (s) { return H.esc(s); }, ic = function (n) { return H.ic(n); };
  function pulang() { if (H.keluar) location.href = H.keluar; else location.hash = "#/virtual-office"; }
  function info(id) { for (var i = 0; i < DAFTAR.length; i++) if (DAFTAR[i].id === id) return DAFTAR[i]; return null; }

  /* ---------------- simpanan di perangkat ---------------- */
  function kunci(id, k) { return "pintu-game:" + (H && H.saya ? H.saya.id : "-") + ":" + id + ":" + k; }
  function ambil(id, k, bawaan) { try { var v = localStorage.getItem(kunci(id, k)); return v == null ? bawaan : JSON.parse(v); } catch (e) { return bawaan; } }
  function simpan(id, k, v) { try { localStorage.setItem(kunci(id, k), JSON.stringify(v)); } catch (e) {} }

  /* ---------------- suara buatan (tanpa berkas audio; Liga Statistik punya rekaman sendiri di bola-suara.js) ---------------- */
  var Bunyi = {
    ctx: null, keluar: null, bisu: false,
    siap: function () {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.keluar = this.ctx.createGain(); this.keluar.gain.value = this.bisu ? 0 : .5; this.keluar.connect(this.ctx.destination); } catch (e) { return null; } }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(function () {});
      return this.ctx;
    },
    aturBisu: function (b) { this.bisu = b; if (this.keluar) this.keluar.gain.value = b ? 0 : .5; },
    nada: function (f, d, jenis, vol, tunda, fAkhir) {
      if (!(f > 0 && d > 0) || !isFinite(f + d)) return; /* nilai rusak dari game tidak boleh menghentikan bingkai */
      tunda = isFinite(tunda) ? tunda : 0; vol = vol > 0 && isFinite(vol) ? vol : .2; fAkhir = isFinite(fAkhir) ? fAkhir : 0;
      var c = this.siap(); if (!c || this.bisu) return;
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (tunda || 0);
      o.type = jenis || "sine"; o.frequency.setValueAtTime(f, t); if (fAkhir) o.frequency.exponentialRampToValueAtTime(Math.max(20, fAkhir), t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(this.keluar); o.start(t); o.stop(t + d + .02);
    },
    derau: function (d, vol, saring) {
      if (!(d > 0) || !isFinite(d)) return;
      var c = this.siap(); if (!c || this.bisu) return;
      var n = Math.max(1, Math.floor(c.sampleRate * d)), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0);
      for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      s.buffer = b; f.type = "lowpass"; f.frequency.value = isFinite(saring) && saring > 0 ? saring : 1200; g.gain.value = isFinite(vol) && vol > 0 ? vol : .25; s.connect(f); f.connect(g); g.connect(this.keluar); s.start();
    },
    main: function (n) {
      var s = this;
      ({ klik: function () { s.nada(620, .06, "triangle", .12); },
        ambil: function () { s.nada(784, .09, "triangle", .2); s.nada(1175, .14, "triangle", .2, .07); },
        combo: function () { [659, 784, 988, 1319].forEach(function (f, i) { s.nada(f, .1, "triangle", .18, i * .05); }); },
        loncat: function () { s.nada(300, .18, "sine", .18, 0, 620); },
        ketuk: function () { s.derau(.05, .4, 700); setTimeout(function () { s.derau(.05, .4, 700); }, 130); },
        tabrak: function () { s.derau(.35, .5, 500); s.nada(150, .3, "sawtooth", .2, 0, 50); },
        awas: function () { s.nada(440, .12, "square", .08); s.nada(440, .12, "square", .08, .18); },
        kalah: function () { [392, 330, 262].forEach(function (f, i) { s.nada(f, .25, "triangle", .2, i * .18); }); },
        menang: function () { [523, 659, 784, 1047].forEach(function (f, i) { s.nada(f, .22, "triangle", .2, i * .11); }); }
      }[n] || function () {})();
    }
  };

  /* ---------------- three.js dengan pemeriksaan sidik jari ---------------- */
  function tiga() {
    if (tigaJanji) return tigaJanji;
    var coba = function (i) {
      if (i >= TIGA.url.length) return Promise.reject(new Error("Mesin 3D tidak bisa diunduh. Periksa internet lalu coba lagi."));
      var batal = new AbortController(), jam = setTimeout(function () { batal.abort(); }, 30000); /* CDN yang diblokir kadang diam saja */
      return fetch(TIGA.url[i], { integrity: TIGA.sri, mode: "cors", credentials: "omit", signal: batal.signal }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(function (b) { clearTimeout(jam); var u = URL.createObjectURL(new Blob([b], { type: "text/javascript" })); return import(u).then(function (m) { URL.revokeObjectURL(u); return m; }); })
        .catch(function () { clearTimeout(jam); return coba(i + 1); });
    };
    tigaJanji = coba(0).catch(function (e) { tigaJanji = null; throw e; });
    return tigaJanji;
  }
  function muatGame(id) {
    if (pabrik[id]) return Promise.resolve();
    if (muatJanji[id]) return muatJanji[id];
    /* game besar dipecah: bagian pendukung dulu (berurutan), berkas utamanya terakhir */
    var pesan = "Game tidak bisa dimuat. Periksa internet lalu coba lagi.";
    var muat = function (nama, beres) { return new Promise(function (ok, gagal) {
      var s = document.createElement("script"); s.src = (H.dasar || "") + "assets/js/game/" + nama + ".js?v=" + (H.versi || "1");
      s.onload = function () { beres() ? ok() : (s.remove(), gagal(new Error(pesan))); };
      s.onerror = function () { s.remove(); gagal(new Error(pesan)); };
      document.head.appendChild(s);
    }); };
    muatJanji[id] = ((info(id) || {}).bagian || []).reduce(function (j, nama) { return j.then(function () { return muat(nama, function () { return true; }); }); }, Promise.resolve())
      .then(function () { return muat(id, function () { return !!pabrik[id]; }); }).catch(function (e) { delete muatJanji[id]; throw e; });
    return muatJanji[id];
  }

  /* ---------------- halaman daftar game ---------------- */
  var TAMU_URL = "https://pintar.datakukar.com/virtual-office/";
  function gambarDaftar() {
    var kartu = function (g) {
      var r = ambil(g.id, "rekor", 0);
      return '<a class="gm-kartu" href="#/virtual-office/' + g.id + '" style="--c:' + g.warna + '"><span class="gm-sampul"><img src="assets/img/game/' + g.id + ".svg?v=" + (H.versi || 1) + '" alt="" width="640" height="400"></span>' +
        '<span class="gm-teks"><small>' + esc(g.jenis) + " \u00b7 " + esc(g.lama) + "</small><b>" + esc(g.judul) + "</b><span>" + esc(g.ketPengguna && !H.peranMin("pengelola") ? g.ketPengguna : g.ket) + "</span>" +
        '<span class="gm-bawah"><span class="tombol">Main</span>' + (r ? "<em>" + (g.rekor ? esc(g.rekor.replace("{n}", H.angka(r))) : "Rekor " + H.angka(r)) + "</em>" : "") + "</span></span></a>";
    };
    wadah.innerHTML =
      '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>Virtual Office</p>' +
      '<h1>Virtual Office BPS Kukar</h1><p class="kepala-sub">Kantor kita dalam bentuk 3D. Jaga loket PST, layani tamu dari PINTAR Kukar lewat suara atau tulisan, dan ngobrol dengan rekan yang sedang online.</p></div></section>' +
      '<div class="bungkus isi-halaman"><section class="vo-utama" aria-label="Masuk Virtual Office"><div class="vo-gambar"><img src="assets/img/game/virtual-office.jpg?v=' + (H.versi || 1) + '" alt="Loket PST di kantor BPS Kukar versi 3D" width="1600" height="760"></div><div class="vo-isi">' +
      '<p class="vo-siaga" role="status"><i></i><span>Memeriksa siapa yang online\u2026</span></p>' +
      '<p>Di dalamnya ada kantor tiga lantai, pasar Tangga Arung Square, serta Samarinda dan 20 kecamatan Kukar yang bisa dikelilingi naik motor, mobil, atau perahu.</p>' +
      '<div class="vo-tombol"><a class="tombol" href="#/virtual-office/kota">Masuk Virtual Office</a><a class="tombol hantu" href="#/virtual-office/jaga">Jaga loket PST</a></div>' +
      '<p class="vo-tamu">Tamu masuk tanpa akun lewat PINTAR Kukar. <button type="button" data-salin>Salin tautan tamu</button></p></div></section>' +
      '<section class="vo-game vo-kerja"><h2>Hasil kerja dari sini</h2><div class="vo-dua"><a href="#/layanan"><b>Layanan PST</b><span>Setiap tamu yang dilayani di loket tercatat sendiri: lama, topik, dan nilai kepuasan. Rekap bulanannya siap diunduh atau dicetak.</span></a>' +
      '<a href="#/latihan"><b>Latihan mitra</b><span>Buat kelas latihan wawancara, bagikan kodenya ke mitra, lalu lihat siapa yang siap turun dan konsep mana yang masih sering salah.</span></a></div></section>' +
      '<section class="vo-game"><h2>Game di Virtual Office</h2><p>Buat rehat sebentar. Liga Statistik dan Adu Jurus bisa dimainkan berdua dari perangkat masing-masing, dan Beres Arsip sekalian merapikan arsip kantor. Skor tersimpan di perangkat ini saja.</p><div class="gm-rak">' + DAFTAR.filter(function (g) { return g.id !== "kota"; }).map(kartu).join("") + "</div></section></div>";
    wadah.querySelector("[data-salin]").addEventListener("click", function () { var ok = function () { H.toast("Tautan tamu disalin.", "check"); }, gagal = function () { H.toast(TAMU_URL, "link"); }; if (navigator.clipboard) navigator.clipboard.writeText(TAMU_URL).then(ok, gagal); else gagal(); });
  }
  /* di halaman ini cukup melihat jumlah yang online, tanpa ikut tercatat hadir */
  var pantauan = null;
  function pantau() {
    if (pantauan || !H.kotaPeriksa) return; var ini = pantauan = { d: null };
    var s = window.PINTU_KOTA && window.PINTU_KOTA.Daring ? Promise.resolve() : new Promise(function (ok, gagal) { var e = document.createElement("script"); e.src = (H.dasar || "") + "assets/js/game/kota-daring.js?v=" + (H.versi || "1"); e.onload = ok; e.onerror = gagal; document.head.appendChild(e); });
    s.then(function () {
      if (pantauan !== ini) return; var d = ini.d = window.PINTU_KOTA.Daring({ tamu: false, lihat: true, host: H, nama: function () { return ""; }, rupa: function () { return 0; } }), e = wadah.querySelector(".vo-siaga"); if (!e) return;
      var segar = function () { if (!e.isConnected) return; var j = d.petugas ? d.petugas().length : 0, p = d.pegawai ? d.pegawai().length : 0, t = d.tamuLain ? d.tamuLain().length : 0; e.classList.toggle("ada", j > 0); e.querySelector("span").textContent = !d.didukung || d.status === "putus" ? "Status online belum bisa dibaca." : d.status !== "nyala" ? "Memeriksa siapa yang online\u2026" : (j ? (j > 1 ? "Kedua loket PST sedang dijaga. " : "Loket PST sedang dijaga. ") : "Loket PST sedang kosong. ") + (p || t ? [p ? p + " pegawai" : "", t ? t + " tamu" : ""].filter(Boolean).join(" dan ") + " online." : "Belum ada yang online."); };
      if (d.buka) { ["orang", "pergi", "status"].forEach(function (n) { d.pada(n, segar); }); d.buka(); } segar();
    }).catch(function () { if (pantauan === ini) pantauan = null; });
  }
  function berhentiPantau() { var q = pantauan; pantauan = null; if (q && q.d && q.d.tutup) q.d.tutup(); }

  /* ---------------- panggung game ---------------- */
  /* selama game terbuka, halaman PINTU di belakangnya tidak bisa difokus (toast tetap terbaca) */
  function belakang(diam) { Array.prototype.forEach.call(document.querySelectorAll("#aplikasi > header, #aplikasi > main, #aplikasi > footer, #aplikasi > .lompat"), function (e) { e.inert = diam; }); }
  function buka(id) {
    var g = info(id); if (!g) { location.replace("#/virtual-office"); return; }
    var p = document.createElement("div"); p.className = "gm-panggung"; p.tabIndex = -1; p.setAttribute("role", "region"); p.setAttribute("aria-label", "Game " + g.judul); p.style.setProperty("--c", g.warna);
    p.innerHTML = '<div class="gm-bar"><a class="gm-tbl" href="' + esc(H.keluar || "#/virtual-office") + '" aria-label="' + (H.keluar ? "Kembali ke PINTAR Kukar" : "Kembali ke daftar game") + '">' + ic("left") + "<span>Keluar</span></a><b>" + esc(g.judul) + "</b>" +
      '<span class="gm-alat"><button class="gm-tbl" type="button" data-g="bunyi"></button><button class="gm-tbl" type="button" data-g="jeda" aria-label="Jeda" title="Jeda (P)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button></span></div>' +
      '<div class="gm-layar" data-layar></div><div class="gm-tutup" data-tutup hidden></div>';
    document.body.appendChild(p); document.documentElement.classList.add("gm-kunci"); belakang(true); p.focus({ preventScroll: true });
    var layar = p.querySelector("[data-layar]"), tirai = p.querySelector("[data-tutup]");
    var S = { id: id, p: p, bersih: [], bingkai: [], ukur: [], onJeda: [], onLanjut: [], jeda: false, mati: false, raf: 0, akhir: 0, t: 0, kendali: null, panel: null };
    aktif = S;
    Bunyi.aturBisu(!!ambil("umum", "bisu", false));
    var tblBunyi = p.querySelector('[data-g="bunyi"]');
    var gambarBunyi = function () {
      tblBunyi.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>' + (Bunyi.bisu ? '<path d="m16 9 5 6M21 9l-5 6"/>' : '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12"/>') + "</svg>";
      tblBunyi.setAttribute("aria-label", Bunyi.bisu ? "Nyalakan suara" : "Matikan suara"); tblBunyi.title = tblBunyi.getAttribute("aria-label");
    };
    gambarBunyi();
    function pada(el, ev, fn, op) { el.addEventListener(ev, fn, op); S.bersih.push(function () { el.removeEventListener(ev, fn, op); }); }
    pada(tblBunyi, "click", function () { Bunyi.aturBisu(!Bunyi.bisu); simpan("umum", "bisu", Bunyi.bisu); gambarBunyi(); });

    function tutupPanel() { if (S.panel) { S.panel = null; tirai.hidden = true; tirai.innerHTML = ""; p.focus({ preventScroll: true }); } }
    function overlay(o) {
      S.panel = o; tirai.hidden = false;
      tirai.innerHTML = '<div class="gm-panel" role="dialog" aria-modal="true" aria-labelledby="gm-jdl">' + (o.kecil ? "<small>" + esc(o.kecil) + "</small>" : "") + '<h2 id="gm-jdl">' + esc(o.judul) + "</h2>" + (o.isi || "") +
        '<div class="gm-tombol">' + (o.tombol || []).map(function (b, i) { return '<button type="button" class="tombol' + (b.utama ? "" : " hantu") + '" data-i="' + i + '">' + esc(b.teks) + "</button>"; }).join("") + "</div></div>";
      Array.prototype.forEach.call(tirai.querySelectorAll("[data-i]"), function (b) { b.addEventListener("click", function () { Bunyi.main("klik"); var t = o.tombol[+b.getAttribute("data-i")]; if (!t.tetap) tutupPanel(); if (t.aksi) t.aksi(); }); });
      var u = tirai.querySelector(".tombol:not(.hantu)") || tirai.querySelector(".tombol"); if (u) u.focus({ preventScroll: true });
      return tutupPanel;
    }
    function jeda(diam) {
      if (S.jeda || S.mati || S.panel || !S.kendali) return; /* belum selesai dimuat: tidak ada yang dijeda */
      S.jeda = true; S.onJeda.forEach(function (f) { f(); });
      if (!diam) overlay({ judul: "Dijeda", tombol: [{ teks: "Lanjut", utama: true, aksi: lanjut }].concat((S.kendali.menuJeda || []).map(function (q) { return { teks: q.teks, aksi: function () { lanjut(); q.aksi(); } }; }), [{ teks: "Keluar", aksi: pulang }]) });
    }
    function lanjut() { if (!S.jeda) return; S.jeda = false; S.akhir = 0; S.onLanjut.forEach(function (f) { f(); }); }
    pada(p.querySelector('[data-g="jeda"]'), "click", function () { if (S.jeda) { tutupPanel(); lanjut(); } else jeda(); });
    /* sesudah diklik, fokus kembali ke panggung supaya Spasi dan Enter tidak menekan tombol itu lagi */
    pada(p.querySelector(".gm-bar"), "click", function (e) { if (e.detail && !S.panel && !S.mati) p.focus({ preventScroll: true }); });
    /* game boleh menolak jeda otomatis, mis. saat masih di menu atau menunggu lawan */
    pada(document, "visibilitychange", function () { if (document.hidden && !(S.kendali && S.kendali.santai && S.kendali.santai())) jeda(); });
    pada(window, "keydown", function (e) {
      if (e.key === "Tab" && S.panel) { /* fokus berputar di panel dan bar atas saja */
        var f = Array.prototype.filter.call(p.querySelectorAll(".gm-bar a, .gm-bar button, .gm-tutup a, .gm-tutup button, .gm-tutup input, .gm-tutup select"), function (x) { return !x.disabled && x.getClientRects().length; }), n = f.indexOf(document.activeElement);
        if (f.length) { e.preventDefault(); f[n < 0 ? 0 : (n + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
        return;
      }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return;
      if (e.key === "p" || e.key === "P" || e.key === "Escape") { if (S.jeda) { tutupPanel(); lanjut(); } else jeda(); e.preventDefault(); }
      else if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight| )$/.test(e.key) && !S.panel && !(e.key === " " && /^(A|BUTTON)$/.test((e.target || {}).tagName || ""))) e.preventDefault();
    });
    function ukuran() { return { w: layar.clientWidth, h: layar.clientHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) }; }
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { var u = ukuran(); if (u.w && u.h) S.ukur.forEach(function (f) { f(u.w, u.h, u.dpr); }); }); ro.observe(layar); S.bersih.push(function () { ro.disconnect(); }); }
    function putar(t) {
      if (S.mati) return;
      S.raf = requestAnimationFrame(putar);
      if (S.jeda) { S.akhir = 0; return; }
      var dt = S.akhir ? Math.min(.05, (t - S.akhir) / 1000) : 0; S.akhir = t; S.t += dt;
      for (var i = 0; i < S.bingkai.length; i++) S.bingkai[i](dt, S.t);
    }
    var api = {
      info: g, wadah: layar, ukuran: ukuran, host: H,
      kurangiGerak: !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches),
      sentuh: !!(window.matchMedia && matchMedia("(pointer: coarse)").matches),
      pada: pada, bingkai: function (f) { S.bingkai.push(f); return function () { S.bingkai = S.bingkai.filter(function (x) { return x !== f; }); }; },
      onUkur: function (f) { S.ukur.push(f); var u = ukuran(); f(u.w, u.h, u.dpr); }, onJeda: function (f) { S.onJeda.push(f); }, onLanjut: function (f) { S.onLanjut.push(f); },
      onTutup: function (f) { S.bersih.push(f); },
      hud: function (html) { var d = document.createElement("div"); d.className = "gm-hud"; d.innerHTML = html || ""; layar.appendChild(d); return d; },
      overlay: overlay, tutupPanel: tutupPanel, dijeda: function () { return S.jeda; },
      ambil: function (k, b) { return ambil(id, k, b); }, simpan: function (k, v) { simpan(id, k, v); },
      skor: { terbaik: function () { return ambil(id, "rekor", 0); }, simpan: function (n) { n = Math.round(n); var l = ambil(id, "rekor", 0), r = n > l; if (r) simpan(id, "rekor", n); return { rekor: r && l > 0, pertama: l === 0, terbaik: Math.max(l, n) }; } },
      bunyi: { main: function (n) { if (!S.mati) Bunyi.main(n); }, nada: function () { if (!S.mati) Bunyi.nada.apply(Bunyi, arguments); }, derau: function (a, b, c) { if (!S.mati) Bunyi.derau(a, b, c); }, konteks: function () { return Bunyi.siap(); }, keluar: function () { Bunyi.siap(); return Bunyi.keluar; } },
      getar: function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
      tiga: tiga,
      bagikan: function (teks) { var ok = function () { H.toast("Hasil disalin. Tinggal tempel di grup.", "check"); }; if (navigator.clipboard) navigator.clipboard.writeText(teks).then(ok, function () { H.toast("Tidak bisa menyalin otomatis.", "alert"); }); }
    };
    layar.innerHTML = '<p class="gm-muat"><span class="putar"></span>Menyiapkan ' + esc(g.judul) + "\u2026</p>";
    muatGame(id).then(function () { return g.tiga ? tiga() : null; }).then(function (THREE) {
      if (S.mati) return; layar.innerHTML = ""; if (THREE) api.THREE = THREE;
      S.kendali = pabrik[id](api) || {}; S.raf = requestAnimationFrame(putar);
    }).catch(function (e) {
      if (S.mati) return; if (window.console) console.error(e);
      layar.innerHTML = ""; overlay({ judul: "Game belum bisa dibuka", isi: "<p>" + esc(e.message || "Terjadi kesalahan.") + "</p>", tombol: [{ teks: "Coba lagi", utama: true, aksi: function () { tutup(); if (g.bagian) { delete pabrik[id]; delete muatJanji[id]; } /* bagian yang terpotong ikut diunduh lagi */ buka(id); } }, { teks: "Kembali", aksi: pulang }] });
    });
  }
  function tutup() {
    var S = aktif; if (!S) return; aktif = null; S.mati = true; cancelAnimationFrame(S.raf);
    try { if (S.kendali && S.kendali.hancurkan) S.kendali.hancurkan(); } catch (e) { if (window.console) console.error(e); }
    S.bersih.forEach(function (f) { try { f(); } catch (e) {} });
    S.p.remove(); document.documentElement.classList.remove("gm-kunci"); belakang(false);
  }

  window.PINTU_GAME = {
    daftarkan: function (id, mulai) { pabrik[id] = mulai; },
    tampil: function (el, id, host) {
      wadah = el; H = host;
      if (id === "jaga" || id === "masuk") { H.langsung = id; id = "kota"; }
      if (aktif && aktif.id === id) return; /* data PINTU disegarkan: jangan ulang game yang sedang jalan */
      var lama = aktif && aktif.id; tutup(); if (!host.tamu && !(pantauan && !id && el.querySelector(".vo-utama"))) { berhentiPantau(); gambarDaftar(); }
      if (id) { berhentiPantau(); buka(id); return; } if (!host.tamu) pantau(); if (lama) { var k = el.querySelector('[href="#/virtual-office/' + lama + '"]'); if (k) k.focus({ preventScroll: true }); }
    },
    tutup: function () { berhentiPantau(); tutup(); }
  };
})();
