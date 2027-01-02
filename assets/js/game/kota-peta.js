/* =====================================================================
   PINTU Kukar — Virtual Office BPS Kukar, bagian peta: kota Tenggarong skala 1:1.
   Data jalan, sungai, dan bentuk bangunan: (c) Kontributor OpenStreetMap
   (ODbL 1.0), lihat assets/data/kota-tenggarong.json.
   Satuan meter. x = timur, z = selatan, y = atas. Asal = depan kantor BPS.
   Arah hadap = atan2(x, z); belok kanan = arah berkurang.
   ===================================================================== */
(function () {
  "use strict";
  const J = window.PINTU_KOTA = window.PINTU_KOTA || {}, PI = Math.PI;
  const jepit = (v, a, b) => v < a ? a : v > b ? b : v, halus = (a, b, x) => { x = jepit((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const acakTetap = (i, j) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const acakBenih = b => () => { b = b + 0x6D2B79F5 | 0; let t = Math.imul(b ^ b >>> 15, 1 | b); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const B64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const SEL = 32, kunci = (i, j) => (i + 500) * 1000 + (j + 500);

  J.Peta = function (D) {
    const P = { titikRuas: titikRuas, nama: D.nama, JENIS: D.jenis, ruas: [], simpul: [], landmark: D.landmark, tempat: D.tempat.map(q => ({ n: D.nama[q[0]], j: q[1], x: q[2], z: q[3] })), desa: D.desa, spbu: D.spbu, pohon: D.pohon, hijau: D.hijau, lapangan: D.lapangan, batas: D.batas || [-4440, -4710, 4990, 5760], sinyal: D.sinyal || null, wil: D.wil || { id: "tenggarong", n: "Tenggarong" } }; P.utama = !D.wil;
    const sisi = s => { const o = []; for (let i = 0; i < s.length; i += 2) o.push([s[i], s[i + 1]]); return o; };

    /* ---------------- bangunan: larik datar supaya ringan ---------------- */
    const bi = B64(D.bangunan, Int16Array), bb = B64(D.bentuk, Uint8Array), N = bi.length / 3;
    const G = P.b = { n: N, x: new Float32Array(N), z: new Float32Array(N), w: new Float32Array(N), d: new Float32Array(N), y: new Float32Array(N), s: new Float32Array(N), c: new Float32Array(N), j: new Uint8Array(N), l: new Uint8Array(N), nm: new Int16Array(N) }, kb = new Map();
    for (let i = 0; i < N; i++) { G.x[i] = bi[i * 3] / 5; G.z[i] = bi[i * 3 + 1] / 5; G.nm[i] = bi[i * 3 + 2]; G.w[i] = bb[i * 6] / 2.5; G.d[i] = bb[i * 6 + 1] / 2.5; G.y[i] = bb[i * 6 + 2] / 256 * 2 * PI; G.j[i] = bb[i * 6 + 3]; G.l[i] = bb[i * 6 + 4]; G.s[i] = Math.sin(G.y[i]); G.c[i] = Math.cos(G.y[i]); }
    const isiKisi = (peta, x0, z0, x1, z1, v) => { for (let a = Math.floor(x0 / SEL); a <= Math.floor(x1 / SEL); a++) for (let b = Math.floor(z0 / SEL); b <= Math.floor(z1 / SEL); b++) { const k = kunci(a, b); let l = peta.get(k); if (!l) peta.set(k, l = []); l.push(v); } };
    /* kotak tabrakan tambahan (landmark, pagar) memakai larik yang sama bentuknya */
    const kt = P.kotak = []; for (let i = 0; i < N; i++) { const r = Math.hypot(G.w[i], G.d[i]) / 2; isiKisi(kb, G.x[i] - r, G.z[i] - r, G.x[i] + r, G.z[i] + r, i); }
    /* lantai yang lebih tinggi dari tanah, misalnya serambi pasar */ const pg = []; P.tambahPanggung = (x, z, w, d, y, h) => { pg.push({ x: x, z: z, w: w, d: d, s: Math.sin(y), c: Math.cos(y), h: h }); };
    P.tambahKotak = (x, z, w, d, y, t) => { kt.push({ x: x, z: z, w: w, d: d, s: Math.sin(y), c: Math.cos(y), t: t || 99 }); const r = Math.hypot(w, d) / 2; isiKisi(kb, x - r, z - r, x + r, z + r, -kt.length); };
    P.bangunanDekat = (x, z, r, f) => { const sudah = new Set(); for (let a = Math.floor((x - r) / SEL); a <= Math.floor((x + r) / SEL); a++) for (let b = Math.floor((z - r) / SEL); b <= Math.floor((z + r) / SEL); b++) { const l = kb.get(kunci(a, b)); if (l) for (const i of l) if (i >= 0 && !sudah.has(i)) { sudah.add(i); f(i); } } };
    /* dorong lingkaran (x,z,r) keluar dari bangunan. Hasil: o.x, o.z, o.nx, o.nz, o.kena */
    P.dorong = (o, r, y) => {
      o.kena = 0; o.nx = o.nz = 0; for (let u = 0; u < 2; u++) { const l = kb.get(kunci(Math.floor(o.x / SEL), Math.floor(o.z / SEL))); if (!l) return o; let ada = 0;
        for (const i of l) { let bx, bz, hw, hd, s, c; if (i >= 0) { bx = G.x[i]; bz = G.z[i]; hw = G.w[i] / 2; hd = G.d[i] / 2; s = G.s[i]; c = G.c[i]; } else { const q = kt[-i - 1]; if (y > q.t) continue; bx = q.x; bz = q.z; hw = q.w / 2; hd = q.d / 2; s = q.s; c = q.c; }
          const dx = o.x - bx, dz = o.z - bz, lz = dx * s + dz * c, lx = dx * c - dz * s, ex = Math.abs(lx) - hw, ez = Math.abs(lz) - hd; if (ex >= r || ez >= r) continue; let nx = 0, nz = 0, m;
          if (ex > 0 && ez > 0) { const h = Math.hypot(ex, ez); if (h >= r) continue; nx = ex / h * Math.sign(lx); nz = ez / h * Math.sign(lz); m = r - h; } else if (ex > ez) { nx = Math.sign(lx) || 1; m = r - ex; } else { nz = Math.sign(lz) || 1; m = r - ez; }
          const wx = nz * s + nx * c, wz = nz * c - nx * s; o.x += wx * m; o.z += wz * m; o.nx += wx; o.nz += wz; o.kena = 1; ada = 1; } if (!ada) break; }
      if (o.kena) { const h = Math.hypot(o.nx, o.nz) || 1; o.nx /= h; o.nz /= h; } return o;
    };
    P.terhalang = (x0, z0, x1, z1) => { /* garis pandang kamera: pecahan 0..1 sampai bangunan pertama */
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / .7); for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, l = kb.get(kunci(Math.floor(x / SEL), Math.floor(z / SEL))); if (!l) continue; for (const i of l) { if (i < 0) { const q = kt[-i - 1]; if (q.t < 3) continue; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) < q.w / 2 + .25 && Math.abs(dx * q.s + dz * q.c) < q.d / 2 + .25) return Math.max(0, (k - 1) / n); continue; } const dx = x - G.x[i], dz = z - G.z[i]; if (Math.abs(dx * G.c[i] - dz * G.s[i]) < G.w[i] / 2 + .25 && Math.abs(dx * G.s[i] + dz * G.c[i]) < G.d[i] / 2 + .25) return Math.max(0, (k - 1) / n); } } return 1;
    };

    /* ---------------- jalan dan persimpangannya ---------------- */
    const mt = B64(D.jalan, Int16Array), tt = B64(D.titik, Int16Array), ks = new Map(); let t = 0;
    const simpulDi = (x, z) => { const k = x + "," + z; let i = ks.get(k); if (i == null) { ks.set(k, i = P.simpul.length); P.simpul.push({ x: x / 5, z: z / 5, r: [], h: 0 }); } return i; };
    for (let i = 0; i < mt.length; i += 6) {
      const n = mt[i + 5], x = new Float32Array(n), z = new Float32Array(n), s = new Float32Array(n), e = { i: P.ruas.length, k: mt[i], w: mt[i + 1] / 10, n: mt[i + 2] < 0 ? "" : D.nama[mt[i + 2]], o: mt[i + 3], j: mt[i + 4] % 10, m: mt[i + 4] / 10 | 0, x: x, z: z, s: s, y: null, L: 0 };
      for (let q = 0; q < n; q++) { x[q] = tt[t + q * 2] / 5; z[q] = tt[t + q * 2 + 1] / 5; if (q) s[q] = s[q - 1] + Math.hypot(x[q] - x[q - 1], z[q] - z[q - 1]); }
      e.L = s[n - 1]; e.a = simpulDi(tt[t], tt[t + 1]); e.b = simpulDi(tt[t + n * 2 - 2], tt[t + n * 2 - 1]); t += n * 2; if (e.L < .3) continue; P.simpul[e.a].r.push(e); P.simpul[e.b].r.push(e); P.ruas.push(e);
    }
    /* jembatan panjang dinaikkan; lengkungnya halus di kedua ujung */
    const GAYA = [[/mahkota|achmad amins/i, "datar"], [/martadipura|kartanegara|dondang/i, "lengkung"], [/repo/i, "pelangi"]], ST = [0, 0, "kabel", "rangka", "lengkung", "ulin"], gayaJ = e => { if (P.utama) return e.k < 3 ? "lengkung" : "pelangi"; if (ST[e.j]) return ST[e.j]; const g = GAYA.find(q => q[0].test(e.n)); return g ? g[1] : "datar"; };
    /* bagian jembatan yang bersambung dihitung sebagai satu: tinggi turun hanya di ujung yang bertemu jalan biasa */
    const JB = P.ruas.filter(e => e.j && e.L >= (e.j === 5 ? 40 : 200)); P.jembatan = []; JB.forEach(e => { e.gaya = gayaJ(e); e.jb_ = 1; }); { const d = new Map(), sb = new Map(); JB.forEach(e => [e.a, e.b].forEach(s => sb.set(s, (sb.get(s) || 0) + 1))); JB.forEach(e => [e.a, e.b].forEach(s => d.set(s, sb.get(s) < 2 || P.simpul[s].r.some(q => !q.jb_ && q.k < 6) ? 0 : 1e9)));
      for (let u = 0, ubah = 1; u < 12 && ubah; u++) { ubah = 0; JB.forEach(e => { const a = d.get(e.a), b = d.get(e.b); if (b > a + e.L) { d.set(e.b, a + e.L); ubah = 1; } if (a > b + e.L) { d.set(e.a, b + e.L); ubah = 1; } }); }
      const pj = e => { let t = Math.min(1e6, d.get(e.a)) + e.L + Math.min(1e6, d.get(e.b)); return t; };
      JB.forEach(e => { const besar = e.k < 3, utuh = pj(e), tinggi = /mahkota/i.test(e.n) || [e.a, e.b].some(s => P.simpul[s].r.some(q => /mahkota/i.test(q.n))) || e.gaya === "kabel", H = e.gaya === "ulin" ? .95 : tinggi ? 17 : /flyover/i.test(e.n) ? 6.4 : besar ? 11 : 5.2, R = Math.min(utuh * .42, e.gaya === "ulin" ? 9 : tinggi ? 330 : besar ? 190 : 85), n = Math.ceil(e.L / 6), X = new Float32Array(n + 1), Z = new Float32Array(n + 1), S = new Float32Array(n + 1), Y = new Float32Array(n + 1), da = d.get(e.a), db = d.get(e.b); for (let i = 0; i <= n; i++) { const q = P.titikRuas(e, e.L * i / n); X[i] = q.x; Z[i] = q.z; S[i] = e.L * i / n; Y[i] = H * halus(0, R, Math.min(da + S[i], db + e.L - S[i])); } e.x2 = X; e.z2 = Z; e.s2 = S; e.y2 = Y; if (besar && (P.utama || !e.o)) e.w = 11; e.tinggi = H; });
      JB.forEach(e => { e.x = e.x2; e.z = e.z2; e.s = e.s2; e.y = e.y2; e.x2 = e.z2 = e.s2 = e.y2 = null; P.jembatan.push(e); }); }
    const kr = new Map(); P.ruas.forEach(e => { for (let i = 0; i < e.x.length - 1; i++) { const m = e.w / 2 + 2; isiKisi(kr, Math.min(e.x[i], e.x[i + 1]) - m, Math.min(e.z[i], e.z[i + 1]) - m, Math.max(e.x[i], e.x[i + 1]) + m, Math.max(e.z[i], e.z[i + 1]) + m, { e: e, i: i }); } });
    P.ruasDiSel = (a, b) => kr.get(kunci(a, b));
    /* ruas terdekat dalam jarak r; syarat boleh menyaring */
    P.jalanDekat = (x, z, r, syarat) => {
      let b = null, bd = r || 60; const a0 = Math.floor((x - bd) / SEL), a1 = Math.floor((x + bd) / SEL), b0 = Math.floor((z - bd) / SEL), b1 = Math.floor((z + bd) / SEL);
      for (let a = a0; a <= a1; a++) for (let c = b0; c <= b1; c++) { const l = kr.get(kunci(a, c)); if (!l) continue; for (const q of l) { if (syarat && !syarat(q.e)) continue; const e = q.e, i = q.i, dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], m = dx * dx + dz * dz || 1e-6, f = jepit(((x - e.x[i]) * dx + (z - e.z[i]) * dz) / m, 0, 1), px = e.x[i] + dx * f, pz = e.z[i] + dz * f, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; b = { e: e, i: i, f: f, x: px, z: pz, d: d, s: e.s[i] + Math.sqrt(m) * f, arah: Math.atan2(dx, dz), y: e.y ? e.y[i] + (e.y[i + 1] - e.y[i]) * f : 0 }; } } } return b;
    };

    /* ---------------- air: sungai, pulau, kolam ---------------- */
    const A = []; const cincin = (p, pulau) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; p.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }); const o = { p: p, pulau: !!pulau, k: [x0, z0, x1, z1] }; A.push(o); return o; };
    let M, KU = null; if (D.badan) { D.badan.forEach(q => { const o = cincin(sisi(q.slice(1)), q[0] === 1); if (!M && !o.pulau) M = o; }); } else { M = cincin(sisi(D.sungai[0]).concat(sisi(D.sungai[1]))); KU = cincin(sisi(D.kumala), true); D.air.forEach(r => cincin(sisi(r))); } P.perairan = A; P.mahakam = M; P.kumala = KU;
    const SA = 64, ka = new Map(); A.forEach(o => { const p = o.p; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x0 = Math.min(a[0], b[0]) - 26, x1 = Math.max(a[0], b[0]) + 26, z0 = Math.min(a[1], b[1]) - 26, z1 = Math.max(a[1], b[1]) + 26; for (let u = Math.floor(x0 / SA); u <= Math.floor(x1 / SA); u++) for (let v = Math.floor(z0 / SA); v <= Math.floor(z1 / SA); v++) { /* ruas panjang: hanya sel yang benar-benar dilewati */ const cx = (u + .5) * SA, cz = (v + .5) * SA, dx = b[0] - a[0], dz = b[1] - a[1], f = jepit(((cx - a[0]) * dx + (cz - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(a[0] + dx * f - cx, a[1] + dz * f - cz) > 72) continue; const k = kunci(u, v); let l = ka.get(k); if (!l) ka.set(k, l = []); l.push([a[0], a[1], b[0], b[1]]); } } });
    const diDalam = (o, x, z) => { const k = o.k; if (x < k[0] || x > k[2] || z < k[1] || z > k[3]) return false; const p = o.p; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
    P.diAir = (x, z) => { let ada = false; for (const o of A) if (!o.pulau && diDalam(o, x, z)) { ada = true; break; } if (!ada) return false; for (const o of A) if (o.pulau && diDalam(o, x, z)) return false; return true; };
    const selAir = new Map(); /* jarak ke tepi, positif di dalam air; jauh dari tepi dibulatkan ke 26 */
    P.tepi = (x, z) => { const k = kunci(Math.floor(x / SA), Math.floor(z / SA)), l = ka.get(k); if (!l) { let v = selAir.get(k); if (v == null) selAir.set(k, v = P.diAir((Math.floor(x / SA) + .5) * SA, (Math.floor(z / SA) + .5) * SA) ? 26 : -26); return v; } let d = 26; for (const q of l) { const dx = q[2] - q[0], dz = q[3] - q[1], f = jepit(((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = Math.hypot(x - q[0] - dx * f, z - q[1] - dz * f); if (e < d) d = e; } return P.diAir(x, z) ? d : -d; };
    P.adaTepi = (x, z, r) => { for (let u = Math.floor((x - r) / SA); u <= Math.floor((x + r) / SA); u++) for (let v = Math.floor((z - r) / SA); v <= Math.floor((z + r) / SA); v++) if (ka.has(kunci(u, v))) return true; return false; };
    P.AIR = -1.25; P.tanah = (x, z) => { const d = P.tepi(x, z); return d < -1.5 ? 0 : -3.4 * halus(-1.5, 7, d); };
    /* permukaan pijakan: y pemain dipakai memilih di atas atau di bawah jembatan */
    /* badan jalan digambar sedikit di atas tanah dan trotoar 17 cm di atasnya; roda dan kaki harus menapak di tinggi yang sama */
    P.lapisY = k => .022 + .006 * (6 - k); P.KERB = .17;
    const pijak = (x, z) => { const q = P.jalanDekat(x, z, 8.6, r => !r.y); if (!q) return { y: 0, q: null }; const e = q.e, h = e.w / 2; if (q.d < h + .05) return { y: P.lapisY(e.k), q: q }; if (e.k <= 1 && q.d < h + 1.78) { const a = P.simpul[e.a].r.length > 2 ? 9 : 0, b = P.simpul[e.b].r.length > 2 ? 9 : 0; if (q.s > a && q.s < e.L - b) return { y: P.KERB, q: q, trotoar: 1 }; } const g = P.jalanDekat(x, z, 6, r => !r.y && r !== e); if (g && g.d < g.e.w / 2 + .05) return { y: P.lapisY(g.e.k), q: g }; return { y: 0, q: null }; };
    P.pijak = pijak;
    P.permukaan = (x, z, y) => { for (const e of P.jembatan) { const k = e.kt || (e.kt = [Math.min(...e.x) - 12, Math.min(...e.z) - 12, Math.max(...e.x) + 12, Math.max(...e.z) + 12]); if (x < k[0] || x > k[2] || z < k[1] || z > k[3]) continue; const q = P.jalanDekat(x, z, e.w / 2 + .3, r => r === e); if (q && y > q.y - 2.2) return { y: q.y + P.lapisY(e.k), jemb: e, q: q }; } const t = P.tanah(x, z); if (t < -.15) { const q = P.jalanDekat(x, z, 7, r => !r.y); if (q && q.d < q.e.w / 2 + .45) return { y: P.lapisY(q.e.k), jemb: null, q: q, titian: 1 }; } let y2 = pijak(x, z).y; for (const a of pg) { const dx = x - a.x, dz = z - a.z, u = dx * a.c - dz * a.s, v = dx * a.s + dz * a.c; if (Math.abs(u) < a.w / 2 && Math.abs(v) < a.d / 2) y2 = Math.max(y2, a.h); } return { y: t + y2, jemb: null, q: null }; };


    /* ---------------- rute tercepat (A*) untuk penunjuk arah ---------------- */
    const LJ = [15, 12, 11, 9, 6, 4, 0];
    P.rute = (x0, z0, x1, z1) => {
      const bisa = e => e.k < 6 || e.j, a = P.jalanDekat(x0, z0, 260, bisa), b = P.jalanDekat(x1, z1, 260, bisa); if (!a || !b) return null; if (a.e === b.e) { const o = [[a.x, a.z]], m = a.s < b.s ? 1 : -1; for (let i = m > 0 ? a.i + 1 : a.i; m > 0 ? i <= b.i : i > b.i; i += m) o.push([a.e.x[i], a.e.z[i]]); o.push([b.x, b.z]); return { p: o, L: Math.abs(a.s - b.s) }; }
      const V = P.simpul, g = new Map(), dari = new Map(), T = [], h = i => Math.hypot(V[i].x - b.x, V[i].z - b.z) / 15, masuk = (f, i) => { let k = T.length; T.push([f, i]); while (k) { const p = k - 1 >> 1; if (T[p][0] <= f) break; T[k] = T[p]; k = p; } T[k] = [f, i]; }, keluar = () => { const r = T[0], v = T.pop(); if (T.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= T.length) break; if (c + 1 < T.length && T[c + 1][0] < T[c][0]) c++; if (T[c][0] >= v[0]) break; T[k] = T[c]; k = c; } T[k] = v; } return r; };
      const mulai = (i, d) => { const v = d / (LJ[a.e.k] || 3); if (!(g.get(i) <= v)) { g.set(i, v); dari.set(i, null); masuk(v + h(i), i); } }; mulai(a.e.a, a.s); mulai(a.e.b, a.e.L - a.s); const beres = new Set(); let akhir = -1, best = 1e18, n = 0;
      while (T.length && n++ < 20000) { const q = keluar(), i = q[1]; if (q[0] >= best) break; if (beres.has(i)) continue; beres.add(i); const gi = g.get(i); if (i === b.e.a || i === b.e.b) { const v = gi + (i === b.e.a ? b.s : b.e.L - b.s) / (LJ[b.e.k] || 3); if (v < best) { best = v; akhir = i; } } for (const e of V[i].r) { if (!bisa(e)) continue; const k = e.a === i ? e.b : e.a; if (e.o && e.b === i) continue; const v = gi + e.L / (LJ[e.k] || 1.6); if (!(g.get(k) <= v)) { g.set(k, v); dari.set(k, [i, e]); masuk(v + h(k), k); } } }
      if (akhir < 0) return null; const bal = []; let i = akhir; const potong = (e, s0, s1) => { const o = []; if (s0 <= s1) { for (let k = 0; k < e.s.length; k++) if (e.s[k] >= s0 && e.s[k] <= s1) o.push([e.x[k], e.z[k]]); } else for (let k = e.s.length - 1; k >= 0; k--) if (e.s[k] <= s0 && e.s[k] >= s1) o.push([e.x[k], e.z[k]]); return o; };
      while (dari.get(i)) { const q = dari.get(i), e = q[1]; bal.push(e.a === q[0] ? potong(e, 0, e.L) : potong(e, e.L, 0)); i = q[0]; } let o = [[a.x, a.z]].concat(i === a.e.a ? potong(a.e, a.s, 0) : potong(a.e, a.s, a.e.L)); bal.reverse().forEach(q => { o = o.concat(q); }); o = o.concat(akhir === b.e.a ? potong(b.e, 0, b.s) : potong(b.e, b.e.L, b.s)); o.push([b.x, b.z]); let L = 0; for (let k = 1; k < o.length; k++) L += Math.hypot(o[k][0] - o[k - 1][0], o[k][1] - o[k - 1][1]); return { p: o, L: L };
    };
    P.desaDi = (x, z) => { let b = P.utama ? "" : P.wil.n, d = P.utama ? 1e18 : 2500 * 2500; for (const q of D.desa) { if (q[0] === "Tenggarong") continue; const e = (q[1] - x) * (q[1] - x) + (q[2] - z) * (q[2] - z); if (e < d) { d = e; b = q[0]; } } return b; };
    P.bernama = []; for (let i = 0; i < N; i++) if (G.nm[i] >= 0) P.bernama.push({ i: i, n: D.nama[G.nm[i]], j: D.jenis[G.j[i]], x: G.x[i], z: G.z[i] });
    return P;
  };
  function titikRuas(e, s) { const S = e.s; let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } const l = S[b] - S[a] || 1, f = jepit((s - S[a]) / l, 0, 1), dx = e.x[b] - e.x[a], dz = e.z[b] - e.z[a]; return { x: e.x[a] + dx * f, z: e.z[a] + dz * f, y: e.y ? e.y[a] + (e.y[b] - e.y[a]) * f : 0, arah: Math.atan2(dx, dz), miring: e.y ? Math.atan2(e.y[b] - e.y[a], l) : 0 }; }
  J.alat = { jepit: jepit, halus: halus, acakTetap: acakTetap, acakBenih: acakBenih, titikRuas: titikRuas };
})();
