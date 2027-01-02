/* =====================================================================
   PINTU Kukar — Pencarian Internal Terpadu
   BPS Kabupaten Kutai Kartanegara
   ---------------------------------------------------------------------
   Backend Google Apps Script. Dijalankan oleh Gmail kantor yang memiliki
   Google Drive berkas-berkas kantor.

   PEMASANGAN (sekali saja)
   1. Login ke Gmail kantor → buka script.google.com → Proyek baru.
      Hapus isi Kode.gs bawaan, tempel seluruh file ini, lalu Simpan.
   2. Di bilah atas pilih fungsi  pasang  → Jalankan → Tinjau izin →
      pilih Gmail kantor → centang SEMUA izin → Izinkan.
      Fungsi ini membuat spreadsheet database, folder sistem, jadwal
      otomatis, lalu mulai mendaftar semua berkas di Drive.
   3. Terapkan → Deployment baru → jenis: Aplikasi web.
      Jalankan sebagai: Saya · Yang memiliki akses: Siapa saja → Terapkan.
      Salin URL yang berakhiran /exec.
   4. Tempel URL itu di file assets/js/config.js (backend) di GitHub.
   5. Buka situs PINTU → buat akun admin pertama.

   MEMPERBARUI KODE
   Tempel versi baru → Simpan → Terapkan → Kelola deployment → ikon pensil
   → Versi: Versi baru → Terapkan. (Tanpa "Versi baru", situs tetap
   memakai kode lama.)

   KEAMANAN
   - Semua data (daftar berkas, kategori, label) hanya dikirim ke pegawai
     yang sudah masuk. Akun diperiksa di sini, bukan di browser.
   - Kata sandi tidak pernah disimpan: yang tersimpan hanya sidik (hash).
   - Folder sistem PINTU dan spreadsheet database tidak ikut dicari.
   ===================================================================== */

var VERSI = 2;
var RILIS = '20270104a';   /* penanda rilis Kode.gs, tampil di status publik /exec */
var NAMA_APLIKASI = 'PINTU Kukar';
var SITUS_URL = 'https://bpskukar.github.io/pintu-kukar/';
var BATAS_ITEM = 250000;          // pengaman: jumlah berkas maksimum yang didaftar
var LOG_MAKS = 60;                // paket perubahan yang disimpan untuk sinkron cepat
var LOG_MAKS_ITEM = 20000;        // di atas ini, perangkat pegawai mengunduh daftar penuh
var MENIT_PERBARUI = 15;          // jadwal pembaruan daftar berkas
var JAM_BANGUN_ULANG = 2;         // pendaftaran ulang penuh setiap malam
var HARI_SAMPAH = 30;
var ZONA = 'Asia/Makassar';        // WITA — Kutai Kartanegara

var KOLOM = {
  Akun: ['id', 'nama', 'peran', 'kode', 'aktif', 'dibuat', 'masuk'],
  Kategori: ['id', 'nama', 'singkat', 'ikon', 'warna', 'deskripsi', 'folder', 'tautan', 'urutan'],
  Label: ['id', 'nama', 'kata', 'label', 'catatan', 'oleh', 'diubah'],
  Pengaturan: ['kunci', 'nilai'],
  Riwayat: ['waktu', 'oleh', 'aksi', 'keterangan'],
  Sampah: ['sid', 'waktu', 'oleh', 'jenis', 'judul', 'isi'],
  Tim: ['id', 'nama', 'singkat', 'ketua', 'warna', 'urutan', 'aktif'],
  Rencana: ['id', 'tim', 'bulan', 'kegiatan', 'satuan', 'target', 'catatan', 'urutan', 'oleh', 'diubah'],
  Monev: ['id', 'rencana', 'tim', 'bulan', 'minggu', 'realisasi', 'kendala', 'status', 'oleh', 'diubah'],
  Bukti: ['id', 'evaluasi', 'butir', 'syarat', 'berkas', 'jenis', 'judul', 'url', 'catatan', 'oleh', 'diubah'],
  /* rekap layanan PST dari Virtual Office: tanpa nama tamu dan tanpa isi percakapan */
  Layanan: ['id', 'mulai', 'menit', 'jalur', 'loket', 'petugas', 'topik', 'hasil', 'asal', 'nilai', 'catatan', 'diubah'],
  /* latihan wawancara mitra: kelas dibuat pegawai, hasil dikirim dari PINTAR Kukar memakai kode kelas */
  Kelas: ['id', 'nama', 'modul', 'oleh', 'dibuat', 'aktif'],
  Latihan: ['id', 'waktu', 'kelas', 'nama', 'modul', 'skor', 'benar', 'jumlah', 'menit', 'lemah']
};
var PERAN = { pengguna: 1, pengelola: 2, admin: 3 };
var PENGATURAN_AWAL = {
  namaKantor: 'BPS Kabupaten Kutai Kartanegara',
  sertakanDibagikan: true,
  folderAbaikan: [],
  pintasan: [],
  suratTugas: { akar: '', tahun: {} },
  monevSheet: { id: '', tab: {} },
  persediaan: { id: '', setujuOtomatis: true },
  pegawaiGame: []   /* pegawai yang ditambah admin untuk game Adu Jurus, contoh isi: 'Pak Nama Lengkap' */
};
var FIELD_BERKAS = 'id,name,mimeType,parents,modifiedTime,createdTime,size,trashed,shortcutDetails(targetId,targetMimeType)';

/* =====================================================================
   PEMASANGAN & JADWAL
   ===================================================================== */
function pasang() {
  var t0 = Date.now();
  siapkanDb_();
  folderSistem_();
  ['jadwalPerbarui', 'jadwalMalam', 'lanjutkan'].forEach(hapusPemicu_);
  ScriptApp.newTrigger('jadwalPerbarui').timeBased().everyMinutes(MENIT_PERBARUI).create();
  ScriptApp.newTrigger('jadwalMalam').timeBased().everyDays(1).atHour(JAM_BANGUN_ULANG).inTimezone(ZONA).create();
  props_().setProperty('DIPASANG', String(Date.now()));
  props_().deleteProperty('SEDANG');
  var r = denganIndeks_(function () { return bangunPenuh_(230000 - (Date.now() - t0), true); }) || { selesai: false, n: 0 };
  if (!r.selesai) jadwalkanLanjutan_();
  pesan_(r.selesai
    ? NAMA_APLIKASI + ' siap. ' + r.jumlah + ' berkas & folder sudah terdaftar. Lanjutkan ke langkah Terapkan → Deployment baru.'
    : NAMA_APLIKASI + ' terpasang. Pendaftaran berkas masih berjalan (' + r.n + ' sejauh ini) dan akan dilanjutkan otomatis dalam beberapa menit. Sambil menunggu, lanjutkan ke langkah Terapkan → Deployment baru.');
}

/* Tiap 15 menit: lanjutkan pendaftaran penuh bila belum selesai, atau ambil perubahan terbaru. */
function jadwalPerbarui() {
  try {
    denganIndeks_(function () {
      if (props_().getProperty('BANGUN')) { var r = bangunPenuh_(270000, false); if (!r.selesai) jadwalkanLanjutan_(); return; }
      perbarui_(240000);
    });
  } catch (e) { catatGalat_(e); }
}

/* Setiap malam: daftar ulang semua berkas (membereskan hal yang terlewat oleh pembaruan cepat). */
function jadwalMalam() {
  try {
    denganIndeks_(function () { jagaBerkasSistem_(); var r = bangunPenuh_(270000, true); if (!r.selesai) jadwalkanLanjutan_(); });
  } catch (e) { catatGalat_(e); }
}

function lanjutkan() {
  hapusPemicu_('lanjutkan');
  try {
    denganIndeks_(function () {
      if (props_().getProperty('BANGUN')) { var r = bangunPenuh_(270000, false); if (!r.selesai) jadwalkanLanjutan_(); }
    });
  } catch (e) { catatGalat_(e); }
}

/* Hanya satu proses pendaftaran berkas yang boleh berjalan pada satu waktu. */
function denganIndeks_(fn) {
  var p = props_(), lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var s = +(p.getProperty('SEDANG') || 0);
    if (s && Date.now() - s < 420000) return null;
    p.setProperty('SEDANG', String(Date.now()));
  } finally { lock.releaseLock(); }
  try {
    var hasil = fn();
    var bendera = p.getProperty('PERLU_TERAPKAN');
    if (bendera && !p.getProperty('BANGUN')) {
      var st = bacaState_();
      if (st) terapkan_(st, 'Pengaturan cakupan diubah');
      if (p.getProperty('PERLU_TERAPKAN') === bendera) p.deleteProperty('PERLU_TERAPKAN');
    }
    return hasil;
  } finally { p.deleteProperty('SEDANG'); }
}

function jadwalkanLanjutan_() {
  var ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'lanjutkan'; });
  if (!ada) ScriptApp.newTrigger('lanjutkan').timeBased().after(60 * 1000).create();
}

function hapusPemicu_(nama) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === nama) ScriptApp.deleteTrigger(t); });
}

/* =====================================================================
   PINTU MASUK WEB
   ===================================================================== */
function doGet() {
  return json_(statusPublik_());
}

function doPost(e) {
  var b;
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, pesan: 'Permintaan tidak bisa dibaca.' }); }
  try {
    switch (b.aksi) {
      case 'status': return json_(statusPublik_());
      case 'buatAdmin': return json_(buatAdmin_(b));
      case 'masuk': return json_(masuk_(b));
      /* Virtual Office: tamu PINTAR Kukar memastikan lawan bicaranya pegawai. Hanya menjawab sah atau tidak. */
      case 'kotaPeriksa': return json_(kotaPeriksa_(b));
      /* tamu memberi nilai untuk layanan yang baru selesai; kodenya hanya diketahui tamu dan petugas itu */
      case 'layananNilai': return json_(layananNilai_(b));
      /* latihan wawancara di PINTAR Kukar, dengan kode kelas dari pegawai */
      case 'latihanKelas': return json_(latihanKelas_(b));
      case 'latihanSimpan': return json_(latihanSimpan_(b));
    }
    var u = autentikasi_(b);
    switch (b.aksi) {
      case 'data': return json_(dataAwal_(u));
      case 'indeks': return teksJson_(ambilIndeks_(+b.dari || 0));
      case 'cariIsi': return json_(cariIsi_(b.q));
      case 'gantiSandi': return json_(gantiSandi_(u, b));
      case 'perbarui': return json_(perbaruiDariWeb_(u));
      /* Monev kegiatan (Monev.gs) — halaman monev/cleaning-se2026.html */
      case 'monev':
        if (typeof monev_ !== 'function') throw new Error('Monev kegiatan belum terpasang: berkas Monev.gs tidak ada di proyek Apps Script ini.');
        return json_(monev_(u, b));
      case 'monevAtur':
        wajibPeran_(u, 'pengelola');
        if (typeof monevAtur_ !== 'function') throw new Error('Monev kegiatan belum terpasang: berkas Monev.gs tidak ada di proyek Apps Script ini.');
        return json_(denganKunci_(function () { return monevAtur_(u, b); }));
      /* Monev mingguan tim kerja (di berkas ini) */
      case 'monevTim': return json_(monevTimData_());
      case 'monevTimSiapkan': return json_(denganKunci_(function () { return monevTimSiapkan_(u); }));
      case 'monevFormat': return json_(denganKunci_(function () { return monevFormatTab_(u, b); }));
      /* Bukti dukung evaluasi: ZI, PEKPPP, SAKIP, PPID */
      case 'bukti': return json_(buktiData_());
      case 'buktiSimpan': return json_(denganKunci_(function () { return buktiSimpan_(u, b); }));
      case 'buktiPaket': return json_(denganKunci_(function () { return buktiPaket_(u, b); }));
      case 'buktiHapus': return json_(denganKunci_(function () { return buktiHapus_(u, b); }));
      /* Surat tugas: folder bulanan tempat TU mengunggah */
      /* game Adu Jurus: mempertemukan dua pemain lewat kode room */
      case 'duelNama': return json_({ ok: true, pegawai: bacaPengaturan_().pegawaiGame || [] });
      case 'kotaTiket': return json_(kotaTiket_(b));
      case 'hariIni': return json_(hariIni_(u));
      case 'layanan': return json_(layananData_());
      case 'layananCatat': return json_(denganKunci_(function () { return layananCatat_(u, b); }));
      case 'layananHapus': return json_(denganKunci_(function () { return layananHapus_(u, b); }));
      case 'latihan': return json_(latihanData_());
      case 'latihanKelasSimpan': return json_(denganKunci_(function () { return latihanKelasSimpan_(u, b); }));
      case 'latihanHapus': return json_(denganKunci_(function () { return latihanHapus_(u, b); }));
      case 'duelBuat': case 'duelMasuk': case 'duelJawab': case 'duelCek': return json_(duel_(u, b));
      case 'suratTugas': return json_(suratTugasData_(!!b.segar && peranCukup_(u, 'pengelola')));
      case 'suratTugasSumber': return json_(denganKunci_(function () { return suratTugasSumber_(u, b); }));
      case 'pencairan': return json_(pencairanData_(!!b.segar && peranCukup_(u, 'pengelola')));
      case 'pencairanSumber': return json_(denganKunci_(function () { return pencairanSumber_(u, b); }));
      case 'suratTugasSiapkan': return json_(denganKunci_(function () { return suratTugasSiapkan_(u, b); }));
      case 'suratTugasSimpan': return json_(denganKunci_(function () { return suratTugasSimpan_(u, b); }));
      case 'simpanRencana': return json_(denganKunci_(function () { return simpanRencana_(u, b); }));
      case 'siapkanRencana': return json_(denganKunci_(function () { return siapkanRencana_(u, b); }));
      case 'simpanRealisasi': return json_(denganKunci_(function () { return simpanRealisasi_(u, b); }));
      case 'simpanTim': return json_(denganKunci_(function () { return simpanTim_(u, b); }));
      case 'hapusTim': return json_(denganKunci_(function () { return hapusTim_(u, b); }));
      /* Persediaan: stok barang & pengambilan ATK (Persediaan.gs) */
      case 'persediaan':
      case 'persediaanAmbil':
      case 'persediaanAtur':
        if (typeof persediaanData_ !== 'function') throw new Error('Menu Persediaan belum terpasang: berkas Persediaan.gs tidak ada di proyek Apps Script ini.');
        if (b.aksi === 'persediaan') return json_(persediaanData_(!!b.segar));
        if (b.aksi === 'persediaanAmbil') return json_(denganKunci_(function () { return persediaanAmbil_(u, b); }));
        return json_(denganKunci_(function () { return persediaanAtur_(u, b); }));
    }
    wajibPeran_(u, 'pengelola');
    if (b.aksi === 'riwayat') return json_(bacaRiwayat_(u));
    if (/^(akun|simpanAkun|hapusAkun|simpanPengaturan|bangunUlang)$/.test(b.aksi)) wajibPeran_(u, 'admin');
    if (b.aksi === 'akun') return json_({ ok: true, akun: daftarAkun_() });
    if (b.aksi === 'bangunUlang') return json_(bangunDariWeb_(u));
    return json_(denganKunci_(function () {
      ubah_(b, u);
      return { ok: true, data: dataAwal_(u) };
    }));
  } catch (err) {
    var p = pesanGalat_(err);
    return json_({ ok: false, pesan: p, kode: err && err.kode ? err.kode : undefined });
  }
}

function statusPublik_() {
  var dbAda = !!props_().getProperty('DB_ID');
  var adaAkun = false;
  if (dbAda) { try { adaAkun = baca_('Akun').some(function (a) { return a.aktif; }); } catch (e) { adaAkun = false; } }
  return { ok: true, aplikasi: NAMA_APLIKASI, versi: VERSI, rilis: RILIS, terpasang: dbAda, adaAkun: adaAkun };
}

/* =====================================================================
   ROOM ADU JURUS (game)
   Hanya menitipkan data sambungan dua perangkat selama 10 menit di cache.
   Isi permainannya mengalir langsung antarperangkat, tidak lewat sini.
   ===================================================================== */
