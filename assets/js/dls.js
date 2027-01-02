/* =====================================================================
   PINTU Kukar — DLS Filehouse (Diseminasi & Layanan Statistik)
   Isi halaman Kategori › DLS › DLS Filehouse (#/dls).
   Meniru alur halaman Publikasi DLS Filehouse BPS Kaltim, untuk BPS Kukar.

   Cara mengisi: tempel link di kolom yang masih "" lalu simpan.
   Kolom kosong tampil sebagai "Belum diatur" — tidak ada link palsu.
   - template / submit : link dokumen template dan Google Form pengiriman
   - bahan[].url       : folder Google Drive
   - statusSheet       : ID atau link Google Sheet status publikasi ARC.
                         Sheet harus dibagikan "Siapa saja yang memiliki link".
                         Baris 1 = judul kolom (mis. Judul Publikasi, Nomor Katalog,
                         Nomor Publikasi, Tim Penyusun, SPRP, Draft, SPNSR, Status,
                         Target Rilis).
   - dashboard         : link "embed" Looker Studio (opsional)
   ===================================================================== */
window.PINTU_DLS = {
  satker: "BPS Kabupaten Kutai Kartanegara",
  kode: "6403",

  publikasi: {
    pengantar: "Semua proses penerbitan publikasi BPS Kukar terpusat di satu halaman: kirim SPRP, draft, dan SPNSR, ambil template, lalu pantau statusnya. Tidak perlu lagi kirim lewat WhatsApp atau flashdisk.",
    langkah: [
      {
        no: "01", nama: "SPRP", lengkap: "Surat Permintaan/Pengesahan Rancangan Publikasi",
        batas: "5 hari kerja sebelum tanggal rilis",
        ket: "Nomor publikasi baru keluar setelah SPRP diinput ke Portal Publikasi oleh tim DLS.",
        template: "https://docs.google.com/document/d/14-sT75NcYLh68JhZgtv8oJ3lHNbsXxbeMKfSPv3PWzE/edit?usp=sharing",
        submit: "https://docs.google.com/forms/d/e/1FAIpQLSfNYWHYOhnKpadNmMJioj-3gHYIwN8GKZufAqcKDzvcuWRYCA/viewform?usp=pp_url&entry.649143980=01+SPRP+%28Surat+Permintaan%2FPengesahan+Rancangan+Publikasi%29"
      },
      {
        no: "02", nama: "Draft Publikasi", lengkap: "Naskah publikasi",
        batas: "5 hari kerja sebelum tanggal rilis",
        ket: "Draft diperiksa tim DLS sebelum diunggah ke Portal Publikasi.",
        template: "",
        submit: "https://docs.google.com/forms/d/e/1FAIpQLSfNYWHYOhnKpadNmMJioj-3gHYIwN8GKZufAqcKDzvcuWRYCA/viewform?usp=pp_url&entry.649143980=02+Draft+Publikasi"
      },
      {
        no: "03", nama: "SPNSR", lengkap: "Surat Pernyataan Rilis Publikasi",
        batas: "3 hari kerja sebelum tanggal rilis",
        ket: "Tanggal ini juga batas akhir tim DLS mengunggah ke Portal Publikasi.",
        template: "https://docs.google.com/document/d/1xskqZL6DkwF2kE0tX75HyF6aHEoCoUl3IkiIy4GrO9o/edit?usp=sharing",
        submit: "https://docs.google.com/forms/d/e/1FAIpQLSfNYWHYOhnKpadNmMJioj-3gHYIwN8GKZufAqcKDzvcuWRYCA/viewform?usp=pp_url&entry.649143980=03+SPNSR+%28Surat+Pernyataan+Rilis+Publikasi%29"
      }
    ],
    bahan: [
      { nama: "Pedoman Pembuatan Publikasi", ket: "Aturan tata letak, isi, dan kelengkapan publikasi", ikon: "book", url: "https://drive.google.com/drive/folders/1PkLAGuMIpcpiR-2m1RlFM2dvwjgFpgM7?usp=sharing" },
      { nama: "Template Logo", ket: "Logo BPS dan logo pendukung untuk kover", ikon: "image", url: "https://drive.google.com/drive/folders/1yOepJCyPTGHCfs0hzvmwc0iJNQRaXKMd?usp=sharing" },
      { nama: "Barcode ISSN", ket: "Barcode ISSN publikasi BPS Kukar", ikon: "grid", url: "https://drive.google.com/drive/folders/1Mj1God3y69D7oR-AuNNcgkZ83aSTUsFI?usp=sharing" },
      { nama: "Administrasi", ket: "Template SPRP, SPNSR, dan surat pendukung", ikon: "clipboard", url: "https://drive.google.com/drive/folders/1yOVRufc7sJ62P_u67SYzPvN05tAMSbB-?usp=sharing" },
      { nama: "Hasil Pemeriksaan Publikasi", ket: "Catatan revisi dari tim DLS per publikasi", ikon: "shield", url: "https://drive.google.com/drive/folders/1jAUufkf4BMtuTRZdLIUL_q7CYRWrqqck?usp=sharing" }
    ],
    statusSheet: "1S2bh6Cu5xw7MBY6tgyqcnr314y5ouZMuqg7mTro1i2M",
    dashboard: "",

    /* Nomor katalog: contoh yang benar-benar dipakai publikasi BPS Kukar
       (dicek dari kukarkab.bps.go.id, Desember 2026). */
    katalog: [
      { no: "1102001.6403", judul: "Kabupaten Kutai Kartanegara Dalam Angka" },
      { no: "9302021.6403", judul: "Produk Domestik Regional Bruto Kabupaten Kutai Kartanegara Menurut Lapangan Usaha" },
      { no: "1102001.6403010", judul: "Kecamatan Samboja Dalam Angka" },
      { no: "1102001.6403011", judul: "Kecamatan Samboja Barat Dalam Angka" },
      { no: "1102001.6403020", judul: "Kecamatan Muara Jawa Dalam Angka" },
      { no: "1102001.6403030", judul: "Kecamatan Sanga-Sanga Dalam Angka" },
      { no: "1102001.6403060", judul: "Kecamatan Muara Muntai Dalam Angka" },
      { no: "1102001.6403150", judul: "Kecamatan Muara Kaman Dalam Angka" }
    ],
    katalogLengkap: "https://dls6400.wixsite.com/dls-filehouse/publikasi"
  },

  /* Halaman DLS lain. url "#/..." membuka halaman PINTU sendiri. */
  lainnya: [
    { nama: "Pelayanan Statistik Terpadu (PST)", ket: "Rekap layanan PST: jumlah, topik, lama, dan nilai kepuasan", ikon: "users", url: "#/layanan" },
    { nama: "Website BPS Kukar", ket: "Template tabel statistik, popup, dan infografis website", ikon: "globe", url: "" },
    { nama: "Standar Pelayanan & Evaluasi", ket: "Bukti ZI, PEKPPP, dan evaluasi lain", ikon: "shield", url: "#/evaluasi" },
    { nama: "Publikasi BPS Kukar", ket: "Daftar publikasi yang sudah rilis di website", ikon: "book", url: "https://kukarkab.bps.go.id/id/publication" }
  ]
};
