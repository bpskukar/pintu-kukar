/* =====================================================================
   PINTU Kukar: halaman Layanan PST (#/layanan)
   Merapikan catatan layanan loket Virtual Office dan membuat rekapnya.
   Dimuat saat dibuka: window.PINTU_LAYANAN.tampil(v, H, arg)
   arg (boleh kosong): "2027-01", "2027", "lengkapi", atau "tindak".
   ===================================================================== */
(function () {
  "use strict";

  var SEGAR = 60000;            /* data lebih tua dari ini dibaca ulang diam-diam */
  var LANGKAH = 50;             /* baris per "Tampilkan lagi" */
  var BATAS_SERVER = 4000;      /* server hanya mengirim catatan terakhir sebanyak ini */
  var TINDAK = "Perlu tindak lanjut";
  var H = null, akar = null;
  var ST = awal("");

  function awal(siapa) {
    return { siapa: siapa, baris: null, topik: [], hasil: [], asal: [], rusak: 0, penuh: false, teks: "", sejak: 0, galat: "", memuat: false, ubahan: 0, arg: null, periode: "", saring: "semua", batas: LANGKAH };
  }

  /* ---------------- utilitas ---------------- */
  function el(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function koma(n, d) { return Number(n).toFixed(d == null ? 1 : d).replace(".", ","); }
  function bulanKini() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
  function adalahTahun(p) { return p.length === 4; }
  function namaPeriode(p) { return adalahTahun(p) ? "tahun " + p : H.BULAN_P[+p.slice(5, 7) - 1] + " " + p.slice(0, 4); }
  function urai(mulai) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(mulai);
    return { th: m[1], bl: +m[2] - 1, tg: +m[3], jam: m[4] ? m[4] + "." + m[5] : "" };
  }
  function tglPendek(mulai) { var t = urai(mulai); return t.tg + " " + H.BULAN[t.bl] + " " + t.th; }
  function tglPanjang(mulai) { var t = urai(mulai); return t.tg + " " + H.BULAN_P[t.bl] + " " + t.th + (t.jam ? " pukul " + t.jam : ""); }
  function besar(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
  function teksMenit(x) { return x.menit > 0 ? koma(x.menit) + " menit" : ""; }
  function persen(n, total) {
    if (!total || !n) return "0%";
    var p = Math.round(n / total * 100);
    return p < 1 ? "<1%" : p + "%";
  }
  function kurangLengkap(x) { return !x.topik || !x.hasil; }
  /* aturan yang sama dengan server, supaya tampilan langsung cocok dengan yang tersimpan */
  function rapiCatatan(s) { return String(s || "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").replace(/^[\s=+\-@]+/, "").slice(0, 200).trim(); }
  function namaKantor() {
    var k = el("kaki-kantor"), cfg = window.PINTU_KONFIG || {};
    return (k && k.textContent.trim()) || cfg.kantor || "BPS Kabupaten Kutai Kartanegara";
  }

  /* ---------------- data ---------------- */
  function pakai(r) {
    var rusak = 0, baris = [];
    (r.layanan || []).forEach(function (x) {
      if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}/.test(String(x.mulai || ""))) { rusak++; return; }
      var n = Number(String(x.nilai || "").replace(",", "."));
      baris.push({
        id: String(x.id || ""), mulai: String(x.mulai), menit: Number(String(x.menit || "").replace(",", ".")) || 0, jalur: String(x.jalur || "").trim(), loket: String(x.loket || "").trim(),
        petugas: String(x.petugas || "").replace(/\s+/g, " ").trim(), topik: String(x.topik || "").trim(), hasil: String(x.hasil || "").trim(), asal: String(x.asal || "").trim(),
        nilai: n >= 1 && n <= 5 ? n : 0, catatan: String(x.catatan || "").trim()
      });
    });
    baris.sort(function (a, b) { return a.mulai < b.mulai ? 1 : a.mulai > b.mulai ? -1 : 0; });
    ST.baris = baris; ST.rusak = rusak; ST.penuh = (r.layanan || []).length >= BATAS_SERVER;
    ST.topik = r.topik || []; ST.hasil = r.hasil || []; ST.asal = r.asal || [];
    ST.sejak = Date.now(); ST.galat = "";
  }
  function muat(diminta) {
    if (ST.memuat) return;
    var milik = ST, versi = ST.ubahan;
    ST.memuat = true;
    if (diminta) gambarAlat();
    H.panggil("layanan").then(function (r) {
      if (milik !== ST) return;
      var teks = JSON.stringify([r.layanan, r.topik, r.hasil, r.asal]), sama = ST.baris && teks === ST.teks;
      ST.memuat = false;
      if (versi !== ST.ubahan) { muat(diminta); return; }          /* ada simpanan di tengah jalan: bacaan ini sudah basi */
      ST.teks = teks;
      pakai(r);
      if (sama) gambarAlat(); else gambar();
      if (diminta) H.toast("Catatan layanan sudah yang terbaru", "check");
    }, function (e) {
      if (milik !== ST) return;
      /* server lama menolak peran lebih dulu sebelum mengenali aksinya; server baru tidak pernah meminta peran untuk membaca */
      var pesan = e && e.kode === "peran" ? "Aksi tidak dikenal." : (e && e.message) || "Catatan layanan tidak bisa dibaca.";
      ST.memuat = false;
      if (!ST.baris) { ST.galat = pesan; gambar(); return; }
      gambarAlat();
      if (diminta) H.toast(pesan, "alert");
    });
  }
  function cari(id) { return ST.baris.filter(function (x) { return x.id === id; })[0] || null; }
  function isiPeriode(p) { return ST.baris.filter(function (x) { return x.mulai.slice(0, p.length) === p; }); }
  function saringan(baris, k) { return k === "lengkapi" ? baris.filter(kurangLengkap) : k === "tindak" ? baris.filter(function (x) { return x.hasil === TINDAK; }) : baris; }

  /* ---------------- hitungan ---------------- */
  function hitung(baris) {
    var r = { n: baris.length, menitN: 0, menit: 0, nilaiN: 0, nilai: 0, tindak: 0, tanpaTopik: 0, kurang: 0 };
    baris.forEach(function (x) {
      if (x.menit > 0) { r.menitN++; r.menit += x.menit; }
      if (x.nilai) { r.nilaiN++; r.nilai += x.nilai; }
      if (x.hasil === TINDAK) r.tindak++;
      if (!x.topik) r.tanpaTopik++;
      if (kurangLengkap(x)) r.kurang++;
    });
    r.rataMenit = r.menitN ? r.menit / r.menitN : null;
    r.rataNilai = r.nilaiN ? r.nilai / r.nilaiN : null;
    return r;
  }
  /* jumlah per pilihan: terbanyak dulu, yang masih kosong paling bawah */
  function kelompok(baris, kunci, urutan, labelKosong) {
    var per = {}, hasil = [], kosong = 0;
    baris.forEach(function (x) { var k = x[kunci]; if (!k) { kosong++; return; } if (!per.hasOwnProperty(k)) { per[k] = { nama: besar(k), asli: k, n: 0 }; hasil.push(per[k]); } per[k].n++; });
    hasil.sort(function (a, b) { return b.n - a.n || urutan.indexOf(a.asli) - urutan.indexOf(b.asli); });
    if (kosong) hasil.push({ nama: labelKosong, n: kosong, kosong: true });
    return hasil;
  }
  function perPetugas(baris) {
    var per = {}, hasil = [];
    baris.forEach(function (x) { var k = "p:" + x.petugas.toLowerCase(); if (!per[k]) { per[k] = { nama: x.petugas || "Tanpa nama", baris: [] }; hasil.push(per[k]); } per[k].baris.push(x); });
    hasil.forEach(function (p) { p.r = hitung(p.baris); });
    hasil.sort(function (a, b) { return b.r.n - a.r.n || a.nama.localeCompare(b.nama, "id"); });
    return hasil;
  }
  function perBulan(baris, tahun) {
    var kini = bulanKini(), akhir = tahun === kini.slice(0, 4) ? +kini.slice(5, 7) : 12, hasil = [], i;
    for (i = 1; i <= 12; i++) {
      var k = tahun + "-" + pad(i), n = baris.filter(function (x) { return x.mulai.slice(0, 7) === k; }).length;
      if (i <= akhir || n) hasil.push({ nama: H.BULAN_P[i - 1], n: n });
    }
    return hasil;
  }
  function susunRekap(baris, periode) {
    var bagian = [];
    if (adalahTahun(periode)) bagian.push({ judul: "Bulan", daftar: perBulan(baris, periode) });
    bagian.push({ judul: "Topik", daftar: kelompok(baris, "topik", ST.topik, "Belum dipilih") });
    bagian.push({ judul: "Asal tamu", daftar: kelompok(baris, "asal", ST.asal, "Belum tercatat") });
    bagian.push({ judul: "Hasil", daftar: kelompok(baris, "hasil", ST.hasil, "Belum dipilih") });
    bagian.push({ judul: "Jalur", daftar: kelompok(baris, "jalur", ["suara", "tulisan"], "Belum tercatat") });
    return bagian;
  }

  /* ---------------- halaman ---------------- */
  function kepala() {
    return '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/virtual-office">Virtual Office</a><span aria-hidden="true">/</span>Layanan PST</p>' +
      '<h1>Layanan PST</h1><p class="kepala-sub">Setiap layanan di loket Virtual Office tercatat sendiri begitu petugas selesai melayani tamu. Lengkapi catatannya di sini, lalu unduh rekapnya untuk laporan PST dan bukti dukung Zona Integritas.</p>' +
      '<p class="ly-privasi">' + H.ic("info") + "<span>Nama tamu, kontak, dan isi percakapan tidak disimpan.</span></p></div></section>";
  }
  function daftarPeriode() {
    var bulan = {}, tahun = {}, kini = bulanKini();
    bulan[kini] = 0;
    ST.baris.forEach(function (x) { var b = x.mulai.slice(0, 7), t = b.slice(0, 4); bulan[b] = (bulan[b] || 0) + 1; tahun[t] = (tahun[t] || 0) + 1; });
    if (!tahun[kini.slice(0, 4)]) tahun[kini.slice(0, 4)] = 0;
    return { bulan: bulan, tahun: tahun };
  }
  function gambarAlat() {
    var wadah = el("ly-alat");
    if (!wadah || !ST.baris) return;
    var p = daftarPeriode(), fokus = document.activeElement && document.activeElement.id;
    function turun(a, b) { return a < b ? 1 : -1; }
    function opsi(k, label, n) { return '<option value="' + k + '"' + (ST.periode === k ? " selected" : "") + ">" + H.esc(label) + (n ? " (" + H.angka(n) + ")" : "") + "</option>"; }
    if (p.bulan[ST.periode] == null && p.tahun[ST.periode] == null) { if (adalahTahun(ST.periode)) p.tahun[ST.periode] = 0; else p.bulan[ST.periode] = 0; }
    wadah.innerHTML = '<label for="ly-periode">Rekap untuk</label><select class="pilih" id="ly-periode"><optgroup label="Sebulan">' +
      Object.keys(p.bulan).sort(turun).map(function (k) { return opsi(k, namaPeriode(k), p.bulan[k]); }).join("") + '</optgroup><optgroup label="Setahun">' +
      Object.keys(p.tahun).sort(turun).map(function (k) { return opsi(k, "Setahun " + k, p.tahun[k]); }).join("") + "</optgroup></select>" +
      '<button class="tombol hantu" type="button" id="ly-segar" data-ly="segar"' + (ST.memuat ? " disabled" : "") + ">" + H.ic("cycle") + (ST.memuat ? "Memuat…" : "Muat ulang") + "</button>";
    if (fokus === "ly-periode" || fokus === "ly-segar") el(fokus).focus({ preventScroll: true });
  }
  function sel(angka, label, ket, aksi) {
    return '<div class="ly-sel"><dt>' + label + "</dt><dd><b>" + angka + "</b>" + (ket ? "<small>" + ket + "</small>" : "") + (aksi || "") + "</dd></div>";
  }
  function lihat(k, n, teks) { return n ? '<button class="ly-tautan" type="button" data-ly="lihat" data-n="' + k + '">' + teks + "</button>" : ""; }
  function htmlRingkasan(r) {
    return '<section class="ly-bagian" aria-labelledby="ly-j-ringkas"><div class="bagian-kepala"><h2 id="ly-j-ringkas">Ringkasan ' + H.esc(namaPeriode(ST.periode)) + "</h2></div>" +
      '<dl class="ly-ringkas">' +
      sel(H.angka(r.n), "Layanan selesai", "") +
      sel(r.rataMenit == null ? "-" : koma(r.rataMenit), "Rata-rata lama (menit)", r.rataMenit == null ? "belum ada lama yang tercatat" : r.menitN < r.n ? "dari " + H.angka(r.menitN) + " layanan yang lamanya tercatat" : "per layanan") +
      sel(r.rataNilai == null ? "-" : koma(r.rataNilai) + "<i> dari 5</i>", "Rata-rata nilai kepuasan", r.nilaiN ? H.angka(r.nilaiN) + " dari " + H.angka(r.n) + " tamu menilai" : "belum ada tamu yang menilai") +
      sel(H.angka(r.tindak), "Perlu tindak lanjut", r.tindak ? "" : "tidak ada", lihat("tindak", r.tindak, "Lihat daftarnya")) +
      sel(H.angka(r.tanpaTopik), "Topik belum dipilih", r.tanpaTopik ? "" : "semua sudah dipilih", lihat("lengkapi", r.tanpaTopik, "Lengkapi")) +
      '</dl><p class="ly-ket">Nilai kepuasan diberikan tamu setelah dilayani. Ini bukan IKM (Indeks Kepuasan Masyarakat) resmi, karena IKM punya unsur dan cara hitung sendiri.</p></section>';
  }
  function htmlBatang(b, total) {
    var maks = 1;
    b.daftar.forEach(function (d) { if (d.n > maks) maks = d.n; });
    return '<div class="ly-kel"><h3>' + b.judul + '</h3><ul class="ly-batang">' + b.daftar.map(function (d) {
      return "<li" + (d.kosong ? ' class="kosongnya"' : "") + '><span class="ly-nama">' + H.esc(d.nama) + '</span><span class="ly-rel" aria-hidden="true">' + (d.n ? '<i style="width:' + Math.max(1.5, d.n / maks * 100).toFixed(1) + '%"></i>' : "") + "</span>" +
        "<b>" + H.angka(d.n) + '</b><small>' + H.esc(persen(d.n, total)) + "</small></li>";
    }).join("") + "</ul></div>";
  }
  function htmlRekap(baris, r) {
    var b = susunRekap(baris, ST.periode), kiri = b.slice(0, b.length - 3), kanan = b.slice(-3), orang = perPetugas(baris);
    return '<section class="ly-bagian" aria-labelledby="ly-j-rekap"><div class="bagian-kepala"><h2 id="ly-j-rekap">Rekap</h2><div class="bagian-aksi">' +
      '<button class="tombol" type="button" id="ly-cetak-tombol" data-ly="cetak">' + H.ic("file") + "Cetak atau simpan PDF</button>" +
      '<button class="tombol hantu" type="button" id="ly-csv-rekap" data-ly="csv-rekap">' + H.ic("download") + "Unduh rekap (CSV)</button></div></div>" +
      '<div class="ly-rekap"><div>' + kiri.map(function (x) { return htmlBatang(x, r.n); }).join("") + "</div><div>" + kanan.map(function (x) { return htmlBatang(x, r.n); }).join("") + "</div></div>" +
      '<h3 class="ly-j-petugas" id="ly-j-petugas">Petugas</h3><div class="tabel-gulir ly-petugas" role="region" aria-labelledby="ly-j-petugas" tabindex="0"><table class="tabel"><thead><tr><th scope="col">Nama</th><th scope="col" class="ka">Layanan</th><th scope="col" class="ka">Rata-rata lama</th><th scope="col" class="ka">Rata-rata nilai</th></tr></thead><tbody>' +
      orang.map(function (p) {
        return '<tr><th scope="row">' + H.esc(p.nama) + '</th><td class="ka"><b>' + H.angka(p.r.n) + '</b><span class="ly-petugas-hp"> layanan</span></td><td class="ka">' + (p.r.rataMenit == null ? '<span class="muted">tidak tercatat</span>' : '<span class="ly-petugas-hp">Rata-rata </span>' + koma(p.r.rataMenit) + " menit") +
          '</td><td class="ka">' + (p.r.rataNilai == null ? '<span class="muted">belum dinilai</span>' : '<span class="ly-petugas-hp">Nilai </span>' + koma(p.r.rataNilai) + ' <small class="ly-sub">dari ' + H.angka(p.r.nilaiN) + " penilai</small>") + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }
  function pilHasil(h) {
    if (!h) return '<span class="ly-belum">Hasil belum dipilih</span>';
    return '<span class="pil ' + (h === "Terjawab" ? "baik" : h === TINDAK ? "sedang" : "") + '">' + H.esc(h) + "</span>";
  }
  function htmlBaris(x) {
    var t = urai(x.mulai), kurang = kurangLengkap(x), sebut = tglPendek(x.mulai) + " " + t.jam + ", " + x.petugas;
    return '<tr role="row"><td role="cell" class="ly-k-waktu">' + tglPendek(x.mulai) + (t.jam ? " <small>" + t.jam + "</small>" : "") + "</td>" +
      '<td role="cell" class="ly-k-petugas">' + H.esc(x.petugas || "Tanpa nama") + (x.loket ? " <small>loket " + H.esc(x.loket) + "</small>" : "") + "</td>" +
      '<td role="cell" class="ly-k-lama ka">' + (teksMenit(x) || '<span class="muted"><span class="ly-hp">Lama </span>tidak tercatat</span>') + "</td>" +
      '<td role="cell" class="ly-k-jalur">' + H.esc(besar(x.jalur)) + "</td>" +
      '<td role="cell" class="ly-k-topik">' + (x.topik ? "<b>" + H.esc(x.topik) + "</b>" : '<span class="ly-belum">Topik belum dipilih</span>') + (x.catatan ? '<small class="ly-catatan">' + H.esc(x.catatan) + "</small>" : "") + "</td>" +
      '<td role="cell" class="ly-k-hasil">' + pilHasil(x.hasil) + "</td>" +
      '<td role="cell" class="ly-k-asal">' + (x.asal ? H.esc(x.asal) : '<span class="muted"><span class="ly-hp">Asal </span>belum tercatat</span>') + "</td>" +
      '<td role="cell" class="ly-k-nilai ka">' + (x.nilai ? '<span class="ly-hp">Nilai </span>' + x.nilai : '<span class="muted"><span class="ly-hp">Belum dinilai</span><span class="ly-lebar" aria-hidden="true">-</span></span>') + "</td>" +
      '<td role="cell" class="ly-k-aksi"><button class="tombol hantu kecil" type="button" id="ly-u-' + H.esc(x.id) + '" data-ly="ubah" data-id="' + H.esc(x.id) + '" aria-label="' + (kurang ? "Lengkapi" : "Ubah") + " layanan " + H.esc(sebut) + '">' + (kurang ? "Lengkapi" : "Ubah") + "</button></td></tr>";
  }
  function htmlDaftar(baris, r) {
    var isi = saringan(baris, ST.saring), tampil = isi.slice(0, ST.batas), nama = H.esc(namaPeriode(ST.periode));
    var chip = [["semua", "Semua", r.n], ["lengkapi", "Perlu dilengkapi", r.kurang], ["tindak", TINDAK, r.tindak]];
    return '<section class="ly-bagian" aria-labelledby="ly-j-daftar"><div class="bagian-kepala"><h2 id="ly-j-daftar" tabindex="-1">Daftar layanan</h2><div class="bagian-aksi">' +
      '<button class="tombol hantu" type="button" id="ly-csv-rinci" data-ly="csv-rinci">' + H.ic("download") + "Unduh daftar (CSV)</button></div></div>" +
      '<div class="ly-saring"><div class="chips terang" role="group" aria-label="Saring daftar">' +
      chip.map(function (c) { return '<button class="chip" type="button" id="ly-s-' + c[0] + '" data-ly="saring" data-n="' + c[0] + '" aria-pressed="' + (ST.saring === c[0]) + '">' + c[1] + " <b>" + H.angka(c[2]) + "</b></button>"; }).join("") + "</div>" +
      (r.kurang > 1 ? '<button class="tombol hantu" type="button" id="ly-urut" data-ly="antrean">' + H.ic("pencil") + "Lengkapi satu per satu</button>" : "") + "</div>" +
      (ST.saring === "lengkapi" && isi.length ? '<p class="ly-ket">Yang tampil di sini: topik atau hasilnya belum dipilih.</p>' : "") +
      (!isi.length
        ? '<div class="kosong"><p>' + (ST.saring === "tindak" ? "Tidak ada layanan yang perlu tindak lanjut pada " + nama + "." : "Semua layanan pada " + nama + " sudah lengkap.") + "</p></div>"
        : '<p class="ly-jumlah" role="status">' + H.angka(isi.length) + " layanan" + (isi.length > tampil.length ? ", tampil " + H.angka(tampil.length) + " terbaru" : ", terbaru di atas") + "</p>" +
          '<div class="tabel-gulir ly-daftar"><table class="tabel" role="table"><thead role="rowgroup"><tr role="row">' +
          [["Waktu"], ["Petugas"], ["Lama", 1], ["Jalur"], ["Topik"], ["Hasil"], ["Asal tamu"], ["Nilai", 1]].map(function (k) { return '<th role="columnheader" scope="col"' + (k[1] ? ' class="ka"' : "") + ">" + k[0] + "</th>"; }).join("") +
          '<th role="columnheader" scope="col"><span class="sr">Aksi</span></th></tr></thead><tbody role="rowgroup">' + tampil.map(htmlBaris).join("") + "</tbody></table></div>" +
          (isi.length > tampil.length ? '<div class="daftar-lagi"><button class="tombol hantu" type="button" id="ly-lagi" data-ly="lagi">Tampilkan ' + H.angka(Math.min(LANGKAH, isi.length - tampil.length)) + " lagi</button></div>" : "")) + "</section>";
  }
  function htmlPanduan() {
    return '<section class="ly-mulai"><h2>Belum ada layanan yang tercatat</h2><p>Catatan pertama muncul sendiri setelah ada tamu yang dilayani di loket PST. Caranya:</p>' +
      "<ol><li>Buka <b>Virtual Office</b>, lalu pilih <b>Jaga loket PST</b>.</li><li>Tunggu tamu dari PINTAR Kukar, lalu layani lewat suara atau tulisan.</li><li>Selesai melayani, pilih topik dan hasilnya. Waktu, lama, dan jalurnya tercatat sendiri.</li><li>Kembali ke halaman ini untuk merapikan catatan dan mengunduh rekap.</li></ol>" +
      '<p class="ly-mulai-aksi"><a class="tombol" href="#/virtual-office">Buka Virtual Office</a><button class="tombol hantu" type="button" id="ly-segar" data-ly="segar">' + H.ic("cycle") + "Muat ulang</button></p></section>";
  }
  function htmlBulanKosong() {
    var ada = ST.baris[0], b = ada.mulai.slice(0, 7), n = isiPeriode(b).length;
    return '<div class="kosong"><h3>Belum ada layanan pada ' + H.esc(namaPeriode(ST.periode)) + "</h3><p>Catatan muncul di sini setelah petugas jaga loket PST di Virtual Office selesai melayani tamu.</p>" +
      '<p class="kosong-aksi"><button class="tombol" type="button" data-ly="periode" data-n="' + b + '">Lihat ' + H.esc(namaPeriode(b)) + " (" + H.angka(n) + ' layanan)</button><a class="tombol hantu" href="#/virtual-office">Buka Virtual Office</a></p></div>';
  }
  function htmlGalat() {
    var lama = /tidak dikenal/i.test(ST.galat);
    return '<div class="kosong" role="alert"><h3>' + (lama ? "Server PINTU belum diperbarui" : "Catatan layanan tidak bisa dibaca") + "</h3><p>" +
      (lama ? "Halaman ini butuh versi baru server. Admin perlu menempel Kode.gs terbaru di Apps Script, lalu pilih Terapkan, Kelola deployment, Versi baru. Setelah itu tekan Coba lagi." : H.esc(ST.galat)) +
      '</p><p class="kosong-aksi"><button class="tombol" type="button" id="ly-ulang" data-ly="ulang">Coba lagi</button></p></div>';
  }
  function gambar() {
    var isi = el("ly-isi");
    if (!akar || !document.body.contains(akar) || !isi) return;      /* sudah pindah ke halaman lain */
    var f = document.activeElement, fokus = f && akar.contains(f) ? f.id : "";
    if (!ST.baris) {
      isi.innerHTML = ST.galat ? htmlGalat() : '<p class="gerbang-muat" role="status"><span class="putar" aria-hidden="true"></span>Membaca catatan layanan…</p>';
    } else if (!ST.baris.length) {
      isi.innerHTML = htmlPanduan() + catatanBawah();
    } else {
      var baris = isiPeriode(ST.periode), r = hitung(baris);
      isi.innerHTML = '<div class="ly-alat" id="ly-alat"></div>' + (r.n ? htmlRingkasan(r) + htmlRekap(baris, r) + htmlDaftar(baris, r) : htmlBulanKosong()) + catatanBawah();
      gambarAlat();
    }
    if (fokus && el(fokus)) el(fokus).focus({ preventScroll: true });
  }
  function catatanBawah() {
    var t = [];
    if (ST.rusak) t.push(H.angka(ST.rusak) + " catatan tidak ikut dihitung karena tanggalnya tidak terbaca di spreadsheet.");
    if (ST.penuh) t.push("Halaman ini memuat " + H.angka(BATAS_SERVER) + " catatan terbaru. Catatan yang lebih lama tetap ada di spreadsheet.");
    return t.length ? '<p class="ly-ket">' + t.join(" ") + "</p>" : "";
  }
  function gantiPeriode(p) { ST.periode = p; ST.saring = "semua"; ST.batas = LANGKAH; gambar(); }
  function gantiSaring(k) { ST.saring = k; ST.batas = LANGKAH; gambar(); }
  function keDaftar() {
    var j = el("ly-j-daftar");
    if (!j) return;
    j.focus({ preventScroll: true });
    j.scrollIntoView({ block: "start" });
  }

  /* ---------------- dialog ubah ---------------- */
  function opsiPilih(daftar, kini, labelKosong) {
    var d = daftar.slice();
    if (kini && d.indexOf(kini) < 0) d.unshift(kini);
    return (labelKosong ? '<option value="">' + labelKosong + "</option>" : "") + d.map(function (o) { return '<option value="' + H.esc(o) + '"' + (o === kini ? " selected" : "") + ">" + H.esc(o) + "</option>"; }).join("");
  }
  /* antrean: daftar id yang dilengkapi berurutan; i = posisi sekarang */
  function dialogUbah(x, antrean, i) {
    var urut = antrean && antrean.length > 1, sisa = urut && i < antrean.length - 1, kelola = H.peranMin("pengelola");
    var sub = H.esc([tglPanjang(x.mulai), teksMenit(x), x.jalur, x.petugas].filter(Boolean).join(", "));
    H.bukaDialog('<form id="ly-f" class="ly-form" novalidate>' + H.kepalaDlg(urut ? "Lengkapi layanan " + (i + 1) + " dari " + antrean.length : kurangLengkap(x) ? "Lengkapi layanan" : "Ubah layanan", sub) +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' +
      '<div class="isian"><label for="ly-f-topik">Topik yang ditanyakan</label><select id="ly-f-topik">' + opsiPilih(ST.topik, x.topik, "Belum dipilih") + "</select></div>" +
      '<div class="isian"><label for="ly-f-hasil">Hasil layanan</label><select id="ly-f-hasil">' + opsiPilih(ST.hasil, x.hasil, "Belum dipilih") + "</select></div>" +
      '<div class="isian"><label for="ly-f-asal">Asal tamu</label><select id="ly-f-asal">' + opsiPilih(ST.asal, x.asal, x.asal ? "" : "Belum tercatat") + "</select></div>" +
      '<div class="isian"><label for="ly-f-catatan">Catatan (boleh kosong)</label><textarea id="ly-f-catatan" maxlength="200" aria-describedby="ly-f-ingat" placeholder="Misalnya: butuh data luas panen per kecamatan, dikirim Senin">' + H.esc(x.catatan) + "</textarea>" +
      '<span class="petunjuk" id="ly-f-ingat">Jangan tulis nama, nomor telepon, atau email tamu.</span></div>' +
      (kelola && !urut ? '<p class="ly-yakin" id="ly-f-yakin" hidden role="alert">Catatan ini akan hilang dari rekap dan tidak bisa dikembalikan.</p>' : "") + "</div>" +
      H.kakiDlg(sisa ? '<button class="tombol hantu" type="button" id="ly-f-lewati">Lewati</button>' : kelola && !urut ? '<button class="tombol bahaya" type="button" id="ly-f-hapus">' + H.ic("trash") + "Hapus</button>" : "", sisa ? "Simpan dan lanjut" : "Simpan") + "</form>");
    var form = el("ly-f"), simpan = form.querySelector("[data-simpan]");
    /* tombol pembukanya bisa sudah digambar ulang selama antrean, jadi fokus tidak kembali sendiri */
    var bingkai = form.closest("dialog");
    if (bingkai && !i) bingkai.addEventListener("close", function () {
      var f = document.activeElement, b = el("ly-urut") || el("ly-j-daftar");
      if (b && (f === document.body || bingkai.contains(f))) b.focus({ preventScroll: true });
    }, { once: true });
    function masihTerbuka() { var d = form.closest("dialog"); return document.body.contains(form) && (!d || d.open); }
    function selesai(fokusId) {
      if (masihTerbuka()) H.tutupDialog();
      var b = el("ly-u-" + fokusId) || el("ly-j-daftar");
      if (b) b.focus({ preventScroll: true });
    }
    function lanjut() {
      var j = i + 1, y = null;
      while (j < antrean.length && !(y = cari(antrean[j]))) j++;
      if (y) dialogUbah(y, antrean, j); else selesai(x.id);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (simpan.disabled) return;
      var kirim = { id: x.id }, ada = false, baru = { topik: el("ly-f-topik").value, hasil: el("ly-f-hasil").value, asal: el("ly-f-asal").value, catatan: rapiCatatan(el("ly-f-catatan").value) };
      Object.keys(baru).forEach(function (k) { if (baru[k] !== x[k]) { kirim[k] = baru[k]; ada = true; } });   /* hanya yang berubah, supaya tidak menimpa isian rekan */
      if (!ada) { if (sisa) lanjut(); else selesai(x.id); return; }
      var label = simpan.textContent;
      simpan.disabled = true; simpan.textContent = "Menyimpan…";
      ST.ubahan++;
      H.panggil("layananCatat", kirim).then(function () {
        var y = cari(x.id) || x;
        ST.ubahan++;
        Object.keys(baru).forEach(function (k) { if (kirim[k] !== undefined) y[k] = baru[k]; });
        ST.teks = "";                                             /* isi lokal sudah beda dengan bacaan server terakhir */
        gambar();
        var n = hitung(isiPeriode(ST.periode)).kurang;
        H.toast(urut && !n ? "Tersimpan. Semua layanan sudah lengkap" : "Catatan layanan tersimpan", "check");
        if (sisa && masihTerbuka()) lanjut(); else selesai(x.id);
      }, function (err) {
        simpan.disabled = false; simpan.textContent = label;
        var pesan = (err && err.message) || "Gagal menyimpan. Coba lagi.";
        if (masihTerbuka()) H.galatForm(form, pesan); else H.toast(pesan, "alert");
      });
    });
    var lewati = el("ly-f-lewati"), hapus = el("ly-f-hapus");
    if (lewati) lewati.addEventListener("click", lanjut);
    if (hapus) pasangHapus(hapus, form, x, masihTerbuka);
  }
  function pasangHapus(tombol, form, x, masihTerbuka) {
    var siap = false, asli = tombol.innerHTML;
    tombol.addEventListener("click", function () {
      var ket = el("ly-f-yakin");
      if (!siap) { siap = true; tombol.classList.add("yakin"); tombol.textContent = "Yakin hapus? Klik lagi"; ket.hidden = false; ket.parentNode.scrollTop = ket.parentNode.scrollHeight; return; }
      tombol.disabled = true; tombol.textContent = "Menghapus…";
      H.panggil("layananHapus", { id: x.id }).then(function (r) {
        ST.ubahan++; ST.teks = "";
        pakai(r); gambar();
        if (masihTerbuka()) H.tutupDialog();
        H.toast("Catatan layanan dihapus", "check");
        var j = el("ly-j-daftar"); if (j) j.focus({ preventScroll: true });
      }, function (err) {
        siap = false; tombol.disabled = false; tombol.classList.remove("yakin"); tombol.innerHTML = asli; ket.hidden = true;
        var pesan = (err && err.message) || "Gagal menghapus. Coba lagi.";
        if (masihTerbuka()) H.galatForm(form, pesan); else H.toast(pesan, "alert");
      });
    });
  }

  /* ---------------- unduh CSV ----------------
     Titik koma dan koma desimal untuk Excel Indonesia. Sel yang diawali = + - @ diberi petik supaya tidak dijalankan sebagai rumus. */
  function selCsv(v) {
    var s = String(v == null ? "" : v).replace(/\r\n?|\n/g, " ");
    if (/^[\s\u00a0]*[=+\-@]/.test(s) || /^\t/.test(s)) s = "'" + s;
    return /[";\n\t]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function unduh(nama, baris) {
    var teks = baris.map(function (b) { return b.map(selCsv).join(";"); }).join("\r\n") + "\r\n";
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + teks], { type: "text/csv;charset=utf-8" }));
    a.download = nama;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    H.toast("Berkas CSV diunduh", "check");
  }
  function csvRinci() {
    var b = [["No", "Tanggal", "Jam", "Petugas", "Loket", "Lama (menit)", "Jalur", "Topik", "Hasil", "Asal tamu", "Nilai (1-5)", "Catatan"]];
    isiPeriode(ST.periode).slice().reverse().forEach(function (x, i) {
      b.push([i + 1, x.mulai.slice(0, 10), x.mulai.slice(11, 16), x.petugas, x.loket, x.menit > 0 ? String(x.menit).replace(".", ",") : "", x.jalur, x.topik, x.hasil, x.asal, x.nilai || "", x.catatan]);
    });
    unduh("layanan-pst-" + ST.periode + "-daftar.csv", b);
  }
  function csvRekap() {
    var baris = isiPeriode(ST.periode), r = hitung(baris), b = [["Bagian", "Uraian", "Jumlah layanan", "Persen", "Rata-rata lama (menit)", "Rata-rata nilai (skala 5)", "Jumlah penilai"]];
    function rata(n) { return n == null ? "" : koma(n, 2); }
    b.push(["Semua", besar(namaPeriode(ST.periode)), r.n, "100,0", rata(r.rataMenit), rata(r.rataNilai), r.nilaiN]);
    susunRekap(baris, ST.periode).forEach(function (g) { g.daftar.forEach(function (d) { b.push([g.judul, d.nama, d.n, koma(d.n / r.n * 100), "", "", ""]); }); });
    perPetugas(baris).forEach(function (p) { b.push(["Petugas", p.nama, p.r.n, koma(p.r.n / r.n * 100), rata(p.r.rataMenit), rata(p.r.rataNilai), p.r.nilaiN]); });
    unduh("layanan-pst-" + ST.periode + "-rekap.csv", b);
  }

  /* ---------------- versi cetak ----------------
     Lembar disusun tepat sebelum mencetak, jadi Ctrl+P dari halaman ini pun memakainya. */
  function tabelCetak(judul, kepalaKol, baris, kelas) {
    return "<section" + (kelas ? ' class="' + kelas + '"' : "") + "><h2>" + judul + "</h2><table><thead><tr>" + kepalaKol.map(function (k, i) { var c = baris[0] && baris[0][i]; return (typeof c === "number" || (c && c.a != null) ? '<th class="a">' : "<th>") + k + "</th>"; }).join("") + "</tr></thead><tbody>" +
      baris.map(function (b) { return "<tr>" + b.map(function (s) { return typeof s === "number" ? '<td class="a">' + H.angka(s) + "</td>" : s && s.a != null ? '<td class="a">' + H.esc(s.a) + "</td>" : "<td>" + (s && s.h != null ? s.h : H.esc(s)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></section>";
  }
  function susunCetak() {
    var baris = isiPeriode(ST.periode), r = hitung(baris), d = new Date(), periode = namaPeriode(ST.periode), esc = H.esc;
    var ringkas = [
      ["Jumlah layanan", { a: H.angka(r.n) }],
      ["Rata-rata lama layanan", { a: r.rataMenit == null ? "belum ada" : koma(r.rataMenit) + " menit" }],
      ["Rata-rata nilai kepuasan (skala 1 sampai 5)", { a: r.rataNilai == null ? "belum ada" : koma(r.rataNilai, 2) }],
      ["Tamu yang memberi nilai", { a: H.angka(r.nilaiN) }],
      ["Layanan yang perlu tindak lanjut", { a: H.angka(r.tindak) }]
    ];
    if (r.tanpaTopik) ringkas.push(["Layanan yang topiknya belum dipilih", { a: H.angka(r.tanpaTopik) }]);
    return '<header><h1>Rekap Layanan PST Virtual Office, ' + esc(periode) + "</h1><p>" + esc(namaKantor()) + "</p></header>" +
      tabelCetak("Ringkasan", ["Uraian", "Nilai"], ringkas, "dua") +
      '<p class="ket">Nilai kepuasan diberikan tamu setelah dilayani. Nilai ini bukan Indeks Kepuasan Masyarakat (IKM) resmi, yang punya unsur dan cara hitung sendiri.</p>' +
      '<div class="kolom">' + susunRekap(baris, ST.periode).map(function (g) {
        return tabelCetak("Menurut " + g.judul.toLowerCase(), [g.judul, "Jumlah", "Persen"], g.daftar.map(function (x) { return [x.nama, x.n, { a: persen(x.n, r.n) }]; }), "tiga");
      }).join("") + "</div>" +
      tabelCetak("Menurut petugas", ["Petugas", "Jumlah", "Rata-rata lama", "Rata-rata nilai", "Penilai"], perPetugas(baris).map(function (p) {
        return [p.nama, p.r.n, { a: p.r.rataMenit == null ? "" : koma(p.r.rataMenit) + " menit" }, { a: p.r.rataNilai == null ? "" : koma(p.r.rataNilai, 2) }, p.r.nilaiN];
      }), "orang") +
      tabelCetak("Rincian layanan", ["No.", "Waktu", "Petugas", "Lama (menit)", "Jalur", "Topik", "Hasil", "Asal tamu", "Nilai"], baris.slice().reverse().map(function (x, i) {
        var t = urai(x.mulai);
        return [i + 1, { h: tglPendek(x.mulai) + (t.jam ? "<br>" + t.jam : "") }, x.petugas, { a: x.menit > 0 ? koma(x.menit) : "" }, besar(x.jalur), { h: esc(x.topik || "Belum dipilih") + (x.catatan ? "<small>" + esc(x.catatan) + "</small>" : "") }, x.hasil || "Belum dipilih", x.asal || "Belum tercatat", { a: x.nilai || "" }];
      }), "rinci") +
      '<div class="ttd"><div><p>Petugas PST,</p><p class="garis"></p><p>NIP</p></div><div><p>Tenggarong, <span></span></p><p>Mengetahui, atasan langsung</p><p class="garis"></p><p>NIP</p></div></div>' +
      '<p class="ket">Disusun dari PINTU Kukar pada ' + d.getDate() + " " + H.BULAN_P[d.getMonth()] + " " + d.getFullYear() + ". Nama tamu, kontak, dan isi percakapan tidak disimpan.</p>";
  }
  function halamanTerlihat() { return !!(akar && document.body.contains(akar) && akar.getClientRects().length && ST.baris && isiPeriode(ST.periode).length); }
  var judulAsli = "";
  function siapkanCetak() {
    var lembar = el("ly-cetak"), ada = halamanTerlihat();
    document.documentElement.classList.toggle("ly-cetak-siap", ada);
    if (!ada) { if (lembar) lembar.remove(); return; }
    if (!lembar) { lembar = document.createElement("div"); lembar.id = "ly-cetak"; lembar.className = "ly-cetak"; document.body.appendChild(lembar); }
    lembar.innerHTML = susunCetak();
    if (!judulAsli) { judulAsli = document.title; document.title = "Rekap Layanan PST Virtual Office " + ST.periode; }   /* jadi nama berkas PDF */
  }
  /* lembarnya sengaja tidak dihapus di sini: di iPhone "afterprint" datang sebelum pratinjau selesai dibuat */
  function seusaiCetak() { if (judulAsli) { document.title = judulAsli; judulAsli = ""; } }
  window.addEventListener("beforeprint", siapkanCetak);
  window.addEventListener("afterprint", seusaiCetak);
  window.addEventListener("hashchange", function () {
    if (/^#\/layanan/.test(location.hash)) return;
    ST.arg = null;
    var lembar = el("ly-cetak");
    if (lembar) { lembar.remove(); document.documentElement.classList.remove("ly-cetak-siap"); }
  });

  /* ---------------- aksi ---------------- */
  function klik(e) {
    var t = e.target.closest("[data-ly]");
    if (!t || !akar.contains(t)) return;
    var a = t.getAttribute("data-ly"), n = t.getAttribute("data-n");
    if (a === "ulang") { ST.galat = ""; gambar(); muat(); }
    else if (a === "segar") muat(true);
    else if (a === "periode") gantiPeriode(n);
    else if (a === "saring") gantiSaring(n);
    else if (a === "lihat") { gantiSaring(n); keDaftar(); }
    else if (a === "lagi") { ST.batas += LANGKAH; gambar(); }
    else if (a === "ubah") { var x = cari(t.getAttribute("data-id")); if (x) dialogUbah(x); }
    else if (a === "antrean") { var q = saringan(isiPeriode(ST.periode), "lengkapi").map(function (y) { return y.id; }); if (q.length) dialogUbah(cari(q[0]), q, 0); }
    else if (a === "csv-rekap") csvRekap();
    else if (a === "csv-rinci") csvRinci();
    else if (a === "cetak") { siapkanCetak(); window.print(); }
  }

  function tampil(v, host, arg) {
    H = host;
    var siapa = (H.saya && H.saya.id) || "";
    if (ST.siapa !== siapa) ST = awal(siapa);
    arg = String(arg || "");
    if (ST.arg !== arg) {                                         /* baru masuk atau ganti tautan, bukan sekadar digambar ulang */
      if (ST.arg === null) ST.galat = "";
      ST.arg = arg;
      ST.periode = /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(arg) ? arg : ST.periode && !arg ? ST.periode : bulanKini();
      ST.saring = arg === "lengkapi" || arg === "tindak" ? arg : "semua";
      ST.batas = LANGKAH;
    }
    if (!akar || !v.contains(akar)) {
      v.innerHTML = '<div class="ly" id="ly-akar">' + kepala() + '<div class="bungkus isi-halaman" id="ly-isi"></div></div>';
      akar = v.firstChild;
      akar.addEventListener("click", klik);
      akar.addEventListener("change", function (e) { if (e.target.id === "ly-periode") gantiPeriode(e.target.value); });
    }
    gambar();
    if (!ST.galat && (!ST.baris || Date.now() - ST.sejak > SEGAR)) muat();
  }

  window.PINTU_LAYANAN = { tampil: tampil };
})();