function duel_(u, b) {
  var c = CacheService.getScriptCache(), umur = 600, sdp = String(b.s || '');
  if ((b.aksi === 'duelBuat' || b.aksi === 'duelJawab') && (!/^v=0/.test(sdp) || sdp.length > 20000)) throw new Error('Data sambungan tidak lengkap. Coba lagi.');
  if (b.aksi === 'duelBuat') {
    var huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', kode = '';
    for (var n = 0; n < 20; n++) { kode = ''; for (var i = 0; i < 4; i++) kode += huruf.charAt(Math.floor(Math.random() * huruf.length)); if (!c.get('duel:' + kode)) break; }
    c.put('duel:' + kode, JSON.stringify({ o: u.id, nama: u.nama, s: sdp }), umur);
    c.put('duelh:' + kode, String(Date.now()), umur);   /* kapan pembuat room terakhir terlihat */
    return { ok: true, kode: kode };
  }
  kode = String(b.kode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  var r = c.get('duel:' + kode);
  if (!r) throw new Error('Room ' + kode + ' tidak ditemukan atau sudah ditutup. Cek lagi kodenya.');
  r = JSON.parse(r);
  if (b.aksi === 'duelMasuk') { if (c.get('duelj:' + kode)) throw new Error('Room ' + kode + ' sudah terisi.'); return { ok: true, nama: r.nama, s: r.s, sepi: Date.now() - (+c.get('duelh:' + kode) || 0) > 12000 }; }
  if (b.aksi === 'duelJawab') { if (c.get('duelj:' + kode)) throw new Error('Room ' + kode + ' sudah terisi.'); c.put('duelj:' + kode, JSON.stringify({ nama: u.nama, s: sdp }), umur); return { ok: true }; }
  if (r.o !== u.id) throw new Error('Room ini dibuat akun lain.');
  c.put('duelh:' + kode, String(Date.now()), umur);
  var j = c.get('duelj:' + kode);
  return j ? { ok: true, nama: JSON.parse(j).nama, s: JSON.parse(j).s } : { ok: true };
}

/* =====================================================================
   VIRTUAL OFFICE: TANDA PENGENAL PEGAWAI
   Pegawai yang sudah masuk meminta tanda untuk kunci umum perangkatnya
   (berlaku 12 jam). Tamu bisa memeriksa tanda itu tanpa akun, tetapi
   jawabannya hanya sah atau tidak: tanpa nama dan tanpa data apa pun.
   ===================================================================== */
function kotaRahasia_() {
  var p = props_(), r = p.getProperty('KOTA_RAHASIA');
  if (!r) { r = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('KOTA_RAHASIA', r); }
  return r;
}
function kotaTanda_(k, e, rahasia) { return hex_(Utilities.computeHmacSha256Signature('kota|' + k + '|' + e, rahasia)); }
function kotaKunciSah_(k) { return typeof k === 'string' && /^[A-Za-z0-9+\/]{87}=$/.test(k); }
function kotaTiket_(b) {
  if (!kotaKunciSah_(b.k)) throw new Error('Kunci perangkat tidak terbaca. Muat ulang halaman.');
  var e = Date.now() + 12 * 3600 * 1000;
  return { ok: true, e: e, m: kotaTanda_(b.k, e, kotaRahasia_()) };
}
function kotaPeriksa_(b) {
  var d = Array.isArray(b.d) ? b.d.slice(0, 12) : [], r = kotaRahasia_(), kini = Date.now();
  return { ok: true, h: d.map(function (q) { var e = q ? Number(q.e) : 0; return !!q && kotaKunciSah_(q.k) && e > kini && e < kini + 13 * 3600 * 1000 && /^[0-9a-f]{64}$/.test(String(q.m)) && kotaTanda_(q.k, e, r) === q.m; }) };
}

/* =====================================================================
   REKAP LAYANAN PST
   Petugas loket Virtual Office mencatat satu baris per layanan begitu
   percakapan selesai. Yang disimpan: waktu, lama, jalur, petugas, topik,
   hasil, kelompok asal tamu, dan nilai. Nama tamu, kontak, dan isi
   percakapan tidak pernah dikirim ke sini.
   ===================================================================== */
var LAYANAN_JALUR = ['suara', 'tulisan'];
var LAYANAN_TOPIK = ['Kependudukan', 'Kemiskinan dan sosial', 'Ketenagakerjaan', 'IPM', 'Ekonomi dan PDRB', 'Harga dan inflasi', 'Pertanian', 'Data kecamatan atau desa', 'Konsep dan metodologi', 'Rekomendasi statistik', 'Data mikro', 'Publikasi', 'Lainnya'];
var LAYANAN_HASIL = ['Terjawab', 'Perlu tindak lanjut', 'Dirujuk ke instansi lain'];
var LAYANAN_ASAL = ['Pelajar atau mahasiswa', 'Dosen atau peneliti', 'Instansi pemerintah', 'Swasta', 'Media', 'Umum'];
function layananId_(id) { id = String(id || ''); if (!/^[0-9a-f]{12}$/.test(id)) throw new Error('Kode layanan tidak terbaca.'); return id; }
function pilihan_(v, daftar) { v = String(v || '').trim(); return daftar.indexOf(v) > -1 ? v : ''; }
function rapiTeks_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s=+\-@]+/, '').slice(0, n).trim(); }
/* letak kolom menurut judul di lembar (orang bisa menggeser kolom); judul tidak lengkap: urutan baku */
function urutanKolom_(sh, nama) {
  var w = sh.getLastColumn(), h = w ? sh.getRange(1, 1, 1, w).getDisplayValues()[0] : [];
  return KOLOM[nama].every(function (k) { return h.indexOf(k) > -1; }) ? h : KOLOM[nama];
}
function cariBaris_(nama, id) {
  var sh = ss_().getSheetByName(nama), n = sh && id ? sh.getLastRow() - 1 : 0;
  if (n < 1) return 0;
  var k = sh.getRange(2, urutanKolom_(sh, nama).indexOf('id') + 1, n, 1).getDisplayValues();
  for (var i = n - 1; i >= 0; i--) if (String(k[i][0]) === id) return i + 2;
  return 0;
}
function isiBaris_(nama, baris, isi) {
  var sh = sheet_(nama), kol = urutanKolom_(sh, nama);
  Object.keys(isi).forEach(function (k) { var i = kol.indexOf(k); if (i > -1) sh.getRange(baris, i + 1).setNumberFormat('@').setValue(String(isi[k] == null ? '' : isi[k])); });
}
function layananData_() {
  return { ok: true, layanan: baca_('Layanan').slice(-4000), topik: LAYANAN_TOPIK, hasil: LAYANAN_HASIL, asal: LAYANAN_ASAL };
}
function layananCatat_(u, b) {
  var id = layananId_(b.id), baris = cariBaris_('Layanan', id), c = CacheService.getScriptCache(), isi = {};
  if (b.topik !== undefined) isi.topik = pilihan_(b.topik, LAYANAN_TOPIK);
  if (b.hasil !== undefined) isi.hasil = pilihan_(b.hasil, LAYANAN_HASIL);
  if (b.asal !== undefined && pilihan_(b.asal, LAYANAN_ASAL)) isi.asal = pilihan_(b.asal, LAYANAN_ASAL);
  if (b.catatan !== undefined) isi.catatan = rapiTeks_(b.catatan, 200);
  isi.diubah = sekarang_();
  if (baris && Number(b.menit) > 0) { isi.menit = Math.min(600, Math.round(Number(b.menit) * 10) / 10); if (pilihan_(b.jalur, LAYANAN_JALUR)) isi.jalur = pilihan_(b.jalur, LAYANAN_JALUR); }
  if (baris) { isiBaris_('Layanan', baris, isi); return { ok: true, id: id }; }
  var ms = Number(b.mulai), kini = Date.now(), n = null;
  if (!(ms > 0)) throw new Error('Catatan layanan itu sudah dihapus.');
  if (!(ms > kini - 24 * 3600 * 1000 && ms < kini + 300000)) ms = kini;
  isi.id = id;
  isi.mulai = Utilities.formatDate(new Date(ms), zona_(), 'yyyy-MM-dd HH:mm');
  isi.menit = Math.max(0, Math.min(600, Math.round((Number(b.menit) || 0) * 10) / 10));
  isi.jalur = pilihan_(b.jalur, LAYANAN_JALUR) || 'tulisan';
  isi.loket = Number(b.loket) === 2 ? '2' : '1';
  isi.petugas = rapiTeks_(b.petugas, 60) || u.nama || u.id;
  tambahBaris_('Layanan', [isi]);
  SpreadsheetApp.flush();   /* barisnya harus terlihat dulu, baru cari nilai yang sudah masuk; urutan ini yang membuat nilai tidak hilang */
  try { n = JSON.parse(c.get('nilai:' + id) || 'null'); } catch (e) { /* belum dinilai */ }
  if (n) isiBaris_('Layanan', cariBaris_('Layanan', id), n.a && !isi.asal ? { nilai: n.n, asal: n.a } : { nilai: n.n });
  return { ok: true, id: id };
}
function layananNilai_(b) {
  var id = layananId_(b.id), n = Number(b.nilai), a = pilihan_(b.asal, LAYANAN_ASAL), c = CacheService.getScriptCache();
  if (!(n >= 1 && n <= 5 && n === Math.floor(n))) throw new Error('Pilih nilai 1 sampai 5.');
  if (c.get('nilai:' + id)) return { ok: true };
  batasi_('nilai', 10);
  c.put('nilai:' + id, JSON.stringify({ n: n, a: a }), 3600);   /* 10 per menit x 60 menit = 600 butir, di bawah batas cache 1.000 */
  if (!cariBaris_('Layanan', id)) return { ok: true };          /* belum dicatat petugas: layananCatat_ yang memasangnya */
  try { return denganKunci_(function () {
    var baris = cariBaris_('Layanan', id);
    if (!baris) return { ok: true };
    var sh = sheet_('Layanan'), kol = urutanKolom_(sh, 'Layanan'), kini = sh.getRange(baris, 1, 1, kol.length).getDisplayValues()[0], isi = {};
    if (kini[kol.indexOf('id')] !== id) throw new Error('Server sedang sibuk. Coba lagi sebentar.');   /* barisnya baru saja bergeser */
    if (!kini[kol.indexOf('nilai')]) isi.nilai = n;
    if (a && !kini[kol.indexOf('asal')]) isi.asal = a;
    if (Object.keys(isi).length) isiBaris_('Layanan', baris, isi);
    return { ok: true };
  }, 10000); } catch (e) { c.remove('nilai:' + id); throw e; }   /* gagal menulis: tamu harus bisa mengirim lagi */
}
function layananHapus_(u, b) {
  wajibPeran_(u, 'pengelola');
  var id = layananId_(b.id), baris = cariBaris_('Layanan', id);
  if (!baris) throw new Error('Catatan layanan itu sudah tidak ada.');
  sheet_('Layanan').deleteRow(baris);
  catat_(u.nama, 'Hapus catatan layanan PST', id);
  return layananData_();
}

/* =====================================================================
   LATIHAN WAWANCARA MITRA
   Pegawai membuat kelas dan membagikan kodenya. Mitra berlatih di PINTAR
   Kukar tanpa akun; nama dan nilainya masuk ke tab Latihan.
   ===================================================================== */
var LATIHAN_MODUL = ['dasar', 'kerja', 'ruta', 'padi'];
function kodeKelas_() { var h = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', k = ''; for (var i = 0; i < 5; i++) k += h.charAt(Math.floor(Math.random() * h.length)); return k; }
function kelasCari_(kode) {
  kode = String(kode || '').trim().toUpperCase();
  if (!/^[A-Z2-9]{5}$/.test(kode)) throw new Error('Kode kelas terdiri dari 5 huruf atau angka.');
  /* seluruh daftar kelas disimpan di cache, jadi kode karangan tidak membuka spreadsheet */
  var d = cacheAmbilBesar_('kelasSemua'), k = null;
  if (!d) { d = baca_('Kelas').map(function (x) { return { id: x.id, nama: x.nama, modul: x.modul, aktif: x.aktif }; }); cacheTaruhBesar_('kelasSemua', d, 300); }
  d.forEach(function (x) { if (x.id === kode) k = x; });
  return k;
}
function latihanKelas_(b) {
  var k = kelasCari_(b.kode);
  if (!k || !k.aktif) throw new Error('Kode kelas tidak ditemukan atau kelasnya sudah ditutup. Tanyakan lagi ke pegawai BPS yang membagikannya.');
  return { ok: true, kode: k.id, nama: k.nama, modul: k.modul ? k.modul.split(',') : LATIHAN_MODUL };
}
function latihanSimpan_(b) {
  var k = kelasCari_(b.kode), kirim = /^[0-9a-f]{12}$/.test(String(b.id || '')) ? String(b.id) : '', nama = rapiTeks_(b.nama, 60), modul = pilihan_(b.modul, LATIHAN_MODUL), jml = Math.floor(Number(b.jumlah)), benar = Math.floor(Number(b.benar));
  if (!k || !k.aktif) throw new Error('Kelas ini sudah ditutup, jadi nilainya tidak tersimpan.');
  if (nama.length < 3) throw new Error('Tulis nama lengkapmu.');
  if (!modul || !(jml >= 4 && jml <= 40) || !(benar >= 0 && benar <= jml)) throw new Error('Hasil latihan tidak terbaca.');
  batasi_('latihan:' + k.id, 60);
  return denganKunci_(function () {
    if (cariBaris_('Latihan', kirim)) return { ok: true };   /* kiriman ulang dari HP yang jaringannya putus */
    var sh = sheet_('Latihan'), m = sh.getLastRow() - 1;
    if (m > 0 && sh.getRange(2, urutanKolom_(sh, 'Latihan').indexOf('kelas') + 1, m, 1).getDisplayValues().filter(function (x) { return x[0] === k.id; }).length >= 1500) throw new Error('Kelas ini sudah penuh. Minta kode kelas baru.');
    tambahBaris_('Latihan', [{ id: kirim || idBaru_(), waktu: sekarang_(), kelas: k.id, nama: nama, modul: modul, skor: Math.round(benar * 100 / jml), benar: benar, jumlah: jml,
      menit: Math.max(0, Math.min(240, Math.round((Number(b.menit) || 0) * 10) / 10)), lemah: (Array.isArray(b.lemah) ? b.lemah : []).map(function (x) { return rapiTeks_(x, 40).replace(/;/g, ','); }).filter(String).slice(0, 8).join('; ') }]);
    return { ok: true };
  }, 15000);
}
function latihanData_() { return { ok: true, kelas: baca_('Kelas'), hasil: baca_('Latihan').slice(-4000) }; }
function latihanKelasSimpan_(u, b) {
  var semua = baca_('Kelas'), id = String(b.id || ''), ada = null, c = CacheService.getScriptCache();
  semua.forEach(function (x) { if (x.id === id) ada = x; });
  if (id && !ada) throw new Error('Kelas itu sudah tidak ada.');
  if (ada) {
    if (ada.oleh !== u.id) wajibPeran_(u, 'pengelola');
    if (b.aktif !== undefined) ada.aktif = !!b.aktif;
    if (b.nama !== undefined) ada.nama = rapiTeks_(b.nama, 80) || ada.nama;
    isiBaris_('Kelas', cariBaris_('Kelas', id), { nama: ada.nama, aktif: ada.aktif ? 'TRUE' : 'FALSE' });
  } else {
    var nama = rapiTeks_(b.nama, 80), modul = (Array.isArray(b.modul) ? b.modul : []).filter(function (m) { return LATIHAN_MODUL.indexOf(m) > -1; });
    if (nama.length < 3) throw new Error('Beri nama kelas, misalnya Pelatihan Sakernas Februari 2027.');
    do { id = kodeKelas_(); } while (semua.some(function (x) { return x.id === id; }));
    tambahBaris_('Kelas', [{ id: id, nama: nama, modul: modul.join(','), oleh: u.id, dibuat: sekarang_(), aktif: 'TRUE' }]);
    catat_(u.nama, 'Buat kelas latihan', nama + ' (' + id + ')');
  }
  SpreadsheetApp.flush(); c.remove('kelasSemua|n');
  var d = latihanData_(); d.kode = id; return d;
}
function latihanHapus_(u, b) {
  wajibPeran_(u, 'pengelola');
  var ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map(function (x) { return String(x || ''); }).filter(String).slice(0, 200), n = 0;
  ids.forEach(function (id) { var baris = cariBaris_('Latihan', id); if (baris) { sheet_('Latihan').deleteRow(baris); SpreadsheetApp.flush(); n++; } });
  if (!n) throw new Error('Hasil latihan itu sudah tidak ada.');
  catat_(u.nama, 'Hapus hasil latihan', n + ' hasil');
  return latihanData_();
}

/* =====================================================================
   HARI INI: ringkasan urusan satu pegawai untuk beranda PINTU, sekali panggil
   ===================================================================== */
function namaInti_(s) { return String(s || '').split(',')[0].toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); }
/* nama yang sama persis didahulukan; kalau tidak ada, hanya bila tepat satu orang yang mirip dan minimal dua kata sama */
function cariNama_(a, daftar) {
  var sama = daftar.filter(function (p) { return namaInti_(p.nama) === a; });
  if (!sama.length) sama = daftar.filter(function (p) { var b = namaInti_(p.nama), pendek = a.length < b.length ? a : b, panjang = a.length < b.length ? b : a; return pendek.indexOf(' ') > 0 && panjang.indexOf(pendek + ' ') === 0; });
  return a && sama.length === 1 ? sama[0] : null;
}
function hariIni_(u) {
  var h = { ok: true, kini: Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd') }, a = namaInti_(u.nama);
  function coba(k, fn) { try { h[k] = fn(); } catch (e) { h[k] = null; catatGalat_(e); } }
  coba('perjadin', function () {
    var d = pencairanData_(false, true), saya = cariNama_(a, d.pegawai || []);
    if (d.sumber && d.sumber.galat) throw new Error('Rekap perjadin: ' + d.sumber.galat);
    return { ada: !!saya, belum: saya ? saya.belum.map(function (x) { return { mulai: x.mulai, selesai: x.selesai, ket: x.ket }; }) : [] };
  });
  coba('bukti', function () { var t = {}; baca_('Bukti').forEach(function (x) { t[x.evaluasi + '|' + x.butir + '|' + x.syarat] = 1; }); return Object.keys(t); });
  coba('monev', function () {
    var d = monevTimData_(); if (d.galat) throw new Error(d.galat);
    return d.tim.filter(function (t) { return t.aktif; }).map(function (t) {
      return { id: t.id, nama: t.nama, kegiatan: t.kegiatan.filter(function (k) { return k.deadline && !(k.target > 0 && k.realisasi >= k.target); }).map(function (k) { return { nama: k.nama, deadline: k.deadline, target: k.target, realisasi: k.realisasi }; }) };
    });
  });
  coba('layanan', function () {
    var bl = h.kini.slice(0, 7), d = baca_('Layanan').filter(function (x) { return x.mulai.slice(0, 7) === bl; });
    return { bulan: d.length, tindak: d.filter(function (x) { return x.hasil === 'Perlu tindak lanjut'; }).length, kosong: d.filter(function (x) { return !x.topik; }).length };
  });
  return h;
}

/* =====================================================================
   AKUN & MASUK
   Browser mengirim  t = PBKDF2(kata sandi, "pintu-kukar|" + id).
   Di sini hanya disimpan  kode = SHA-256("pintu|" + t).
   ===================================================================== */
function rapikanId_(id) { return String(id || '').trim().toLowerCase().slice(0, 80); }
function kodeDari_(t) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'pintu|' + String(t || ''), Utilities.Charset.UTF_8)); }
function tokenSah_(t) { return /^[0-9a-f]{64}$/.test(String(t || '')); }

function buatAdmin_(b) {
  return denganKunci_(function () {
    if (baca_('Akun').some(function (a) { return a.aktif; })) throw new Error('Akun admin sudah ada. Silakan masuk.');
    var id = rapikanId_(b.id), nama = String(b.nama || '').trim().slice(0, 80);
    if (!id || !nama) throw new Error('Isi nama dan email/ID.');
    if (!tokenSah_(b.t)) throw new Error('Kata sandi tidak terbaca. Muat ulang halaman lalu coba lagi.');
    tulis_('Akun', [{ id: id, nama: nama, peran: 'admin', kode: kodeDari_(b.t), aktif: true, dibuat: sekarang_(), masuk: sekarang_() }]);
    catat_(nama, 'Buat akun admin pertama', id);
    return { ok: true, saya: { id: id, nama: nama, peran: 'admin' } };
  });
}

/* Batas percobaan: 8 kali salah dalam 15 menit → dikunci. Berlaku untuk masuk
   maupun setiap permintaan bersesi, supaya tebakan sandi tidak bisa lewat jalur lain. */
function cekKunciGagal_(id) {
  if (+(CacheService.getScriptCache().get('gagal:' + id) || 0) >= 8) {
    var e = new Error('Terlalu banyak percobaan masuk. Coba lagi 15 menit lagi.');
    e.kode = 'kunci';
    throw e;
  }
}
function tambahGagal_(id) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { return; }
  try {
    var c = CacheService.getScriptCache(), k = 'gagal:' + id;
    c.put(k, String(+(c.get(k) || 0) + 1), 900);
  } finally { lock.releaseLock(); }
}

function masuk_(b) {
  var id = rapikanId_(b.id);
  cekKunciGagal_(id);
  var a = cariAkun_(id);
  if (!a || !a.aktif || !tokenSah_(b.t) || kodeDari_(b.t) !== a.kode) {
    tambahGagal_(id);
    throw new Error('Email/ID atau kata sandi salah.');
  }
  CacheService.getScriptCache().remove('gagal:' + id);
  try {
    denganKunci_(function () {
      var semua = baca_('Akun');
      semua.forEach(function (x) { if (x.id === id) x.masuk = sekarang_(); });
      tulis_('Akun', semua);
    });
  } catch (e) { /* tidak penting */ }
  return { ok: true, saya: { id: a.id, nama: a.nama, peran: a.peran } };
}

function cariAkun_(id) {
  var cache = CacheService.getScriptCache(), k = 'akun:' + id;
  var c = cache.get(k);
  if (c) { try { return JSON.parse(c); } catch (e) { /* baca ulang */ } }
  var a = null;
  baca_('Akun').forEach(function (x) { if (x.id === id) a = x; });
  if (a) cache.put(k, JSON.stringify(a), 300);
  return a;
}

/* Setiap permintaan membawa  sesi: { id, t }  (terpisah dari parameter aksi seperti id berkas). */
function autentikasi_(b) {
  var sesi = b.sesi || {};
  var id = rapikanId_(sesi.id);
  if (id) cekKunciGagal_(id);
  var a = id ? cariAkun_(id) : null;
  if (!a || !a.aktif || !tokenSah_(sesi.t) || kodeDari_(sesi.t) !== a.kode) {
    if (id) tambahGagal_(id);
    var e = new Error('Sesi berakhir atau kata sandi sudah diganti. Silakan masuk lagi.');
    e.kode = 'sesi';
    throw e;
  }
  return a;
}

function peranSah_(p) { return Object.prototype.hasOwnProperty.call(PERAN, p); }
function wajibPeran_(u, peran) {
  if (!peranSah_(u.peran) || PERAN[u.peran] < PERAN[peran]) {
    var e = new Error(peran === 'admin' ? 'Hanya admin yang boleh melakukan ini.' : 'Hanya pengelola yang boleh melakukan ini.');
    e.kode = 'peran';
    throw e;
  }
}

function gantiSandi_(u, b) {
  if (!tokenSah_(b.tBaru)) throw new Error('Kata sandi baru tidak terbaca.');
  return denganKunci_(function () {
    var semua = baca_('Akun');
    semua.forEach(function (x) { if (x.id === u.id) x.kode = kodeDari_(b.tBaru); });
    tulis_('Akun', semua);
    CacheService.getScriptCache().remove('akun:' + u.id);
    catat_(u.nama, 'Ganti kata sandi', u.id);
    return { ok: true };
  });
}

function daftarAkun_() {
  return baca_('Akun').map(function (a) { return { id: a.id, nama: a.nama, peran: a.peran, aktif: a.aktif, dibuat: a.dibuat, masuk: a.masuk }; });
}

