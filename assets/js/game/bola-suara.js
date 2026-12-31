/* =====================================================================
   PINTU Kukar — game "Liga Statistik", bagian suara: penonton, nyanyian
   suporter, tendangan, peluit, jurus, dan komentator.
   Rekamannya ada di assets/audio/bola (dibuat dengan ElevenLabs). Komentator
   sengaja tidak menyebut nama: berkas suara ini publik, jadi nama pemain hanya
   muncul di teks layar.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.PINTU_BOLA;
  /* letak tiap potongan di dalam berkasnya: [mulai, panjang] dalam detik */
  const LETAK = {
    efek: { tendang: [0.35, 0.295], oper1: [0.805, 0.2], oper2: [1.165, 0.2], oper3: [1.525, 0.2], sarung1: [1.885, 0.26], sarung2: [2.305, 0.24], badan: [2.705, 0.338], tekel1: [3.203, 0.8], tekel2: [4.163, 0.8], jaring1: [5.123, 0.765], jaring2: [6.048, 0.68], tiang1: [6.888, 0.645], tiang2: [7.693, 0.64], pluit1: [8.493, 0.96], pluit1b: [9.613, 0.94], pluit2: [10.713, 1.86], pluit3: [12.733, 2.36], isi: [15.253, 3.0], super1: [18.413, 2.3], super2: [20.873, 2.3], dash: [23.333, 1.35], tahan: [24.843, 1.8] },
    tribun: { latar1: [0.6, 13.4], latar2: [14.66, 13.8], nyanyi1: [29.12, 10.0], nyanyi2: [39.78, 10.0], sorak1: [50.19, 7.9], sorak2: [58.25, 7.7], ooh1: [66.11, 3.2], ooh2: [69.47, 3.2] },
    komentar: { gol1: [0.35, 3.031], gol2: [3.502, 3.27], gol3: [6.891, 3.44], gol4: [10.451, 2.01], gol5: [12.582, 3.377], gol6: [16.079, 3.885], gol7: [20.084, 2.586], gol8: [22.79, 2.932], diri: [25.842, 2.41], tembak1: [28.372, 0.82], tembak2: [29.312, 1.35], tembak3: [30.782, 0.72], tembak4: [31.622, 1.356], tepis1: [33.098, 2.68], tepis2: [35.898, 2.07], tepis3: [38.088, 2.302], tepis4: [40.51, 1.68], lebar1: [42.31, 2.14], lebar2: [44.57, 2.25], lebar3: [46.94, 1.99], lebar4: [49.05, 1.92], tiang1: [51.09, 2.53], tiang2: [53.74, 2.37], rebut1: [56.23, 2.18], rebut2: [58.53, 1.822], rebut3: [60.472, 1.59], giring: [62.182, 1.41], jurus1: [63.712, 1.75], jurus2: [65.582, 1.686], pamungkas1: [67.388, 2.07], pamungkas2: [69.578, 1.874], tahan: [71.572, 1.59], penalti: [73.282, 2.558], tangkap: [75.96, 1.69], foul: [77.77, 2.41], kuning: [80.3, 1.03], merah: [81.45, 2.6], offside: [84.17, 2.88], sudut: [87.17, 1.03], akhir: [88.32, 2.5], paruh: [90.94, 2.86], babak2: [93.92, 1.84], usai: [95.88, 3.18], adu: [99.18, 1.99], juara: [101.29, 2.287], datang: [103.697, 2.745], mulai: [106.562, 1.675] }
  };
  /* kalimat komentator: [potongan suara..., teks layar]. {p} pemain, {t} timnya, {l} lawan, {j} jurus */
  const KATA = {
    gol: [["gol1", "gol7", "Goool! Luar biasa, {p}!"], ["gol2", "gol8", "Masuk! {p} menaruh bola di gawang {l}!"], ["gol3", "Gol! Gol! Gol! Kiper {l} tidak berkutik! {p} mencetak gol."], ["gol4", "Gol yang cantik sekali dari {p}!"], ["gol5", "gol6", "Goool! Tendangan yang luar biasa dari {p}!"]],
    diri: [["diri", "Aduh, {p} memasukkan bola ke gawang sendiri!"]],
    tembak: [["tembak1", "tembak3", "Tembak! {p} mencoba peruntungannya."], ["tembak2", "tembak4", "Langsung ditembak {p}!"]],
    tepis: [["tepis1", "tepis3", "Ditepis {p}! Penyelamatan gemilang!"], ["tepis2", "tepis4", "{p} terbang, selamat!"]],
    tangkap: [["tangkap", "Aman, bola dipeluk {p}."]],
    melenceng: [["lebar1", "lebar3", "Aaah, melebar tipis!"], ["lebar2", "lebar4", "Sayang sekali, melenceng."]],
    tiang: [["tiang1", "tiang2", "Kena tiang! Nyaris!"]],
    foul: [["foul", "Pelanggaran {p}. Wasit meniup peluit."]],
    kuning: [["kuning", "Kartu kuning untuk {p}!"]],
    merah: [["merah", "Kartu merah! {p} harus keluar!"]],
    pen: [["penalti", "Penalti untuk {t}! Ini kesempatan emas!"]],
    offside: [["offside", "Offside! Hakim garis mengangkat bendera untuk {p}."]],
    sudut: [["sudut", "Tendangan sudut untuk {t}."]],
    rebut: [["rebut1", "rebut2", "Direbut {p}! Rapi sekali."], ["rebut3", "Bola berpindah ke kaki {p}."]],
    dash: [["giring", "Lihat giringan {p}!"]],
    jurus: [["jurus1", "jurus2", "Jurus andalan {p} keluar: {j}!"]],
    pamungkas: [["pamungkas1", "pamungkas2", "Awas, jurus pamungkas {p}: {j}!"]],
    tahan: [["tahan", "{p} bersiap menahan!"]],
    datang: [["datang", "Selamat datang di Stadion Satu Data!"]],
    mulai: [["mulai", "Pertandingan dimulai!"]],
    paruh: [["paruh", "Babak pertama selesai. Kita turun minum."]],
    babak2: [["babak2", "Babak kedua dimulai!"]],
    akhir: [["akhir", "Waktu hampir habis, tekan terus!"]],
    usai: [["usai", "Peluit panjang! Pertandingan selesai!"]],
    adu: [["adu", "Kita lanjut ke adu penalti!"]],
    juara: [["juara", "Inilah juara Piala Data!"]]
  };
  const antara = (a, b) => a + Math.random() * (b - a), jepit = (v, a, b) => v < a ? a : v > b ? b : v;

  function Suara(api) {
    const B = api.bunyi, S = { siap: false, gagal: false }, buf = {}, geser = {}, pundi = {};
    let mati = false, bus = null, gLatar = null, gEfek = null, gUcap = null, c = null, trb = null, mauMain = false, ucapan = null, ucapAkhir = 0, oohT = 0, sorakan = [];

    /* ---------------- memuat ---------------- */
    const urai = b => new Promise((ok, no) => { const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100), p = o.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); });
    async function ambil(n) {
      const r = await fetch("assets/audio/bola/" + n + ".mp3?v=" + (api.host.versi || 1)); if (!r.ok) throw new Error(n + " " + r.status);
      const b = await urai(await r.arrayBuffer()), x = b.getChannelData(0), m = Math.min(x.length, b.sampleRate * .3); let i = 0; while (i < m && Math.abs(x[i]) < .35) i++;
      /* ketukan penanda ada di detik 0,1; selisihnya adalah jeda awal MP3 yang berbeda tiap peramban */
      geser[n] = i < m ? i / b.sampleRate - .1 : 0; buf[n] = b;
    }
    S.muat = () => S.janji || (S.janji = Promise.all(Object.keys(LETAK).map(ambil)).then(() => { if (mati) return; S.siap = true; if (mauMain) mulaiLatar(); }).catch(e => { S.gagal = true; if (window.console) console.warn("Suara pertandingan tidak termuat", e); }));

    /* ---------------- jalur suara: latar mengecil sendiri saat komentator bicara ---------------- */
    function jalur() {
      if (bus) return true; const o = B.keluar(); c = B.konteks(); if (!c || !o) return false;
      bus = c.createGain(); const k = c.createDynamicsCompressor(), g = c.createGain(); k.threshold.value = -12; k.ratio.value = 4; k.attack.value = .004; k.release.value = .22; k.knee.value = 10; g.gain.value = 1.15;
      gLatar = c.createGain(); gEfek = c.createGain(); gUcap = c.createGain(); gEfek.gain.value = .8; gUcap.gain.value = 1.25; [gLatar, gEfek, gUcap].forEach(q => q.connect(bus)); bus.connect(k); k.connect(g); g.connect(o); S.simpul = g; return true;
    }
    function putar(b, n, ke, v, laju, tunda, lingkar) {
      const l = LETAK[b][n], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (tunda || 0), m = l[0] + geser[b]; s.buffer = buf[b]; s.playbackRate.value = laju || 1; g.gain.value = v; s.connect(g); g.connect(ke);
      if (lingkar) { s.loop = true; s.loopStart = m; s.loopEnd = m + l[1]; s.start(t, m + (lingkar === 2 ? Math.random() * l[1] : 0)); } else s.start(t, Math.max(0, m - .004), l[1] + .01);
      s.onended = () => { try { g.disconnect(); } catch (e) { /* sudah lepas */ } }; return { s: s, g: g };
    }
    const bisa = () => S.siap && !mati && jalur();
    S.efek = (n, v, laju, tunda) => { if (!bisa()) return false; putar("efek", n, gEfek, v == null ? 1 : v, laju, tunda); return true; };

    /* ---------------- tribun ---------------- */
    function mulaiLatar() { if (trb || !bisa()) return; const a = putar("tribun", "latar1", gLatar, 0, 1, 0, 2), b = putar("tribun", "latar2", gLatar, 0, 1, 0, 2); trb = { a: a, b: b, v: .1, k: 0, t: 0, ny: null, nyT: antara(6, 12), ke: Math.random() < .5 ? 1 : 2 }; }
    S.mulai = () => { mauMain = true; mulaiLatar(); };
    const padam = (q, d) => { const t = c.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, d / 3); try { q.s.stop(t + d * 1.6); } catch (e) { /* sudah berhenti */ } };
    S.henti = () => { mauMain = false; sorakan.forEach(q => padam(q, .5)); sorakan = []; if (trb) { padam(trb.a, .5); padam(trb.b, .5); if (trb.ny) padam(trb.ny, .4); trb = null; } if (ucapan) { padam(ucapan, .15); ucapan = null; pulih(0); } };
    /* tegang 0..1: makin dekat gawang makin ramai */
    S.riuh = (dt, tegang) => {
      if (!trb) return; const q = trb; q.v += (tegang - q.v) * Math.min(1, dt * 1.4); q.k = Math.max(0, q.k - dt * .28); q.nyT -= dt; q.t -= dt; if (oohT > 0) oohT -= dt;
      if (q.nyT <= 0) { if (q.ny) { padam(q.ny, 1.6); q.ny = null; q.nyT = antara(12, 22); } else { q.ke = 3 - q.ke; q.ny = putar("tribun", "nyanyi" + q.ke, gLatar, 0, 1, 0, 1); q.nyT = 20; } }
      if (q.t > 0) return; q.t = .1; const t = c.currentTime; q.a.g.gain.setTargetAtTime(.52 + q.v * .3 + Math.min(1, q.k) * .2, t, .25); q.b.g.gain.setTargetAtTime(.1 + q.v * .75 + Math.min(1, q.k) * .85, t, .18); if (q.ny && q.nyT > 0) q.ny.g.gain.setTargetAtTime(Math.max(.1, .5 - q.k * .4), t, .7);
    };
    const seru = (n, v, laju, tunda) => { const q = putar("tribun", n, gLatar, v, laju, tunda), l = q.s.onended; sorakan.push(q); q.s.onended = () => { l(); sorakan = sorakan.filter(z => z !== q); }; };
    /* k kekuatan 0..1, jenis: "gol" sorakan panjang, "ooh" keluhan serempak, kosong cukup menaikkan riuh */
    S.sorak = (k, jenis) => { if (trb) trb.k = Math.max(trb.k, jenis === "gol" ? k * 2 : k); if (!jenis || !bisa()) return; if (jenis === "ooh") { if (oohT > 0) return; oohT = 2.4; seru(Math.random() < .5 ? "ooh1" : "ooh2", 1.2 * k, antara(.96, 1.05)); } else { const m = Math.random() < .5 ? 1 : 2; seru("sorak" + m, 1.7 * k, antara(.97, 1.03)); seru("sorak" + (3 - m), 1.3 * k, antara(.94, 1), 2.1); oohT = 5; } };

    /* ---------------- komentator ---------------- */
    const pulih = d => { const t = c.currentTime + d; gLatar.gain.setTargetAtTime(1, t, .3); };
    const giliran = (k, d) => { let p = pundi[k]; if (!p || !p.length) { p = d.map((_, i) => i); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; } if (pundi["a" + k] === p[p.length - 1] && p.length > 1) p.unshift(p.pop()); } const n = p.pop(); pundi[k] = p; pundi["a" + k] = n; return d[n]; };
    /* mutu 1 biasa, 2 penting, 3 paling penting. Mengembalikan teks layar, atau "" kalau komentator sedang bicara hal yang lebih penting */
    S.ucap = (k, mutu, tunda) => {
      const d = KATA[k]; if (!d) return ""; const kini = performance.now() / 1000; if (ucapan && kini < ucapan.t && (ucapan.mutu > mutu || ucapan.mutu === mutu && (mutu < 2 || kini < ucapan.t - .5))) return ""; if (mutu < 2 && kini < ucapAkhir + .9) return "";
      const q = giliran(k, d), teks = q[q.length - 1]; if (!S.nyala || !bisa()) { ucapAkhir = kini + 1.6; return teks; }
      if (ucapan && kini < ucapan.t) padam(ucapan, .1); const n = giliran(k + q[0], q.slice(0, -1)), p = LETAK.komentar[n][1]; ucapan = putar("komentar", n, gUcap, 1, 1, tunda || 0); ucapan.mutu = mutu; ucapan.n = n; ucapan.t = kini + p + (tunda || 0); ucapAkhir = ucapan.t; S.terakhir = n;
      const t = c.currentTime + (tunda || 0); gLatar.gain.cancelScheduledValues(t); gLatar.gain.setTargetAtTime(.48, t, .07); pulih((tunda || 0) + p - .1); return teks;
    };
    S.nyala = true;

    S.jeda = () => { if (!bus) return; const t = c.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .03); if (ucapan) { padam(ucapan, .1); ucapan = null; gLatar.gain.cancelScheduledValues(t); pulih(0); } };
    S.lanjut = () => { if (!bus) return; const t = c.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(1, t, .12); };
    S.buang = () => { if (bus) { S.henti(); const b = bus, g = S.simpul, t = c.currentTime; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, .08); setTimeout(() => { b.disconnect(); g.disconnect(); }, 600); } mati = true; for (const k in buf) delete buf[k]; };
    return S;
  }
  N.suara = { Suara: Suara, LETAK: LETAK, KATA: KATA };
})();
