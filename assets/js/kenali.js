/* Satu Bukti: mengenali jenis dokumen dari nama berkasnya, supaya butir yang memintanya langsung tercentang.
   Tiap baris: id dokumen (sama dengan bersama.js) -> daftar pola. Semua kata dalam satu pola harus ada di nama berkas;
   "a/b" = salah satu, "-kata" = tidak boleh ada, "kata*" = awalan. Pola yang lebih khusus menang. */
(function (global) {
  "use strict";
  var POLA = {
    "renstra": ["renstra -reviu -notula -undangan", "rencana strategis -reviu -notula -undangan"],
    "reviu-renstra": ["reviu/review renstra", "reviu/review rencana strategis", "notula renstra"],
    "renja": ["renja", "rkt -zi", "rencana kerja tahunan", "rencana kinerja tahunan"],
    "pk": ["perjanjian kinerja -notula -monitoring -capaian -undangan", "penetapan kinerja -individu -notula", "pk 2025/2026/2027 -notula"],
    "lakin": ["lakin -notula -unggah -undangan", "lkjip -notula", "lkj -notula", "lkip -notula", "laporan kinerja -notula -unggah -undangan -triwulan*"],
    "unggah-lakin": ["unggah/upload lakin", "unggah/upload laporan kinerja", "bukti kirim lakin"],
    "notula-pk": ["notul* perjanjian kinerja", "notul* pk", "notul* target kinerja", "kertas kerja target"],
    "monev-kinerja": ["fra", "form rencana aksi", "capaian kinerja triwulan*", "monitoring capaian kinerja", "monev kinerja", "pemantauan kinerja", "pengukuran kinerja triwulan*", "monitoring perjanjian kinerja", "realisasi/capaian iku", "bukti dukung iku"],
    "iku": ["indikator kinerja utama -realisasi -capaian", "iku -realisasi -capaian -tw -triwulan*", "reviu/review iku"],
    "pedoman-sakip": ["pedoman sakip", "pedoman evaluasi sakip/akip", "perka/peraturan sakip"],
    "regulasi-sakip": ["perpres 29 2014", "permenpan* 88 2021"],
    "sop-data-kinerja": ["sop data kinerja", "sop pengumpulan data kinerja", "sop pengukuran kinerja"],
    "sk-tim-sakip": ["sk sakip", "sk tim sakip", "sk akuntabilitas kinerja"],
    "kompetensi-sakip": ["sertifikat sakip", "diklat/pelatihan sakip"],
    "skp": ["skp", "sasaran kinerja pegawai", "kipapp -mph"],
    "mph": ["mph", "matriks peran hasil"],
    "penjenjangan": ["pohon kinerja", "cascading", "penjenjangan kinerja"],
    "dipa": ["dipa", "pok 2025/2026/2027", "rka k l", "rkakl", "petunjuk operasional kegiatan"],
    "renaksi": ["rencana aksi pk", "rencana aksi perjanjian kinerja", "renaksi -zi", "kerangka acuan kerja", "kak 2025/2026/2027"],
    "notula-lakin": ["notul* lakin", "notul* laporan kinerja", "notul* lkjip"],
    "lhe-akip": ["lhe", "laporan hasil evaluasi akip/sakip", "tindak lanjut lhe/akip/sakip"],
    "kke": ["lke akip/sakip", "kke akip/sakip", "kertas kerja evaluasi"],
    "ti-kinerja": ["simonev", "aplikasi pengukuran kinerja"],
    "penghargaan-pegawai": ["employee of the month", "pegawai terbaik/teladan", "penghargaan pegawai"],
    "penghargaan-layanan": ["reward punishment", "penghargaan petugas", "sanksi petugas"],
    "penghargaan-organisasi": ["piagam", "penghargaan satker/organisasi/kantor"],
    "sk-sp": ["sk standar pelayanan", "standar pelayanan -maklumat -reviu -review -fkp -publikasi -notula", "standar layanan pst"],
    "kompensasi": ["kompensasi layanan/pelayanan/pst", "mekanisme kompensasi"],
    "fkp": ["fkp pst/pelayanan/standar/sp", "forum konsultasi publik -regsosek", "fgd standar pelayanan"],
    "reviu-sp": ["reviu/review/evaluasi standar pelayanan"],
    "maklumat": ["maklumat"],
    "publikasi-sp": ["publikasi standar pelayanan", "publikasi maklumat"],
    "sippn": ["sippn"],
    "skd": ["skd -publikasi -tindak -rtl", "survei kebutuhan data -publikasi -tindak", "skm -publikasi -tindak", "survei kepuasan -publikasi -tindak"],
    "publikasi-skd": ["publikasi/poster/infografis skd/skm", "publikasi hasil survei kepuasan"],
    "rtl-skd": ["tindak lanjut skd/skm", "rtl skd/skm", "tindak lanjut survei kepuasan"],
    "pelayanan-prima": ["pelayanan prima", "service excellence"],
    "kode-etik": ["kode etik", "kode perilaku"],
    "sarpras-rentan": ["disabilitas", "kelompok rentan", "ramah difabel"],
    "front-office": ["front office", "meja layanan", "ruang layanan ppid/pst"],
    "foto-pst": ["foto pst", "foto ruang pst/pelayanan", "dokumentasi pst"],
    "evakuasi": ["evakuasi", "keadaan darurat", "peringatan dini"],
    "jam-layanan": ["jam layanan/pelayanan"],
    "layanan-digital": ["layanan digital", "pst daring/online", "romantik", "silastik"],
    "lapor-admin": ["admin lapor", "admin sp4n", "akun sp4n/lapor"],
    "sk-pengaduan": ["sk pengaduan", "sk sp4n", "sk pengelola pengaduan"],
    "lap-pengaduan": ["laporan pengaduan", "laporan pengelolaan pengaduan", "rekap pengaduan"],
    "sarana-pengaduan": ["kotak saran", "kotak pengaduan", "sarana/media pengaduan", "spanduk pengaduan"],
    "kebijakan-pengaduan": ["sop pengaduan", "sop penanganan pengaduan", "kebijakan pengaduan"],
    "wbs": ["wbs", "whistle*", "pelaporan pelanggaran"],
    "kampanye-integritas": ["kampanye integritas", "kampanye gratifikasi", "gratifikasi", "anti korupsi", "antikorupsi"],
    "inovasi": ["inovasi -aplikasi"],
    "monev-ti": ["monev/monitoring/evaluasi teknologi informasi", "monev/monitoring/evaluasi ti"],
    "daftar-ti": ["daftar aplikasi", "daftar penerapan ti", "daftar sistem informasi"],
    "simpeg": ["simpeg", "sijafung"],
    "medsos": ["media sosial", "medsos", "instagram"],
    "sk-ppid": ["sk/keputusan ppid", "sk unit pendukung ppid", "sk pejabat pengelola informasi"],
    "profil-ppid": ["profil ppid", "struktur ppid"],
    "menu-ppid": ["menu/dashboard ppid", "website/web/situs ppid"],
    "dip": ["dip", "daftar informasi publik -dikecualikan -register -permohonan"],
    "dik": ["dik", "informasi dikecualikan", "informasi yang dikecualikan", "uji konsekuensi"],
    "slip": ["standar layanan informasi", "slip ppid", "sop ppid", "sop layanan/pelayanan informasi", "sop permintaan/permohonan/keberatan informasi"],
    "formulir-ppid": ["formulir permohonan/permintaan/keberatan", "formulir ppid", "formulir informasi", "register permohonan"],
    "saluran-info": ["saluran informasi", "saluran permintaan/permohonan informasi"],
    "pengumuman-info": ["papan pengumuman", "media pengumuman"],
    "monev-kip": ["monev/monitoring/evaluasi keterbukaan informasi", "monev kip"],
    "laporan-layanan-info": ["laporan layanan/pelayanan informasi", "laporan ppid", "laporan tahunan ppid"],
    "profil": ["profil bps", "profil kantor", "profil satker", "profil badan publik", "struktur organisasi -ppid"],
    "lhkpn": ["lhkpn", "lhkasn", "harta kekayaan"],
    "program": ["ringkasan program", "program kegiatan 2025/2026/2027", "matriks/jadwal kegiatan 2025/2026/2027"],
    "lapkeu": ["laporan keuangan", "lra", "neraca", "calk", "realisasi anggaran", "arus kas", "daftar aset"],
    "pengadaan": ["pengadaan barang/jasa", "rup 2025/2026/2027", "sirup", "rencana umum pengadaan"],
    "regulasi": ["daftar peraturan/keputusan/kebijakan/regulasi"],
    "serta-merta": ["serta merta"],
    "keberatan": ["tata cara permohonan/permintaan/keberatan informasi", "alur keberatan", "tata cara keberatan"],
    "anggaran-ppid": ["anggaran ppid"],
    "sk-agen": ["sk agen perubahan", "sk agent of change"],
    "lap-agen": ["laporan agen perubahan", "agen perubahan -sk"],
    "rencana-zi": ["rencana kerja zi", "rencana zona integritas", "rencana aksi zi", "renaksi zi", "rencana kerja zona integritas", "rencana pembangunan zi/zona"],
    "monev-zi": ["monev/monitoring/evaluasi/laporan zi", "monev/monitoring/evaluasi/laporan zona integritas", "rapat/notul* zi", "rapat/notul* zona integritas"],
    "rapat-rutin": ["rapat rutin", "weekly briefing", "rapat bulanan", "rapat pegawai"],
    "budaya-kerja": ["budaya kerja", "berakhlak"],
    "sop": ["sop"],
    "abk": ["abk", "analisis beban kerja", "analisis kebutuhan pegawai", "analisis jabatan", "anjab"],
    "notula-sdm": ["baperjakat", "notul* kepegawaian", "notul* pembinaan pegawai/kepegawaian"],
    "sk-mutasi": ["sk mutasi", "sk rotasi", "rotasi internal", "mutasi internal"],
    "kesenjangan": ["kesenjangan kompetensi", "gap kompetensi"],
    "tna": ["tna", "analisis kebutuhan pelatihan/diklat", "rencana pengembangan kompetensi", "training need*"],
    "diklat": ["rekap diklat/pelatihan -petugas", "laporan diklat/pelatihan -petugas", "sertifikat pelatihan"],
    "disiplin": ["disiplin -pelanggaran", "rekap absensi/presensi/kehadiran pegawai", "penegakan disiplin"],
    "pelanggaran": ["jumlah pelanggaran", "ringkasan pelanggaran", "rekap pelanggaran"],
    "mr": ["manajemen risiko -sosialisasi", "register risiko", "peta risiko"],
    "sosialisasi-spip": ["sosialisasi spip", "sosialisasi manajemen risiko", "internalisasi spip", "spip"],
    "bk": ["benturan kepentingan", "conflict of interest"],
    "spbe": ["spbe"],
    "ti-inovasi": ["aplikasi inovasi", "inovasi aplikasi"]
  };
  var siap = null;
  function norm(s) { return " " + String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|zip)$/, "").replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2").replace(/[^a-z0-9]+/g, " ").trim() + " "; }
  function ada(teks, kata) { return kata.slice(-1) === "*" ? teks.indexOf(" " + kata.slice(0, -1)) > -1 : teks.indexOf(" " + kata + " ") > -1; }
  function siapkan() {
    siap = [];
    Object.keys(POLA).forEach(function (id) {
      POLA[id].forEach(function (p) {
        var x = { id: id, perlu: [], larang: [] };
        p.split(" ").forEach(function (k) { if (k.charAt(0) === "-") x.larang.push(k.slice(1)); else x.perlu.push(k.split("/")); });
        siap.push(x);
      });
    });
  }
  var BUKAN = ["surat tugas", "undangan", "spd", "kuitansi", "kwitansi", "daftar hadir"];
  function nilaiPola(t, x) {
    var n = 0, i;
    for (i = 0; i < x.perlu.length; i++) {
      var k = "", l = x.perlu[i];
      for (var j = 0; j < l.length; j++) if (ada(t, l[j])) { k = l[j]; break; }
      if (!k) return 0;
      n += /^\d+$/.test(k) ? 1 : k.replace("*", "").length + 2;
    }
    for (i = 0; i < x.larang.length; i++) if (ada(t, x.larang[i])) return 0;
    return n;
  }
  function daftar(t) {
    var per = {}, hasil = [];
    if (!siap) siapkan();
    if (t.length < 4 || BUKAN.some(function (b) { return t.indexOf(" " + b + " ") > -1; })) return hasil;
    siap.forEach(function (x) { var n = nilaiPola(t, x); if (n > (per[x.id] || 0)) per[x.id] = n; });
    Object.keys(per).forEach(function (id) { hasil.push({ id: id, nilai: per[id] }); });
    return hasil.sort(function (a, b) { return b.nilai - a.nilai; });
  }
  /* -> [{id, nilai}] urut dari yang paling cocok; nilai = banyaknya huruf nama yang terjelaskan */
  function dokumen(nama) { return daftar(norm(nama)); }
  /* teks = nama yang sudah dirapikan (mesin.teks); hasilnya 0 kalau nama itu lebih cocok untuk dokumen lain */
  function cocok(teks, id) {
    if (!siap) siapkan();
    if (!siap.some(function (x) { return x.id === id && nilaiPola(teks, x); })) return 0;
    var d = daftar(teks), n = 0;
    d.forEach(function (x) { if (x.id === id) n = x.nilai; });
    return n && d[0].nilai <= n ? n : 0;
  }
  function semua() { return Object.keys(POLA); }
  global.PintuKenali = { dokumen: dokumen, cocok: cocok, semua: semua, norm: norm };
})(typeof window !== "undefined" ? window : globalThis);