/* =====================================================================
   DATA UNTUK SITUS
   ===================================================================== */
function dataAwal_(u) {
  var pg = bacaPengaturan_();
  var kategori = baca_('Kategori').map(function (k) {
    var t = [];
    try { t = JSON.parse(k.tautan || '[]'); } catch (e) { t = []; }
    return { id: k.id, nama: k.nama, singkat: k.singkat, ikon: k.ikon, warna: k.warna, deskripsi: k.deskripsi, folder: k.folder, tautan: t, urutan: +k.urutan || 0 };
  }).sort(function (a, b) { return a.urutan - b.urutan || a.nama.localeCompare(b.nama); });
  var label = baca_('Label').map(function (l) { return { id: l.id, nama: l.nama, kata: l.kata, label: l.label, catatan: l.catatan, oleh: l.oleh, diubah: l.diubah }; });
  var pengaturan = { namaKantor: pg.namaKantor, pintasan: pg.pintasan || [] };
  if (u.peran === 'admin') { pengaturan.sertakanDibagikan = pg.sertakanDibagikan !== false; pengaturan.folderAbaikan = pg.folderAbaikan || []; }
  return { ok: true, versi: VERSI, saya: { id: u.id, nama: u.nama, peran: u.peran }, kategori: kategori, label: label, pengaturan: pengaturan, info: infoIndeks_() };
}

function infoIndeks_() {
  var p = props_().getProperties();
  var bangun = null;
  if (p.BANGUN) { try { var s = JSON.parse(p.BANGUN); bangun = { n: s.n || 0, mulai: s.mulai }; } catch (e) { bangun = { n: 0 }; } }
  return {
    versi: +(p.VERSI_INDEKS || 0),
    jumlah: +(p.JUMLAH || 0),
    diubah: +(p.DIUBAH || 0),
    dicek: +(p.DICEK || 0),
    penuh: +(p.PENUH || 0),
    bangun: bangun,
    galat: p.GALAT || '',
    otomatis: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'jadwalPerbarui'; })
  };
}

/* Daftar berkas untuk browser: penuh, atau hanya perubahan sejak versi yang dimiliki browser. */
function ambilIndeks_(dari) {
  var versi = +(props_().getProperty('VERSI_INDEKS') || 0);
  if (!versi) return JSON.stringify({ ok: true, mode: 'kosong', versi: 0, info: infoIndeks_() });
  if (dari === versi) return JSON.stringify({ ok: true, mode: 'sama', versi: versi });
  if (dari > 0 && dari < versi) {
    var log = [];
    try { log = JSON.parse(bacaBerkas_('log') || '[]'); } catch (e) { log = []; }
    var perlu = log.filter(function (p) { return p.versi > dari; });
    if (perlu.length && perlu[0].versi === dari + 1 && perlu[perlu.length - 1].versi === versi) {
      var ubah = {}, hapus = {};
      perlu.forEach(function (p) {
        (p.hapus || []).forEach(function (k) { delete ubah[k]; hapus[k] = 1; });
        (p.ubah || []).forEach(function (it) { ubah[it[0]] = it; delete hapus[it[0]]; });
      });
      return JSON.stringify({ ok: true, mode: 'delta', dari: dari, versi: versi, ubah: Object.keys(ubah).map(function (k) { return ubah[k]; }), hapus: Object.keys(hapus) });
    }
  }
  var isi = bacaBerkas_('klien');
  if (!isi) return JSON.stringify({ ok: true, mode: 'kosong', versi: 0, info: infoIndeks_() });
  return '{"ok":true,"mode":"penuh",' + isi.slice(1);
}

