/* =====================================================================
   PINTU Kukar — game "Adu Jurus", bagian mesin: aturan duel dan lawan komputer.
   Tidak menyentuh layar sama sekali. Main online: satu perangkat menjalankan
   mesin ini, perangkat lawan hanya mengirim tombol dan menggambar hasilnya.
   Satuan meter dan detik. Langkah tetap 1/60 detik.
   ===================================================================== */
(function () {
  "use strict";
  const L = (typeof window !== "undefined" ? window : global.window).PINTU_LAGA, D = L.data, abs = Math.abs, sign = v => v < 0 ? -1 : 1;
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), acak = (a, b) => a + Math.random() * (b - a);
  const KIRI = 1, KANAN = 2, LOMPAT = 4, BAWAH = 8, PUKUL = 16, JURUS = 32, TANGKIS = 64, LEMPAR = 128, PAMUNGKAS = 256, TENDANG = 512, SENJATA = 1024, JURUS2 = 2048, SEMUA = [PUKUL, TENDANG, SENJATA, JURUS, JURUS2, LEMPAR, PAMUNGKAS, LOMPAT, TANGKIS];
  const DT = 1 / 60, BATAS = 10.4, GRAV = 30, HP = 1000, TENAGA = 300, WAKTU = 80;
  const PANGGUNG = { tepian: [[-6.8, -3.6, 2], [3.6, 6.8, 2]], kantor: [[-2.1, 2.1, 2.3]], erau: [[-7.2, -4.6, 1.9], [4.6, 7.2, 1.9]], bukit: [[-5.8, -2.8, 1.8], [2.4, 5.6, 2.5]] };
  /* jenis jurus -> [gerakan, lama, saat keluar] */
  const RAPAL = { bola: ["dorong", .6, .28], sinar: ["pancar", 1.08, .34], tanah: ["hentak", .62, .29], ledak: ["rentang", .64, .3], hujan: ["panggil", .7, .3], pusar: ["dorong", .62, .3], tarik: ["dorong", .62, .28], jebak: ["lempar", .42, .18], bayang: ["segel", .5, .24], tameng: ["rentangT", 1.1, .06], pulih: ["rentang", .66, .3], buff: ["rentang", .6, .28], gema: ["rentang", .72, .3], balik: ["lempar", .44, .18], pilar: ["panggil", .66, .26], panggil: ["panggil", .7, .3] };
  const PANJANG = 1.3; /* sinar menyala lebih lama, jumlah kenanya tetap */
  const DASHS = { pedang: "pd3", tombak: "tb3", palu: "pl1", ganda: "gd4", cambuk: "cb1", tembak: "tm1" };
  const QTE = [KIRI, KANAN, LOMPAT, BAWAH, PUKUL], ADG = { judul: 2.7, adu: 5, kena: 8.3, akhir: 10.4 }, SINEMA = [0, .74, 1.75]; /* lama adegan pembuka jurus 1 dan 2 bar; keduanya membeku selama itu */

  /* komputer menabung untuk jurus 1, 2, atau 3 bar */
  const rencana = () => { const r = Math.random(); return r < .34 ? 1 : r < .64 ? 2 : 3; };

  function Mesin(o) {
    /* o: { petarung: [entri, entri], arena, menang: 2, ai: [null | tingkat 0-2, ...], latihan } */
    const M = { f: [], z: [], kej: [], waktu: WAKTU, ronde: 1, fase: "intro", tf: 0, henti: 0, lambat: 1, ad: null, menang: null, arena: o.arena, butuh: o.menang || 2, latihan: !!o.latihan, skor: [0, 0], nz: 1, tBarang: 9, jam: 0 };
    const lantai = PANGGUNG[o.arena] || [], K = (e, d) => { d = d || {}; d.e = e; M.kej.push(d); };
    function Petarung(i) {
      const d = o.petarung[i].d, s = d.s;
      return { i: i, d: d, nama: o.petarung[i].sapa, x: i ? 3.2 : -3.2, y: 0, vx: 0, vy: 0, h: i ? -1 : 1, s: "diam", t: 0, a: "siaga", at: 0, hp: HP, tn: 100, jg: 100, inv: 0, sisa: 1, rantai: 0, ke: { p: 0, t: 0, s: 0 }, cdS: 0, kena1: 0, kb: 0, tkb: 0, tg: 9, cd: 0, buff: { cepat: 0, kuat: 0, tahan: 0 }, st: { lambat: 0, bakar: 0 }, bebas: 0, mv: null, j: null, dash: 0, musim: 0, jl: null, tameng: 0, masuk: 0, lalu: 0, buf: {}, dbl: [0, 0], menit: 0, tj: 0, lamaDiam: 0, hit: 0, puncak: 0, dmg: 0,
        laju: 4.9 + s[0] * .42, kali: .905 + s[1] * .035, tahan: 1.105 - s[2] * .035, kaliJ: .87 + s[3] * .045, ai: o.ai && o.ai[i] != null ? { k: o.ai[i], tp: 0, bit: 0, lama: 0, rcn: rencana() } : null };
    }
    M.f = [Petarung(0), Petarung(1)];
    const lw = f => M.f[1 - f.i], tanah = f => f.y <= 0.001 || f.pijak, ganti = (f, s, a) => { f.s = s; f.t = 0; if (a) { f.a = a; f.at = 0; } }, diam = f => { ganti(f, "diam"); f.mv = null; f.j = null; };
    const hadap = f => { f.h = lw(f).x >= f.x ? 1 : -1; };
    const Z = z => { z.i = M.nz++; z.t = 0; M.z.push(z); return z; };
    const tambahTenaga = (f, n) => { f.tn = jepit(f.tn + n * (f.hp < HP * .25 ? 1.35 : 1), 0, TENAGA); };

    /* ---------------- serangan mengenai lawan ---------------- */
    const kebal = q => q.inv > 0 || q.s === "rebah" || q.s === "bangun" || q.s === "hilang" || q.s === "adegan" || q.s === "menang" || q.s === "kalah" || M.fase !== "duel";
    function asap(f) { K("asap", { x: f.x, y: f.y + .8 }); }
    function kelit(q, p) { /* menghilang, muncul di belakang penyerang */
      asap(q); K("kelit", { i: q.i, x: q.x, y: q.y }); q.x = jepit(p.x - p.h * 1.15, -BATAS, BATAS); q.y = 0; q.vx = q.vy = 0; q.pijak = 0; q.inv = .4; diam(q); q.a = "siaga"; hadap(q); if (p.s === "pukul" || p.s === "jurus" || p.s === "umpan") { ganti(p, "terbuka", "kena2"); p.lama = .42; }
    }
    /* c: m kerusakan, h lama terhenti, p dorongan, dari: arah dorong, st status, jurus, jatuh, berat, ringan */
    function kenai(p, q, c) {
      if (kebal(q)) return 0;
      const arah = c.dari || p.h, hadapan = sign(p.x - q.x) === q.h || c.semua !== 1 && q.h === -arah;
      if (q.tameng > 0) { /* tameng pembalas */
        K("tameng", { i: q.i, x: q.x + q.h * .7, y: q.y + 1 }); M.henti = .1; if (!c.jauh && abs(p.x - q.x) < 2.6 && p.inv <= 0) { const j = q.jp; q.tameng = 0; q.inv = .3; diam(q); kenai(q, p, { m: j.dmg * q.kaliJ, h: .5, p: [8, 5], dari: sign(p.x - q.x), jurus: 1, jatuh: 1, berat: 1, paksa: 1 }); } return -1;
      }
      if (q.s === "tangkis" && hadapan && !c.paksa) {
        if (q.tg < .17 && q.tn >= 30 && !c.jauh) { q.tn -= 30; kelit(q, p); M.henti = .06; return -1; }
        const m = c.m * .13; q.hp = Math.max(1, q.hp - m); q.jg -= c.m * .42 + (c.berat ? 12 : 0); q.vx = arah * (c.berat ? 5 : 2.6); q.at = 0; q.beku = 0; tambahTenaga(p, c.m * .06); K("tangkis", { x: q.x + q.h * .45, y: q.y + 1.15, i: q.i }); M.henti = Math.max(M.henti, .035);
        if (q.jg <= 0) { q.jg = 100; ganti(q, "pusing", "pusing"); q.lama = 1.25; K("pecah", { i: q.i, x: q.x, y: q.y + 1 }); } return -1;
      }
      if (q.s === "jurus" && q.j && q.j.tipe === "terjang" && q.t > .1 && !c.jurus && !c.paksa) return 0; /* terjangan tidak putus oleh pukulan ringan */
      if (q.s === "jurus" && q.j && q.j.kuat && !q.j.keluar && !c.jurus && !c.paksa) { const m = c.m * .4; q.hp = Math.max(1, q.hp - m); p.dmg += m; K("tangkis", { x: q.x + q.h * .3, y: q.y + 1.15, i: q.i }); return 0; } /* jurus 2 bar tetap jalan walau dipukul */
      const skala = Math.max(.32, 1 - q.kena1 * .06), semangat = p.hp < HP * .25 ? 1.14 : 1;
      const m = c.m * (c.murni ? 1 : (c.jurus ? p.kaliJ : p.kali) * skala * semangat * (p.buff.kuat > 0 ? 1.28 : 1) * q.tahan * (q.buff.tahan > 0 ? .76 : 1)); if (q.st.beku) q.st.beku = 0;
      q.hp = Math.max(M.latihan ? 1 : 0, q.hp - m); q.kena1++; p.kb++; p.tkb = 1; p.dmg += m; p.puncak = Math.max(p.puncak, p.kb); tambahTenaga(p, m * .17); tambahTenaga(q, m * .13); if (M.latihan) q.tPulih = 1.4;
      const dor = c.p || [2, 0], tebal = q.buff.tahan > 0 && !c.berat && !c.jatuh; q.h = -arah; q.tameng = 0;
      K("kena", { x: (q.x * .65 + p.x * .35) + (c.jauh || c.jurus ? (q.x - p.x) * .35 : 0), y: q.y + (c.y || 1.1), m: Math.round(m), b: c.berat || c.jatuh ? 2 : c.jurus ? 1 : 0, s: c.jurus ? 1 : 0, w: c.w ? 1 : 0, jb: c.jurus ? p.jb || 1 : 0, ak: c.jurus && (c.jatuh || c.berat) ? 1 : 0, o: p.i, a: arah, c: p.kb });
      M.henti = Math.max(M.henti, c.ringan ? .02 : c.berat ? .11 : c.jatuh ? .085 : .05);
      if (c.jurus && (c.jatuh || c.berat) && M.fase === "duel") { M.pelan = p.jb === 2 ? .62 : .34; if (p.jb === 2) M.henti = Math.max(M.henti, .16); }
      if (!tebal) {
        const udara = !tanah(q) || dor[1] > 0 || q.s === "mental"; q.mv = null; q.j = null; q.lama = c.h || .3;
        if (q.kena1 > 13) { dor[1] = 4; c = Object.assign({}, c, { jatuh: 1 }); }
        if (udara) { ganti(q, "mental", "mental"); q.vx = arah * dor[0]; q.vy = dor[1] < 0 ? dor[1] : Math.max(dor[1], 3.2 - q.kena1 * .16); q.y = Math.max(q.y, .02); q.pijak = 0; q.bantul = dor[1] < -6 ? 1 : 0; }
        else { ganti(q, "kena", q.kena1 % 2 ? "kena1" : "kena2"); q.vx = arah * dor[0]; }
        if (c.st) status(q, c.st);
      }
      if (q.hp <= 0) roboh(p, q); return m;
    }
    function status(q, s) {
      if (s === "beku") { ganti(q, "beku", "kena2"); q.lama = 1.05; q.vx = 0; K("beku", { i: q.i }); } else if (s === "setrum") { q.lama = Math.max(q.lama, .5); K("setrum", { i: q.i }); }
      else if (s === "pusing") { if (tanah(q) && q.s === "kena") { q.lama = .62; q.a = "pusing"; } } else if (s === "lambat") q.st.lambat = 2.6; else if (s === "bakar") q.st.bakar = 2.4;
    }
    function roboh(p, q) { M.fase = "ko"; M.tf = 0; M.lambat = .28; M.henti = .16; M.kalah = q.i; ganti(q, "mental", "mental"); q.vx = p.h * 6.5; q.vy = 7; q.y = Math.max(q.y, .02); K("ko", { i: q.i, x: q.x, y: q.y + 1 }); }
    const dekat = (q, x, y, r) => { const dx = jepit(x, q.x - .32, q.x + .32) - x, dy = jepit(y, q.y + .1, q.y + 1.65) - y; return dx * dx + dy * dy < r * r; };

    /* ---------------- jurus ---------------- */
    function rapal(f, nomor) {
      const harga = nomor === 3 ? 200 : 100; let j = f.d["j" + nomor]; if (f.tn < harga) { K("kurang", { i: f.i, b: harga / 100 }); return false; }
      f.tn -= harga; if (f.ai) f.ai.rcn = rencana(); let nama = j[0], tipe = j[1], p = j[2]; if (tipe === "tiru") { const l = lw(f).jl || ["", "bola", { m: "kertas", v: 11, n: 5, sebar: .3, r: .22, dmg: 24 }]; tipe = l[1]; p = Object.assign({}, l[2]); } else if (nomor < 3) f.jl = j;
      hadap(f); f.j = { tipe: tipe, p: p, keluar: 0, kuat: nomor === 3 ? 1 : 0 }; f.mv = null; f.vx *= .2; f.jb = harga / 100; K("jurus", { i: f.i, n: nama, b: f.jb }); M.henti = SINEMA[f.jb]; const r = RAPAL[tipe] || ["segel", .5, .2];
      if (tipe === "terjang") { ganti(f, "jurus", "melesat"); f.lama = .16 + p.jarak / 14 + .2; } else if (tipe === "pindah") { ganti(f, "jurus", "segel"); f.lama = .78; } else { ganti(f, "jurus", r[0]); f.lama = tipe === "tameng" ? p.dur : tipe === "sinar" ? r[2] + p.dur * PANJANG + .1 : r[1]; f.saat = r[2]; if (tipe !== "tameng") f.t = f.at = .1; }
      return true;
    }
    function keluarkan(f) {
      const j = f.j, p = j.p, q = lw(f), h = f.h, X = f.x + h * .75, Y = f.y + 1.15, dasar = { o: f.i, h: h, m: p.m, p: p };
      switch (j.tipe) {
        case "bola": { const n = p.n || 1; if (p.musim) { f.musim = (f.musim + 1) % 4; } for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1) - .5) * 2 : 0, sd = u * (p.sebar || 0), v = p.v; Z(Object.assign({}, dasar, { j: "bola", x: X, y: Y + (p.kejar ? u * .5 : 0), vx: Math.cos(sd) * v * h, vy: Math.sin(sd) * v + (p.berat ? 4.6 : 0), r: p.r, d: 2.2, tunda: (p.selang || 0) * i, u: i, pt: p.pantul || 0, mu: p.musim ? f.musim : -1 })); } break; }
        case "sinar": Z(Object.assign({}, dasar, { j: "sinar", m: p.gaya, x: X, y: Y, r: p.tebal, pj: 0, d: p.dur * PANJANG, hit: 0 })); break;
        case "tanah": if (p.m === "ombak") Z(Object.assign({}, dasar, { j: "ombak", x: X, y: 0, vx: p.laju * h, r: 1.1, d: 1.15 })); else for (let i = 0; i < p.n; i++) Z(Object.assign({}, dasar, { j: "tanah", x: f.x + h * (1.15 + i * .95), y: f.y > 1 ? 0 : f.y, r: .55, d: 1.2, tunda: p.selang * i, u: i, s: p.naik ? .7 + i * .24 : p.turun ? [2.3, 1.75, 1.45, 1.25, 1.08, .95, .85, .77, .7][i] : .85 + (i % 2) * .3, grup: j })); break;
        case "ledak": Z(Object.assign({}, dasar, { j: "ledak", x: f.x, y: f.y + 1, r: p.r, d: .5 })); if (dekat(q, f.x, f.y + 1, p.r)) kenai(f, q, { m: p.dmg, h: .5, p: [7.5, 5.5], dari: sign(q.x - f.x), jurus: 1, jatuh: 1, berat: 1, st: p.st, semua: 1 }); if (p.tembak) for (let i = 0; i < p.tembak; i++) { const a = i / p.tembak * Math.PI * 2; Z(Object.assign({}, dasar, { j: "bola", x: f.x + Math.cos(a) * .5, y: f.y + 1 + Math.sin(a) * .5, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, r: .2, d: .7, u: i, tunda: 0, pt: 0, mu: -1, dmg: 26 })); } if (p.pulih) { f.hp = Math.min(HP, f.hp + p.pulih); K("pulih", { i: f.i, m: p.pulih }); } break;
        case "hujan": for (let i = 0; i < p.n; i++) Z(Object.assign({}, dasar, { j: "hujan", x: jepit(q.x + (i / (p.n - 1) - .5) * p.lebar + acak(-.2, .2), -BATAS, BATAS), y: 8.5, vy: -13, r: .42 * p.besar + .1, d: 3, tunda: .12 + ((i * 7) % p.n) * .1, u: i })); break;
        case "pusar": Z(Object.assign({}, dasar, { j: "pusar", x: X, y: f.y > 1 ? f.y : 0, vx: p.v * h, r: 1, d: 1.7, hit: 0, tk: 0 })); break;
        case "tarik": { const kn = !kebal(q) && sign(q.x - f.x) === h && abs(q.x - f.x) < 8 && abs(q.y - f.y) < 2.2; Z(Object.assign({}, dasar, { j: "tarik", x: X, y: Y, x2: kn ? q.x : X + h * 6.5, y2: kn ? q.y + 1.1 : Y, d: .45, kn: kn ? 1 : 0 })); break; }
        case "jebak": Z(Object.assign({}, dasar, { j: "jebak", x: X, y: Y, vx: h * 5.4, vy: 4, r: p.r, d: p.sumbu, tempel: 0 })); break;
        case "bayang": for (let i = 0; i < p.n; i++) Z(Object.assign({}, dasar, { j: "bayang", x: f.x + h * (.2 - i * .7), y: 0, vx: 11 * h, r: .7, d: 1.1, tunda: i * .16, u: i })); break;
        case "tameng": f.tameng = 1; f.jp = p; Z(Object.assign({}, dasar, { j: "tameng", x: f.x, y: f.y, r: 1.1, d: p.dur, ikut: 1 })); break;
        case "pulih": f.hp = Math.min(HP, f.hp + p.hp); K("pulih", { i: f.i, m: p.hp }); Z(Object.assign({}, dasar, { j: "ledak", m: "bola", x: f.x, y: f.y + 1, r: p.r, d: .5 })); if (dekat(q, f.x, f.y + 1, p.r)) kenai(f, q, { m: p.dmg, h: .4, p: [7, 3], dari: sign(q.x - f.x), jurus: 1, jatuh: 1, semua: 1 }); break;
        case "buff": f.buff[p.jenis] = p.dur; K("buff", { i: f.i, n: p.jenis }); Z(Object.assign({}, dasar, { j: "ledak", m: "bola", x: f.x, y: f.y + 1, r: 1.6, d: .45 })); if (dekat(q, f.x, f.y + 1, 1.7)) kenai(f, q, { m: p.ledak, h: .4, p: [7, 3], dari: sign(q.x - f.x), jurus: 1, jatuh: 1, semua: 1 }); break;
        case "gema": for (let i = 0; i < p.n; i++) Z(Object.assign({}, dasar, { j: "gema", x: f.x + h * .3, y: Y, r: .4, rm: p.r, d: .56, tunda: i * .19, u: i })); if (p.semangat) tambahTenaga(f, p.semangat); break;
        case "balik": Z(Object.assign({}, dasar, { j: "balik", x: X, y: Y, vx: p.v * h, r: .42, d: 1.7, pulang: 0, hit: 0 })); break;
        case "pilar": for (let i = 0; i < (p.n || 1); i++) Z(Object.assign({}, dasar, { j: "pilar", x: jepit(q.x + q.vx * .16 + (p.n > 1 ? (i - 1) * -h * (p.dmg > 60 ? .7 : .5) : 0), -BATAS, BATAS), y: 0, r: .72, d: 1.5, tunda: i * .24, u: i, saat: p.cepat ? .2 : .34 })); break;
        case "panggil": Z(Object.assign({}, dasar, { j: "panggil", x: f.x - h * 2.6, y: p.tukik ? 5 : .5, y0: p.tukik ? 5 : .5, vx: p.v * h, r: .95, d: 1.9, ax: f.x, bx: q.x })); break;
      }
    }
    function urusZat(z) {
      if (z.tunda > 0) { z.tunda -= DT; return true; } z.t += DT; const f = M.f[z.o], q = lw(f), p = z.p, mati = z.t >= z.d; let hidup = !mati;
      const kena = c => kenai(f, q, Object.assign({ jurus: 1, dari: z.h }, c)), pantulkan = () => { if (q.tameng > 0 && dekat(q, z.x, z.y, z.r + .7)) { z.o = q.i; z.h = -z.h; z.vx = -z.vx * 1.2; z.t = 0; K("tameng", { i: q.i, x: z.x, y: z.y }); return true; } return false; };
      switch (z.j) {
        case "bola": case "lempar": {
          if (z.j === "bola" && p.kejar && z.t > .08) { const dx = q.x - z.x, dy = q.y + 1 - z.y, l = Math.hypot(dx, dy) || 1, v = Math.hypot(z.vx, z.vy), k = 6.5 * DT; z.vx += (dx / l * v - z.vx) * k; z.vy += (dy / l * v - z.vy) * k; }
          if (p.berat || z.berat) z.vy -= 13 * DT; z.x += z.vx * DT; z.y += z.vy * DT;
          if (abs(z.x) > BATAS + .5 && z.pt > 0) { z.pt--; z.vx = -z.vx; z.h = -z.h; z.t = 0; z.x = sign(z.x) * (BATAS + .5); K("pantul", { x: z.x, y: z.y }); } if (abs(z.x) > BATAS + 4 || z.y < .05) hidup = false;
          if (pantulkan()) break;
          if (hidup && dekat(q, z.x, z.y, z.r + (z.j === "lempar" ? .1 : .16)) && !kebal(q)) {
            if (z.j === "lempar") kenai(f, q, { m: z.dm || 16, h: z.dm ? .32 : .22, p: z.jt ? [6.8, 3.2] : [1.4, 0], dari: sign(z.vx), jauh: 1, ringan: z.jt ? 0 : 1, jatuh: z.jt, w: z.dm ? 1 : 0, y: z.y - q.y });
            else { const n = p.n || 1, akhir = n < 2 || z.dmg, mus = ["beku", "bakar", "lambat", "setrum"][z.mu]; if (p.meledak) K("ledak", { x: z.x, y: z.y, r: p.meledak, o: z.o }); kena({ m: z.dmg || p.dmg, h: .42, p: akhir ? [6.5, 3.6] : [2.6, 0], dari: sign(z.vx), jauh: 1, jatuh: akhir ? 1 : 0, berat: p.dmg > 90 ? 1 : 0, st: mus || p.st, y: z.y - q.y }); }
            hidup = false;
          } else if (!hidup && p.meledak) K("ledak", { x: z.x, y: Math.max(.3, z.y), r: p.meledak, o: z.o }); break; }
        case "sinar": {
          if (f.s !== "jurus") { hidup = false; break; } z.x = f.x + f.h * .75; z.y = f.y + 1.15; z.h = f.h; z.pj = Math.min(p.jarak, z.pj + 26 * DT); const dx = (q.x - z.x) * z.h;
          if (z.t >= z.hit * p.dur * PANJANG / p.hits && z.hit < p.hits && dx > -.4 && dx < z.pj && q.y < z.y + z.r && q.y + 1.7 > z.y - z.r) { z.hit++; const ak = z.hit === p.hits; if (kena({ m: p.dmg, h: .34, p: ak ? [8, 4] : [1.2, 0], jauh: 1, ringan: ak ? 0 : 1, jatuh: ak ? 1 : 0, st: ak ? p.st : 0 }) > 0 && !ak && q.s === "mental") { q.vy = Math.max(q.vy, 1.4); q.vx *= .3; } } break; }
        case "tanah": if (z.t < .22 && !z.grup.kena && abs(q.x - z.x) < z.r + .32 && q.y < z.s * 1.5) { if (kena({ m: p.dmg, h: .5, p: [3.2, 8], jatuh: 1, berat: 1, st: p.st, paksa: 0 })) z.grup.kena = 1; } if (z.t < DT * 1.5) K("tancap", { x: z.x, y: z.y, o: z.o }); break;
        case "ombak": z.x += z.vx * DT; if (!z.kn && abs(q.x - z.x) < z.r + .3 && q.y < 1.7) { if (kena({ m: p.dmg, h: .55, p: [7.5, 6.4], jatuh: 1, berat: 1 })) z.kn = 1; } if (abs(z.x) > BATAS + 1.5) hidup = false; break;
        case "hujan": z.y += z.vy * DT; if (dekat(q, z.x, z.y, z.r + .1) && !z.kn) { kena({ m: p.dmg, h: .36, p: [1.6, 2.6], dari: sign(q.x - f.x), jauh: 1, st: p.st, semua: 1 }); K("ledak", { x: z.x, y: z.y, r: .7, o: z.o, k: 1 }); hidup = false; } else if (z.y < .25) { K("ledak", { x: z.x, y: .2, r: .8, o: z.o, k: 1 }); hidup = false; } break;
        case "pusar": { z.x += z.vx * DT * (z.hit ? .35 : 1); z.tk -= DT; const dx = z.x - q.x; if (abs(dx) < z.r + .35 && abs(q.y - z.y) < 3 && !kebal(q)) { if (z.tk <= 0 && z.hit < p.hits) { z.hit++; z.tk = .15; const ak = z.hit >= p.hits; if (kena({ m: p.dmg, h: .4, p: ak ? [7, 7] : [0, 3.4], ringan: ak ? 0 : 1, jatuh: ak ? 1 : 0, semua: 1 }) < 0) z.hit = p.hits; if (ak) z.t = Math.max(z.t, z.d - .3); } if (z.hit && z.hit < p.hits && q.s === "mental") { q.x += dx * 9 * DT; q.vx = 0; q.vy = Math.max(q.vy, 1.2 + (1.6 - q.y) * 2); } } if (abs(z.x) > BATAS + 1) hidup = false; break; }
        case "tarik": if (z.kn && z.t > .1) { if (z.kn === 1) { z.kn = 2; const r = kena({ m: p.dmg, h: .85, p: [0, 0], paksa: q.s !== "tangkis" ? 0 : 0 }); if (!(r > 0)) z.kn = 3; } if (z.kn === 2) { q.vx = 0; q.x += (f.x + f.h * 1.05 - q.x) * 13 * DT; q.y += (f.y - q.y) * 9 * DT; z.x2 = q.x; z.y2 = q.y + 1.1; if (q.s === "mental") { ganti(q, "kena", "kena2"); q.lama = .6; q.vy = 0; } } } break;
        case "jebak": {
          if (z.tempel) { z.x = q.x; z.y = q.y + 1.2; } else if (z.y > .28 || z.vy > 0) { z.vy -= 16 * DT; z.x = jepit(z.x + z.vx * DT, -BATAS, BATAS); z.y = Math.max(.28, z.y + z.vy * DT); if (p.tempel && dekat(q, z.x, z.y, .4) && !kebal(q) && q.s !== "tangkis") { z.tempel = 1; K("tempel", { i: q.i }); } }
          if (!z.tempel && z.y <= .29 && z.t > .5 && abs(q.x - z.x) < z.r * .42 && q.y < 1.2 && !p.tempel) hidup = false;
          if (!hidup) { K("ledak", { x: z.x, y: z.y + .3, r: z.r, o: z.o, m: p.m }); if (dekat(q, z.x, z.y + .4, z.r)) kena({ m: p.dmg, h: .5, p: [5.5, 7.5], dari: sign(q.x - z.x), jatuh: 1, berat: 1, semua: 1 }); if (p.acak) { const n = ["cepat", "kuat", "tahan"][Math.floor(Math.random() * 3)]; f.buff[n] = 5; K("buff", { i: f.i, n: n }); } } break; }
        case "bayang": { const dx = q.x - z.x; if (!z.kn) { z.h = sign(dx); z.x += z.h * Math.min(11 * DT, abs(dx)); if (abs(dx) < .95 && !kebal(q)) { z.kn = 1; z.t = z.d - .34; kena({ m: p.dmg, h: .45, p: z.u === p.n - 1 ? [7, 4] : [1.4, 0], dari: z.h, jatuh: z.u === p.n - 1 ? 1 : 0 }); } } if (mati) K("asap", { x: z.x, y: .9 }); break; }
        case "tameng": { if (p.maju) { f.x = jepit(f.x + f.h * p.maju / p.dur * DT, -BATAS, BATAS); } z.x = f.x; z.y = f.y; z.h = f.h; if (!f.tameng || f.s !== "jurus") { hidup = false; break; } if (mati) { f.tameng = 0; } if (z.t > p.dur * .55 && !z.kn && abs(q.x - f.x - f.h * .6) < 1 && abs(q.y - f.y) < 1.4) { z.kn = 1; kena({ m: p.dmg * .72, h: .5, p: [8, 4], jatuh: 1, berat: 1 }); } break; }
        case "gema": z.r = .4 + (z.rm - .4) * Math.min(1, z.t / .32); if (!z.kn) { const dx = (q.x - z.x) * z.h; if (dx > -.6 && dx < z.r + .2 && abs(q.y + .8 - z.y) < 1.7) { z.kn = 1; const ak = z.u === p.n - 1; kena({ m: p.dmg, h: .42, p: ak ? [7, 3.6] : [1.2, 0], jauh: 1, jatuh: ak ? 1 : 0, st: p.st }); } } break;
        case "balik": { if (!z.pulang) { z.vx -= z.h * p.v * 1.7 * DT; if (z.vx * z.h < 0) { z.pulang = 1; z.hit = 0; } } else { const dx = f.x - z.x, dy = f.y + 1.1 - z.y, l = Math.hypot(dx, dy) || 1; z.vx = dx / l * p.v * 1.05; z.y += dy / l * p.v * DT; if (l < .7) hidup = false; } z.x += z.vx * DT; if (!z.hit && dekat(q, z.x, z.y, z.r + .15) && !kebal(q)) { z.hit = 1; kena({ m: p.dmg, h: .4, p: z.pulang ? [3.4, 5] : [1.8, 0], dari: sign(z.vx), jauh: 1, jatuh: z.pulang ? 1 : 0 }); } break; }
        case "pilar": if (z.t > z.saat && !z.kn) { z.kn = 2; K("tancap", { x: z.x, y: 0, o: z.o, b: 1 }); if (abs(q.x - z.x) < z.r + .3 && q.y < 2.6) kena({ m: p.dmg, h: .55, p: [1.8, p.angkat], dari: f.h, jatuh: 1, berat: 1, semua: 1 }); } break;
        case "panggil": { z.x += z.vx * DT; const u = jepit((z.x - z.ax) / ((z.bx - z.ax) || 1), -1, 2.4); z.y = p.tukik ? 1 + Math.pow(u - 1, 2) * (u < 1 ? 3.6 : 2.4) : p.m === "naga" ? 1.2 + Math.sin(z.t * 9) * .4 : Math.max(-.6, 1.5 - Math.pow((z.t - .62) * 2.6, 2)); if (!z.kn && dekat(q, z.x, z.y, z.r)) { if (kena({ m: p.dmg, h: .55, p: [7, 6.4], jatuh: 1, berat: 1 })) z.kn = 1; } if (abs(z.x) > BATAS + 5) hidup = false; break; }
        case "barang": z.y = Math.max(.35, z.y - 2.4 * DT); M.f.forEach(g => { if (hidup && dekat(g, z.x, z.y, .5) && g.hp > 0 && g.s !== "rebah" && g.s !== "mental") { hidup = false; if (z.m === "kopi") g.hp = Math.min(HP, g.hp + 90); else if (z.m === "teh") tambahTenaga(g, 110); else g.buff.kuat = 6; K("ambil", { i: g.i, n: z.m, x: z.x, y: z.y }); } }); break;
      }
      return hidup;
    }

    /* ---------------- satu petarung, satu langkah ---------------- */
    function urusPetarung(f) {
      const q = lw(f), kini = f.masuk, tekan = kini & ~f.lalu; f.lalu = kini; f.t += DT; f.at += DT * (f.st.lambat > 0 ? .7 : 1);
      SEMUA.forEach(b => { f.buf[b] = tekan & b ? .15 : Math.max(0, (f.buf[b] || 0) - DT); }); f.tg = tekan & TANGKIS ? (f.ai && Math.random() > [.06, .2, .42][f.ai.k] ? .3 : 0) : f.tg + DT;
      const ambil = b => { if (f.buf[b] > 0) { f.buf[b] = 0; return true; } return false; };
      f.inv = Math.max(0, f.inv - DT); f.cd = Math.max(0, f.cd - DT); f.cdS = Math.max(0, f.cdS - DT); for (const b in f.buff) f.buff[b] = Math.max(0, f.buff[b] - DT); f.st.lambat = Math.max(0, f.st.lambat - DT); f.jg = Math.min(100, f.jg + DT * (f.s === "tangkis" ? 0 : 16));
      if (f.st.bakar > 0) { f.st.bakar -= DT; if (f.hp > 1) f.hp = Math.max(1, f.hp - 11 * DT); }
      if (M.latihan) { f.tn = Math.min(TENAGA, f.tn + 60 * DT); if (f.tPulih > 0) { f.tPulih -= DT; if (f.tPulih <= 0) f.tp = 1; } if (f.tp) { f.hp = Math.min(HP, f.hp + 900 * DT); if (f.hp >= HP) f.tp = 0; } }
      if (f.tkb > 0) { f.tkb -= DT; if (f.tkb <= 0 || q.s === "diam" && q.kena1 === 0) { f.kb = 0; f.tkb = 0; } }
      const arah = (kini & KANAN ? 1 : 0) - (kini & KIRI ? 1 : 0), laju = f.laju * (f.buff.cepat > 0 ? 1.36 : 1) * (f.st.lambat > 0 ? .55 : 1), diTanah = tanah(f), G = f.d.t === "kuat" ? "kuat" : "siaga";
      /* ketuk dua kali = melesat */
      [KIRI, KANAN].forEach((b, i) => { f.dbl[i] = Math.max(0, f.dbl[i] - DT); if (tekan & b) { if (f.dbl[i] > 0 && (f.s === "diam" || f.s === "tangkis") && f.cdD <= 0) { ganti(f, "melesat", "melesat"); f.arahD = i ? 1 : -1; f.dbl[i] = 0; f.cdD = .5; K("melesat", { i: f.i, x: f.x, y: f.y }); } else f.dbl[i] = .26; } }); f.cdD = Math.max(0, (f.cdD || 0) - DT);
      const bisa = f.s === "diam" || f.s === "isi" || f.s === "tangkis" || f.s === "melesat";
      if (M.fase === "duel" && bisa) {
        if (f.buf[PAMUNGKAS] > 0 && f.tn >= TENAGA) { ambil(PAMUNGKAS); hadap(f); f.tn = 0; ganti(f, "umpan", "melesat"); f.lama = .56; K("umpan", { i: f.i, x: f.x, y: f.y }); return gerakkan(f); } else if (ambil(PAMUNGKAS)) K("kurang", { i: f.i });
        if (ambil(JURUS2)) { if (rapal(f, 3)) return gerakkan(f); }
        if (ambil(JURUS)) { if (rapal(f, kini & BAWAH ? 2 : 1)) return gerakkan(f); }
        if (f.buf[LOMPAT] > 0) {
          if (diTanah && kini & BAWAH && f.pijak) { ambil(LOMPAT); f.pijak = 0; f.y -= .06; f.vy = -2; f.tembus = .25; ganti(f, "diam", "turun"); }
          else if (diTanah) { ambil(LOMPAT); f.vy = 11.6; f.pijak = 0; f.y += .03; f.sisa = 1; f.vx = arah * laju; ganti(f, "diam", "naik"); K("lompat", { x: f.x, y: f.y }); } else if (f.sisa > 0) { ambil(LOMPAT); f.sisa--; f.vy = 10.4; f.vx = arah * laju; f.a = "salto"; f.at = 0; K("lompat", { x: f.x, y: f.y, d: 1 }); }
        }
        if (ambil(LEMPAR) && f.cd <= 0) { hadap(f); ganti(f, "lempar", "lempar"); f.lama = .3; f.saat = .1; f.j = null; f.cd = .3; }
        else for (const [b, k, d, u, bawah, dash] of [[PUKUL, "p", D.KOMBO[f.d.t], D.UDARA.p, "angkat", "hantam"], [TENDANG, "t", D.TENDANG[f.d.t], D.UDARA.t, "sapu", "terbang"], [SENJATA, "s", D.SENJATA[f.d.sj[1]], D.UDARA.s, "senA", DASHS[f.d.sj[1]]]]) {
          if (b === SENJATA && f.cdS > 0 || !ambil(b)) continue; hadap(f); f.ke = { p: 0, t: 0, s: 0 }; f.rantai = 1; f.ke[k] = 1;
          pukul(f, !diTanah && f.y > .2 ? u[0] : f.s === "melesat" ? dash : kini & BAWAH ? bawah : d[0]); break;
        }
      }
      switch (f.s) {
        case "diam": {
          if (diTanah) {
            if (q.s !== "mental") f.kena1 = 0; const maju = arah * f.h; hadap(f); if (M.fase !== "duel" && M.fase !== "ko") { f.vx = 0; f.a = G; break; }
            f.vx += (arah * laju * (maju < 0 ? .78 : 1) - f.vx) * Math.min(1, 18 * DT); const a = arah === 0 ? (f.a === "darat" && f.at < .14 ? "darat" : G) : maju < 0 ? "mundur" : "lari"; if (f.a !== a) { f.a = a; f.at = 0; }
            if (kini & TANGKIS) { ganti(f, "tangkis", "tangkis"); f.vx *= .3; } else if (kini & BAWAH && arah === 0 && f.tn < TENAGA) { f.lamaDiam += DT; if (f.lamaDiam > .14) { ganti(f, "isi", "isi"); K("isi", { i: f.i }); } } else f.lamaDiam = 0;
          } else { f.vx += (arah * laju - f.vx) * Math.min(1, 7 * DT); if (f.a !== "salto" || f.at > .42) { const a = f.vy > 0 ? "naik" : "turun"; if (f.a !== a) { f.a = a; f.at = 0; } } if (f.vy < 2) hadap(f); }
          break; }
        case "melesat": f.vx = f.arahD * 14 * (f.st.lambat > 0 ? .6 : 1); f.inv = f.t < .1 ? .02 : f.inv; if (f.arahD !== f.h) f.a = "mundur"; if (f.t > .2) { f.vx *= .4; diam(f); } break;
        case "tangkis": f.vx *= 1 - 9 * DT; hadap(f); if (!(kini & TANGKIS) && f.t > .12) diam(f); break;
        case "isi": f.vx *= 1 - 12 * DT; tambahTenaga(f, 78 * DT * (1 + (f.d.s[3] - 3) * .1)); if (!(kini & BAWAH) || f.tn >= TENAGA) { f.lamaDiam = 0; diam(f); if (f.tn >= TENAGA) K("penuh", { i: f.i }); } break;
        case "pukul": {
          const m = f.mv; if (diTanah || !m.u) f.vx = f.t < m.k[1] ? f.h * m.g * (abs(q.x - f.x) > .75 ? 1 : .1) : f.vx * (1 - 12 * DT); else { f.vx *= 1 - 3 * DT; if (m.p[1] < -6 && f.t > .1) f.vy = Math.min(f.vy, -9); }
          if (m.tb) { if (!f.hit && f.t >= m.k[0]) { f.hit = 2; Z({ j: "lempar", o: f.i, h: f.h, m: f.d.sj[2] || "titik", p: {}, x: f.x + f.h * 1.15, y: f.y + 1.2, vx: f.h * (m.tb > 1 ? 19 : 17), vy: 0, r: m.tb > 1 ? .3 : .2, d: .46, dm: m.m, jt: m.tb > 1 ? 1 : 0 }); f.vx = -f.h * (m.tb > 1 ? 3 : 1.2); K("lempar", { i: f.i, w: m.tb }); if (m.tb > 1) f.cdS = .9; } }
          else if (!f.hit && f.t >= m.k[0] && f.t <= m.k[1]) { const dx = (q.x - f.x) * f.h; if (dx > -.35 && dx < m.x + .34 && q.y + 1.7 > f.y + m.y[0] && q.y < f.y + m.y[1]) { const r = kenai(f, q, { m: m.m, h: m.h, p: m.p, jatuh: m.jatuh, berat: m.berat, w: m.w, y: Math.min(1.35, (m.y[0] + m.y[1]) / 2) }); if (r) { f.hit = r > 0 ? 1 : 2; if (m.u && r > 0) { f.vy = Math.max(f.vy, m.p[1] > 0 ? 3.4 : f.vy); } } } }
          if (f.t > m.k[1] + .015) { /* sambung kombo */
            if (m.angkat && f.hit === 1 && ambil(LOMPAT)) { f.vy = 12.4; f.y += .03; f.pijak = 0; f.sisa = 1; f.vx = f.h * 3; ganti(f, "diam", "naik"); break; }
            if (f.hit && f.buf[JURUS2] > 0 && f.tn >= 200) { ambil(JURUS2); if (rapal(f, 3)) break; } if (f.hit && f.buf[JURUS] > 0 && f.tn >= 100) { ambil(JURUS); if (rapal(f, kini & BAWAH ? 2 : 1)) break; } if (f.hit === 1 && f.buf[PAMUNGKAS] > 0 && f.tn >= TENAGA) { diam(f); break; }
            if (!m.angkat && !m.jatuh && f.rantai < 6) { /* pukulan, tendangan, dan senjata boleh dicampur; sambungan keenam selalu penutup */
              let lanjut = 0; for (const [b, k, d, bawah] of [[PUKUL, "p", D.KOMBO[f.d.t], "angkat"], [TENDANG, "t", D.TENDANG[f.d.t], "sapu"], [SENJATA, "s", D.SENJATA[f.d.sj[1]], "senA"]]) {
                if (!(f.buf[b] > 0) || m.u && f.rantai > 2 || !m.u && f.ke[k] >= d.length) continue; ambil(b); hadap(f); pukul(f, m.u ? D.UDARA[k][f.rantai] : kini & BAWAH ? bawah : f.rantai > 4 ? d[d.length - 1] : d[f.ke[k]]); f.ke[k]++; f.rantai++; lanjut = 1; break;
              } if (lanjut) break;
            }
          }
          if (f.t >= m.d || m.u && diTanah && f.t > .1) { diam(f); if (!tanah(f)) { f.a = "turun"; f.at = 0; } } break; }
        case "lempar": f.vx *= 1 - 10 * DT; if (!f.j && f.t >= f.saat) { f.j = 1; Z({ j: "lempar", o: f.i, h: f.h, m: f.d.l, p: {}, x: f.x + f.h * .6, y: f.y + 1.25, vx: f.h * 15, vy: diTanah ? 0 : -7, r: .16, d: 1.3 }); K("lempar", { i: f.i }); } if (f.t >= f.lama) diam(f); break;
        case "jurus": {
          const j = f.j, p = j.p; if (j.tipe === "terjang") {
            if (f.t < .16) { f.vx = -f.h * .8; f.a = "tinjuA"; } else { if (!j.keluar) { j.keluar = 1; j.hit = 0; j.tk = 0; f.a = p.m === "tinju" ? "hantam" : "melesat"; f.at = p.m === "tinju" ? .2 : 0; K("terjang", { i: f.i, x: f.x, y: f.y, m: p.m }); Z({ j: "terjang", o: f.i, h: f.h, m: p.m, p: p, x: f.x, y: f.y, r: .8, d: p.jarak / 14 + .1, ikut: 1 }); }
              const maju = f.t < .16 + p.jarak / 14; f.vx = maju ? f.h * 14 * (j.hit && p.hits > 1 ? .6 : 1) : f.vx * (1 - 14 * DT); f.vy = Math.max(f.vy, 0); if (p.m === "tinju") f.at = Math.min(f.at, .33); j.tk -= DT; if (maju && j.hit < p.hits && j.tk <= 0) { const dx = (q.x - f.x) * f.h; if (dx > -.6 && dx < 1.25 && abs(q.y - f.y) < 1.6) { j.hit++; j.tk = .1; const ak = j.hit >= p.hits, r = kenai(f, q, { m: p.dmg, h: .45, p: ak ? [9, p.naik ? 7 : 4] : [6, .5], jurus: 1, jatuh: ak ? 1 : 0, berat: ak ? 1 : 0, ringan: ak ? 0 : 1 }); if (r < 0) { f.vx = -f.h * 3; f.lama = f.t + .3; j.hit = 9; } if (ak && p.hits === 1) f.lama = f.t + .3; } } }
          } else if (j.tipe === "pindah") {
            if (f.t < .16) f.vx = 0; else if (!j.keluar) { j.keluar = 1; asap(f); f.s = "hilang"; f.inv = .3; }
          } else { f.vx *= 1 - 9 * DT; if (!diTanah && f.t < f.saat + .2) f.vy = Math.max(f.vy, -1.5); if (!j.keluar && f.t >= f.saat) { j.keluar = 1; keluarkan(f); } }
          if (f.s === "jurus" && f.t >= f.lama) { f.tameng = 0; diam(f); } break; }
        case "hilang": f.vx = 0; f.vy = 0; if (f.t > .32) { const p = f.j.p; f.x = jepit(q.x - q.h * 1, -BATAS, BATAS); f.y = q.y > .3 ? q.y + .3 : 0; f.pijak = 0; f.inv = .05; hadap(f); asap(f); ganti(f, "tebas", "kapak"); f.at = .1; f.lama = .42; f.hit = 0; f.pp = p; if (p.jeda) q.st.lambat = .9; } break;
        case "tebas": f.vx = 0; if (!f.hit && f.t > .09) { f.hit = 1; if (abs(q.x - f.x) < 1.7 && abs(q.y - f.y) < 1.8) kenai(f, q, { m: f.pp.dmg, h: .5, p: [6.5, 4.4], jurus: 1, jatuh: 1, berat: 1 }); K("ayun", { i: f.i, b: 1 }); } if (f.t > f.lama) diam(f); break;
        case "umpan": f.vx = f.t > .1 && f.t < .46 ? f.h * 15.5 : f.vx * (1 - 14 * DT); if (f.t > .1 && f.t < .5) { const dx = (q.x - f.x) * f.h; if (dx > -.5 && dx < 1.05 && abs(q.y - f.y) < 1.7 && !kebal(q)) { if (q.s === "tangkis" || q.tameng > 0) { kenai(f, q, { m: 90, h: .4, p: [8, 0], jurus: 1, berat: 1 }); ganti(f, "terbuka", "kena1"); f.lama = .5; f.vx = -f.h * 5; f.tn = 90; } else mulaiAdegan(f, q); break; } } if (f.t >= f.lama) { f.tn = Math.max(f.tn, 70); diam(f); } break;
        case "terbuka": f.vx *= 1 - 8 * DT; if (f.t > f.lama) diam(f); break;
        case "kena": case "pusing": case "beku": {
          f.vx *= 1 - 7 * DT; if (f.s === "beku" || f.st.lambat > 0) f.at -= DT * .5; if (f.s === "beku") f.at = .1; if (f.s === "kena" && ambil(TANGKIS) && f.tn >= 100 && f.cdK <= 0) { f.tn -= 100; f.cdK = 3.5; q.kb = 0; kelit(f, q); break; } if (f.t >= f.lama) { if (f.s === "beku") K("lepas", { i: f.i }); if (!diTanah) { ganti(f, "mental", "mental"); } else diam(f); f.kena1 = 0; } break; }
        case "mental": if (ambil(TANGKIS) && f.tn >= 100 && f.cdK <= 0 && f.hp > 0 && M.fase === "duel") { f.tn -= 100; f.cdK = 3.5; q.kb = 0; kelit(f, q); break; } f.vx *= 1 - .9 * DT; if (diTanah && f.vy <= 0) { K("jatuh", { x: f.x, y: f.y, b: f.bantul }); if (f.bantul) { f.bantul = 0; f.vy = 6; f.y += .03; f.pijak = 0; f.vx *= .5; } else { ganti(f, "rebah", "rebah"); f.lama = f.hp > 0 ? .38 : 99; f.vx *= .35; } } break;
        case "rebah": f.vx *= 1 - 8 * DT; f.kena1 = 0; if (f.t > f.lama) { if (kini) f.t = 9; ganti(f, "bangun", "bangun"); f.inv = .62; } break;
        case "bangun": f.vx = 0; if (f.t > .36) diam(f); break;
        case "menang": case "kalah": case "adegan": f.vx = 0; break;
      }
      f.cdK = Math.max(0, (f.cdK || 0) - DT); gerakkan(f);
    }
    function pukul(f, n) { const m = D.PUKUL[n]; f.mv = m; f.hit = 0; ganti(f, "pukul", m.a); K("ayun", { i: f.i, b: m.berat ? 1 : 0, w: m.w }); }
    function gerakkan(f) {
      if (f.s === "adegan") return; const y0 = f.y; f.tembus = Math.max(0, (f.tembus || 0) - DT);
      if (!tanah(f) || f.vy > 0) { const melayang = f.s === "hilang" ? 0 : f.s === "pukul" && f.mv.u && f.vy < 2 && f.mv.p[1] > 0 ? .45 : f.s === "mental" && f.vy < 0 ? .82 : 1; f.vy -= GRAV * melayang * DT; f.y += f.vy * DT; f.pijak = 0; }
      f.x += f.vx * DT; if (f.x < -BATAS || f.x > BATAS) { if (f.s === "mental" && abs(f.vx) > 5) { f.vx = -f.vx * .45; K("tembok", { x: f.x, y: f.y + 1 }); } else f.vx = 0; f.x = jepit(f.x, -BATAS, BATAS); }
      if (f.pijak) { const l = lantai[f.pijak - 1]; if (f.x < l[0] - .2 || f.x > l[1] + .2) { f.pijak = 0; f.y -= .002; } }
      else if (f.vy <= 0 && f.y > 0 && !f.tembus) lantai.forEach((l, i) => { if (y0 >= l[2] - .01 && f.y <= l[2] && f.x > l[0] - .2 && f.x < l[1] + .2) { f.y = l[2]; f.pijak = i + 1; mendarat(f); } });
      if (f.y <= 0) { f.y = 0; if (f.vy < 0) mendarat(f); } f.y = Math.min(f.y, 9);
    }
    function mendarat(f) { if (f.s === "mental") return; const k = f.vy; f.vy = 0; f.sisa = 1; if (f.s === "diam" && k < -4) { f.a = "darat"; f.at = 0; K("darat", { x: f.x, y: f.y }); } }

    /* ---------------- jurus pamungkas: adu cepat tombol ---------------- */
    function mulaiAdegan(f, q) {
      const buat = () => { const a = []; for (let i = 0; i < 6; i++) { let b; do b = QTE[Math.floor(Math.random() * 5)]; while (b === a[i - 1]); a.push(b); } return a; };
      M.fase = "adegan"; M.z = M.z.filter(z => z.j === "barang"); M.ad = { o: f.i, t: 0, q: [buat(), buat()], n: [0, 0], salah: [0, 0], ai: [.3, .3], sel: 0, x: f.x, h: f.h }; f.h = sign(q.x - f.x); f.y = q.y = 0; f.pijak = q.pijak = 0; f.vx = q.vx = f.vy = q.vy = 0; f.tameng = q.tameng = 0; ganti(f, "adegan", "segel"); ganti(q, "adegan", "kena1"); q.kena1 = 0; f.kb = q.kb = 0; K("adegan", { i: f.i, n: f.d.p[0] });
    }
    function urusAdegan() {
      const A = M.ad, f = M.f[A.o], q = lw(f); A.t += DT; [f, q].forEach(g => { g.at += DT; const t = g.masuk & ~g.lalu; g.lalu = g.masuk;
        if (A.t > ADG.judul && A.t < ADG.adu && A.n[g.i] < 6) { A.salah[g.i] = Math.max(0, A.salah[g.i] - DT);
          if (g.ai) { A.ai[g.i] -= DT; if (A.ai[g.i] <= 0) { A.ai[g.i] = acak(.2, .34) + [.36, .19, .06][g.ai.k]; if (Math.random() < [.7, .85, .95][g.ai.k]) { A.n[g.i]++; K("adu", { i: g.i, ok: 1 }); } else A.salah[g.i] = .3; } }
          else if (t && !A.salah[g.i]) { if (t & A.q[g.i][A.n[g.i]]) { A.n[g.i]++; K("adu", { i: g.i, ok: 1 }); } else if (t & 31) { A.salah[g.i] = .28; K("adu", { i: g.i, ok: 0 }); } } } });
      if (!A.sel && A.t >= ADG.adu) { A.sel = 1; A.m = Math.round((205 + A.n[f.i] / 6 * 125 - A.n[q.i] / 6 * 85) * (.9 + f.d.s[3] * .035) * (f.buff.kuat > 0 ? 1.15 : 1)); K("lepasPamungkas", { i: f.i }); }
      if (A.sel === 1 && A.t >= ADG.kena) { A.sel = 2; const m = A.m; q.hp = Math.max(M.latihan ? 1 : 0, q.hp - m); f.dmg += m; if (f.d.p[2].pulih) { f.hp = Math.min(HP, f.hp + f.d.p[2].pulih); K("pulih", { i: f.i, m: f.d.p[2].pulih }); } K("kena", { x: q.x, y: 1.1, m: m, b: 3, o: f.i, a: f.h, c: 1 }); if (M.latihan) q.tPulih = 1.4; }
      if (A.t >= ADG.akhir) { M.fase = "duel"; M.ad = null; q.x = jepit(f.x + f.h * 3.4, -BATAS, BATAS); if (abs(q.x - f.x) < 1.5) f.x = jepit(q.x - f.h * 3.4, -BATAS, BATAS); diam(f); f.inv = .3; ganti(q, "mental", "mental"); q.y = 1; q.vx = f.h * 3; q.vy = 2; if (q.hp <= 0) roboh(f, q); }
    }

    /* ---------------- lawan komputer ---------------- */
    function pikir(f) {
      const A = f.ai, q = lw(f), k = A.k, dx = abs(q.x - f.x), arahLawan = q.x > f.x ? KANAN : KIRI, mundur = arahLawan === KANAN ? KIRI : KANAN, U = Math.random, boros = A.rcn < 3 && f.tn >= A.rcn * 100 || f.tn >= 100 && f.hp < HP * .3 && f.tn < 200, tblJurus = () => A.rcn === 2 && f.tn >= 200 ? JURUS2 : JURUS | (U() < .45 ? BAWAH : 0), RS = { pedang: 2, tombak: 2.5, palu: 1.7, ganda: 1.5, cambuk: 3, tembak: 5.5 }[f.d.sj[1]], tblSerang = () => { const r = U(); return r < .44 ? PUKUL : r < .74 || f.cdS > 0 ? TENDANG : SENJATA; }; A.tp -= DT; A.lama -= DT;
      /* reaksi: menangkis atau berkelit saat diserang */
      const bahaya = q.s === "pukul" && q.t < q.mv.k[0] + .03 && dx < q.mv.x + .7 && abs(q.y - f.y) < 1.8 || q.s === "umpan" && dx < 5 || M.z.some(z => z.o !== f.i && /^(bola|balik|ombak|panggil|pusar|bayang)$/.test(z.j) && !(z.tunda > 0) && (f.x - z.x) * z.h > 0 && abs(f.x - z.x) < 2.6);
      if (bahaya && !A.lihat) { A.lihat = 1; if ((f.s === "diam" || f.s === "tangkis" || f.s === "isi") && U() < [.16, .42, .7][k]) { A.bit = TANGKIS; A.lama = acak(.18, .5); A.tp = A.lama; f.lalu &= ~TANGKIS; } else if (U() < [.03, .1, .2][k] && f.s === "diam") { A.bit = LOMPAT | mundur; A.lama = .16; A.tp = .3; } } else if (!bahaya) A.lihat = 0;
      if ((f.s === "kena" || f.s === "mental") && f.kena1 > 2 && f.tn >= 100 && U() < [.002, .008, .022][k]) { f.lalu &= ~TANGKIS; f.masuk = TANGKIS; return; }
      if (f.s === "pukul") { /* lanjutkan kombo kalau kena */ const m = f.mv; if (f.t > m.k[1] && f.hit && !A.sambung) { A.sambung = 1; const r = U(); f.masuk = 0; f.lalu = 0; if (f.hit === 1 && m.angkat && r < [.3, .6, .85][k]) f.masuk = LOMPAT; else if (f.hit === 1 && f.tn >= TENAGA && f.rantai >= 2 && r < [.2, .5, .75][k]) f.masuk = PAMUNGKAS; else if (f.hit === 1 && boros && f.rantai >= 3 && r < [.1, .25, .4][k]) f.masuk = tblJurus(); else if (r < [.6, .82, .96][k]) { const sama = m.w ? SENJATA : /^(tendang|samping|lutut|tinggi|udara)$/.test(m.a) ? TENDANG : PUKUL; f.masuk = (U() < .68 ? sama : tblSerang()) | (f.rantai === 2 && !m.u && U() < .2 ? BAWAH : 0); } return; } if (f.t <= m.k[1]) A.sambung = 0; f.masuk = 0; return; }
      if (A.tp <= 0) {
        A.tp = [.42, .25, .13][k] * acak(.7, 1.4); A.bit = 0; A.lama = A.tp; const r = U(), barang = M.z.find(z => z.j === "barang" && abs(z.x - f.x) < 5), lawanRebah = q.s === "rebah" || q.s === "mental" || q.s === "bangun";
        if (!tanah(f)) { if (dx < 1.5 && r < .7) { A.bit = tblSerang(); f.lalu = 0; } else A.bit = arahLawan; }
        else if (f.tn >= TENAGA && dx < 4.2 && dx > .9 && r < [.3, .55, .7][k] && !lawanRebah) { A.bit = PAMUNGKAS; f.lalu = 0; }
        else if (barang && dx > 2.2 && r < .5) A.bit = barang.x > f.x ? KANAN : KIRI;
        else if (dx > 4.6) { if (f.tn < A.rcn * 100 && r < [.4, .5, .5][k] || lawanRebah && r < .7) { A.bit = BAWAH; A.lama = A.tp = acak(.5, 1.1); } else if (boros && r < .66) { A.bit = tblJurus(); f.lalu = 0; } else if (dx < RS && f.cdS <= 0 && r < .8) { A.bit = SENJATA; f.lalu = 0; } else if (r < .78) { A.bit = LEMPAR; f.lalu = 0; } else { A.bit = arahLawan; if (U() < .3 && f.s === "diam") { f.dbl[arahLawan === KANAN ? 1 : 0] = .2; f.lalu = 0; } } }
        else if (dx > 1.35) { if (boros && r < [.14, .26, .32][k]) { A.bit = tblJurus(); f.lalu = 0; } else if (dx < RS && f.cdS <= 0 && r < [.34, .5, .6][k]) { A.bit = SENJATA; f.lalu = 0; } else if (r < .86) A.bit = arahLawan | (U() < .12 ? LOMPAT : 0); else if (r < .93) A.bit = mundur; else { A.bit = LEMPAR; f.lalu = 0; } }
        else if (lawanRebah) { A.bit = U() < .3 ? mundur : BAWAH; } else if (r < [.5, .72, .86][k]) { A.bit = tblSerang() | (U() < .16 ? BAWAH : 0); f.lalu = 0; } else if (r < .92) { A.bit = mundur; A.lama = .3; } else { A.bit = TANGKIS; A.lama = .35; }
        if (q.y > 1.6 && f.y < .5 && U() < .4) A.bit |= LOMPAT;
      }
      f.masuk = A.lama > 0 ? A.bit : 0;
    }

    /* ---------------- alur ronde ---------------- */
    function rondeBaru() { const s = M.f; M.f = [Petarung(0), Petarung(1)]; M.f.forEach((f, i) => { f.dmg = s[i].dmg; f.puncak = s[i].puncak; f.tn = Math.max(100, Math.min(200, s[i].tn)); f.musim = s[i].musim; f.masuk = 0; }); M.z = []; M.waktu = WAKTU; M.fase = "intro"; M.tf = 0; M.lambat = 1; M.henti = 0; M.kalah = null; M.tBarang = 9; K("ronde", { n: M.ronde }); }
    M.langkah = () => {
      M.jam += DT; M.tf += DT;
      if (M.fase === "intro") { M.f.forEach(f => { f.at += DT; f.a = M.tf < 1.1 ? "santai" : f.d.t === "kuat" ? "kuat" : "siaga"; f.lalu = f.masuk; }); if (M.tf > 2.1) { M.fase = "duel"; M.tf = 0; M.f.forEach(diam); K("mulai"); } return; }
      if (M.fase === "adegan") { urusAdegan(); return; }
      if (M.henti > 0) { M.henti -= DT; M.f.forEach(f => { SEMUA.forEach(b => { if (f.masuk & ~f.lalu & b) f.buf[b] = .2; }); if (f.masuk & ~f.lalu & TANGKIS) f.tg = 0; f.lalu = f.masuk; }); return; }
      if (M.fase === "duel") { M.f.forEach(f => { if (f.ai) pikir(f); }); if (!M.latihan) { M.waktu -= DT; M.tBarang -= DT; if (M.tBarang <= 0) { M.tBarang = acak(11, 17); if (!M.z.some(z => z.j === "barang")) { const m = ["kopi", "teh", "stempel"][Math.floor(Math.random() * 3)]; Z({ j: "barang", o: 0, h: 1, m: m, p: {}, x: acak(-7, 7), y: 8, r: .4, d: 14 }); K("barang", { n: m }); } } if (M.waktu <= 0) { M.waktu = 0; const a = M.f[0].hp, b = M.f[1].hp; M.kalah = abs(a - b) < 1 ? -1 : a < b ? 0 : 1; M.fase = "ko"; M.tf = 1; M.lambat = 1; K("habis"); } } }
      M.f.forEach(urusPetarung); if (M.fase === "adegan") return;
      const a = M.f[0], b = M.f[1], jx = b.x - a.x; if (abs(jx) < .62 && abs(a.y - b.y) < 1.3 && a.s !== "hilang" && b.s !== "hilang" && a.s !== "rebah" && b.s !== "rebah" && a.s !== "mental" && b.s !== "mental") { const d = (.62 - abs(jx)) / 2 * (jx < 0 ? -1 : 1); a.x = jepit(a.x - d, -BATAS, BATAS); b.x = jepit(b.x + d, -BATAS, BATAS); }
      M.z = M.z.filter(urusZat); M.f.forEach(f => { f.x = jepit(f.x, -BATAS, BATAS); });
      if (M.fase === "ko") { M.lambat = M.tf < .5 ? .28 : 1; if (M.tf > 2 && !M.usai) { M.usai = 1; if (M.kalah >= 0) { const w = 1 - M.kalah; M.skor[w]++; M.f[w].h = 1; ganti(M.f[w], "menang", "menang" + (1 + Math.floor(Math.random() * 3))); if (M.f[M.kalah].hp > 0) ganti(M.f[M.kalah], "kalah", "duduk"); else M.f[M.kalah].inv = 9; K("usai", { i: w, sempurna: M.f[w].hp >= HP - 1 }); } else K("usai", { i: -1 }); } if (M.tf > 4.6) { M.usai = 0; const j = M.skor[0] >= M.butuh ? 0 : M.skor[1] >= M.butuh ? 1 : -1; if (j >= 0) { M.fase = "selesai"; M.menang = j; K("selesai", { i: j }); } else { M.ronde++; rondeBaru(); } } }
    };
    M.maju = (dt, sisa) => { let k = M.lambat; if (M.pelan > 0) { M.pelan -= dt; k = Math.min(k, .36); } sisa = (sisa || 0) + dt * k; let n = 0; while (sisa >= DT && n++ < 6) { sisa -= DT; M.langkah(); } return Math.min(sisa, DT); };
    M.ambilKejadian = () => { const k = M.kej; M.kej = []; return k; };
    K("ronde", { n: 1 }); return M;
  }

  /* ---------------- potret keadaan untuk perangkat lawan (ringkas) ---------------- */
  const b2 = v => Math.round(v * 100) / 100, S1 = ["diam", "isi", "tangkis", "beku", "hilang", "rebah", "adegan", "umpan", "pusing", "menang", "kalah", "melesat", "mental", "jurus", "pukul", "kena"];
  function potret(M) {
    return [M.fase, b2(M.tf), Math.ceil(M.waktu), M.skor, M.pelan > 0 ? Math.min(M.lambat, .36) : M.lambat, M.ronde, M.f.map(f => [b2(f.x), b2(f.y), f.h, f.a, b2(f.at), Math.round(f.hp), Math.round(f.tn), Math.max(0, S1.indexOf(f.s)), f.kb, (f.buff.cepat > 0 ? 1 : 0) | (f.buff.kuat > 0 ? 2 : 0) | (f.buff.tahan > 0 ? 4 : 0) | (f.st.lambat > 0 ? 8 : 0) | (f.st.bakar > 0 ? 16 : 0) | (f.inv > 0 ? 32 : 0), b2(f.vx), b2(f.vy), Math.round(f.jg)]),
      M.z.filter(z => !(z.tunda > 0)).map(z => [z.i, z.j, z.m || 0, z.o, b2(z.x), b2(z.y), z.h, b2(z.r || 0), b2(z.t), b2(z.d), z.u || 0, b2(z.pj || z.x2 || z.s || z.saat || 0), z.y2 != null ? b2(z.y2) : z.mu != null ? z.mu : z.kn || 0, b2(z.vx || 0), b2(z.vy || 0)]),
      M.ad ? [M.ad.o, b2(M.ad.t), M.ad.q, M.ad.n, M.ad.salah.map(b2), M.ad.sel] : 0, b2(M.henti)];
  }
  function bacaPotret(p) {
    return { fase: p[0], tf: p[1], waktu: p[2], skor: p[3], lambat: p[4], ronde: p[5], f: p[6].map((a, i) => ({ i: i, x: a[0], y: a[1], h: a[2], a: a[3], at: a[4], hp: a[5], tn: a[6], s: S1[a[7]], kb: a[8], tanda: a[9], vx: a[10], vy: a[11], jg: a[12] })), z: p[7].map(a => ({ i: a[0], j: a[1], m: a[2], o: a[3], x: a[4], y: a[5], h: a[6], r: a[7], t: a[8], d: a[9], u: a[10], n: a[11], k: a[12], vx: a[13], vy: a[14] })), ad: p[8] ? { o: p[8][0], t: p[8][1], q: p[8][2], n: p[8][3], salah: p[8][4], sel: p[8][5] } : null, henti: p[9] };
  }
  L.mesin = { Mesin: Mesin, potret: potret, bacaPotret: bacaPotret, HP: HP, TENAGA: TENAGA, BATAS: BATAS, PANGGUNG: PANGGUNG, DT: DT, ADG: ADG, SINEMA: SINEMA, T: { KIRI: KIRI, KANAN: KANAN, LOMPAT: LOMPAT, BAWAH: BAWAH, PUKUL: PUKUL, JURUS: JURUS, TANGKIS: TANGKIS, LEMPAR: LEMPAR, PAMUNGKAS: PAMUNGKAS, TENDANG: TENDANG, SENJATA: SENJATA, JURUS2: JURUS2 } };
})();
