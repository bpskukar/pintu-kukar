/* =====================================================================
   PINTU Kukar — Beres Arsip: main sambil melabeli berkas bernama tidak jelas.
   Hasil baru dikirim setelah pemain memeriksanya dan menekan "Simpan ke PINTU".
   Game ini hanya menambah label; tidak mengubah, memindah, atau menghapus berkas.
   ===================================================================== */
(function () {
  "use strict";
  var PI = Math.PI, acak = Math.random, RONDE = 8;
  function jepit(v, a, b) { return v < a ? a : v > b ? b : v; }
  /* Teks isian: tanpa karakter kendali/tak terlihat, dan tidak diawali tanda yang dibaca Sheet sebagai rumus. */
  function bersih(s, n) { return String(s == null ? "" : s).replace(/\p{Cf}/gu, "").replace(/[\p{C}\s]+/gu, " ").replace(/^[=+@'\-\s]+/, "").slice(0, n || 200).replace(/[\uD800-\uDBFF]$/, "").trim(); }
  function pilihSatu(a) { return a[Math.floor(acak() * a.length)]; }
  function biji(s) { return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }

  var RAK = [
    { nama: "Dipakai", arti: "Masih dipakai.", c: "#1F8A7A", ikon: "M14 3.5l6.5 6.5-4 1-4 4-.8 5L4.5 12.8l5-.8 4-4zM4 20l5-5" },
    { nama: "Final", arti: "Versi yang sudah jadi.", c: "#4C8A34", ikon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5.5-6.5" },
    { nama: "Draf", arti: "Masih dikerjakan.", c: "#B8740F", ikon: "M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5" },
    { nama: "Arsip lama", arti: "Cukup disimpan.", c: "#8A5A3C", ikon: "M4.5 8h15v12h-15zM3 4h18v4H3zM10 12h4" },
    { nama: "Dobel", arti: "Ada kembarannya.", c: "#B5452F", ikon: "M8.5 8.5h11v11h-11zM4.5 15.5v-11h11" }
  ];
  var PANGKAT = [[0, "Magang Arsip"], [8, "Penata Map"], [24, "Penjaga Rak"], [64, "Pemandu Arsip"], [150, "Empu Arsip"]];
  var GIAT = ["SE2026", "Susenas", "Sakernas", "Podes", "Regsosek", "PDRB", "DDA"];
  var JENIS = {
    i: ["foto kegiatan", "dokumentasi", "foto lapangan", "tangkapan layar", "surat", "kuitansi"],
    v: ["video kegiatan", "dokumentasi", "rekaman rapat", "tutorial"],
    a: ["undangan", "surat tugas", "SPJ", "notulen", "laporan", "daftar hadir", "surat masuk", "sertifikat"],
    d: ["laporan", "undangan", "notulen", "surat tugas", "KAK", "konsep surat"],
    s: ["rekap", "data", "SPJ", "jadwal", "daftar hadir", "target realisasi", "anggaran"],
    p: ["paparan", "materi pelatihan", "bahan rapat", "laporan"],
    o: ["daftar hadir", "pendaftaran", "survei kepuasan"],
    n: ["data", "laporan", "aplikasi", "cadangan data"]
  };
  JENIS.w = JENIS.c = JENIS.d; JENIS.x = JENIS.s; JENIS.t = JENIS.p;
  var BULAN = "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember".split(" ");
  var WG = { dok: "#2F6DB5", tabel: "#2E8B57", pdf: "#C0392B", slide: "#C96A1E", media: "#1F7F8A", lain: "#7A6A58" };

  /* ---------------- mengenali nama yang tidak jelas ---------------- */
  function himpun(s) { var o = Object.create(null); s.split(" ").forEach(function (k) { o[k] = 1; }); return o; }
  var BISING = himpun("img image gambar foto photo pic mp dsc dscn dscf pxl mvimg vid video mov pano burst screenshot screen recording tangkapan layar whatsapp wa audio ptt aud received fb telegram signal scan scanned scanner cam camscanner adobe doc docs document dokumen file berkas data book buku sheet lembar spreadsheet worksheet workbook presentation presentasi slide form formulir untitled tanpa judul new baru microsoft word excel powerpoint text teks salinan copy of dari salin final fix fixed revisi rev revised draft draf versi version ver edit edited ok oke banget terbaru akhir acc ttd print upload kirim compressed compress merged merge ilovepdf pdf jpg jpeg png docx xlsx pptx hasil page halaman part bagian at pukul am pm coba tes test asdf xxx lain lainnya misc tmp temp dan the an " +
    "jan januari january feb februari february mar maret march apr april mei may jun juni june jul juli july agu agt agustus aug august sep sept september okt oktober oct october nov november des desember dec december");
  var UMUM = himpun("undangan surat tugas laporan notulen notula spj absen absensi daftar hadir lampiran rekap rapat kegiatan materi paparan jadwal dokumentasi bahan template contoh tabel nota kwitansi kuitansi berita acara");
  /* Menghitung kata bermakna: isi (khas) dan umum (jenis dokumen saja). */
  function urai(nama) {
    var t = String(nama || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/), h = { isi: 0, umum: 0 };
    for (var i = 0; i < t.length; i++) {
      var k = t[i], m;
      if (k.length < 2 || BISING[k] || /^\d+$/.test(k) || /\d[a-z]+\d/.test(k) || (k.length > 9 && /\d/.test(k) && /[a-z]/.test(k))) continue;
      if ((m = /^([a-z]+)\d+$/.exec(k)) && (m[1].length < 2 || BISING[m[1]])) continue;
      if (UMUM[k]) h.umum++; else h.isi++;
    }
    return h;
  }
  function samar(nama) {
    var s = String(nama || "").replace(/\.[a-z0-9]{1,5}$/i, ""), u = urai(s);
    if (/^\s*(salinan dari|copy of)\s|[-_ ](copy|salin|salinan)(\s*\(?\d*\)?)$/i.test(s)) return u.isi <= 1;
    return u.isi === 0 && u.umum <= 2;
  }
  var BLN = {};
  "jan januari january,feb februari pebruari february,mar maret march,apr april,mei may,jun juni june,jul juli july,agu agt agustus aug august,sep sept september,okt oktober oct october,nov november,des desember dec december".split(",").forEach(function (x, i) { x.split(" ").forEach(function (k) { BLN[k] = i + 1; }); });
  /* Tahun yang berdiri sendiri. "SE2026" bukan tahun berkas; dua tahun berbeda berarti tidak pasti. */
  function tahunTeks(s) { var o = {}, k; String(s).replace(/(^|[^a-z0-9])(20\d\d)(?![a-z0-9])/gi, function (m, x, y) { if (+y <= new Date().getFullYear() + 1) o[y] = 1; return m; }); k = Object.keys(o); return k.length === 1 ? k[0] : ""; }
  function tanggalNama(n) {
    var s = String(n || "").replace(/\.(?=[a-z0-9]*[a-z])[a-z0-9]{1,5}$/i, ""), kini = new Date().getFullYear() + 1, a, b, y, o = {}, m = /(?:^|\D)(\d\d?)[-_.](\d\d?)[-_.](20\d\d)(?!\d)/.exec(s);
    if (m && +m[3] <= kini) { a = +m[1]; b = +m[2]; return { th: m[3], bl: b >= 1 && b <= 12 && (a > 12 || a === b) ? b : b > 12 && a >= 1 && a <= 12 ? a : 0 }; } /* 05-12 bisa Mei atau Desember: jangan menebak */
    if ((m = /(?:^|\D)(20\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?!\d)/.exec(s)) && +m[1] <= kini) return { th: m[1], bl: +m[2] };
    if (/^[\W_]*(img|dsc[nf]?|mvi|mov|pano|pict|cimg|sam|vid|p)[\W_]*20\d\d([\W_]+\d*)*$/i.test(s) || !(y = tahunTeks(s))) return null; /* IMG_2024 itu nomor urut kamera */
    s.toLowerCase().split(/[^a-z]+/).forEach(function (k) { if (BLN[k]) o[BLN[k]] = 1; }); b = Object.keys(o);
    return { th: y, bl: b.length === 1 ? +b[0] : 0 };
  }

  /* ---------------- menggabungkan dengan label yang sudah ada ---------------- */
  /* Batasnya sama dengan simpanLabel di Kode.gs: kata 300, label 8 buah, catatan 300. Yang tidak muat masuk `tolak`, bukan dipotong. */
  function gabung(lama, b, norm) {
    lama = lama || {};
    var kata = String(lama.kata || "").replace(/\s+/g, " ").trim(), label = String(lama.label || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean), cat = String(lama.catatan || "").trim(), tolak = [], baru = false;
    /* Label lama yang diisi langsung di Sheet bisa melewati batas; menulisnya ulang akan memotongnya, jadi jangan disentuh. */
    if (kata.length > 300 || label.length > 8 || cat.length > 300) return { kata: kata, label: label.join(", "), catatan: cat, baru: false, tolak: b.kata.concat(b.rak >= 0 ? RAK[b.rak].nama : [], b.cat ? "catatan" : []) };
    b.kata.forEach(function (k) {
      var n = norm(k), c = kata ? kata.replace(/[\s,]+$/, "") + ", " + k : k;
      if (n && (" " + norm(kata) + " ").indexOf(" " + n + " ") > -1) return;
      if (!n || c.length > 300) { tolak.push(k); return; }
      kata = c; baru = true;
    });
    if (b.rak >= 0) {
      var r = RAK[b.rak].nama;
      if (!label.some(function (x) { return norm(x) === norm(r); })) { if (label.length < 8) { label.push(r); baru = true; } else tolak.push(r); }
    }
    if (b.cat && ("; " + cat.replace(/\s*\n\s*/g, "; ") + "; ").indexOf("; " + b.cat + "; ") < 0) { var g = cat ? cat + "; " + b.cat : b.cat; if (g.length <= 300) { cat = g; baru = true; } else tolak.push("catatan"); }
    return { kata: kata, label: label.join(", "), catatan: cat, baru: baru, tolak: tolak };
  }

  /* ---------------- gaya ---------------- */
  var CSS = [
    ".~akar{position:absolute;inset:0;overflow:hidden;isolation:isolate;color:#2A1C12;font-family:var(--f-body)}",
    ".~akar canvas,.~fx{position:absolute;left:0;top:0}.~fx{pointer-events:none;z-index:5}",
    ".~tata{position:absolute;inset:0;margin:0 auto;display:grid;gap:6px;padding:6px 10px calc(6px + env(safe-area-inset-bottom,0px));pointer-events:none;max-width:560px;grid-template:'hud' auto 'ruang' minmax(60px,1fr) 'kartu' auto 'laci' auto 'rak' auto 'aksi' auto/minmax(0,1fr)}",
    ".~tata>*{pointer-events:auto}.~hud{grid-area:hud;display:flex;align-items:center;gap:6px;height:34px}",
    ".~hud>*{height:34px;display:inline-flex;align-items:center;border-radius:9px;background:rgba(38,22,12,.82);color:#FFF1D6;padding:0 9px;font:700 14px var(--f-display);font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".~pip{gap:3px}.~pip i{width:8px;height:13px;border-radius:2px;background:rgba(255,241,214,.24);transition:background .2s,transform .2s}.~pip i.kini{background:rgba(255,241,214,.6);transform:translateY(-2px)}",
    ".~runtun{color:#FFD27A}.~hud :empty:not(i){display:none}.~skor{margin-left:auto}.~skor u{text-decoration:none}button.~usai{border:0;cursor:pointer;background:#FFF1D6;color:#3A2212;position:relative}button.~usai::after{content:'';position:absolute;inset:-5px 0}",
    ".~slot{grid-area:kartu;position:relative;height:var(--kh,200px);width:100%;max-width:400px;margin:0 auto;z-index:3}",
    ".~kartu{position:absolute;inset:0;display:flex;flex-direction:column;padding:12px 12px 8px;border-radius:5px 16px 5px 5px;background:#FFFBF0;box-shadow:0 1px 0 #fff inset,0 8px 18px rgba(30,16,6,.35);touch-action:none;cursor:grab;will-change:transform;border-top:7px solid var(--w)}",
    ".~kartu.seret{cursor:grabbing}.~kartu.k-dok{background:repeating-linear-gradient(#FFFBF0 0 21px,#D9E4F0 21px 22px)}.~kartu.k-tabel{background:repeating-linear-gradient(#0000 0 19px,#CFE6D6 19px 20px),repeating-linear-gradient(90deg,#FBFFF8 0 59px,#CFE6D6 59px 60px)}.~kartu.k-lain{background:#E3C79C}.~kartu.k-slide{background:linear-gradient(#FFF6E8,#FFE9CF)}.~kartu.k-media{background:#fff}",
    ".~kartu::before{content:'';position:absolute;top:-15px;right:26px;width:13px;height:30px;border:3px solid #8E98A3;border-radius:8px;border-bottom-width:4px}",
    ".~atas{display:flex;gap:11px;min-height:0;flex:1}.~gbr{flex:none;width:clamp(58px,calc(var(--kh,200px)*.4),92px)}.~gbr svg{display:block;width:100%;height:auto;filter:drop-shadow(0 2px 2px rgba(60,35,10,.25))}",
    ".~info{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px;font-size:13px;line-height:1.35;color:#5C4632}.~info small{font-size:12.5px;font-weight:700;color:var(--w)}",
    ".~info b{font:700 17px/1.2 var(--f-display);color:#23160C;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.~info small{padding-right:22px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.~info span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".~bawah{display:flex;align-items:flex-end;gap:8px}.~tempel{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:4px;max-height:62px;overflow:hidden;align-content:flex-end}.~tempel:empty{align-self:stretch;margin:6px 0 0;border:2px dashed #C9B58C;border-radius:9px;align-items:center;justify-content:center;font-size:12.5px;font-weight:600;color:#7A5F40;align-content:center}.~tempel:empty::before{content:'Stiker ditempel di sini'}.~tempel button{border:0;cursor:pointer;background:none;padding:0;min-height:29px}",
    ".~lihat{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 13px;border-radius:9px;background:#23405F;color:#fff;font-weight:700;font-size:13.5px;text-decoration:none;white-space:nowrap}.~lihat.sudah{background:#E4E9EE;color:#23405F}",
    ".~cap{position:absolute;right:16px;top:34%;padding:2px 12px;border:4px solid;border-radius:9px;font:800 25px/1.25 var(--f-display);transform:rotate(-13deg);background:rgba(255,253,246,.72);pointer-events:none;text-transform:uppercase}.~cap[hidden]{display:none}.~cap.baru{animation:~cap .2s cubic-bezier(.2,.9,.3,1.2)}",
    "@keyframes ~cap{from{transform:rotate(-24deg) scale(2.6);opacity:0}}@keyframes ~plop{0%{transform:scale(1.7) rotate(8deg);opacity:0}60%{transform:scale(.92)}}@keyframes ~goyang{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}",
    ".~laci{grid-area:laci;min-width:0;background:#FBF1DA;border-radius:8px;padding:3px 0;box-shadow:0 3px 8px rgba(30,16,6,.35);z-index:1;height:140px}.~laci:empty{visibility:hidden}.~laci.goyang{animation:~goyang .16s 3}",
    ".~baris-s{display:flex;align-items:center;box-sizing:border-box;overflow-x:auto;overscroll-behavior-x:contain;touch-action:pan-x;scrollbar-width:none;padding:0 8px;height:44.6px}.~baris-s::-webkit-scrollbar{display:none}.~baris-s+.~baris-s{border-top:1px dashed #DDC9A0}",
    ".~baris-s em{flex:none;font-style:normal;font-size:12px;font-weight:600;color:#7A5F40;margin-right:3px}.~chip{flex:none;border:0;background:none;height:44px;padding:0 3px;display:inline-flex;align-items:center;cursor:pointer;touch-action:pan-x}",
    ".~stk{display:inline-flex;align-items:center;height:31px;padding:0 10px;border-radius:8px;background:var(--s,#2F6DB5);color:#fff;font:700 13.5px var(--f-body);border:2px solid #fff;box-shadow:0 1px 3px rgba(40,20,5,.45);white-space:nowrap;max-width:210px;overflow:hidden;text-overflow:ellipsis}.~tempel .~stk{height:27px;font-size:12.5px;padding:0 7px;max-width:150px;animation:~plop .22s}",
    ".~chip[aria-pressed=true] .~stk{background:#EFE1C2;color:#9A8461;box-shadow:none;border:2px dashed #CDB88D}.~chip:focus-visible{outline:none}.~chip:focus-visible .~stk{outline:3px solid #14263B;outline-offset:1px}.~chip.ketik .~stk{background:#fff;color:#3A2212;border:2px solid #3A2212}.~chip.umum[aria-pressed=false] .~stk{background:#FFFDF6;color:color-mix(in srgb,var(--s) 82%,#000);border:2px solid var(--s);box-shadow:none}.~stk i{font:600 11.5px var(--f-body);margin-left:5px;opacity:.85}",
    ".~raks{grid-area:rak;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}",
    ".~rak{position:relative;height:74px;border:0;padding:0;border-radius:9px;background:linear-gradient(#1D100A,#3B2415);box-shadow:inset 0 0 0 4px #A2683C,inset 0 9px 9px rgba(0,0,0,.6),0 3px 0 #5A3620;color:#fff;cursor:pointer;overflow:hidden;transition:transform .12s}",
    ".~rak svg{position:absolute;left:50%;top:9px;width:25px;height:25px;margin-left:-12.5px;fill:none;stroke:color-mix(in srgb,var(--c) 45%,#FFF3DC);stroke-width:2;stroke-linejoin:round;stroke-linecap:round;z-index:1}.~rak u{position:absolute;left:4px;right:4px;bottom:26px;height:0;background:repeating-linear-gradient(#FFF7E2 0 3px,#D8C093 3px 4px);transition:height .2s}",
    ".~rak b{position:absolute;left:4px;right:4px;bottom:4px;height:24px;display:flex;align-items:center;justify-content:center;background:var(--c);font:700 12.5px/1 var(--f-body);letter-spacing:-.01em;white-space:nowrap;z-index:1}.~akar kbd{all:unset;font:700 12px var(--f-mono);opacity:.75;margin-left:7px}.~rak kbd{position:absolute;left:4px;top:7px;color:#F3DDB0;z-index:1}",
    ".~rak.pas{transform:translateY(-6px) scale(1.06);box-shadow:inset 0 0 0 4px #FFD27A,0 6px 12px rgba(0,0,0,.45)}.~rak.isi{transform:translateY(3px)}.~rak:focus-visible,.~aksi button:focus-visible,.~lihat:focus-visible{outline:3px solid #FFD27A;outline-offset:2px}",
    ".~aksi{grid-area:aksi;display:flex;gap:6px}.~aksi button{flex:1;height:46px;border:0;border-radius:10px;background:#F1DFBB;color:#3A2212;font:700 14px var(--f-body);cursor:pointer;white-space:nowrap;padding:0 6px}.~aksi .utama{flex:1.9;background:#2F6B3C;color:#fff}.~aksi .utama:disabled{background:#8C7355;color:#F1E2C6;cursor:default}",
    ".~kata{position:absolute;left:0;top:0;z-index:4;max-width:min(236px,51vw);margin:0;padding:8px 12px;border-radius:14px 14px 14px 3px;background:#FFFDF6;color:#2A1C12;font-size:14px;line-height:1.35;font-weight:600;box-shadow:0 4px 12px rgba(20,10,4,.35);pointer-events:none;opacity:0;transition:opacity .15s}.~kata.ada{opacity:1}",
    ".~ketik{position:absolute;z-index:6;left:10px;right:10px;top:46px;max-width:520px;margin:auto;display:flex;gap:6px;padding:10px;border-radius:14px;background:#FFFDF6;box-shadow:0 10px 30px rgba(20,10,4,.5)}.~ketik[hidden]{display:none}.~ketik input{flex:1;min-width:0;height:46px;border:2px solid #B08A5A;border-radius:9px;padding:0 12px;font:600 16px var(--f-body);background:#fff;color:#23160C;user-select:text;-webkit-user-select:text}.~ketik button{height:46px;border:0;border-radius:9px;padding:0 16px;background:#2F6B3C;color:#fff;font:700 15px var(--f-body);cursor:pointer}",
    /* laptop */
    ".~tata.lebar{max-width:1180px;column-gap:26px;row-gap:12px;padding:10px 20px 14px;grid-template:'hud hud' auto 'ruang ruang' minmax(60px,1fr) 'kartu laci' auto 'rak rak' auto 'aksi aksi' auto/minmax(0,9fr) minmax(0,10fr)}.lebar .~laci{display:flex;flex-direction:column;height:calc(var(--kh) - 10px);margin-bottom:10px;padding:4px 6px}.lebar .~baris-s{flex:1 1 44px;min-height:44px;height:auto;}.lebar.dua .~baris-s{flex-wrap:wrap;align-content:center;overflow:hidden}.lebar .~chip{height:38px}.sentuh .lebar .~chip{height:44px}.lebar .~raks{gap:14px;margin-top:20px}.lebar .~rak{height:96px}.lebar .~rak b{height:30px;font-size:15px}.lebar .~rak u{bottom:32px}.lebar .~rak svg{width:34px;height:34px;margin-left:-17px;top:12px}.lebar .~aksi{justify-content:center}.lebar .~aksi button{flex:0 1 210px}.lebar .~aksi .utama{flex:0 1 340px}",
    /* HP lanskap */
    ".~tata.pendek{max-width:none;column-gap:16px;grid-template:'hud hud' auto 'kartu laci' minmax(0,1fr) 'kartu rak' auto 'kartu aksi' auto/minmax(0,44fr) minmax(0,56fr)}.pendek .~slot{align-self:end;margin-bottom:22px}.pendek .~laci{align-self:end}.pendek .~rak{height:66px}.pendek .~rak svg{top:7px;width:22px;height:22px}",
    /* panel */
    ".gm-panel:has(.~periksa){width:min(620px,100%)}.~periksa{list-style:none;margin:10px 0 0;padding:0;border-top:1px solid var(--line)}.~periksa li{border-bottom:1px solid var(--line);padding:8px 0}.~periksa li.buang .~pt{opacity:.45;text-decoration:line-through}",
    ".~pa{display:flex;align-items:center;gap:6px}.~pt{flex:1;min-width:0;display:flex;flex-direction:column}.~pt b{font-size:14.5px;line-height:1.3;color:var(--ink);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.~pt span{font-size:13.5px;color:var(--ink-2);overflow-wrap:anywhere}.~pt .~lama{color:var(--muted)}.~pt .~tebak{color:var(--warn,#A15C07)}.~tebak:empty{display:none}.~periksa li.hilang b{text-decoration:line-through;opacity:.6}",
    ".~pa button,.~pa em{flex:none;min-height:44px;min-width:44px;border:0;border-radius:9px;background:none;color:var(--brand-2);font:600 13.5px var(--f-body);cursor:pointer;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;font-style:normal}.~pa button:hover{background:var(--surface-2)}.~pa em{cursor:default;color:var(--muted)}.~pa em.ok{color:var(--ok)}.~pa em.gagal{color:var(--bad)}",
    ".~pu{display:grid;gap:8px;padding:6px 0 8px}.~pu[hidden]{display:none}.~pu label{display:grid;gap:3px;font-size:13px;font-weight:600;color:var(--ink-2)}.~pu input,.~pu select,.~salin{min-height:44px;border:1px solid var(--line-strong);border-radius:9px;background:var(--surface);color:var(--ink);padding:0 10px;font:400 16px var(--f-body);width:100%;user-select:text;-webkit-user-select:text}.~salin{min-height:110px;padding:10px;font-size:13.5px;resize:vertical;touch-action:auto}",
    ".~meter{margin:12px 0;font-size:14px;color:var(--ink-2)}.~meter i{display:block;height:10px;border-radius:6px;background:var(--surface-3);overflow:hidden;margin-top:6px}.~meter i::after{content:'';display:block;height:100%;width:var(--p);background:var(--ok);border-radius:6px;transition:width .4s}.gm-panel .~cara{display:grid;gap:4px;margin:0 0 10px;padding:0;list-style:none;font-size:14.5px;color:var(--ink-2)}.~cara b{color:var(--ink)}.gm-panel .~ingat{padding:10px 12px;border-radius:10px;background:var(--accent-soft);color:var(--ink);font-size:14px}.~bukti{margin:12px 0 0;padding:0;list-style:none;font-size:14px;color:var(--ink-2)}.~bukti li{padding:7px 0;overflow-wrap:anywhere}.~bukti a{color:var(--brand-2);font-weight:700}",
    "@media (max-height:430px){.gm-panel:has(.~cara){width:min(640px,100%);padding:14px 20px}.gm-panel:has(.~cara) h2{font-size:21px;margin:0 0 4px}.~meter{margin:6px 0}.gm-panel .~ingat{padding:7px 12px}.gm-panel:has(.~cara) .gm-tombol{margin-top:8px}}@media (max-width:374px){.~skor u{display:none}.~rak b{font-size:12px}.~aksi button{font-size:13.5px}.~hud>*{padding:0 8px;font-size:13px}.~info b{font-size:16px}}@media (prefers-reduced-motion:reduce){.~akar *{animation:none!important;transition:none!important}}"
  ].join("\n").replace(/~/g, "beres-");

  function gambarJenis(g, j) {
    var k = WG[g], a = '<svg viewBox="0 0 72 84" aria-hidden="true">', kertas = '<path d="M6 3h44l16 16v62H6z" fill="#fff" stroke="#B9A78A" stroke-width="1.5"/><path d="M50 3v16h16z" fill="#E9DCC0" stroke="#B9A78A" stroke-width="1.5"/>';
    var teks = function (t) { return '<rect x="6" y="58" width="60" height="17" fill="' + k + '"/><text x="36" y="71" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="12" fill="#fff">' + t + "</text>"; };
    if (j === "i") return a + '<rect x="3" y="4" width="66" height="76" rx="2" fill="#fff" stroke="#C9BCA4"/><rect x="8" y="9" width="56" height="50" fill="#BFE0E2"/><circle cx="50" cy="21" r="6" fill="#F6C65B"/><path d="M8 48l15-17 12 13 9-8 20 17v6H8z" fill="#5C9A6B"/><path d="M8 53q14-5 28 0t28 0v6H8z" fill="#3E8894"/></svg>';
    if (j === "v") return a + '<rect x="3" y="12" width="66" height="58" rx="5" fill="#2B2320"/><path d="M3 23h66M3 59h66" stroke="#F1DFBB" stroke-width="7" stroke-dasharray="6 5"/><path d="M29 31l17 10-17 10z" fill="#F6C65B"/></svg>';
    if (g === "slide") return a + '<rect x="2" y="14" width="68" height="50" rx="3" fill="#fff" stroke="#B9A78A" stroke-width="1.5"/><path d="M10 24h30" stroke="' + k + '" stroke-width="5"/><path d="M12 56V42h9v14zM27 56V34h9v22zM42 56V46h9v10z" fill="#E8A15C"/><path d="M36 64v14M24 80l12-9 12 9" stroke="#8A6A48" stroke-width="3" fill="none"/></svg>';
    if (g === "lain") return a + '<path d="M4 28l32-12 32 12v40L36 80 4 68z" fill="#C79A62"/><path d="M4 28l32 12 32-12M36 40v40" stroke="#8A6236" stroke-width="2" fill="none"/><path d="M20 22l32 12v12l-6-3V36L14 24z" fill="#E9CF9E"/></svg>';
    return a + kertas + (g === "tabel" ? '<path d="M13 26h46M13 34h46M13 42h46M13 50h46M28 26v24M43 26v24" stroke="#9CC9AE" stroke-width="2"/>' : '<path d="M14 26h40M14 34h44M14 42h38M14 50h42" stroke="#C6B798" stroke-width="3"/>') + teks(g === "pdf" ? "PDF" : g === "tabel" ? "XLS" : j === "c" ? "TXT" : "DOC") + "</svg>";
  }

  /* =================================================================
     PERMAINAN
     ================================================================= */
  function mulai(api) {
    var H = api.host, esc = H.esc, norm = H.PC.norm, tenang = api.kurangiGerak, mati = false;
    var tema = document.documentElement.getAttribute("data-theme"), malam = tema ? tema === "dark" : !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    var boleh = H.peranMin("pengelola");
    var gaya = document.createElement("style"); gaya.textContent = CSS; document.head.appendChild(gaya);
    var akar = document.createElement("div"); akar.className = "beres-akar" + (api.sentuh ? " sentuh" : "");
    akar.innerHTML = '<canvas class="beres-a"></canvas><canvas class="beres-b"></canvas><div class="beres-tata tegak">' +
      '<div class="beres-hud"><span class="beres-pip" role="img"></span><span class="beres-runtun"></span><span class="beres-skor"><b>0</b><u>&nbsp;poin</u></span><button type="button" class="beres-usai" hidden>Selesai</button></div>' +
      '<div class="beres-slot" aria-live="polite"></div><div class="beres-laci" role="group" aria-label="Stiker kata kunci"></div>' +
      '<div class="beres-raks" role="group" aria-label="Rak">' + RAK.map(function (r, i) {
        return '<button type="button" class="beres-rak" data-rak="' + i + '" style="--c:' + r.c + '" title="' + r.nama + ": " + r.arti + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + r.ikon + '"/></svg><u></u><b>' + r.nama + "</b>" + (api.sentuh ? "" : "<kbd>" + (i + 1) + "</kbd>") + "</button>";
      }).join("") + "</div>" +
      '<div class="beres-aksi">' + [["lewati", "Lewati", "L"], ["entah", "Tidak tahu", "T"], ["kirim", "Kirim", "Enter"]].map(function (x) { return '<button type="button" data-a="' + x[0] + '"' + (x[0] === "kirim" ? ' class="utama"' : "") + "><span>" + x[1] + "</span>" + (api.sentuh ? "" : "<kbd>" + x[2] + "</kbd>") + "</button>"; }).join("") + "</div></div>" +
      '<p class="beres-kata" aria-live="polite"></p><form class="beres-ketik" hidden><input type="text" maxlength="120" aria-label="Kata kunci sendiri, pisahkan dengan koma" placeholder="mis. rakor camat, Loa Kulu" autocomplete="off" enterkeyhint="done"><button type="submit">Tempel</button></form>';
    api.wadah.appendChild(akar);
    var $ = function (s) { return akar.querySelector(s); };
    var tata = $(".beres-tata"), slot = $(".beres-slot"), laci = $(".beres-laci"), kataEl = $(".beres-kata"), formKetik = $(".beres-ketik"), cA = $(".beres-a"), cB = $(".beres-b"), cF = document.createElement("canvas");
    cF.className = "beres-fx"; api.wadah.appendChild(cF);
    var rakEl = Array.prototype.slice.call(akar.querySelectorAll(".beres-rak")), tblKirim = $('[data-a="kirim"]');
    var tirai = function () { return api.wadah.parentNode.querySelector("[data-tutup]"); };
    var panelBuka = function () { var t = tirai(); return !!t && !t.hidden; };

    /* ---------- simpanan di perangkat ---------- */
    /* Kunci dipatok ke akun yang membuka game ini, supaya jawaban server yang telat tidak menulis ke simpanan akun lain. */
    var KUNCI = "pintu-game:" + H.saya.id + ":beres:";
    function taruh(k, v) { try { localStorage.setItem(KUNCI + k, JSON.stringify(v)); } catch (e) { /* perangkat penuh: hasil tetap ada di layar */ } }
    function baca(k, bawaan) { try { var v = localStorage.getItem(KUNCI + k); return v == null ? bawaan : JSON.parse(v); } catch (e) { return bawaan; } }
    function bacaAntre() {
      var a = baca("antre", []); return (Array.isArray(a) ? a : []).filter(function (b) { return b && typeof b.id === "string" && /^[\w-]{1,80}$/.test(b.id) && Array.isArray(b.kata); }).map(function (b) {
        return { u: String(b.u || b.id), id: b.id, asal: String(b.asal || b.id), nama: bersih(b.nama) || "Berkas", rak: RAK[b.rak] ? +b.rak : -1, kata: b.kata.map(function (k) { return bersih(k); }).filter(norm), cat: bersih(b.cat), tebak: Array.isArray(b.tebak) ? b.tebak.map(String) : [], poin: +b.poin || 0, coba: !!b.coba };
      });
    }
    var antre = bacaAntre();                       /* hasil yang belum terkirim */
    var usul = baca("usul", {}) || {};              /* usulan pengguna yang sudah disalin: id → kata pertama */
    var entah = baca("entah", {}) || {};            /* "tidak tahu": id → hari */
    var rapi = +baca("rapi", 0) || 0;              /* jumlah berkas yang benar-benar tersimpan */
    var lewat = {}, runtun = 0, R = null, K = null;
    var hariIni = Math.floor(Date.now() / 864e5);
    Object.keys(entah).forEach(function (k) { if (hariIni - entah[k] > 60) delete entah[k]; });
    /* Hanya baris yang berubah yang ditulis (di tempat yang sama), supaya tab lain dengan akun yang sama tidak saling menimpa. */
    function ubahAntre(b, buang) {
      var c = { u: b.u, id: b.id, asal: b.asal, nama: b.nama, rak: b.rak, kata: b.kata, cat: b.cat, tebak: b.tebak, poin: b.poin, coba: !!b.coba };
      var ganti = function (a, x) { var ada = a.some(function (y) { return y.u === b.u; }); return buang ? a.filter(function (y) { return y.u !== b.u; }) : ada ? a.map(function (y) { return y.u === b.u ? x : y; }) : a.concat(x); };
      antre = ganti(antre, b); taruh("antre", ganti(bacaAntre(), c));
    }
    var idL = function (it) { return it[8] || it[0]; };
    function labelDari(it) { return H.label(idL(it)) || H.label(it[0]); }
    function urlB(b) { return b.it ? H.PC.urlDrive(b.it) : "https://drive.google.com/open?id=" + b.id; }
    function pangkat(n) { var p = 0; PANGKAT.forEach(function (x, i) { if (n >= x[0]) p = i; }); return p; }

    /* ---------- memindai daftar berkas (dicicil supaya HP tidak tersendat) ---------- */
    var P = { sumber: null, i: 0, hasil: [], lihat: {}, kat: {}, siap: false };
    function pindaiUlang() { P.sumber = H.item(); P.i = 0; P.hasil = []; P.lihat = {}; P.kat = {}; P.siap = false; P.map = {}; P.asli = Object.create(null); P.pintas = []; P.folderKat = {}; H.kategori().forEach(function (k) { var id = H.PC.idDrive(k.folder); if (id) P.folderKat[id] = k.nama; }); }
    function pindai() {
      var a = P.sumber, n = Math.min(a.length, P.i + 2000);
      for (; P.i < n; P.i++) {
        var it = a[P.i], id;
        if (it[2] === "f") { P.map[it[5]] = it; if (P.folderKat[it[0]]) P.kat[it[5]] = P.folderKat[it[0]]; continue; }
        if (it[8]) { P.pintas.push(it); continue; }
        P.asli[it[0]] = 1; if (samar(it[1])) P.hasil.push(it);
      }
      if (P.i < a.length) return; P.siap = true;
      /* Pintasan hanya ikut bila berkas aslinya tidak terdaftar: label menempel pada berkas asli. */
      P.pintas.forEach(function (it) { if (!P.asli[id = it[8]] && !P.lihat[id] && samar(it[1])) { P.lihat[id] = 1; P.hasil.push(it); } });
    }
    function meter() { var b = 0; P.hasil.forEach(function (it) { if (labelDari(it)) b++; }); return { beres: b, total: P.hasil.length }; }
    /* Acak berbobot: yang baru lebih sering muncul, tetapi tiap pegawai dapat giliran berbeda. */
    function pilihBerkas(n) {
      var kini = Date.now() / 60000, utama = [], cadangan = [], kecuali = {}, isiFolder = {}, akhir = [], sisa = [];
      antre.forEach(function (b) { kecuali[b.id] = 1; });
      P.hasil.forEach(function (it) {
        var id = idL(it), l = labelDari(it);
        if (kecuali[id] || lewat[id] || usul[id] || entah[id] || (l && String(l.kata || "").trim())) return;
        (l ? cadangan : utama).push([Math.pow(acak(), 1 + Math.max(0, kini - it[4]) / 1440 / 45), it]);
      });
      var urut = function (a, b) { return b[0] - a[0]; };
      utama.sort(urut).concat(cadangan.sort(urut)).forEach(function (x) { var f = x[1][3]; if (akhir.length < n && (isiFolder[f] = (isiFolder[f] || 0) + 1) <= 4) akhir.push(x[1]); else if (sisa.length < n) sisa.push(x[1]); });
      return akhir.concat(sisa).slice(0, n);
    }

    /* ---------- saran stiker ----------
       Stiker berwarna penuh = terbaca dari nama, folder, atau kategori berkas ini. Selebihnya (`umum`) hanya pilihan. */
    function saran(it) {
      var ada = {}, asal = [], thFolder = "", nyata = tanggalNama(it[1]), menit = it[7] || it[4], thBuat = menit ? new Date(menit * 60000).getFullYear() : 0;
      var tambah = function (arr, s, umum, ket) { s = bersih(String(s).replace(/[,_]+/g, " ")); if (!umum) { while (s.length > 32 && s.indexOf(" ") > 0) s = s.slice(0, s.lastIndexOf(" ")); s = bersih(s, 32); } var n = norm(s); if (n.length > 1 && !ada[n]) { ada[n] = 1; arr.push({ k: s, umum: !!umum, ket: ket || "" }); } };
      var jalur = H.jalur(it[3]).filter(function (x) { return x[0] > 2; }), pecah = function (s) { return " " + norm(s).replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2") + " "; };
      var teks = [it[1]].concat(jalur.map(function (x) { return x[1]; })).map(pecah).join("|"), tertulis = function (k) { return teks.indexOf(pecah(k)) > -1; }, folder = [];
      jalur = jalur.slice(-3).reverse(); jalur.forEach(function (f, i) {
        var s = String(f[1]).replace(/^\s*\d{1,3}[\s._)-]+/, ""), u; thFolder = thFolder || tahunTeks(s);
        s = s.replace(/(^|[^a-z0-9])20[0-3]\d(?![a-z0-9])/gi, " ").replace(/^[\s\-–.]+|[\s\-–.]+$/g, ""); u = urai(s);
        if (i < 2 && u.isi + u.umum) folder.push(s);
      });
      if (folder[0]) tambah(asal, folder[0]);
      if (nyata) { tambah(asal, nyata.th); if (nyata.bl) tambah(asal, BULAN[nyata.bl - 1]); }
      if (thFolder) tambah(asal, thFolder);
      if (folder[1]) tambah(asal, folder[1]);
      jalur.forEach(function (f) { if (P.kat[f[0]]) tambah(asal, P.kat[f[0]]); });
      if (!nyata && !thFolder && thBuat > 2000) tambah(asal, thBuat, true, it[7] ? "tgl unggah" : "tgl ubah");
      var baris = function (daftar) { var a = []; [true, false].forEach(function (pasti) { daftar.forEach(function (k) { if (tertulis(k) === pasti) tambah(a, k, !pasti); }); }); return a; };
      var jenis = baris(JENIS[it[2]] || JENIS.n), giat = baris(GIAT); (baca("kata", []) || []).slice(0, 4).forEach(function (k) { tambah(jenis, k, true); });
      return [["Jenis", "#B4502F", jenis], ["Kegiatan", "#2E7D5B", giat], ["Petunjuk", "#2F6DB5", asal]];
    }

    /* ---------- waktu dan bicara ---------- */
    var tunda = [];
    function nanti(d, f) { tunda.push({ d: d, f: f }); }
    var bicaraSampai = 0, waktu = 0;
    function bicara(teks, lama) { kataEl.textContent = teks; kataEl.classList.add("ada"); bicaraSampai = waktu + (lama || 2.6); kataEl.w = kataEl.offsetWidth; kataEl.h = kataEl.offsetHeight; }
    function ikutBicara() {
      if (!bicaraSampai) return; if (waktu > bicaraSampai) { bicaraSampai = 0; kataEl.classList.remove("ada"); return; }
      var x = A.x + 27 * G.s; if (x + kataEl.w > G.w - 6) x = Math.max(6, A.x - kataEl.w - 27 * G.s);
      kataEl.style.transform = "translate(" + x.toFixed(1) + "px," + Math.max(G.y0, A.y - kataEl.h - 2 * G.s).toFixed(1) + "px)";
    }
    var B = {
      tempel: function () { api.bunyi.nada(520, .08, "triangle", .2, 0, 840); }, lepas: function () { api.bunyi.nada(640, .08, "triangle", .14, 0, 360); },
      cap: function () { api.bunyi.derau(.09, .55, 420); api.bunyi.nada(120, .13, "sine", .4, 0, 55); }, tabung: function () { api.bunyi.derau(.4, .16, 1000); api.bunyi.nada(170, .34, "sine", .07, 0, 540); },
      jatuh: function () { api.bunyi.derau(.06, .35, 520); }, lempar: function () { api.bunyi.derau(.17, .2, 2600); },
      masuk: function (n) { var t = [523, 587, 659, 784, 880, 1047, 1175, 1319]; api.bunyi.nada(t[Math.min(n, 7)], .14, "triangle", .22); api.bunyi.nada(t[Math.min(n, 7)] * 1.5, .2, "triangle", .14, .07); }
    };

    /* =============================================================
       GAMBAR: ruang arsip
       ============================================================= */
    var W = malam ? { atas: ["#3F526B", "#34455B"], bawah: "#21433F", lis: "#132E2B", kayu: "#7A4D30", kayu2: "#59361F", kayu3: "#2A180D", langit: ["#0E1C31", "#3B5570"], bukit: "#1C3B3D", bukit2: "#142C2E", sungai: "#2F5468", meja: "#5E3B24", kilap: "#E9D9A8" }
      : { atas: ["#F8E8BF", "#EFD6A0"], bawah: "#76AD97", lis: "#3F7565", kayu: "#A2683C", kayu2: "#7C4B2A", kayu3: "#4A2B18", langit: ["#93CDD8", "#FCE6B4"], bukit: "#6FAA72", bukit2: "#3F8060", sungai: "#74B3B4", meja: "#A56B3E", kilap: "#FFF7DC" };
    var G = { w: 390, h: 700, d: 1, s: 1, y0: 46, yb: 400, xb: 390, L: null, J: null };
    var WARNA_MAP = ["#C8553D", "#2F7F79", "#D9A036", "#4F6D8F", "#7E9B57", "#A8483B"];
    function kotak(c, x, y, w, h, r, isi, garis, tebal) { c.beginPath(); c.roundRect(x, y, w, h, r); if (isi) { c.fillStyle = isi; c.fill(); } if (garis) { c.strokeStyle = garis; c.lineWidth = tebal || 1; c.stroke(); } }
    function slotPos(i) { var L = G.L, r = Math.floor(i / L.n) % L.baris; return { x: L.x + 8 + (i % L.n + .5) * L.sw, y: L.y + 6 + (r + 1) * L.rh - 6, r: r }; }

    function gambarRuang() {
      var c = cA.getContext("2d"), L = G.L, J = G.J, w = G.w, h = G.h, rnd = biji(77), i, r, g, x, y;
      c.setTransform(G.d, 0, 0, G.d, 0, 0); c.clearRect(0, 0, w, h);
      var yl = G.y0 + (G.yb - G.y0) * .66;
      g = c.createLinearGradient(0, 0, 0, yl); g.addColorStop(0, W.atas[0]); g.addColorStop(1, W.atas[1]); c.fillStyle = g; c.fillRect(0, 0, w, yl);
      c.fillStyle = W.bawah; c.fillRect(0, yl, w, h - yl); c.fillStyle = W.lis; c.fillRect(0, yl - 3, w, 6);
      c.globalAlpha = .07; c.fillStyle = "#5A3A10"; for (i = 0; i < 16; i++) { c.beginPath(); c.ellipse(rnd() * w, rnd() * yl, 12 + rnd() * 34, 5 + rnd() * 12, rnd() * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
      /* jendela ke arah Mahakam */
      kotak(c, J.x - 7, J.y - 7, J.w + 14, J.h + 14, 4, W.kayu2); kotak(c, J.x - 4, J.y - 4, J.w + 8, J.h + 8, 3, W.kayu);
      c.save(); c.beginPath(); c.rect(J.x, J.y, J.w, J.h); c.clip();
      g = c.createLinearGradient(0, J.y, 0, J.y + J.h * .7); g.addColorStop(0, W.langit[0]); g.addColorStop(1, W.langit[1]); c.fillStyle = g; c.fillRect(J.x, J.y, J.w, J.h);
      c.fillStyle = malam ? "#F4EBC8" : "#FFF3C4"; c.beginPath(); c.arc(J.x + J.w * .72, J.y + J.h * .25, J.w * .1, 0, 7); c.fill();
      var bukit = function (y0, a, f, wr) { c.fillStyle = wr; c.beginPath(); c.moveTo(J.x, J.y + J.h); for (var k = 0; k <= 20; k++) c.lineTo(J.x + J.w * k / 20, J.y + J.h * (y0 - a * Math.abs(Math.sin(k / 20 * f + .6)))); c.lineTo(J.x + J.w, J.y + J.h); c.fill(); };
      bukit(.62, .2, 5, W.bukit); bukit(.68, .1, 9, W.bukit2); c.fillStyle = W.sungai; c.fillRect(J.x, J.y + J.h * .66, J.w, J.h); c.restore();
      kotak(c, J.x - 10, J.y + J.h + 5, J.w + 20, 7, 2, W.kayu2);
      /* lemari */
      kotak(c, L.x - 3, L.y - 6, L.w + 6, L.h + 12, 5, W.kayu2); kotak(c, L.x, L.y - 3, L.w, L.h + 6, 3, W.kayu); kotak(c, L.x + 6, L.y + 3, L.w - 12, L.h - 6, 2, W.kayu3);
      var penuh = L.n * L.baris;
      for (r = 0; r < L.baris; r++) {
        y = L.y + 6 + (r + 1) * L.rh - 6;
        c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(L.x + 6, y - L.rh + 6, L.w - 12, 7); c.fillStyle = W.kayu; c.fillRect(L.x + 6, y, L.w - 12, 5); c.fillStyle = "rgba(255,230,180,.25)"; c.fillRect(L.x + 6, y, L.w - 12, 1.5);
      }
      /* yang belum rapi: tumpukan, map miring, gulungan */
      var acakRak = biji(1234), bk = L.rh - 11;
      for (r = 0; r < L.baris; r++) for (i = 0; i < L.n; i += 5) {
        var t = acakRak(), v = acakRak(), lebar = Math.min(5, L.n - i) * L.sw, k, p = slotPos(r * L.n + i); x = p.x - L.sw / 2; y = p.y;
        if (rapi > r * L.n + i || lebar < L.sw * 2.5) continue;
        if (t < .42) for (k = 0; k < 3 + Math.floor(v * 6); k++) { c.save(); c.translate(x + lebar / 2 + (acakRak() - .5) * 9, y - 1 - k * bk * .1); c.rotate((acakRak() - .5) * .13); kotak(c, -lebar * .4, -bk * .1, lebar * .8, bk * .1, 1, ["#EFE3C6", "#D9C79E", "#C9B58C", "#F7EFDC"][k % 4], "rgba(70,45,20,.35)", .7); c.restore(); }
        else if (t < .72) for (k = 0; k < Math.floor(lebar / L.sw * .62); k++) { c.save(); c.translate(x + L.sw * (.7 + k * 1.25), y); c.rotate(.2 + v * .3 + k * .07); kotak(c, -L.sw * .4, -bk * .74, L.sw * .75, bk * .74, 1.5, ["#9A8A74", "#8C7A66", "#A79478"][k], "rgba(40,25,10,.5)", .8); c.restore(); }
        else if (t < .86) { kotak(c, x + 3, y - bk * .55, lebar * .72, bk * .55, 1, "#B98B55", "#7C5A32", 1); c.fillStyle = "#7C5A32"; c.fillRect(x + 3 + lebar * .3, y - bk * .55, lebar * .1, bk * .25); c.save(); c.translate(x + lebar * .4, y - bk * .56); c.rotate(-.25); kotak(c, -9, -7, 20, 7, 1, "#F3E9D2"); c.restore(); }
      }
      /* map yang sudah dibereskan: satu map = satu berkas tersimpan */
      for (i = 0; i < Math.min(rapi, penuh); i++) gambarMap(c, i);
      /* atas lemari */
      y = L.y - 6;
      if (rapi < 24) { kotak(c, L.x + 14, y - 17, 40, 17, 1, "#C39A62", "#7C5A32", 1); kotak(c, L.x + 30, y - 28, 28, 11, 1, "#D3AE78", "#7C5A32", 1); c.fillStyle = "#EFE3C6"; for (i = 0; i < 4; i++) c.fillRect(L.x + 66 + i % 2 * 3, y - 3 - i * 3, 34, 2.5); }
      if (rapi >= 8) tanaman(c, L.x + L.w - 26, y);
      if (rapi >= 24) { tanaman(c, L.x + 24, y); kotak(c, L.x + 48, y - 18, 26, 18, 2, "#2F7F79"); kotak(c, L.x + 52, y - 14, 18, 7, 1, "#FFF7DC"); }
      if (rapi >= 64) { c.fillStyle = "#D9A036"; c.beginPath(); c.moveTo(L.x + 92, y - 24); c.lineTo(L.x + 114, y - 24); c.quadraticCurveTo(L.x + 112, y - 9, L.x + 106, y - 8); c.lineTo(L.x + 106, y - 4); c.lineTo(L.x + 111, y); c.lineTo(L.x + 95, y); c.lineTo(L.x + 100, y - 4); c.lineTo(L.x + 100, y - 8); c.quadraticCurveTo(L.x + 94, y - 9, L.x + 92, y - 24); c.fill(); }
      if (rapi < 16) { /* sarang laba-laba */
        c.strokeStyle = malam ? "rgba(230,235,240,.4)" : "rgba(255,255,255,.8)"; c.lineWidth = 1; var lx = L.x + 6, ly = L.y + 3;
        for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + 36 * Math.cos(i * PI / 8), ly + 36 * Math.sin(i * PI / 8)); c.stroke(); }
        for (r = 10; r < 34; r += 8) { c.beginPath(); for (i = 0; i < 5; i++) c[i ? "lineTo" : "moveTo"](lx + r * Math.cos(i * PI / 8), ly + r * Math.sin(i * PI / 8)); c.stroke(); }
      }
      if (rapi < 40) { c.fillStyle = "rgba(96,70,34," + (.2 * (1 - rapi / 40)).toFixed(3) + ")"; c.fillRect(0, 0, w, G.yb); }
      if (!malam) { c.fillStyle = "rgba(255,246,205,.2)"; c.beginPath(); c.moveTo(J.x, J.y + J.h); c.lineTo(J.x + J.w, J.y + J.h); c.lineTo(J.x + J.w * .4, G.yb); c.lineTo(J.x - J.w * 1.1, G.yb); c.fill(); }
      else { g = c.createRadialGradient(G.xt, G.yk, 10, G.xt, G.yk, 300 * G.s); g.addColorStop(0, "rgba(255,205,120,.42)"); g.addColorStop(1, "rgba(255,190,100,0)"); c.fillStyle = g; c.fillRect(0, 0, w, G.yb); }
      /* tabung kiriman */
      var s = G.s, tx = G.xt, ty = G.yk; r = 15 * s;
      kotak(c, tx - r, -10, r * 2, ty - 8, 0, malam ? "rgba(150,190,205,.28)" : "rgba(214,240,240,.6)"); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(tx - r + 4 * s, 0, 3 * s, ty - 18); c.fillStyle = "rgba(30,60,60,.35)"; c.fillRect(tx - r, 0, 2, ty - 18); c.fillRect(tx + r - 2, 0, 2, ty - 18);
      for (y = G.y0 + 12; y < ty - 30; y += 74) kotak(c, tx - r - 3, y, r * 2 + 6, 9, 2, "#C08A35", "#7A5418", 1);
      c.fillStyle = "#C08A35"; c.beginPath(); c.moveTo(tx - r - 2, ty - 22); c.lineTo(tx + r + 2, ty - 22); c.lineTo(tx + r + 11 * s, ty - 6); c.lineTo(tx - r - 11 * s, ty - 6); c.fill(); c.strokeStyle = "#7A5418"; c.lineWidth = 1.5; c.stroke();
      /* meja kerja */
      var ym = G.yb + 14; c.fillStyle = W.meja; c.fillRect(0, ym, w, h - ym); if (G.xb < w) { c.fillRect(G.xb, G.y0 - 2, w - G.xb, h); c.fillStyle = W.kayu3; c.fillRect(G.xb, G.y0 - 2, 3, h); }
      c.strokeStyle = "rgba(50,25,8,.22)"; c.lineWidth = 1; for (y = ym + 12, i = 0; y < h; y += 15, i++) { c.beginPath(); c.moveTo(0, y); for (x = 0; x <= w + 40; x += 40) c.lineTo(x, y + Math.sin(x * .013 + i * 2) * 2.5); c.stroke(); }
      c.fillStyle = "rgba(255,225,170,.28)"; c.fillRect(0, ym, G.xb, 3);
    }
    function gambarMap(c, i) {
      var p = slotPos(i), L = G.L, t = (L.rh - 12) * (.8 + (i % 5 === 2 ? .1 : 0)), b = L.sw - 1.4;
      c.save(); c.translate(p.x, p.y);
      kotak(c, -b / 2, -t, b, t, [2, 2, 0, 0], WARNA_MAP[Math.floor(i / 5) % 6]); c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(-b / 2, -t, b * .25, t); kotak(c, -b * .3, -t * .82, b * .6, t * .34, 1, rapi > L.n * L.baris + i ? "#FFC83D" : "#FFF7DC"); /* putaran kedua berpita emas */ c.fillStyle = "rgba(30,15,5,.55)"; c.beginPath(); c.arc(0, -t * .2, Math.max(1.2, b * .13), 0, 7); c.fill(); c.restore();
    }
    function tanaman(c, x, y) { kotak(c, x - 8, y - 12, 16, 12, [1, 1, 4, 4], "#C8553D"); c.strokeStyle = "#4C8A34"; c.lineWidth = 3.5; c.lineCap = "round"; [-1.1, -.6, -.1, .4, .9].forEach(function (a, i) { c.strokeStyle = i % 2 ? "#5FA046" : "#3E7D3A"; c.beginPath(); c.moveTo(x, y - 11); c.quadraticCurveTo(x + a * 6, y - 26, x + a * 17, y - 26 + Math.abs(a) * 9); c.stroke(); }); }

    /* ---------- Arsi, cicak penjaga arsip ---------- */
    var NS = 13, TEBAL = [9.5, 12, 14.5, 15.5, 15, 13, 10, 7.5, 6, 4.8, 3.7, 2.7, 1.6];
    var A = { x: 120, y: 200, tx: 120, ty: 200, arah: PI / 2, p: [], kaki: [], muka: "biasa", mukaS: 0, kedip: 2, lompat: 0, putar: 0, lidah: null, miring: 0, lari: 0 };
    for (var ia = 0; ia < NS; ia++) A.p.push({ x: 120, y: 200 - ia * 9 });
    [[2, -1], [2, 1], [5, -1], [5, 1]].forEach(function (k) { A.kaki.push({ i: k[0], sisi: k[1], x: 120, y: 200, ax: 120, ay: 200, bx: 120, by: 200, t: 1 }); });
    function muka(m, d) { A.muka = m; A.mukaS = d || 1; }
    function arsiKe(x, y) { A.tx = x; A.ty = y; }
    function arsiPulang() { arsiKe(G.kx + G.kw * (.13 + acak() * .22), G.ky - 25 * G.s); }
    function gerakArsi(dt, t) {
      var dx = A.tx - A.x, dy = A.ty - A.y, d = Math.hypot(dx, dy), s = G.s, seg = 8.2 * s, i, tuju;
      if (d > 2) { var v = Math.min(d * 7, 420 * s) * dt; v = Math.min(v, d); A.x += dx / d * v; A.y += dy / d * v; }
      A.lari += ((d > 14 ? 1 : 0) - A.lari) * Math.min(1, dt * 8);
      tuju = d > 14 ? Math.atan2(dy, dx) : PI / 2 + A.miring + Math.sin(t * .7) * .07;
      A.arah += Math.atan2(Math.sin(tuju - A.arah), Math.cos(tuju - A.arah)) * Math.min(1, dt * 10);
      A.p[0].x = A.x; A.p[0].y = A.y;
      var bl = A.arah + PI, ix = A.x, iy = A.y;
      for (i = 1; i < NS; i++) {
        var q = A.p[i], p = A.p[i - 1], a = Math.atan2(q.y - p.y, q.x - p.x);
        q.x = p.x + Math.cos(a) * seg; q.y = p.y + Math.sin(a) * seg;
        bl += .075 * Math.sin(t * 1.7 - i * .4) + (i > 5 ? .19 * Math.sin(t * .45) + .05 : 0); ix += Math.cos(bl) * seg; iy += Math.sin(bl) * seg;
        var tarik = Math.min(1, dt * (1 - A.lari) * 5); q.x += (ix - q.x) * tarik; q.y += (iy - q.y) * tarik;
      }
      A.kaki.forEach(function (k, n) {
        var h = A.p[k.i], g = A.p[k.i - 1], ar = Math.atan2(g.y - h.y, g.x - h.x), an = ar + k.sisi * (k.i === 2 ? .95 : 1.75), jx = h.x + Math.cos(an) * 25 * s, jy = h.y + Math.sin(an) * 25 * s;
        if (k.t >= 1 && Math.hypot(jx - k.x, jy - k.y) > 15 * s && A.kaki[n ^ 1].t >= .5) { k.ax = k.x; k.ay = k.y; k.t = 0; }
        if (k.t < 1) { k.t = Math.min(1, k.t + dt * 11); k.x = k.ax + (jx + Math.cos(ar) * 9 * s * A.lari - k.ax) * k.t; k.y = k.ay + (jy + Math.sin(ar) * 9 * s * A.lari - k.ay) * k.t; }
        if (Math.hypot(jx - k.x, jy - k.y) > 46 * s) { k.x = jx; k.y = jy; }
        k.ar = ar;
      });
      if (A.mukaS > 0 && (A.mukaS -= dt) <= 0) A.muka = "biasa";
      A.kedip -= dt; if (A.kedip < -.13) A.kedip = 1.5 + acak() * 3.5;
      A.lompat = Math.max(0, A.lompat - dt * 2.4); A.putar = Math.max(0, A.putar - dt * 1.7);
      if (A.lidah && (A.lidah.t += dt * 5) > 1) A.lidah = null;
    }
    function gambarArsi(c) {
      var s = G.s, p = A.p, i, garis = "#6B2E16", badan = "#F08C4A", kiri = [], kanan = [], sk = 1 + .16 * Math.sin(A.lompat * PI), n;
      c.save(); c.lineCap = c.lineJoin = "round";
      c.translate(p[2].x, p[2].y); c.rotate(A.putar * A.putar * PI * 2); c.scale(sk, sk); c.translate(-p[2].x, -p[2].y);
      for (i = 0; i < NS; i++) { var a = p[Math.max(0, i - 1)], b = p[Math.min(NS - 1, i + 1)], an = Math.atan2(b.y - a.y, b.x - a.x) + PI / 2, r = TEBAL[i] * s; kiri.push([p[i].x + Math.cos(an) * r, p[i].y + Math.sin(an) * r]); kanan.push([p[i].x - Math.cos(an) * r, p[i].y - Math.sin(an) * r]); }
      var garisBadan = function (dari, ke) {
        var t = kiri.slice(dari, ke).concat(kanan.slice(dari, ke).reverse()); c.beginPath(); c.moveTo(t[0][0], t[0][1]);
        for (var j = 1; j < t.length; j++) c.quadraticCurveTo(t[j - 1][0], t[j - 1][1], (t[j - 1][0] + t[j][0]) / 2, (t[j - 1][1] + t[j][1]) / 2); c.lineTo(t[t.length - 1][0], t[t.length - 1][1]); c.closePath();
      };
      c.save(); c.translate(4 * s, (6 + A.lompat * 12) * s); garisBadan(0, NS); c.fillStyle = "rgba(40,20,5,.2)"; c.fill(); c.beginPath(); c.arc(p[0].x, p[0].y, 20 * s, 0, 7); c.fill(); c.restore();
      A.kaki.forEach(function (k) {
        var h = p[k.i], lx = (h.x + k.x) / 2 + Math.cos(k.ar) * 6 * s, ly = (h.y + k.y) / 2 + Math.sin(k.ar) * 6 * s, ak = Math.atan2(k.y - ly, k.x - lx), j;
        [[garis, 9, 1.5], [badan, 5.6, 0]].forEach(function (z) { c.strokeStyle = c.fillStyle = z[0]; c.lineWidth = z[1] * s; c.beginPath(); c.moveTo(h.x, h.y); c.quadraticCurveTo(lx, ly, k.x, k.y); c.stroke(); for (j = -1.5; j < 2; j++) { c.beginPath(); c.arc(k.x + Math.cos(ak + j * .62) * 6.5 * s, k.y + Math.sin(ak + j * .62) * 6.5 * s, (2.5 + z[2] * .8) * s, 0, 7); c.fill(); } });
      });
      garisBadan(0, NS); c.strokeStyle = garis; c.lineWidth = 3.4 * s; c.stroke(); c.fillStyle = badan; c.fill();
      c.fillStyle = "#FBC58B"; for (i = 6; i < NS - 1; i += 2) { c.beginPath(); c.arc(p[i].x, p[i].y, TEBAL[i] * .42 * s, 0, 7); c.fill(); }
      /* rompi */
      garisBadan(1, 6); c.fillStyle = "#1F6F73"; c.fill(); c.strokeStyle = "#F6D58B"; c.lineWidth = 1.6 * s; c.stroke();
      c.fillStyle = "#F6D58B"; for (i = 2; i < 5; i++) [-1, 1].forEach(function (z) { c.beginPath(); c.arc(p[i].x + (kiri[i][0] - p[i].x) * .52 * z, p[i].y + (kiri[i][1] - p[i].y) * .52 * z, 1.9 * s, 0, 7); c.fill(); });
      /* kepala: moncong menghadap +y */
      c.translate(p[0].x, p[0].y); c.rotate(A.arah - PI / 2); c.scale(s, s);
      if (A.lidah) { var q = titikKepala(A.lidah.x, A.lidah.y), u = Math.sin(A.lidah.t * PI); c.strokeStyle = "#E8567A"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 16); c.lineTo(q.x * u, 16 + (q.y - 16) * u); c.stroke(); c.fillStyle = "#E8567A"; c.beginPath(); c.arc(q.x * u, 16 + (q.y - 16) * u, 5, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(-11, -14); c.bezierCurveTo(-27, -11, -25, 9, -14, 15); c.bezierCurveTo(-8, 23, 8, 23, 14, 15); c.bezierCurveTo(25, 9, 27, -11, 11, -14); c.quadraticCurveTo(0, -19, -11, -14); c.fillStyle = badan; c.fill(); c.strokeStyle = garis; c.lineWidth = 1.9; c.stroke();
      c.fillStyle = "#FBC58B"; c.beginPath(); c.ellipse(0, 13, 10.5, 6.5, 0, 0, 7); c.fill(); c.fillStyle = "#F3703F"; c.globalAlpha = .55; [-1, 1].forEach(function (z) { c.beginPath(); c.ellipse(z * 16, 9, 4, 2.6, 0, 0, 7); c.fill(); }); c.globalAlpha = 1;
      var m = A.muka, lihat = titikKepala(G.lx, G.ly), jl = Math.hypot(lihat.x, lihat.y) || 1; lihat = { x: lihat.x / jl * 3.2, y: lihat.y / jl * 3.2 };
      [-1, 1].forEach(function (z) {
        var ex = z * 11.5, rr = m === "kaget" ? 9.6 : m === "bingung" && z > 0 ? 9.4 : 8.2;
        c.fillStyle = "#fff"; c.beginPath(); c.arc(ex, -4, rr, 0, 7); c.fill(); c.strokeStyle = "#2A2320"; c.lineWidth = 2.2; c.stroke();
        if (m === "senang" || A.kedip < 0) { c.beginPath(); if (m === "senang") c.arc(ex, -1.5, 4.8, PI * 1.12, PI * 1.88); else { c.moveTo(ex - 5, -4); c.lineTo(ex + 5, -4); } c.lineWidth = 2.6; c.stroke(); }
        else { n = m === "kaget" ? 2.6 : 4.6; c.fillStyle = "#1D1714"; c.beginPath(); c.arc(ex + lihat.x, -4 + lihat.y, n, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ex + lihat.x - 1.4, -5.8 + lihat.y, 1.5, 0, 7); c.fill(); }
      });
      c.strokeStyle = "#2A2320"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-3.5, -5); c.quadraticCurveTo(0, -7.5, 3.5, -5); c.stroke();
      c.strokeStyle = garis; c.lineWidth = 1.9; c.beginPath();
      if (m === "senang") { c.fillStyle = "#8E2F2A"; c.arc(0, 10, 6, .15, PI - .15); c.closePath(); c.fill(); } else if (m === "kaget") c.arc(0, 14, 3, 0, 7); else if (m === "bingung") { c.moveTo(-6, 13); c.quadraticCurveTo(-2, 10, 1, 13); c.quadraticCurveTo(4, 15, 6, 12); } else c.arc(0, 9, 6.5, .4, PI - .4);
      c.stroke();
      c.save(); c.translate(-19, -12); c.rotate(.75); kotak(c, -2, -11, 4.5, 19, 1, "#F2C230", garis, 1); c.fillStyle = "#F7E3C0"; c.beginPath(); c.moveTo(-2, 8); c.lineTo(2.5, 8); c.lineTo(.2, 13); c.fill(); c.restore();
      c.restore();
    }
    function titikKepala(x, y) { var a = -(A.arah - PI / 2), dx = (x - A.x) / G.s, dy = (y - A.y) / G.s; return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; }

    /* ---------- nyamuk iseng: hiburan kecil, tidak memengaruhi data ---------- */
    var N = null, jedaNyamuk = 9;
    function gerakNyamuk(dt, t) {
      if (!N) { if (R && K && R.nyamukMuncul < 6 && (jedaNyamuk -= dt) <= 0) { R.nyamukMuncul++; jedaNyamuk = 11 + acak() * 8; N = { x: -20, y: G.y0 + 30, u: 0, f: acak() * 9, a: acak() < .5 ? 1 : -1 }; } return; }
      N.u += dt; var lb = G.xb - 20;
      N.x = G.xb / 2 + N.a * (N.u / 9 - .5) * (lb + 60) + Math.sin(N.u * 2.3 + N.f) * 26; N.y = G.y0 + 22 + (G.ky - G.y0 - 30) * (.45 + .4 * Math.sin(N.u * 1.3 + N.f)) + Math.sin(N.u * 7) * 4;
      if (N.u > 9.4) N = null;
    }
    function gambarNyamuk(c, t) {
      if (!N) return; var s = G.s * 1.1, k = Math.sin(t * 60) * .5; c.save(); c.translate(N.x, N.y); c.scale(s * N.a, s); c.rotate(Math.sin(t * 5) * .2);
      c.fillStyle = "rgba(255,255,255,.75)"; c.strokeStyle = "rgba(40,40,50,.6)"; c.lineWidth = .8; [-.6, .4].forEach(function (a) { c.save(); c.rotate(a + k); c.beginPath(); c.ellipse(-3, -10, 4, 10, 0, 0, 7); c.fill(); c.stroke(); c.restore(); });
      c.fillStyle = "#3A3540"; c.beginPath(); c.ellipse(-5, 0, 9, 4.2, .15, 0, 7); c.fill(); c.beginPath(); c.arc(6, -1, 5, 0, 7); c.fill(); c.strokeStyle = "#3A3540"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(10, 0); c.lineTo(18, 4); c.moveTo(-3, 3); c.lineTo(-7, 11); c.moveTo(1, 3); c.lineTo(0, 12); c.stroke();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(7.5, -2.5, 2.5, 0, 7); c.fill(); c.fillStyle = "#1D1714"; c.beginPath(); c.arc(8.2, -2.4, 1.2, 0, 7); c.fill(); c.restore();
    }
    function tangkapNyamuk() {
      if (!N || !R) return; A.lidah = { x: N.x, y: N.y, t: .2 }; muka("senang", 1); R.nyamuk++; api.bunyi.nada(900, .07, "triangle", .2, 0, 1500); api.bunyi.nada(260, .12, "sine", .25, .1, 140);
      letus(N.x, N.y, 8, ["#F6C65B", "#fff"]); tulis(N.x, N.y - 8, "+10 nyam!", "#FFE3A0"); N = null; hud(); api.getar(12);
    }

    /* ---------- partikel dan tulisan melayang ---------- */
    var F = [], fKotor = false;
    function letus(x, y, n, warna, kuat) { if (tenang) n = Math.min(n, 4); for (var i = 0; i < n; i++) { var a = acak() * PI * 2, v = (60 + acak() * 170) * (kuat || 1); F.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, u: 0, m: .6 + acak() * .5, r: acak() * 6, vr: (acak() - .5) * 14, z: 4 + acak() * 5, c: pilihSatu(warna) }); } }
    function tulis(x, y, teks, w, z) { F.push({ x: x, y: y, vx: 0, vy: -46, u: 0, m: 1.1, teks: teks, c: w || "#fff", z: z || 19 }); }
    function gambarF(dt) {
      if (!F.length && !fKotor) return; var c = cF.getContext("2d"); c.setTransform(G.df, 0, 0, G.df, 0, 0); c.clearRect(0, 0, G.w, G.h); fKotor = F.length > 0;
      F = F.filter(function (f) {
        if ((f.u += dt) > f.m) return false; f.x += f.vx * dt; f.y += f.vy * dt; var k = f.u / f.m; c.globalAlpha = k > .6 ? (1 - k) / .4 : 1;
        if (f.teks) { f.vy *= 1 - dt * 2; var z = f.z * (f.u < .12 && !tenang ? .5 + f.u * 5 : 1.05); c.font = "800 " + z + "px 'Schibsted Grotesk',sans-serif"; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = "rgba(40,20,8,.9)"; var x = jepit(f.x, c.measureText(f.teks).width / 2 + 6, G.w - c.measureText(f.teks).width / 2 - 6); c.strokeText(f.teks, x, f.y); c.fillStyle = f.c; c.fillText(f.teks, x, f.y); }
        else { f.vy += 420 * dt; f.r += f.vr * dt; c.save(); c.translate(f.x, f.y); c.rotate(f.r); c.scale(1, Math.abs(Math.cos(f.r * 1.3)) + .2); c.fillStyle = f.c; c.fillRect(-f.z / 2, -f.z / 2, f.z, f.z * .7); c.restore(); }
        return true;
      }); c.globalAlpha = 1;
    }

    /* ---------- tata letak ---------- */
    function ukur(w, h, dpr) {
      var pendek = w > h * 1.15 && h < 560, lebar = !pendek && w >= 980, kh;
      tata.className = "beres-tata " + (pendek ? "pendek" : lebar ? "lebar" : "tegak");
      kh = pendek ? jepit(h - 150, 146, 200) : lebar ? jepit((h - 300) * .56, 176, api.sentuh ? 290 : 256) : jepit((h - 336) * .5, 164, 226);
      if (lebar && (kh - 18) / 3 >= (api.sentuh ? 88 : 76)) tata.classList.add("dua"); /* cukup tinggi untuk dua baris stiker */
      tata.style.setProperty("--kh", Math.round(kh) + "px");
      var a = akar.getBoundingClientRect(), k = slot.getBoundingClientRect(), hd = $(".beres-hud").getBoundingClientRect(), lc = laci.getBoundingClientRect();
      G.w = w; G.h = h; G.d = Math.min(dpr, 2); G.df = Math.min(dpr, 1.5); G.y0 = hd.bottom - a.top + 6; G.kx = k.left - a.left; G.ky = k.top - a.top; G.kw = k.width; G.kh = k.height; G.yb = k.bottom - a.top + 3; G.xb = pendek ? lc.left - a.left - 8 : w;
      var pita = G.ky - G.y0; G.s = jepit(Math.min(G.kw / 330, pita / 150), .58, 1.35);
      G.yk = G.ky - 2; var atas = pita > 120 ? 32 : 9, L, J, jw;
      if (lebar) { G.xt = G.kx + G.kw * .84; L = { x: lc.left - a.left, w: lc.width }; jw = Math.min(G.xt - 60 * G.s - G.kx, pita * 1.1); J = { x: G.kx + 8, w: jw }; }
      else { G.xt = G.xb * .7; L = { x: 10, w: G.xb * .7 - 24 * G.s - 14 }; J = { x: G.xt + 27 * G.s, w: G.xb - G.xt - 27 * G.s - 16 }; }
      L.y = G.y0 + atas; L.h = Math.max(38, G.ky - (lebar ? 22 : 12) - L.y); L.baris = jepit(Math.round(L.h / 60), 1, 4); L.rh = (L.h - 4) / L.baris; L.sw = jepit(L.rh * .25, 9, 17); L.n = Math.max(5, Math.floor((L.w - 16) / L.sw)); L.sw = (L.w - 16) / L.n;
      J.y = G.y0 + 12; J.h = Math.max(30, Math.min(pita * .62, J.w * 1.25)); G.L = L; G.J = J; G.lx = G.kx + G.kw / 2; G.ly = G.ky + G.kh / 2;
      [[cA, w, h, G.d], [cB, w, Math.ceil(G.yb + 18), G.d], [cF, w, h, G.df]].forEach(function (z) { z[0].width = Math.round(z[1] * z[3]); z[0].height = Math.round(z[2] * z[3]); z[0].style.width = z[1] + "px"; z[0].style.height = z[2] + "px"; });
      fKotor = true; gambarRuang(); arsiPulang(); A.x = A.tx; A.y = A.ty; A.p.forEach(function (p, i) { p.x = A.x; p.y = A.y - i * 8 * G.s; }); kataEl.classList.remove("ada");
    }

    var ban = 0, vBan = 0, kapsul = 0;
    function gambarGerak(t) {
      var c = cB.getContext("2d"), s = G.s, x, y = G.yb, J = G.J; c.setTransform(G.d, 0, 0, G.d, 0, 0); c.clearRect(0, 0, G.w, y + 18);
      /* perahu dan riak di jendela */
      c.save(); c.beginPath(); c.rect(J.x, J.y, J.w, J.h); c.clip(); var px = J.x - 20 + (t * 5) % (J.w + 40), py = J.y + J.h * .78 + Math.sin(t * 1.6);
      c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 1.5; for (x = 0; x < 4; x++) { c.beginPath(); c.moveTo(J.x + (x * 31 + t * 4) % J.w, J.y + J.h * (.72 + x * .07)); c.lineTo(J.x + (x * 31 + t * 4) % J.w + 12, J.y + J.h * (.72 + x * .07)); c.stroke(); }
      c.fillStyle = "#7C3F22"; c.beginPath(); c.moveTo(px - 12, py); c.lineTo(px + 14, py); c.lineTo(px + 9, py + 5); c.lineTo(px - 9, py + 5); c.fill(); c.fillStyle = "#E9B44C"; c.fillRect(px - 6, py - 6, 11, 2); c.fillRect(px - 5, py - 5, 1.5, 5); c.fillRect(px + 3, py - 5, 1.5, 5); c.restore();
      /* ban berjalan */
      c.fillStyle = "#2B2A2C"; c.fillRect(0, y, G.xb, 11); c.fillStyle = "#4B4A4E"; for (x = -(ban % 22); x < G.xb; x += 22) c.fillRect(x, y, 3, 11); c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(0, y, G.xb, 1.5);
      c.fillStyle = "#C08A35"; c.fillRect(0, y + 11, G.xb, 5); c.fillStyle = "#7A5418"; for (x = 14; x < G.xb; x += 58) { c.beginPath(); c.arc(x, y + 13.5, 1.6, 0, 7); c.fill(); }
      if (kapsul > 0) { y = G.yk - 20 - kapsul * (G.yk - 10); kotak(c, G.xt - 9 * s, y - 26 * s, 18 * s, 26 * s, 6 * s, "#C8553D", "#7A2E1C", 1.5); kotak(c, G.xt - 9 * s, y - 17 * s, 18 * s, 7 * s, 0, "#FFF7DC"); }
      gambarNyamuk(c, t); gambarArsi(c);
    }

    /* ---------- kartu berkas ---------- */
    var TGL = function (m) { var d = new Date(m * 60000); return d.getDate() + " " + BULAN[d.getMonth()].slice(0, 3) + " " + d.getFullYear(); };
    function kartuBaru(it) {
      var j = H.PC.JENIS[it[2]] || H.PC.JENIS.n, kb = it[6], jl = H.jalur(it[3]).map(function (x) { return x[1]; }).slice(-2).join(" \u203a "), lama = labelDari(it), el = document.createElement("article");
      el.className = "beres-kartu k-" + j.grup; el.style.setProperty("--w", WG[j.grup] || WG.lain); el.setAttribute("aria-label", "Berkas " + it[1]);
      el.innerHTML = '<div class="beres-atas"><span class="beres-gbr">' + gambarJenis(j.grup, it[2]) + '</span><div class="beres-info"><small>' + esc(j.label) + (kb && !/^Google/.test(j.label) ? " \u00b7 " + (kb < 1024 ? H.angka(kb) + " KB" : (kb / 1024).toFixed(1).replace(".", ",") + " MB") : "") + " \u00b7 " + TGL(it[7] || it[4]) + "</small><b>" + esc(it[1]) + '</b><span title="' + esc(jl) + '">di ' + esc(jl) + "</span>" + (lama ? "<span>sudah berlabel: " + esc(lama.label || lama.catatan) + "</span>" : "") + "</div></div>" +
        '<div class="beres-bawah"><div class="beres-tempel"></div><a class="beres-lihat" href="' + esc(H.PC.urlDrive(it)) + '" target="_blank" rel="noopener">Lihat isinya</a></div><span class="beres-cap" hidden></span>';
      slot.innerHTML = ""; slot.appendChild(el);
      K = { it: it, id: idL(it), el: el, rak: -1, kata: [], ingat: false, lihat: false, mode: "datang", x: 0, y: 0, r: 0, z: 1, vx: 0, vy: 0, vr: 0, q: 0, vq: 0, diam: 0, saran: saran(it), g: null };
      laci.innerHTML = K.saran.map(function (b, i) {
        return '<div class="beres-baris-s"><em>' + b[0] + "</em>" + (i ? "" : '<button type="button" class="beres-chip ketik" data-ketik><span class="beres-stk">+ Ketik' + (api.sentuh ? "" : " (K)") + "</span></button>") + b[2].map(function (x) { return chip(x, b[1]); }).join("") + "</div>";
      }).join("");
      vBan = 120; kapsul = 1; B.tabung(); K.z = .01; gambarK(); kirimTeks();
      gerakK({ x: G.xt - G.kx - G.kw / 2, y: G.yk - G.ky - G.kh / 2, r: -.5, z: .1 }, { x: 0, y: -34, r: .05, z: 1 }, tenang ? .12 : .3, 0, function () { K.mode = "diam"; K.vy = 420; K.vr = 1; }, tenang ? 0 : .34);
    }
    function chip(x, w) { return '<button type="button" class="beres-chip' + (x.umum ? " umum" : "") + '" data-kata="' + esc(x.k) + '" aria-pressed="false" style="--s:' + w + '"><span class="beres-stk">' + esc(x.k) + (x.ket ? "<i>" + esc(x.ket) + "</i>" : "") + "</span></button>"; }
    function gerakK(a, b, lama, busur, usai, tahan) { K.g = { a: a, b: b, l: lama, h: busur, f: usai, u: -(tahan || 0) }; }
    function gambarK() { K.el.style.transform = "translate3d(" + K.x.toFixed(1) + "px," + K.y.toFixed(1) + "px,0) rotate(" + K.r.toFixed(3) + "rad) scale(" + (K.z * (1 - K.q)).toFixed(3) + "," + (K.z * (1 + K.q)).toFixed(3) + ")"; }
    var jari = null; /* jari yang sedang menyeret */
    function fisikaK(dt) {
      if (!K) return;
      if (K.g) {
        var g = K.g; g.u += dt; if (g.u < 0) { kapsul = Math.max(.001, -g.u / .34); return; } kapsul = 0;
        var u = Math.min(1, g.u / g.l), e = g.h ? u * u * (1.6 - .6 * u) : 1 - (1 - u) * (1 - u); K.x = g.a.x + (g.b.x - g.a.x) * u; K.y = g.a.y + (g.b.y - g.a.y) * e - g.h * Math.sin(u * PI); K.r = g.a.r + (g.b.r - g.a.r) * u; K.z = g.a.z + (g.b.z - g.a.z) * e;
        gambarK(); if (u >= 1) { K.g = null; g.f(); } return;
      }
      if (K.mode === "seret") { var kx = K.x, ky = K.y, p = Math.min(1, dt * 26); K.x += (jari.x - jari.x0 - K.x) * p; K.y += (jari.y - jari.y0 - K.y) * p; if (dt) { K.vx = (K.x - kx) / dt; K.vy = (K.y - ky) / dt; } K.r += (jepit(K.vx * .00045, -.32, .32) - K.r) * Math.min(1, dt * 12); K.z += (.94 - K.z) * p; gambarK(); sorotRak(rakDituju()); return; }
      if (K.mode !== "diam") return;
      K.vx += (-K.x * 260 - K.vx * 21) * dt; K.vy += (-K.y * 260 - K.vy * 21) * dt; K.vr += (-K.r * 240 - K.vr * 15) * dt; K.vq += (-K.q * 420 - K.vq * 15) * dt;
      K.x += K.vx * dt; K.y += K.vy * dt; K.r += K.vr * dt; K.q += K.vq * dt; K.z += (1 - K.z) * Math.min(1, dt * 14);
      if (K.y > 0 && K.vy > 60) { K.vq -= Math.min(2.2, K.vy * .008); if (K.vy > 190) { B.jatuh(); if (!tenang) letus(G.kx + G.kw / 2, G.yb, 5, ["rgba(240,225,190,.8)"], .5); } K.y = 0; K.vy *= -.22; }
      gambarK();
      if ((K.diam += dt) > 16 && !K.ditegur) { K.ditegur = true; muka("bingung", 2.5); bicara("Ragu? Lihat isinya dulu. Santai, tidak ada batas waktu.", 3.6); }
    }
    function rakPos(i) { var a = akar.getBoundingClientRect(), b = rakEl[i].getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height }; }
    /* Rak yang dituju: di bawah jari, atau perpanjangan arah lemparan. */
    function rakDituju() {
      var r = rakPos(0), x = jari.x, y = jari.y, vx = jari.vx, vy = jari.vy, n = 0;
      if (Math.hypot(vx, vy) < 300) { vx = x - jari.x0; vy = y - jari.y0; n = Math.hypot(vx, vy); if (n > 110) { vx *= 500 / n; vy *= 500 / n; } else vx = vy = 0; n = 0; } /* diseret pelan: ikuti arah tarikan */
      if (vx || vy) { while (n++ < 60 && Math.abs(y - r.y) > r.h * .6) { x += vx * .014; y += vy * .014; if (y > G.h || y < 0) break; } }
      if (Math.abs(y - r.y) > r.h * .8) return -1;
      for (var i = 0; i < 5; i++) { r = rakPos(i); if (Math.abs(x - r.x) <= r.w / 2 + 4) return i; } return -1;
    }
    function sorotRak(i) { rakEl.forEach(function (e, n) { e.classList.toggle("pas", n === i); }); }

    /* ---------- aksi pemain ---------- */
    function kirimTeks() {
      var a = K && K.rak >= 0, b = K && K.kata.length;
      tblKirim.disabled = !a && !b; tblKirim.firstChild.textContent = a && b ? "Kirim ke " + RAK[K.rak].nama : b ? "Pilih raknya" : a ? "Kirim tanpa stiker" : "Tempel stiker";
    }
    function tempel(k, w) {
      if (!K || K.mode !== "diam") return; k = bersih(String(k).replace(/,+/g, " ")); var n = norm(k), i = K.kata.findIndex(function (x) { return norm(x.k) === n; }); if (!n) return;
      K.diam = 0;
      if (i >= 0) { K.kata.splice(i, 1); B.lepas(); }
      else if (K.kata.length >= 8) { bicara("Cukup delapan stiker, ya."); return; }
      else { K.kata.push({ k: k, w: w }); B.tempel(); K.vq += .9; K.vr += (acak() - .5) * 1.6; api.getar(8); }
      gambarTempel();
    }
    function gambarTempel() {
      K.el.querySelector(".beres-tempel").innerHTML = K.kata.map(function (x) { return '<button type="button" data-lepas="' + esc(x.k) + '" aria-label="Lepas stiker ' + esc(x.k) + '"><span class="beres-stk" style="--s:' + x.w + '">' + esc(x.k) + "</span></button>"; }).join("");
      Array.prototype.forEach.call(laci.querySelectorAll("[data-kata]"), function (b) { var n = norm(b.getAttribute("data-kata")); b.setAttribute("aria-pressed", K.kata.some(function (x) { return norm(x.k) === n; }) ? "true" : "false"); });
      kirimTeks();
    }
    function cap(i) { var c = K.el.querySelector(".beres-cap"); c.hidden = false; c.textContent = RAK[i].nama; c.style.color = RAK[i].c; c.classList.remove("baru"); void c.offsetWidth; c.classList.add("baru"); B.cap(); K.vq -= 1.5; api.getar(18); }
    function pilihRak(i, lempar) {
      if (!K || K.mode !== "diam") return; var sama = K.rak === i; K.rak = i; K.diam = 0; cap(i); kirimTeks();
      if (K.kata.length || (sama && K.ingat && waktu - K.ingat > .8)) { kirim(lempar); return; } /* .8 detik: ketuk ganda bukan persetujuan */
      K.ingat = K.ingat || waktu; laci.classList.remove("goyang"); void laci.offsetWidth; laci.classList.add("goyang"); bicara(RAK[i].arti + " Sekarang tempel satu stiker supaya gampang dicari.", 3.4);
    }
    function kirim(lempar) {
      if (!K || K.mode !== "diam") return;
      if (K.rak < 0) { if (K.kata.length && K.tanpaRak && waktu - K.tanpaRak > .8) return kirimJadi(false); if (K.kata.length) K.tanpaRak = K.tanpaRak || waktu; bicara(K.kata.length ? "Pilih raknya dulu. Kalau memang bingung, tekan sekali lagi." : "Tempel stiker dulu, atau pilih Lewati."); api.bunyi.main("awas"); return; }
      kirimJadi(lempar);
    }
    function kirimJadi(lempar) {
      var k = K, lengkap = k.rak >= 0 && k.kata.length > 0, i = k.rak, poin = (i >= 0 ? 40 : 0) + Math.min(3, k.kata.length) * 20 + (k.lihat ? 15 : 0), tuju = i >= 0 ? rakPos(i) : { x: G.kx + G.kw / 2, y: G.h + 60 };
      if (lengkap) { runtun++; R.runtun = Math.max(R.runtun, runtun); poin += 50 + Math.min(runtun - 1, 15) * 6 + (lempar ? 10 : 0); } else runtun = 0;
      var kata = k.kata.map(function (x) { return x.k; }), tebak = k.lihat ? [] : k.saran[1][2].concat(k.saran[2][2]).filter(function (x) { return x.umum && kata.indexOf(x.k) > -1; }).map(function (x) { return x.k; });
      var b = { u: k.id + "." + Date.now().toString(36), id: k.id, asal: k.it[0], nama: bersih(k.it[1]) || "Berkas", rak: i, kata: kata, cat: "", tebak: tebak, poin: poin };
      ubahAntre(b); R.hasil.push(b); K.mode = "pergi"; sorotRak(-1); vBan = 60;
      var rx = tuju.x - G.kx - G.kw / 2, ry = tuju.y - G.ky - G.kh / 2;
      nanti(lempar || tenang ? 0 : .16, function () {
        B.lempar(); G.lx = tuju.x; G.ly = tuju.y;
        gerakK({ x: k.x, y: k.y, r: k.r, z: k.z }, { x: rx, y: ry, r: k.r + (rx > 0 ? .7 : -.7), z: .16 }, tenang ? .1 : lempar ? .24 : .36, lempar ? 0 : 46, function () {
          if (i >= 0) { var e = rakEl[i], u = e.querySelector("u"); R.isi[i]++; u.style.height = Math.min(10 + R.isi[i] * 5, e.clientHeight * .52) + "px"; e.classList.add("isi"); nanti(.13, function () { e.classList.remove("isi"); }); letus(tuju.x, tuju.y - 10, lengkap ? 16 : 6, [RAK[i].c, "#FFF7DC", "#FFD27A"]); }
          tulis(tuju.x, tuju.y - 48, "+" + poin, "#FFE3A0", 24); B.masuk(lengkap ? runtun - 1 : 0); hud(); api.getar(15);
          if (lengkap) { muka("senang", 1.1); A.lompat = 1; if (runtun % 4 === 0) { A.putar = tenang ? 0 : 1; api.bunyi.main("combo"); bicara("Runtun " + runtun + "! " + pilihSatu(["Rapi sekali.", "Rakku jadi cantik.", "Lanjutkan!"])); } else if (acak() < .45) bicara(pilihSatu(["Nah, ini bakal gampang dicari.", "Masuk! Rapi.", "Sip, sudah jelas.", "Terima kasih, rakku senang."]), 1.6); }
          else { muka("bingung", 1.2); bicara("Sudah kucatat. Lebih lengkap lebih gampang dicari.", 2); }
          berikut();
        });
      });
    }
    function pergiTanpaHasil(jenis) {
      if (!K || K.mode !== "diam") return; var k = K, ke = jenis === "entah" ? { x: A.x, y: A.y } : { x: G.xt, y: G.yk - 40 }; K.mode = "pergi";
      if (jenis === "entah") { entah[k.id] = hariIni; taruh("entah", entah); bicara(pilihSatu(["Tidak apa-apa. Biar rekan lain yang mengenali.", "Oke, aku titipkan ke yang lain."]), 2); A.lidah = { x: G.kx + G.kw / 2, y: G.ky + 20, t: .1 }; }
      else { lewat[k.id] = 1; bicara(pilihSatu(["Lewat dulu, ya.", "Oke, lain kali saja."]), 1.4); B.tabung(); }
      B.lempar(); gerakK({ x: k.x, y: k.y, r: k.r, z: k.z }, { x: ke.x - G.kx - G.kw / 2, y: ke.y - G.ky - G.kh / 2, r: k.r + .6, z: .05 }, tenang ? .1 : .3, 0, berikut);
    }
    function berikut() {
      K = null; slot.innerHTML = ""; G.lx = G.kx + G.kw / 2; G.ly = G.ky + G.kh / 2;
      if (R.hasil.length >= R.jumlah || !R.daftar.length) { laci.innerHTML = ""; kirimTeks(); nanti(.9, selesaiRonde); return; }
      nanti(tenang ? .05 : .12, function () { if (R && !K) { kartuBaru(R.daftar.shift()); hud(); if (acak() < .5) arsiPulang(); } });
    }
    function hud() {
      var s = "", i; for (i = 0; i < R.jumlah; i++) { var b = R.hasil[i]; s += "<i" + (b ? ' style="background:' + (b.rak >= 0 ? "color-mix(in srgb," + RAK[b.rak].c + " 70%,#fff)" : "#fff") + '"' : i === R.hasil.length ? ' class="kini"' : "") + "></i>"; }
      $(".beres-pip").innerHTML = s; $(".beres-pip").setAttribute("aria-label", R.hasil.length + " dari " + R.jumlah + " berkas");
      $(".beres-runtun").textContent = runtun > 1 ? "Runtun " + runtun : ""; R.skor = R.nyamuk * 10; R.hasil.forEach(function (x) { R.skor += x.poin; }); $(".beres-usai").hidden = !R.hasil.length || !K;
    }

    /* ---------- masukan: sentuh dan papan ketik ---------- */
    api.pada(slot, "pointerdown", function (e) {
      if (!K || K.mode !== "diam" || jari || e.button > 0 || e.target.closest("a,button")) return;
      jari = { id: e.pointerId, x0: e.clientX, y0: e.clientY, jejak: [], vx: 0, vy: 0 }; geser(e); K.mode = "seret"; K.vx = K.vy = 0; K.diam = 0; K.el.classList.add("seret"); e.preventDefault();
    });
    function geser(e) { var a = akar.getBoundingClientRect(); if (jari.ax == null) { jari.ax = a.left; jari.ay = a.top; jari.x0 -= a.left; jari.y0 -= a.top; } jari.x = e.clientX - a.left; jari.y = e.clientY - a.top; G.lx = jari.x; G.ly = jari.y;
      var j = jari.jejak, t = e.timeStamp; if (e.type !== "pointerup") j.push([jari.x, jari.y, t]); while (j.length > 2 && t - j[0][2] > 110) j.shift();
      var d = Math.max(16, t - j[0][2]) / 1000; jari.vx = (jari.x - j[0][0]) / d; jari.vy = (jari.y - j[0][1]) / d;
    }
    function lepasJari(e, batal) {
      if (!jari || e.pointerId !== jari.id) return; if (!batal) geser(e);
      if (K && K.mode === "seret") { var i = batal ? -1 : rakDituju(), jitu = Math.hypot(jari.vx, jari.vy) > 300; K.mode = "diam"; K.el.classList.remove("seret"); sorotRak(-1); if (i >= 0) pilihRak(i, jitu ? "jitu" : ""); }
      jari = null; G.lx = G.kx + G.kw / 2; G.ly = G.ky + G.kh / 2;
    }
    api.pada(window, "pointermove", function (e) { if (jari && e.pointerId === jari.id) geser(e); });
    api.pada(window, "pointerup", function (e) { lepasJari(e); }); api.pada(window, "pointercancel", function (e) { lepasJari(e, true); });
    api.pada(laci, "wheel", function (e) { var b = e.target.closest(".beres-baris-s"); if (b && b.scrollWidth > b.clientWidth && !e.deltaX) { b.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    api.onJeda(function () { tutupKetik(); if (jari) lepasJari({ pointerId: jari.id }, true); });
    api.pada(akar, "pointerdown", function (e) {
      if (tata1) { tata1.kilat = true; return; }
      if (!N || e.target.closest("button,a,input,.beres-kartu")) return; var a = akar.getBoundingClientRect(); if (Math.hypot(e.clientX - a.left - N.x, e.clientY - a.top - N.y) < 46) tangkapNyamuk();
    });
    api.pada(akar, "click", function (e) {
      var t = e.target.closest("button,a"); if (!t) return; var d = t.dataset;
      if (d.rak) pilihRak(+d.rak); else if (d.kata) tempel(d.kata, t.style.getPropertyValue("--s")); else if (d.lepas) tempel(d.lepas); else if ("ketik" in d) bukaKetik();
      else if (d.a === "lewati" || d.a === "entah") pergiTanpaHasil(d.a); else if (d.a === "kirim") kirim(); else if (t.classList.contains("beres-usai")) { if (K && K.mode === "diam") { K.mode = "pergi"; K = null; slot.innerHTML = laci.innerHTML = ""; selesaiRonde(); } }
      else if (t.classList.contains("beres-lihat")) { if (K) { K.lihat = true; K.diam = 0; } t.classList.add("sudah"); dariDrive = true; }
      if (e.detail && !/beres-lihat/.test(t.className)) t.blur();
    });
    /* Membuka Drive menjeda game; begitu kembali, langsung lanjut tanpa panel jeda. */
    var dariDrive = false;
    api.pada(document, "visibilitychange", function () {
      if (document.hidden || !dariDrive) return; dariDrive = false;
      if (api.dijeda()) { var b = api.wadah.parentNode.querySelector('[data-g="jeda"]'); if (b) b.click(); }
      if (K) bicara("Sudah lihat? Jadi, itu berkas apa?", 3);
    });
    function bukaKetik() { if (!K || K.mode !== "diam") return; formKetik.hidden = false; var i = formKetik.firstChild; i.value = ""; i.focus(); }
    function tutupKetik() { formKetik.hidden = true; formKetik.firstChild.blur(); }
    api.pada(formKetik, "submit", function (e) {
      e.preventDefault(); var ingat = baca("kata", []) || [];
      formKetik.firstChild.value.split(",").forEach(function (k) {
        var ada = k.trim(); k = bersih(k); var n = norm(k); if (!K) return; if (!n) { if (ada) bicara("Pakai huruf atau angka supaya bisa dicari."); return; }
        if (!K.kata.some(function (x) { return norm(x.k) === n; })) tempel(k, "#7A4B22");
        ingat = [k].concat(ingat.filter(function (x) { return norm(x) !== n; })).slice(0, 8);
      });
      taruh("kata", ingat); tutupKetik();
    });
    api.pada(formKetik.firstChild, "keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); tutupKetik(); } });
    function pindahFokus(dx, dy) {
      var b = Array.prototype.map.call(laci.children, function (r) { return Array.prototype.slice.call(r.querySelectorAll("button")); }), y = 0, x = -1, f = document.activeElement;
      b.forEach(function (r, i) { var n = r.indexOf(f); if (n >= 0) { y = i; x = n; } }); if (!b.length) return;
      if (x < 0) { y = 0; x = Math.min(1, b[0].length - 1); } else if (dy) { var l = f.getBoundingClientRect().left; y = (y + dy + b.length) % b.length; x = 0; b[y].forEach(function (e, i) { if (Math.abs(e.getBoundingClientRect().left - l) < Math.abs(b[y][x].getBoundingClientRect().left - l)) x = i; }); } else x = (x + dx + b[y].length) % b[y].length;
      b[y][x].focus({ preventScroll: true }); b[y][x].scrollIntoView({ block: "nearest", inline: "center" }); api.bunyi.main("klik"); K.diam = 0;
    }
    api.pada(window, "keydown", function (e) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "") || e.ctrlKey || e.metaKey || e.altKey || api.dijeda() || panelBuka()) return;
      if (tata1) { tata1.kilat = true; return; }
      var k = e.key.toLowerCase(), f = document.activeElement, stiker = f && laci.contains(f), lain = f && f !== document.body && !stiker && akar.contains(f);
      if (k === "n") { tangkapNyamuk(); return; } if (!K) return;
      if (/^[1-5]$/.test(k)) { if (!e.repeat) pilihRak(+k - 1); }
      else if (k === "arrowleft" || k === "a") pindahFokus(-1, 0); else if (k === "arrowright" || k === "d") pindahFokus(1, 0); else if (k === "arrowup" || k === "w") pindahFokus(0, -1); else if (k === "arrowdown" || k === "s") pindahFokus(0, 1);
      else if (k === " " && stiker) f.click(); else if (k === "enter" && !lain) { if (!e.repeat) kirim(); }
      else if (k === "k") bukaKetik(); else if (k === "l") pergiTanpaHasil("lewati"); else if (k === "t") pergiTanpaHasil("entah"); else if (k === "i") { var a = K.el.querySelector(".beres-lihat"); if (a) a.click(); }
      else return;
      e.preventDefault();
    });

    /* =============================================================
       ALUR: awal → ronde → periksa → simpan → hasil
       ============================================================= */
    function htmlMeter() { var m = meter(), p = m.total ? m.beres / m.total * 100 : 0; return '<div class="beres-meter"><b>' + H.angka(m.beres) + "</b> dari <b>" + H.angka(m.total) + '</b> berkas tak jelas sudah beres<i style="--p:' + p.toFixed(1) + '%"></i></div>'; }
    function keluar() { location.hash = "#/main"; }
    function awal() {
      if (mati) return; lewat = {}; boleh = H.peranMin("pengelola"); periksaUsul(); pindaiUlangBila(); var m = meter(), kartu = pilihBerkas(1).length, n = antre.length;
      if (!kartu && !n) return semuaRapi(m);
      panelBaru({ kecil: PANGKAT[pangkat(rapi)][1] + (rapi ? " \u00b7 " + H.angka(rapi) + (boleh ? " berkas tersimpan" : " usulan terpasang") : ""), judul: n ? "Ada hasil yang belum terkirim" : "Beres Arsip",
        isi: (n ? "<p><b>" + n + " berkas</b> dari ronde lalu masih menunggu. Periksa dan " + (boleh ? "simpan" : "salin") + " sekarang, atau main dulu lalu kirim bersamaan.</p>" :
          "<p>Berkas bernama seperti IMG_2034 tidak ketemu saat dicari. Tempel stiker kata kunci, lalu lempar ke rak yang cocok.</p>" + '<ul class="beres-cara"><li><b>Sentuh:</b> ketuk stiker, lalu lempar kartunya atau ketuk rak.</li>' + (api.sentuh && G.w < 700 ? "" : "<li><b>Papan ketik:</b> panah dan Spasi untuk stiker, 1\u20135 untuk rak.</li>") + '<li><b>Stiker berwarna</b> terbaca dari nama atau foldernya. <b>Stiker putih</b> dipilih hanya kalau kamu yakin.</li></ul>') + htmlMeter() +
          '<p class="beres-ingat">' + (boleh ? "Tidak ada yang tersimpan sebelum kamu periksa sendiri di akhir ronde." : "Akunmu belum bisa menyimpan label. Hasil mainmu jadi <b>usulan</b> yang bisa disalin dan dikirim ke pengelola PINTU.") + "</p>",
        tombol: n ? [{ teks: "Periksa " + n + " berkas", utama: true, aksi: periksa }].concat(kartu ? [{ teks: "Main dulu", aksi: mulaiRonde }] : []) : [{ teks: "Mulai", utama: true, aksi: mulaiRonde }] });
    }
    function semuaRapi(m) {
      muka("senang", 6); A.lompat = 1; letus(G.w / 2, G.ky, 40, WARNA_MAP, 1.6); api.bunyi.main("menang"); var ada = Object.keys(entah).length;
      panelBaru({ kecil: "Tidak ada kerjaan", judul: "Semua rapi!", isi: "<p>" + (m.total ? "Tidak ada lagi berkas bernama tidak jelas yang menunggu giliranmu." : "Tidak ada berkas bernama tidak jelas di PINTU.") + " Arsi bisa tidur siang.</p>" + (m.total ? htmlMeter() : ""),
        tombol: (ada ? [{ teks: "Coba lagi yang tidak tahu", aksi: function () { entah = {}; taruh("entah", entah); awal(); } }] : []).concat([{ teks: "Keluar", utama: true, aksi: keluar }]) });
    }
    function pindaiUlangBila() { if (H.item() !== P.sumber && H.item().length) { pindaiUlang(); while (!P.siap) pindai(); } }
    /* Usulan pengguna dihitung hanya bila pengelola benar-benar sudah memasangnya. */
    function periksaUsul() { var n = 0; Object.keys(usul).forEach(function (id) { var l = H.label(id); if (l && (" " + norm([l.kata, l.label, l.catatan].join(" ")) + " ").indexOf(" " + usul[id] + " ") > -1) { delete usul[id]; n++; } }); if (n) { rapi += n; taruh("rapi", rapi); taruh("usul", usul); gambarRuang(); H.toast(n + " usulanmu sudah dipasang pengelola.", "check"); } }
    function mulaiRonde() {
      lewat = {}; pindaiUlangBila(); var d = pilihBerkas(RONDE * 2); if (!d.length) return awal();
      R = { daftar: d, jumlah: Math.min(RONDE, d.length), hasil: [], skor: 0, tampil: 0, runtun: 0, nyamuk: 0, nyamukMuncul: 0, isi: [0, 0, 0, 0, 0] };
      rakEl.forEach(function (e) { e.querySelector("u").style.height = "0"; }); jedaNyamuk = 8; arsiPulang(); terkirim = []; kartuBaru(d.shift()); hud();
      nanti(1.1, function () { bicara(api.sentuh ? "Tempel stiker yang cocok, lalu lempar ke raknya." : "Pilih stiker, lalu tekan 1\u20135 atau lempar ke raknya.", 3.6); });
    }
    function selesaiRonde() {
      if (!R) return; hud(); kataEl.classList.remove("ada"); if (!R.hasil.length) { R = null; return awal(); }
      api.bunyi.main("menang"); muka("senang", 2); A.lompat = 1; letus(G.w / 2, G.ky + 40, 36, WARNA_MAP, 1.5); nanti(tenang ? .1 : .7, periksa);
    }

    /* tahan: tombol mati sebentar, supaya ketukan kedua dari panel sebelumnya tidak ikut menekan tombol di sini */
    function panelBaru(o, tahan) {
      api.overlay(o); tirai().scrollTop = 0; if (!tahan) return;
      var p = panel(), t = Array.prototype.slice.call(p.querySelectorAll(".gm-tombol .tombol")), fokus = p.contains(document.activeElement) && document.activeElement; t.forEach(function (b) { b.disabled = true; });
      nanti(tahan, function () { t.forEach(function (b) { b.disabled = false; }); if (fokus && o.tombol[0].utama && fokus.isConnected && document.activeElement === document.body) fokus.focus({ preventScroll: true }); });
    }
    var terkirim = [];   /* berkas yang sudah tersimpan pada giliran ini */
    var panel = function () { return tirai().querySelector(".gm-panel"); };
    function ringkas(b) { return (b.rak >= 0 ? RAK[b.rak].nama : "Tanpa rak") + (b.kata.length ? " \u00b7 " + b.kata.join(", ") : " \u00b7 belum ada kata kunci") + (b.cat ? " \u00b7 " + b.cat : ""); }
    function berisi(b) { return !b.buang && !b.hilang && (b.rak >= 0 || b.kata.length || b.cat); }
    /* Mencocokkan antrean dengan daftar berkas terbaru: nama bisa berganti, berkas bisa sudah dihapus. */
    function cocokkan() { var o = Object.create(null); antre.forEach(function (b) { o[b.id] = 0; }); H.item().forEach(function (it) { var id = idL(it); if (id in o && (!o[id] || it[0] === id)) o[id] = it; }); antre.forEach(function (b) { b.it = o[b.id] || null; b.hilang = !b.it; if (b.it) b.nama = bersih(b.it[1]) || "Berkas"; }); }
    function tebakan(b) { var t = b.tebak.filter(function (k) { return b.kata.some(function (x) { return norm(x) === norm(k); }); }); return t.length ? "Isinya belum dilihat. Yakin " + t.join(", ") + "?" : ""; }
    function labelLama(b) { return H.label(b.id) || H.label(b.asal); }
    function periksa() {
      if (mati || !antre.length) return awal(); boleh = H.peranMin("pengelola"); cocokkan(); antre.forEach(function (b) { b.buang = false; delete b.galat; });
      panelBaru({ kecil: "Meja periksa", judul: "Cek dulu sebelum " + (boleh ? "disimpan" : "disalin"),
        isi: "<p>" + (boleh ? "Label ini akan terlihat semua pegawai. Label yang sudah ada tidak dihapus." : "Hasil ini disalin sebagai usulan untuk pengelola PINTU.") + (antre.length > 3 && antre.every(function (b) { return ringkas(b) === ringkas(antre[0]); }) ? " <b>Semua isinya sama persis. Yakin sudah cocok?</b>" : "") + '</p><ul class="beres-periksa">' + antre.map(function (b, i) {
          var l = labelLama(b), ada = l && [l.label, l.kata, l.catatan].filter(Boolean).join(" \u00b7 ");
          if (b.hilang) return '<li class="hilang" data-n="' + i + '"><div class="beres-pa"><div class="beres-pt"><b>' + esc(b.nama) + "</b><span>Berkas ini sudah tidak ada di PINTU, jadi tidak ikut " + (boleh ? "disimpan" : "disalin") + ".</span></div></div></li>";
          return '<li data-n="' + i + '"><div class="beres-pa"><div class="beres-pt"><b>' + esc(b.nama) + "</b><span>" + esc(ringkas(b)) + "</span>" + (ada ? '<span class="beres-lama">Sudah ada: ' + esc(ada) + "</span>" : "") + '<span class="beres-tebak">' + esc(tebakan(b)) + "</span>" + '</div><button type="button" data-ubah aria-expanded="false">Ubah</button><button type="button" data-buang>Buang</button></div>' +
            '<div class="beres-pu" hidden><label>Rak<select>' + ['<option value="-1">Tanpa rak</option>'].concat(RAK.map(function (r, n) { return '<option value="' + n + '"' + (n === b.rak ? " selected" : "") + ">" + r.nama + "</option>"; })).join("") + '</select></label><label>Kata kunci, pisahkan dengan koma<input data-f="kata" maxlength="280" value="' + esc(b.kata.join(", ")) + '"></label><label>Catatan (boleh kosong)<input data-f="cat" maxlength="200" value="' + esc(b.cat) + '"></label>' +
            '<a href="' + esc(urlB(b)) + '" target="_blank" rel="noopener">Lihat isinya di Drive</a></div></li>';
        }).join("") + "</ul>",
        tombol: [{ teks: "", utama: true, tetap: true, aksi: function () { antre.slice().forEach(function (b) { if (!berisi(b)) ubahAntre(b, true); }); var n = antre.length; if (!n) { api.tutupPanel(); R = null; return awal(); } if (boleh) jalankan(antre.slice()); else salinUsulan(); } }, { teks: "Nanti saja", aksi: function () { R = null; H.toast("Hasilmu disimpan di perangkat ini.", "check"); keluar(); } }] }, .7);
      var daftar = antre.slice(), p = panel(), segar = function () { var n = antre.filter(berisi).length; p.querySelector(".gm-tombol .tombol").textContent = !n ? "Buang semua" : boleh ? "Simpan " + n + " ke PINTU" : "Salin " + n + " usulan"; }; segar();
      var jd = p.querySelector("h2"); jd.tabIndex = -1; jd.style.outline = "none"; jd.focus({ preventScroll: true }); /* supaya Enter yang keterusan tidak langsung menyimpan */
      p.addEventListener("click", function (e) {
        var t = e.target.closest("[data-ubah],[data-buang],a"); if (!t) return; var li = t.closest("li"), b = daftar[+li.dataset.n]; if (t.tagName === "A") { b.tebak = []; ubahAntre(b); li.querySelector(".beres-tebak").textContent = ""; return; } api.bunyi.main("klik");
        if ("buang" in t.dataset) { b.buang = !b.buang; li.classList.toggle("buang", b.buang); t.textContent = b.buang ? "Kembalikan" : "Buang"; if (b.buang) li.querySelector(".beres-pu").hidden = true; segar(); }
        else { var u = li.querySelector(".beres-pu"); u.hidden = !u.hidden; t.setAttribute("aria-expanded", String(!u.hidden)); t.textContent = u.hidden ? "Ubah" : "Tutup"; }
      });
      p.addEventListener("input", function (e) {
        var li = e.target.closest("li"); if (!li) return; var b = daftar[+li.dataset.n];
        b.rak = +li.querySelector("select").value; b.cat = bersih(li.querySelector('[data-f="cat"]').value); b.kata = li.querySelector('[data-f="kata"]').value.split(",").map(function (s) { return bersih(s); }).filter(norm);
        li.querySelector(".beres-pt span").textContent = ringkas(b); li.querySelector(".beres-tebak").textContent = tebakan(b); ubahAntre(b); segar();
      });
    }

    /* Membaca label terbaru. Server bisa menjawab kosong sesaat ketika tabelnya sedang ditulis ulang,
       jadi bila jumlah label tiba-tiba berkurang, baca lagi sebelum dipercaya. */
    function labelTerbaru() {
      var hitung = function () { var n = 0; H.item().forEach(function (it) { if (labelDari(it)) n++; }); return n; }, dulu = hitung(), coba = 0;
      return (function baca() { return H.segarkan().then(function () { if (!mati && hitung() < dulu && coba++ < 2) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(baca); }); })();
    }
    /* Menyimpan satu per satu: server mengunci bergantian, dan label lama selalu digabung, tidak ditimpa.
       `dasar` = isi label yang dipakai menggabung; server yang mengenalnya bisa menolak (kode "bentrok") bila label sudah berubah. */
    var sibuk = false;
    function jalankan(daftar) {
      if (sibuk || mati) return; if (!H.peranMin("pengelola")) return periksa(); sibuk = true;
      var i = 0, macet = 0, bentrok = 0, segar = false, jumlah = daftar.length;
      panelBaru({ kecil: "Mengirim", judul: "Menyimpan ke PINTU", isi: '<div class="beres-meter" role="status"><span>Menyiapkan\u2026</span><i style="--p:0%"></i></div><ul class="beres-periksa">' + antre.map(function (b) { return '<li data-id="' + esc(b.u) + '"><div class="beres-pa"><div class="beres-pt"><b>' + esc(b.nama) + "</b><span>" + esc(ringkas(b)) + "</span></div><em></em></div></li>"; }).join("") + "</ul>", tombol: [{ teks: "Tutup, sisanya nanti", aksi: keluar }] }, .7);
      if (document.activeElement) document.activeElement.blur();
      var baris = function (b) { return Array.prototype.filter.call(panel() ? panel().querySelectorAll("[data-id]") : [], function (l) { return l.dataset.id === b.u; })[0]; };
      var tanda = function (b, k, t) { var l = baris(b), e = l && l.querySelector("em"); if (e) { e.className = k; e.innerHTML = t; } };
      var maju = function () { var m = panel() && panel().querySelector(".beres-meter"); if (m) { m.firstChild.textContent = i < jumlah ? "Menyimpan " + (i + 1) + " dari " + jumlah : "Selesai"; m.lastChild.style.setProperty("--p", i / jumlah * 100 + "%"); } };
      lanjut();
      function lanjut() {
        if (mati) return; if (i >= jumlah || macet >= 2) return usai(); maju();
        var b = daftar[i], g; tanda(b, "", '<span class="putar"></span>');
        (segar ? Promise.resolve() : labelTerbaru()).then(function () {
          if (mati) throw new Error("Game ditutup."); if (!H.peranMin("pengelola")) throw new Error("Akunmu sekarang tidak bisa menyimpan label.");
          var l = H.label(b.id) || {}; g = gabung(labelLama(b), b, norm); segar = false; if (!g.baru) return;
          return H.simpanLabel({ id: b.id, nama: b.nama, kata: g.kata, label: g.label, catatan: g.catatan, dasar: { kata: l.kata || "", label: l.label || "", catatan: l.catatan || "" } }).then(function () {
            var s = mati ? g : H.label(b.id); if (!s || norm(s.kata) !== norm(g.kata) || norm(s.label) !== norm(g.label)) throw new Error("Server belum mencatat label ini dengan lengkap.");
          });
        }).then(function () {
          segar = true; macet = 0; i++; ubahAntre(b, true); b.baru = g.baru || (b.coba && !g.tolak.length); b.tolak = g.tolak; if (b.baru) { rapi++; taruh("rapi", rapi); }
          if (mati) return; terkirim.push(b); tanda(b, b.baru || !g.tolak.length ? "ok" : "gagal", b.baru ? "Tersimpan" : g.tolak.length ? "Tidak muat" : "Sudah ada"); api.bunyi.nada(660 + i * 60, .1, "triangle", .14);
        }, function (e) {
          segar = false; if (mati) return; if (e && e.kode === "bentrok" && bentrok++ < 3) return; /* label baru saja diubah rekan: baca ulang lalu gabung lagi */
          i++; macet++; b.coba = true; ubahAntre(b); b.galat = (e && e.message) || "Gagal menyimpan."; tanda(b, "gagal", "Gagal");
        }).then(lanjut);
      }
      function usai() {
        sibuk = false; maju(); if (!antre.length) { nanti(.5, function () { api.tutupPanel(); bereskan(); }); return; }
        api.bunyi.main("awas"); muka("kaget", 3); var ok = terkirim.filter(function (b) { return b.baru; }).length;
        panelBaru({ kecil: ok + " tersimpan", judul: antre.length + " berkas belum terkirim", isi: "<p>Pilihanmu aman di perangkat ini. Coba lagi sekarang atau nanti.</p>" + '<ul class="beres-periksa">' + antre.map(function (b, n) { return '<li><div class="beres-pa"><div class="beres-pt"><b>' + esc(b.nama) + "</b><span>" + esc(b.galat || "Belum sempat dikirim.") + '</span></div><button type="button" data-ulang="' + n + '">Coba lagi</button></div></li>'; }).join("") + "</ul>",
          tombol: [{ teks: "Coba lagi semua", utama: true, aksi: function () { jalankan(antre.slice()); } }, { teks: "Nanti saja", aksi: function () { if (terkirim.length) bereskan(); else { R = null; keluar(); } } }] }, .5);
        panel().addEventListener("click", function (e) { var t = e.target.closest("[data-ulang]"); if (t) jalankan([antre[+t.dataset.ulang]]); });
      }
    }

    /* Hadiah: Arsi menata map yang baru tersimpan ke lemari, satu per satu. */
    var tata1 = null;
    function bereskan() {
      var n = terkirim.filter(function (b) { return b.baru && !b.ditata; }).length; terkirim.forEach(function (b) { b.ditata = true; }); K = null; slot.innerHTML = laci.innerHTML = "";
      if (tenang || !n) { gambarRuang(); return akhir(); }
      var tujuan = rapi; rapi -= n; gambarRuang(); tata1 = { n: n, u: 0, ke: tujuan, kilat: false }; bicara("Sekarang giliranku menata!", 1.6);
    }
    function gerakTata(dt) {
      var q = tata1; if (!q) return; q.u += dt;
      if (q.u > .26 || q.kilat) {
        q.u = 0;
        if (rapi < q.ke) { rapi++; gambarRuang(); var p = slotPos(rapi - 1); if (!q.kilat) { arsiKe(p.x, p.y + 6 * G.s); B.masuk((rapi + q.n - q.ke) % 8); } letus(p.x, p.y - G.L.rh / 2, 7, [WARNA_MAP[Math.floor((rapi - 1) / 5) % 6], "#FFF7DC", "#FFD27A"]); if (rapi === q.ke) q.u = -.7; }
        else { rapi = q.ke; tata1 = null; muka("senang", 3); A.lompat = 1; arsiPulang(); akhir(); }
      }
    }
    /* Bukti: mesin pencari PINTU sendiri dijalankan pada berkas ini (berikut folder induknya),
       sebelum dan sesudah label dari server dipasang. Hanya pencarian yang tadinya gagal yang ditampilkan. */
    function bukti(b) {
      var it = P.hasil.filter(function (x) { return idL(x) === b.id; })[0], l = H.label(b.id), isi = [it], n, coba = [], m = new H.PC.Mesin(), o = {}; if (!it || !l) return "";
      for (n = it[3]; P.map[n] && isi.length < 80; n = P.map[n][3]) isi.push(P.map[n]);
      b.kata.forEach(function (x, i) { b.kata.slice(i + 1).forEach(function (y) { coba.push(x + " " + y); }); }); coba = coba.concat(b.kata); o[b.id] = l;
      var ketemu = function (q) { return m.cari(q).hasil.some(function (h) { return h.it === it; }); };
      m.bangun(isi, null, {}); coba = coba.filter(function (q) { return !ketemu(q); }); m.pasangLabel(o); coba = coba.filter(ketemu); if (!coba.length) return ""; n = coba[0].toLowerCase();
      return "<li><b>" + esc(b.nama) + '</b> sekarang ketemu kalau cari: <a href="#/cari/' + esc(encodeURIComponent(n)) + '">' + esc(n) + "</a></li>";
    }
    function akhir() {
      if (mati) return; var skor = (R ? R.nyamuk * 10 : 0); terkirim.forEach(function (b) { skor += b.poin; }); var r = api.skor.simpan(skor), p = pangkat(rapi), n = terkirim.filter(function (b) { return !boleh || b.baru; }).length, naik = boleh && p > pangkat(rapi - n), next = PANGKAT[p + 1], bk = boleh ? terkirim.map(bukti).filter(Boolean).slice(0, G.h < 620 ? 2 : 3).join("") : "", tolak = terkirim.filter(function (b) { return b.tolak && b.tolak.length; }), sama = terkirim.length - n - tolak.filter(function (b) { return !b.baru; }).length;
      if (naik) { api.bunyi.main("combo"); letus(G.w / 2, G.h * .3, 50, WARNA_MAP, 1.8); }
      var baris = function (a, b) { return "<li><span>" + a + "</span><b>" + b + "</b></li>"; }, rr = R || { runtun: 0, nyamuk: 0 }, usulan = boleh ? "" : teksUsulan(terkirim);
      panelBaru({ kecil: naik ? "Naik pangkat!" : r.rekor ? "Rekor baru!" : r.pertama ? "Skor pertamamu" : "Rekor: " + H.angka(r.terbaik), judul: naik ? PANGKAT[p][1] : !boleh ? n + " usulan siap dikirim" : !n ? "Tidak ada label baru" : n + (terkirim.every(function (b) { return !b.baru || b.kata.length; }) ? " berkas sekarang bisa dicari" : " berkas sudah berlabel"),
        isi: '<div class="gm-angka">' + H.angka(skor) + "</div>" + '<ul class="gm-rincian">' + baris(boleh ? "Tersimpan ke PINTU" : "Usulan untuk pengelola", n + " berkas") + (boleh && sama ? baris("Labelnya sudah ada sebelumnya", sama + " berkas") : "") + (rr.runtun > 1 ? baris("Runtun lengkap terpanjang", rr.runtun) : "") + (rr.nyamuk ? baris("Nyamuk dimakan Arsi", rr.nyamuk) : "") + baris(PANGKAT[p][1], next ? H.angka(rapi) + " dari " + next[0] : H.angka(rapi) + " berkas") + "</ul>" +
          (bk ? '<ul class="beres-bukti">' + bk + "</ul>" : "") + tolak.map(function (b) { return "<p>Tidak muat di label " + esc(b.nama) + ": " + esc(b.tolak.join(", ")) + ".</p>"; }).join("") + (boleh ? "" : '<p style="margin-top:12px">Tempel usulan ini ke chat pengelola PINTU. Kalau belum tersalin, ambil dari kotak ini.</p><textarea class="beres-salin" readonly aria-label="Teks usulan">' + esc(usulan) + "</textarea>") + htmlMeter(),
        tombol: [{ teks: "Main lagi", utama: true, aksi: mulaiRonde }, { teks: boleh ? "Salin hasil" : "Salin usulan", tetap: true, aksi: function () { if (!boleh) return salinTeks(usulan); api.bagikan("Beres Arsip di PINTU Kukar: " + H.angka(skor) + " poin, " + n + " berkas kantor dirapikan" + (rr.runtun > 1 ? ", runtun " + rr.runtun : "") + ". Pangkatku " + PANGKAT[p][1] + "."); } }, { teks: "Keluar", aksi: keluar }] }, .5);
      R = null;
    }
    function teksUsulan(d) { return "Usulan label PINTU dari " + bersih(H.saya.nama) + " (" + d.length + " berkas)\n\n" + d.map(function (b, i) { return (i + 1) + ". " + b.nama + "\n   Label: " + (b.rak >= 0 ? RAK[b.rak].nama : "-") + "\n   Kata kunci: " + (b.kata.join(", ") || "-") + (b.cat ? "\n   Catatan: " + b.cat : "") + "\n   " + urlB(b); }).join("\n\n"); }
    function salinTeks(t) { var gagal = function () { H.toast("Belum tersalin. Ambil teksnya dari kotak usulan.", "alert"); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { H.toast("Usulan disalin. Kirim ke pengelola PINTU.", "check"); }, gagal); else gagal(); }
    function salinUsulan() {
      terkirim = antre.slice(); salinTeks(teksUsulan(terkirim)); terkirim.forEach(function (b) { usul[b.id] = norm(b.kata[0] || (b.rak >= 0 ? RAK[b.rak].nama : b.cat)); });
      taruh("usul", usul); terkirim.forEach(function (b) { ubahAntre(b, true); }); api.tutupPanel(); akhir();
    }

    /* ---------- putaran utama ---------- */
    var info = document.createElement("p"); info.className = "gm-muat"; info.innerHTML = '<span class="putar"></span><span>Mengambil daftar berkas\u2026</span>';
    api.wadah.appendChild(info); info.style.cssText = "top:auto;bottom:12%;height:44px;color:#FFF1D6;font-weight:600;z-index:4"; tata.style.visibility = "hidden";
    var tunggu = 0;
    api.bingkai(function (dt, t) {
      waktu += dt; var siap = tunda; tunda = []; siap.forEach(function (x) { if ((x.d -= dt) <= 0) x.f(); else tunda.push(x); });
      if (tunggu >= 0) {
        if (P.sumber) { pindai(); if (P.siap) { tunggu = -1; info.remove(); tata.style.visibility = ""; awal(); } }
        else if (H.item().length) pindaiUlang();
        else if (!H.memuat() && (tunggu += dt) > 8) { tunggu = 0; panelBaru({ judul: "Daftar berkas belum ada", isi: "<p>PINTU belum menerima daftar berkas dari Drive. Periksa internet, lalu coba lagi.</p>", tombol: [{ teks: "Coba lagi", utama: true }, { teks: "Keluar", aksi: keluar }] }); }
      }
      if (vBan > 1) { ban += vBan * dt * 2; vBan *= 1 - Math.min(1, dt * 3.5); }
      fisikaK(dt); gerakTata(dt); gerakNyamuk(dt, t); gerakArsi(dt, t); ikutBicara();
      gambarGerak(t); gambarF(dt);
      if (R && Math.abs(R.tampil - R.skor) > .5) { R.tampil += (R.skor - R.tampil) * Math.min(1, dt * 9); $(".beres-skor b").textContent = H.angka(Math.round(R.tampil)); } else if (R && !R.skor) $(".beres-skor b").textContent = "0";
    });
    api.onUkur(ukur);
    if (location.hostname === "localhost") window.__uji = { samar: samar, gabung: gabung, tanggalNama: tanggalNama, saran: saran, R: function () { return R; }, K: function () { return K; }, G: G, A: A, P: P, antre: function () { return antre; }, rapi: function (n) { if (n != null) { rapi = n; taruh("rapi", n); gambarRuang(); } return rapi; }, nyamuk: function () { jedaNyamuk = 0; return N; }, letak: function () { return N; }, meter: meter, pilih: pilihBerkas };
    return { hancurkan: function () { mati = true; tunda = []; F = []; K = null; gaya.remove(); akar.remove(); cF.remove(); info.remove(); [cA, cB, cF].forEach(function (c) { c.width = c.height = 0; }); if (window.__uji) delete window.__uji; } };
  }

  PINTU_GAME.daftarkan("beres", mulai);
})();