/* Cari kata di dalam isi dokumen memakai pencarian Google Drive. */
function cariIsi_(q) {
  q = String(q || '').replace(/[\\']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (q.length < 2) return { ok: true, hasil: [] };
  var frasa = q.match(/^"(.+)"$/);
  var kata = frasa ? ['"' + frasa[1].replace(/"/g, '') + '"'] : q.replace(/"/g, '').split(' ').filter(function (w) { return w.length > 1; }).slice(0, 6);
  if (!kata.length) return { ok: true, hasil: [] };
  var syarat = kata.map(function (w) { return "fullText contains '" + w + "'"; }).join(' and ') + ' and trashed = false';
  var r = v3_('files', { q: syarat, corpora: 'user', spaces: 'drive', pageSize: 60, fields: 'files(' + FIELD_BERKAS + ')' });
  var klien = null;
  try { klien = JSON.parse(bacaBerkas_('klien') || 'null'); } catch (e) { klien = null; }
  var adaKunci = {}, nomorFolder = {};
  if (klien) klien.item.forEach(function (it) { adaKunci[it[0]] = it; if (it[5]) nomorFolder[it[0]] = it[5]; });
  var akar = props_().getProperty('AKAR') || '';
  var terlarang = idSistem_();
  (bacaPengaturan_().folderAbaikan || []).forEach(function (u) { var id = idDrive_(u); if (id) terlarang[id] = 1; });
  var hasil = [];
  (r.files || []).forEach(function (f) {
    if (adaKunci[f.id]) { hasil.push(adaKunci[f.id]); return; }
    if (terlarang[f.id] || (f.shortcutDetails && terlarang[f.shortcutDetails.targetId])) return;
    var induk = (f.parents || [])[0] || '';
    var nomor = induk === akar ? 1 : nomorFolder[induk];
    if (!nomor) return;   // di luar cakupan PINTU (mis. folder yang diabaikan)
    var k = kompak_(f);
    hasil.push(itemKlien_(f.id, k, nomor, 0));
  });
  return { ok: true, hasil: hasil };
}

/* =====================================================================
   PERUBAHAN DARI PENGELOLA / ADMIN
   ===================================================================== */
function ubah_(b, u) {
  var oleh = u.nama;
  switch (b.aksi) {
    case 'simpanKategori': {
      var k = rapikanKategori_(b.kategori || {});
      if (!k.nama) throw new Error('Nama kategori wajib diisi.');
      var semua = baca_('Kategori'), ada = false;
      semua = semua.map(function (x) { if (x.id === k.id) { ada = true; if (!b.kategori.urutan && x.urutan) k.urutan = x.urutan; return k; } return x; });
      if (!ada) { k.urutan = String(semua.length + 1); semua.push(k); }
      tulis_('Kategori', semua);
      catat_(oleh, ada ? 'Ubah kategori' : 'Tambah kategori', k.nama);
      return;
    }
    case 'hapusKategori': {
      var id = String(b.id || ''), dihapus = null;
      var sisa = baca_('Kategori').filter(function (x) { if (x.id === id) { dihapus = x; return false; } return true; });
      if (!dihapus) throw new Error('Kategori tidak ditemukan. Muat ulang halaman.');
      tulis_('Kategori', sisa);
      keSampah_(oleh, 'kategori', dihapus.nama, dihapus);
      catat_(oleh, 'Hapus kategori', dihapus.nama + ' (bisa dipulihkan ' + HARI_SAMPAH + ' hari)');
      return;
    }
    case 'urutKategori': {
      var urut = (b.urutan || []).map(String), peta = {};
      urut.forEach(function (id, i) { peta[id] = i + 1; });
      var daftar = baca_('Kategori');
      daftar.forEach(function (x) { if (peta[x.id]) x.urutan = String(peta[x.id]); });
      daftar.sort(function (a, c) { return (+a.urutan || 999) - (+c.urutan || 999); });
      tulis_('Kategori', daftar);
      catat_(oleh, 'Ubah urutan kategori', '');
      return;
    }
    case 'pulihkan': { pulihkan_(String(b.sid || ''), oleh); return; }
    case 'simpanLabel': {
      var l = {
        id: String(b.id || '').replace(/[^\w-]/g, '').slice(0, 80),
        nama: String(b.nama || '').slice(0, 200),
        kata: String(b.kata || '').replace(/\s+/g, ' ').trim().slice(0, 300),
        label: String(b.label || '').split(',').map(function (s) { return s.trim(); }).filter(String).slice(0, 8).join(', '),
        catatan: String(b.catatan || '').trim().slice(0, 300),
        oleh: oleh, diubah: sekarang_()
      };
      if (!l.id) throw new Error('Berkas tidak dikenali.');
      var daftarL = baca_('Label').filter(function (x) { return x.id !== l.id; });
      if (l.kata || l.label || l.catatan) daftarL.push(l);
      tulis_('Label', daftarL);
      catat_(oleh, l.kata || l.label || l.catatan ? 'Ubah label' : 'Hapus label', l.nama);
      return;
    }
    case 'simpanPintasan': {
      var pintas = rapikanTautan_(b.pintasan);
      setPengaturan_('pintasan', pintas);
      catat_(oleh, 'Ubah pintasan beranda', pintas.length + ' pintasan');
      return;
    }
    case 'simpanAkun': {
      var id2 = rapikanId_(b.akun && b.akun.id), baru = !!(b.akun && b.akun.baru);
      if (!id2) throw new Error('Email/ID wajib diisi.');
      var peran = peranSah_(b.akun.peran) ? b.akun.peran : 'pengguna';
      var akun = baca_('Akun'), lama = null;
      akun.forEach(function (x) { if (x.id === id2) lama = x; });
      if (baru && lama) throw new Error('Email/ID ' + id2 + ' sudah dipakai.');
      if (!baru && !lama) throw new Error('Akun tidak ditemukan.');
      if (baru && !tokenSah_(b.akun.t)) throw new Error('Isi kata sandi awal.');
      if (lama && lama.id === u.id && (peran !== 'admin' || b.akun.aktif === false)) throw new Error('Anda tidak bisa menurunkan peran atau menonaktifkan akun sendiri.');
      var obj = lama || { id: id2, dibuat: sekarang_(), masuk: '' };
      obj.nama = String(b.akun.nama || obj.nama || '').trim().slice(0, 80) || id2;
      obj.peran = peran;
      obj.aktif = b.akun.aktif !== false;
      if (tokenSah_(b.akun.t)) obj.kode = kodeDari_(b.akun.t);
      if (!lama) akun.push(obj);
      tulis_('Akun', akun);
      CacheService.getScriptCache().remove('akun:' + id2);
      catat_(oleh, baru ? 'Tambah akun' : (tokenSah_(b.akun.t) ? 'Atur ulang sandi akun' : 'Ubah akun'), obj.nama + ' (' + id2 + ', ' + peran + (obj.aktif ? '' : ', nonaktif') + ')');
      return;
    }
    case 'hapusAkun': {
      var id3 = rapikanId_(b.id);
      if (id3 === u.id) throw new Error('Anda tidak bisa menghapus akun sendiri.');
      var sisaA = baca_('Akun').filter(function (x) { return x.id !== id3; });
      tulis_('Akun', sisaA);
      CacheService.getScriptCache().remove('akun:' + id3);
      catat_(oleh, 'Hapus akun', id3);
      return;
    }
    case 'simpanPengaturan': {
      var pg = b.pengaturan || {};
      if (typeof pg.namaKantor === 'string') setPengaturan_('namaKantor', pg.namaKantor.trim().slice(0, 120) || PENGATURAN_AWAL.namaKantor);
      var ubahCakupan = false;
      if (typeof pg.sertakanDibagikan === 'boolean') { setPengaturan_('sertakanDibagikan', pg.sertakanDibagikan); ubahCakupan = true; }
      if (Array.isArray(pg.folderAbaikan)) {
        var fa = pg.folderAbaikan.map(function (x) { return String(x || '').trim(); }).filter(String).slice(0, 50);
        fa.forEach(function (x) { if (!idDrive_(x)) throw new Error('Baris "' + x.slice(0, 60) + '" bukan link folder Google Drive.'); });
        setPengaturan_('folderAbaikan', fa);
        ubahCakupan = true;
      }
      if (Array.isArray(pg.pegawaiGame)) {
        var pn = {}, dn = pg.pegawaiGame.map(function (x) { return String(x || '').replace(/[^A-Za-z.,' -]/g, '').replace(/\s+/g, ' ').trim().slice(0, 70); }).filter(function (x) { var k = x.toLowerCase(); if (!/^(pak|bu) .{3,}/i.test(x) || pn[k]) return false; pn[k] = 1; return true; }).slice(0, 40);
        setPengaturan_('pegawaiGame', dn);
        catat_(oleh, 'Ubah pegawai game', dn.length + ' nama tambahan');
        return;
      }
      catat_(oleh, 'Ubah pengaturan', [typeof pg.sertakanDibagikan === 'boolean' ? 'berkas dibagikan: ' + (pg.sertakanDibagikan ? 'ikut' : 'tidak ikut') : '', Array.isArray(pg.folderAbaikan) ? pg.folderAbaikan.length + ' folder diabaikan' : ''].filter(String).join(' · '));
      if (ubahCakupan) {
        var sedang = +(props_().getProperty('SEDANG') || 0);
        if (sedang && Date.now() - sedang < 420000) props_().setProperty('PERLU_TERAPKAN', String(Date.now()));
        else { var st = bacaState_(); if (st) terapkan_(st, 'Pengaturan cakupan diubah'); }
      }
      return;
    }
    default:
      throw new Error('Aksi tidak dikenal: ' + b.aksi + '. Pastikan Apps Script sudah versi terbaru.');
  }
}

function rapikanKategori_(k) {
  var id = String(k.id || '').replace(/[^\w-]/g, '').slice(0, 40) || ('k' + Utilities.getUuid().replace(/-/g, '').slice(0, 8));
  return {
    id: id,
    nama: String(k.nama || '').trim().slice(0, 60),
    singkat: String(k.singkat || '').trim().slice(0, 120),
    ikon: String(k.ikon || 'folder').replace(/[^\w-]/g, '').slice(0, 20),
    warna: /^#[0-9a-fA-F]{6}$/.test(String(k.warna || '')) ? k.warna : '#1C5AA3',
    deskripsi: String(k.deskripsi || '').trim().slice(0, 300),
    folder: /^https?:\/\//.test(String(k.folder || '')) ? String(k.folder).trim().slice(0, 300) : '',
    tautan: JSON.stringify(rapikanTautan_(k.tautan)),
    urutan: String(+k.urutan || '')
  };
}

function rapikanTautan_(daftar) {
  return (Array.isArray(daftar) ? daftar : []).map(function (t) {
    return { label: String(t && t.label || '').trim().slice(0, 80), url: String(t && t.url || '').trim().slice(0, 500), ket: String(t && t.ket || '').trim().slice(0, 160) };
  }).filter(function (t) { return t.label && /^https?:\/\//.test(t.url); }).slice(0, 40);
}

function keSampah_(oleh, jenis, judul, isi) {
  var batas = Date.now() - HARI_SAMPAH * 864e5;
  var daftar = baca_('Sampah').filter(function (s) { var w = parseWaktu_(s.waktu); return !w || w.getTime() > batas; });
  daftar.push({ sid: 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), waktu: sekarang_(), oleh: oleh, jenis: jenis, judul: judul, isi: JSON.stringify(isi) });
  tulis_('Sampah', daftar);
}

function pulihkan_(sid, oleh) {
  var s = null;
  var sisa = baca_('Sampah').filter(function (x) { if (x.sid === sid) { s = x; return false; } return true; });
  if (!s) throw new Error('Data di sampah tidak ditemukan (mungkin sudah lewat ' + HARI_SAMPAH + ' hari).');
  var isi = JSON.parse(s.isi || '{}');
  if (s.jenis === 'kategori') {
    var semua = baca_('Kategori');
    if (semua.some(function (x) { return x.id === isi.id; })) isi.id = isi.id + '-' + Utilities.getUuid().slice(0, 4);
    semua.push(isi);
    tulis_('Kategori', semua);
  }
  tulis_('Sampah', sisa);
  catat_(oleh, 'Pulihkan ' + s.jenis, s.judul);
}

function bacaRiwayat_(u) {
  var r = baca_('Riwayat');
  if (u.peran !== 'admin') r = r.map(function (x) { return /akun|sandi|pengaturan|admin/i.test(x.aksi) ? { waktu: x.waktu, oleh: x.oleh, aksi: x.aksi, keterangan: '' } : x; });
  var sampah = baca_('Sampah').map(function (s) { return { sid: s.sid, waktu: s.waktu, oleh: s.oleh, jenis: s.jenis, judul: s.judul }; });
  return { ok: true, riwayat: r.slice(-300).reverse(), sampah: sampah.reverse() };
}

function perbaruiDariWeb_(u) {
  var p = props_();
  if (!p.getProperty('BANGUN') && Date.now() - +(p.getProperty('DICEK') || 0) < 20000)
    return { ok: true, pesan: 'Daftar berkas baru saja diperbarui.', info: infoIndeks_() };
  var hasil = denganIndeks_(function () {
    if (p.getProperty('BANGUN')) {
      var r1 = bangunPenuh_(200000, false);
      if (!r1.selesai) jadwalkanLanjutan_();
      return r1.selesai ? 'Pendaftaran berkas selesai.' : 'Pendaftaran berkas masih berjalan (' + r1.n + ' sejauh ini).';
    }
    var r = perbarui_(200000);
    return r.berubah ? r.berubah + ' perubahan diambil dari Google Drive.' : 'Daftar berkas sudah terbaru.';
  });
  return { ok: true, pesan: hasil || 'Daftar berkas sedang diperbarui di latar belakang. Coba lagi sebentar lagi.', info: infoIndeks_() };
}

function bangunDariWeb_(u) {
  catat_(u.nama, 'Daftar ulang semua berkas', '');
  var hasil = denganIndeks_(function () {
    var r = bangunPenuh_(200000, true);
    if (!r.selesai) jadwalkanLanjutan_();
    return r.selesai ? 'Selesai: ' + r.jumlah + ' berkas & folder terdaftar.' : 'Berjalan: ' + r.n + ' berkas sejauh ini. Dilanjutkan otomatis di latar belakang.';
  });
  return { ok: true, pesan: hasil || 'Pendaftaran sedang berjalan di latar belakang.', info: infoIndeks_() };
}

/* =====================================================================
   PENDAFTARAN BERKAS (INDEKS)
   State di server (berkas "state"): { item: { kunci: [nama, jenis, induk(id), ubahMenit, buatMenit, kb, target] } }
   Untuk browser (berkas "klien"): item: [kunci, nama, jenis, nomorInduk, ubahMenit, nomorFolder, kb, buatMenit, target]
   nomorInduk 1 = Drive Saya, 2 = Dibagikan ke akun ini.
   ===================================================================== */
function kompak_(f) {
  var m = f.mimeType || '', target = '';
  if (m === 'application/vnd.google-apps.shortcut' && f.shortcutDetails) {
    target = f.shortcutDetails.targetId || '';
    m = f.shortcutDetails.targetMimeType || '';
  }
  return [
    String(f.name || '').slice(0, 300),
    jenisMime_(m, f.name || ''),
    (f.parents || [])[0] || '',
    Math.round((Date.parse(f.modifiedTime) || 0) / 60000),
    Math.round((Date.parse(f.createdTime) || 0) / 60000),
    Math.round((+f.size || 0) / 1024),
    target
  ];
}

function jenisMime_(m, nama) {
  if (m === 'application/vnd.google-apps.folder') return 'f';
  if (m === 'application/vnd.google-apps.document') return 'd';
  if (m === 'application/vnd.google-apps.spreadsheet') return 's';
  if (m === 'application/vnd.google-apps.presentation') return 'p';
  if (m === 'application/vnd.google-apps.form') return 'o';
  if (/^application\/vnd\.google-apps\./.test(m)) return 'g';
  if (m === 'application/pdf' || /\.pdf$/i.test(nama)) return 'a';
  if (/spreadsheetml|ms-excel|text\/csv|opendocument\.spreadsheet/.test(m) || /\.(xlsx?|xlsm|csv|ods)$/i.test(nama)) return 'x';
  if (/wordprocessingml|msword|opendocument\.text|rtf/.test(m) || /\.(docx?|odt|rtf)$/i.test(nama)) return 'w';
  if (/presentationml|ms-powerpoint|opendocument\.presentation/.test(m) || /\.(pptx?|odp)$/i.test(nama)) return 't';
  if (/^image\//.test(m)) return 'i';
  if (/^(video|audio)\//.test(m)) return 'v';
  if (/zip|rar|7z|x-tar|gzip/.test(m) || /\.(zip|rar|7z|gz)$/i.test(nama)) return 'z';
  if (/^text\//.test(m)) return 'c';
  return 'n';
}

function bangunPenuh_(batasMs, mulaiBaru) {
  var t0 = Date.now(), p = props_();
  var sesi = null;
  try { sesi = JSON.parse(p.getProperty('BANGUN') || 'null'); } catch (e) { sesi = null; }
  var kumpulan = {};
  if (!sesi || mulaiBaru) {
    sesi = { mulai: Date.now(), halaman: '', pt: v3_('changes/startPageToken', {}).startPageToken, n: 0 };
  } else if (sesi.n) {
    var sementara = bacaBerkas_('bangun');
    try { kumpulan = sementara ? JSON.parse(sementara) : null; } catch (e) { kumpulan = null; }
    if (!kumpulan) { kumpulan = {}; sesi.halaman = ''; sesi.n = 0; sesi.selesaiDaftar = false; }   // tak terbaca: daftar dari awal
  }
  p.setProperty('BANGUN', JSON.stringify(sesi));
  var sistem = idSistem_(), cadangan = 100000;   // sisakan ±100 detik untuk menyusun & menyimpan
  var berhenti = function () {
    simpanBerkas_('bangun', JSON.stringify(kumpulan));
    p.setProperty('BANGUN', JSON.stringify(sesi));
    return { selesai: false, n: sesi.n };
  };
  var halamanIni = 0;   // setiap jalankan dijamin maju minimal satu halaman
  while (!sesi.selesaiDaftar) {
    if (halamanIni > 0 && Date.now() - t0 > batasMs - cadangan) return berhenti();
    halamanIni++;
    var r = v3_('files', {
      q: 'trashed = false', corpora: 'user', spaces: 'drive', pageSize: 1000,
      fields: 'nextPageToken,files(' + FIELD_BERKAS + ')', pageToken: sesi.halaman || ''
    });
    (r.files || []).forEach(function (f) { if (!sistem[f.id] && !sistem[(f.parents || [])[0]]) kumpulan[f.id] = kompak_(f); });
    sesi.n = Object.keys(kumpulan).length;
    sesi.halaman = r.nextPageToken || '';
    if (!sesi.halaman || sesi.n >= BATAS_ITEM) sesi.selesaiDaftar = true;
  }
  if (halamanIni > 0 && Date.now() - t0 > batasMs - 60000) return berhenti();   // susun di jalankan berikutnya
  var st = bacaState_();
  if (!st && !berkasHilang_('state')) throw new Error('Daftar berkas lama tidak terbaca dari folder sistem. Coba lagi nanti.');
  st = st || { nomor: {}, nb: 3 };
  st.item = kumpulan;
  var hidup = {};
  Object.keys(st.nomor || {}).forEach(function (k) { if (kumpulan[k] && kumpulan[k][1] === 'f' && !kumpulan[k][6]) hidup[k] = st.nomor[k]; });
  st.nomor = hidup;
  st.nb = Math.max(st.nb || 3, 3);
  p.setProperty('PT', sesi.pt);
  p.setProperty('AKAR', DriveApp.getRootFolder().getId());
  var hasil = terapkan_(st, 'Pendaftaran penuh');
  p.deleteProperty('BANGUN');
  p.setProperty('PENUH', String(Date.now()));
  p.setProperty('DICEK', String(Date.now()));
  hapusBerkas_('bangun');
  return { selesai: true, n: sesi.n, jumlah: hasil.jumlah };
}

/* Ambil perubahan terbaru dari Google Drive (Changes API).
   Daftar lengkap baru dibuka bila memang ada perubahan, supaya pemeriksaan rutin tetap ringan. */
function perbarui_(batasMs) {
  var t0 = Date.now(), p = props_();
  var pt = p.getProperty('PT');
  if (!pt || !p.getProperty('F_state')) { var rb = bangunPenuh_(batasMs, true); if (!rb.selesai) jadwalkanLanjutan_(); return { berubah: rb.n }; }
  var perubahan = [], sistem = idSistem_();
  while (true) {
    var r = v3_('changes', {
      pageToken: pt, pageSize: 1000, includeRemoved: 'true', spaces: 'drive', restrictToMyDrive: 'false',
      fields: 'nextPageToken,newStartPageToken,changes(changeType,fileId,removed,file(' + FIELD_BERKAS + '))'
    });
    (r.changes || []).forEach(function (c) {
      if (c.changeType && c.changeType !== 'file') return;
      if (sistem[c.fileId] || (c.file && sistem[(c.file.parents || [])[0]])) return;   // berkas PINTU sendiri
      perubahan.push(c);
    });
    if (r.nextPageToken) { pt = r.nextPageToken; if (Date.now() - t0 > batasMs) break; continue; }
    pt = r.newStartPageToken || pt;
    break;
  }
  var berubah = 0;
  if (perubahan.length) {
    var st = bacaState_();
    if (!st) { var rb2 = bangunPenuh_(batasMs - (Date.now() - t0), true); if (!rb2.selesai) jadwalkanLanjutan_(); return { berubah: rb2.n }; }
    var hapusFolder = [];
    perubahan.forEach(function (c) {
      var k = c.fileId;
      if (c.removed || !c.file || c.file.trashed) {
        if (st.item[k]) { if (st.item[k][1] === 'f' && !st.item[k][6]) hapusFolder.push(k); delete st.item[k]; berubah++; }
      } else {
        var baru = kompak_(c.file);
        if (JSON.stringify(st.item[k]) !== JSON.stringify(baru)) { st.item[k] = baru; berubah++; }
      }
    });
    if (hapusFolder.length) hapusTurunan_(st, hapusFolder);
    if (berubah) terapkan_(st, 'Pembaruan');
  }
  p.setProperty('PT', pt);
  p.setProperty('DICEK', String(Date.now()));
  return { berubah: berubah };
}

/* Folder yang dihapus: buang juga semua isinya. */
function hapusTurunan_(st, akarHapus) {
  var anak = {};
  Object.keys(st.item).forEach(function (k) { var pa = st.item[k][2]; (anak[pa] = anak[pa] || []).push(k); });
  var antre = akarHapus.slice();
  while (antre.length) {
    var f = antre.pop();
    (anak[f] || []).forEach(function (k) {
      if (!st.item[k]) return;
      if (st.item[k][1] === 'f' && !st.item[k][6]) antre.push(k);
      delete st.item[k];
    });
  }
}

/* Susun daftar untuk browser dari state, bandingkan dengan versi sebelumnya, simpan. */
function terapkan_(st, alasan) {
  var p = props_(), pg = bacaPengaturan_();
  var akar = p.getProperty('AKAR') || '';
  var abaikan = {};
  (pg.folderAbaikan || []).forEach(function (u) { var id = idDrive_(u) || String(u || '').trim(); if (id) abaikan[id] = 1; });
  ['FOLDER_SISTEM', 'DB_ID'].forEach(function (k) { var v = p.getProperty(k); if (v) abaikan[v] = 1; });
  var item = st.item, memo = {};
  function isFolderAsli(k) { return item[k] && item[k][1] === 'f' && !item[k][6]; }
  function cakupan(induk, dalam) {
    if (!induk) return 2;
    if (induk === akar) return 1;
    if (abaikan[induk]) return 0;
    if (memo[induk] !== undefined) return memo[induk];
    if (!isFolderAsli(induk) || dalam > 80) { memo[induk] = 2; return 2; }
    memo[induk] = 0;   // pengaman siklus
    memo[induk] = cakupan(item[induk][2], dalam + 1);
    return memo[induk];
  }
  st.nomor = st.nomor || {};
  st.nb = Math.max(st.nb || 3, 3);
  var keluar = [];
  Object.keys(item).forEach(function (k) {
    if (abaikan[k]) return;
    var it = item[k];
    if (it[6] && abaikan[it[6]]) return;
    var c = cakupan(it[2], 0);
    if (c === 0) return;
    if (c === 2 && pg.sertakanDibagikan === false) return;
    var nomor = 0;
    if (isFolderAsli(k)) { nomor = st.nomor[k] || (st.nomor[k] = st.nb++); }
    var induk = it[2] === akar ? 1 : (isFolderAsli(it[2]) && cakupan(it[2], 0) !== 0 ? 0 : 2);
    keluar.push([k, it, nomor, induk]);
  });
  var baris = keluar.map(function (x) {
    var nomorInduk = x[3] || st.nomor[x[1][2]] || 2;
    return itemKlien_(x[0], x[1], nomorInduk, x[2]);
  });

  // bandingkan dengan daftar lama untuk sinkron cepat
  var lama = {}, versiKlien = 0;
  try { var kl = JSON.parse(bacaBerkas_('klien') || 'null'); if (kl) { versiKlien = +kl.versi || 0; kl.item.forEach(function (it) { lama[it[0]] = JSON.stringify(it); }); } } catch (e) { lama = {}; }
  var ubah = [], hapus = [], ada = {};
  baris.forEach(function (it) { ada[it[0]] = 1; if (lama[it[0]] !== JSON.stringify(it)) ubah.push(it); });
  Object.keys(lama).forEach(function (k) { if (!ada[k]) hapus.push(k); });
  var versiTercatat = +(p.getProperty('VERSI_INDEKS') || 0);
  var putus = !!versiKlien && versiKlien !== versiTercatat;   // proses sebelumnya terhenti di tengah penyimpanan
  var versi = Math.max(versiTercatat, versiKlien);
  if (!ubah.length && !hapus.length && versi && !putus) {
    simpanBerkas_('state', JSON.stringify(st));
    return { jumlah: baris.length, berubah: 0 };
  }
  versi += 1;
  var sekarang = Date.now();
  var klien = { v: 1, versi: versi, diubah: sekarang, akar: [[1, 'Drive Saya'], [2, 'Dibagikan ke akun ini']], item: baris };
  simpanBerkas_('state', JSON.stringify(st));
  simpanBerkas_('klien', JSON.stringify(klien));
  var log = [];
  try { log = JSON.parse(bacaBerkas_('log') || '[]'); } catch (e) { log = []; }
  if (putus || ubah.length + hapus.length > LOG_MAKS_ITEM || !Object.keys(lama).length) log = [];
  else log.push({ versi: versi, waktu: sekarang, ubah: ubah, hapus: hapus });
  var total = 0;
  for (var i = log.length - 1; i >= 0; i--) { total += log[i].ubah.length + log[i].hapus.length; if (total > LOG_MAKS_ITEM || log.length - i > LOG_MAKS) { log = log.slice(i + 1); break; } }
  simpanBerkas_('log', JSON.stringify(log));
  p.setProperties({ VERSI_INDEKS: String(versi), JUMLAH: String(baris.length), DIUBAH: String(sekarang), GALAT: '' });
  console.log(alasan + ': versi ' + versi + ', ' + baris.length + ' item, ' + ubah.length + ' diubah, ' + hapus.length + ' dihapus');
  return { jumlah: baris.length, berubah: ubah.length + hapus.length };
}

function itemKlien_(k, it, nomorInduk, nomor) {
  var a = [k, it[0], it[1], nomorInduk, it[3], nomor, it[5], it[4]];
  if (it[6]) a.push(it[6]);
  return a;
}

/* Berkas milik PINTU sendiri (folder sistem, database, berkas indeks) tidak didaftar. */
function idSistem_() {
  var p = props_().getProperties(), o = {};
  Object.keys(p).forEach(function (k) { if (/^(FOLDER_SISTEM|DB_ID|F_\w+)$/.test(k) && p[k]) o[p[k]] = 1; });
  return o;
}

function bacaState_() {
  try { var s = bacaBerkas_('state'); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}

/* ---------------- Google Drive API v3 lewat UrlFetch ---------------- */
function v3_(jalur, param) {
  var qs = Object.keys(param).filter(function (k) { return param[k] !== undefined && param[k] !== ''; })
    .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(param[k]); }).join('&');
  var url = 'https://www.googleapis.com/drive/v3/' + jalur + (qs ? '?' + qs : '');
  var r = null;
  for (var coba = 0; coba < 3; coba++) {
    r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    var kode = r.getResponseCode();
    if (kode === 200) return JSON.parse(r.getContentText());
    var batasLaju = kode === 403 && /rateLimitExceeded|userRateLimitExceeded/.test(r.getContentText());
    if (kode !== 429 && kode < 500 && !batasLaju) break;
    Utilities.sleep(1500 * (coba + 1));
  }
  throw new Error('Google Drive menolak permintaan (' + r.getResponseCode() + '): ' + String(r.getContentText()).slice(0, 180));
}

/* ---------------- berkas sistem (dikompres gzip) ---------------- */
function folderSistem_() {
  var p = props_(), id = p.getProperty('FOLDER_SISTEM');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* buat baru */ } }
  var baru = DriveApp.createFolder('PINTU Kukar – Sistem (jangan dihapus)');
  baru.setDescription('Berisi database dan daftar berkas untuk PINTU Kukar. Jangan dihapus atau dipindah.');
  p.setProperty('FOLDER_SISTEM', baru.getId());
  return baru;
}

function simpanBerkas_(nama, teks) {
  var p = props_(), kunci = 'F_' + nama, id = p.getProperty(kunci);
  var gz = Utilities.gzip(Utilities.newBlob(teks, 'application/json', nama + '.json'), nama + '.json.gz');
  if (id) {
    try {
      var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files/' + id + '?uploadType=media', {
        method: 'patch', contentType: 'application/gzip', payload: gz.getBytes(),
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
      });
      if (r.getResponseCode() === 200) return;
    } catch (e) { /* buat baru */ }
  }
  var f = folderSistem_().createFile(gz);
  p.setProperty(kunci, f.getId());
}

function bacaBerkas_(nama) {
  var id = props_().getProperty('F_' + nama);
  if (!id) return null;
  try {
    var b = DriveApp.getFileById(id).getBlob();
    b.setContentType('application/x-gzip');
    return Utilities.ungzip(b).getDataAsString('UTF-8');
  } catch (e) { return null; }
}

function hapusBerkas_(nama) {
  var p = props_(), id = p.getProperty('F_' + nama);
  if (!id) return;
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* abaikan */ }
  p.deleteProperty('F_' + nama);
}

/* =====================================================================
   SPREADSHEET DATABASE
   ===================================================================== */
function siapkanDb_() {
  var p = props_(), id = p.getProperty('DB_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('PINTU Kukar – Database');
    p.setProperty('DB_ID', ss.getId());
    try { DriveApp.getFileById(ss.getId()).moveTo(folderSistem_()); } catch (e) { /* biarkan di Drive Saya */ }
  }
  Object.keys(KOLOM).forEach(function (n) { sheet_(n, ss); });
  ss.getSheets().forEach(function (sh) { if (!KOLOM[sh.getName()] && ss.getSheets().length > 1 && sh.getLastRow() === 0) { try { ss.deleteSheet(sh); } catch (e) { /* abaikan */ } } });
  var pg = baca_('Pengaturan'), ada = {};
  pg.forEach(function (r) { ada[r.kunci] = 1; });
  Object.keys(PENGATURAN_AWAL).forEach(function (k) { if (!ada[k]) pg.push({ kunci: k, nilai: JSON.stringify(PENGATURAN_AWAL[k]) }); });
  tulis_('Pengaturan', pg);
  return ss;
}

function ss_() {
  var id = props_().getProperty('DB_ID');
  if (!id) { var e = new Error('PINTU belum dipasang. Jalankan fungsi pasang di editor Apps Script.'); e.kode = 'belum'; throw e; }
  return SpreadsheetApp.openById(id);
}

function sheet_(nama, ss) {
  ss = ss || ss_();
  var sh = ss.getSheetByName(nama);
  if (!sh) {
    sh = ss.insertSheet(nama);
    var kol = KOLOM[nama];
    if (sh.getMaxColumns() < kol.length) sh.insertColumnsAfter(sh.getMaxColumns(), kol.length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, kol.length).setValues([kol]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), kol.length).setNumberFormat('@');
  }
  return sh;
}

function baca_(nama) {
  var sh = ss_().getSheetByName(nama), kol = KOLOM[nama];
  if (!sh) return [];   /* tab hanya dibuat saat menulis, di dalam kunci */
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var header = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  var nilai = sh.getRange(2, 1, n, header.length).getValues();
  return nilai.map(function (baris) {
    var o = {};
    kol.forEach(function (k) {
      var i = header.indexOf(k), v = i > -1 ? baris[i] : '';
      if (k === 'aktif') o[k] = v === true || /^(true|ya|y|1|x)$/i.test(String(v).trim());
      else o[k] = v instanceof Date ? Utilities.formatDate(v, zona_(), 'yyyy-MM-dd HH:mm') : String(v == null ? '' : v).trim();
    });
    return o;
  }).filter(function (o) {
    if (nama === 'Riwayat' || nama === 'Pengaturan') return !!(o.waktu || o.kunci);
    if (nama === 'Sampah') return !!o.sid;
    return !!o.id;
  });
}

function tulis_(nama, daftar) {
  var sh = sheet_(nama), kol = KOLOM[nama];
  var lebar = Math.max(sh.getLastColumn(), kol.length);
  if (sh.getMaxColumns() < kol.length) sh.insertColumnsAfter(sh.getMaxColumns(), kol.length - sh.getMaxColumns());
  var lama = Math.max(sh.getLastRow() - 1, 0);
  if (lama > 0) sh.getRange(2, 1, lama, lebar).clearContent();
  sh.getRange(1, 1, 1, kol.length).setValues([kol]);
  if (!daftar.length) return;
  var perlu = daftar.length + 1;
  if (sh.getMaxRows() < perlu) sh.insertRowsAfter(sh.getMaxRows(), perlu - sh.getMaxRows());
  var rng = sh.getRange(2, 1, daftar.length, kol.length);
  rng.setNumberFormat('@');
  rng.setValues(daftar.map(function (o) {
    return kol.map(function (k) { var v = o[k]; if (k === 'aktif') return v ? 'TRUE' : 'FALSE'; return v == null ? '' : String(v); });
  }));
}

function tambahBaris_(nama, daftar) {
  if (!daftar.length) return;
  var sh = sheet_(nama), kol = urutanKolom_(sh, nama);
  var awal = sh.getLastRow() + 1, perlu = awal + daftar.length - 1;
  if (sh.getMaxRows() < perlu) sh.insertRowsAfter(sh.getMaxRows(), perlu - sh.getMaxRows());
  var rng = sh.getRange(awal, 1, daftar.length, kol.length);
  rng.setNumberFormat('@');
  rng.setValues(daftar.map(function (o) { return kol.map(function (k) { return o[k] == null ? '' : String(o[k]); }); }));
}

function bacaPengaturan_() {
  var hasil = {};
  Object.keys(PENGATURAN_AWAL).forEach(function (k) { hasil[k] = PENGATURAN_AWAL[k]; });
  try {
    baca_('Pengaturan').forEach(function (r) { try { hasil[r.kunci] = JSON.parse(r.nilai); } catch (e) { hasil[r.kunci] = r.nilai; } });
  } catch (e) { /* database belum ada */ }
  return hasil;
}

function setPengaturan_(kunci, nilai) {
  var daftar = baca_('Pengaturan').filter(function (r) { return r.kunci !== kunci; });
  daftar.push({ kunci: kunci, nilai: JSON.stringify(nilai) });
  tulis_('Pengaturan', daftar);
}

function catat_(oleh, aksi, ket) {
  try { tambahBaris_('Riwayat', [{ waktu: sekarang_(), oleh: oleh, aksi: aksi, keterangan: String(ket || '').slice(0, 500) }]); } catch (e) { /* abaikan */ }
}

function catatGalat_(e) {
  var t = String(e && e.message || e).slice(0, 300);
  console.error(t);
  try { props_().setProperty('GALAT', sekarang_() + ' · ' + t); } catch (x) { /* abaikan */ }
}

/* =====================================================================
   SURAT TUGAS — folder bulanan
   TU mengunggah surat tugas & SPD ke folder bulan berjalan; pegawai
   membuka folder itu dari PINTU lalu mencetak sendiri.
   Pengaturan berbagi folder tidak diubah dari sini — admin mengaturnya
   sendiri di Google Drive sesuai kebijakan kantor.
   ===================================================================== */
var ST_NAMA_AKAR = 'Surat Tugas BPS Kukar';
var ST_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var ST_TAHUN = [2026, 2027];
/* Folder induk "Surat Tugas" milik TU. Isinya subfolder per bulan (September, Oktober, …),
   di dalamnya subfolder per kegiatan. PINTU membacanya sendiri, jadi folder bulan baru
   yang dibuat TU (mis. "Desember") langsung muncul tanpa perlu diatur. */
var ST_SUMBER_AWAL = '1xhocdUcL_eebt7qSEdou7oYU8U2cjAzz';
var ST_SINGKAT = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, agt: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
var ST_CACHE_DETIK = 600;
var ST_ISI_MAKS_BULAN = 6;   /* isi (jumlah & daftar kegiatan) dibaca untuk 6 bulan terbaru */

function peranCukup_(u, peran) { try { wajibPeran_(u, peran); return true; } catch (e) { return false; } }

function stIdSumber_(st) {
  if (st && typeof st.sumber === 'string') return st.sumber;   /* '' = sengaja dimatikan */
  return ST_SUMBER_AWAL;
}

function stBulanDariNama_(nama) {
  var t = ' ' + String(nama || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (var i = 0; i < 12; i++) if (t.indexOf(' ' + ST_BULAN[i].toLowerCase() + ' ') > -1) return i + 1;
  /* singkatan harus berdiri sendiri, supaya "Desa Cantik" tidak terbaca Desember */
  var m = t.match(/ (jan|feb|mar|apr|mei|may|jun|jul|agu|agt|ags|aug|sep|sept|okt|oct|nov|des|dec) /);
  if (!m) return 0;
  return ST_SINGKAT[m[1].slice(0, 3)] || 0;
}

/* Tahun folder bulan: dari nama kalau ada (mis. "Desember 2026"); kalau tidak,
   tahun yang bulannya paling dekat dengan tanggal folder itu dibuat. */
function stTahunDari_(nama, bl, dibuat) {
  var m = String(nama || '').match(/(^|\D)(20\d\d)(\D|$)/);
  if (m) return +m[2];
  var c = dibuat instanceof Date ? dibuat : new Date(), cy = c.getFullYear(), terbaik = cy, jarak = Infinity;
  [cy - 1, cy, cy + 1].forEach(function (y) {
    var d = Math.abs(new Date(y, bl - 1, 15).getTime() - c.getTime());
    if (d < jarak) { jarak = d; terbaik = y; }
  });
  return terbaik;
}

function stPindai_(idSumber) {
  var akar = DriveApp.getFolderById(idSumber);
  var hasil = { id: idSumber, nama: akar.getName(), bulan: {} };
  function catat(f, th, bl) {
    var kunci = th + '-' + bl, lama = hasil.bulan[kunci], dibuat = f.getDateCreated().getTime();
    if (lama && lama.dibuat >= dibuat) return;    /* dua folder untuk bulan yang sama: pakai yang terbaru */
    hasil.bulan[kunci] = { id: f.getId(), nama: String(f.getName()).trim(), th: th, bl: bl, dibuat: dibuat };
  }
  var it = akar.getFolders();
  while (it.hasNext()) {
    var f = it.next(), nama = String(f.getName());
    var mTh = nama.match(/^\s*(20\d\d)\s*$/);
    if (mTh) {                                      /* struktur Surat Tugas/2027/Januari juga dikenali */
      var it2 = f.getFolders();
      while (it2.hasNext()) { var g = it2.next(), b2 = stBulanDariNama_(g.getName()); if (b2) catat(g, +mTh[1], b2); }
      continue;
    }
    var bl = stBulanDariNama_(nama);
    if (bl) catat(f, stTahunDari_(nama, bl, f.getDateCreated()), bl);
  }
  var kunciUrut = Object.keys(hasil.bulan).sort(function (a, b) {
    var x = a.split('-'), y = b.split('-');
    return (+y[0] * 12 + +y[1]) - (+x[0] * 12 + +x[1]);
  });
  kunciUrut.slice(0, ST_ISI_MAKS_BULAN).forEach(function (k) {
    var b = hasil.bulan[k], fb = DriveApp.getFolderById(b.id), sub = [], nBerkas = 0;
    var it3 = fb.getFolders();
    while (it3.hasNext() && sub.length < 300) { var x = it3.next(); sub.push({ id: x.getId(), nama: String(x.getName()).trim().slice(0, 90), t: x.getDateCreated().getTime() }); }
    var itF = fb.getFiles();
    while (itF.hasNext() && nBerkas < 500) { itF.next(); nBerkas++; }
    sub.sort(function (p, q) { return q.t - p.t; });
    b.jmlFolder = sub.length;
    b.jmlBerkas = nBerkas;
    b.terbaru = sub.slice(0, 10).map(function (x) { return { id: x.id, nama: x.nama }; });
    b.semua = sub.map(function (x) { return { id: x.id, nama: x.nama, t: x.t }; });
  });
  hasil.diperiksa = sekarang_();
  return hasil;
}

/* Hasil pindai disimpan 10 menit. Kalau Drive sedang gagal, pakai hasil terakhir yang berhasil. */
function stSumberData_(st, segar) {
  var id = stIdSumber_(st);
  if (!id) return null;
  var cache = null, kunci = 'stSumber|' + id;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  if (cache && !segar) {
    var simpan = cache.get(kunci);
    if (simpan) { try { return JSON.parse(simpan); } catch (e) { /* pindai ulang */ } }
  }
  var hasil;
  try {
    hasil = stPindai_(id);
    try { props_().setProperty('ST_SUMBER_TERAKHIR', JSON.stringify(stRingkas_(hasil))); } catch (e) { /* abaikan */ }
  } catch (err) {
    var lama = null;
    try { lama = JSON.parse(props_().getProperty('ST_SUMBER_TERAKHIR') || 'null'); } catch (e) { lama = null; }
    hasil = (lama && lama.id === id) ? lama : { id: id, nama: '', bulan: {} };
    hasil.galat = 'Folder induk surat tugas tidak bisa dibaca oleh akun kantor. Pastikan folder itu dibagikan (minimal Lihat) ke akun Google kantor.';
  }
  if (cache) { try { cache.put(kunci, JSON.stringify(hasil), hasil.galat ? 120 : ST_CACHE_DETIK); } catch (e) { /* terlalu besar: lewati cache */ } }
  return hasil;
}
function stRingkas_(h) {
  var b = {};
  Object.keys(h.bulan || {}).forEach(function (k) { var x = h.bulan[k]; b[k] = { id: x.id, nama: x.nama, th: x.th, bl: x.bl, dibuat: x.dibuat }; });
  return { id: h.id, nama: h.nama, bulan: b, diperiksa: h.diperiksa };
}

function suratTugasData_(segar) {
  var pg = bacaPengaturan_();
  var st = pg.suratTugas || {};
  var sumber = stSumberData_(st, segar);
  var otomatis = {}, tahun = ST_TAHUN.slice();
  if (sumber) {
    Object.keys(sumber.bulan || {}).forEach(function (k) {
      var x = sumber.bulan[k], th = String(x.th);
      otomatis[th] = otomatis[th] || {};
      otomatis[th][String(x.bl)] = { id: x.id, nama: x.nama, jmlFolder: x.jmlFolder, jmlBerkas: x.jmlBerkas, terbaru: x.terbaru || null };
      if (tahun.indexOf(+th) < 0) tahun.push(+th);
    });
  }
  tahun.sort();
  return {
    ok: true,
    akar: st.akar || '',
    tahun: st.tahun || {},
    sumber: sumber ? { id: sumber.id, nama: sumber.nama, diperiksa: sumber.diperiksa || '', galat: sumber.galat || '' } : null,
    otomatis: otomatis,
    daftarTahun: tahun,
    bulan: ST_BULAN,
    kini: Utilities.formatDate(new Date(), zona_(), 'yyyy-MM')
  };
}

function suratTugasSumber_(u, b) {
  wajibPeran_(u, 'pengelola');
  var pg = bacaPengaturan_(), st = pg.suratTugas || {};
  if (b.hapus) {
    st.sumber = '';
    catat_(u.nama, 'Lepas folder induk surat tugas', '');
  } else {
    var id = idDrive_(b.folder);
    if (!id) throw new Error('Itu bukan link folder Google Drive.');
    var nama;
    try { nama = DriveApp.getFolderById(id).getName(); } catch (e) { throw new Error('Folder tidak bisa dibuka oleh akun kantor. Minta pemilik folder membagikannya (minimal Lihat) ke akun Google kantor.'); }
    st.sumber = id;
    catat_(u.nama, 'Atur folder induk surat tugas', nama);
  }
  stSimpan_(st);
  try { CacheService.getScriptCache().remove('stSumber|' + stIdSumber_(st)); } catch (e) { /* abaikan */ }
  return { ok: true, data: suratTugasData_(true) };
}

function suratTugasSiapkan_(u, b) {
  wajibPeran_(u, 'pengelola');
  var pg = bacaPengaturan_(), st = pg.suratTugas || {};
  st.tahun = st.tahun || {};
  var akar = null;
  if (st.akar) { try { var f = DriveApp.getFolderById(st.akar); if (!f.isTrashed()) akar = f; } catch (e) { akar = null; } }
  if (!akar) {
    akar = DriveApp.createFolder(ST_NAMA_AKAR);
    akar.setDescription('Surat tugas dan SPD pegawai BPS Kabupaten Kutai Kartanegara, dikelompokkan per bulan. Diunggah oleh Tata Usaha.');
    st.akar = akar.getId();
  }
  var baru = 0;
  ST_TAHUN.forEach(function (th) {
    var kunciTh = String(th);
    st.tahun[kunciTh] = st.tahun[kunciTh] || {};
    var cari = akar.getFoldersByName(kunciTh);
    var fTh = cari.hasNext() ? cari.next() : akar.createFolder(kunciTh);
    for (var i = 1; i <= 12; i++) {
      var kunciBl = String(i), ada = st.tahun[kunciTh][kunciBl];
      if (ada) { try { var cek = DriveApp.getFolderById(ada); if (!cek.isTrashed()) continue; } catch (e) { /* buat ulang */ } }
      var nama = ('0' + i).slice(-2) + ' ' + ST_BULAN[i - 1];
      var it = fTh.getFoldersByName(nama), fBl;
      if (it.hasNext()) { fBl = it.next(); } else { fBl = fTh.createFolder(nama); baru++; }
      st.tahun[kunciTh][kunciBl] = fBl.getId();
    }
  });
  stSimpan_(st);
  catat_(u.nama, 'Siapkan folder surat tugas', baru + ' folder bulan baru dibuat');
  return { ok: true, dibuat: baru, data: suratTugasData_() };
}

function stSimpan_(st) { setPengaturan_('suratTugas', st); }

function suratTugasSimpan_(u, b) {
  wajibPeran_(u, 'pengelola');
  var th = String(Math.round(+b.tahun || 0)), bl = String(Math.round(+b.bulan || 0));
  if (ST_TAHUN.indexOf(+th) < 0 || +bl < 1 || +bl > 12) throw new Error('Tahun atau bulan tidak sah.');
  var pg = bacaPengaturan_(), st = pg.suratTugas || {};
  st.tahun = st.tahun || {};
  st.tahun[th] = st.tahun[th] || {};
  if (b.hapus) {
    delete st.tahun[th][bl];
    catat_(u.nama, 'Hapus folder surat tugas', ST_BULAN[+bl - 1] + ' ' + th);
  } else {
    var id = idDrive_(b.folder);
    if (!id) throw new Error('Itu bukan link folder Google Drive.');
    try { DriveApp.getFolderById(id); } catch (e) { throw new Error('Folder tidak bisa dibuka oleh akun kantor. Pastikan sudah dibagikan ke akun ini.'); }
    st.tahun[th][bl] = id;
    catat_(u.nama, 'Atur folder surat tugas', ST_BULAN[+bl - 1] + ' ' + th);
  }
  stSimpan_(st);
  return { ok: true, data: suratTugasData_() };
}

/* =====================================================================
   PENCAIRAN PERJALANAN DINAS
   Dibaca dari "rekap perjadin" milik TU (xlsx atau Google Sheets): satu tab
   Rekap + satu tab per pegawai berisi Nomor FP, Keterangan, Status SPJ,
   Realisasi, Tujuan. Realisasi kosong/0/strip = belum cair (kecuali Batal).
   Yang dikirim ke tampilan hanya perjalanan yang belum cair + jumlah per
   pegawai; nilai rupiah dan NIP tidak dikirim.
   ===================================================================== */
var PJ_SUMBER_AWAL = '1TgmrFn0Bxty3VZ4EKUxdT8IBhdiFQG6S';
var PJ_BULAN = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, mei: 4, jun: 5, jul: 6, aug: 7, agu: 7, agt: 7, ags: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, des: 11 };
var PJ_KATA_UMUM = ' perjalanan dinas dalam rangka pengawasan pendataan kegiatan tahun dan ke dari di untuk pada kabupaten kecamatan desa survei survey surveri lapangan supervisi pelaksanaan translok monitoring evaluasi tw triwulan triwulanan bulan kab kec petugas serta atau dengan oleh lebih jam ';

function pjIdSumber_(st) { return (st && typeof st.perjadin === 'string') ? st.perjadin : PJ_SUMBER_AWAL; }

/* ---------- pembaca xlsx sederhana (tanpa konversi ke Google Sheets) ---------- */
function xmlTeks_(s) {
  return String(s || '').replace(/&#x([0-9a-f]+);/gi, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(+d); })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function xmlAtr_(tag, nama) { var m = new RegExp('\\s' + nama.replace(':', '\\:') + '="([^"]*)"').exec(tag); return m ? m[1] : ''; }
function xlsxKolom_(ref) {
  var m = /^([A-Z]+)/.exec(String(ref || '')), n = 0;
  if (!m) return -1;
  for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
  return n - 1;
}
function xlsxBaca_(blob) {
  var isi = Utilities.unzip(blob.setContentType('application/zip')), peta = {};
  isi.forEach(function (b) { peta[b.getName()] = b; });
  function teks(n) { return peta[n] ? peta[n].getDataAsString('UTF-8') : ''; }
  var bersama = [];
  teks('xl/sharedStrings.xml').replace(/<si>([\s\S]*?)<\/si>/g, function (_, si) {
    var t = '';
    si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').replace(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, function (__, x) { t += x; return ''; });
    bersama.push(xmlTeks_(t)); return '';
  });
  var tujuan = {};
  teks('xl/_rels/workbook.xml.rels').replace(/<Relationship\b[^>]*>/g, function (tag) { tujuan[xmlAtr_(tag, 'Id')] = xmlAtr_(tag, 'Target'); return ''; });
  var lembar = [];
  teks('xl/workbook.xml').replace(/<sheet\b[^>]*>/g, function (tag) {
    var t = tujuan[xmlAtr_(tag, 'r:id')] || '';
    lembar.push({ nama: xmlTeks_(xmlAtr_(tag, 'name')), path: t.charAt(0) === '/' ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''), tersembunyi: /hidden/i.test(xmlAtr_(tag, 'state')) });
    return '';
  });
  lembar.forEach(function (l) {
    var baris = [];
    teks(l.path).replace(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g, function (_, atr, dalam) {
      var nr = +xmlAtr_(atr, 'r') || (baris.length + 1), r = [];
      if (dalam) dalam.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (__, a, d) {
        var kol = xlsxKolom_(xmlAtr_(a, 'r')), tipe = xmlAtr_(a, 't'), v = '';
        if (kol < 0) kol = r.length;
        if (d) {
          var mv = /<v>([\s\S]*?)<\/v>/.exec(d);
          if (tipe === 's') v = mv ? (bersama[+mv[1]] || '') : '';
          else if (tipe === 'inlineStr') { var it = ''; d.replace(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, function (___, y) { it += y; return ''; }); v = xmlTeks_(it); }
          else if (tipe === 'str' || tipe === 'e') v = mv ? xmlTeks_(mv[1]) : '';
          else if (tipe === 'b') v = mv ? mv[1] === '1' : '';
          else v = mv ? +mv[1] : '';
        }
        r[kol] = v; return '';
      });
      baris[nr - 1] = r; return '';
    });
    for (var i = 0; i < baris.length; i++) if (!baris[i]) baris[i] = [];
    l.baris = baris;
    delete l.path;
  });
  return lembar;
}

function pjBacaBerkas_(id) {
  var f = DriveApp.getFileById(id), mime = String(f.getMimeType() || '');
  var lembar;
  if (mime === 'application/vnd.google-apps.spreadsheet') {
    lembar = SpreadsheetApp.openById(id).getSheets().map(function (sh) {
      var nr = sh.getLastRow(), nk = sh.getLastColumn();
      return { nama: sh.getName(), baris: nr && nk ? sh.getRange(1, 1, nr, nk).getValues() : [] };
    });
  } else {
    lembar = xlsxBaca_(f.getBlob());
  }
  return { nama: f.getName(), diubah: f.getLastUpdated().getTime(), lembar: lembar };
}

/* ---------- pengolahan ---------- */
function pjTeks_(v) { return v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); }
function pjAngka_(v) {
  if (typeof v === 'number') return v;
  var s = String(v == null ? '' : v).replace(/rp\.?/i, '').replace(/\s/g, '');
  if (!s || s === '-') return 0;
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');   /* 1.234.567,00 */
  else s = s.replace(/[.,](?=\d{3}(\D|$))/g, '');                        /* 1.234.567 atau 1,234,567 */
  var x = parseFloat(s.replace(/[^\d.-]/g, ''));
  return isFinite(x) ? x : 0;
}
function pjTanggal_(teks) {
  var hasil = [], re = /(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})/g, m;
  while ((m = re.exec(String(teks || '')))) {
    var bl = PJ_BULAN[m[2].toLowerCase()];
    if (bl != null) hasil.push(new Date(+m[3], bl, +m[1]));
  }
  return hasil;
}
function pjYmd_(d) { return d ? Utilities.formatDate(d, zona_(), 'yyyy-MM-dd') : ''; }
function pjKataNama_(s) { return String(s || '').split(',')[0].toLowerCase().replace(/[^a-z ]+/g, ' ').split(' ').filter(function (w) { return w; }); }
function pjNamaCocok_(tab, nama) {
  var a = pjKataNama_(tab), b = pjKataNama_(nama);
  if (!a.length || !b.length) return false;
  if (a[0] === b[0]) return true;
  return a[0].length === 1 && b[0].charAt(0) === a[0] && a.length > 1 && b.length > 1 && a[1] === b[1];   /* "M Fulan" = "Muhammad Fulan" */
}

function pjOlah_(lembar) {
  var rekap = [];
  lembar.forEach(function (l) {
    if (!/^\s*rekap/i.test(l.nama)) return;
    var h = -1, k = -1;
    for (var i = 0; i < Math.min(l.baris.length, 15) && h < 0; i++) {
      var r = l.baris[i] || [];
      for (var j = 0; j < r.length; j++) if (pjTeks_(r[j]).toLowerCase() === 'nama') { h = i; k = j; break; }
    }
    if (h < 0) return;
    for (var x = h + 1; x < l.baris.length; x++) { var nm = pjTeks_((l.baris[x] || [])[k]); if (nm) rekap.push(nm); }
  });
  var dipakai = {}, pegawai = [], urut = 0;
  lembar.forEach(function (l) {
    if (/^\s*rekap/i.test(l.nama)) return;
    var h = -1, kol = {};
    for (var i = 0; i < Math.min(l.baris.length, 15) && h < 0; i++) {
      var r = l.baris[i] || [], c = {};
      for (var j = 0; j < r.length; j++) {
        var t = pjTeks_(r[j]).toLowerCase();
        if (/nomor\s*fp|^fp$|no\.?\s*fp/.test(t)) c.fp = j;
        else if (/^tipe/.test(t)) c.tipe = j;
        else if (/keterangan|uraian|kegiatan/.test(t)) c.ket = j;
        else if (/status/.test(t)) c.status = j;
        else if (/realisasi|dibayar|nilai/.test(t)) c.real = j;
        else if (/tujuan|tanggal/.test(t)) c.tujuan = j;
      }
      if (c.fp != null && c.real != null) { h = i; kol = c; }
    }
    if (h < 0) return;   /* bukan tab pegawai */
    var nama = '', ri = urut < rekap.length && !dipakai[urut] && pjNamaCocok_(l.nama, rekap[urut]) ? urut : -1;
    if (ri < 0) for (var q = 0; q < rekap.length; q++) if (!dipakai[q] && pjNamaCocok_(l.nama, rekap[q])) { ri = q; break; }
    if (ri > -1) { dipakai[ri] = 1; nama = rekap[ri].split(',')[0].trim(); }
    urut++;
    var daftar = [], terakhir = null, lihat = {};
    for (var b = h + 1; b < l.baris.length; b++) {
      var row = l.baris[b] || [];
      var fp = pjTeks_(row[kol.fp]), tujuan = kol.tujuan != null ? String(row[kol.tujuan] == null ? '' : row[kol.tujuan]) : '';
      if (!fp) {                        /* baris lanjutan (tujuan hari berikutnya) atau baris jumlah */
        if (terakhir && tujuan) terakhir.tgl = terakhir.tgl.concat(pjTanggal_(tujuan));
        continue;
      }
      var ket = pjTeks_(row[kol.ket]), kunci = fp + '|' + pjTeks_(tujuan) + '|' + ket;
      if (lihat[kunci]) { terakhir = null; continue; }
      lihat[kunci] = 1;
      terakhir = { fp: fp.slice(0, 60), tipe: pjTeks_(row[kol.tipe]).slice(0, 60), ket: ket.slice(0, 220), status: pjTeks_(row[kol.status]).slice(0, 40), real: pjAngka_(row[kol.real]), tgl: pjTanggal_(tujuan) };
      daftar.push(terakhir);
    }
    var p = { nama: nama || l.nama, tab: l.nama, total: 0, cair: 0, belum: [] };
    daftar.forEach(function (x) {
      if (/batal/i.test(x.status)) return;
      p.total++;
      if (x.real > 0) { p.cair++; return; }
      var t = x.tgl.slice().sort(function (u, v) { return u - v; });
      p.belum.push({ fp: x.fp, tipe: x.tipe, ket: x.ket, status: x.status || 'Tanpa status',
        mulai: pjYmd_(t[0]), selesai: pjYmd_(t[t.length - 1]) });
    });
    p.belum.sort(function (u, v) { return (u.selesai || '9') < (v.selesai || '9') ? -1 : 1; });
    pegawai.push(p);
  });
  return pegawai;
}

/* ---------- pencocokan ke folder surat tugas TU (nama kegiatan + bulan) ---------- */
function pjKata_(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(function (w) {
    return w.length > 1 && !/^\d+$/.test(w) && PJ_KATA_UMUM.indexOf(' ' + w + ' ') < 0;
  });
}
function pjKataSemua_(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(function (w) { return w.length > 1 && !/^\d+$/.test(w); });
}
/* Skor = kata khas yang sama (singkatan huruf besar seperti SKSPPi, IMK, SPDT dihitung dua kali).
   Kata umum (pengawasan, survei, …) hanya penentu seri. Kalau ada dua folder sama kuat
   (mis. dua surat tugas SITASI di bulan yang sama), keduanya ditampilkan; yang dibuat
   sebelum tanggal perjalanan didahulukan. */
function pjCocokFolder_(ket, mulai, folder) {
  var kata = pjKata_(ket), umum = pjKataSemua_(ket).filter(function (w) { return PJ_KATA_UMUM.indexOf(' ' + w + ' ') > -1; });
  if (!kata.length || !folder.length) return [];
  var df = {}, fk = folder.map(function (f) {
    var k = {}, besar = {};
    String(f.nama || '').split(/[^A-Za-z0-9]+/).forEach(function (w) { if (/^[A-Z0-9]{2,}[a-z]?$/.test(w) && /[A-Z]/.test(w)) besar[w.toLowerCase()] = 1; });
    pjKataSemua_(f.nama).forEach(function (w) { k[w] = besar[w] ? 2 : 1; });
    Object.keys(k).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
    return k;
  });
  var t0 = mulai ? new Date(mulai + 'T00:00:00').getTime() : 0, hasil = [];
  folder.forEach(function (f, i) {
    var skor = 0, u = {};
    kata.forEach(function (w) { if (fk[i][w] && !u[w]) { u[w] = 1; skor += fk[i][w] * Math.log(1 + folder.length / df[w]); } });
    if (!(skor > 0)) return;
    umum.forEach(function (w) { if (fk[i][w] && !u[w]) { u[w] = 1; skor += 0.15; } });
    var t = f.t || 0, sebelum = t0 && t <= t0 + 86400000 ? 0 : 1;
    hasil.push({ f: f, skor: skor, sebelum: sebelum, jarak: Math.abs(t - t0) });
  });
  if (!hasil.length) return [];
  hasil.sort(function (a, b) { return (b.skor - a.skor) || (a.sebelum - b.sebelum) || (a.jarak - b.jarak); });
  var puncak = hasil[0].skor;
  return hasil.filter(function (h) { return h.skor >= puncak - 1e-9; }).slice(0, 2).map(function (h) { return { id: h.f.id, nama: h.f.nama }; });
}
function pjPasangFolder_(pegawai, st) {
  var scan = null;
  try { scan = stSumberData_(st, false); } catch (e) { scan = null; }
  var bulan = (scan && scan.bulan) || {};
  pegawai.forEach(function (p) {
    p.belum.forEach(function (x) {
      x.folder = []; x.folderBulan = '';
      if (!x.mulai) return;
      var th = +x.mulai.slice(0, 4), bl = +x.mulai.slice(5, 7);
      var ini = bulan[th + '-' + bl], lalu = bulan[(bl === 1 ? th - 1 : th) + '-' + (bl === 1 ? 12 : bl - 1)];
      if (ini) x.folderBulan = ini.id;
      var calon = [].concat((ini && ini.semua) || [], (lalu && lalu.semua) || []);
      if (calon.length) x.folder = pjCocokFolder_(x.ket, x.mulai, calon);
    });
  });
}

/* ---------- cache besar dipecah (CacheService maksimal 100 KB per kunci) ---------- */
function cacheTaruhBesar_(kunci, obj, detik) {
  try {
    var c = CacheService.getScriptCache(), s = JSON.stringify(obj), n = Math.ceil(s.length / 90000), m = {};
    for (var i = 0; i < n; i++) m[kunci + '|' + i] = s.slice(i * 90000, (i + 1) * 90000);
    m[kunci + '|n'] = String(n);
    c.putAll(m, detik);
  } catch (e) { /* lewati cache */ }
}
function cacheAmbilBesar_(kunci) {
  try {
    var c = CacheService.getScriptCache(), n = +c.get(kunci + '|n');
    if (!n) return null;
    var ks = [];
    for (var i = 0; i < n; i++) ks.push(kunci + '|' + i);
    var m = c.getAll(ks), s = '';
    for (var j = 0; j < n; j++) { if (m[ks[j]] == null) return null; s += m[ks[j]]; }
    return JSON.parse(s);
  } catch (e) { return null; }
}

function pencairanData_(segar, tanpaFolder) {
  var pg = bacaPengaturan_(), st = pg.suratTugas || {}, id = pjIdSumber_(st);
  var kini = Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd');
  if (!id) return { ok: true, sumber: null, pegawai: [], kini: kini };
  var c = null;
  try { c = CacheService.getScriptCache(); } catch (e) { c = null; }
  var meta = null;
  if (c && !segar) { try { meta = JSON.parse(c.get('pj|meta|' + id) || 'null'); } catch (e) { meta = null; } }
  if (!meta) {
    try {
      var f = DriveApp.getFileById(id);
      meta = { nama: f.getName(), diubah: f.getLastUpdated().getTime() };
      if (c) c.put('pj|meta|' + id, JSON.stringify(meta), 600);
    } catch (e) {
      return { ok: true, kini: kini, pegawai: [], sumber: { id: id, nama: '', diubah: '', galat: 'File rekap perjalanan dinas tidak bisa dibuka oleh akun kantor. Minta TU membagikan file itu (minimal Lihat) ke akun Google kantor.' } };
    }
  }
  var kunci = 'pj|data|' + id + '|' + meta.diubah;
  var data = segar ? null : cacheAmbilBesar_(kunci);
  if (!data) {
    var hasil;
    try { hasil = pjBacaBerkas_(id); }
    catch (e) {
      return { ok: true, kini: kini, pegawai: [], sumber: { id: id, nama: meta.nama, diubah: '', galat: 'File rekap tidak bisa dibaca: ' + String(e && e.message || e).slice(0, 160) } };
    }
    data = { nama: hasil.nama, diubah: Utilities.formatDate(new Date(hasil.diubah), zona_(), 'yyyy-MM-dd HH:mm'), dibaca: sekarang_(), pegawai: pjOlah_(hasil.lembar) };
    if (!data.pegawai.length) data.galat = 'Tidak ada tab pegawai yang dikenali. Tiap tab pegawai perlu kolom Nomor FP dan Realisasi.';
    cacheTaruhBesar_(kunci, data, 21600);
  }
  if (!tanpaFolder) pjPasangFolder_(data.pegawai, st);   /* memindai folder Drive: tidak dipakai beranda */
  return { ok: true, kini: kini, pegawai: data.pegawai,
    sumber: { id: id, nama: data.nama, diubah: data.diubah, dibaca: data.dibaca, galat: data.galat || '' } };
}

function pencairanSumber_(u, b) {
  wajibPeran_(u, 'pengelola');
  var pg = bacaPengaturan_(), st = pg.suratTugas || {};
  if (b.hapus) {
    st.perjadin = '';
    catat_(u.nama, 'Lepas rekap perjalanan dinas', '');
  } else {
    var id = idDrive_(b.berkas);
    if (!id) throw new Error('Itu bukan link file Google Drive.');
    var nama;
    try { nama = DriveApp.getFileById(id).getName(); } catch (e) { throw new Error('File tidak bisa dibuka oleh akun kantor. Minta pemilik file membagikannya (minimal Lihat) ke akun Google kantor.'); }
    st.perjadin = id;
    catat_(u.nama, 'Atur rekap perjalanan dinas', nama);
  }
  stSimpan_(st);
  return { ok: true, data: pencairanData_(true) };
}

/* =====================================================================
   MONEV MINGGUAN TIM KERJA
   Rencana & target disusun per bulan, realisasinya dicatat tiap minggu
   oleh ketua tim. Pengelola & admin boleh mengisi untuk semua tim.
   ===================================================================== */
var TIM_AWAL = [
  { id: 'umum', nama: 'Subbagian Umum', singkat: 'Tata naskah, kepegawaian, keuangan, BMN', warna: '#4A5566' },
  { id: 'sosial', nama: 'Tim Statistik Sosial', singkat: 'Kependudukan, ketenagakerjaan, kesra, ketahanan sosial', warna: '#1C5AA3' },
  { id: 'distribusi', nama: 'Tim Statistik Distribusi dan Harga', singkat: 'Harga, perdagangan, jasa, transportasi', warna: '#C27C0E' },
  { id: 'produksi', nama: 'Tim Statistik Produksi', singkat: 'Pertanian, industri, pertambangan, konstruksi', warna: '#2E8B57' },
  { id: 'neraca', nama: 'Tim Neraca Wilayah dan Analisis Statistik', singkat: 'PDRB, neraca satelit, analisis lintas sektor', warna: '#0E7490' },
  { id: 'ipds', nama: 'Tim Integrasi Pengolahan dan JKD dan Inovasi', singkat: 'Jaringan, pengolahan, metodologi, inovasi', warna: '#7A3FB0' },
  { id: 'diseminasi', nama: 'Tim Diseminasi dan Layanan Statistik', singkat: 'PST, publikasi, pembinaan statistik sektoral', warna: '#0F7B6C' },
  { id: 'sektoral', nama: 'Tim Statistik Sektoral dan Desa Cantik', singkat: 'Desa Cantik, Satu Data Indonesia, EPSS', warna: '#C2410C' },
  { id: 'rb', nama: 'Tim Reformasi Birokrasi', singkat: 'RB, zona integritas, budaya kerja', warna: '#9D174D' },
  { id: 'sakip', nama: 'Tim SAKIP', singkat: 'Perencanaan, perjanjian kinerja, laporan kinerja', warna: '#B42318' },
  { id: 'humas', nama: 'Tim Humas', singkat: 'Dokumentasi, media sosial, siaran pers', warna: '#2A5C9A' },
  { id: 'se2026', nama: 'Tim Sensus Ekonomi 2026', singkat: 'Persiapan dan pelaksanaan SE2026', warna: '#E5850B' }
];

/* Contoh rencana rutin per tim — dipakai tombol "Pakai contoh rencana".
   Angka target hanya titik awal; tiap tim menyesuaikan sendiri. */
var CONTOH_RENCANA = {
  umum: [
    ['Pengadministrasian surat masuk dan surat keluar', 'surat', 60],
    ['Rekap presensi dan pemenuhan jam kerja pegawai', 'laporan', 4],
    ['Pertanggungjawaban keuangan (SPB, kuitansi, SPJ)', 'berkas', 20],
    ['Pemutakhiran data BMN dan persediaan', 'laporan', 1],
    ['Laporan kinerja bulanan dan tindak lanjutnya', 'laporan', 1],
    ['Layanan rumah tangga dan operasional kantor', 'kegiatan', 4]
  ],
  sosial: [
    ['Pencacahan survei sosial sesuai jadwal', 'dokumen', 100],
    ['Pengawasan dan pemeriksaan dokumen lapangan', 'dokumen', 100],
    ['Entri dan validasi data sosial', 'dokumen', 100],
    ['Penyusunan publikasi atau indikator sosial', 'publikasi', 1],
    ['Evaluasi progres lapangan', 'laporan', 4]
  ],
  distribusi: [
    ['Pencacahan harga konsumen', 'dokumen', 8],
    ['Pemantauan harga produsen dan perdagangan', 'dokumen', 10],
    ['Survei statistik jasa dan pariwisata', 'dokumen', 20],
    ['Validasi dan pengiriman data harga tepat waktu', 'laporan', 4],
    ['Penyusunan laporan atau analisis distribusi', 'laporan', 1]
  ],
  produksi: [
    ['Ubinan dan pengumpulan data tanaman pangan', 'sampel', 10],
    ['Survei industri besar, sedang, dan mikro kecil', 'dokumen', 15],
    ['Survei pertambangan, energi, dan konstruksi', 'dokumen', 10],
    ['Validasi dan pengolahan data produksi', 'dokumen', 30],
    ['Penyusunan laporan statistik produksi', 'laporan', 1]
  ],
  neraca: [
    ['Pengumpulan data pendukung PDRB', 'tabel', 10],
    ['Rekonsiliasi dan penyusunan angka PDRB', 'tabel', 5],
    ['Penyusunan analisis atau kajian statistik', 'kajian', 1],
    ['Penyiapan bahan publikasi neraca wilayah', 'publikasi', 1]
  ],
  ipds: [
    ['Pemeliharaan jaringan, server, dan perangkat', 'kegiatan', 4],
    ['Dukungan teknis pengolahan survei dan sensus', 'permintaan', 10],
    ['Pengelolaan dan pemutakhiran aplikasi atau inovasi', 'aplikasi', 2],
    ['Pemutakhiran peta dan kerangka sampel wilayah', 'wilayah', 10],
    ['Pencadangan data dan pemeriksaan keamanan sistem', 'laporan', 4]
  ],
  diseminasi: [
    ['Layanan PST tatap muka dan daring', 'pengunjung', 40],
    ['Rilis Berita Resmi Statistik', 'rilis', 1],
    ['Pemutakhiran website dan SIMDASI', 'pemutakhiran', 8],
    ['Pembinaan statistik sektoral instansi daerah', 'kegiatan', 2],
    ['Pemenuhan permintaan data dan penjualan publikasi', 'permintaan', 15]
  ],
  sektoral: [
    ['Pembinaan Desa Cinta Statistik', 'kegiatan', 2],
    ['Pendampingan metadata dan standar data (SDI)', 'instansi', 2],
    ['Asistensi rekomendasi kegiatan statistik', 'rekomendasi', 2],
    ['Pemantauan EPSS dan Indeks Pembangunan Statistik', 'laporan', 1]
  ],
  rb: [
    ['Pemenuhan bukti dukung RB dan zona integritas', 'dokumen', 10],
    ['Monitoring rencana aksi reformasi birokrasi', 'laporan', 1],
    ['Sosialisasi dan internalisasi budaya kerja', 'kegiatan', 1]
  ],
  sakip: [
    ['Pemutakhiran capaian IKU dan perjanjian kinerja', 'laporan', 1],
    ['Penyusunan laporan kinerja berkala', 'laporan', 1],
    ['Monitoring tindak lanjut hasil evaluasi', 'rekomendasi', 3],
    ['Pemantauan realisasi anggaran terhadap target', 'laporan', 4]
  ],
  humas: [
    ['Peliputan dan dokumentasi kegiatan kantor', 'kegiatan', 8],
    ['Unggahan konten media sosial', 'konten', 12],
    ['Penyusunan siaran pers atau berita kegiatan', 'berita', 2],
    ['Laporan media monitoring dan engagement', 'laporan', 1]
  ],
  se2026: [
    ['Rekrutmen dan pelatihan petugas', 'kegiatan', 2],
    ['Pemutakhiran muatan wilayah kerja', 'blok sensus', 20],
    ['Monitoring progres pendataan lapangan', 'laporan', 4],
    ['Pengolahan dan pemeriksaan dokumen', 'dokumen', 100],
    ['Diseminasi hasil dan publikasi', 'kegiatan', 1]
  ]
};
var CONTOH_UMUM = [
  ['Pelaksanaan kegiatan rutin tim', 'kegiatan', 4],
  ['Penyusunan laporan berkala', 'laporan', 1],
  ['Tugas kedinasan lain dari pimpinan', 'kegiatan', 2]
];

function idBaru_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function bulanKini_() { return Utilities.formatDate(new Date(), zona_(), 'yyyy-MM'); }
function bulanSah_(s) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || '')) ? String(s) : bulanKini_(); }
function bulanGeser_(bulan, n) {
  var y = +bulan.slice(0, 4), m = +bulan.slice(5, 7) - 1 + n;
  var d = new Date(y, m, 1);
  return Utilities.formatDate(d, zona_(), 'yyyy-MM');
}
/* Minggu monev memakai blok tanggal: M1 = 1–7, M2 = 8–14, M3 = 15–21,
   M4 = 22–28, M5 = 29–akhir bulan. Mudah dijelaskan dan selalu 4–5 minggu. */
