/* =====================================================================
   PINTU Kukar — game "Liga Statistik" (sepak bola), bagian data.
   Tim dan pemain intinya mengikuti SK Tim Kerja BPS Kabupaten Kutai
   Kartanegara tahun 2026. Nama pegawai TIDAK ditulis di sini karena kode
   situs ini publik: anggota tim disebut dengan id petarung Adu Jurus, dan
   namanya baru dipasangkan sesudah masuk ke PINTU.
   ===================================================================== */
(function () {
  "use strict";
  const G = typeof window !== "undefined" ? window : global.window, L = G.PINTU_LAGA;
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!L.efek) L.efek = { BENDA: {} }; /* laga-stat dipakai hanya untuk menggambar grafik datar */

  /* inti: anggota sesuai SK, ketua paling depan. dekat: tim yang paling sering bekerja sama, asal pemain pinjaman.
     w: [utama, kedua, angka] · p: motif jersey · t: jersey tandang */
  const TIM = [
    { id: "produksi", nama: "Statistik Produksi", s: "PRO", w: ["#0B5A34", "#FACC15", "#FFFFFF"], t: ["#FACC15", "#0B5A34", "#0B3D24"], p: "selempang", l: "padi", inti: ["kembar", "prisma", "planet", "petasan", "roket", "ulin"], dekat: ["distribusi", "neraca", "sosial"] },
    { id: "sektoral", nama: "Sektoral dan Desa Cantik", s: "SEK", w: ["#D9480F", "#1F2937", "#FFFFFF"], t: ["#1F2937", "#F97316", "#FDBA74"], p: "gradasi", l: "desa", inti: ["naga", "musim", "kompas", "surya", "teh", "meteran", "embun", "grafik", "tugu", "listrik", "pesut", "salin", "fajar", "kelopak", "tenggat"], dekat: ["diseminasi", "ipds"] },
    { id: "sosial", nama: "Statistik Sosial", s: "SOS", w: ["#1D4ED8", "#FFFFFF", "#FFFFFF"], t: ["#F8FAFC", "#1D4ED8", "#1E3A8A"], p: "garis", l: "orang", inti: ["nova", "buku", "kipas", "uap", "magnet"], dekat: ["sakip", "neraca", "produksi"] },
    { id: "distribusi", nama: "Distribusi dan Harga", s: "DIS", w: ["#E0A100", "#1C1917", "#1C1917"], t: ["#292524", "#FACC15", "#FDE68A"], p: "belang", l: "harga", inti: ["bintang", "baja", "ombak", "meteran", "kelopak"], dekat: ["produksi", "neraca", "sosial"] },
    { id: "neraca", nama: "Neraca Wilayah dan Analisis", s: "NER", w: ["#0E7490", "#FDE68A", "#FFFFFF"], t: ["#FDE68A", "#0E7490", "#134E4A"], p: "belah", l: "neraca", inti: ["kado", "waktu", "embun", "teh"], dekat: ["distribusi", "produksi", "sosial"] },
    { id: "ipds", nama: "Integrasi Pengolahan dan Inovasi", s: "IPD", w: ["#6D28D9", "#22D3EE", "#FFFFFF"], t: ["#CFFAFE", "#6D28D9", "#4C1D95"], p: "sirkuit", l: "chip", inti: ["pesut", "salin", "tenggat", "grafik"], dekat: ["diseminasi", "sektoral", "humas"] },
    { id: "diseminasi", nama: "Diseminasi dan Layanan", s: "DLS", w: ["#0F766E", "#F8FAFC", "#FFFFFF"], t: ["#F8FAFC", "#0F766E", "#0F766E"], p: "lengan", l: "buku", inti: ["tugu", "kompas"], dekat: ["humas", "ipds", "sektoral", "umum"] },
    { id: "umum", nama: "Subbagian Umum", s: "UMU", w: ["#334155", "#FBBF24", "#FFFFFF"], t: ["#E2E8F0", "#334155", "#0F172A"], p: "dada", l: "gedung", inti: ["musim", "listrik", "gong", "juara", "permata", "fajar", "surya", "benteng"], dekat: ["rb", "sakip", "diseminasi"] },
    { id: "humas", nama: "Humas", s: "HMS", w: ["#0284C7", "#FB923C", "#FFFFFF"], t: ["#FB923C", "#0C4A6E", "#FFFFFF"], p: "zigzag", l: "toa", inti: ["kompas", "tenggat", "kelopak", "waktu", "planet", "salin"], dekat: ["diseminasi", "ipds", "neraca"] },
    { id: "rb", nama: "Reformasi Birokrasi", s: "RBI", w: ["#9D174D", "#FBCFE8", "#FFFFFF"], t: ["#FBCFE8", "#9D174D", "#831843"], p: "vdada", l: "perisai", inti: ["embun"], dekat: ["umum", "neraca", "sakip"] },
    { id: "sakip", nama: "SAKIP", s: "SKP", w: ["#B91C1C", "#FFFFFF", "#FFFFFF"], t: ["#FFFFFF", "#B91C1C", "#7F1D1D"], p: "polos", l: "target", inti: ["kipas"], dekat: ["sosial", "umum", "rb"] },
    { id: "se2026", nama: "Sensus Ekonomi 2026", s: "SE", w: ["#EA7A0B", "#1E3A8A", "#FFFFFF"], t: ["#1E3A8A", "#EA7A0B", "#FED7AA"], p: "ketupat", l: "sensus", inti: ["tugu"], dekat: ["bebas", "produksi", "distribusi", "sosial"] }
  ];
  const tim = id => TIM.find(t => t.id === id) || TIM[0];
  const TIM_UTAMA = {}; TIM.slice().sort((a, b) => a.inti.length - b.inti.length).forEach(t => t.inti.forEach((k, i) => { if (!TIM_UTAMA[k] || !i) TIM_UTAMA[k] = TIM_UTAMA[k] && tim(TIM_UTAMA[k]).inti[0] === k ? TIM_UTAMA[k] : t.id; }));

  /* ---------------- kemampuan, diturunkan dari sifat petarungnya ---------------- */
  const acak = (n, i) => { const q = Math.sin(n * .00137 + i * 78.233) * 43758.5453; return q - Math.floor(q); };
  function kemampuan(d) {
    const [l, p, t, j] = d.s, n = d.n || 7, g = i => Math.round((acak(n, i) - .5) * 7), b = v => Math.round(jepit(v, 48, 97));
    return { cepat: b(61 + l * 6.4 + g(1)), tembak: b(57 + p * 5.4 + j * 1.6 + (d.t === "jauh" ? 5 : 0) + g(2)), umpan: b(59 + j * 4.8 + l * 1.4 + (d.t === "imbang" ? 4 : 0) + g(3)), giring: b(57 + l * 5 + j * 2.4 + g(4)), tahan: b(51 + t * 6.6 + p * 1.6 + (d.t === "kuat" ? 4 : 0) + g(5)), fisik: b(55 + t * 4 + p * 3.6 + g(6)), kiper: b(49 + t * 6.4 + j * 2.2 + (d.t === "kuat" ? 4 : 0) + g(7)) };
  }
  /* seberapa cocok seseorang di tiap posisi */
  const COCOK = {
    GK: a => a.kiper * 1.05 - a.cepat * .12, CB: a => a.tahan * .62 + a.fisik * .3 + a.cepat * .08, FB: a => a.tahan * .38 + a.cepat * .4 + a.umpan * .2, DM: a => a.tahan * .42 + a.umpan * .36 + a.fisik * .2,
    CM: a => a.umpan * .52 + a.giring * .26 + a.tahan * .2, AM: a => a.umpan * .42 + a.giring * .32 + a.tembak * .26, WG: a => a.cepat * .5 + a.giring * .34 + a.tembak * .16, ST: a => a.tembak * .56 + a.cepat * .24 + a.fisik * .18
  };
  const nilai = (a, pos) => { const n = pos === "GK" ? a.kiper : COCOK[pos](a); return Math.round(jepit(n, 40, 97)); };

  /* ---------------- formasi: [posisi, maju 0..1, lebar -1..1, nomor] ---------------- */
  const FORMASI = {
    "4-3-3": [["GK", 0, 0, 1], ["FB", .27, -.82, 2], ["CB", .2, -.3, 4], ["CB", .2, .3, 5], ["FB", .27, .82, 3], ["DM", .4, 0, 6], ["CM", .52, -.4, 8], ["AM", .56, .4, 10], ["WG", .8, -.78, 7], ["ST", .88, 0, 9], ["WG", .8, .78, 11]],
    "4-4-2": [["GK", 0, 0, 1], ["FB", .26, -.82, 2], ["CB", .19, -.3, 4], ["CB", .19, .3, 5], ["FB", .26, .82, 3], ["WG", .6, -.8, 7], ["CM", .48, -.27, 6], ["CM", .5, .27, 8], ["WG", .6, .8, 11], ["ST", .85, -.24, 9], ["ST", .85, .24, 10]],
    "4-2-3-1": [["GK", 0, 0, 1], ["FB", .27, -.82, 2], ["CB", .19, -.3, 4], ["CB", .19, .3, 5], ["FB", .27, .82, 3], ["DM", .4, -.26, 6], ["DM", .4, .26, 8], ["WG", .7, -.76, 7], ["AM", .66, 0, 10], ["WG", .7, .76, 11], ["ST", .89, 0, 9]],
    "3-5-2": [["GK", 0, 0, 1], ["CB", .2, -.48, 4], ["CB", .17, 0, 5], ["CB", .2, .48, 3], ["WG", .5, -.88, 2], ["DM", .4, 0, 6], ["CM", .53, -.36, 8], ["AM", .57, .36, 10], ["WG", .5, .88, 11], ["ST", .86, -.24, 9], ["ST", .86, .24, 7]],
    "5-3-2": [["GK", 0, 0, 1], ["FB", .28, -.88, 2], ["CB", .19, -.46, 4], ["CB", .16, 0, 5], ["CB", .19, .46, 6], ["FB", .28, .88, 3], ["CM", .47, -.42, 8], ["DM", .43, 0, 10], ["CM", .47, .42, 11], ["ST", .84, -.24, 9], ["ST", .84, .24, 7]]
  };
  const NAMA_POS = { GK: "Kiper", CB: "Bek tengah", FB: "Bek sayap", DM: "Gelandang bertahan", CM: "Gelandang", AM: "Gelandang serang", WG: "Sayap", ST: "Penyerang" };

  /* ---------------- skuad dua tim yang bertanding ----------------
     Aturan: anggota SK main untuk timnya sendiri. Kalau anggotanya kurang dari 11, sisanya dipinjam dari tim
     terdekat (atau diisi mitra statistik). Tidak ada orang yang tampil di dua tim sekaligus. */
  const MITRA = ["stempel", "pai", "hitung", "payung", "kopi", "layang"];
  function skuad(idA, idB, daftar, cara) {
    const t = [tim(idA), tim(idB)], ada = {}, pakai = {}, S = [[], []]; daftar.forEach(x => { ada[x.id] = x; });
    const hak = k => { const m = t.map(q => q.inti.indexOf(k)); if (m[0] < 0 || m[1] < 0) return m[0] >= 0 ? 0 : m[1] >= 0 ? 1 : -1; if (m[0] === 0) return 0; if (m[1] === 0) return 1; return t[0].inti.length <= t[1].inti.length ? 0 : 1; };
    t.forEach((q, i) => q.inti.forEach((k, n) => { if (ada[k] && !pakai[k] && hak(k) === i) { pakai[k] = 1; S[i].push({ x: ada[k], ketua: n === 0, asal: "" }); } }));
    if (cara === "mitra") S.forEach((s, i) => { let n = 1; while (s.length < 11) { const k = MITRA[(n + i * 3) % MITRA.length], d = L.data.P[k]; s.push({ x: { id: k, kunci: "m" + i + n, nama: "Mitra " + n, sapa: "Mitra " + n, bu: n % 3 === 0, d: Object.assign({}, d, { n: d.n + n * 991 + i * 77, k: (n + i) % 4 }) }, asal: "mitra" }); n++; } });
    else {
      const bebas = daftar.filter(x => !pakai[x.id]), rasa = (x, i) => { const u = TIM_UTAMA[x.id] || "bebas", r = t[i].dekat.indexOf(u); return (r < 0 ? 6 : r) + acak(x.d.n || 1, i + 3) * .9 + (TIM.some(q => t[i].dekat.indexOf(q.id) >= 0 && q.inti.indexOf(x.id) >= 0) ? -.4 : 0); };
      let g = 0; while (bebas.length && (S[0].length < 11 || S[1].length < 11)) { const i = S[0].length >= 11 ? 1 : S[1].length >= 11 ? 0 : S[0].length < S[1].length ? 0 : S[1].length < S[0].length ? 1 : g++ % 2; bebas.sort((a, b) => rasa(a, i) - rasa(b, i)); const x = bebas.shift(), u = TIM_UTAMA[x.id]; pakai[x.id] = 1; S[i].push({ x: x, asal: u ? tim(u).nama : "BPS Kukar" }); }
      let n = 1; S.forEach(s => { while (s.length < 11) { const d = L.data.P[MITRA[n % 6]]; s.push({ x: { id: d.id, kunci: "m" + n, nama: "Mitra " + n, sapa: "Mitra " + n, bu: n % 2 === 0, d: d }, asal: "mitra" }); n++; } });
    }
    return S.map(s => s.map(o => { o.at = kemampuan(o.x.d); return o; }));
  }
  /* pasangkan 11 orang ke 11 posisi dengan jumlah kecocokan terbesar (tukar-menukar sampai tidak membaik) */
  function susun(orang, formasi) {
    const F = FORMASI[formasi] || FORMASI["4-3-3"], O = orang.slice(), c = (o, i) => COCOK[F[i][0]](o.at) + (o.asal ? 0 : 6) + (o.ketua ? 5 : 0); let S = O.slice(0, 11); const cad = O.slice(11);
    for (let lagi = 1, n = 0; lagi && n < 40; n++) { lagi = 0;
      for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) if (c(S[i], j) + c(S[j], i) > c(S[i], i) + c(S[j], j) + .01) { const t = S[i]; S[i] = S[j]; S[j] = t; lagi = 1; }
      for (let i = 0; i < 11; i++) for (let j = 0; j < cad.length; j++) if (c(cad[j], i) > c(S[i], i) + .01) { const t = S[i]; S[i] = cad[j]; cad[j] = t; lagi = 1; } }
    const kap = S.findIndex(o => o.ketua), m = kap < 0 ? S.reduce((a, o, i) => o.at.umpan > S[a].at.umpan && !o.asal ? i : a, 0) : kap;
    return { mulai: S.map((o, i) => Object.assign({}, o, { pos: F[i][0], maju: F[i][1], lebar: F[i][2], no: F[i][3], nilai: nilai(o.at, F[i][0]), kapten: i === m })), cadangan: cad.map((o, i) => Object.assign({}, o, { no: 12 + i })) };
  }
  const kekuatan = s => Math.round(s.reduce((a, o) => a + o.nilai, 0) / s.length);

  /* ---------------- jersey: hindari dua tim berwarna mirip ---------------- */
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, beda = (a, b) => { a = rgb(a); b = rgb(b); const r = (a[0] + b[0]) / 2; return Math.sqrt((2 + r / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (2 + (255 - r) / 256) * (a[2] - b[2]) ** 2); };
  function jersey(a, b) { const A = tim(a), B = tim(b), x = { w: A.w, p: A.p }; return [x, beda(A.w[0], B.w[0]) > 235 ? { w: B.w, p: B.p } : beda(A.w[0], B.t[0]) > 200 ? { w: B.t, p: B.p, tandang: 1 } : { w: ["#F8FAFC", B.w[0], "#111827"], p: "polos", tandang: 1 }]; }
  const KIPER = ["#A3E635", "#F472B6", "#22D3EE", "#FACC15", "#FB7185", "#C084FC"];
  function jerseyKiper(j) { const u = []; return j.map(q => { let t = KIPER[0], s = -1; KIPER.forEach(k => { if (u.indexOf(k) >= 0) return; const n = Math.min(beda(k, j[0].w[0]), beda(k, j[1].w[0]), beda(k, "#3f7d35")); if (n > s) { s = n; t = k; } }); u.push(t); return { w: [t, "#111827", "#111827"], p: "kiper" }; }); }

  /* ---------------- jurus lapangan, dari jurus statistik masing-masing ----------------
     jalur bola dipilih menurut bentuk grafiknya */
  const JALUR = {
    eksponen: ["eksponen", "tangga", "sigmoid", "hbb", "relu", "batang", "duadigit", "ipm", "kuintil", "sunburst", "power"], lonceng: ["normal", "ekor", "uji", "uji2", "chi", "kurtosis", "kde", "galton", "bayes", "poisson", "histogram", "seragam"], acak: ["acak", "derau", "montecarlo", "markov", "gradien", "biner", "salju", "hetero"],
    gelombang: ["musiman", "fourier", "acf", "ombak", "ramalan", "tren", "polinom", "indeks", "triwulan"], pusar: ["varians", "mawar", "donat", "pai", "radar", "treemap", "gelembung", "violin"], hutan: ["hutan", "pohon", "dendro", "dahan", "jaring", "gsbpm", "gantt", "form", "blok4"], kembar: ["sampel", "pasang", "kmeans", "orang", "piramida", "pca", "faktor", "matriks", "lipat", "peta", "strata"]
  };
  const jalurJurus = v => { for (const k in JALUR) if (JALUR[k].indexOf(v) >= 0) return k; return "lurus"; };
  function jurus(d) {
    const b = q => ({ nama: q[0], arti: q[3], rumus: q[4], grafik: q[5] });
    return { giring: b(d.j1), rebut: b(d.j2), tembak: Object.assign(b(d.j3), { jalur: jalurJurus(d.j3[5]) }), pamungkas: Object.assign(b(d.p), { jalur: jalurJurus(d.p[5]) }), warna: d.w[2] };
  }

  const API = { TIM: TIM, tim: tim, TIM_UTAMA: TIM_UTAMA, FORMASI: FORMASI, NAMA_POS: NAMA_POS, kemampuan: kemampuan, nilai: nilai, skuad: skuad, susun: susun, kekuatan: kekuatan, jersey: jersey, jerseyKiper: jerseyKiper, jurus: jurus, beda: beda, rgb: rgb };
  G.PINTU_BOLA = { data: API };
})();