function mingguBulan_(bulan) {
  var y = +bulan.slice(0, 4), m = +bulan.slice(5, 7);
  var jumlahHari = new Date(y, m, 0).getDate();
  var maks = Math.ceil(jumlahHari / 7), daftar = [];
  for (var k = 1; k <= maks; k++) {
    var awal = (k - 1) * 7 + 1, akhir = Math.min(jumlahHari, k * 7);
    daftar.push({ n: k, awal: bulan + '-' + ('0' + awal).slice(-2), akhir: bulan + '-' + ('0' + akhir).slice(-2) });
  }
  return daftar;
}
function mingguKini_(bulan) {
  if (bulan !== bulanKini_()) return 0;
  var tgl = +Utilities.formatDate(new Date(), zona_(), 'd');
  return Math.min(Math.ceil(tgl / 7), mingguBulan_(bulan).length);
}

function bacaTim_() {
  var daftar = baca_('Tim');
  if (!daftar.length) {
    daftar = TIM_AWAL.map(function (t, i) {
      return { id: t.id, nama: t.nama, singkat: t.singkat, ketua: '', warna: t.warna, urutan: String(i + 1), aktif: true };
    });
    tulis_('Tim', daftar);
  }
  return daftar.sort(function (a, b) { return (+a.urutan || 99) - (+b.urutan || 99) || a.nama.localeCompare(b.nama); });
}
function cariTim_(daftar, id) {
  var h = null;
  daftar.forEach(function (t) { if (t.id === id) h = t; });
  if (!h) throw new Error('Tim tidak ditemukan.');
  return h;
}
function bolehTim_(u, t) {
  return !!((peranSah_(u.peran) && PERAN[u.peran] >= PERAN.pengelola) || (t.ketua && rapikanId_(t.ketua) === u.id));
}
function wajibTim_(u, t) {
  if (!bolehTim_(u, t)) {
    var e = new Error('Hanya ketua ' + t.nama + ' (atau pengelola) yang boleh mengisi monev tim ini.');
    e.kode = 'peran';
    throw e;
  }
}

/* ===================== Monev tim kerja (berbasis spreadsheet) =====================
   Satu berkas "Monev Tim Kerja <tahun>" berisi satu tab per tim.
   Kolom tiap tab: No | Nama Kegiatan | Target | Realisasi | Periode.
   PINTU hanya membaca; pengisian dilakukan tim langsung di spreadsheet. */
var MONEV_KOLOM = ['No', 'Nama Kegiatan', 'Target', 'Realisasi', 'Periode'];
/* Format lengkap (dipakai Tim Statistik Sosial, contoh dari laporan monitoring mereka).
   Kolom Belum, % Realisasi, dan % Approved diisi rumus supaya ikut terhitung saat tim mengetik. */
var MONEV_KOLOM_LENGKAP = ['No', 'Nama Kegiatan', 'Periode Kegiatan', 'Tanggal Deadline', 'Target', 'Realisasi', 'Belum', '% Realisasi', 'Approved (PML + Admin Kab)', '% Approved', 'Keterangan'];
var MONEV_FORMAT = { sosial: 'lengkap', ipds: 'lengkap' };
var MONEV_CONTOH = {
  neraca: [
    ['Survei Triwulanan Lembaga Non Profit (SKLNP)', 40, 38, 'Triwulanan'],
    ['Survei Khusus Studi Penyusunan Perubahan Inventori (SKSPPI)', 60, 60, 'Tahunan'],
    ['Penyusunan PDRB Triwulanan', 4, 4, 'Triwulanan'],
    ['Penyusunan fenomena pendukung PDRB', 4, 4, 'Triwulanan'],
    ['Rekonsiliasi PDRB', 4, 4, 'Triwulanan'],
    ['Survei Khusus Triwulanan Neraca Produksi (SKTNP)', 59, 59, 'Triwulanan'],
    ['Survei Khusus Triwulanan Neraca Pengeluaran (SKTNPE)', 11, 11, 'Triwulanan'],
    ['Survei Khusus Neraca Produksi (SKNP)', 69, 69, 'Tahunan'],
    ['Pendataan Lengkap Perguruan Tinggi', 24, 20, 'Triwulanan']
  ],
  diseminasi: [
    ['Updating Data Tabel Dinamis', 5, 10, 'Bulanan'],
    ['Penambahan Data Tabel Dinamis', 3, 5, 'Bulanan'],
    ['Pendaftaran ARC Publikasi Statistik', 24, 2, 'Bulanan'],
    ['Updating PINTAR KUKAR', 1, 1, 'Bulanan'],
    ['Infografis yang diterbitkan', 1, 0, 'Bulanan'],
    ['Updating Berita dan Siaran Pers', 1, 5, 'Bulanan'],
    ['Pengisian SKD', 3, 5, 'Bulanan'],
    ['Layanan Statistik', 0, 5, 'Bulanan'],
    ['Konsultasi Statistik (offline/online)', 0, 3, 'Bulanan']
  ],
  sektoral: [
    ['Nilai TPSS 2026 (triwulan IV, target 108,34)', 108.34, 112.75, 'Tahunan'],
    ['EPSS U1 Persiapan (indeks domain)', 100, 100, 'Triwulanan'],
    ['EPSS U2 Pelaksanaan (indeks domain)', 100, 78, 'Triwulanan'],
    ['EPSS U3 Pelaporan (indeks domain)', 100, 95, 'Triwulanan'],
    ['EPSS U4 Monitoring dan Evaluasi (indeks domain)', 100, 50, 'Triwulanan'],
    ['EPSS Tambahan T1 Internalisasi pembinaan', 100, 0, 'Triwulanan'],
    ['EPSS Tambahan T2 Aktivitas pembinaan', 100, 0, 'Triwulanan'],
    ['EPSS Output O1 Capaian output dan aliran data sektoral', 100, 66, 'Triwulanan']
  ]
};

/* nama, periode, deadline, target, realisasi, approved, keterangan */
var MONEV_CONTOH_LENGKAP = {
  sosial: [
    ['Sakernas November 2026', '8 - 27 November 2026', '27 November 2026', 839, 839, 778, 'Tanggal Approve diperpanjang sampai 30 November 2026'],
    ['Seruti TW IV 2026', '11 - 30 November 2026', '30 November 2026', 570, 569, '', 'Responden sedang bepergian, sudah diatur janji pendataan ulang'],
    ['Publikasi Statkesra 2026', 'November - Desember 2026', '4 Desember 2026', 1, 1, '', 'Tinggal diunggah ke web BPS Kukar'],
    ['Publikasi Podes 2026', 'November - Desember 2026', 'Desember 2026', 1, 0, '', 'Sedang berjalan penyusunan publikasi']
  ]
};

function monevAngka_(v) {
  var x = parseFloat(String(v == null ? '' : v).replace(/[^\d.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return isFinite(x) ? x : 0;
}

function monevSiapkanTab_(ss, t) {
  var nama = String(t.singkat || t.nama || t.id).slice(0, 90);
  var sh = ss.getSheetByName(nama), baru = false, diisi = false;
  var lengkap = MONEV_FORMAT[t.id] === 'lengkap';
  var kolom = lengkap ? MONEV_KOLOM_LENGKAP : MONEV_KOLOM;
  if (!sh) { sh = ss.insertSheet(nama); baru = true; }
  /* Tab yang masih kosong (baru dibuat atau pernah dibuat tapi belum diisi)
     dipasangi judul kolom dan contoh kegiatan. Tab yang sudah berisi data tidak disentuh. */
  if (sh.getLastRow() <= 1) {
    sh.getRange(1, 1, 1, kolom.length).setValues([kolom]);
    try { sh.setFrozenRows(1); } catch (e) { /* abaikan */ }
    if (lengkap) {
      var isiL = MONEV_CONTOH_LENGKAP[t.id] || [];
      if (isiL.length) {
        var pm = monevPemisah_(ss);
        sh.getRange(2, 1, isiL.length, kolom.length).setValues(isiL.map(function (r, i) {
          var rm = monevRumusBaris_(i + 2, pm);
          return [i + 1, r[0], r[1], r[2], r[3], r[4], rm.belum, rm.persen, r[5], rm.approved, r[6]];
        }));
        monevFormatPersen_(sh, isiL.length);
        diisi = true;
      }
    } else {
      var contoh = MONEV_CONTOH[t.id];
      if (contoh && contoh.length) {
        sh.getRange(2, 1, contoh.length, kolom.length).setValues(contoh.map(function (r, i) {
          return [i + 1, r[0], r[1], r[2], r[3]];
        }));
        diisi = true;
      }
    }
  }
  var gid = '';
  try { gid = String(sh.getSheetId()); } catch (e) { gid = ''; }
  return { nama: nama, gid: gid, baru: baru, diisi: diisi };
}

function monevTimSiapkan_(u) {
  wajibPeran_(u, 'pengelola');
  var p = bacaPengaturan_(), cfg = p.monevSheet || { id: '', tab: {} };
  if (!cfg.tab) cfg.tab = {};
  var ss = null, baru = false;
  if (cfg.id) { try { ss = SpreadsheetApp.openById(cfg.id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Monev Tim Kerja ' + new Date().getFullYear() + ' - BPS Kukar');
    cfg.id = ss.getId();
    cfg.tab = {};
    baru = true;
  }
  var tim = bacaTim_().filter(function (t) { return t.aktif; });
  var tambah = 0, diisi = 0;
  tim.forEach(function (t) {
    var hasil = monevSiapkanTab_(ss, t);
    if (hasil.baru) tambah++;
    if (hasil.diisi) diisi++;
    cfg.tab[t.id] = { nama: hasil.nama, gid: hasil.gid };
  });
  if (baru) {
    var kosong = ss.getSheetByName('Sheet1') || ss.getSheetByName('Sheet 1');
    if (kosong && ss.getSheets().length > 1) { try { ss.deleteSheet(kosong); } catch (e) { /* abaikan */ } }
  }
  setPengaturan_('monevSheet', cfg);
  try { CacheService.getScriptCache().remove('monevTim'); } catch (e) { /* abaikan */ }
  catat_(u.nama || u.id, 'Siapkan spreadsheet monev tim', (baru ? 'berkas baru, ' : '') + tambah + ' tab baru, ' + diisi + ' tab diisi contoh');
  return { ok: true, baru: baru, tambah: tambah, diisi: diisi, data: monevTimData_(true) };
}

function monevKunciKolom_(teks) {
  return String(teks == null ? '' : teks).toLowerCase().replace(/[\n\r]+/g, ' ').replace(/[^a-z%]+/g, '');
}
function monevPetaKolom_(header) {
  var peta = { no: -1, nama: -1, periode: -1, deadline: -1, target: -1, realisasi: -1, approved: -1, keterangan: -1 };
  header.forEach(function (h, i) {
    var k = monevKunciKolom_(h);
    if (!k) return;
    if (peta.no < 0 && (k === 'no' || k === 'nomor')) peta.no = i;
    else if (peta.periode < 0 && k.indexOf('periode') > -1) peta.periode = i;
    else if (peta.deadline < 0 && (k.indexOf('deadline') > -1 || k.indexOf('tenggat') > -1)) peta.deadline = i;
    else if (peta.nama < 0 && k.indexOf('kegiatan') > -1) peta.nama = i;
    else if (peta.target < 0 && k.indexOf('target') > -1 && k.indexOf('%') < 0) peta.target = i;
    else if (peta.realisasi < 0 && k.indexOf('realisasi') > -1 && k.indexOf('%') < 0) peta.realisasi = i;
    else if (peta.approved < 0 && k.indexOf('approved') > -1 && k.indexOf('%') < 0) peta.approved = i;
    else if (peta.keterangan < 0 && (k.indexOf('keterangan') > -1 || k.indexOf('catatan') > -1)) peta.keterangan = i;
  });
  if (peta.nama < 0) peta.nama = 1;
  if (peta.target < 0) peta.target = 2;
  if (peta.realisasi < 0) peta.realisasi = 3;
  if (peta.periode < 0 && peta.deadline < 0) peta.periode = 4;
  return peta;
}

/* Rumus kolom bantu format lengkap (Belum, % Realisasi, % Approved).
   Pemisah argumen rumus mengikuti locale spreadsheet: en_US memakai koma,
   locale Indonesia memakai titik koma. Rumus dengan pemisah yang salah tampil #ERROR!. */
function monevPemisah_(ss) {
  var kunci = 'rumusPemisah|' + ss.getId(), c = null, pakai = ';', sh = null;
  try {
    c = CacheService.getScriptCache();
    var ada = c.get(kunci);
    if (ada === ',' || ada === ';') return ada;
  } catch (e) { c = null; }
  try {
    sh = ss.insertSheet('cek-rumus-' + Date.now());
    sh.getRange(1, 1, 1, 1).setValues([['=IF(1=1,"a","b")']]);
    try { SpreadsheetApp.flush(); } catch (e) { /* abaikan */ }
    pakai = String(sh.getRange(1, 1, 1, 1).getDisplayValues()[0][0]) === 'a' ? ',' : ';';
  } catch (e) {
    try { pakai = /^en/i.test(ss.getSpreadsheetLocale()) ? ',' : ';'; } catch (e2) { pakai = ';'; }
  } finally {
    if (sh) { try { ss.deleteSheet(sh); } catch (e) { /* abaikan */ } }
  }
  if (c) { try { c.put(kunci, pakai, 21600); } catch (e) { /* abaikan */ } }
  return pakai;
}
function monevRumusBaris_(b, p) {
  return {
    belum: '=IF(E' + b + '=""' + p + '""' + p + 'E' + b + '-F' + b + ')',
    persen: '=IF(OR(E' + b + '=""' + p + 'E' + b + '=0)' + p + '""' + p + 'F' + b + '/E' + b + ')',
    approved: '=IF(OR(I' + b + '=""' + p + 'E' + b + '=""' + p + 'E' + b + '=0)' + p + '""' + p + 'I' + b + '/E' + b + ')'
  };
}
function monevFormatPersen_(sh, n) {
  if (!(n > 0)) return;
  try {
    sh.getRange(2, 8, n, 1).setNumberFormat('0.00%');
    sh.getRange(2, 10, n, 1).setNumberFormat('0.00%');
  } catch (e) { /* abaikan */ }
}
/* Header format lengkap dengan urutan baku: Target di E, Realisasi di F, Approved di I. */
function monevUrutanBaku_(peta) {
  return peta.target === 4 && peta.realisasi === 5 && peta.approved === 8;
}

/* Ubah tab tim yang masih format ringkas menjadi format lengkap tanpa menghapus isinya.
   Tab yang sudah lengkap: rumus kolom bantunya dipasang ulang (memperbaiki #ERROR!).
   b.tim = id tim, atau 'semua' untuk seluruh tim aktif. */
function monevFormatTab_(u, b) {
  wajibPeran_(u, 'pengelola');
  var p = bacaPengaturan_(), cfg = p.monevSheet || { id: '', tab: {} };
  if (!cfg.id) throw new Error('Spreadsheet monev belum dibuat.');
  var ss;
  try { ss = SpreadsheetApp.openById(cfg.id); } catch (e) { throw new Error('Spreadsheet monev tidak bisa dibuka oleh akun kantor.'); }
  var pilih = String(b.tim || '').replace(/[^\w-]/g, '').slice(0, 24);
  var tim = bacaTim_().filter(function (t) { return t.aktif && (pilih === 'semua' || t.id === pilih); });
  if (!tim.length) throw new Error('Tim tidak ditemukan.');
  var pm = monevPemisah_(ss);
  var diubah = 0, dirapikan = 0, dilewati = 0;
  tim.forEach(function (t) {
    var tab = cfg.tab && cfg.tab[t.id];
    var sh = tab ? ss.getSheetByName(tab.nama) : null;
    if (!sh) { dilewati++; return; }
    var lebar = Math.max(sh.getLastColumn(), MONEV_KOLOM.length);
    var header = sh.getRange(1, 1, 1, lebar).getDisplayValues()[0];
    var peta = monevPetaKolom_(header);
    var jml = sh.getLastRow() - 1;

    if (peta.deadline > -1 && peta.approved > -1) {
      /* sudah lengkap: pasang ulang rumus Belum, % Realisasi, % Approved */
      if (jml < 1 || !monevUrutanBaku_(peta)) { dilewati++; return; }
      var gh = [], j = [];
      for (var i = 0; i < jml; i++) {
        var rm = monevRumusBaris_(i + 2, pm);
        gh.push([rm.belum, rm.persen]);
        j.push([rm.approved]);
      }
      sh.getRange(2, 7, jml, 2).setValues(gh);
      sh.getRange(2, 10, jml, 1).setValues(j);
      monevFormatPersen_(sh, jml);
      dirapikan++;
      return;
    }

    /* Catatan yang ditulis di kolom tanpa judul (sesudah kolom Periode) ikut dipindah ke Keterangan. */
    if (peta.keterangan < 0) {
      var akhir = -1;
      header.forEach(function (h, i) { if (String(h || '').trim()) akhir = i; });
      if (akhir > -1 && akhir + 1 < header.length) peta.keterangan = akhir + 1;
    }
    var mentah = jml > 0 ? sh.getRange(2, 1, jml, lebar).getValues() : [];
    var isi = [];
    mentah.forEach(function (r) {
      function ambil(i) {
        if (i < 0 || r[i] == null) return '';
        return typeof r[i] === 'string' ? r[i].trim() : r[i];
      }
      if (!String(ambil(peta.nama))) return;
      isi.push([ambil(peta.nama), ambil(peta.periode), ambil(peta.deadline), ambil(peta.target), ambil(peta.realisasi), ambil(peta.approved), ambil(peta.keterangan)]);
    });
    var lebarBaru = MONEV_KOLOM_LENGKAP.length;
    if (sh.getMaxColumns() < lebarBaru) sh.insertColumnsAfter(sh.getMaxColumns(), lebarBaru - sh.getMaxColumns());
    sh.getRange(1, 1, Math.max(sh.getMaxRows(), 1), Math.max(lebar, lebarBaru)).clearContent();
    sh.getRange(1, 1, 1, lebarBaru).setValues([MONEV_KOLOM_LENGKAP]);
    try { sh.setFrozenRows(1); } catch (e) { /* abaikan */ }
    if (isi.length) {
      sh.getRange(2, 1, isi.length, lebarBaru).setValues(isi.map(function (r, i) {
        var rm = monevRumusBaris_(i + 2, pm);
        return [i + 1, r[0], r[1], r[2], r[3], r[4], rm.belum, rm.persen, r[5], rm.approved, r[6]];
      }));
      monevFormatPersen_(sh, isi.length);
    }
    diubah++;
  });
  try { CacheService.getScriptCache().remove('monevTim'); } catch (e) { /* abaikan */ }
  catat_(u.nama || u.id, 'Format tab monev', pilih + ' · ' + diubah + ' diubah, ' + dirapikan + ' rumus diperbaiki, ' + dilewati + ' dilewati');
  return { ok: true, diubah: diubah, dirapikan: dirapikan, dilewati: dilewati, pemisah: pm, data: monevTimData_(true) };
}

function monevTimData_(segar) {
  var cache = null, simpan = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  if (cache && !segar) {
    simpan = cache.get('monevTim');
    if (simpan) { try { return JSON.parse(simpan); } catch (e) { /* abaikan */ } }
  }
  var p = bacaPengaturan_(), cfg = p.monevSheet || { id: '', tab: {} };
  var hasil = { ok: true, sheetId: cfg.id || '', url: cfg.id ? 'https://docs.google.com/spreadsheets/d/' + cfg.id + '/edit' : '', tim: [], kolom: MONEV_KOLOM };
  var ss = null;
  if (cfg.id) { try { ss = SpreadsheetApp.openById(cfg.id); } catch (e) { ss = null; hasil.galat = 'Spreadsheet monev tidak bisa dibuka oleh akun kantor.'; } }
  bacaTim_().forEach(function (t) {
    var info = { id: t.id, nama: t.nama, singkat: t.singkat, ketua: t.ketua, warna: t.warna, aktif: !!t.aktif, urutan: t.urutan, gid: '', ada: false, target: 0, realisasi: 0, kegiatan: [] };
    if (!t.aktif) { hasil.tim.push(info); return; }
    var tab = cfg.tab && cfg.tab[t.id];
    if (ss && tab) {
      var sh = ss.getSheetByName(tab.nama);
      if (sh) {
        info.ada = true;
        info.gid = tab.gid || '';
        var n = sh.getLastRow() - 1, lebar = Math.max(sh.getLastColumn(), MONEV_KOLOM.length);
        var header = sh.getRange(1, 1, 1, lebar).getDisplayValues()[0];
        var peta = monevPetaKolom_(header);
        info.format = peta.deadline > -1 || peta.approved > -1 ? 'lengkap' : 'ringkas';
        if (n > 0) {
          var sel = sh.getRange(2, 1, n, lebar).getDisplayValues();
          sel.forEach(function (r) {
            function ambil(i) { return i > -1 && r[i] != null ? String(r[i]).trim() : ''; }
            var nama = ambil(peta.nama);
            if (!nama) return;
            var target = monevAngka_(ambil(peta.target)), real = monevAngka_(ambil(peta.realisasi));
            var app = ambil(peta.approved);
            info.kegiatan.push({
              no: ambil(peta.no), nama: nama.slice(0, 200), target: target, realisasi: real,
              periode: ambil(peta.periode).slice(0, 60), deadline: ambil(peta.deadline).slice(0, 40),
              approved: app === '' ? null : monevAngka_(app), keterangan: ambil(peta.keterangan).slice(0, 300)
            });
            info.target += target;
            info.realisasi += real;
          });
        }
      }
    }
    hasil.tim.push(info);
  });
  if (cache) { try { cache.put('monevTim', JSON.stringify(hasil), 60); } catch (e) { /* abaikan */ } }
  return hasil;
}

/* ---- monev lama (rencana & realisasi di dalam PINTU), disimpan sebagai arsip ---- */
function monevData_(u, b) {
  var bulan = bulanSah_(b && b.bulan);
  var tim = bacaTim_();
  var semuaR = baca_('Rencana'), semuaM = baca_('Monev');
  var namaAkun = {};
  try { baca_('Akun').forEach(function (a) { namaAkun[a.id] = a.nama; }); } catch (e) { /* abaikan */ }
  var tren = [];
  for (var i = 5; i >= 0; i--) {
    var bl = bulanGeser_(bulan, -i), t = 0, r = 0;
    semuaR.forEach(function (x) { if (x.bulan === bl) t += (+x.target || 0); });
    semuaM.forEach(function (x) { if (x.bulan === bl) r += (+x.realisasi || 0); });
    tren.push({ bulan: bl, target: t, realisasi: r });
  }
  return {
    ok: true,
    bulan: bulan,
    bulanKini: bulanKini_(),
    minggu: mingguBulan_(bulan),
    mingguKini: mingguKini_(bulan),
    tim: tim.map(function (t) {
      return {
        id: t.id, nama: t.nama, singkat: t.singkat, ketua: t.ketua, ketuaNama: namaAkun[t.ketua] || '',
        warna: t.warna, urutan: +t.urutan || 0, aktif: t.aktif !== false, boleh: bolehTim_(u, t)
      };
    }),
    rencana: semuaR.filter(function (x) { return x.bulan === bulan; }).map(function (x) {
      return { id: x.id, tim: x.tim, kegiatan: x.kegiatan, satuan: x.satuan, target: +x.target || 0, catatan: x.catatan, urutan: +x.urutan || 0 };
    }).sort(function (a, c) { return a.urutan - c.urutan; }),
    monev: semuaM.filter(function (x) { return x.bulan === bulan; }).map(function (x) {
      return { id: x.id, rencana: x.rencana, tim: x.tim, minggu: +x.minggu || 0, realisasi: +x.realisasi || 0, kendala: x.kendala, status: x.status, oleh: x.oleh, diubah: x.diubah };
    }),
    tren: tren,
    adaBulanLalu: semuaR.some(function (x) { return x.bulan === bulanGeser_(bulan, -1); })
  };
}

function rapikanRencana_(x, tim, bulan, urutan) {
  var keg = String(x && x.kegiatan || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!keg) return null;
  var target = Math.round(Math.abs(+(x.target) || 0) * 100) / 100;
  if (target > 1000000) target = 1000000;
  return {
    id: String(x.id || '').replace(/[^\w-]/g, '').slice(0, 20) || idBaru_(),
    tim: tim, bulan: bulan, kegiatan: keg,
    satuan: String(x.satuan || '').trim().slice(0, 24) || 'kegiatan',
    target: String(target),
    catatan: String(x.catatan || '').trim().slice(0, 200),
    urutan: String(urutan),
    oleh: '', diubah: ''
  };
}

function simpanRencana_(u, b) {
  var tim = bacaTim_(), t = cariTim_(tim, String(b.tim || ''));
  wajibTim_(u, t);
  var bulan = bulanSah_(b.bulan);
  var masuk = (b.daftar || []).slice(0, 30);
  var baru = [], nomor = 0;
  masuk.forEach(function (x) {
    var r = rapikanRencana_(x, t.id, bulan, ++nomor);
    if (r) { r.oleh = u.nama; r.diubah = sekarang_(); baru.push(r); }
  });
  var semua = baca_('Rencana');
  var lain = semua.filter(function (x) { return !(x.tim === t.id && x.bulan === bulan); });
  tulis_('Rencana', lain.concat(baru));
  var sah = {};
  baru.forEach(function (r) { sah[r.id] = 1; });
  var monev = baca_('Monev'), sisa = monev.filter(function (m) {
    return !(m.tim === t.id && m.bulan === bulan && !sah[m.rencana]);
  });
  if (sisa.length !== monev.length) tulis_('Monev', sisa);
  catat_(u.nama, 'Ubah rencana monev', t.nama + ' · ' + bulan + ' · ' + baru.length + ' kegiatan');
  return { ok: true, monev: monevData_(u, { bulan: bulan }) };
}

function siapkanRencana_(u, b) {
  var tim = bacaTim_(), t = cariTim_(tim, String(b.tim || ''));
  wajibTim_(u, t);
  var bulan = bulanSah_(b.bulan), sumber = b.sumber === 'contoh' ? 'contoh' : 'lalu';
  var semua = baca_('Rencana');
  if (semua.some(function (x) { return x.tim === t.id && x.bulan === bulan; })) {
    throw new Error('Rencana bulan ini sudah ada. Hapus dulu isinya kalau mau diganti.');
  }
  var asal = [];
  if (sumber === 'lalu') {
    var bl = bulanGeser_(bulan, -1);
    asal = semua.filter(function (x) { return x.tim === t.id && x.bulan === bl; })
      .sort(function (a, c) { return (+a.urutan || 0) - (+c.urutan || 0); })
      .map(function (x) { return { kegiatan: x.kegiatan, satuan: x.satuan, target: x.target, catatan: x.catatan }; });
    if (!asal.length) throw new Error('Bulan lalu belum ada rencana untuk tim ini.');
  } else {
    asal = (CONTOH_RENCANA[t.id] || CONTOH_UMUM).map(function (c) { return { kegiatan: c[0], satuan: c[1], target: c[2] }; });
  }
  var nomor = 0, baru = asal.map(function (x) {
    var r = rapikanRencana_(x, t.id, bulan, ++nomor);
    r.oleh = u.nama; r.diubah = sekarang_();
    return r;
  });
  tulis_('Rencana', semua.concat(baru));
  catat_(u.nama, 'Siapkan rencana monev', t.nama + ' · ' + bulan + ' · ' + (sumber === 'lalu' ? 'salin bulan lalu' : 'contoh') + ' · ' + baru.length + ' kegiatan');
  return { ok: true, monev: monevData_(u, { bulan: bulan }) };
}

function simpanRealisasi_(u, b) {
  var tim = bacaTim_(), t = cariTim_(tim, String(b.tim || ''));
  wajibTim_(u, t);
  var bulan = bulanSah_(b.bulan);
  var daftarMinggu = mingguBulan_(bulan), minggu = Math.round(+b.minggu || 0);
  if (!(minggu >= 1 && minggu <= daftarMinggu.length)) throw new Error('Minggu tidak sah untuk bulan ' + bulan + '.');
  var rencana = baca_('Rencana').filter(function (x) { return x.tim === t.id && x.bulan === bulan; });
  if (!rencana.length) throw new Error('Rencana bulan ini belum disusun.');
  var sah = {};
  rencana.forEach(function (r) { sah[r.id] = 1; });
  var isian = {};
  (b.isi || []).slice(0, 30).forEach(function (x) {
    var rid = String(x && x.rencana || '');
    if (!sah[rid]) return;
    var nilai = Math.round(Math.abs(+(x.realisasi) || 0) * 100) / 100;
    isian[rid] = {
      realisasi: String(nilai > 1000000 ? 1000000 : nilai),
      kendala: String(x.kendala || '').replace(/\s+/g, ' ').trim().slice(0, 300),
      status: /^(jalan|selesai|kendala|belum)$/.test(String(x.status || '')) ? String(x.status) : 'jalan'
    };
  });
  var semua = baca_('Monev');
  var sisa = semua.filter(function (m) { return !(m.tim === t.id && m.bulan === bulan && +m.minggu === minggu && isian[m.rencana]); });
  var baru = Object.keys(isian).map(function (rid) {
    return {
      id: idBaru_(), rencana: rid, tim: t.id, bulan: bulan, minggu: String(minggu),
      realisasi: isian[rid].realisasi, kendala: isian[rid].kendala, status: isian[rid].status,
      oleh: u.nama, diubah: sekarang_()
    };
  });
  tulis_('Monev', sisa.concat(baru));
  catat_(u.nama, 'Isi monev mingguan', t.nama + ' · ' + bulan + ' minggu ' + minggu + ' · ' + baru.length + ' kegiatan');
  return { ok: true, monev: monevData_(u, { bulan: bulan }) };
}

function simpanTim_(u, b) {
  wajibPeran_(u, 'pengelola');
  var x = b.tim || {};
  var id = String(x.id || '').replace(/[^\w-]/g, '').toLowerCase().slice(0, 24) || ('t' + idBaru_().slice(0, 6));
  var nama = String(x.nama || '').trim().slice(0, 100);
  if (!nama) throw new Error('Nama tim wajib diisi.');
  var daftar = bacaTim_(), lama = null;
  daftar.forEach(function (t) { if (t.id === id) lama = t; });
  var obj = lama || { id: id, urutan: String(daftar.length + 1) };
  obj.nama = nama;
  obj.singkat = String(x.singkat || '').trim().slice(0, 160);
  obj.ketua = rapikanId_(x.ketua);
  obj.warna = /^#[0-9a-fA-F]{6}$/.test(String(x.warna || '')) ? x.warna : (obj.warna || '#1C5AA3');
  obj.aktif = x.aktif !== false;
  if (x.urutan) obj.urutan = String(Math.max(1, Math.round(+x.urutan || 1)));
  if (!lama) daftar.push(obj);
  tulis_('Tim', daftar);
  catat_(u.nama, lama ? 'Ubah tim monev' : 'Tambah tim monev', nama + (obj.ketua ? ' · ketua ' + obj.ketua : ' · ketua belum diatur'));
  return { ok: true, data: monevTimData_(true) };
}

function hapusTim_(u, b) {
  wajibPeran_(u, 'pengelola');
  var id = String(b.id || '').replace(/[^\w-]/g, '').slice(0, 24);
  var dipakai = baca_('Rencana').some(function (x) { return x.tim === id; });
  if (dipakai) throw new Error('Tim ini sudah punya rencana monev. Nonaktifkan saja supaya riwayatnya tidak hilang.');
  var daftar = bacaTim_().filter(function (t) { return t.id !== id; });
  tulis_('Tim', daftar);
  catat_(u.nama, 'Hapus tim monev', id);
  return { ok: true, data: monevTimData_(true) };
}

/* =====================================================================
   UTILITAS
   ===================================================================== */
function props_() { return PropertiesService.getScriptProperties(); }
function zona_() { return ZONA; }
/* ===================== Bukti dukung evaluasi =====================
   Satu berkas Drive bisa dipasang di banyak butir dan banyak evaluasi
   (ZI, PEKPPP, SAKIP, PPID). Yang disimpan di sini hanya pemasangannya;
   instrumen tiap evaluasi ada di assets/js/evaluasi.js di situs. */
function buktiData_() {
  return { ok: true, bukti: baca_('Bukti') };
}

/* Memasang satu atau beberapa berkas ke banyak butir dalam sekali kirim.
   paket: [{url, judul, catatan, tujuan: [{evaluasi, butir, syarat}]}] */
function buktiPasang_(u, paket) {
  var waktu = sekarang_(), rapi = [], jumlah = 0;
  paket.forEach(function (p) {
    var url = String(p.url || '').trim(), berkas = idDrive_(url);
    if (!berkas) throw new Error('Tempel tautan Google Drive berkas atau foldernya (yang memuat /file/d/… atau /folders/…).');
    var jenis = /\/folders\//.test(url) ? 'folder' : 'berkas', tujuan = [];
    (p.tujuan || []).forEach(function (t) {
      var x = {
        evaluasi: String(t.evaluasi || '').trim().slice(0, 40),
        butir: String(t.butir || '').trim().slice(0, 40),
        syarat: String(t.syarat == null ? '' : t.syarat).trim().slice(0, 6)
      };
      if (x.evaluasi && x.butir) tujuan.push(x);
    });
    jumlah += tujuan.length;
    if (tujuan.length) rapi.push({
      url: url.slice(0, 400), berkas: berkas, jenis: jenis, tujuan: tujuan,
      judul: String(p.judul || '').trim().slice(0, 200) || (jenis === 'folder' ? 'Folder bukti dukung' : 'Berkas bukti dukung'),
      catatan: String(p.catatan || '').trim().slice(0, 300)
    });
  });
  if (!jumlah) throw new Error('Pilih dulu butir mana yang memakai berkas ini.');
  if (jumlah > 300) throw new Error('Terlalu banyak butir sekaligus. Pilih paling banyak 300.');

  var daftar = baca_('Bukti'), ada = {}, baru = [], lewat = 0;
  daftar.forEach(function (x) { ada[x.evaluasi + '|' + x.butir + '|' + x.syarat + '|' + x.berkas] = true; });
  rapi.forEach(function (p) {
    var n = 0, contoh = '';
    p.tujuan.forEach(function (t) {
      var kunci = t.evaluasi + '|' + t.butir + '|' + t.syarat + '|' + p.berkas;
      if (ada[kunci]) { lewat++; return; }
      ada[kunci] = true;
      var id = idBaru_();
      daftar.push({
        id: id, evaluasi: t.evaluasi, butir: t.butir, syarat: t.syarat,
        berkas: p.berkas, jenis: p.jenis, judul: p.judul, url: p.url,
        catatan: p.catatan, oleh: u.id, diubah: waktu
      });
      baru.push(id); n++;
      if (!contoh) contoh = t.evaluasi + ' ' + t.butir;
    });
    p.catat = n ? p.judul + ' · ' + n + ' butir (' + contoh + (n > 1 ? ', dll' : '') + ')' : '';
  });
  if (!baru.length) throw new Error('Berkas itu sudah terpasang di semua butir yang dipilih.');
  tulis_('Bukti', daftar);
  if (rapi.length === 1) catat_(u.nama || u.id, 'Pasang bukti dukung', rapi[0].catat);
  else catat_(u.nama || u.id, 'Isi otomatis bukti dukung', rapi.length + ' berkas · ' + baru.length + ' butir');
  return { ok: true, bukti: daftar, dipasang: baru.length, lewat: lewat, baru: baru };
}

function buktiPaket_(u, b) {
  if (!b.paket || !b.paket.length) throw new Error('Belum ada berkas yang dipilih.');
  return buktiPasang_(u, b.paket);
}

function buktiSimpan_(u, b) {
  if (!b.id) return buktiPasang_(u, [{
    url: b.url, judul: b.judul, catatan: b.catatan,
    tujuan: b.tujuan && b.tujuan.length ? b.tujuan : [{ evaluasi: b.evaluasi, butir: b.butir, syarat: b.syarat }]
  }]);

  /* ubah: satu baris, atau (semua) setiap butir yang memakai berkas yang sama */
  var url = String(b.url || '').trim(), berkas = idDrive_(url);
  if (!berkas) throw new Error('Tempel tautan Google Drive berkas atau foldernya (yang memuat /file/d/… atau /folders/…).');
  var jenis = /\/folders\//.test(url) ? 'folder' : 'berkas', waktu = sekarang_(), daftar = baca_('Bukti'), baris = null;
  var judul = String(b.judul || '').trim().slice(0, 200) || (jenis === 'folder' ? 'Folder bukti dukung' : 'Berkas bukti dukung');
  daftar.forEach(function (x) { if (x.id === String(b.id)) baris = x; });
  if (!baris) throw new Error('Bukti tidak ditemukan.');
  if (baris.oleh && baris.oleh !== u.id) wajibPeran_(u, 'pengelola');
  var lama = baris.berkas, diubah = 0, lewat = 0, terpakai = {};
  daftar.forEach(function (x) {
    if (x !== baris && !(b.semua && x.berkas === lama && x.butir !== '_rujukan')) return;
    if (x !== baris && x.oleh && x.oleh !== u.id && !buktiPengelola_(u)) { lewat++; return; }
    x.berkas = berkas; x.jenis = jenis; x.judul = judul; x.url = url.slice(0, 400); x.diubah = waktu;
    if (x === baris) x.catatan = String(b.catatan || '').trim().slice(0, 300);
    diubah++;
  });
  /* berkas penggantinya mungkin sudah terpasang di butir yang sama */
  if (berkas !== lama) daftar = daftar.filter(function (x) {
    var k = x.evaluasi + '|' + x.butir + '|' + x.syarat + '|' + x.berkas;
    if (x.berkas === berkas && terpakai[k]) return false;
    terpakai[k] = true;
    return true;
  });
  tulis_('Bukti', daftar);
  catat_(u.nama || u.id, 'Ubah bukti dukung', baris.evaluasi + ' ' + baris.butir + (diubah > 1 ? ' dan ' + (diubah - 1) + ' butir lain' : '') + ' · ' + judul);
  return { ok: true, bukti: daftar, dipasang: 0, lewat: lewat, diubah: diubah };
}
function buktiPengelola_(u) { try { wajibPeran_(u, 'pengelola'); return true; } catch (e) { return false; } }

/* id: satu baris · ids: beberapa baris (lepas di semua butir, atau urungkan) */
function buktiHapus_(u, b) {
  var minta = {}, sisa = [], kena = [], lewat = 0, kelola = buktiPengelola_(u);
  (b.ids && b.ids.length ? b.ids : [b.id]).forEach(function (id) { if (id) minta[String(id)] = true; });
  baca_('Bukti').forEach(function (x) {
    if (!minta[x.id]) { sisa.push(x); return; }
    if (x.oleh && x.oleh !== u.id && !kelola) { lewat++; sisa.push(x); return; }
    kena.push(x);
  });
  if (!kena.length) {
    if (lewat) wajibPeran_(u, 'pengelola');
    throw new Error('Bukti tidak ditemukan.');
  }
  tulis_('Bukti', sisa);
  catat_(u.nama || u.id, 'Lepas bukti dukung', kena[0].evaluasi + ' ' + kena[0].butir + (kena.length > 1 ? ' dan ' + (kena.length - 1) + ' butir lain' : '') + ' · ' + kena[0].judul);
  return { ok: true, bukti: sisa, dilepas: kena.length, lewat: lewat };
}

function sekarang_() { return Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd HH:mm'); }
function parseWaktu_(s) {
  var m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null;
}
function idDrive_(url) {
  var u = String(url || '').trim();
  var m = u.match(/\/folders\/([\w-]{15,})/) || u.match(/\/d\/([\w-]{15,})/) || u.match(/[?&]id=([\w-]{15,})/);
  if (m) return m[1];
  return /^[\w-]{20,}$/.test(u) ? u : '';
}
function hex_(bytes) { return bytes.map(function (x) { return ('0' + (x & 0xff).toString(16)).slice(-2); }).join(''); }

function denganKunci_(fn, ms) {
  var lock = LockService.getScriptLock();
  lock.waitLock(ms || 25000);
  /* tulisan harus sampai ke lembar sebelum kunci dilepas; kalau tidak, pemegang berikutnya menimpa baris yang sama */
  try { return fn(); } finally { try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
}
/* pembatas untuk aksi tanpa akun: paling banyak n per menit */
function batasi_(kunci, n) {
  var c = CacheService.getScriptCache(), k = 'batas:' + kunci + ':' + Math.floor(Date.now() / 60000), i = +(c.get(k) || 0);
  if (i >= n) throw new Error('Sedang ramai. Coba lagi satu menit lagi.');
  c.put(k, String(i + 1), 120);
}

function pesan_(t) { console.log(t); }

function pesanGalat_(err) {
  var t = String(err && err.message || err);
  if (/permission|authoriz|izin/i.test(t) && /Drive|UrlFetch|ScriptApp|Spreadsheet/i.test(t))
    return 'Apps Script belum diberi izin. Buka editor Apps Script, jalankan fungsi pasang, lalu klik Izinkan.';
  if (/Lock|timed out waiting/i.test(t)) return 'Server sedang sibuk. Coba lagi beberapa detik lagi.';
  /* galat Google memuat id spreadsheet dan jawaban ini dibaca umum; halaman latihan mencoba ulang bila ada kata "coba lagi" */
  if (/Service [A-Z]\w+|Service invoked|We're sorry|Unexpected error/.test(t)) { console.error(t); return 'Server Google sedang bermasalah. Coba lagi beberapa menit lagi.'; }
  return t;
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function teksJson_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }
