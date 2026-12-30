/* =====================================================================
   Jelajah Kukar - bagian dunia: peta asli Kutai Kartanegara menjadi medan,
   sungai, jalan, dan isinya. Semua bentuk dibuat dari kode.
   Bagian 1 (susunPeta) murni hitungan: proyeksi, pelebaran sungai, jaringan, letak landmark.
   Bagian 2 (J.dunia) membangun dan menghidupkan adegan 3D.
   Selain kontrak: D.hias (letak geo.hias), D.feri [{id,nama,a,b,arah,L,s0,s1,dx,dz,m,t}],
   D.tempat[i].singgah {x,z} dan .tapak, D.dermaga[i].darat {x,z}/.y/.apung, D.papan, D.kabut (Fog adegan),
   D.tepi(x,z) jarak ke tepi air (negatif = di air), D.siap(), D.segarkan(..., kamera), D.tanpaBayangan.
   Peta: (c) Kontributor OpenStreetMap (ODbL).
   ===================================================================== */
(function () {
  "use strict";
  var J = window.PINTU_JELAJAH = window.PINTU_JELAJAH || {};

  /* ---------------- alat hitung ---------------- */
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var jepit = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var halus = function (a, b, x) { x = jepit((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  function acak(b) { return function () { b = (b + 0x6D2B79F5) | 0; var t = Math.imul(b ^ b >>> 15, 1 | b); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function cacah(x, y) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function derau(x, y, n) { /* value noise 0..1; n = periode bila harus berulang */
    var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = n ? function (a) { return ((a % n) + n) % n; } : function (a) { return a; };
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return lerp(lerp(cacah(k(i), k(j)), cacah(k(i + 1), k(j)), u), lerp(cacah(k(i), k(j + 1)), cacah(k(i + 1), k(j + 1)), u), v);
  }

  /* =====================================================================
     Bagian 1. Peta
     ===================================================================== */
  /* r = jumlah s(u) du, s(u) = 15 + 125 exp(-(u/7)^1,6) unit per km; azimut tetap */
  function proyeksi(pusat) {
    var N = 6000, H = .05, T = new Float64Array(N + 1), i, kx = 111.32 * Math.cos(pusat[1] * Math.PI / 180), kz = 110.574;
    var s = function (u) { return 15 + 125 * Math.exp(-Math.pow(u / 7, 1.6)); };
    for (i = 1; i <= N; i++) T[i] = T[i - 1] + (s((i - 1) * H) + 4 * s((i - .5) * H) + s(i * H)) / 6 * H;
    return {
      ke: function (lon, lat) {
        var x = (lon - pusat[0]) * kx, y = (lat - pusat[1]) * kz, d = Math.sqrt(x * x + y * y), f = d / H, i = Math.min(N - 1, Math.floor(f)), r = T[i] + (T[i + 1] - T[i]) * (f - i);
        return d < 1e-9 ? { x: 0, z: 0 } : { x: x / d * r, z: -y / d * r };
      },
      balik: function (x, z) {
        var r = Math.sqrt(x * x + z * z), a = 0, b = N, m, d; if (r < 1e-9) return { lon: pusat[0], lat: pusat[1] };
        while (b - a > 1) { m = (a + b) >> 1; if (T[m] <= r) a = m; else b = m; }
        d = (a + (r - T[a]) / (T[a + 1] - T[a])) * H; return { lon: pusat[0] + x / r * d / kx, lat: pusat[1] - z / r * d / kz };
      },
      skala: function (x, z) { var r = Math.sqrt(x * x + z * z), a = 0, b = N, m; while (b - a > 1) { m = (a + b) >> 1; if (T[m] <= r) a = m; else b = m; } return s(a * H); }
    };
  }
  /* setengah lebar badan jalan per kelas */
  var HW = { trunk: 4.8, primary: 4.8, secondary: 4.2, tertiary: 3.7, unclassified: 3.2, residential: 3.1, feri: 4, pejalan: 1.6, setapak: 2.3, kampung: 2.3 };
  var RAMPA = { k15: 1, k18: 1, k112: 1, k114: 1, k75: 1, k26: 1 }; /* jalur kembar di kaki jembatan; terlalu rapat untuk skala ini */
  /* lebar sungai minimum: [hulu.., kota.., delta] diatur di lebarMin */
  var ANAK = { belayan: 17, "belayan-hulu": 13, "kedang-kepala": 16, kelinjau: 12, "kedang-rantau": 13, jembayan: 13, pela: 18, enggelam: 15, tenggarong: 11, "sanga-sanga": 15, dondang: 26, "delta-3": 46, "delta-6": 34, "delta-7": 34, "delta-8": 46, "delta-5": 40 };

  function* susunPeta(data) { /* generator: penyiapannya dicicil per bagian supaya HP tidak macet */
    var g = data.geo, PR = proyeksi(g.meta.pusat), inti = PR.ke(116.98935, -.4134), P = { proyeksi: PR }, i, j, k;
    /* Jantung kota dimekarkan (menerus, urutan dan arah tetap) supaya museum, kedaton, dan masjid muat berdampingan. */
    function mekar(p) { var x = p.x - inti.x, z = p.z - inti.z, f = Math.max(0, 1 - Math.sqrt(x * x + z * z) / 185); f = 1 + 2.1 * f * f; return { x: inti.x + x * f, z: inti.z + z * f }; }
    var ke = P.ke = function (lon, lat) { return mekar(PR.ke(lon, lat)); };
    function padat(t, w) { /* titik lon/lat dirapatkan dulu supaya topologinya tetap sesudah diproyeksikan */
      var o = { x: [], z: [], w: [] }, i, k, n, a, b, p;
      for (i = 0; i < t.length; i++) {
        a = t[i]; b = t[i + 1]; n = b ? Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / .0025)) : 1;
        for (k = 0; k < n; k++) { p = b ? ke(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) : ke(a[0], a[1]); o.x.push(p.x); o.z.push(p.z); if (w) o.w.push(b ? lerp(w[i], w[i + 1], k / n) : w[i]); }
      }
      return o;
    }
    function contoh(o, ds) { /* ulangi dengan jarak seragam */
      var S = [0], i, L, n, r = { x: [], z: [], w: [] }, s, j = 0, f; for (i = 1; i < o.x.length; i++) S.push(S[i - 1] + Math.hypot(o.x[i] - o.x[i - 1], o.z[i] - o.z[i - 1]));
      L = S[S.length - 1]; n = Math.max(1, Math.round(L / ds));
      for (i = 0; i <= n; i++) { s = L * i / n; while (j < S.length - 2 && S[j + 1] < s) j++; f = S[j + 1] > S[j] ? jepit((s - S[j]) / (S[j + 1] - S[j]), 0, 1) : 0; r.x.push(lerp(o.x[j], o.x[j + 1], f)); r.z.push(lerp(o.z[j], o.z[j + 1], f)); if (o.w.length) r.w.push(lerp(o.w[j], o.w[j + 1], f)); }
      r.L = L; return r;
    }
    /* titik terdekat pada garis; sisi = +1 kiri / -1 kanan arah aliran, ujung = lewat ujung garis */
    var _t = { d: 0, x: 0, z: 0, i: 0, f: 0, sisi: 0, ujung: false };
    function terdekat(L, px, pz, a, b) {
      var X = L.x, Z = L.z, n = X.length - 1, bd = 1e18, i, f, dx, dz, l, ex, ez, d; a = a || 0; b = b == null ? n : Math.min(n, b);
      for (i = a; i < b; i++) {
        dx = X[i + 1] - X[i]; dz = Z[i + 1] - Z[i]; l = dx * dx + dz * dz; f = l ? ((px - X[i]) * dx + (pz - Z[i]) * dz) / l : 0; f = f < 0 ? 0 : f > 1 ? 1 : f;
        ex = px - X[i] - dx * f; ez = pz - Z[i] - dz * f; d = ex * ex + ez * ez; if (d < bd) { bd = d; _t.i = i; _t.f = f; }
      }
      i = _t.i; f = _t.f; dx = X[i + 1] - X[i]; dz = Z[i + 1] - Z[i]; l = Math.hypot(dx, dz) || 1; _t.x = X[i] + dx * f; _t.z = Z[i] + dz * f; _t.d = Math.sqrt(bd);
      _t.ujung = (i === 0 && f <= 0) || (i === n - 1 && f >= 1);
      if (f <= 0 && i > 0) { dx = dx / l; dz = dz / l; l = Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]) || 1; dx += (X[i] - X[i - 1]) / l; dz += (Z[i] - Z[i - 1]) / l; }
      else if (f >= 1 && i < n - 1) { dx = dx / l; dz = dz / l; l = Math.hypot(X[i + 2] - X[i + 1], Z[i + 2] - Z[i + 1]) || 1; dx += (X[i + 2] - X[i + 1]) / l; dz += (Z[i + 2] - Z[i + 1]) / l; }
      _t.sisi = (px - _t.x) * dz - (pz - _t.z) * dx >= 0 ? 1 : -1; return _t;
    }

    /* ---- sungai ---- */
    yield;
    function lebarMin(s, x, z) {
      if (ANAK[s.id]) return ANAK[s.id]; var r = Math.hypot(x, z);
      if (s.id !== "mahakam") return 52;
      return x < 100 && r > 700 ? lerp(60, 46, halus(700, 1000, r)) : lerp(62, 86, halus(900, 1300, r));
    }
    function lepasSimpul(o) { /* buang lingkar kecil tempat garis hasil penyederhanaan memotong dirinya sendiri */
      for (var i = 1; i < o.x.length; i++) for (var j = Math.min(o.x.length - 1, i + 60); j > i + 1; j--) {
        var rx = o.x[i] - o.x[i - 1], rz = o.z[i] - o.z[i - 1], sx = o.x[j] - o.x[j - 1], sz = o.z[j] - o.z[j - 1], D = rx * sz - rz * sx, cx = o.x[j - 1] - o.x[i - 1], cz = o.z[j - 1] - o.z[i - 1]; if (Math.abs(D) < 1e-12) continue;
        var t = (cx * sz - cz * sx) / D, u = (cx * rz - cz * rx) / D; if (t > 0 && t < 1 && u > 0 && u < 1) { ["x", "z", "w"].forEach(function (k) { o[k].splice(i, j - i); }); break; }
      }
      return o;
    }
    var SG = g.sungai.concat([{ id: "enggelam", nama: "Alur Muara Enggelam", jenis: "anak", lebar: 60, titik: [[116.372, -.306], [116.386, -.312], [116.401, -.307], [116.4221, -.2925], [116.4321, -.2931], [116.448, -.297], [116.4594, -.2977]] }]).map(function (s) {
      var asal = lepasSimpul(padat(s.titik, Array.isArray(s.lebar) ? s.lebar : s.titik.map(function () { return s.lebar; }))), c = contoh(asal, 8);
      c.id = s.id; c.nama = s.nama; c.jenis = s.jenis; c.asal = asal; c.R = s.id === "mahakam" ? 46 : s.jenis === "delta" ? 44 : 24;
      c.h = c.x.map(function (x, i) { return Math.max(lebarMin(s, x, c.z[i]), c.w[i] / 1000 * PR.skala(x, c.z[i])) / 2; }); return c;
    });
    SG.forEach(function (s, n) { /* muara dan percabangan menempel pada sungai yang lebih besar */
      s.tempel = [0, s.x.length - 1].map(function (e) { var b = null, bd = 48, m, t; for (m = 0; m < n; m++) { t = terdekat(SG[m], s.x[e], s.z[e]); if (t.d < bd) { bd = t.d; b = [m, t.f > .5 ? t.i + 1 : t.i]; } } return b; });
    });

    /* ---- pulau Kumala dan danau ---- */
    yield;
    var pulau = null; g.pantai.forEach(function (p) { if (p.nama === "Pulau Kumala") { var c = contoh(padat(p.titik), 8); pulau = P.kumala = { x: c.x, z: c.z }; } });

    /* ---- jalan: simpul bersama, ruas dipecah di tiap penyeberangan ---- */
    yield;
    var kk = g.meta.kotakKota, X = [], Z = [], X0 = [], Z0 = [], simpul = {}, ND = [], RU = [];
    var titik = function (x, z) { X.push(x); Z.push(z); X0.push(x); Z0.push(z); return X.length - 1; };
    function simpulDi(x, z) { var q = Math.round(x * 4) + "," + Math.round(z * 4); if (!(q in simpul)) { simpul[q] = ND.length; ND.push({ p: titik(x, z), ru: [] }); } return simpul[q]; }
    var dalam = function (p) { return p[0] > kk[0] + 1e-6 && p[0] < kk[2] - 1e-6 && p[1] > kk[1] + 1e-6 && p[1] < kk[3] - 1e-6; };
    var mentah = g.jalanKota.filter(function (r) { return !RAMPA[r.id]; }).map(function (r) { return { r: r, t: r.titik, kota: 1 }; });
    g.jalan.forEach(function (r) {
      if (r.perahu) return; var luar = r.titik.map(function (p) { return !dalam(p); }), a = luar.indexOf(true), b = luar.lastIndexOf(true); if (a < 0) return;
      g.meta.gerbangKota.forEach(function (q) { if (q.jalan === r.id) r.titik.forEach(function (p, i) { if (p[0] === q.titik[0] && p[1] === q.titik[1]) { if (luar[0]) b = i; else a = i; } }); });
      if (b > a) mentah.push({ r: r, t: r.titik.slice(a, b + 1), kota: 0 });
    });
    function silangan(o, s) { /* jarak-susur tempat garis o memotong garis s */
      var h = [], i, j, S = 0, A = s.asal, l;
      for (i = 1; i < o.x.length; i++) {
        var ax = o.x[i - 1], az = o.z[i - 1], rx = o.x[i] - ax, rz = o.z[i] - az; l = Math.hypot(rx, rz);
        for (j = 1; j < A.x.length; j++) {
          var cx = A.x[j - 1], cz = A.z[j - 1]; if (Math.abs(cx - ax) > 90 || Math.abs(cz - az) > 90) continue;
          var sx = A.x[j] - cx, sz = A.z[j] - cz, D = rx * sz - rz * sx; if (Math.abs(D) < 1e-12) continue;
          var t = ((cx - ax) * sz - (cz - az) * sx) / D, u = ((cx - ax) * rz - (cz - az) * rx) / D; if (t >= 0 && t < 1 && u >= 0 && u < 1) h.push(S + l * t);
        }
        S += l;
      }
      return h;
    }
    function potong(o, a, b) { /* bagian garis antara jarak-susur a..b */
      var r = { x: [], z: [], w: [] }, S = 0, i, l, t = function (i, f) { r.x.push(lerp(o.x[i - 1], o.x[i], f)); r.z.push(lerp(o.z[i - 1], o.z[i], f)); }, mulai = false;
      for (i = 1; i < o.x.length; i++) { l = Math.hypot(o.x[i] - o.x[i - 1], o.z[i] - o.z[i - 1]); if (!mulai && S + l >= a) { t(i, l ? jepit((a - S) / l, 0, 1) : 0); mulai = true; } if (S + l >= b) { t(i, l ? jepit((b - S) / l, 0, 1) : 1); return r; } if (mulai) t(i, 1); S += l; }
      return r;
    }
    function ruas(r, o, kota, jemb, sungai) {
      var n = o.x.length - 1, a = simpulDi(o.x[0], o.z[0]), b = simpulDi(o.x[n], o.z[n]); if (a === b) return;
      var c = jemb ? { x: [o.x[0], o.x[n]], z: [o.z[0], o.z[n]] } : contoh(o, kota ? 6 : 8), m = c.x.length - 1, p = [ND[a].p], i; for (i = 1; i < m; i++) p.push(titik(c.x[i], c.z[i])); p.push(ND[b].p);
      var e = { id: r.id, nama: r.nama || "", kelas: r.kelas, hw: HW[r.kelas] || 3.4, kota: kota, a: a, b: b, p: p, jemb: jemb || "", sungai: sungai || "", namaJemb: jemb === "besar" ? r.jembatan || r.nama : "" };
      ND[a].ru.push(RU.length); ND[b].ru.push(RU.length); RU.push(e);
    }
    mentah.forEach(function (m) {
      var o = padat(m.t), L = contoh(o, 9e9).L, sil = [], r = m.r;
      if (r.kelas === "pejalan") { P.repo = { x: [o.x[0], o.x[o.x.length - 1]], z: [o.z[0], o.z[o.z.length - 1]] }; return; } /* Repo-Repo: dibuat tersendiri */
      SG.forEach(function (s) { /* memotong berkali-kali = garisnya berimpit; cukup satu jembatan di tempat yang paling wajar */
        var h = silangan(o, s).sort(function (a, b) { return a - b; }), i, b = 1e9, v, q, n; if (h.length % 2 === 0) return;
        for (i = 0; i < h.length; i += 2) { v = 0; for (n = 0; n < i; n += 2) v += h[n + 1] - h[n]; for (n = i + 1; n < h.length; n += 2) v += h[n + 1] - h[n]; if (v < b) { b = v; q = h[i]; } } sil.push([q, s]); });
      sil.sort(function (a, b) { return a[0] - b[0]; }); var S = 0;
      sil.forEach(function (q) { var e = Math.min(3, Math.max(.01, (q[0] - S) * .8), (L - q[0]) * .8), a = q[0] - e < S + 2.2 ? S : q[0] - e, b = q[0] + e > L - 2.2 ? L : q[0] + e;
        if (a > S) ruas(r, potong(o, S, a), m.kota); ruas(r, potong(o, a, b), m.kota, r.feri ? "feri" : r.jembatan && r.sungai === q[1].id ? "besar" : "kecil", q[1].id); S = b; });
      if (S < L) { ruas(r, potong(o, S, L), m.kota); if (r.id === "j41") RU[RU.length - 1].layang = true; } /* sesudah Martadipura: jalan layang di atas rawa */
    });

    /* ---- pelonggaran: sungai dilebarkan pelan-pelan, jalan terdorong keluar di sisinya sendiri ---- */
    yield;
    var N = X.length, tetangga = [], sisi = SG.map(function () { return new Int8Array(N); }), dekat = [], sp, dt = new Float64Array(N), hwT = new Float64Array(N), derajat = new Uint8Array(N);
    ND.forEach(function (n) { derajat[n.p] = n.ru.length; });
    RU.forEach(function (e) { e.p.forEach(function (q, i) { hwT[q] = Math.max(hwT[q], e.hw); }); });
    SG.forEach(function (s, m) {
      var bx = [1e9, 1e9, -1e9, -1e9]; s.asal.x.forEach(function (x, i) { bx[0] = Math.min(bx[0], x); bx[1] = Math.min(bx[1], s.asal.z[i]); bx[2] = Math.max(bx[2], x); bx[3] = Math.max(bx[3], s.asal.z[i]); });
      for (var i = 0; i < N; i++) { if (X[i] < bx[0] - 110 || X[i] > bx[2] + 110 || Z[i] < bx[1] - 110 || Z[i] > bx[3] + 110) continue; var t = terdekat(s.asal, X[i], Z[i]); if (t.d < 110) { sisi[m][i] = t.sisi; dekat.push(m, i); } }
    });
    /* sesudah dipecah tidak ada ruas yang menyeberang: seluruh titiknya di sisi yang sama (suara terbanyak) */
    SG.forEach(function (s, m) { RU.forEach(function (e) { if (e.jemb) return; var n = 0; e.p.forEach(function (q, i) { if (i && i < e.p.length - 1) n += sisi[m][q]; }); if (n) e.p.forEach(function (q, i) { if (i && i < e.p.length - 1 && sisi[m][q]) sisi[m][q] = n > 0 ? 1 : -1; }); }); });
    var ITER = 90, it, f, bahu = 5.5, lewati = new Int16Array(N);
    function haluskan(o, n0, n1, idx, R, ds, kuat) { /* batasi kelengkungan pada jari-jari R */
      for (var k = Math.max(2, Math.round(R * .75 / ds)); k >= 1; k = k >> 1) { var smax = k * k * ds * ds / (2 * R);
        for (var i = n0; i <= n1; i++) { var q = Math.min(k, i - idx.a, idx.b - i); if (q < 1) continue; var m = q === k ? smax : q * q * ds * ds / (2 * R), a = idx.f(i - q), b = idx.f(i + q), c = idx.f(i), mx = (o.x[a] + o.x[b]) / 2 - o.x[c], mz = (o.z[a] + o.z[b]) / 2 - o.z[c], s = Math.hypot(mx, mz); if (s > m) { s = (s - m) / s * kuat; o.x[c] += mx * s; o.z[c] += mz * s; } } }
    }
    var XZ = { x: X, z: Z }, satu = function (i) { return i; };
    /* kisi ruas sungai untuk pencarian cepat */
    var KS = 48, kisi;
    function isiKisi() { kisi = {}; SG.forEach(function (s, m) { for (var i = 0; i < s.x.length - 1; i++) { var q = Math.floor((s.x[i] + s.x[i + 1]) / 2 / KS) * 4096 + Math.floor((s.z[i] + s.z[i + 1]) / 2 / KS); (kisi[q] = kisi[q] || []).push(m, i); } }); }
    function dorong(i, f) { /* jauhkan titik jalan i dari semua sungai di dekatnya; yang masih jauh diperiksa lebih jarang */
      if (lewati[i] > it) return; var luang = 60, cx = Math.floor(X[i] / KS), cz = Math.floor(Z[i] / KS), a, b, n, L, best = {}, m, q;
      for (a = cx - 1; a <= cx + 1; a++) for (b = cz - 1; b <= cz + 1; b++) { L = kisi[a * 4096 + b]; if (L) for (n = 0; n < L.length; n += 2) { m = L[n]; if (!sisi[m][i]) continue; q = best[m]; if (!q) best[m] = [L[n + 1], L[n + 1]]; else { if (L[n + 1] < q[0]) q[0] = L[n + 1]; if (L[n + 1] > q[1]) q[1] = L[n + 1]; } } }
      for (m in best) {
        var s = SG[m], t = terdekat(s, X[i], Z[i], Math.max(0, best[m][0] - 1), best[m][1] + 2), h = lerp(s.h[t.i], s.h[Math.min(s.h.length - 1, t.i + 1)], t.f) * f + (hwT[i] + bahu) * Math.min(1, f * 1.6), sd = t.ujung ? t.d : t.d * t.sisi * sisi[m][i];
        if (t.d > h + 30) { luang = Math.min(luang, t.d - h); continue; } luang = Math.min(luang, sd - h); if (sd >= h) continue;
        var ux = X[i] - t.x, uz = Z[i] - t.z, l = Math.hypot(ux, uz);
        if (l < .02) { ux = s.z[t.i + 1] - s.z[t.i]; uz = -(s.x[t.i + 1] - s.x[t.i]); l = Math.hypot(ux, uz) * (t.ujung ? 1 : sisi[m][i]); } else if (sd < 0) l = -l;
        ux /= l; uz /= l; l = Math.min(h - sd, 6); X[i] += ux * l; Z[i] += uz * l;
      }
      if (luang > 8) lewati[i] = it + Math.min(10, luang / 5);
    }
    function dorongPulau(i, f) { /* sisakan alur sempit antara tepian Tenggarong dan Pulau Kumala */
      if (X[i] < -40 || X[i] > 330 || Z[i] < -160 || Z[i] > 420) return; var t = terdekat(pulau, X[i], Z[i]), h = (30 + hwT[i]) * f; if (t.d < h && t.d > .01) { h = (h - t.d) / t.d; X[i] += (X[i] - t.x) * h; Z[i] += (Z[i] - t.z) * h; }
    }
    for (it = 0; it < ITER; it++) { if (it % 9 === 8) yield;
      f = Math.min(1, .06 + it / (ITER * .72));
      if (it < ITER * .8) {
        SG.forEach(function (s) {
          var n = s.x.length - 1, R = s.R; haluskan(s, 1, n - 1, { a: 0, b: n, f: satu }, R, 8, .32);
          if (s.id === "mahakam" && it % 2) for (var i = 0; i < n; i += 2) for (var j = i + 22; j < n && j < i + 160; j += 2) { /* dua lengan kelokan tidak boleh menyatu */
            var dx = s.x[j] - s.x[i], dz = s.z[j] - s.z[i], d = Math.hypot(dx, dz), w = (s.h[i] + s.h[j] + 54) * f; if (d < w && d > .1) { d = (w - d) / d * .28; for (var k = -2; k < 3; k++) { if (i + k > 0) { s.x[i + k] -= dx * d; s.z[i + k] -= dz * d; } if (j + k < n) { s.x[j + k] += dx * d; s.z[j + k] += dz * d; } } } }
        });
        SG.forEach(function (s) { s.tempel.forEach(function (t, e) { if (!t) return; var i = e ? s.x.length - 1 : 0, o = SG[t[0]], a = o.x[t[1]] - s.x[i], b = o.z[t[1]] - s.z[i]; for (var k = 0; k < 10; k++) { var q = e ? i - k : k; if (s.x[q] == null) break; s.x[q] += a * (1 - k / 10); s.z[q] += b * (1 - k / 10); } }); });
        isiKisi();
      }
      /* geseran merambat ke tetangga supaya bentuk jalan terjaga, lalu tikungan dilemaskan */
      RU.forEach(function (e) {
        if (e.jemb) return; var p = e.p, n = p.length - 1, i, a, b, c, dx, dz;
        for (i = 1; i < n; i++) { a = p[i - 1]; b = p[i + 1]; c = p[i]; dx = (X[a] - X0[a] + X[b] - X0[b]) / 2 - X[c] + X0[c]; dz = (Z[a] - Z0[a] + Z[b] - Z0[b]) / 2 - Z[c] + Z0[c]; X[c] += dx * .4; Z[c] += dz * .4; }
        haluskan(XZ, 1, n - 1, { a: 0, b: n, f: function (i) { return p[i]; } }, e.kota ? 17 : 42, e.kota ? 6 : 8, .3);
      });
      ND.forEach(function (n) {
        var dx = 0, dz = 0, w = 0, mx = 0, mz = 0; n.ru.forEach(function (q) { var e = RU[q], c = e.p[0] === n.p ? e.p[1] : e.p[e.p.length - 2]; if (e.jemb) return; dx += X[c] - X0[c]; dz += Z[c] - Z0[c]; mx += X[c]; mz += Z[c]; w++; });
        if (!w) return; var c = n.p; if (n.ru.length === 2 && w === 2) { X[c] = lerp(X[c], mx / 2, .35); Z[c] = lerp(Z[c], mz / 2, .35); } else { X[c] += (dx / w - X[c] + X0[c]) * .35; Z[c] += (dz / w - Z[c] + Z0[c]) * .35; }
      });
      for (i = 0; i < N; i++) if (hwT[i]) { dorongPulau(i, f); dorong(i, f); }
    }
    /* ---- tikungan patah dilemaskan: tiga titik berurutan (juga lewat simpul dan mulut jembatan) tidak boleh menekuk lebih tajam dari jari-jari R ---- */
    yield;
    var TG = [], besar = function (e) { return e.hw >= 3; }, tetanggaS = function (n, e) { return e.p[0] === n.p ? e.p[1] : e.p[e.p.length - 2]; };
    RU.forEach(function (e) { if (!e.jemb) for (var i = 1; i < e.p.length - 1; i++) TG.push(e.p[i - 1], e.p[i], e.p[i + 1], e.kota ? 15 : 36); });
    ND.forEach(function (n) { /* di simpang, jalan utamanya tetap mengalir */
      var L = n.ru.map(function (q) { return RU[q]; }).filter(besar), b = null, bn = L.length === 2 ? 9 : 1.25, i, j; for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) { var a = tetanggaS(n, L[i]), c = tetanggaS(n, L[j]), d = Math.abs(Math.atan2(Math.sin(d = Math.atan2(X[n.p] - X[a], Z[n.p] - Z[a]) - Math.atan2(X[c] - X[n.p], Z[c] - Z[n.p])), Math.cos(d))) + (L[i].hw === L[j].hw ? 0 : .3) + (L[i].nama === L[j].nama ? 0 : .2); if (d < bn) { bn = d; b = [a, n.p, c, L[i].kota && L[j].kota ? 15 : 28]; } } if (b) TG.push.apply(TG, b);
    });
    function kendur(a, b, c, R, k) {
      var ax = X[a] - X[b], az = Z[a] - Z[b], cx = X[c] - X[b], cz = Z[c] - Z[b], la = Math.hypot(ax, az), lc = Math.hypot(cx, cz), m, s; if (la < .05 || lc < .05) return; var ds = Math.min(8, la, lc), fa = la > 14 ? 0 : 1, fc = lc > 14 ? 0 : 1; if (ds < 3) ds = 3;
      ax *= ds / la; az *= ds / la; cx *= ds / lc; cz *= ds / lc; ax = (ax + cx) / 2; az = (az + cz) / 2; s = Math.hypot(ax, az); m = ds * ds / (2 * R); if (s <= m) return; k *= (s - m) / s; ax *= k; az *= k; X[b] += ax; Z[b] += az; if (fa) { X[a] -= ax * .5; Z[a] -= az * .5; } if (fc) { X[c] -= ax * .5; Z[c] -= az * .5; }
    }
    bahu = 3; lewati.fill(0);
    for (it = 0; it < 130; it++) { if (it % 26 === 25) yield; for (k = 0; k < TG.length; k += 4) { i = it % 2 ? TG.length - 4 - k : k; kendur(TG[i], TG[i + 1], TG[i + 2], TG[i + 3], .55); } if (it % 3 === 0 && it < 124) for (i = 0; i < N; i++) if (hwT[i]) { dorongPulau(i, 1); dorong(i, 1); } }
    /* tempat ikut bergeser bersama jalan di dekatnya, dan tidak boleh pindah sisi sungai */
    P.geser = function (lon, lat) {
      var p = ke(lon, lat), b = -1, bd = 1e18, i, d, w; for (i = 0; i < N; i++) { d = (X0[i] - p.x) * (X0[i] - p.x) + (Z0[i] - p.z) * (Z0[i] - p.z); if (d < bd) { bd = d; b = i; } }
      w = 1 - Math.sqrt(bd) / 80; var q = { x: p.x, z: p.z, sisi: SG.map(function (s) { var t = terdekat(s.asal, p.x, p.z); return t.d < 90 && !t.ujung ? t.sisi : 0; }) }; if (w > 0) { q.x += (X[b] - X0[b]) * w; q.z += (Z[b] - Z0[b]) * w; } return q;
    };
    P.sisiSungai = function (p, x, z) { for (var m = 0; m < SG.length; m++) if (p.sisi[m]) { var t = terdekat(SG[m], x, z); if (t.d < 150 && !t.ujung && t.sisi !== p.sisi[m]) return false; } return true; };

    /* ---- garis akhir jalan: dilembutkan, jarak titik +-5 ---- */
    yield;
    RU.forEach(function (e) {
      var o = { x: e.p.map(function (q) { return X[q]; }), z: e.p.map(function (q) { return Z[q]; }), w: [] }, i, n, r;
      if (!e.jemb) for (n = 0; n < 2; n++) { r = { x: [o.x[0]], z: [o.z[0]], w: [] }; for (i = 0; i < o.x.length - 1; i++) { if (i) { r.x.push(lerp(o.x[i], o.x[i + 1], .25)); r.z.push(lerp(o.z[i], o.z[i + 1], .25)); } if (i < o.x.length - 2) { r.x.push(lerp(o.x[i], o.x[i + 1], .75)); r.z.push(lerp(o.z[i], o.z[i + 1], .75)); } } r.x.push(o.x[o.x.length - 1]); r.z.push(o.z[o.z.length - 1]); o = r; }
      o = contoh(o, 5); e.x = o.x; e.z = o.z; e.L = o.L; delete e.p;
    });
    ND = P.simpul = ND.map(function (n) { return { x: X[n.p], z: Z[n.p], ru: n.ru }; }); P.sungai = SG; P.ruas = RU; P.terdekat = terdekat; P.contoh = contoh;

    /* ---- kisi jarak tepi air: positif di darat, negatif di air (unit) ---- */
    yield;
    var C = 6, x0 = -2640, z0 = -2790, nx = 780, nz = 840, NN = nx * nz, TP = new Float32Array(NN).fill(66), n, v;
    P.kisi = { C: C, x0: x0, z0: z0, nx: nx, nz: nz, tepi: TP };
    function isiPoligon(M, xs, zs, nilai, terbuka) {
      for (var b = 0; b < nz; b++) { var pz = z0 + b * C, h = [], i, j, m = xs.length; for (i = 0, j = m - 1; i < m; j = i++) { if (terbuka && !i) continue; if ((zs[i] > pz) !== (zs[j] > pz)) h.push((xs[j] - xs[i]) * (pz - zs[i]) / (zs[j] - zs[i]) + xs[i]); } h.sort(function (a, b) { return a - b; });
        if (terbuka) h = h.length ? [h[h.length % 2 ? 0 : 1]].concat(h.slice(h.length % 2 ? 1 : 2), [1e9]) : [];
        for (i = 0; i + 1 < h.length; i += 2) for (j = Math.max(0, Math.ceil((h[i] - x0) / C)); j < nx && x0 + j * C <= h[i + 1]; j++) M[b * nx + j] = nilai; }
    }
    function garis(xs, zs, R, fn) { /* panggil fn(sel, jarak, ruas, f) untuk sel sejauh R dari garis */
      for (var i = 0; i < xs.length - 1; i++) {
        var dx = xs[i + 1] - xs[i], dz = zs[i + 1] - zs[i], l = dx * dx + dz * dz || 1e-9, a0 = Math.max(0, Math.ceil((Math.min(xs[i], xs[i + 1]) - R - x0) / C)), a1 = Math.min(nx - 1, Math.floor((Math.max(xs[i], xs[i + 1]) + R - x0) / C)), b0 = Math.max(0, Math.ceil((Math.min(zs[i], zs[i + 1]) - R - z0) / C)), b1 = Math.min(nz - 1, Math.floor((Math.max(zs[i], zs[i + 1]) + R - z0) / C));
        for (var b = b0; b <= b1; b++) for (var a = a0; a <= a1; a++) { var ex = x0 + a * C - xs[i], ez = z0 + b * C - zs[i], f = (ex * dx + ez * dz) / l; f = f < 0 ? 0 : f > 1 ? 1 : f; ex -= dx * f; ez -= dz * f; l = l; var d = ex * ex + ez * ez; if (d < R * R) fn(b * nx + a, Math.sqrt(d), i, f); }
      }
    }
    /* laut, pulau delta, dan danau: diisi hitam-putih lalu dikaburkan supaya garis pantainya luwes */
    var M = new Float32Array(NN), M2 = new Float32Array(NN); M.fill(1);
    g.pantai.forEach(function (p) { if (p.id !== "pesisir") return; var c = padat(p.titik); c.x.unshift(c.x[0]); c.z.unshift(9e3); c.x.push(c.x[c.x.length - 1]); c.z.push(-9e3); isiPoligon(M, c.x, c.z, 0, true); });
    g.pantai.forEach(function (p) { if (p.jenis === "pulau-delta") { var c = padat(p.titik); isiPoligon(M, c.x, c.z, 1); } });
    P.danau = g.danau.map(function (d) { var c = padat(d.titik), cx = 0, cz = 0, k = /waduk/.test(d.id) ? 2.1 : 1; c.x.forEach(function (x, i) { cx += x / c.x.length; cz += c.z[i] / c.x.length; }); c.x = c.x.map(function (x) { return cx + (x - cx) * k; }); c.z = c.z.map(function (z) { return cz + (z - cz) * k; }); isiPoligon(M, c.x, c.z, 0); return { id: d.id, nama: d.nama, x: cx, z: cz }; });
    for (k = 0; k < 3; k++) { yield; /* tiga kali rata-rata kotak 5x5 */
      for (j = 0; j < nz; j++) for (v = 0, i = -2; i < nx; i++) { if (i + 2 < nx) v += M[j * nx + i + 2]; if (i - 3 >= 0) v -= M[j * nx + i - 3]; if (i >= 0) M2[j * nx + i] = v / 5; }
      for (i = 0; i < nx; i++) for (v = 0, j = -2; j < nz; j++) { if (j + 2 < nz) v += M2[(j + 2) * nx + i]; if (j - 3 >= 0) v -= M2[(j - 3) * nx + i]; if (j >= 0) M[j * nx + i] = v / 5; }
    }
    for (i = 0; i < NN; i++) { v = (M[i] - .5) * 40; M[i] = Math.abs(v) < 11 ? v : v > 0 ? 90 : -90; }
    yield;
    for (k = 0; k < 2; k++) for (n = 0; n < NN; n++) { /* jarak ke pantai merambat dua arah */
      i = k ? NN - 1 - n : n; var a1 = i % nx, s1 = k ? 1 : -1, mn = Math.abs(M[i]), d1 = a1 + s1 >= 0 && a1 + s1 < nx ? Math.abs(M[i + s1]) + C : 99, i2 = i + s1 * nx, d2 = 99;
      if (i2 >= 0 && i2 < NN) { d2 = Math.abs(M[i2]) + C; if (a1 > 0) d2 = Math.min(d2, Math.abs(M[i2 - 1]) + C * 1.41); if (a1 < nx - 1) d2 = Math.min(d2, Math.abs(M[i2 + 1]) + C * 1.41); }
      mn = Math.min(mn, d1, d2); M[i] = M[i] < 0 ? -mn : mn;
    }
    yield; RU.forEach(function (e) { if (!e.jemb) garis(e.x, e.z, 34, function (q, d) { v = 32 - d; if (M[q] < v) M[q] = v; }); }); /* pantai mengalah pada jalan */ yield;
    var JA = new Uint8Array(NN); /* air terdekat: 0 sungai, 1 laut, 2 danau, 3 payau */
    for (i = 0; i < NN; i++) { TP[i] = Math.min(66, M[i]); JA[i] = x0 + (i % nx) * C > 500 || z0 + (i / nx | 0) * C > 1450 ? 1 : 2; }
    SG.forEach(function (s) { var R = Math.max.apply(null, s.h) + 62; garis(s.x, s.z, R, function (q, d, i, f) { d -= lerp(s.h[i], s.h[i + 1], f); if (d < TP[q]) { TP[q] = d; JA[q] = s.x[i] > 1080 && z0 + (q / nx | 0) * C > 200 ? 3 : 0; } }); });
    yield;
    P.petaAir = function () { /* RG 195x210: laut (+ payau setengah), danau; dikaburkan agar peralihannya lembut */
      var w = nx >> 2, h = nz >> 2, A = new Float32Array(w * h * 2), B = new Float32Array(w * h * 2), o = new Uint8Array(w * h * 4), i, j, k, a, b, n; for (j = 0; j < h; j++) for (i = 0; i < w; i++) { k = JA[(j * 4 + 2) * nx + i * 4 + 2]; A[(j * w + i) * 2] = k === 1 ? 1 : k === 3 ? .3 : 0; A[(j * w + i) * 2 + 1] = k === 2 ? 1 : 0; }
      for (n = 0; n < 2; n++) { for (j = 0; j < h; j++) for (i = 0; i < w; i++) for (k = 0; k < 2; k++) { var s = 0; for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) s += A[(jepit(j + b, 0, h - 1) * w + jepit(i + a, 0, w - 1)) * 2 + k]; B[(j * w + i) * 2 + k] = s / 9; } var t = A; A = B; B = t; }
      for (i = 0; i < w * h; i++) { o[i * 4] = A[i * 2] * 255; o[i * 4 + 1] = A[i * 2 + 1] * 255; o[i * 4 + 3] = 255; } return { w: w, h: h, d: o, x: x0, z: z0, sx: w * 4 * C, sz: h * 4 * C };
    };
    P.jenisAir = function (x, z) { var a = Math.round((x - x0) / C), b = Math.round((z - z0) / C); return a < 0 || b < 0 || a >= nx || b >= nz ? 1 : JA[b * nx + a]; };
    (function () { /* pulau Kumala: alur 24 unit mengelilinginya, pulaunya sendiri selalu darat */
      var x = pulau.x, z = pulau.z, IN = new Uint8Array(NN); isiPoligon(IN, x, z, 1); var D = {}; garis(x, z, 40, function (q, d) { if (!(q in D) || d < D[q]) D[q] = d; });
      for (var q in D) { var d = D[q]; TP[q] = IN[q] ? d : Math.max(Math.min(TP[q], d - 24), -d); JA[q] = 0; } for (q = 0; q < NN; q++) if (IN[q] && !(q in D)) TP[q] = 40;
    })();
    yield; /* bahu jalan selalu kering, juga di sela dua sungai */
    RU.forEach(function (e) { if (e.jemb) return; garis(e.x, e.z, e.hw + 8, function (q, d) { d = e.hw + 6.5 - d; if (TP[q] < d) TP[q] = d; }); });
    P.tepi = function (x, z) { /* bilinear */
      var a = (x - x0) / C, b = (z - z0) / C, i, j; if (a < 0 || b < 0 || a >= nx - 1 || b >= nz - 1) return a >= nx - 1 && z > -2200 ? -66 : 66; i = a | 0; j = b | 0; a -= i; b -= j; i += j * nx;
      return (TP[i] * (1 - a) + TP[i + 1] * a) * (1 - b) + (TP[i + nx] * (1 - a) + TP[i + nx + 1] * a) * b;
    };
    yield; yield* susunTempat(P, data, garis);
    return P;
  }
  /* jari-jari tapak landmark per model, dan syarat letak khusus: t = [min, ideal, maks] jarak pusatnya dari tepi air (negatif = di atas air) */
  var TAPAK = { bps: 15.5, dermaga: 13, museum: 19, kedaton: 16, planetarium: 13, "masjid-kayu": 15, tugu: 9, erau: 14, warung: 10.5, waduk: 15.5, stadion: 25, yupa: 12.5, makam: 13.5, "rumah-apung": 13, pela: 17, monumen: 12, bangkirai: 16, tahura: 14, pantai: 19.5, rehabilitasi: 14.5, delta: 18, nelayan: 17.5, "kampung-adat": 15, "kampung-ulin": 18, lamin: 16.5, gerbang: 12, "kota-tua": 15, pura: 13.5, khatulistiwa: 12, kumala: 19 };
  var TEPIAN = { "sungai-mahakam": [-15, -8, 1], "muara-enggelam": [-60, -26, -19], "semayang-melintang": [-90, -40, -22], "desa-pela": [10, 15, 26], "lekaq-kidau": [25, 26, 60], "delta-mahakam": [9, 15, 26], "muara-badak": [6, 14, 32], "kembang-janggut": [-9, -5, 6], "muara-muntai": [14, 18, 40],
    "pantai-samboja": [8, 17, 30], "pantai-biru-kersik": [8, 17, 30], "waduk-panji": [8, 14, 26], "sanga-sanga": [9, 13, 70], "penyeberangan-loa-pari": [-12, -7, 2], "museum-nelayan-pela": [9, 13, 30] };
  /* tempat yang membelakangi air: jalan di depannya, sungai/laut di belakangnya */
  var BELAKANG_AIR = { "pantai-samboja": 1, "pantai-biru-kersik": 1, "muara-badak": 1, "delta-mahakam": 1, "waduk-panji": 1, "muara-muntai": 1, "sanga-sanga": 1 };
  /* teluk kecil di tapak landmark berumah panggung (setempat: [z pusat, jari-jari x, jari-jari z, lebar alur ke air terbuka]); airnya air dunia, bukan genangan sendiri */
  var TELUK = { pela: [-3, 14, 12.4, 9], delta: [-2, 14.4, 12.2, 11], "kampung-ulin": [-3, 14, 15, 9], nelayan: [-5.6, 13.8, 8.6, 11], pantai: [-14, 17, 8.4, 15], waduk: [-1.8, 12.4, 8.8, 9], "museum-nelayan-pela": [-.6, 8, 6.8, 6] };
  /* jalan tepian Tenggarong: sisi sungainya dibuka menjadi turap tempat orang duduk-duduk sore */
  var TEPI_KOTA = { k16: 1, k17: 1, k21: 1, k22: 1, k23: 1, k25: 1, k27: 1, k28: 1 };
  var LETAK = { "muara-enggelam": [116.379, -.3] }, INTI = { "planetarium-jagad-raya": [34, -146], "museum-mulawarman": [31, -97], "kedaton-kutai": [-22, -89], "masjid-jami": [-23, -137] }, /* jantung kota ditata berdampingan seperti aslinya */
    LEWAT_AIR = { "muara-enggelam": 1, "semayang-melintang": 1, "desa-pela": 1, "museum-nelayan-pela": 1, "lekaq-kidau": 1 }; /* hanya terjangkau perahu */
  var DI_JALAN = { "bps-kukar": "Jalan Danau Aji" }; /* alamatnya diketahui: harus menghadap jalan ini */
  var TAPAK_HIAS = { "masjid-agung": 15.5, "monumen-pancasila": 8, "rsud-parikesit": 14.5, unikarta: 13.5, "museum-kayu": 10, "taman-kota-raja": 12.5, "pasar-mangkurawang": 11.5, "penyeberangan-loa-pari": 10, "museum-nelayan-pela": 8, "lesong-batu": 6.5, "tugu-lembuswana": 6.5, "kantor-bupati": 18.5, "gerbang-kubar": 9 };
  /* dermaga klotok: [id, nama, lon, lat, sungai] */
  var DERMAGA = [["tenggarong", "Dermaga Tepian Tenggarong", 116.9912, -.4172, "mahakam"], ["seberang", "Dermaga Tenggarong Seberang", 116.9985, -.4085, "mahakam"], ["kumala", "Dermaga Pulau Kumala", 116.9962, -.421, "kumala"], ["loa-kulu", "Dermaga Loa Kulu", 117.0268, -.5235, "mahakam"], ["loa-janan", "Dermaga Loa Janan", 117.0835, -.581, "mahakam"], ["anggana", "Dermaga Anggana", 117.27, -.572, "mahakam"],
    ["kutai-lama", "Dermaga Kutai Lama", 117.312, -.568, "delta-1"], ["sanga-sanga", "Dermaga Sanga-Sanga", 117.272, -.603, "mahakam"], ["muara-jawa", "Dermaga Muara Jawa", 117.236, -.815, "dondang"], ["sebulu", "Dermaga Sebulu", 117.0045, -.272, "mahakam"], ["lekaq-kidau", "Dermaga Lekaq Kidau", 116.8193, -.3057, "mahakam"], ["muara-kaman", "Dermaga Muara Kaman", 116.7318, -.1622, "mahakam"],
    ["kota-bangun", "Dermaga Kota Bangun", 116.588, -.2688, "mahakam"], ["pela", "Dermaga Desa Pela", 116.543, -.2398, "pela"], ["muara-wis", "Dermaga Muara Wis", 116.4893, -.3158, "mahakam"], ["muara-muntai", "Dermaga Muara Muntai", 116.3925, -.3602, "mahakam"], ["kembang-janggut", "Dermaga Kembang Janggut", 116.374, .1355, "belayan"], ["semayang", "Rumah Apung Semayang", 116.4553, -.2267, "pela", "semayang-melintang"], ["muara-enggelam", "Dermaga Muara Enggelam", 116.379, -.3, "enggelam", "muara-enggelam"]];
  /* perbukitan [lon, lat, jari-jari, tinggi] dan dataran basah [lon, lat, jari-jari] */
  var BUKIT = [[116.02, .56, 620, 118], [115.86, .78, 560, 150], [116.22, .33, 380, 66], [116.62, -.44, 270, 40], [116.8, -.5, 260, 26], [117, -.87, 320, 44], [116.86, -1.04, 280, 40], [116.9, -1.14, 220, 30], [117.05, -.67, 200, 30], [116.955, -.435, 230, 17], [117.045, -.4, 210, 15], [116.9, -.1, 330, 22], [117.36, 0, 260, 20], [117.3, -.28, 230, 17], [117.2, -.73, 170, 17], [116.4, -.62, 330, 26], [117.02, .3, 700, 42], [116.45, .5, 420, 48], [117.2, -.45, 180, 16]];
  var DATAR = [[116.33, -.31, 330], [116.55, -.21, 180], [116.72, -.16, 210], [117.42, -.65, 480], [117.28, -.58, 150], [116.4, -.02, 170]];
  var SAWAH = [[117.09, -.36, 190], [117.1, -.41, 130], [116.99, -.25, 190], [116.76, -.17, 170], [117.03, -.415, 80], [117.02, -.2, 150], [116.945, -.45, 90], [117.4, -.2, 130]];

  function* susunTempat(P, data, garis) {
    var g = data.geo, RU = P.ruas, ND = P.simpul, K = P.kisi, C = K.C, nx = K.nx, nz = K.nz, NN = nx * nz, tepi = P.tepi, i, j;
    var DJ = new Float32Array(NN).fill(99); RU.forEach(function (e) { garis(e.x, e.z, 56, function (q, d) { d -= e.hw; if (d < DJ[q]) DJ[q] = d; }); });
    var jarakJalan = function (x, z) { var a = Math.round((x - K.x0) / C), b = Math.round((z - K.z0) / C); return a < 0 || b < 0 || a >= nx || b >= nz ? 99 : DJ[b * nx + a]; };
    /* titik terdekat pada jaringan: s = saringan ruas */
    function dekatJalan(x, z, s) {
      var b = null, bd = 1e18, i, e, k, dx, dz, l, f, ex, ez, d;
      for (i = 0; i < RU.length; i++) { e = RU[i]; if (s && !s(e)) continue; if (b) { dx = x - e.x[0]; dz = z - e.z[0]; d = Math.sqrt(bd) + e.L + 1; if (dx * dx + dz * dz > d * d) continue; }
        for (k = 0; k < e.x.length - 1; k++) { dx = e.x[k + 1] - e.x[k]; dz = e.z[k + 1] - e.z[k]; l = dx * dx + dz * dz || 1e-9; f = jepit(((x - e.x[k]) * dx + (z - e.z[k]) * dz) / l, 0, 1); ex = x - e.x[k] - dx * f; ez = z - e.z[k] - dz * f; d = ex * ex + ez * ez; if (d < bd) { bd = d; b = { e: e, n: i, k: k, f: f, x: e.x[k] + dx * f, z: e.z[k] + dz * f, dx: dx / Math.sqrt(l), dz: dz / Math.sqrt(l) }; } } }
      if (b) b.d = Math.sqrt(bd); return b;
    }
    P.dekatJalan = dekatJalan;
    var biasa = function (e) { return !e.jemb; }, potongan = function (ax, az, bx, bz) { /* apakah garis a-b menyeberangi jalan? */
      for (var i = 0; i < RU.length; i++) for (var e = RU[i], k = 0; k < e.x.length - 1; k++) { var cx = e.x[k] - ax, cz = e.z[k] - az; if (Math.abs(cx) > 220 || Math.abs(cz) > 220) break; var sx = e.x[k + 1] - e.x[k], sz = e.z[k + 1] - e.z[k], rx = bx - ax, rz = bz - az, D = rx * sz - rz * sx, t = (cx * sz - cz * sx) / D, u = (cx * rz - cz * rx) / D; if (t > 0 && t < 1 && u >= 0 && u <= 1) return true; }
      return false;
    };
    var arahDJ = function (x, z) { var q = Math.round((z - K.z0) / C) * nx + Math.round((x - K.x0) / C), a = DJ[q + 1] - DJ[q - 1], b = DJ[q + nx] - DJ[q - nx], l = Math.hypot(a, b) || 1; return { x: a / l, z: b / l }; };
    var lereng = function (x, z) { var a = tepi(x + 4, z) - tepi(x - 4, z), b = tepi(x, z + 4) - tepi(x, z - 4), l = Math.hypot(a, b) || 1; return { x: a / l, z: b / l }; }; P.lereng = lereng;

    /* ---- letak akhir landmark: tetap di sisi jalan dan sungainya, tidak berdempetan ---- */
    yield;
    var DT = [], jarakMin = function (x, z, R, lain) { for (var i = 0; i < DT.length; i++) { var t = DT[i]; if (Math.hypot(x - t.x, z - t.z) < Math.max(t.hias || lain ? 32 : 46, t.R + R + 2)) return false; } return true; };
    function letakkan(o, R, hias) {
      var l = LETAK[o.id] || [o.lon, o.lat], p = P.geser(l[0], l[1]), t = TEPIAN[o.id] || [R + 3, 0, 1e9], q = INTI[o.id], bebas = q || o.letak && o.letak !== "osm", L = [], r, a, n, x, z, s, dj, c; if (q) { p.x = q[0]; p.z = q[1]; }
      for (r = 0; r <= 190; r += 5) for (n = r ? Math.round(r * 1.1) : 1, a = 0; a < n; a++) {
        x = p.x + r * Math.cos(a / n * 6.2832); z = p.z + r * Math.sin(a / n * 6.2832); s = tepi(x, z); if (s < t[0] || s > t[2]) continue; dj = jarakJalan(x, z); if (dj < R - 3) continue;
        c = r + Math.max(0, dj - R - 3) * (bebas ? .9 : .5) + (t[1] ? Math.abs(s - t[1]) * .8 : 0); if (BELAKANG_AIR[o.id]) { var ga = arahDJ(x, z), gb = lereng(x, z); c += Math.max(0, ga.x * gb.x + ga.z * gb.z + .6) * 60; } L.push([c, x, z, dj]);
      }
      L.sort(function (a, b) { return a[0] - b[0]; }); var pilih = null, cad = null;
      for (n = 0; n < L.length; n++) { if (!jarakMin(L[n][1], L[n][2], R, hias)) continue; var q2 = L[n][3] < R + 5 || DI_JALAN[o.id] ? dekatJalan(L[n][1], L[n][2]) : null; if (q2 && (q2.d - q2.e.hw < R + .4 || DI_JALAN[o.id] && q2.e.nama !== DI_JALAN[o.id])) continue; if (P.sisiSungai && !P.sisiSungai(p, L[n][1], L[n][2])) continue; if (!bebas && potongan(p.x, p.z, L[n][1], L[n][2])) { if (!cad) cad = L[n]; if (cad && L[n][0] > cad[0] + 90) break; continue; } pilih = L[n]; break; }
      if (!pilih) { pilih = cad; if (!pilih) return null; }
      return { id: o.id, x: pilih[1], z: pilih[2], R: R, geser: Math.hypot(pilih[1] - p.x, pilih[2] - p.z), pindahSisi: pilih === cad };
    }
    function tengahJembatan(nama) { var e = RU.filter(function (e) { return e.namaJemb === nama; })[0], n = e.x.length - 1; return { x: (e.x[0] + e.x[n]) / 2, z: (e.z[0] + e.z[n]) / 2, arah: Math.atan2(e.x[n] - e.x[0], e.z[n] - e.z[0]), e: e }; }
    var T = {}, urut = ["planetarium-jagad-raya", "museum-mulawarman", "kedaton-kutai", "masjid-jami", "kuliner-kutai", "erau", "titik-nol-tenggarong", "bps-kukar"];
    data.tempat.forEach(function (o) { var m = o.id === "jembatan-kukar" ? "Jembatan Kartanegara" : o.id === "jembatan-martadipura" ? "Jembatan Martadipura" : null; if (m) { m = tengahJembatan(m); T[o.id] = { id: o.id, x: m.x, z: m.z, R: 18, arah: m.arah, jembatan: true, sx: m.x, sz: m.z }; DT.push(T[o.id]); } });
    (function () { /* Pulau Kumala dan Jembatan Repo-Repo */
      var k = P.kumala, cx = 0, cz = 0, b = -1, o, r; k.x.forEach(function (x, i) { cx += x / k.x.length; cz += k.z[i] / k.x.length; });
      for (var a = -70; a <= 70; a += 6) for (var c = -14; c <= 14; c += 4) { var s = tepi(cx + c, cz + a) - Math.abs(a - 10) * .1; if (s > b) { b = s; o = { x: cx + c, z: cz + a }; } }
      T["pulau-kumala"] = { id: "pulau-kumala", x: o.x, z: o.z, R: 22, pulau: true }; DT.push(T["pulau-kumala"]);
      r = P.repo; var q = dekatJalan(r.x[0], r.z[0], biasa), ux = r.x[1] - r.x[0], uz = r.z[1] - r.z[0], l = Math.hypot(ux, uz); ux /= l; uz /= l; for (l = q.e.hw + 5; tepi(q.x + ux * l, q.z + uz * l) > 1 && l < 60; l += 1); var m = l; for (m += 6; tepi(q.x + ux * m, q.z + uz * m) < 4 && m < 110; m += 1);
      P.repo = { x: [q.x + ux * (q.e.hw + 2), q.x + ux * (m + 5)], z: [q.z + uz * (q.e.hw + 2), q.z + uz * (m + 5)], tepi: l, L: m + 5 - q.e.hw - 2 };
      T["jembatan-repo-repo"] = { id: "jembatan-repo-repo", x: q.x + ux * (q.e.hw + 6), z: q.z + uz * (q.e.hw + 6), R: 9, arah: Math.atan2(-ux, -uz), sx: q.x + ux * 1.5, sz: q.z + uz * 1.5, repo: true }; DT.push(T["jembatan-repo-repo"]);
      T["pulau-kumala"].sx = T["jembatan-repo-repo"].sx; T["pulau-kumala"].sz = T["jembatan-repo-repo"].sz;
    })();
    var uk = urut.concat(data.tempat.map(function (o) { return o.id; })), ui, idU, oU, tU; for (ui = 0; ui < uk.length; ui++) { idU = uk[ui]; if (T[idU]) continue; oU = data.tempat.filter(function (t) { return t.id === idU; })[0]; tU = letakkan(oU, TAPAK[oU.model] || 14); if (!tU) tU = Object.assign({ id: idU, R: 12, gagal: true }, P.geser(oU.lon, oU.lat)); T[idU] = tU; DT.push(tU); if (ui % 5 === 4) yield; }
    yield;
    var HD = []; g.hias.forEach(function (o) {
      if (/^jembatan|danau-siran/.test(o.id)) return; var R = TAPAK_HIAS[o.id] || 12, t, q;
      if (o.id === "gerbang-kubar") { q = P.geser(o.lon, o.lat); q = dekatJalan(q.x, q.z, biasa); t = { id: o.id, x: q.x, z: q.z, R: 3, arah: Math.atan2(q.dx, q.dz), jalan: true, sx: q.x, sz: q.z }; } else t = letakkan(o, R, true);
      if (t) { t.hias = true; HD.push(t); DT.push(t); }
    });

    /* ---- jaringan: pecah ruas, jalan masuk, dermaga ---- */
    yield;
    function pecah(q) { /* simpul baru pada titik terdekat q */
      var e = q.e, k = q.k, n = e.x.length - 1; if (k === 0 && q.f < .3) return e.a; if (k === n - 1 && q.f > .7) return e.b;
      var s = ND.length, b = Object.assign({}, e, { a: s, b: e.b, x: [q.x].concat(e.x.slice(k + 1)), z: [q.z].concat(e.z.slice(k + 1)) }); ND.push({ x: q.x, z: q.z, ru: [] });
      if (Math.hypot(b.x[1] - q.x, b.z[1] - q.z) < 1.2 && b.x.length > 2) { b.x.splice(1, 1); b.z.splice(1, 1); }
      e.x = e.x.slice(0, k + 1).concat([q.x]); e.z = e.z.slice(0, k + 1).concat([q.z]); if (k > 0 && Math.hypot(e.x[k] - q.x, e.z[k] - q.z) < 1.2) { e.x.splice(k, 1); e.z.splice(k, 1); }
      e.b = s; RU.push(b); return s;
    }
    function jalanMasuk(nama, kelas, a, xs, zs, tambahan) { for (var h = 0; h < 2 && xs.length > 3; h++) { var hx = [xs[0]], hz = [zs[0]], m = xs.length - 1; for (var i = 0; i < m; i++) { if (i) { hx.push(lerp(xs[i], xs[i + 1], .25)); hz.push(lerp(zs[i], zs[i + 1], .25)); } if (i < m - 1) { hx.push(lerp(xs[i], xs[i + 1], .75)); hz.push(lerp(zs[i], zs[i + 1], .75)); } } hx.push(xs[m]); hz.push(zs[m]); xs = hx; zs = hz; } var o = P.contoh({ x: xs, z: zs, w: [] }, 5), n = o.x.length - 1, b = ND.length; ND.push({ x: o.x[n], z: o.z[n], ru: [] }); RU.push(Object.assign({ id: "m" + RU.length, nama: nama, kelas: kelas, hw: HW[kelas], kota: 0, a: a, b: b, x: o.x, z: o.z, L: o.L, jemb: "", namaJemb: "", sungai: "" }, tambahan || {})); return b; }
    var pakaiNama = function (id) { for (var i = 0; i < data.tempat.length; i++) if (data.tempat[i].id === id) return data.tempat[i].judulPendek || data.tempat[i].nama; return ""; };
    DT.forEach(function (t) {
      if (t.sx != null) return; var q = dekatJalan(t.x, t.z, biasa); if (q.d > 175 || LEWAT_AIR[t.id]) { t.terpencil = true; return; }
      var ux = q.x - t.x, uz = q.z - t.z, l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; t.arah = Math.atan2(ux, uz);
      if (l < t.R + q.e.hw + 13) { t.sx = q.x - ux * q.e.hw * .55; t.sz = q.z - uz * q.e.hw * .55; return; }
      var a = pecah(q), xs = [q.x], zs = [q.z], m = Math.max(3, Math.round(l / 14)), lk = cacah(Math.round(t.x), Math.round(t.z)) * 10 - 5, n, x, z; /* jalan tanah berkelok ringan sampai halaman */
      for (n = 1; n <= m; n++) { var f = n / m, r = f * (l - t.R - 1), w = Math.sin(f * 3.14) * lk; x = q.x - ux * r - uz * w; z = q.z - uz * r + ux * w; for (var c = 0; c < 9 && tepi(x, z) < 8 && t.R + 2 < Math.hypot(x - t.x, z - t.z); c++) { var g1 = lereng(x, z); x += g1.x; z += g1.z; } xs.push(x); zs.push(z); }
      t.sx = xs[m]; t.sz = zs[m]; xs.push(t.x + ux * (t.R - 4)); zs.push(t.z + uz * (t.R - 4)); jalanMasuk("Jalan masuk " + pakaiNama(t.id), "setapak", a, xs, zs);
    });
    P.tempat = data.tempat.map(function (o) { return T[o.id]; }); P.hias = HD;
    var SG = P.sungai; var BT = RU.filter(function (e) { return e.jemb; }); P.dekatBentang = function (x, z, besar) { var b = 1e9; BT.forEach(function (e) { if (besar && e.jemb !== "besar" || Math.abs(e.x[0] - x) > 140 || Math.abs(e.z[0] - z) > 140) return; for (var k = 0; k < e.x.length; k++) b = Math.min(b, Math.hypot(e.x[k] - x, e.z[k] - z)); }); return b; };
    P.dermaga = [];
    DERMAGA.forEach(function (d) {
      var p = P.geser(d[2], d[3]), sm = SG.filter(function (s) { return s.id === d[4]; })[0], best = null, bc = 1e9, o = { id: d[0], nama: d[1], sungai: d[4] }, u, B, k;
      if (d[5]) { /* rumah apung di danau: dermaganya mengapung di sampingnya, menghadap alur keluar */
        var t = T[d[5]], u = { x: sm.x[0] - t.x, z: sm.z[0] - t.z }; k = Math.hypot(u.x, u.z) || 1; u.x /= k; u.z /= k; o.x = t.x + u.x * (t.R + 5); o.z = t.z + u.z * (t.R + 5); o.arah = Math.atan2(u.x, u.z); o.apung = true; o.kait = d[4]; t.arah = o.arah; t.sx = o.x; t.sz = o.z; t.terpencil = false; o.darat = { x: t.x + u.x * (t.R - 2), z: t.z + u.z * (t.R - 2) }; P.dermaga.push(o); return;
      }
      var cocok = function (x, z) { if (d[4] === "kumala" || d[0] === "tenggarong") return tepi(x, z) < 30; var q = P.terdekat(sm, x, z); return q.d < sm.h[q.i] + 34; };
      if (d[4] !== "kumala") RU.forEach(function (e) { if (e.jemb) return; for (var k = 0; k < e.x.length; k++) { var x = e.x[k], z = e.z[k], r = Math.hypot(x - p.x, z - p.z); if (r > 130 || !cocok(x, z)) continue; var c = tepi(x, z) * 1.3 + r * .5; for (var n = 0; n < DT.length; n++) if (Math.hypot(DT[n].x - x, DT[n].z - z) < DT[n].R + 13) { c += 45; break; } if (P.dekatBentang(x, z) < 30) c += 70; if (c < bc) { bc = c; best = { e: e, k: Math.min(k, e.x.length - 2), f: k === e.x.length - 1 ? 1 : 0, x: x, z: z }; } } });
      if (d[0] === "pela" || d[0] === "lekaq-kidau") best = null; var x = best ? best.x : p.x, z = best ? best.z : p.z;
      if (!best) { for (k = 0; k < 80 && tepi(x, z) < 6; k++) { u = lereng(x, z); x += u.x; z += u.z; } } var X0 = x, Z0 = z;
      for (k = 0; k < 90 && tepi(x, z) > .5; k++) { u = lereng(x, z); x -= u.x; z -= u.z; } B = lereng(x, z); /* turun lereng sampai bibir air */
      o.arah = Math.atan2(-B.x, -B.z); o.x = x - B.x * 9; o.z = z - B.z * 9; o.darat = { x: x + B.x * 3, z: z + B.z * 3 };
      var tb = { dermaga: true };
      if (best) jalanMasuk(d[1], "setapak", pecah(best), [best.x, o.darat.x, o.x], [best.z, o.darat.z, o.z], tb);
      else { /* kampung yang hanya terjangkau lewat air: jalan titian kecil di sepanjang tepian */ var jalur = d[0] === "pela" ? 35 : d[0] === "lekaq-kidau" ? 6 : 18;
        var a = ND.length; ND.push({ x: o.x, z: o.z, ru: [] }); var xs = [o.x, o.darat.x], zs = [o.z, o.darat.z], sasar = DT.filter(function (t) { return t.terpencil && Math.hypot(t.x - o.x, t.z - o.z) < 170; })[0], px = X0 + B.x * 8, pz = Z0 + B.z * 8, arahnya = sasar && ((sasar.x - px) * -B.z + (sasar.z - pz) * B.x) < 0 ? -1 : 1;
        var minggir = function () { DT.forEach(function (t) { var a = px - t.x, b = pz - t.z, d = Math.hypot(a, b), r = t.R + 3.6; if (d < r && d > .1) { px += a / d * (r - d); pz += b / d * (r - d); } }); }; minggir(); for (k = 0; k < 14; k++) { xs.push(px); zs.push(pz); u = lereng(px, pz); px += -u.z * arahnya * 7; pz += u.x * arahnya * 7; for (var n = 0; n < 12; n++) { u = lereng(px, pz); var s = tepi(px, pz); px += u.x * jepit(jalur - s, -1.5, 1.5); pz += u.z * jepit(jalur - s, -1.5, 1.5); minggir(); } if (sasar && k > 2 && Math.hypot(sasar.x - px, sasar.z - pz) < sasar.R + 6 && d[0] !== "pela") break; }
        var e0 = jalanMasuk("Titian " + d[1].replace("Dermaga ", ""), "kampung", a, xs, zs, {}), e = RU[RU.length - 1]; o.kampung = true;
        DT.forEach(function (sasar) { if (!sasar.terpencil || Math.hypot(sasar.x - o.x, sasar.z - o.z) > 190) return; sasar.terpencil = false; var bd = 1e9; for (k = 2; k < e.x.length; k++) { var r = Math.hypot(e.x[k] - sasar.x, e.z[k] - sasar.z); if (r < bd) { bd = r; sasar.sx = e.x[k]; sasar.sz = e.z[k]; } } sasar.arah = Math.atan2(sasar.sx - sasar.x, sasar.sz - sasar.z); });
      }
      P.dermaga.push(o);
    });
    ND.forEach(function (n) { n.ru = []; }); RU.forEach(function (e, i) { ND[e.a].ru.push(i); ND[e.b].ru.push(i); e.L = 0; for (var k = 1; k < e.x.length; k++) e.L += Math.hypot(e.x[k] - e.x[k - 1], e.z[k] - e.z[k - 1]); });
    /* ---- teluk kecil di tapak landmark panggung, tersambung ke air terdekat; badan jalan tetap kering ---- */
    yield;
    var MD = {}; data.tempat.forEach(function (o) { MD[o.id] = o.model; });
    DT.forEach(function (t) {
      var k = TELUK[MD[t.id] || t.id], TP = K.tepi, c, d, a, b, q, x, z, u, v, px, pz, n; if (!k || t.arah == null || t.gagal) return; t.teluk = true; c = Math.cos(t.arah); d = Math.sin(t.arah); px = t.x + k[0] * d; pz = t.z + k[0] * c; var X = [px], Z = [pz];
      for (n = 0; n < 60 && tepi(px, pz) > -4; n++) { u = lereng(px, pz); px -= u.x; pz -= u.z; if (n % 6 === 5) { X.push(px); Z.push(pz); } } X.push(px); Z.push(pz); var ada = tepi(px, pz) < 0;
      for (b = Math.floor((t.z - 30 - K.z0) / C); b * C + K.z0 < t.z + 30; b++) for (a = Math.floor((t.x - 30 - K.x0) / C); a * C + K.x0 < t.x + 30; a++) { x = K.x0 + a * C - t.x; z = K.z0 + b * C - t.z; u = x * c - z * d; v = x * d + z * c - k[0]; q = b * nx + a; TP[q] = Math.min(TP[q], (Math.hypot(u / k[1], v / k[2]) - 1) * Math.min(k[1], k[2])); }
      if (ada) garis(X, Z, 30, function (q, d) { TP[q] = Math.min(TP[q], d - k[3]); });
      RU.forEach(function (e) { if (e.jemb || e.dermaga || !e.x.some(function (q, i) { return Math.abs(q - t.x) < 80 && Math.abs(e.z[i] - t.z) < 80; })) return; var n0 = e.kelas === "kampung" ? 5 : 0; garis(e.x.slice(n0), e.z.slice(n0), e.hw + 8, function (q, d) { d = e.hw + 6.5 - d; if (TP[q] < d) TP[q] = d; }); });
    });
    /* ---- kantor camat di pusat tiap kecamatan: di ujung jalan bila jalannya buntu di situ, kalau tidak di pinggirnya ---- */
    P.camat = []; g.kecamatan.forEach(function (k) {
      var p = P.geser(k.simpul[0], k.simpul[1]), b = null, bn = 130, R = 8.5, coba = function (x, z, c, a, sx, sz) { if (tepi(x, z) < 16) c += 25; DT.forEach(function (t) { var u = x - t.x, v = z - t.z, d = Math.hypot(u, v); if (t.arah != null && !t.pulau && !t.jembatan && d < t.R * 1.5 + 30 && u * Math.sin(t.arah) + v * Math.cos(t.arah) > .55 * d) c += 45; }); if (c >= bn || tepi(x, z) < 10 || jarakJalan(x, z) < 7.2) return; for (var i = 0; i < DT.length; i++) if (!DT[i].jembatan && Math.hypot(DT[i].x - x, DT[i].z - z) < DT[i].R + R + 1.5 || DT[i].jembatan && Math.hypot(DT[i].x - x, DT[i].z - z) < 30) return; for (i = 0; i < P.dermaga.length; i++) if (Math.hypot(P.dermaga[i].darat.x - x, P.dermaga[i].darat.z - z) < R + 8) return; bn = c; b = { id: "camat", nama: k.nama, x: x, z: z, R: R, arah: a, sx: sx, sz: sz }; };
      RU.forEach(function (e) { if (e.jemb || e.dermaga || e.layang || e.kelas === "setapak" || e.hw < (k.nama === "Muara Wis" ? 2 : 3)) return; var n = e.x.length - 1; [[e.a, 0, 1], [e.b, n, n - 1]].forEach(function (q) { if (ND[q[0]].ru.length !== 1 || n < 4) return; var dx = e.x[q[1]] - e.x[q[2]], dz = e.z[q[1]] - e.z[q[2]], l = Math.hypot(dx, dz) || 1, x = e.x[q[1]] + dx / l * 16.6, z = e.z[q[1]] + dz / l * 16.6, r = Math.hypot(e.x[q[1]] - p.x, e.z[q[1]] - p.z); if (r < 40) coba(x, z, r * .6 - 20, Math.atan2(-dx, -dz), e.x[q[1]], e.z[q[1]]); });
        for (var i = 1; i < n; i++) { var r = Math.hypot(e.x[i] - p.x, e.z[i] - p.z); if (r > 90) continue; var dx = e.x[i + 1] - e.x[i - 1], dz = e.z[i + 1] - e.z[i - 1], l = Math.hypot(dx, dz) || 1, d = e.hw + 9.6; dx /= l; dz /= l; coba(e.x[i] - dz * d, e.z[i] + dx * d, r, Math.atan2(dz, -dx), e.x[i], e.z[i]); coba(e.x[i] + dz * d, e.z[i] - dx * d, r, Math.atan2(-dz, dx), e.x[i], e.z[i]); } });
      if (b) { DT.push(b); P.camat.push(b); } });
    yield; yield* susunTanah(P, data, garis, DT);
    susunGraf(P, data);
  }
  /* ---- tinggi tanah: alam (tanpa campur tangan), lalu dipotong/ditimbun untuk jalan dan halaman landmark ---- */
  function* susunTanah(P, data, garis, DT) {
    var RU = P.ruas, ND = P.simpul, K = P.kisi, C = K.C, nx = K.nx, NN = nx * K.nz, tepi = P.tepi, i, k;
    var gau = function (L) { return L.map(function (b) { var p = P.ke(b[0], b[1]); return [p.x, p.z, 1 / (b[2] * b[2]), b[3] || 1]; }); }, bk = gau(BUKIT), dr = gau(DATAR), sw = gau(SAWAH);
    /* sifat wilayah disimpan di kisi kasar 60 unit: [tinggi bukit, dataran basah, sawah] */
    var S = 60, sx = Math.ceil(nx * C / S) + 2, sz = Math.ceil(K.nz * C / S) + 2, W = [new Float32Array(sx * sz), new Float32Array(sx * sz), new Float32Array(sx * sz)], jum = function (L, x, z) { for (var s = 0, i = 0; i < L.length; i++) { var a = x - L[i][0], b = z - L[i][1]; s += L[i][3] * Math.exp(-(a * a + b * b) * L[i][2]); } return s; };
    for (k = 0; k < sz; k++) for (i = 0; i < sx; i++) { var x = K.x0 + i * S, z = K.z0 + k * S, d = Math.min(1, jum(dr, x, z) * 1.25); W[1][k * sx + i] = d; W[0][k * sx + i] = (7 + jum(bk, x, z)) * (1 - d * .93); W[2][k * sx + i] = Math.min(1, jum(sw, x, z)); }
    var wil = P.wilayah = function (n, x, z) { var a = jepit((x - K.x0) / S, 0, sx - 1.01), b = jepit((z - K.z0) / S, 0, sz - 1.01), i = a | 0, j = b | 0, w = W[n]; a -= i; b -= j; i += j * sx; return (w[i] * (1 - a) + w[i + 1] * a) * (1 - b) + (w[i + sx] * (1 - a) + w[i + sx + 1] * a) * b; };
    P.sawah = function (x, z, s) { var w = wil(2, x, z); return w < .35 || s < 26 ? 0 : halus(.42, .56, w * .55 + derau(x / 85 + 3, z / 85) * .5) * halus(26, 40, s); };
    var alam = P.alam = function (x, z) {
      var s = tepi(x, z), h, n, A, r, d; if (s <= 0) return Math.max(-5.5, -.4 + s * .23);
      h = -.4 + 2.1 * halus(0, 10, s) + derau(x / 34, z / 34) * 1.1 * halus(8, 40, s); if (s < 12) return h;
      A = wil(0, x, z); var bl = derau(x / 120, z / 120) * 70, u = x * .83 + z * .56 + bl, v = z * .83 - x * .56 - bl; r = 1 - Math.abs(2 * derau(u / 175 + 7, v / 175) - 1); n = r * r * .64 + derau(v / 78, u / 78 + 11) * .28 + derau(x / 29, z / 29) * .08; h += A * n * halus(18, 60 + A * 1.05, s);
      d = wil(1, x, z); if (d > .25) h -= halus(.25, .7, d) * halus(.5, .66, derau(x / 44 + 21, z / 44)) * halus(14, 34, s) * 3.4; if (d > .25 && h < -.35) h = -.35; /* kolam-kolam rawa, dangkal */
      n = P.sawah(x, z, s); if (n > 0) h = lerp(h, 2 + Math.floor(h * .35) * .9, n); return h;
    };
    /* halaman landmark */
    var HL = {}, SH = 64; DT.forEach(function (t) { t.y = 0; if (t.jembatan) return; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var q = (Math.floor(t.x / SH) + a) * 4096 + Math.floor(t.z / SH) + b; (HL[q] = HL[q] || []).push(t); } });

    /* ---- indeks jalan ---- */
    yield;
    var X = [], Z = [], Y = [], YM = [], E = [], JI = new Int32Array(NN).fill(-1), JD = new Float32Array(NN).fill(99);
    RU.forEach(function (e, n) { e.awal = X.length; for (var i = 0; i < e.x.length; i++) { X.push(e.x[i]); Z.push(e.z[i]); E.push(n); } if (e.jemb !== "feri") garis(e.x, e.z, 36, function (q, d, i) { d -= e.hw * .5; if (d < JD[q]) { JD[q] = d; JI[q] = e.awal + i; } }); });
    /* tinggi badan jalan: rata-rata tanah di sepanjangnya, tanjakan dibatasi */
    var NY = [], paku = [], R = [], it; ND.forEach(function (n, i) { NY[i] = Math.max(1.75, alam(n.x, n.z) + .2); });
    RU.forEach(function (e) {
      if (e.jemb) { var t = e.jemb === "besar" ? (e.sungai === "mahakam" ? 4.6 : 3.5) : e.jemb === "feri" ? 1.3 : 2.7; paku[e.a] = Math.max(paku[e.a] || 0, t); paku[e.b] = Math.max(paku[e.b] || 0, t); }
      if (e.dermaga) paku[e.b] = 1.05; if (e.kelas === "kampung") paku[e.a] = 1.05;
      e.y = Array.prototype.map.call(e.x, function (x, i) { return Math.max(1.75, alam(x, e.z[i]) + .2) + (e.layang ? 2.4 * halus(0, 40, Math.min(e.L * .5, (e.x.length - 1 - i) * 5)) : 0); }); e.r = e.y.slice();
    });
    RU.forEach(function (e) { if (e.jemb || e.L > 24) return; [[e.a, e.b], [e.b, e.a]].forEach(function (q) { if (paku[q[0]] > 2.7 && !paku[q[1]]) paku[q[1]] = paku[q[0]] - e.L * .07; }); });
    /* jalan yang berdampingan atau bertemu di sudut lancip harus setinggi: pasangan titiknya dirata-ratakan */
    var PS = [], sel = {}; RU.forEach(function (e, n) { if (e.jemb || e.dermaga || e.kelas === "kampung") return; for (var i = 1; i < e.x.length - 1; i++) { var a = Math.floor(e.x[i] / 20), b = Math.floor(e.z[i] / 20), c, d, L; for (c = a - 1; c <= a + 1; c++) for (d = b - 1; d <= b + 1; d++) { L = sel[c * 4096 + d]; if (L) L.forEach(function (q) { var o = RU[q[0]]; if (q[0] !== n && Math.hypot(o.x[q[1]] - e.x[i], o.z[q[1]] - e.z[i]) < o.hw + e.hw + 9) PS.push(e, i, o, q[1]); }); } (sel[a * 4096 + b] = sel[a * 4096 + b] || []).push([n, i]); } });
    for (it = 0; it < 220; it++) { if (it % 50 === 49) yield;
      for (k = 0; k < PS.length; k += 4) { var ya = PS[k].y[PS[k + 1]], yb = PS[k + 2].y[PS[k + 3]]; PS[k].y[PS[k + 1]] = ya * .65 + yb * .35; PS[k + 2].y[PS[k + 3]] = yb * .65 + ya * .35; }
      ND.forEach(function (n, i) { if (paku[i]) { NY[i] = paku[i]; return; } if (!n.ru.length) return; var s = 0; n.ru.forEach(function (q) { var e = RU[q]; s += e.a === i ? e.y[Math.min(1, e.y.length - 1)] : e.y[Math.max(0, e.y.length - 2)]; }); NY[i] = s / n.ru.length; });
      RU.forEach(function (e) { var y = e.y, n = y.length - 1, i, m; y[0] = NY[e.a]; y[n] = NY[e.b]; if (e.jemb) return; for (i = 1; i < n; i++) y[i] = Math.max(1.6, y[i] * .5 + (y[i - 1] + y[i + 1]) * .245 + e.r[i] * .01); if (it > 150) { m = e.L / n * .118; for (i = 1; i < n; i++) y[i] = jepit(y[i], y[i - 1] - m, y[i - 1] + m); for (i = n - 1; i > 0; i--) y[i] = jepit(y[i], y[i + 1] - m, y[i + 1] + m); } });
    }
    RU.forEach(function (e) { var n = e.y.length - 1, H = e.jemb === "besar" ? (e.sungai === "mahakam" ? 4.6 : 2) : e.jemb === "kecil" ? .5 : 0; e.H = H; if (e.jemb) e.y = e.y.map(function (y, i) { var t = i / n; return lerp(e.y[0], e.y[n], t) + H * Math.pow(Math.sin(t * Math.PI), 1.5); }); for (var i = 0; i <= n; i++) { Y.push(e.y[i]); YM.push(e.y[i]); } delete e.r; });
    sel = {}; for (i = 0; i < X.length; i++) { var ea = RU[E[i]], ca = Math.floor(X[i] / 20), cb = Math.floor(Z[i] / 20); if (ea.jemb === "feri") continue; /* tanah di antara dua badan jalan mengikuti yang lebih rendah */
      for (var u = ca - 1; u <= ca + 1; u++) for (var v = cb - 1; v <= cb + 1; v++) { var LS = sel[u * 4096 + v]; if (LS) for (k = 0; k < LS.length; k++) { var o = LS[k]; if (E[o] !== E[i] && Math.hypot(X[o] - X[i], Z[o] - Z[i]) < RU[E[o]].hw + ea.hw + 7) { YM[o] = Math.min(YM[o], Y[i]); YM[i] = Math.min(YM[i], Y[o]); } } }
      (sel[ca * 4096 + cb] = sel[ca * 4096 + cb] || []).push(i); }
    P.jalan = { x: X, y: Y, z: Z, e: E };
    RU.forEach(function (e) { e.tepian = !e.jemb && !!TEPI_KOTA[e.id]; }); P.sisiTepian = function (q) { return q.dz * q.sisi < 0; }; /* sungainya di timur jalan */
    P.putar = []; ND.forEach(function (n, i) { var L = n.ru.map(function (q) { return RU[q]; }).filter(function (e) { return e.hw >= 3 && !e.dermaga; }), e = L[0]; if (L.length !== 1 || e.jemb || e.L < 7) return; var o = { x: n.x, z: n.z, y: NY[i], r: 7.6, e: e }; DT.forEach(function (t) { o.r = Math.min(o.r, Math.max(e.hw, Math.hypot(t.x - n.x, t.z - n.z) - t.R - .3)); }); e.putar = (e.putar || []).concat([o]); P.putar.push(o); }); /* ujung jalan: tempat berputar */
    var J1 = { d: 0, x: 0, y: 0, z: 0, e: null, i: 0, f: 0, dx: 0, dz: 0, sisi: 0 }, J2 = Object.assign({}, J1), _j = J1;
    function uji(i, x, z) { if (i < 0 || i + 1 >= X.length || E[i] !== E[i + 1]) return; var dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], l = dx * dx + dz * dz || 1e-9, f = jepit(((x - X[i]) * dx + (z - Z[i]) * dz) / l, 0, 1), ex = x - X[i] - dx * f, ez = z - Z[i] - dz * f, d = Math.sqrt(ex * ex + ez * ez) - RU[E[i]].hw * .5; if (d < _j.d) { _j.d = d; _j.i = i; _j.f = f; } }
    /* jalan terdekat (< 34 unit); hasilnya objek bersama (tanah memakai objeknya sendiri) */
    var cari = P.cariJalan = function (x, z, tanah) {
      _j = tanah ? J2 : J1;
      var a = Math.floor((x - K.x0) / C), b = Math.floor((z - K.z0) / C), q, n, m, id, l1 = -9, i; if (a < 0 || b < 0 || a >= nx - 1 || b >= K.nz - 1) return null; _j.d = 1e9;
      for (n = 0; n < 4; n++) { q = (b + (n >> 1)) * nx + a + (n & 1); id = JI[q]; if (id < 0 || id === l1) continue; l1 = id; for (m = -2; m < 3; m++) uji(id + m, x, z); }
      if (_j.d > 1e8) return null; i = _j.i; var f = _j.f, e = _j.e = RU[E[i]], dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], l = Math.sqrt(dx * dx + dz * dz) || 1;
      _j.x = X[i] + dx * f; _j.z = Z[i] + dz * f; _j.y = Y[i] + (Y[i + 1] - Y[i]) * f; _j.ym = Math.min(YM[i], YM[i + 1], _j.y); _j.dx = dx / l; _j.dz = dz / l; _j.d += e.hw * .5; _j.sisi = (x - _j.x) * -_j.dz + (z - _j.z) * _j.dx; _j.k = i - e.awal; return _j;
    };
    var MD = {}; data.tempat.forEach(function (o) { MD[o.id] = o.model; });
    DT.forEach(function (t) { /* tinggi halaman mengikuti jalan di depannya */
      var s = tepi(t.x, t.z), q = t.sx != null && cari(t.sx, t.sz), y; if (t.jembatan) { q = cari(t.x, t.z); t.y = q ? q.y : 6; return; } if (s < -9 && !t.teluk && MD[t.id] !== "dermaga" && t.id !== "penyeberangan-loa-pari") { t.y = 0; return; }
      y = q ? q.y - .1 : alam(t.x, t.z); if (q && Math.hypot(q.x - t.x, q.z - t.z) > t.R + 14) y = Math.max(1.7, (alam(t.x, t.z) + alam(t.x + 8, t.z) + alam(t.x - 8, t.z) + alam(t.x, t.z + 8) + alam(t.x, t.z - 8)) / 5); t.y = t.teluk ? .16 : MD[t.id] === "dermaga" || t.id === "penyeberangan-loa-pari" ? 1.3 : s < 2 ? 0 : t.pulau ? 2.4 : Math.max(1.6, y);
    });
    var LF = []; RU.forEach(function (e) { if (e.jemb !== "feri") return; var n = e.x.length - 1, dx = e.x[n] - e.x[0], dz = e.z[n] - e.z[0], l = Math.hypot(dx, dz); LF.push([e.x[0], e.z[0], dx / l, dz / l], [e.x[n], e.z[n], -dx / l, -dz / l]); });
    P.tanah = function (x, z, sel) { var h = tanah(x, z, sel); for (var i = 0; i < LF.length; i++) { var f = LF[i], a = x - f[0], b = z - f[1]; if (a * a + b * b > 900) continue; var m = a * f[2] + b * f[3], u = Math.abs(a * f[3] - b * f[2]); if (m > -1 && u < 9) h = Math.min(h, lerp(1.05 - m * .14, h, halus(5.5, 9, u))); } return h; };
    var tanah = function (x, z, sel) {
      var h = alam(x, z), s = tepi(x, z), L = HL[Math.floor(x / SH) * 4096 + Math.floor(z / SH)], i, t, d, w, q, pd = 0;
      if (L && s > 0) for (i = 0; i < L.length; i++) { t = L[i]; d = Math.sqrt((x - t.x) * (x - t.x) + (z - t.z) * (z - t.z)); if (d < t.R + 26) { h = lerp(h, lerp(h, t.teluk ? .19 : t.y, halus(0, t.teluk ? 2 : 5, s)), 1 - halus(t.R + 2, t.R + 12 + Math.abs(h - t.y) * 1.2, d)); pd = Math.max(pd, 1 - halus(t.R + .5, t.R + 5, d)); } }
      q = cari(x, z, 1); if (q) {
        if (q.e.tepian && s > -4 && s < 16 && P.sisiTepian(q)) h = lerp(h, 1.62, halus(-1.4, .3, s) * (1 - halus(7, 15, s)));
        sel = sel == null ? 7 : sel; var a = q.e.hw + sel, y = q.ym - .16, e = q.e;
        if (e.layang) y = lerp(y, Math.min(h, q.y - 1.3), halus(6, 34, Math.min(q.k, e.x.length - 1 - q.k) * 5));
        if (e.jemb && s < 4 || e.dermaga && s < 5) y = Math.min(h, y); /* bentang: tanah tidak ditimbun sampai ke air */
        w = halus(a, a + 9 + Math.abs(h - y) * 1.5, q.d); if (s < 3) w = Math.max(w, halus(3, -4, s)); if (pd > 0) w = Math.max(w, pd * halus(q.e.hw + sel * .35 - 1.2, q.e.hw + sel * .8, q.d)); h = lerp(y, h, w);
      }
      return h;
    };
    /* ---- kecamatan: tetangga terdekat dari titik-titik yang diketahui; Mahakam memisahkan Tenggarong dan Tenggarong Seberang ---- */
    yield;
    var B = [], SB = [["Tenggarong", 116.985, -.395], ["Tenggarong", 116.97, -.44], ["Tenggarong", 116.955, -.42], ["Tenggarong", 116.95, -.465], ["Tenggarong", 117.002, -.455], ["Tenggarong", 116.99, -.425], ["Tenggarong", 116.91, -.455], ["Tenggarong Seberang", 117.0, -.395], ["Tenggarong Seberang", 117.01, -.43], ["Tenggarong Seberang", 117.03, -.46], ["Tenggarong Seberang", 117.05, -.43], ["Tenggarong Seberang", 117.03, -.4], ["Loa Kulu", 117.01, -.5], ["Loa Kulu", 116.95, -.56], ["Loa Janan", 117.05, -.7], ["Loa Janan", 117.0, -.93], ["Kota Bangun Darat", 116.72, -.37], ["Kota Bangun Darat", 116.8, -.43], ["Kota Bangun", 116.5, -.42], ["Kota Bangun", 116.64, -.24], ["Muara Kaman", 116.8, -.12], ["Sebulu", 116.93, -.15], ["Tabang", 116.15, .35], ["Kembang Janggut", 116.3, .22], ["Kenohan", 116.43, -.1], ["Muara Muntai", 116.45, -.4], ["Marang Kayu", 117.42, -.2], ["Muara Badak", 117.28, -.31], ["Muara Wis", 116.375, -.3], ["Muara Wis", 116.33, -.29], ["Muara Muntai", 116.42, -.35]];
    data.geo.kecamatan.forEach(function (k) { B.push([k.nama, k.lon, k.lat]); }); data.tempat.forEach(function (t) { if (t.letak === "osm" && t.kecamatan.indexOf("Lintas") < 0) B.push([t.kecamatan, t.lon, t.lat]); }); B = B.concat(SB);
    var KT = data.geo.batas.filter(function (b) { return /^Kota/.test(b.nama); }), dlm = function (t, a, b) { for (var r = false, i = 0, j = t.length - 1; i < t.length; j = i++) if ((t[i][1] > b) !== (t[j][1] > b) && a < (t[j][0] - t[i][0]) * (b - t[i][1]) / (t[j][1] - t[i][1]) + t[i][0]) r = !r; return r; };
    var KP0 = data.geo.kecamatan.filter(function (k) { return k.nama !== "Tenggarong"; }).map(function (k) { var p = P.geser(k.simpul[0], k.simpul[1]); return { n: k.nama, x: p.x, z: p.z }; });
    P.kecamatanDi = function (x, z) {
      var p = P.proyeksi.balik(x, z), i, b = "", bd = 9, d;
      for (i = 0; i < KP0.length; i++) if (Math.abs(KP0[i].x - x) < 95 && Math.abs(KP0[i].z - z) < 95) return KP0[i].n;
      for (i = 0; i < B.length; i++) { d = (B[i][1] - p.lon) * (B[i][1] - p.lon) + (B[i][2] - p.lat) * (B[i][2] - p.lat); if (d < bd) { bd = d; b = B[i][0]; } }
      for (i = 0; i < KT.length; i++) if (dlm(KT[i].titik, p.lon, p.lat)) return KT[i].nama;
      if (/^Tenggarong/.test(b) && Math.abs(x) < 460 && Math.abs(z) < 640) { d = P.terdekat(P.sungai[0], x, z); b = d.x < x - 5 ? "Tenggarong Seberang" : "Tenggarong"; if (x < 150 && tepi(x, z) > -24 && P.tepi(x, z) !== 0 && dalamPulau(x, z)) b = "Tenggarong"; } return b;
    };
    var dalamPulau = P.dalamPulau = function (x, z) { var k = P.kumala, r = false, i, j; for (i = 0, j = k.x.length - 1; i < k.x.length; j = i++) if ((k.z[i] > z) !== (k.z[j] > z) && x < (k.x[j] - k.x[i]) * (z - k.z[i]) / (k.z[j] - k.z[i]) + k.x[i]) r = !r; return r; };
  }

  /* ---- jaringan rute: jalan + feri + perahu, dengan A* ---- */
  function timbunan() { var a = []; return { masuk: function (k, v) { var i = a.length, p; a.push([k, v]); while (i) { p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; } },
    keluar: function () { var r = a[0], x = a.pop(), i = 0, c; if (a.length) { a[0] = x; while ((c = i * 2 + 1) < a.length) { if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; var t = a[c]; a[c] = a[i]; a[i] = t; i = c; } } return r; }, isi: function () { return a.length; } }; }
  function susunGraf(P, data) {
    var RU = P.ruas, ND = P.simpul, SG = P.sungai, K = P.kisi, tepi = P.tepi, G = P.graf = [], S = ND.map(function (n) { return { x: n.x, z: n.z, g: [] }; }), KALI = { trunk: 1, primary: 1, secondary: 1.04, tertiary: 1.12, unclassified: 1.25, residential: 1.25, setapak: 1.6, kampung: 1.6 };
    function sisi(a, b, x, z, moda, biaya, e) { var n = G.length, L = 0, i; for (i = 1; i < x.length; i++) L += Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]); G.push({ a: a, b: b, x: x, z: z, L: L, moda: moda, c: biaya(L), e: e }); S[a].g.push(n); S[b].g.push(n); }
    RU.forEach(function (e) { sisi(e.a, e.b, e.x, e.z, e.jemb === "feri" ? "feri" : "jalan", function (L) { return e.jemb === "feri" ? L * 1.6 + 40 : L * (KALI[e.kelas] || 1.2); }, e); });
    /* jalur air dari dermaga ke alur sungai dicari di kisi supaya tidak pernah naik ke darat */
    function jalurAir(x0, z0, x1, z1) {
      var C = K.C, nx = K.nx, A = Math.round((x0 - K.x0) / C) + Math.round((z0 - K.z0) / C) * nx, B = Math.round((x1 - K.x0) / C) + Math.round((z1 - K.z0) / C) * nx, H = timbunan(), g = {}, dari = {}, q, i, n = 0, D = [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -nx - 1], bx = B % nx, bz = B / nx | 0; g[A] = 0; H.masuk(0, A);
      while (H.isi() && n++ < 9000) { q = H.keluar()[1]; if (q === B) break; for (i = 0; i < 8; i++) { var r = q + D[i], s = K.tepi[r], c; if (s > -2.5 && r !== B) continue; c = g[q] + (i < 4 ? 1 : 1.41) * (1 + 6 / Math.max(2, -s)); if (g[r] == null || c < g[r]) { g[r] = c; dari[r] = q; H.masuk(c + Math.hypot(r % nx - bx, (r / nx | 0) - bz), r); } } }
      var o = { x: [], z: [], w: [] }; if (g[B] == null) return { x: [x0, x1], z: [z0, z1] }; for (q = dari[B]; q != null && q !== A; q = dari[q]) { o.x.unshift(K.x0 + (q % nx) * C); o.z.unshift(K.z0 + (q / nx | 0) * C); }
      for (n = 0; n < 6; n++) for (i = 1; i < o.x.length - 1; i++) { o.x[i] = o.x[i] * .5 + (o.x[i - 1] + o.x[i + 1]) * .25; o.z[i] = o.z[i] * .5 + (o.z[i - 1] + o.z[i + 1]) * .25; }
      o.x.unshift(x0); o.z.unshift(z0); o.x.push(x1); o.z.push(z1); return o;
    }
    var titik = SG.map(function (s) { var o = {}; o[0] = 1; o[s.x.length - 1] = 1; return o; }), no = SG.map(function () { return {}; });
    SG.forEach(function (s) { s.tempel.forEach(function (t) { if (t) titik[t[0]][t[1]] = 1; }); });
    P.dermaga.forEach(function (d) { var m, i, b = 1e9, t; for (m = 0; m < SG.length; m++) { if (d.kait ? SG[m].id !== d.kait : d.sungai !== "kumala" && SG[m].id !== d.sungai || d.sungai === "kumala" && m) continue; if (d.kait) i = 0; else { t = P.terdekat(SG[m], d.x, d.z); i = t.i; } d.m = m; d.i = i; titik[m][i] = 1; } });
    SG.forEach(function (s, m) { /* titik temu dua sungai memakai simpul yang sama */
      s.tempel.forEach(function (t, e) { if (t) no[m][e ? s.x.length - 1 : 0] = no[t[0]][t[1]]; });
      Object.keys(titik[m]).forEach(function (i) { if (no[m][i] == null) { no[m][i] = S.length; S.push({ x: s.x[i], z: s.z[i], g: [] }); } });
      var L = Object.keys(titik[m]).map(Number).sort(function (a, b) { return a - b; }); for (var k = 1; k < L.length; k++) if (no[m][L[k - 1]] !== no[m][L[k]]) sisi(no[m][L[k - 1]], no[m][L[k]], Array.prototype.slice.call(s.x, L[k - 1], L[k] + 1), Array.prototype.slice.call(s.z, L[k - 1], L[k] + 1), "perahu", function (l) { return l * 1.7; });
    });
    P.dermaga.forEach(function (d) { /* sambungkan ujung dermaga di darat dengan alur */
      var b = null, bd = 6, i, s = SG[d.m], o; for (i = 0; i < ND.length; i++) { var r = Math.hypot(ND[i].x - d.x, ND[i].z - d.z); if (r < bd) { bd = r; b = i; } } if (b == null) { b = S.length; S.push({ x: d.x, z: d.z, g: [] }); }
      o = jalurAir(d.x - Math.sin(d.arah) * 0, d.z, s.x[d.i], s.z[d.i]); sisi(b, no[d.m][d.i], o.x, o.z, "perahu", function (l) { return l * 1.7 + 260; });
    });
    function jatuh(x, z, air) { var b = null, bd = 1e18, i, k, g, dx, dz, l, f, ex, ez, d; for (i = 0; i < G.length; i++) { g = G[i]; if ((g.moda === "perahu") !== air) continue; for (k = 0; k < g.x.length - 1; k++) { dx = g.x[k + 1] - g.x[k]; dz = g.z[k + 1] - g.z[k]; l = dx * dx + dz * dz || 1e-9; f = jepit(((x - g.x[k]) * dx + (z - g.z[k]) * dz) / l, 0, 1); ex = x - g.x[k] - dx * f; ez = z - g.z[k] - dz * f; d = ex * ex + ez * ez; if (d < bd) { bd = d; b = { g: i, k: k, x: g.x[k] + dx * f, z: g.z[k] + dz * f, f: f }; } } }
      g = G[b.g]; b.d = Math.sqrt(bd); b.s = 0; for (k = 0; k < b.k; k++) b.s += Math.hypot(g.x[k + 1] - g.x[k], g.z[k + 1] - g.z[k]); b.s += Math.hypot(b.x - g.x[b.k], b.z - g.z[b.k]); return b; }
    function sebagian(g, a, b, o) { /* titik garis g dari jarak-susur a ke b */
      var x = g.x, z = g.z, n = x.length, S = 0, L = [0], i, balik = b < a, lo = Math.min(a, b), hi = Math.max(a, b), r = []; for (i = 1; i < n; i++) { S += Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]); L.push(S); }
      var t = function (s) { var i = 1; while (i < n - 1 && L[i] < s) i++; var f = L[i] > L[i - 1] ? jepit((s - L[i - 1]) / (L[i] - L[i - 1]), 0, 1) : 0; return { x: lerp(x[i - 1], x[i], f), z: lerp(z[i - 1], z[i], f), moda: g.moda }; };
      r.push(t(lo)); for (i = 0; i < n; i++) if (L[i] > lo + .3 && L[i] < hi - .3) r.push({ x: x[i], z: z[i], moda: g.moda }); r.push(t(hi)); if (balik) r.reverse(); r.forEach(function (q) { var k = o[o.length - 1]; if (!k || Math.hypot(k.x - q.x, k.z - q.z) > .25 || k.moda !== q.moda) o.push(q); });
    }
    P.rute = function (x, z, tuju, air) {
      var t = null, tx = tuju.x, tz = tuju.z, A, B, H = timbunan(), g = {}, dari = {}, q, i, e, o = [], jl;
      P.tempat.concat(P.hias).forEach(function (p) { if (!t && Math.hypot(p.x - tx, p.z - tz) < 3) t = p; }); if (t && t.sx != null) { tx = t.sx; tz = t.sz; }
      if (air == null) { jl = P.cariJalan(x, z); air = tepi(x, z) < -1 && !(jl && jl.d < jl.e.hw + 1.5 && jl.e.jemb !== "feri"); }
      A = jatuh(x, z, air); jl = P.cariJalan(tx, tz); B = jatuh(tx, tz, tepi(tx, tz) < -1 && !(jl && jl.d < jl.e.hw + 1.5)); var ga = G[A.g], gb = G[B.g];
      if (A.g === B.g) { sebagian(ga, A.s, B.s, o); return o; }
      var h = function (n) { return Math.hypot(S[n].x - B.x, S[n].z - B.z); }, buka = function (n, c, d) { if (g[n] == null || c < g[n]) { g[n] = c; dari[n] = d; H.masuk(c + h(n), n); } }, AKHIR = S.length; S.push({ x: B.x, z: B.z, g: [] });
      buka(ga.a, A.s / ga.L * ga.c, null); buka(ga.b, (ga.L - A.s) / ga.L * ga.c, null);
      while (H.isi()) { q = H.keluar()[1]; if (q === AKHIR) break; if (q === gb.a) buka(AKHIR, g[q] + B.s / gb.L * gb.c, [q, -1]); if (q === gb.b) buka(AKHIR, g[q] + (gb.L - B.s) / gb.L * gb.c, [q, -1]); for (i = 0; i < S[q].g.length; i++) { e = G[S[q].g[i]]; buka(e.a === q ? e.b : e.a, g[q] + e.c, [q, S[q].g[i]]); } }
      S.pop(); if (g[AKHIR] == null) return []; var R = []; q = dari[AKHIR][0]; var ujung = q; while (dari[q]) { R.unshift([dari[q][1], dari[q][0]]); q = dari[q][0]; }
      sebagian(ga, A.s, q === ga.a && !(ga.a === ga.b) ? 0 : ga.L, o); R.forEach(function (r) { e = G[r[0]]; e.a === r[1] ? sebagian(e, 0, e.L, o) : sebagian(e, e.L, 0, o); }); sebagian(gb, ujung === gb.a ? 0 : gb.L, B.s, o); return o;
    };
  }
  /* =====================================================================
     Bagian 2. Dunia 3D
     ===================================================================== */
  /* Suasana per jam. a/b langit atas/bawah, k1/k2 kabut & semburat matahari, kd tebal kabut, sc/si warna & kuat matahari,
     hs/hb/hi cahaya langit & pantulan tanah, bk siluet bukit, aw awan, air, ny lampu, bt bintang */
  var SUASANA = [
    { j: 0, a: "#071730", b: "#1d4a62", k1: "#143548", k2: "#41718a", kd: .0036, sc: "#a9cdf0", si: 1.05, hs: "#5b8db8", hb: "#35443f", hi: 1.55, bk: "#0b2233", aw: .47, air: "#0c2c38", ny: 2.2, bt: 1 },
    { j: 4.8, a: "#0c2244", b: "#3c5f74", k1: "#2b4a5c", k2: "#7b7f86", kd: .0044, sc: "#a9cdf0", si: .7, hs: "#6b93b4", hb: "#3d4a44", hi: 1.55, bk: "#1a3442", aw: .45, air: "#1c3a40", ny: 2, bt: .7 },
    { j: 5.7, a: "#4f86a8", b: "#f3c9a0", k1: "#c9b9ac", k2: "#ffc48a", kd: .006, sc: "#ffbf8a", si: 1.4, hs: "#b9cbd4", hb: "#6f7458", hi: 1.6, bk: "#4f6f74", aw: .4, air: "#5a6a5c", ny: 1.2, bt: .12 },
    { j: 6.7, a: "#6fa9bd", b: "#e9e0c6", k1: "#d3d9c8", k2: "#ffe2ac", kd: .0058, sc: "#ffe0ac", si: 2.6, hs: "#cfe6e4", hb: "#8a8c5a", hi: 1.95, bk: "#5f8a7c", aw: .37, air: "#66714f", ny: .2, bt: 0 },
    { j: 8.5, a: "#3b93cd", b: "#c4e6ea", k1: "#cfe4dc", k2: "#fff0c6", kd: .0033, sc: "#fff0cc", si: 3.3, hs: "#c2e5f5", hb: "#98a058", hi: 1.9, bk: "#4a8a7a", aw: .4, air: "#847850", ny: 0, bt: 0 },
    { j: 12, a: "#2880c8", b: "#b2ddf0", k1: "#c8e3e4", k2: "#f3f4de", kd: .0027, sc: "#fff7e4", si: 3.5, hs: "#c5e6f7", hb: "#97a052", hi: 1.95, bk: "#4a8a72", aw: .39, air: "#8a7b4f", ny: 0, bt: 0 },
    { j: 15.5, a: "#3a8fc6", b: "#cfe6e4", k1: "#dbe2cc", k2: "#ffe6ac", kd: .0026, sc: "#ffeec6", si: 3.4, hs: "#c8e4f0", hb: "#a09c58", hi: 1.9, bk: "#558a72", aw: .4, air: "#8a7a4d", ny: 0, bt: 0 },
    { j: 17, a: "#3b8ab4", b: "#ffdca6", k1: "#efcf9e", k2: "#ffdc92", kd: .0029, sc: "#ffcd8a", si: 3.3, hs: "#e2dcd2", hb: "#a8854e", hi: 1.85, bk: "#a0765a", aw: .37, air: "#84704a", ny: .12, bt: 0 },
    { j: 17.9, a: "#2c6c94", b: "#ffa866", k1: "#ec9462", k2: "#ffc872", kd: .0035, sc: "#ff9f58", si: 2.5, hs: "#f0bfa2", hb: "#8a6248", hi: 1.7, bk: "#8f5248", aw: .36, air: "#54564a", ny: 1.15, bt: .05 },
    { j: 18.5, a: "#1a3f66", b: "#c77f64", k1: "#74626a", k2: "#e08e5c", kd: .0036, sc: "#e08a62", si: .55, hs: "#8f96a8", hb: "#54504a", hi: 1.45, bk: "#3a3f50", aw: .4, air: "#2e4450", ny: 1.9, bt: .4 },
    { j: 19.4, a: "#0a1e3a", b: "#28546a", k1: "#1b3f52", k2: "#4a7a90", kd: .0036, sc: "#a9cdf0", si: .95, hs: "#5f90ba", hb: "#38463f", hi: 1.55, bk: "#0e2838", aw: .46, air: "#0f303c", ny: 2.2, bt: 1 }
  ];

  function* bangun(api, data) {
    var T = api.THREE, tenang = api.kurangiGerak, P = yield* susunPeta(data), D = {}, buang = [], U = {}, grup = D.grup = new T.Group(), mutu = 0, tamat = false;
    var tepi = P.tepi, cari = P.cariJalan, RU = P.ruas;
    var W = function (h, k) { var c = new T.Color(h); return k ? c.multiplyScalar(k) : c; }, V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); };
    var CT = function (h, k) { var c = W(h, k); c.warna = 1; return c; }; /* warna yang ikut diwarnai per instance */
    var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, "YXZ"), _p = V(), _s = V(), _a = V(), _b = V(), _w = new T.Color(), _w2 = new T.Color();
    grup.name = "dunia";

    /* ---------------- cahaya, tekstur derau, dan shader bersama ---------------- */
    yield;
    var surya = new T.DirectionalLight(0xffffff, 3), langitL = new T.HemisphereLight(0xffffff, 0x888888, 2), kabut = D.kabut = new T.FogExp2(0xffffff, .003);
    surya.castShadow = true; surya.shadow.mapSize.set(1024, 1024); surya.shadow.bias = -.0015; surya.shadow.normalBias = .04; surya.shadow.radius = 2;
    (function (c) { c.left = c.bottom = -44; c.right = c.top = 44; c.near = 1; c.far = 260; })(surya.shadow.camera); grup.add(surya, surya.target, langitL);
    var peta = (function () {
      var n = 128, x = new Uint8Array(n * n * 4), i, j, o; var f = function (i, j, g) { var v = 0, a = .52, p = 4; for (o = 0; o < 5; o++) { v += a * derau(i / n * p + g * p, j / n * p + g * p, p); a *= .5; p *= 2; } return jepit((v - .5) * 1.5 + .5, 0, 1) * 255; };
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) { x[(j * n + i) * 4] = f(i, j, 0); x[(j * n + i) * 4 + 1] = f(i, j, 3); x[(j * n + i) * 4 + 2] = f(i, j, 9); x[(j * n + i) * 4 + 3] = 255; }
      var t = new T.DataTexture(x, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; buang.push(t); return t;
    })();
    ["uA", "uB", "uK1", "uK2", "uBk", "uAir", "uMt"].forEach(function (k) { U[k] = { value: new T.Color() }; }); ["uS", "uSv"].forEach(function (k) { U[k] = { value: V(0, 1, 0) }; });
    ["uT", "uKd", "uTg", "uAw", "uNy", "uBt", "uSi"].forEach(function (k) { U[k] = { value: 0 }; }); U.uN = { value: peta }; (function () { var a = P.petaAir(), t = new T.DataTexture(a.d, a.w, a.h); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; buang.push(t); U.uJA = { value: t }; U.uJB = { value: new T.Vector4(a.x, a.z, 1 / a.sx, 1 / a.sz) }; })();
    var SERAGAM = "uniform vec3 uA,uB,uK1,uK2,uBk,uAir,uMt,uS,uSv; uniform float uT,uKd,uTg,uAw,uNy,uBt,uSi; uniform sampler2D uN,uJA; uniform vec4 uJB;\n" +
      "vec3 warnaAir(vec2 p){ vec2 j=texture2D(uJA,(p-uJB.xy)*uJB.zw).rg; return uAir*mix(mix(vec3(1.16,1.05,1.02),vec3(.5,.86,1.75),j.g),vec3(.22,1.08,3.),j.r); }\n" +
      "vec3 kabut(float m){ return mix(uK1,uK2,pow(max(m,0.),4.)*.9); } vec3 kabutB(float m){ return mix(kabut(m),uBk,.14); } float tebal(float r){ float x=r*uKd; return 1.-exp(-x*x*1.3); }\n";
    var LANGIT = SERAGAM + "float bukit(float a,float s){ return sin(a*5.+s)*.5+sin(a*11.+s*2.3)*.28+sin(a*23.+s*4.1)*.15+sin(a*49.+s)*.06; }\n" +
      "vec3 langit(vec3 d,float rinci){ float m=dot(d,uS); vec3 kb=kabut(m); float h=max(d.y,0.); vec3 c=mix(uB,uA,1.-exp(-h*3.6)); c=mix(kb,c,rinci>.5?smoothstep(0.,.26,h):.62*smoothstep(0.,.6,h));\n" +
      "if(rinci>.5){ vec2 q=d.xz/(h+.16); float n=texture2D(uN,q*.055+uT*.0011).r*.75+texture2D(uN,q*.21-uT*.0018).g*.32; float f=smoothstep(uAw,uAw+.26,n)*smoothstep(.03,.2,h);\n" +
      " c=mix(c,mix(mix(uB,kb,.35)*.93,uMt*.5+kb*.55,smoothstep(uAw+.02,uAw+.42,n)),f*.84*(1.-uBt*.75));\n" +
      " if(uBt>.01){ vec2 g=vec2(atan(d.x,-d.z)*46.,d.y*52.); vec2 i=floor(g); float z=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); c+=uBt*step(.92,z)*smoothstep(.13,0.,length(fract(g)-.5+(z-.965)*9.*vec2(.6,.4)))*(1.-f)*h*2.2*(.7+.3*sin(uT*2.+z*400.)); } }\n" +
      " c+=uMt*uSi*(smoothstep(.9986,.9991,m)*1.1*rinci+pow(max(m,0.),220.)*.4+pow(max(m,0.),18.)*.16);\n" +
      " float a=atan(d.x,-d.z),e=mix(.045,.0016,rinci); for(int i=0;i<3;i++){ float f=float(i),g=uTg*(1.2-.36*f)*(.62+.38*bukit(a,f*2.7+1.)); vec3 k2=mix(kb,uBk,.14),w=mix(kb,uBk,.2+.16*f); w=mix(k2,w,smoothstep(-.15,1.,d.y/g)); c=mix(c,w,smoothstep(-e,e,g-d.y)); } return c; }\n";
    var AKHIR = "\n#include <colorspace_fragment>\n";
    /* Bahan standar: warna vertex; komponen merah negatif = ikut warna instance; nilai > 1,5 = kaca/lampu yang menyala malam hari */
    function bahan(o) {
      o = o || {}; var m = new T.MeshLambertMaterial({ vertexColors: !o.peta, map: o.peta || null, side: o.dua ? T.DoubleSide : T.FrontSide, flatShading: !!o.rata });
      if (o.tempel) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
      m.onBeforeCompile = function (s) {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;" + (o.vKepala || "")).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (o.vIsi || ""));
        if (!o.peta) s.vertexShader = s.vertexShader.replace("#include <color_vertex>", "vec3 wv=color;\n#ifdef USE_INSTANCING_COLOR\nif(wv.r<0.) wv=vec3(-wv.r,wv.gb)*instanceColor;\nif(max(wv.r,max(wv.g,wv.b))>1.5&&fract(sin(dot(floor(instanceMatrix[3].xz)+floor(normal.xz*7.3+.5),vec2(12.98,78.23)))*43758.5)>.72) wv=vec3(.035,.055,.065);\n#else\nwv.r=abs(wv.r);\n#endif\nvColor=wv;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + SERAGAM + (o.fKepala || ""))
          .replace("#include <color_fragment>", "float ny=0.;\n#ifdef USE_COLOR\nvec3 wc=vColor; if(max(wc.r,max(wc.g,wc.b))>1.5){ wc*=.25; ny=1.; wc=mix(vec3(.09,.15,.18),wc,clamp(uNy*.6,0.,1.)); } diffuseColor.rgb*=wc;\n#endif\n" + (o.fIsi || ""))
          .replace("#include <opaque_fragment>", "vec3 vp=-vViewPosition; float jr=length(vp); outgoingLight+=diffuseColor.rgb*(ny*uNy+" + (o.terang || 0).toFixed(2) + ");" + (o.fAkhir || "") + " outgoingLight=mix(outgoingLight,kabutB(dot(vp/jr,uSv)),tebal(jr));\n#include <opaque_fragment>");
      };
      m.customProgramCacheKey = function () { return "jelajah" + JSON.stringify([o.vIsi, o.fIsi, o.terang, o.fAkhir, !!o.peta]); }; buang.push(m); return m;
    }
    function shader(v, f, o) { var m = new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: v, fragmentShader: f }, o || {})); buang.push(m); return m; }

    /* ---------------- perakit bentuk ---------------- */
    yield;
    function Rakit() { this.p = []; this.n = []; this.c = []; }
    Rakit.prototype = {
      titik: function (x, y, z, n, w) { this.p.push(x, y, z); this.n.push(n.x, n.y, n.z); this.c.push(w.warna ? -Math.max(w.r, .002) : w.r, w.g, w.b); },
      geo: function (g, w, mulus) {
        var a = g.index ? g.toNonIndexed() : g, i, c; if (!mulus) a.computeVertexNormals(); var p = a.attributes.position.array, n = a.attributes.normal.array;
        for (i = 0; i < p.length; i += 3) { c = typeof w === "function" ? w(p[i], p[i + 1], p[i + 2]) : w; this.titik(p[i], p[i + 1], p[i + 2], { x: n[i], y: n[i + 1], z: n[i + 2] }, c); }
        g.dispose(); if (a !== g) a.dispose(); return this;
      },
      /* kotak tanpa alas (10 segitiga); lancip = puncaknya menyempit */
      kotak: function (w, l, t, p, x, y, z, rx, ry, rz, lancip, alas) {
        _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(1, 1, 1)); var k = lancip == null ? 1 : lancip, s = this, v = [];
        for (var i = 0; i < 8; i++) { var at = i & 2 ? 1 : 0; v.push(V((i & 1 ? .5 : -.5) * l * (at ? k : 1), at ? t / 2 : -t / 2, (i & 4 ? .5 : -.5) * p * (at ? k : 1)).applyMatrix4(_m)); }
        [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2]].concat(alas ? [[0, 1, 5, 4]] : []).forEach(function (f) { s.segi4(v[f[0]], v[f[1]], v[f[2]], v[f[3]], w); }); return this;
      },
      segi4: function (a, b, c, d, w) { var n = _a.subVectors(b, a).cross(_b.subVectors(d, a)).normalize().clone(), s = this; [a, b, c, a, c, d].forEach(function (q) { s.titik(q.x, q.y, q.z, n, w); }); return this; },
      batang: function (w, x1, y1, z1, x2, y2, z2, r1, r2, n) {
        _a.set(x2 - x1, y2 - y1, z2 - z1); var t = _a.length(), g = new T.CylinderGeometry(r2 == null ? r1 : r2, r1, t, n || 5, 1, true);
        g.applyMatrix4(_m.compose(_p.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), _q.setFromUnitVectors(_b.set(0, 1, 0), _a.normalize()), _s.set(1, 1, 1))); return this.geo(g, w, true);
      },
      balok: function (w, a, b, l, t) { /* balok dari titik a ke b, tetap tegak */
        var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, p = Math.sqrt(dx * dx + dy * dy + dz * dz); return this.kotak(w, l, t || l, p, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, -Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 1, 1);
      },
      kembar: function (f) { f(-1); f(1); return this; },
      bola: function (w, x, y, z, sx, sy, sz, n) { var g = new T.SphereGeometry(1, n || 8, Math.max(3, (n || 8) - 3)); g.applyMatrix4(_m.makeScale(sx, sy, sz).setPosition(x, y, z)); return this.geo(g, w, true); },
      gumpal: function (w, x, y, z, r, pipih, det, b) {
        var g = det < 0 ? new T.OctahedronGeometry(r, 0).rotateZ(.785).rotateX(.955 + (b || 0) * .3) : new T.IcosahedronGeometry(r, det || 0), a = g.attributes.position.array;
        for (var i = 0; i < a.length; i += 3) { var f = .8 + .4 * cacah(Math.round(a[i] * 9) + (b || 0), Math.round(a[i + 1] * 9 + a[i + 2] * 31)); a[i] = a[i] * f + x; a[i + 1] = a[i + 1] * f * (pipih || 1) + y; a[i + 2] = a[i + 2] * f + z; }
        return this.geo(g, w);
      },
      sisi: function (w, t, lebar, bul, x) { /* siluet samping [z,y] yang ditebalkan ke arah x */
        var s = new T.Shape(), g; t.forEach(function (q, i) { i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]); }); g = new T.ExtrudeGeometry(s, { depth: lebar - 2 * (bul || 0), bevelEnabled: !!bul, bevelSize: bul, bevelThickness: bul, bevelSegments: 1 });
        g.applyMatrix4(_m.set(0, 0, -1, lebar / 2 - (bul || 0) + (x || 0), 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); return this.geo(g, w);
      },
      seg: function (a, b, c, w1, w2, w3, atas) { var n = _a.subVectors(b, a).cross(_b.subVectors(c, a)).normalize().clone(), k; if (n.y < 0) { n.negate(); k = b; b = c; c = k; k = w2; w2 = w3; w3 = k; } n.y += atas || 0; n.normalize(); this.titik(a.x, a.y, a.z, n, w1); this.titik(b.x, b.y, b.z, n, w2); this.titik(c.x, c.y, c.z, n, w3); return this; },
      jadi: function () { var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); buang.push(g); return g; }
    };
    var HITAM = W("#24262b"), KARET = W("#1b1c1f"), KROM = W("#b9bec4"), KREM = W("#f1e6cf"), KAYU = W("#7d5637"), KAYU2 = W("#a97c50"), BETON = W("#a9a69c"), KUNING = W("#f0b52c"), MERAH = W("#c2372b"), PUTIH = W("#f4f0e4"), KACA = W("#2c444f"), LAMPU = W("#ffd37a", 4), REM = W("#ff3a22", 4), KULIT = W("#b97b52");
    var gradasi = function (w1, w2, y1, y2, warna) { w1 = W(w1); w2 = W(w2); return function (x, y) { var c = w1.clone().lerp(w2, jepit((y - y1) / (y2 - y1), 0, 1)); c.warna = warna; return c; }; };

    /* ---------------- tumbuhan ---------------- */
    yield;
    function palem(o) {
      var r = new Rakit(), rn = acak(o.b), n = o.pelepah, sg = o.ruas, i, j, W1 = W(o.w1), W2 = W(o.w2), x = 0, tr = o.ringan ? 1 : o.tr || 2, atas;
      if (o.t > .5) for (i = 0; i < tr; i++) { var l1 = o.lengkung * Math.pow(i / tr, 2), l2 = o.lengkung * Math.pow((i + 1) / tr, 2); r.batang(W(i % 2 ? o.bt2 : o.bt), l1, o.t * i / tr - (i ? 0 : .6), 0, l2, o.t * (i + 1) / tr, 0, lerp(o.r, o.r * .7, i / tr), lerp(o.r, o.r * .7, (i + 1) / tr), o.ringan ? 3 : 5); x = l2; }
      atas = V(x, o.t, 0);
      for (i = 0; i < n; i++) {
        var az = i * 2.39996 + rn() * .3, u = i / n, naik = lerp(o.naik, o.turun, u) + rn() * .12, L = o.l * (.86 + rn() * .24), ca = Math.cos(az), sa = Math.sin(az), pt = (rn() - .5) * .5;
        var ttk = function (t) { return V(atas.x + ca * L * t, atas.y + .1 + L * (naik * t - (o.kulai + u * .25) * t * t), atas.z + sa * L * t); };
        for (j = 0; j < sg; j++) {
          var A1 = ttk(j / sg), B1 = ttk(Math.min(1, (j + 1.45) / sg)), M1 = ttk((j + .95) / sg), lb = o.daun * Math.sin(Math.PI * jepit((j + .9) / (sg + .5), 0, 1)), g1 = W1.clone().lerp(W2, .25 + .75 * j / sg).multiplyScalar(1 - .3 * u), g2 = g1.clone().multiplyScalar(1.25), g0 = g1.clone().multiplyScalar(.72); g0.warna = g1.warna = g2.warna = 1;
          for (var k = -1; k < 2; k += 2) r.seg(A1, B1, V(M1.x - sa * lb * k + ca * lb * .35, M1.y - lb * (.42 + k * pt), M1.z + ca * lb * k + sa * lb * .35), g0, g1, g2, 1.1);
        }
      }
      if (o.buah && !o.ringan) for (i = 0; i < 3; i++) r.gumpal(W(i % 2 ? "#d0561c" : "#8a2f1a"), atas.x + Math.cos(i * 2.1) * o.r * 1.1, atas.y - .35, Math.sin(i * 2.1) * o.r * 1.1, .38, 1, -1, i);
      return r.jadi();
    }
    var ringan = function (o, n, d) { return Object.assign({}, o, { pelepah: n, ruas: 1, ringan: 1, daun: o.daun * (d || 1.5) }); };
    var sawitO = { b: 3, t: 4.4, r: .42, l: 4.5, daun: 1.3, pelepah: 11, ruas: 4, naik: 1.02, turun: .12, kulai: .92, lengkung: .1, buah: 1, w1: "#33691f", w2: "#7fa63a", bt: "#6b5236", bt2: "#82663f" };
    var kelapaO = { b: 8, t: 8.8, tr: 3, r: .24, l: 3.6, daun: .85, pelepah: 10, ruas: 4, naik: .72, turun: -.2, kulai: .95, lengkung: 1.7, w1: "#3f7a2a", w2: "#9dba4c", bt: "#9a7f5c", bt2: "#866b4a" };
    var nipahO = { b: 5, t: .1, r: .1, l: 4.6, daun: .7, pelepah: 9, ruas: 3, naik: 1.7, turun: .8, kulai: .95, lengkung: 0, w1: "#3f6b2b", w2: "#98a848", bt: "#6b5236", bt2: "#6b5236" };
    var pisangO = { b: 12, t: 1.7, r: .17, l: 2, daun: .6, pelepah: 7, ruas: 2, naik: 1.35, turun: .5, kulai: 1.1, lengkung: .1, w1: "#4f8f2c", w2: "#a4c74a", bt: "#8b9a4a", bt2: "#7d8a40" };
    Rakit.prototype.tajuk = function (w, x, y, z, r, h, b) { /* tajuk bundar hemat: dua cincin segi lima dan puncak tumpul, 15 segitiga */
      var a = [], c = [], i, j, s = this, f = typeof w === "function" ? w : function () { return w; }, u = V(x, y + h * .5, z); for (i = 0; i < 5; i++) { var t = i * 1.2566 + b, k = .86 + .28 * cacah(i, b * 10 | 0); a.push(V(x + Math.cos(t) * r * .8 * k, y - h * .5, z + Math.sin(t) * r * .8 * k)); c.push(V(x + Math.cos(t + .5) * r * .98 * k, y + h * .12 * k, z + Math.sin(t + .5) * r * .98 * k)); }
      var g = function (p, q, u) { var n = _a.subVectors(q, p).cross(_b.subVectors(u, p)).normalize().clone(); [p, q, u].forEach(function (v) { s.titik(v.x, v.y, v.z, n, f(v.x, v.y, v.z)); }); }; for (i = 0; i < 5; i++) { j = (i + 1) % 5; g(a[i], c[i], a[j]); g(a[j], c[i], c[j]); g(c[i], u, c[j]); } return this;
    };
    var DAUN1 = gradasi("#2b5a33", "#7aa54a", 5, 11.5, 1), DAUN2 = gradasi("#31602f", "#86ac4c", 4, 9, 1), kayuP = W("#6d5a45");
    var hutanD = new Rakit().batang(kayuP, 0, -.8, 0, .3, 7.8, 0, .36, .2).batang(kayuP, .2, 5, 0, 2.1, 7.4, .6, .13, .07, 3).gumpal(DAUN1, .3, 9.4, 0, 3.1, .62, 0, 1).gumpal(DAUN1, 2.4, 7.9, .7, 2, .6, 0, 2).gumpal(DAUN1, -2.1, 8.2, -.8, 2.2, .58, 0, 3).jadi();
    var hutanR = new Rakit().batang(kayuP, 0, -.8, 0, .2, 7.6, 0, .36, .26, 3).tajuk(DAUN1, .4, 9, .2, 3.5, 3.4, 1).gumpal(DAUN1, -1.7, 7.7, -.6, 2.5, .55, -1, 3).jadi();
    var hutanJ = new Rakit().tajuk(gradasi("#2b5a33", "#74a14a", 1.5, 9.5, 1), 0, 5.2, 0, 4.7, 5.8, 2).jadi();
    var karetG = new Rakit().batang(W("#8f8672"), 0, -.6, 0, .1, 5.4, 0, .2, .14, 4).gumpal(DAUN2, 0, 7.2, 0, 2, 1.15, 0, 7).jadi(), karetR = new Rakit().batang(W("#8f8672"), 0, -.6, 0, .1, 5.4, 0, .2, .14, 3).tajuk(DAUN2, 0, 7, 0, 2.2, 4.4, 3).jadi();
    var semakG = new Rakit().gumpal(gradasi("#35682f", "#94b752", 0, 1.1, 1), 0, .4, 0, .95, .75, 0, 4).gumpal(gradasi("#35682f", "#a8c45c", 0, .9, 1), .85, .28, .3, .62, .8, -1, 5).jadi();
    var rumputG = (function () { var r = new Rakit(), rn = acak(4), a = CT("#6d9a40"), b = CT("#cbd873"); for (var i = 0; i < 8; i++) { var z = rn() * 6.28, x = Math.cos(z) * rn() * .45, y = Math.sin(z) * rn() * .45, h = .35 + rn() * .5; r.seg(V(x - .07, 0, y), V(x + .07, 0, y), V(x + (rn() - .5) * .4, h, y + (rn() - .5) * .4), a, a, b, 1.5); } return r.jadi(); })();
    var ecengG = (function () { /* eceng gondok: rumpun daun kecil yang rapat dan setangkai bunga ungu */
      var r = new Rakit(), i, a = CT("#4d8f3c"), b = CT("#9ccc62"), c0 = CT("#3a7434"); for (i = 0; i < 13; i++) { var t = i * 2.39996, d = .1 + .66 * Math.sqrt(i / 13), c = Math.cos(t), s = Math.sin(t), l = .3 + .08 * cacah(i, 3), y = .1 + .1 * cacah(i, 8); r.seg(V(c * (d - l * .5), .03, s * (d - l * .5)), V(c * (d + l * .5) - s * l * .55, y, s * (d + l * .5) + c * l * .55), V(c * (d + l * .5) + s * l * .55, y, s * (d + l * .5) - c * l * .55), c0, i % 2 ? a : b, b, 2.2); }
      return r.gumpal(W("#b08fd6"), .08, .32, .05, .08, 1.9, -1, 1).jadi(); })();

    /* ---------------- bangunan ---------------- */
    yield;
    function rumahP(det) { /* rumah panggung kayu: dinding ikut warna instance, menghadap +z */
      var r = new Rakit(), w = CT("#ffffff"), w2 = CT("#ffffff", .8), a = W("#8f4a34"), a2 = W("#6d3a2b"), t = 1.7, i;
      (det ? [[-2.3, -1.8], [2.3, -1.8], [-2.3, 3], [2.3, 3], [0, -1.8], [-2.3, .6], [2.3, .6]] : [[-2.3, 3], [2.3, 2.6]]).forEach(function (q) { r.batang(KAYU, q[0], -3.6, q[1], q[0], t, q[1], .13, .13, 3); });
      r.kotak(KAYU2, 5.4, .2, 5.6, 0, t + .1, .55, 0, 0, 0, 1, 1).kotak(w, 4.8, 2.3, 3.8, 0, t + 1.35, 0);
      if (!det) { r.segi4(V(-1.9, t + 1, 1.92), V(1.9, t + 1, 1.92), V(1.9, t + 1.9, 1.92), V(-1.9, t + 1.9, 1.92), LAMPU); return r.kembar(function (k) { r.segi4(V(-3 * k, t + 4.2, 0), V(-3 * k, t + 2.3, k * 2.6), V(3 * k, t + 2.3, k * 2.6), V(3 * k, t + 4.2, 0), k > 0 ? a : a2); r.seg(V(k * 2.4, t + 2.4, -1.9), V(k * 2.4, t + 2.4, 1.9), V(k * 2.4, t + 4, 0), w2, w2, w2); }).jadi(); }
      r.kotak(w2, 4.86, .5, 3.86, 0, t + .45, 0); [-1.45, 1.45].forEach(function (x) { r.kotak(PUTIH, 1.12, 1.12, .08, x, t + 1.5, 1.92).kotak(LAMPU, .92, .92, .1, x, t + 1.5, 1.93); });
      r.kotak(KAYU, .9, 1.8, .1, 0, t + 1.1, 1.93).kotak(LAMPU, .1, .9, .9, 2.4, t + 1.5, 0).kotak(LAMPU, .1, .9, .9, -2.4, t + 1.5, 0);
      r.sisi(a, [[-2.6, t + 2.4], [0, t + 4.3], [2.6, t + 2.4], [2.4, t + 2.35], [0, t + 4.05], [-2.4, t + 2.35]], 6).sisi(w2, [[-1.9, t + 2.45], [0, t + 4], [1.9, t + 2.45]], 4.7).kotak(a2, 6, .1, 1.7, 0, t + 2.42, 2.95, .3, 0, 0, 1, 1);
      r.kotak(KAYU2, 5.3, .08, .1, 0, t + .85, 3.3).kotak(KAYU2, 5.3, .08, .1, 0, t + .5, 3.3); for (i = 0; i < 4; i++) r.kotak(KAYU, 1, .09, .4, 1.6, t - i * .45, 3.55 + i * .4); return r.jadi();
    }
    function rumahB(det) { /* rumah beton sederhana beratap limas */
      var r = new Rakit(), w = CT("#ffffff"), a = W("#a4502f"), y = 2.9, h = 1.7, p = [V(-3.5, y, 3), V(3.5, y, 3), V(3.5, y, -3), V(-3.5, y, -3)], u = V(-1, y + h, 0), v = V(1, y + h, 0), b = W("#8a4028"), i;
      r.kotak(w, 6, 4, 5, 0, .95, 0).segi4(p[0], p[1], v, u, a).segi4(p[2], p[3], u, v, b).seg(p[1], p[2], v, a, a, a).seg(p[3], p[0], u, a, a, a); if (!det) { r.segi4(V(-2.3, 1, 2.52), V(2.3, 1, 2.52), V(2.3, 2, 2.52), V(-2.3, 2, 2.52), LAMPU); return r.jadi(); }
      r.kotak(CT("#ffffff", .7), 6.06, .5, 5.06, 0, .3, 0).kotak(PUTIH, 1.7, 1.2, .08, -1.6, 1.6, 2.52).kotak(LAMPU, 1.5, 1, .1, -1.6, 1.6, 2.53).kotak(KAYU, 1, 2, .1, .5, 1.05, 2.52).kotak(LAMPU, .9, .9, .1, 2.1, 1.6, 2.53).kotak(LAMPU, .1, .9, 1.1, 3.02, 1.6, 0).kotak(LAMPU, .1, .9, 1.1, -3.02, 1.6, 0);
      r.kotak(b, 3, .1, 1.7, .9, 2.6, 3.2, .12, 0, 0, 1, 1); r.kembar(function (k) { r.batang(PUTIH, .9 + k * 1.3, 0, 3.9, .9 + k * 1.3, 2.5, 3.9, .07, .07, 4); }); return r.kotak(BETON, 7, .16, 6, 0, .08, .4).jadi();
    }
    function ruko(det) { /* ruko dua setengah lantai dengan kanopi */
      var r = new Rakit(), w = CT("#ffffff"), i; r.kotak(w, 5.6, 8, 7, 0, 3, 0); [[4.3, 5.5], [1, 2.3]].forEach(function (y) { r.segi4(V(2.2, y[0], -3.52), V(-2.2, y[0], -3.52), V(-2.2, y[1], -3.52), V(2.2, y[1], -3.52), LAMPU); }); r.segi4(V(-2.4, 4.1, 3.52), V(2.4, 4.1, 3.52), V(2.4, 5.6, 3.52), V(-2.4, 5.6, 3.52), LAMPU).segi4(V(-2.4, .4, 3.52), V(2.4, .4, 3.52), V(2.4, 2.4, 3.52), V(-2.4, 2.4, 3.52), LAMPU).kotak(CT("#e9d9c4"), 5.8, .9, .3, 0, 3.15, 3.6);
      if (!det) return r.jadi(); r.kotak(CT("#ffffff", .72), 5.8, .5, 7.2, 0, 6.9, 0).kotak(W("#b8452f"), 5.7, .1, 2, 0, 2.62, 4.4, .16, 0, 0, 1, 1).kotak(BETON, 5.8, .22, 1.6, 0, .11, 4.2); for (i = -1; i < 2; i++) r.kotak(w, .3, 2.1, .12, i * 1.2, 4.85, 3.56); r.kotak(PUTIH, 5, .1, .16, 0, 3.98, 3.56);
      return r.batang(BETON, 1.6, 7.2, -1.6, 1.6, 8.6, -1.6, .8, .8, 7).kotak(W("#d47b2a"), 1.1, .4, .1, -1.5, 3.2, 3.78).jadi();
    }
    function kantorCamat() { /* kantor kecamatan: pendopo beratap limas, tiang bendera, papan nama di halaman */
      var r = new Rakit(), a = W("#9c4a2c"), b = W("#84402a"), kr = W("#f3e8cd"), hj = W("#1f6b52"), y = 3.3, i, atap = function (l, p, y0, t, z) { var q = [V(-l / 2, y0, z + p / 2), V(l / 2, y0, z + p / 2), V(l / 2, y0, z - p / 2), V(-l / 2, y0, z - p / 2)], m = Math.max(.2, (l - p) / 2), u = V(-m, y0 + t, z), v = V(m, y0 + t, z); r.segi4(q[0], q[1], v, u, a).segi4(q[2], q[3], u, v, b).seg(q[1], q[2], v, b, b, b).seg(q[3], q[0], u, b, b, b); };
      r.kotak(BETON, 13, .5, 11.4, 0, .05, 0).kotak(kr, 11, 3.2, 5.4, 0, 1.8, -2.1).kotak(hj, 11.1, .5, 5.5, 0, .5, -2.1); atap(12.8, 7.4, y, 2.3, -2.1); atap(6.4, 5.4, y + .1, 1.7, 2.6); r.kotak(W("#efe0bb"), 6.4, .3, 5.4, 0, y - .05, 2.6);
      r.kembar(function (k) { [.5, 4.9].forEach(function (z) { r.kotak(PUTIH, .32, 3, .32, k * 2.8, 1.8, z).kotak(hj, .42, .5, .42, k * 2.8, .55, z); }); r.kotak(PUTIH, 1.9, 1.5, .08, k * 4.2, 2, .62).kotak(LAMPU, 1.7, 1.3, .1, k * 4.2, 2, .63).kotak(LAMPU, .1, 1.3, 2.4, k * 5.52, 2, -2.1); }); r.kotak(KAYU, 1.8, 2.3, .1, 0, 1.45, .64).kotak(LAMPU, 5, .5, .1, 0, 2.95, .63).kotak(KUNING, 6.5, .12, .1, 0, y - .22, 5.32);
      r.batang(W("#e6e3da"), 5.4, .2, 5, 5.4, 7.6, 5, .07, .05, 4).segi4(V(5.4, 7.5, 5), V(5.4, 6.95, 5), V(7.1, 6.9, 5.2), V(7.1, 7.45, 5.2), MERAH).segi4(V(5.4, 6.95, 5), V(5.4, 6.4, 5), V(7.1, 6.35, 5.2), V(7.1, 6.9, 5.2), PUTIH).segi4(V(7.1, 7.45, 5.2), V(7.1, 6.9, 5.2), V(5.4, 6.95, 5), V(5.4, 7.5, 5), MERAH).segi4(V(7.1, 6.9, 5.2), V(7.1, 6.35, 5.2), V(5.4, 6.4, 5), V(5.4, 6.95, 5), PUTIH);
      r.kotak(hj, 4.9, 1.5, .16, -4, 1.35, 5.3, 0, 0, 0, 1, 1).kembar(function (k) { r.kotak(hj, .2, 1.4, .2, -4 + k * 2.2, .6, 5.3); }); return r.jadi();
    }
    function langgar() { var r = new Rakit(), h = W("#2f8f6a"); r.kotak(PUTIH, 7, 4.4, 7, 0, 1.4, 0).kotak(h, 7.4, .4, 7.4, 0, 3.7, 0).kotak(h, 6, 1.5, 6, 0, 4.6, 0, 0, 0, 0, .5).bola(W("#d9b23a"), 0, 6, 0, 1.3, 1.5, 1.3, 8).batang(KUNING, 0, 7.3, 0, 0, 8.6, 0, .08, .02, 4).kotak(LAMPU, 1.2, 1.9, .1, -2.1, 1.9, 3.52).kotak(LAMPU, 1.2, 1.9, .1, 2.1, 1.9, 3.52).kotak(KAYU, 1.4, 2.4, .1, 0, 1.3, 3.53);
      return r.kotak(PUTIH, 1.3, 9, 1.3, 4.8, 4, 2.6, 0, 0, 0, .8).kotak(LAMPU, 1.2, .9, 1.2, 4.8, 8.9, 2.6).bola(h, 4.8, 9.6, 2.6, .75, .9, .75, 6).jadi(); }
    function warung() { var r = new Rakit(), i; r.kotak(CT("#ffffff"), 4, 2.3, 2.4, 0, 1.2, -.6).kotak(LAMPU, 3.2, 1, .1, 0, 1.55, .62).kotak(KAYU2, 3.6, .9, .5, 0, .45, .9); for (i = 0; i < 8; i++) r.kotak(i % 2 ? W("#d9452f") : KREM, .56, .06, 1.7, -1.96 + i * .56, 2.45, 1.05, .28); return r.kotak(W("#a8492f"), 4.5, .14, 3, 0, 2.62, -.6, -.08).kembar(function (k) { r.batang(KAYU, k * 2.1, 0, 1.7, k * 2.1, 2.3, 1.7, .05, .05, 4); }).jadi(); }
    function lanting() { /* rumah apung dengan keramba ikan */
      var r = new Rakit(), a = W("#6f7f86"), i; r.kotak(KAYU, 9, .5, 6, 0, .15, 0).kotak(CT("#ffffff"), 4.6, 2.2, 3.4, -1.6, 1.5, -.6).kotak(LAMPU, 1, .9, .1, -2.5, 1.7, 1.12).kotak(KAYU2, .9, 1.7, .1, -1, 1.2, 1.12); r.kembar(function (k) { r.segi4(V(-1.6 - 2.9 * k, 3.9, -.6), V(-1.6 - 2.9 * k, 2.5, -.6 + k * 2.3), V(-1.6 + 2.9 * k, 2.5, -.6 + k * 2.3), V(-1.6 + 2.9 * k, 3.9, -.6), a); });
      for (i = 0; i < 3; i++) r.kotak(KAYU2, .2, .3, 6, 5.4 + i * 1.9, .1, 0).kotak(KAYU2, 4, .3, .2, 7.2, .1, -3 + i * 3); return r.batang(KAYU, 2.4, 0, 1.8, 2.4, 2.2, 1.8, .05, .05, 3).kotak(W("#e8d9b8"), 1.8, 1, .04, 2.6, 1.5, 1.8).jadi();
    }
    function perahu() { var r = new Rakit(); r.sisi(CT("#ffffff"), [[-3.9, .85], [-3.1, .32], [-2, .02], [2.6, .02], [3, .5], [-2.6, .5]], 1, .12).sisi(W("#e0803a"), [[-3.95, .9], [-2.6, .52], [3.05, .52], [3.05, .62], [-2.6, .64], [-3.98, .98]], 1.12); [-.8, .4, 1.6].forEach(function (z) { r.kotak(KAYU2, .8, .06, .3, 0, .62, z); }); return r.jadi(); }
    function klotokG() { /* klotok penumpang yang lalu-lalang; haluan ke +z */
      var r = new Rakit(), b = CT("#ffffff"); r.sisi(b, [[5.2, 1.7], [4.2, .5], [2.8, -.3], [-3.8, -.3], [-4.4, .9], [3, .9]], 1.9, .25).kotak(KAYU2, 2, .12, 7, 0, .92, -.4).kotak(PUTIH, 1.9, 1.1, 4.6, 0, 1.5, -1).kotak(LAMPU, 1.96, .5, 3.8, 0, 1.6, -1).kotak(W("#2f7d74"), 2.3, .14, 5.4, 0, 2.15, -1).kotak(W("#d9a53a"), 1.2, .5, 1.1, 0, 2.45, 1);
      return r.batang(HITAM, 0, 2.2, -2.6, 0, 3.1, -2.8, .1, .1, 4).bola(W("#33507a"), 0, 1.5, 2.2, .22, .4, .2, 6).bola(KULIT, 0, 2, 2.2, .14, .16, .14, 6).kotak(W("#e8d08a"), .5, .1, .5, 0, 2.18, 2.2).jadi();
    }
    function tongkang() { /* ponton batu bara dengan kapal tunda di depannya */
      var r = new Rakit(), h = W("#3a3a3c"), i; r.kotak(W("#7a3b2c"), 11, 2.6, 40, 0, .3, -8).kotak(W("#8f8a80"), 11.2, .5, 40.2, 0, 1.7, -8); for (i = 0; i < 4; i++) r.gumpal(h, 0, 2.2, -22 + i * 9.4, 5.6, .62, 0, i);
      r.sisi(W("#2f6a86"), [[25, 2.4], [23, .2], [17, -.2], [16, 1.6], [22, 1.6]], 4, .3).kotak(PUTIH, 3, 1.8, 3.4, 0, 2.7, 18.6).kotak(PUTIH, 2.4, 1.4, 2, 0, 4.2, 18.8).kotak(LAMPU, 2.5, .6, 2.1, 0, 4.4, 18.8).batang(MERAH, 0, 3.6, 17.2, 0, 6, 17, .35, .3, 6).kotak(LAMPU, .3, .3, .3, 0, 6.2, 19);
      return r.balok(HITAM, V(-1.6, 2, 16), V(-4, 1.8, 12), .1).balok(HITAM, V(1.6, 2, 16), V(4, 1.8, 12), .1).jadi();
    }
    function roda(r, zs, x, rr) { zs.forEach(function (z) { r.kembar(function (k) { r.batang(KARET, k * (x - .14), rr, z, k * (x + .1), rr, z, rr, rr, 7); r.kotak(KROM, .04, rr * .9, rr * .9, k * (x + .1), rr, z); }); }); return r; }
    function mobil() { var r = roda(new Rakit(), [-1.35, 1.35], .76, .34), p = CT("#ffffff"); r.sisi(p, [[2.15, .36], [2.2, .72], [1.95, .9], [1.05, 1.04], [-2, 1.08], [-2.18, .95], [-2.2, .4], [-1.9, .28], [1.9, .28]], 1.72, .06).sisi(KACA, [[1.15, 1.02], [.45, 1.58], [-1.7, 1.6], [-2.02, 1.06]], 1.52, .05).kotak(p, 1.4, .1, 2, 0, 1.66, -.6); return r.kembar(function (k) { r.kotak(REM, .24, .2, .08, k * .7, .92, -2.17).kotak(LAMPU, .34, .16, .1, k * .62, .78, 2.15); }).jadi(); }
    function angkot() { var r = roda(new Rakit(), [-1.35, 1.4], .76, .33), p = CT("#ffffff"); r.sisi(p, [[2.15, .32], [2.2, .95], [1.75, 1.85], [-2.05, 1.9], [-2.18, 1.7], [-2.18, .32]], 1.7, .07).sisi(W("#f0c23a"), [[2.2, .72], [2.17, .92], [-2.2, .92], [-2.2, .72]], 1.72).kotak(KACA, 1.45, .58, .08, 0, 1.4, 1.98, -.45); r.kembar(function (k) { [-1.1, 0, 1.1].forEach(function (z) { r.kotak(KACA, .05, .48, .9, k * .85, 1.42, z); }); r.kotak(REM, .16, .3, .06, k * .74, .95, -2.2).kotak(LAMPU, .28, .2, .08, k * .6, .62, 2.18); }); return r.kotak(W("#b9793f"), .6, .36, .7, -.25, 2.12, 0).jadi(); }
    function truk() { var r = roda(new Rakit(), [-1.9, 2], .98, .48), p = CT("#ffffff"), i, rn = acak(5); r.kotak(HITAM, 1.6, .28, 6.2, 0, .72, -.1).kotak(p, 2.2, 1.6, 1.6, 0, 1.7, 2.45, 0, 0, 0, .92).kotak(KACA, 1.95, .7, .1, 0, 2.05, 3.24, .08).kotak(KAYU, 2.4, .16, 4.7, 0, .98, -.95, 0, 0, 0, 1, 1); r.kembar(function (k) { r.kotak(KAYU2, .1, 1.1, 4.7, k * 1.18, 1.6, -.95); }).kotak(KAYU, 2.4, 1.1, .1, 0, 1.6, 1.4).kotak(KAYU, 2.4, 1.1, .1, 0, 1.6, -3.3); for (i = 0; i < 9; i++) r.gumpal(W(["#c2521f", "#8a2e18", "#e07a2a"][i % 3]), -.7 + (i % 3) * .7, 2.2 + rn() * .4, -2.6 + (i / 3 | 0) * 1.5, .7, .9, -1, i); return r.kembar(function (k) { r.kotak(REM, .3, .16, .06, k * .9, .95, -3.38).kotak(LAMPU, .32, .24, .08, k * .82, 1.12, 3.27); }).jadi(); }
    function sepedaMotor() { var r = new Rakit(), p = CT("#ffffff"), j = CT("#ffffff", .75); r.kembar(function (k) { r.batang(KARET, -.06, .31, k * .66, .06, .31, k * .66, .31, .31, 8).batang(W("#39414f"), k * .12, .82, -.1, k * .2, .4, .22, .1, .08, 5).batang(j, k * .2, 1.32, 0, k * .3, 1.05, .45, .07, .05, 4); }); r.sisi(p, [[.5, .5], [.62, 1], [.45, 1.02], [.2, .62], [-.3, .66], [-.95, .86], [-.8, .56], [-.2, .4]], .26, .03).kotak(HITAM, .7, .05, .06, 0, 1.05, .46).kotak(LAMPU, .18, .14, .06, 0, .92, .62).kotak(REM, .2, .08, .05, 0, .8, -.92); return r.batang(j, 0, .8, -.15, 0, 1.4, 0, .17, .2, 7).bola(PUTIH, 0, 1.62, .06, .17, .18, .19, 7).kotak(HITAM, .24, .1, .06, 0, 1.62, .22).jadi(); }

    /* ---------------- kolam instance dan tingkat rincian ---------------- */
    yield;
    var KL = {}, bSudut = bahan(), bDaun = bahan({ dua: true, vIsi: "\n#ifdef USE_INSTANCING\ntransformed.xz+=vec2(sin(uT*1.5+instanceMatrix[3].x*.7),cos(uT*1.2+instanceMatrix[3].z*.7))*position.y*position.y*" + (tenang ? ".0006" : ".002") + ";\n#endif\n" });
    var bApung = bahan({ vIsi: "\n#ifdef USE_INSTANCING\ntransformed.y+=sin(uT*1.3+instanceMatrix[3].x)*.06;\n#endif\n" });
    function kolam(n, geo, mat, cap, bayang) {
      var m = new T.InstancedMesh(geo, mat, cap); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor.setUsage(T.DynamicDrawUsage);
      m.frustumCulled = false; m.castShadow = !!bayang; m.count = 0; m.visible = false; m.name = n; KL[n] = m; m.cap = cap; grup.add(m); buang.push(m); return m;
    }
    var bRumput = bahan({ dua: true }), lampuG = new Rakit().batang(W("#6f7a80"), 0, -.5, 0, 0, 6.6, 0, .11, .07, 4).batang(W("#6f7a80"), 0, 6.5, 0, 0, 7, 2.2, .06, .05, 3).kotak(LAMPU, .3, .12, .8, 0, 6.95, 2.3, 0, 0, 0, 1, 1).jadi();
    kolam("hutanD", hutanD, bDaun, 260, 1); kolam("hutanR", hutanR, bDaun, 1100); kolam("hutanJ", hutanJ, bDaun, 1900); kolam("karetD", karetG, bDaun, 260, 1); kolam("karetR", karetR, bDaun, 700);
    kolam("sawitD", palem(sawitO), bDaun, 220, 1); kolam("sawitR", palem(ringan(sawitO, 8, 1.7)), bDaun, 900); kolam("kelapaD", palem(kelapaO), bDaun, 90, 1); kolam("kelapaR", palem(ringan(kelapaO, 7, 1.7)), bDaun, 380);
    kolam("nipahD", palem(nipahO), bDaun, 130, 1); kolam("nipahR", palem(ringan(nipahO, 6, 1.6)), bDaun, 700); kolam("pisang", palem(pisangO), bDaun, 80, 1); kolam("semak", semakG, bDaun, 420); kolam("rumput", rumputG, bRumput, 420); kolam("eceng", ecengG, bRumput, 200);
    kolam("rumahPD", rumahP(1), bSudut, 60, 1); kolam("rumahPR", rumahP(0), bSudut, 260); kolam("rumahBD", rumahB(1), bSudut, 60, 1); kolam("rumahBR", rumahB(0), bSudut, 260); kolam("rukoD", ruko(1), bSudut, 50, 1); kolam("rukoR", ruko(0), bSudut, 160);
    kolam("langgar", langgar(), bSudut, 8, 1); kolam("camat", kantorCamat(), bSudut, 4, 1); kolam("warung", warung(), bSudut, 16, 1); kolam("lanting", lanting(), bApung, 24); kolam("perahu", perahu(), bApung, 40); kolam("lampu", lampuG, bSudut, 90, 1);
    /* jenis isi -> [kolam, jarak dari, sampai, ambil tiap ke-n, skala] */
    var LOD = { pohon: [["hutanD", 0, 56], ["hutanR", 56, 172], ["hutanJ", 172, 420, 3, 1.7]], karet: [["karetD", 0, 60], ["karetR", 60, 165], ["hutanJ", 165, 390, 4, 1.15]], sawit: [["sawitD", 0, 50], ["sawitR", 50, 175], ["hutanJ", 175, 390, 4, 1.05]], kelapa: [["kelapaD", 0, 80], ["kelapaR", 80, 300]], nipah: [["nipahD", 0, 55], ["nipahR", 55, 230, 1, 1.15]],
      pisang: [["pisang", 0, 95]], semak: [["semak", 0, 80]], rumput: [["rumput", 0, 46]], eceng: [["eceng", 0, 80]], rumahP: [["rumahPD", 0, 66], ["rumahPR", 66, 330]], rumahB: [["rumahBD", 0, 66], ["rumahBR", 66, 330]], ruko: [["rukoD", 0, 72], ["rukoR", 72, 360]], langgar: [["langgar", 0, 340]], camat: [["camat", 0, 340]], warung: [["warung", 0, 140]], lanting: [["lanting", 0, 320]], perahu: [["perahu", 0, 150]], lampu: [["lampu", 0, 200]] };
    var DIAM = Object.keys(KL);

    /* ---------------- tinggi tanah di kisi 5 unit, dipakai jala medan dan pijakan sekaligus ---------------- */
    yield;
    var SEL = 5, TK = new Int32Array(65536 * 2).fill(-2147483648), TV = new Float32Array(65536);
    function simpul(i, j) { var q = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 65535; if (TK[q * 2] === i && TK[q * 2 + 1] === j) return TV[q]; TK[q * 2] = i; TK[q * 2 + 1] = j; return TV[q] = P.tanah(i * SEL, j * SEL, 7); }
    var tinggi = D.tinggi = function (x, z) { var a = x / SEL, b = z / SEL, i = Math.floor(a), j = Math.floor(b); a -= i; b -= j; var p = simpul(i + 1, j), q = simpul(i, j + 1); if (a + b < 1) { var o = simpul(i, j); return o + (p - o) * a + (q - o) * b; } var r = simpul(i + 1, j + 1); return r + (q - r) * (1 - a) + (p - r) * (1 - b); };

    /* ---------------- tabrakan: kisi 16 unit ---------------- */
    yield;
    var TB = {}, daftarTb = function (o) { var R = o.r || Math.hypot(o.w, o.d) / 2, a = Math.floor((o.x - R) / 16), b = Math.floor((o.z - R) / 16), c = Math.floor((o.x + R) / 16), d = Math.floor((o.z + R) / 16), i, j, q; for (i = a; i <= c; i++) for (j = b; j <= d; j++) { q = i * 8192 + j; (TB[q] = TB[q] || []).push(o); } };

    /* ---------------- kavling: rumah, ruko, warung, tiang lampu di sepanjang jalan (dihitung sekali) ---------------- */
    yield;
    var SP = 64, KV = {}, KVs = [], HK = {}, LM = [], TAM = {}, LJR = [], CAMAT = [], kunci = function (x, z) { return Math.floor(x / SP) * 4096 + Math.floor(z / SP); };
    var WK = ["#5fb0a6", "#e8c15a", "#d98a5b", "#7fb56a", "#d9736a", "#6f9ec9", "#efe0bd", "#c9a27a", "#8fc4b8", "#e6b0a0"].map(function (h) { return W(h); }), WB = ["#efe6d2", "#dfe6d8", "#f0d9a8", "#cfe0e4", "#e8c7b0", "#d5e0b8", "#f4efe2"].map(function (h) { return W(h); }), WR = ["#e9d2a4", "#c7dcd6", "#e6b28e", "#f0e8d6", "#b9cfe0", "#e2c96f", "#d99a86"].map(function (h) { return W(h); });
    var KEC = data.geo.kecamatan.map(function (k) { var p = P.geser(k.simpul[0], k.simpul[1]); return { nama: k.nama, x: p.x, z: p.z, beton: /Seberang|Sebulu|Samboja|Loa Janan|Darat|Marang/.test(k.nama) }; });
    var HAL = P.tempat.concat(P.hias, P.camat).filter(function (t) { return !t.jembatan; });
    /* halaman depan: jalan setapak dari badan jalan ke pintu tiap landmark, supaya tapaknya tidak terasa ditempel di rumput */
    var PITA = [], ALAMI = /bangkirai|tahura|rehabilitasi|pantai|delta|lamin|kampung|pela|nelayan|yupa|dermaga/, MDL = {}; data.tempat.forEach(function (o) { MDL[o.id] = o.model; });
    function pita(xs, zs, ys, hw, jn, w) { var o = P.contoh({ x: xs, z: zs, w: ys }, 2.5), n = o.x.length - 1, dx = (o.x[n] - o.x[0]) / o.L, dz = (o.z[n] - o.z[0]) / o.L; for (var i = 0; i <= n; i++) o.w[i] = Math.max(o.w[i], tinggi(o.x[i], o.z[i]) + .05, tinggi(o.x[i] - dz * hw, o.z[i] + dx * hw) + .04, tinggi(o.x[i] + dz * hw, o.z[i] - dx * hw) + .04); PITA.push({ x: o.x, z: o.z, y: o.w, hw: hw, jn: jn, w: w }); }
    HAL.forEach(function (t) {
      if (t.pulau || t.jalan || t.terpencil || t.arah == null || t.sx == null || t.repo) return; var q = cari(t.sx, t.sz), ux = Math.sin(t.arah), uz = Math.cos(t.arah), l, y0 = t.y + (t.teluk ? .06 : .035); if (!q || q.e.dermaga || q.e.kelas === "setapak") return; l = (q.x - t.x) * ux + (q.z - t.z) * uz - q.e.hw + .3; if (l < t.R - 6 || l > t.R + 22) return;
      if (t.id === "ikn-kukar") { pita([t.x + ux * l, t.x - ux * 62], [t.z + uz * l, t.z - uz * 62], [q.y, t.y + .04], 3.3, 1, "#6b6d6e"); LJR.push([t.x - ux * 8, t.z - uz * 8, t.x - ux * 66, t.z - uz * 66, 6]); return; }
      var a = Math.min(l - 1.5, t.R - (t.id === "camat" ? 3.4 : 5)), alami = ALAMI.test(MDL[t.id] || t.id); pita([t.x + ux * a, t.x + ux * l], [t.z + uz * a, t.z + uz * l], [y0, q.y], alami ? 2.2 : 3, alami ? 2 : 4, alami ? "#b98a5c" : "#c4b591");
    });
    function diLorong(x, z, r) { for (var i = 0; i < LJR.length; i++) { var o = LJR[i], dx = o[2] - o[0], dz = o[3] - o[1], f = jepit(((x - o[0]) * dx + (z - o[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - o[0] - dx * f, z - o[1] - dz * f) < o[4] + r) return true; } for (i = 0; i < P.putar.length; i++) if (Math.hypot(P.putar[i].x - x, P.putar[i].z - z) < P.putar[i].r + r + .6) return true; return false; }
    function dekatHAL(x, z, r) { for (var i = 0; i < HAL.length; i++) if (Math.hypot(HAL[i].x - x, HAL[i].z - z) < HAL[i].R + r) return true; return false; }
    function diTepian(x, z) { var q = cari(x, z); return !!(q && q.e.tepian && P.sisiTepian(q) && tepi(x, z) < 44); }
    function diHalaman(x, z, r, lorong) { /* tapak landmark, jalan masuknya, dan (lorong) ruang pandang di depannya */
      for (var i = 0; i < HAL.length; i++) { var t = HAL[i], a = x - t.x, b = z - t.z, R = t.R + r, d = a * a + b * b; if (d > 4900) continue; if (d < R * R) return true; if (t.arah != null && !t.pulau) { if (lorong && t.id !== "camat") { R = a * Math.sin(t.arah) + b * Math.cos(t.arah); d = Math.sqrt(d); if (d < t.R * 1.4 + 13 && R > .6 * d || d < t.R * 1.5 + 21 && R > .78 * d) return true; } a = x - (t.x + t.sx) / 2; b = z - (t.z + t.sz) / 2; R = 6 + r; if (a * a + b * b < R * R) return true; } } return false;
    }
    function kosongkah(x, z, r) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var L = HK[Math.floor(x / 16 + a) * 8192 + Math.floor(z / 16 + b)]; if (L) for (var i = 0; i < L.length; i++) if (Math.hypot(L[i].x - x, L[i].z - z) < L[i].r + r) return false; } return true; }
    function tambahKv(o) { KVs.push(o); var q = Math.floor(o.x / 16) * 8192 + Math.floor(o.z / 16); (HK[q] = HK[q] || []).push(o); q = kunci(o.x, o.z); (KV[q] = KV[q] || []).push(o); }
    var UK = { ruko: [5.6, 7, 3.1], rumahP: [5.2, 5.6, 4.3], rumahB: [6.4, 5.6, 4.6], langgar: [10, 8, 6], warung: [4.4, 3.4, 2.7], camat: [12, 9, 8.2] }; /* lebar, dalam, jari-jari ruang */
    (function () {
      var rn = acak(77), inti = P.ke(116.98935, -.4134), udahLanggar = {};
      P.camat.forEach(function (t) { var o = { t: "camat", x: t.x, z: t.z, y: t.y, a: t.arah, r: 8.2, w: 12, d: 6, c: null, k: 1, tb: { x: t.x - Math.sin(t.arah) * 1.6, z: t.z - Math.cos(t.arah) * 1.6, w: 12, d: 7.4, arah: t.arah } }; tambahKv(o); daftarTb(o.tb); CAMAT.push({ n: t.nama, o: o }); });
      RU.forEach(function (e) {
        if (e.jemb || e.dermaga || e.layang) return; [-1, 1, -2, 2].forEach(function (sd) {
          var brs = Math.abs(sd) - 1; sd = sd < 0 ? -1 : 1; if (brs && (!e.kota && !KEC.some(function (q) { return Math.hypot(q.x - e.x[e.x.length >> 1], q.z - e.z[e.x.length >> 1]) < 140; }) || e.hw < 3)) return;
          var n = e.x.length - 1, s = 5 + rn() * 5, S = 0, i = 0, l, f, x, z, dx, dz, k, rk, dn, kc, jn, u, d, h, y, t, w;
          while (true) {
            while (i < n && S + (l = Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i])) < s) { S += l; i++; } if (i >= n) break; f = (s - S) / l; dx = (e.x[i + 1] - e.x[i]) / l; dz = (e.z[i + 1] - e.z[i]) / l; x = lerp(e.x[i], e.x[i + 1], f); z = lerp(e.z[i], e.z[i + 1], f);
            rk = Math.hypot(x - inti.x, z - inti.z); kc = null; dn = 0; for (k = 0; k < KEC.length; k++) { d = Math.hypot(KEC[k].x - x, KEC[k].z - z); d = 1 - halus(60, 165, d); if (d > dn) { dn = d; kc = KEC[k]; } }
            if (e.kota) dn = Math.max(dn, rk < 260 ? 1 : lerp(.85, .4, halus(260, 560, rk))); else if (e.kelas === "kampung") dn = 1; else dn = Math.max(dn, e.kelas === "setapak" ? 0 : .13); dn *= brs ? (dn > .55 ? .72 : 0) : .93;
            jn = e.kota && rk < 270 && e.hw > 4 && rn() < .55 ? "ruko" : rn() < .07 ? "warung" : (e.kota ? rn() < .5 : kc && kc.beton ? rn() < .7 : rn() < .15) ? "rumahB" : "rumahP";
            if (brs && (jn === "ruko" || jn === "warung")) jn = "rumahB"; if (e.tepian && -dz * sd > 0) { if (brs || rn() > .16) { s += 9; continue; } jn = "warung"; } if (!brs && kc && !udahLanggar[kc.nama] && dn > .8) jn = "langgar"; u = UK[jn]; d = e.hw + 1.7 + u[1] / 2 + (jn === "ruko" ? 0 : rn() * 2.4) + brs * (10 + rn() * 3); if (jn === "langgar") d += 2; x += -dz * sd * d; z += dx * sd * d; t = tepi(x, z);
            if ((jn === "ruko" || jn === "langgar") && dekatHAL(x, z, 17)) jn = "rumahB"; if (t < 24 && !e.tepian && e.hw > 3.5 && rk < 760 && P.jenisAir(x, z) === 0) dn *= .5; /* sisi sungai lebih lapang supaya airnya kelihatan */ u = UK[jn];
            if (t < 24 && jn !== "ruko" && jn !== "langgar" && jn !== "warung") { jn = "rumahP"; u = UK[jn]; }
            if (rn() < dn && !P.dalamPulau(x, z) && t > 4.5 && !(t < 9 && jn !== "rumahP") && !(P.dekatBentang(x, z) < 24 && P.dekatBentang(x, z, 1) < 24) && !diHalaman(x, z, u[2], 1) && !diLorong(x, z, u[2] * .8) && kosongkah(x, z, u[2])) {
              h = cari(x, z); if (!h || h.d > h.e.hw + Math.max(u[2] * .8 + .4, u[1] / 2 + .9)) { y = P.tanah(x, z, 7); w = e.y[i]; if (Math.abs(y - w) < 2.4) { if (jn !== "rumahP") y = Math.max(y, w - .5);
                h = Math.atan2(dz * sd, -dx * sd); tambahKv({ t: jn, x: x, z: z, y: y - (jn === "rumahP" ? .1 : .05), a: h, r: u[2], w: u[0], d: u[1], c: (jn === "ruko" ? WR : jn === "rumahP" ? WK : WB)[Math.floor(rn() * (jn === "rumahP" ? 10 : 7))], k: .94 + rn() * .12, tb: { x: x, z: z, w: u[0], d: u[1], arah: h } }); daftarTb(KVs[KVs.length - 1].tb); if (jn === "langgar") udahLanggar[kc.nama] = 1; } }
            }
            s += jn === "ruko" ? 6 : jn === "langgar" ? 13 : 8.6 + rn() * (dn > .6 ? 3 : 12);
          }
        });
        /* tiang lampu: kota dan pusat kampung, berselang-seling */
        var S = 14, k = 0, i, sd, ry; for (i = 0; i < e.x.length - 1; i++) { S += Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i]); if (S < 36) continue; var dkt = e.kota ? Math.hypot(e.x[i], e.z[i]) < 470 && e.hw > 3.5 : KEC.some(function (q) { return Math.hypot(q.x - e.x[i], q.z - e.z[i]) < 110; }); if (!dkt || e.hw < 3) continue; S = 0; sd = k++ % 2 ? 1 : -1;
          var x = e.x[i], z = e.z[i], l = Math.hypot(e.x[i + 1] - x, e.z[i + 1] - z) || 1, dx = (e.x[i + 1] - x) / l, dz = (e.z[i + 1] - z) / l; x += -dz * sd * (e.hw + .9); z += dx * sd * (e.hw + .9); ry = Math.atan2(dz * sd, -dx * sd); if (!kosongkah(x, z, .4) || diHalaman(x, z, -1, 1) || diLorong(x, z, .2)) continue; var q2 = cari(x, z); if (q2 && q2.d < q2.e.hw + .4) continue;
          var o = { x: x, z: z, y: e.y[i] - .1, a: ry, gx: x + Math.sin(ry) * 2.3, gz: z + Math.cos(ry) * 2.3 }; LM.push(o); daftarTb({ x: x, z: z, r: .2 }); }
      });
      RU.forEach(function (e) { if (e.jemb !== "besar") return; for (var i = 1; i < e.x.length - 1; i += 3) { var sd = i % 2 ? 1 : -1, l = Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i]), dx = (e.x[i + 1] - e.x[i]) / l, dz = (e.z[i + 1] - e.z[i]) / l, ry = Math.atan2(dz * sd, -dx * sd), x = e.x[i] - dz * sd * (e.hw + .3), z = e.z[i] + dx * sd * (e.hw + .3); LM.push({ x: x, z: z, y: e.y[i] - .2, a: ry, gx: x + Math.sin(ry) * 2.3, gz: z + Math.cos(ry) * 2.3 }); } });
    })();
    /* ---- turap Tepian Tenggarong: garis tepi air di sisi jalan, dipecah di dermaga dan landmark ---- */
    yield;
    var TURAP = [];
    (function () {
      var B = [], L = [], i, k, o; RU.forEach(function (e) { if (!e.tepian) return; for (var i = 0; i < e.x.length; i++) { var a = Math.max(0, i - 1), c = Math.min(e.x.length - 1, i + 1), dx = e.x[c] - e.x[a], dz = e.z[c] - e.z[a], l = Math.hypot(dx, dz) || 1, sd = dz < 0 ? 1 : -1, nx = -dz / l * sd, nz = dx / l * sd, d; for (d = e.hw + 2; d < 46 && tepi(e.x[i] + nx * d, e.z[i] + nz * d) > -1.5; d += .5); if (d < 46) B.push([e.x[i] + nx * d, e.z[i] + nz * d]); } });
      B.sort(function (a, b) { return a[1] - b[1]; });
      B.forEach(function (q) { var x = q[0], z = q[1], p = L[L.length - 1], k = P.repo.k0 || (P.repo.k0 = Math.hypot(P.repo.x[1] - P.repo.x[0], P.repo.z[1] - P.repo.z[0])), f = jepit(((x - P.repo.x[0]) * (P.repo.x[1] - P.repo.x[0]) + (z - P.repo.z[0]) * (P.repo.z[1] - P.repo.z[0])) / (k * k), 0, 1), putus = Math.hypot(x - lerp(P.repo.x[0], P.repo.x[1], f), z - lerp(P.repo.z[0], P.repo.z[1], f)) < 4 || dekatHAL(x, z, 1) || P.dekatBentang(x, z) < 8 || P.dermaga.some(function (d) { return Math.hypot(d.darat.x - x, d.darat.z - z) < 7; });
        if (putus) { if (p) L.push(null); return; } if (p && Math.hypot(p[0] - x, p[1] - z) < 2) return; if (p && Math.hypot(p[0] - x, p[1] - z) > 15) L.push(null); L.push([x, z]); });
      var jalur = [[]]; L.forEach(function (q) { if (q) jalur[jalur.length - 1].push(q); else jalur.push([]); });
      jalur.forEach(function (J) { if (J.length < 4) return; for (k = 0; k < 4; k++) for (i = 1; i < J.length - 1; i++) { J[i][0] = J[i][0] * .5 + (J[i - 1][0] + J[i + 1][0]) * .25; J[i][1] = J[i][1] * .5 + (J[i - 1][1] + J[i + 1][1]) * .25; }
        o = P.contoh({ x: J.map(function (q) { return q[0]; }), z: J.map(function (q) { return q[1]; }), w: [] }, 4); TURAP.push(o); var px = [], pz = [], n = o.x.length;
        for (i = 0; i < n; i++) { var a = Math.max(0, i - 1), c = Math.min(n - 1, i + 1), l = Math.hypot(o.x[c] - o.x[a], o.z[c] - o.z[a]) || 1, ux = -(o.z[c] - o.z[a]) / l, uz = (o.x[c] - o.x[a]) / l; /* z naik: -ux = ke darat (barat) */ px.push(o.x[i] + ux * 3.1); pz.push(o.z[i] + uz * 3.1);
          if (i % 5 === 2) { LM.push({ x: o.x[i] + ux * 1.2, z: o.z[i] + uz * 1.2, y: 1.6, a: Math.atan2(ux, uz), gx: o.x[i] + ux * 3.5, gz: o.z[i] + uz * 3.5 }); daftarTb({ x: o.x[i] + ux * 1.2, z: o.z[i] + uz * 1.2, r: .2 }); }
          if (i % 6 === 4 && n > 6) { var x = o.x[i] + ux * 7.4, z = o.z[i] + uz * 7.4, q = cari(x, z); if (q && q.d > q.e.hw + 2.2 && !diHalaman(x, z, 1)) { a = kunci(x, z); (TAM[a] = TAM[a] || []).push({ t: i % 12 === 4 ? "kelapa" : "pohon", x: x, z: z, y: P.tanah(x, z, 7) - .1, a: i, k: i % 12 === 4 ? .8 : .5, r: .4 }); } } }
        PITA.push({ x: px, z: pz, y: px.map(function () { return 1.68; }), hw: 3.15, jn: 4, w: "#cdbf9f" }); });
    })();
    /* papan dan gapura dipasang belakangan: rumah yang menghalanginya disingkirkan */
    function lapangkan(x, z, r) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var q = Math.floor(x / SP + a) * 4096 + Math.floor(z / SP + b); if (KV[q]) KV[q] = KV[q].filter(function (k) { if (k.t === "camat" || Math.hypot(k.x - x, k.z - z) > k.r + r) return true; k.tb.w = k.tb.d = -9; return false; }); } }
    var LMk = {}; LM.forEach(function (o) { var q = kunci(o.x, o.z); (LMk[q] = LMk[q] || []).push(o); });

    /* ---------------- isi tiap petak 64 unit: pohon, kebun, semak, perahu ---------------- */
    yield;
    var KEBUN = [[116.37, .13, 430], [116.6, -.36, 320], [117.3, -.3, 260], [117.02, -1.05, 230], [117.38, -.07, 270], [116.85, -.13, 300], [117.2, -.72, 200], [116.45, -.55, 300]].map(function (b) { var p = P.ke(b[0], b[1]); return [p.x, p.z, 1 / (b[2] * b[2])]; });
    var bobot = function (L, x, z) { for (var s = 0, i = 0; i < L.length; i++) s += Math.exp(-((x - L[i][0]) * (x - L[i][0]) + (z - L[i][1]) * (z - L[i][1])) * L[i][2]); return s; };
    var PI = {}, warnaD = function (r, c) { var v = .82 + r() * .32; c.setRGB(v * (.94 + r() * .18), v, v * (.86 + r() * .12)); return c; };
    function* buatIsi(ix, iz) {
      var L = {}, r = acak(ix * 9176 + iz * 131 + 7), X0 = ix * SP, Z0 = iz * SP, q = ix * 4096 + iz, tb = [], i, j, x, z, s, h, d, jl, w = _w, kebun = bobot(KEBUN, X0 + 32, Z0 + 32), A = P.wilayah(0, X0 + 32, Z0 + 32), rw = P.wilayah(1, X0 + 32, Z0 + 32), rumah = (KV[q] || []).length, sTengah = tepi(X0 + 32, Z0 + 32);
      function taruh(n, x, y, z, ry, sk, sy, c) { var o = L[n] || (L[n] = { m: [], c: [] }); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(sk, sy || sk, sk)); for (var i = 0; i < 16; i++) o.m.push(_m.elements[i]); o.c.push(c ? c.r : 1, c ? c.g : 1, c ? c.b : 1); }
      (KV[q] || []).forEach(function (k) { taruh(k.t, k.x, k.y, k.z, k.a, k.k, 0, k.c); }); (LMk[q] || []).forEach(function (k) { taruh("lampu", k.x, k.y, k.z, k.a, 1); }); (TAM[q] || []).forEach(function (k) { taruh(k.t, k.x, k.y, k.z, k.a, k.k, 0, warnaD(r, w)); if (k.r) tb.push(k.x, k.z, k.r); });
      if (sTengah > -56) for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) {
        if (j === 0 && i % 2) yield;
        var gx = X0 + i * 8 + 4, gz = Z0 + j * 8 + 4, ns = derau(gx / 230 + 40, gz / 230), sw = 0, u = r(), rapi = false; x = gx + (r() - .5) * 7; z = gz + (r() - .5) * 7; s = tepi(x, z); var ry = r() * 6.28, asin = P.jenisAir(x, z);
        if (s < 3.5 && (diHalaman(x, z, 1) || diTepian(x, z))) continue; if (s < 3.5) { /* tepi air */
          if (s > -3.5 && (asin === 3 ? u < .75 : asin === 0 && x < 100 ? u < .16 : asin === 2 && u < .2)) { h = tinggi(x, z); if (!nearDermaga(x, z)) taruh("nipah", x, Math.max(h, -.5), z, ry, .7 + r() * .5, 0, warnaD(r, w)); }
          else if (s < -2 && s > -13 && asin !== 1 && asin !== 3 && (rw > .4 ? u < .4 : u < .05) && !nearDermaga(x, z)) taruh("eceng", x, 0, z, ry, 1.1 + r() * 1.1);
          continue;
        }
        jl = cari(x, z); d = jl ? jl.d - jl.e.hw : 99; if (d < 1.3) continue; if (diHalaman(x, z, 2.5, 0) || diLorong(x, z, 1)) continue; h = tinggi(x, z); if (diHalaman(x, z, 0, 1)) { if (u < .1) taruh("semak", x, h - .1, z, ry, .4 + r() * .4, 0, warnaD(r, w)); continue; } if (jl && jl.e.tepian && P.sisiTepian(jl) && s < 44) { if (s > 11 && u < .16) taruh("semak", x, h - .1, z, ry, .5 + r() * .4, 0, warnaD(r, w)); continue; } sw = P.sawah(x, z, s); var jauhRumah = !rumah || kosongkah(x, z, 3.4);
        if (d < 3.6) { if (u < .3) taruh("semak", x, h - .1, z, ry, .5 + r() * .5, 0, warnaD(r, w)); continue; }
        if (h < -.12) { if (u < .45) taruh("eceng", x, 0, z, ry, 1.1 + r() * 1.1); continue; }
        if (sw > .5) { if (u < .015) taruh("kelapa", x, h, z, ry, .8 + r() * .3, 0, warnaD(r, w)); continue; }
        if (asin === 1 && s < 46) { if (s > 7 && u < .34 && jauhRumah) taruh("kelapa", x, h - .1, z, ry, .8 + r() * .45, 0, warnaD(r, w)); else if (s > 12 && u < .5) taruh("semak", x, h - .1, z, ry, .6 + r() * .7, 0, warnaD(r, w)); continue; }
        if (P.dalamPulau(x, z)) { if (u < .13) taruh(u < .06 ? "kelapa" : "pohon", x, h, z, ry, .6 + r() * .25, 0, warnaD(r, w)); else if (u < .3) taruh("semak", x, h - .1, z, ry, .6 + r() * .5, 0, warnaD(r, w)); continue; }
        if (rumah > 2 || kebun < .3 && A < 9 && rumah) { /* pekarangan */
          if (!jauhRumah) continue; if (u < .06) taruh("kelapa", x, h - .1, z, ry, .8 + r() * .35, 0, warnaD(r, w)); else if (u < .15) taruh("pisang", x, h - .05, z, ry, .8 + r() * .5, 0, warnaD(r, w)); else if (u < .33) { taruh("pohon", x, h - .2, z, ry, .5 + r() * .4, 0, warnaD(r, w)); if (d < 16) tb.push(x, z, .45); } else if (u < .55) taruh("semak", x, h - .1, z, ry, .5 + r() * .7, 0, warnaD(r, w)); continue;
        }
        if (asin === 3 || rw > .55 && x > 900) { if (u < .5) taruh(u < .22 ? "nipah" : "pohon", x, h - .2, z, ry, u < .22 ? .8 + r() * .4 : .5 + r() * .3, 0, warnaD(r, w)); else if (u < .7) taruh("semak", x, h - .1, z, ry, .8 + r() * .8, 0, warnaD(r, w)); continue; }
        if (rw > .45) { if (u < .1) taruh("pohon", x, h - .2, z, ry, .5 + r() * .5, 0, warnaD(r, w)); else if (u < .42) taruh("semak", x, h - .1, z, ry, .7 + r() * .9, 0, warnaD(r, w)); continue; }
        if (kebun * .62 + ns * .5 > .66 && A < 60) { x = gx + (j % 2) * 4 + (r() - .5); z = gz + (r() - .5); jl = cari(x, z); if (jl && jl.d < jl.e.hw + 5 || tepi(x, z) < 6 || diHalaman(x, z, 3) || rumah && !kosongkah(x, z, 5)) continue; h = tinggi(x, z); taruh("sawit", x, h - .1, z, ry, .86 + r() * .28, 0, warnaD(r, w)); if (jl && jl.d < 20) tb.push(x, z, .5); continue; }
        if (derau(gx / 150 + 80, gz / 150 + 9) > .7 && A < 34) { x = gx + (r() - .5) * .8; z = gz + (r() - .5) * .8; if (d < 4.5) continue; taruh("karet", x, tinggi(x, z) - .1, z, ry, .85 + r() * .25, 0, warnaD(r, w)); if (d < 14) tb.push(x, z, .3); continue; }
        var lebat = jepit(.3 + A / 55 + (derau(x / 70 + 5, z / 70 + 2) - .5) * 1.1, .1, .96) * halus(3, 16, d);
        if (u < lebat) { h -= .25; var sk = .72 + r() * .5 + Math.min(.35, A / 160); if (A > 24 && r() < .1) taruh("pohon", x, h, z, ry, sk * 1.05, sk * 1.75, warnaD(r, w)); else taruh("pohon", x, h, z, ry, sk, sk * (.85 + r() * .3), warnaD(r, w)); if (d < 14) tb.push(x, z, .5); } else if (u < lebat + .3) taruh("semak", x, h - .1, z, ry, .6 + r() * .9, 0, warnaD(r, w));
      }
      yield; for (i = 0; i < 150; i++) { x = X0 + r() * SP; z = Z0 + r() * SP; jl = cari(x, z); if (!jl || jl.d < jl.e.hw + .35 || jl.d > jl.e.hw + 7 || jl.e.jemb || tepi(x, z) < 4 || diHalaman(x, z, 0)) continue; taruh("rumput", x, tinggi(x, z), z, r() * 6.28, .8 + r() * .8, 0, warnaD(r, w)); }
      /* perahu tambat di tepian kampung, rumah apung di danau dan hulu */
      if (sTengah < 34) for (i = 0; i < 7; i++) { x = X0 + r() * SP; z = Z0 + r() * SP; s = tepi(x, z); jl = P.jenisAir(x, z); if (nearDermaga(x, z) || jl === 1 && s < -14 || diHalaman(x, z, 2) || diTepian(x, z)) continue; if (s < -2.5 && s > -7 && (rumah || jl === 2) && r() < .7) taruh("perahu", x, -.12, z, r() * 6.28, .9 + r() * .2, 0, WK[Math.floor(r() * 10)]);
        else if (s < -9 && s > -30 && (jl === 2 || jl === 0 && x < -900 && rumah) && r() < .4 && Math.hypot(x, z) > 600 && apungBebas(L, x, z)) { taruh("lanting", x, .05, z, r() * 6.28, 1, 0, WK[Math.floor(r() * 10)]); tb.push(x, z, 5.5); } }
      var o = { L: [], x: X0 + 32, z: Z0 + 32, tb: tb }; Object.keys(L).forEach(function (n) { o.L.push({ t: n, n: L[n].c.length / 3, m: new Float32Array(L[n].m), c: new Float32Array(L[n].c) }); }); return o;
    }
    function apungBebas(L, x, z) { var o = L.lanting, i; for (i = 0; o && i < o.m.length; i += 16) if (Math.hypot(o.m[i + 12] - x, o.m[i + 14] - z) < 16) return false; for (i = 0; i < HAL.length; i++) if (Math.hypot(HAL[i].x - x, HAL[i].z - z) < HAL[i].R + 14) return false; return true; }
    function nearDermaga(x, z) { for (var i = 0; i < P.dermaga.length; i++) { var d = P.dermaga[i], a = d.x - x, b = d.z - z; if (a * a + b * b < 240) return true; } return P.dekatBentang(x, z) < 12; }
    /* susun ulang kolam instance dari petak yang terlihat */
    var SKM = [1, .84, .68, .52], pandang = { x: 0, z: 1, sudut: .9, ada: false };
    function susunIsi(px, pz) {
      var k = SKM[mutu], n, q, o, dx, dz, d, i, a; DIAM.forEach(function (n) { KL[n].count = 0; });
      for (q in PI) { o = PI[q]; dx = o.x - px; dz = o.z - pz; d = Math.sqrt(dx * dx + dz * dz); if (d > 480 * k) continue; if (pandang.ada && d > 96) { a = Math.acos(jepit((dx * pandang.x + dz * pandang.z) / d, -1, 1)); if (a > pandang.sudut + .22 + Math.asin(Math.min(1, 46 / d))) continue; }
        for (i = 0; i < o.L.length; i++) { var l = o.L[i], T1 = LOD[l.t]; for (n = 0; n < T1.length; n++) { var t = T1[n], a1 = t[1] * k, a2 = t[2] * k; if (d + 46 < a1 || d - 46 > a2) continue; var m = KL[t[0]], M = m.instanceMatrix.array, C = m.instanceColor.array, c = m.count, tiap = t[3] || 1, sk = t[4] || 1;
          if (tiap === 1 && sk === 1 && d - 46 >= a1 && d + 46 <= a2 && c + l.n <= m.cap) { M.set(l.m, c * 16); C.set(l.c, c * 3); m.count = c + l.n; continue; }
          for (var j = 0; j < l.n; j += tiap) { if (c >= m.cap) break; var b = j * 16, ex = l.m[b + 12] - px, ez = l.m[b + 14] - pz, e = ex * ex + ez * ez; if (e < a1 * a1 || e >= a2 * a2) continue; for (var g = 0; g < 16; g++) M[c * 16 + g] = g < 12 ? l.m[b + g] * sk : l.m[b + g]; C[c * 3] = l.c[j * 3]; C[c * 3 + 1] = l.c[j * 3 + 1]; C[c * 3 + 2] = l.c[j * 3 + 2]; c++; } m.count = c; } } }
      DIAM.forEach(function (n) { var m = KL[n]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, m.count * 3); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } });
    }

    /* ---------------- jala medan: petak 200 unit dengan tiga kehalusan; jalan ikut di jala yang sama ---------------- */
    yield;
    var TL = 200, NL = [40, 20, 10, 2], JL = P.jalan, JX = JL.x, JY = JL.y, JZ = JL.z, JE = JL.e, NX = new Float32Array(JX.length), NZ = new Float32Array(JX.length), JS = new Float32Array(JX.length), RT = {}, IDX = [];
    (function () {
      for (var i = 0; i < JX.length; i++) { var a = i && JE[i - 1] === JE[i] ? i - 1 : i, b = i + 1 < JX.length && JE[i + 1] === JE[i] ? i + 1 : i, dx = JX[b] - JX[a], dz = JZ[b] - JZ[a], l = Math.hypot(dx, dz) || 1; NX[i] = -dz / l; NZ[i] = dx / l; JS[i] = a === i ? 0 : JS[a] + Math.hypot(JX[i] - JX[a], JZ[i] - JZ[a]);
        if (b > i && RU[JE[i]].jemb !== "feri") { var q = Math.floor((JX[i] + JX[b]) / 2 / TL) * 4096 + Math.floor((JZ[i] + JZ[b]) / 2 / TL); (RT[q] = RT[q] || []).push(i); } }
      NL.forEach(function (n) { /* indeks kisi + tirai tepi yang menutup celah antar kehalusan */
        var I = [], w = n + 1, i, j, k = w * w; for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
        for (i = 0; i < n; i++) [[i, i + 1, k + i, k + i + 1], [n * w + i + 1, n * w + i, k + w + i + 1, k + w + i], [(i + 1) * w, i * w, k + 2 * w + i + 1, k + 2 * w + i], [i * w + n, (i + 1) * w + n, k + 3 * w + i, k + 3 * w + i + 1]].forEach(function (q) { I.push(q[0], q[1], q[2], q[1], q[3], q[2]); }); IDX.push(I);
      });
    })();
    var KR = { trunk: ["#676a6d", 1], primary: ["#696b6c", 1], secondary: ["#6f6f6c", .8], tertiary: ["#77756f", .45], unclassified: ["#7d7a72", 0], residential: ["#807c74", 0], pejalan: ["#9a968c", 0], setapak: ["#b98a5c", 0], kampung: ["#a07a52", 0] }; Object.keys(KR).forEach(function (k) { KR[k][0] = W(KR[k][0]); });
    var WT = {}; [["r1", "#6d9a43"], ["r2", "#98b655"], ["hutan", "#4c7c3d"], ["rawa", "#7d9448"], ["lumpur", "#94805a"], ["pasir", "#e2c78f"], ["laterit", "#b5663a"], ["kota", "#a9a26c"], ["payau", "#6d8148"], ["padi", "#86b548"], ["bahu", "#b3a06a"], ["bahuT", "#a88452"]].forEach(function (q) { WT[q[0]] = W(q[1]); });
    var ramai = function (x, z) { var a = x / SP - .5, b = z / SP - .5, i = Math.floor(a), j = Math.floor(b), n = function (i, j) { return Math.min(1, (KV[i * 4096 + j] || []).length / 8); }; a -= i; b -= j; return (n(i, j) * (1 - a) + n(i + 1, j) * a) * (1 - b) + (n(i, j + 1) * (1 - a) + n(i + 1, j + 1) * a) * b; };
    function warnaTanah(x, z, h, miring, c) {
      var s = tepi(x, z), n = derau(x / 21, z / 21), n2 = derau(x / 90 + 3, z / 90), A = P.wilayah(0, x, z), R = P.wilayah(1, x, z), as = P.jenisAir(x, z), q;
      c.copy(WT.r1).lerp(WT.r2, jepit(n * .7 + n2 * .6 - .25, 0, 1)).lerp(WT.hutan, jepit(A / 60, 0, .75) * (.5 + n2 * .5)); if (R > .2) c.lerp(x > 900 ? WT.payau : WT.rawa, R * .7);
      q = ramai(x, z); if (q > 0) c.lerp(WT.kota, q * (.45 + n * .4)); if (miring > .42) c.lerp(WT.laterit, halus(.42, .95, miring) * .85 * (.6 + n * .4));
      if (as === 1 && s < 34) c.lerp(WT.pasir, halus(34, 16, s)); return c.lerp(WT.lumpur, halus(1.25, .3, h) * (as === 1 ? .15 : .85));
    }
    /* simpang: warna aspal menyatu, marka berhenti sebelum persilangan, sudutnya dibulatkan, ujung jalan jadi tempat berputar */
    var wk = function (e) { return (KR[e.kelas] || KR.tertiary)[0]; }, SM = P.simpul.map(function (n) { var L = n.ru.map(function (q) { return RU[q]; }).filter(function (e) { return e.jemb !== "feri" && !e.dermaga && e.hw >= 3 && e.kelas !== "setapak" && e.kelas !== "kampung"; }), o = { L: L, n: L.length, hw: 0, w: null, sd: [] }; if (!L.length) return o; L.forEach(function (e) { if (e.hw > o.hw) { o.hw = e.hw; o.w = wk(e); } }); if (L.length === 2) o.w = wk(L[0]).clone().lerp(wk(L[1]), .5); return o; });
    var TT = new Uint8Array(JX.length * 2), MK = new Float32Array(JX.length), MS = new Float32Array(JX.length * 2), WJ = new Float32Array(JX.length * 3), POT = new Float32Array(RU.length * 2);
    function diRuas(e, dari, s) { /* titik pada ruas e sejauh s dari simpul dari: letak, tinggi, arah menjauh */
      var n = e.x.length - 1, bl = e.a !== dari, i = bl ? n : 0, st = bl ? -1 : 1, l, f; while (true) { l = Math.hypot(e.x[i + st] - e.x[i], e.z[i + st] - e.z[i]) || 1e-6; if (s <= l || i + 2 * st < 0 || i + 2 * st > n) break; s -= l; i += st; } f = Math.min(1, s / l); return { x: lerp(e.x[i], e.x[i + st], f), z: lerp(e.z[i], e.z[i + st], f), y: lerp(e.y[i], e.y[i + st], f), dx: (e.x[i + st] - e.x[i]) / l, dz: (e.z[i + st] - e.z[i]) / l }; }
    (function () {
      var c = new T.Color(), jr = function (e, x, z) { var b = 1e9, i, dx, dz, f, l; for (i = 0; i < e.x.length - 1; i++) { dx = e.x[i + 1] - e.x[i]; dz = e.z[i + 1] - e.z[i]; if (Math.abs(x - e.x[i]) > 14 || Math.abs(z - e.z[i]) > 14) continue; l = dx * dx + dz * dz || 1e-9; f = jepit(((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l, 0, 1); b = Math.min(b, Math.hypot(x - e.x[i] - dx * f, z - e.z[i] - dz * f)); } return b; };
      SM.forEach(function (m) { m.dkt = m.L.slice(); m.L.forEach(function (e) { if (e.L > 16) return; [e.a, e.b].forEach(function (q) { SM[q].L.forEach(function (f) { if (m.dkt.indexOf(f) < 0) m.dkt.push(f); }); }); }); });
      RU.forEach(function (e, n) {
        if (e.jemb === "feri") return; var K1 = KR[e.kelas] || KR.tertiary, A = SM[e.a], B = SM[e.b], i, k, L = JS[e.awal + e.x.length - 1], kecil = e.dermaga || e.hw < 3 || e.kelas === "setapak" || e.kelas === "kampung", pa = null, pb = null; (e.putar || []).forEach(function (o) { if (Math.hypot(o.x - e.x[0], o.z - e.z[0]) < 1) pa = o; else pb = o; });
        if (kecil) [e.a, e.b].forEach(function (q, j) { var m = SM[q], o = P.putar.filter(function (o) { return Math.hypot(o.x - P.simpul[q].x, o.z - P.simpul[q].z) < 1; })[0]; POT[n * 2 + j] = o ? o.r - .4 : m.n ? m.hw - .35 : 0; });
        for (i = 0; i < e.x.length; i++) { k = e.awal + i; var s = JS[k], t = L - s, m = 1; c.copy(K1[0]); MS[k * 2] = MS[k * 2 + 1] = kecil ? 0 : K1[1]; if (kecil) { WJ[k * 3] = c.r; WJ[k * 3 + 1] = c.g; WJ[k * 3 + 2] = c.b; continue; }
          [[A, s, pa], [B, t, pb]].forEach(function (q) { var o = q[0]; if (q[2]) m *= halus(q[2].r, q[2].r + 6, q[1]); if (o.n < 2 || !o.w) return; c.lerp(o.w, 1 - halus(2, 22, q[1])); if (o.n < 3 || q[1] > 34) return; m *= halus(o.hw + 1, o.hw + 7, q[1]);
            for (var sd = 0; sd < 2; sd++) { var x = JX[k] + NX[k] * e.hw * (sd ? .93 : -.93), z = JZ[k] + NZ[k] * e.hw * (sd ? .93 : -.93); if (q[1] < 3.5 || o.dkt.some(function (f) { return f !== e && jr(f, x, z) < f.hw + .9; })) { MS[k * 2 + sd] = 0; TT[k * 2 + sd] = 1; } } });
          [pa && s, pb && t].forEach(function (d, j) { var o = j ? pb : pa; if (o && d < o.r + .5) MS[k * 2] = MS[k * 2 + 1] = 0; }); MK[k] = m * K1[1]; WJ[k * 3] = c.r; WJ[k * 3 + 1] = c.g; WJ[k * 3 + 2] = c.b; }
      });
      /* sudut bulat di antara dua cabang yang bersebelahan */
      SM.forEach(function (m, id) { if (m.n < 3) return; var n = P.simpul[id], C = m.L.map(function (e) { var q = diRuas(e, id, Math.min(9, e.L)); return { e: e, a: Math.atan2(q.x - n.x, q.z - n.z) }; }).sort(function (a, b) { return a.a - b.a; });
        C.forEach(function (a, i) { var b = C[(i + 1) % C.length], f = b.a - a.a; if (f <= 0) f += 6.28319; if (f < .4 || f > 2.55) return; var h1 = a.e.hw, h2 = b.e.hw, s1 = (h2 + h1 * Math.cos(f)) / Math.sin(f), s2 = (h1 + h2 * Math.cos(f)) / Math.sin(f), t = Math.min(4.6 / Math.tan(f / 2), 9, a.e.L - s1 - 1, b.e.L - s2 - 1); if (s1 < -1 || s2 < -1 || s1 > 24 || t < .7) return; s1 = Math.max(0, s1); s2 = Math.max(0, s2);
          var A = diRuas(a.e, id, s1 + t), B = diRuas(b.e, id, s2 + t), sx = Math.sin(a.a), sz = Math.cos(a.a), y1 = diRuas(a.e, id, s1).y, y2 = diRuas(b.e, id, s2).y; A = [A.x + A.dz * h1, A.y, A.z - A.dx * h1]; B = [B.x - B.dz * h2, B.y, B.z + B.dx * h2]; var K = [n.x + sx * s1 + sz * h1, (y1 + y2) / 2, n.z + sz * s1 - sx * h1], q = []; for (var u = 0; u <= 4; u++) { var g = u / 4, g1 = (1 - g) * (1 - g), g2 = 2 * g * (1 - g), g3 = g * g; q.push([A[0] * g1 + K[0] * g2 + B[0] * g3, A[1] * g1 + K[1] * g2 + B[1] * g3, A[2] * g1 + K[2] * g2 + B[2] * g3]); } m.sd.push([K].concat(q)); }); });
    })();
    var RP = {}; PITA.forEach(function (o) { o.w = W(o.w); for (var i = 0; i < o.x.length - 1; i++) { var q = Math.floor((o.x[i] + o.x[i + 1]) / 2 / TL) * 4096 + Math.floor((o.z[i] + o.z[i + 1]) / 2 / TL); (RP[q] = RP[q] || []).push(o, i); } });
    var bTanah = bahan({ rata: 1, vKepala: "attribute vec4 aR; varying vec4 vR; varying vec3 vW;", vIsi: "vR=aR; vW=(modelMatrix*vec4(position,1.)).xyz;",
      fKepala: "varying vec4 vR; varying vec3 vW; float grs(float x,float l,float e){ return 1.-smoothstep(l-e,l+e,abs(x)); }",
      fIsi: "float jn=floor(vR.z+.02),mc=(vR.z-jn)*2.2222; if(jn<.5){ vec2 q=vW.xz; float jk=length(vViewPosition); diffuseColor.rgb*=.66+.3*texture2D(uN,q*.011).r+.24*texture2D(uN,q*.067).g+mix(.24*texture2D(uN,q*.36).b,.12,smoothstep(40.,130.,jk));\n" +
        " if(vR.w>.02){ vec2 p=vec2(q.x*.94+q.y*.34,q.y*.94-q.x*.34)/vec2(17.,25.),i=floor(p),f=fract(p); float a=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),g=texture2D(uN,q*.15).g; vec3 s=a<.42?vec3(.21,.42,.06):a<.66?vec3(.33,.5,.09):a<.84?vec3(.62,.5,.14):mix(uAir,uB,.55)*.9; s*=.82+.3*g; if(a<.84) s*=1.-.16*step(.5,fract(f.x*17.))*smoothstep(90.,20.,jk); vec2 d=min(f,1.-f)*vec2(17.,25.); s=mix(vec3(.3,.34,.13),s,smoothstep(.35,.75,min(d.x,d.y))); diffuseColor.rgb=mix(diffuseColor.rgb,s,smoothstep(.3,.6,vR.w)); }\n" +
        " float y=vW.y; diffuseColor.rgb*=mix(1.,.72,smoothstep(.5,.12,y)); if(y<.3){ float o=.09+.07*sin(uT*.9+texture2D(uN,q*.03).r*14.); diffuseColor.rgb+=vec3(.42,.42,.36)*smoothstep(.07,0.,abs(y-o))*smoothstep(90.,10.,jk)*.5; if(y<0.) diffuseColor.rgb=mix(diffuseColor.rgb,warnaAir(q)*.85,1.-exp(y*1.25)); } }\n" +
        "else { vec2 r=jn<1.5?vW.xz*1.13:vec2(vR.x*4.6,vR.y); float g1=texture2D(uN,r*.09).r,g2=texture2D(uN,r*vec2(.9,.55)).g,g3=texture2D(uN,r*vec2(2.7,1.3)).b,ax=abs(vR.x); vec3 c=diffuseColor.rgb*(.66+.36*g1+.2*g2+.17*g3);\n" +
        " if(jn<1.5){ float e=fwidth(vR.x)+.001,al=grs(ax-.36,.09,.1)+grs(ax-.8,.08,.1); c*=1.-al*.09*(.6+.8*g1)*mc; float us=smoothstep(.14,.42,g2*.6+g1*.5); c=mix(c,vec3(.84,.82,.74),us*.92*max(mc*grs(vR.x,.0165,e)*smoothstep(.5,.5-fwidth(vR.y)/9.,abs(fract(vR.y/9.)*2.-1.)),vR.w*grs(ax-.915,.0155,e))); }\n" +
        " else if(jn<2.5){ c*=.86+.3*g2; c=mix(c,c*1.18,grs(ax-.45,.14,.1)); }\n" +
        " else if(jn<3.5){ float p=fract(vR.y*1.9); c*=(.82+.34*fract(sin(floor(vR.y*1.9)*91.7)*437.5))*(1.-.6*smoothstep(.1,.02,min(p,1.-p))); }\n" +
        " else { vec2 u=abs(fract(vW.xz*.42)-.5); c*=(.9+.16*step(.25,fract(dot(floor(vW.xz*.42),vec2(.5)))))*(1.-.2*smoothstep(.47,.495,max(u.x,u.y))*smoothstep(60.,14.,length(vViewPosition)))*(1.-.22*smoothstep(.93,.97,ax)); } diffuseColor.rgb=c; }" });
    var PT = {}, antreP = [], kerjaP = null;
    function lodPetak(ix, iz, px, pz) { var dx = Math.max(0, Math.abs((ix + .5) * TL - px) - TL / 2), dz = Math.max(0, Math.abs((iz + .5) * TL - pz) - TL / 2), d = Math.hypot(dx, dz); return d > JAUH ? -1 : d < 36 ? 0 : d < 190 ? 1 : 2; }
    var JAUH = 560;
    function* buatPetak(ix, iz, lod) { /* dicicil: yield tiap beberapa baris */
      var X0 = ix * TL, Z0 = iz * TL, n, dalam = true, i, j, k, a; for (i = 0; i < 9 && dalam; i++) if (tepi(X0 + (i % 3) * 100, Z0 + (i / 3 | 0) * 100) > -34) dalam = false; if (dalam) lod = 3; n = NL[lod];
      var w = n + 1, sl = TL / n, sg = RT[ix * 4096 + iz] || [], NV = w * w + 4 * w, br = [], vb = NV; if (lod < 3) sg.forEach(function (s) { br.push(s); vb += RU[JE[s]].jemb || lod === 2 ? 4 : 12; }); var pt = lod < 3 && RP[ix * 4096 + iz] || []; vb += pt.length * 2; var simp = []; if (lod < 2) P.simpul.forEach(function (q, i) { if (q.x < X0 || q.x >= X0 + TL || q.z < Z0 || q.z >= Z0 + TL) return; if (SM[i].n > 1) { simp.push(i); vb += 11 + SM[i].sd.length * 6; } }); var ptr = lod < 2 ? P.putar.filter(function (q) { return q.x >= X0 && q.x < X0 + TL && q.z >= Z0 && q.z < Z0 + TL; }) : []; vb += ptr.length * 43;
      var pos = new Float32Array(vb * 3), col = new Float32Array(vb * 3), aR = new Float32Array(vb * 4), nor = new Int8Array(vb * 3), H = new Float32Array(w * w), I = IDX[lod].slice(), c = new T.Color(), v = 0, x, z, h;
      for (i = 0; i < vb; i++) nor[i * 3 + 1] = 127;
      for (j = 0; j < w; j++) { for (i = 0; i < w; i++) H[j * w + i] = lod === 0 ? simpul(ix * n + i, iz * n + j) : P.tanah(X0 + i * sl, Z0 + j * sl, lod === 1 ? 14 : 26); if (lod < 2 && j % 3 === 2) yield; }
      for (j = 0; j < w; j++) { for (i = 0; i < w; i++) {
        k = j * w + i; x = i * sl; z = j * sl; h = H[k]; pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; a = Math.max(Math.abs(H[k + (i < n ? 1 : -1)] - h), Math.abs(H[k + (j < n ? w : -w)] - h)) / sl;
        warnaTanah(X0 + x, Z0 + z, h, a, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; if (h > .6) { aR[k * 4 + 3] = P.sawah(X0 + x, Z0 + z, tepi(X0 + x, Z0 + z)) * (a > .12 ? 0 : 1); }
      } if (lod < 2 && j % 4 === 3) yield; }
      v = w * w; [[0, 1], [n * w, 1], [0, w], [n, w]].forEach(function (q) { for (var i = 0; i < w; i++) { var k = q[0] + q[1] * i; for (var t = 0; t < 3; t++) { pos[v * 3 + t] = pos[k * 3 + t]; col[v * 3 + t] = col[k * 3 + t]; } pos[v * 3 + 1] -= sl * .5; v++; } });
      var isi = function (x, y, z, c, u, s, jn, mk) { pos[v * 3] = x - X0; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z - Z0; col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; aR[v * 4] = u; aR[v * 4 + 1] = s; aR[v * 4 + 2] = jn; aR[v * 4 + 3] = mk; return v++; };
      var c1 = new T.Color(), c2 = new T.Color(), c3 = new T.Color();
      for (k = 0; k < br.length; k++) {
        i = br[k]; var e = RU[JE[i]], hw = e.hw, b = i + 1, s1 = JS[i], s2 = JS[b], L = JS[e.awal + e.x.length - 1], lo = POT[JE[i] * 2], hi = L - POT[JE[i] * 2 + 1]; if (s2 <= lo || s1 >= hi) continue; /* jalan kecil mulai dari pinggir jalan besar, tidak menimpanya */
        var f1 = s1 < lo ? (lo - s1) / (s2 - s1) : 0, f2 = s2 > hi ? (hi - s1) / (s2 - s1) : 1, basah = tepi((JX[i] + JX[b]) / 2, (JZ[i] + JZ[b]) / 2), jn = e.kelas === "kampung" || e.dermaga && basah < 4 ? 3 : e.kelas === "setapak" ? 2 : 1, U2 = [f1, f2].map(function (f) { return { x: lerp(JX[i], JX[b], f), y: lerp(JY[i], JY[b], f) + .02, z: lerp(JZ[i], JZ[b], f), nx: lerp(NX[i], NX[b], f), nz: lerp(NZ[i], NZ[b], f), s: lerp(s1, s2, f), m: jn > 1 ? jn : 1 + .45 * lerp(MK[i], MK[b], f), k: lerp(MS[i * 2], MS[b * 2], f), n: lerp(MS[i * 2 + 1], MS[b * 2 + 1], f) }; }), A = U2[0], B = U2[1];
        c1.copy(hw < 4 ? WT.bahuT : WT.bahu); c2.setRGB(WJ[i * 3], WJ[i * 3 + 1], WJ[i * 3 + 2]); c3.setRGB(WJ[b * 3], WJ[b * 3 + 1], WJ[b * 3 + 2]); if (jn === 3) { c2.copy(KR.kampung[0]); c3.copy(c2); }
        var p = isi(A.x - A.nx * hw, A.y, A.z - A.nz * hw, c2, -1, A.s, A.m, A.k); isi(A.x + A.nx * hw, A.y, A.z + A.nz * hw, c2, 1, A.s, A.m, A.n); isi(B.x - B.nx * hw, B.y, B.z - B.nz * hw, c3, -1, B.s, B.m, B.k); isi(B.x + B.nx * hw, B.y, B.z + B.nz * hw, c3, 1, B.s, B.m, B.n); I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
        if (!(e.jemb || lod === 2)) [-1, 1].forEach(function (sd) { var tq = sd < 0 ? 0 : 1; if (TT[i * 2 + tq] || TT[b * 2 + tq]) return; var o = hw + (jn === 3 || e.layang ? .01 : 1.3), p = isi(A.x + A.nx * hw * sd, A.y - .01, A.z + A.nz * hw * sd, c1, .9, A.s, 2, 0); isi(A.x + A.nx * o * sd, A.y - .5, A.z + A.nz * o * sd, c1, 1, A.s, 2, 0); isi(B.x + B.nx * hw * sd, B.y - .01, B.z + B.nz * hw * sd, c1, .9, B.s, 2, 0); isi(B.x + B.nx * o * sd, B.y - .5, B.z + B.nz * o * sd, c1, 1, B.s, 2, 0); if (sd < 0) I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); else I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); });
        if (k % 60 === 59) yield;
      }
      var kipas = function (P, w, jn) { /* poligon kipas; titik pertama = pusat; menghadap ke atas */ var o = v, a = P[1], b = P[2], q = P[0], t = (a[2] - q[2]) * (b[0] - q[0]) - (a[0] - q[0]) * (b[2] - q[2]) > 0; P.forEach(function (q) { isi(q[0], q[1], q[2], w, 0, 0, jn, 0); }); for (var i = 1; i < P.length - 1; i++) t ? I.push(o, o + i, o + i + 1) : I.push(o, o + i + 1, o + i); };
      simp.forEach(function (id) { /* penutup simpang dan sudut bulatnya */
        var q = P.simpul[id], m = SM[id], e = m.L[0], y = (e.a === id ? e.y[0] : e.y[e.y.length - 1]) + .03, L = [[q.x, y, q.z]]; for (var i = 0; i <= 9; i++) L.push([q.x + Math.cos(i * .69813) * m.hw, y, q.z + Math.sin(i * .69813) * m.hw]); kipas(L, m.w, 1);
        m.sd.forEach(function (S) { kipas(S.map(function (t) { return [t[0], t[1] + .026, t[2]]; }), m.w, 1); });
      });
      ptr.forEach(function (q) { var L = [[q.x, q.y + .03, q.z]], w = wk(q.e), i, p; for (i = 0; i <= 14; i++) L.push([q.x + Math.cos(i * .4488) * q.r, q.y + .03, q.z + Math.sin(i * .4488) * q.r]); kipas(L, w, 1); p = v; c1.copy(WT.bahuT); for (i = 0; i < 14; i++) { var a = Math.cos(i * .4488), b = Math.sin(i * .4488); isi(q.x + a * q.r * .995, q.y - .03, q.z + b * q.r * .995, c1, .9, i, 2, 0); isi(q.x + a * (q.r + 1.3), q.y - .5, q.z + b * (q.r + 1.3), c1, 1, i, 2, 0); } for (i = 0; i < 14; i++) { a = p + i * 2; b = p + (i + 1) % 14 * 2; I.push(a, b, a + 1, a + 1, b, b + 1); } });
      for (k = 0; k < pt.length; k += 2) { var o = pt[k], nk = lod * .12; i = pt[k + 1]; [i, i + 1].forEach(function (j) { var a = Math.max(0, j - 1), b = Math.min(o.x.length - 1, j + 1), dx = o.x[b] - o.x[a], dz = o.z[b] - o.z[a], l = Math.hypot(dx, dz) || 1, y = o.y[j] + nk; dx /= l; dz /= l; [-1, 1].forEach(function (sd) { isi(o.x[j] - dz * o.hw * sd, y, o.z[j] + dx * o.hw * sd, o.w, sd, j * 3, o.jn, 0); }); }); I.push(v - 4, v - 3, v - 2, v - 3, v - 1, v - 2); }
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("aR", new T.BufferAttribute(aR, 4)); g.setAttribute("normal", new T.BufferAttribute(nor, 3, true)); g.setIndex(vb > 65535 ? new T.BufferAttribute(new Uint32Array(I), 1) : new T.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere();
      var m = new T.Mesh(g, bTanah); m.position.set(X0, 0, Z0); m.receiveShadow = true; m.updateMatrixWorld(); m.name = "medan"; return m;
    }
    function pasangPetak(q, lod, m) { var o = PT[q]; if (o && o.m) { grup.remove(o.m); o.m.geometry.dispose(); } PT[q] = { lod: lod, m: m }; grup.add(m); }

    /* ---------------- air dan langit ---------------- */
    yield;
    var airG = new T.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2), air = new T.Mesh(airG, shader("varying vec3 vW; void main(){ vec4 p=modelMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      LANGIT + "varying vec3 vW; void main(){ vec3 v=vW-cameraPosition; float r=length(v); v/=r; vec2 q=vW.xz; float dkt=smoothstep(90.,8.,r);\n" +
      "vec2 n=texture2D(uN,q*.019+uT*vec2(.005,.009)).rg+texture2D(uN,q*.071-uT*vec2(.012,.007)).gb-1.; n+=dkt*.55*(texture2D(uN,q*.26+uT*vec2(.03,-.022)).rg-.5); float am=mix(.21,.06,smoothstep(8.,190.,r)); vec3 N=normalize(vec3(n.x*am,1.,n.y*am));\n" +
      "vec3 f=reflect(v,N); f.y=abs(f.y)+.004; float fr=.2+.8*pow(1.-max(dot(-v,N),0.),3.); vec3 dl=warnaAir(q)*(.62+.55*texture2D(uN,q*.008).r)*(.35+.65*clamp(uSi+.25,0.,1.));\n" +
      "vec3 lg=langit(normalize(f),0.); vec2 ja=texture2D(uJA,(q-uJB.xy)*uJB.zw).rg; lg=mix(lg,uA*1.15,mix(.36,.32,max(ja.r,ja.g))); lg*=mix(vec3(1.04,.97,.9),vec3(1.),max(ja.r,ja.g)); vec3 c=mix(dl,lg*lg*mix(vec3(1.),vec3(.7,.69,.6),clamp(uSi*1.2-.2,0.,1.)),clamp(fr,0.,.8)); float k=max(dot(normalize(f),uS),0.); c+=uMt*uSi*(pow(k,520.)*1.8+pow(k,60.)*.22)*smoothstep(.35,.62,n.x*.5+.5+dkt*.05); c=mix(c,kabutB(dot(v,uS)),tebal(r)); gl_FragColor=vec4(c,mix(.7,1.,clamp(fr*1.6+r*.004,0.,1.)));" + AKHIR + "}", { transparent: true, depthWrite: false }));
    air.frustumCulled = false; air.renderOrder = 2; air.name = "air"; grup.add(air); buang.push(airG);
    var kamera = null, kubahG = new T.SphereGeometry(1, 24, 16), kubah = new T.Mesh(kubahG, shader("varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }", LANGIT + "varying vec3 vD; void main(){ gl_FragColor=vec4(langit(normalize(vD),1.),1.);" + AKHIR + "}", { side: T.BackSide, depthWrite: false }));
    kubah.frustumCulled = false; kubah.renderOrder = 9; kubah.name = "langit"; grup.add(kubah); buang.push(kubahG);
    kubah.onBeforeRender = function (R, A, K) { kamera = K; if (!A.fog) A.fog = kabut; if (!R.shadowMap.enabled && !D.tanpaBayangan) { R.shadowMap.enabled = true; } };

    /* ---------------- sinar lampu: genangan cahaya di tanah dan pijar di tiang ---------------- */
    yield;
    var vSinar = function (datar) { return "varying vec2 vU; varying vec3 vC; varying float vJ; void main(){ vU=position.xy*2.; vC=instanceColor; " + (datar ? "vec4 c=modelViewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);" : "vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*length(instanceMatrix[0].xyz); c.z+=.2;") + " vJ=length(c.xyz); gl_Position=projectionMatrix*c; }"; };
    var fSinar = SERAGAM + "varying vec2 vU; varying vec3 vC; varying float vJ; void main(){ float r=dot(vU,vU); if(r>1.) discard; r=1.-r; gl_FragColor=vec4(vC*uNy*(pow(r,7.)*.8+r*r*r*.17)*(1.-tebal(vJ*.8)),1.);" + AKHIR + "}", aditif = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }, kotakS = new T.PlaneGeometry(1, 1); buang.push(kotakS);
    kolam("sinarT", kotakS, shader(vSinar(1), fSinar, Object.assign({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, aditif)), 80); kolam("sinarK", kotakS, shader(vSinar(0), fSinar, aditif), 130); KL.sinarT.renderOrder = KL.sinarK.renderOrder = 4;
    function taruhK(n, x, y, z, ry, sk, r, g, b, rx, sx, sz) { var m = KL[n], i = m.count; if (i >= m.cap) return; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, 0)), _s.set(sk * (sx || 1), sk, sk * (sz || 1))); _m.toArray(m.instanceMatrix.array, i * 16); m.instanceColor.array[i * 3] = r; m.instanceColor.array[i * 3 + 1] = g; m.instanceColor.array[i * 3 + 2] = b; m.count = i + 1; }
    function kirimK(n) { var m = KL[n]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
    function susunSinar(px, pz) {
      KL.sinarT.count = KL.sinarK.count = 0; if (U.uNy.value > .4) for (var i = 0; i < LM.length; i++) { var o = LM[i], a = o.gx - px, b = o.gz - pz, d = a * a + b * b; if (d > 48400) continue; if (d < 14400 && !o.air) taruhK("sinarT", o.gx, o.y + .16, o.gz, 0, 17, .5, .32, .13); taruhK("sinarK", o.gx, o.y + 6.85, o.gz, 0, d < 14400 ? 2.6 : 4, .8, .56, .28); }
      kirimK("sinarT"); kirimK("sinarK");
    }

    /* ---------------- papan penunjuk arah dan gapura kecamatan ---------------- */
    yield;
    var PAPAN = [], bPapan = [], tiangP = [];
    function atlas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; buang.push(t); return { c: c, x: c.getContext("2d"), t: t }; }
    var FN = "'Bricolage Grotesque','Plus Jakarta Sans',system-ui,sans-serif";
    function muat(x, t, max, u, tebal) { do { x.font = tebal + " " + u + "px " + FN; u--; } while (x.measureText(t).width > max && u > 8); }
    /* ke mana tiap cabang menuju: Dijkstra dari simpul, dicatat ruas pertamanya */
    function cabang(s) {
      var g = {}, awal = {}, H = timbunan(), q, i, n; g[s] = 0; H.masuk(0, s);
      while (H.isi()) { q = H.keluar(); n = q[1]; if (q[0] > g[n] + 1e-6) continue; for (i = 0; i < P.simpul[n].ru.length; i++) { var id = P.simpul[n].ru[i], e = RU[id], m = e.a === n ? e.b : e.a, c = g[n] + e.L * (e.jemb === "feri" ? 2 : e.hw < 3.5 ? 1.4 : 1); if (e.dermaga || e.kelas === "kampung") continue; if (g[m] == null || c < g[m] - 1e-6) { g[m] = c; awal[m] = n === s ? id : awal[n]; H.masuk(c, m); } } }
      return { g: g, awal: awal };
    }
    (function () {
      var dekatS = function (x, z) { var b = 0, bd = 1e9; P.simpul.forEach(function (n, i) { if (!n.ru.length) return; var d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = i; } }); return b; };
      var TJ = KEC.filter(function (k) { return k.nama !== "Muara Wis"; }).map(function (k) { return { nama: k.nama, s: dekatS(k.x, k.z) }; }); [["Samarinda", 117.1267, -.4846], ["Balikpapan", 116.8802, -1.1696], ["Kutai Barat", 116.322, -.7009], ["Bontang", 117.3653, -.0003]].forEach(function (k) { var p = P.geser(k[1], k[2]); TJ.push({ nama: k[0], s: dekatS(p.x, p.z) }); });
      [["Museum Mulawarman", "museum-mulawarman"], ["Pulau Kumala", "jembatan-repo-repo"], ["Stadion Aji Imbut", "stadion-aji-imbut"], ["Waduk Panji", "waduk-panji"]].forEach(function (k) { var t = P.tempat.filter(function (t) { return t.id === k[1]; })[0]; TJ.push({ nama: k[0], s: dekatS(t.sx, t.sz), kota: 1 }); });
      var A = atlas(1024, 1536), n = 0, sudah = [], bs = 48;
      P.simpul.map(function (q, i) { var b = 0; q.ru.forEach(function (r) { var e = RU[r]; if (!e.dermaga && e.hw >= (Math.hypot(q.x, q.z) < 560 ? 4 : 3.6)) b++; }); return { i: i, q: q, b: b, d: Math.hypot(q.x, q.z) }; }).filter(function (o) { return o.b > 2; }).map(function (o) { var m = 0; o.q.ru.forEach(function (r) { if (RU[r].hw > 4.5) m++; }); o.u = o.d < 560 ? m > 1 ? 3 : -1 : 1 + m / 9; return o; }).filter(function (o) { return o.u > 0; }).sort(function (a, b) { return b.u - a.u; }).forEach(function (o) {
        if (n >= bs || sudah.some(function (s) { return Math.hypot(s.x - o.q.x, s.z - o.q.z) < 75; })) return; sudah.push(o.q); var cb = cabang(o.i);
        o.q.ru.forEach(function (r) {
          var e = RU[r]; if (n >= bs || e.hw < 3.6 || e.jemb || e.dermaga || e.L < 34) return; var blk = e.a !== o.i, k = e.x.length - 1, S = 0, i = blk ? k : 0, st = blk ? -1 : 1; while (S < 24 && i + st >= 0 && i + st <= k) { S += Math.hypot(e.x[i + st] - e.x[i], e.z[i + st] - e.z[i]); i += st; }
          var i2 = i - st, hx = e.x[i2] - e.x[i], hz = e.z[i2] - e.z[i], l = Math.hypot(hx, hz) || 1, baris = []; hx /= l; hz /= l; var mx = o.q.x - e.x[i], mz = o.q.z - e.z[i]; l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l;
          o.q.ru.forEach(function (r2) { if (r2 === r) return; var f = RU[r2]; if (f.dermaga) return; var b2 = f.a !== o.i, m = f.x.length - 1, u = Math.min(m, 3), ox = f.x[b2 ? m - u : u] - o.q.x, oz = f.z[b2 ? m - u : u] - o.q.z, sd = Math.atan2(mx * oz - mz * ox, mx * ox + mz * oz), T2 = TJ.filter(function (t) { return cb.awal[t.s] === r2 && cb.g[t.s] > 25 && !(t.kota && o.d > 560) && !(t.nama === "Tenggarong" && o.d < 420); }).sort(function (a, b) { return cb.g[a.s] - cb.g[b.s]; });
            if (T2.length) baris.push({ sd: Math.abs(sd) < .6 ? 0 : sd > 0 ? 1 : -1, t: T2.map(function (t) { return t.nama; }), g: cb.g[T2[0].s] }); });
          if (!baris.length) return; var L = []; baris.forEach(function (b) { L.push([b.sd, b.t[0]]); }); if (baris.length < 3) baris.forEach(function (b) { if (b.t[1] && L.length < 3) L.push([b.sd, b.t[1]]); }); L = L.slice(0, 3).sort(function (a, b) { return a[0] === 0 ? -1 : b[0] === 0 ? 1 : a[0] - b[0]; });
          var cx = (n % 4) * 256, cy = Math.floor(n / 4) * 128, x = A.x; x.fillStyle = "#0c6a47"; x.fillRect(cx, cy, 256, 128); x.strokeStyle = "#f4f6ef"; x.lineWidth = 4; x.strokeRect(cx + 6, cy + 6, 244, 116); x.fillStyle = "#f4f6ef"; x.textBaseline = "middle";
          L.forEach(function (b, k) { var h = 112 / L.length, y = cy + 8 + h * (k + .5), ax = b[0] > 0 ? cx + 231 : cx + 26; x.save(); x.translate(ax, y); x.rotate(b[0] * Math.PI / 2); x.beginPath(); x.moveTo(0, -13); x.lineTo(10, 0); x.lineTo(3.5, 0); x.lineTo(3.5, 13); x.lineTo(-3.5, 13); x.lineTo(-3.5, 0); x.lineTo(-10, 0); x.fill(); x.restore(); muat(x, b[1], 196, 30, 700); x.textAlign = b[0] > 0 ? "right" : "left"; x.fillText(b[1], b[0] > 0 ? cx + 212 : cx + 45, y + 1); });
          var px = e.x[i] + hz * (e.hw + 1.7), pz = e.z[i] - hx * (e.hw + 1.7), py = e.y[i], ry = Math.atan2(-hx, -hz); var q3 = cari(px, pz); if (q3 && q3.d < q3.e.hw + .6) return; PAPAN.push({ x: px, z: pz, tuju: L }); tiangP.push([px, py, pz, ry, 0]); bPapan.push([px, py + 4.1, pz, ry, 4.2, 2.1, cx / 1024, 1 - cy / 1536, .25, 128 / 1536, .1]); daftarTb({ x: px, z: pz, r: .25 }); lapangkan(px, pz, 2.5); lapangkan(px - hx * 8, pz - hz * 8, 1); lapangkan(px - hx * 17, pz - hz * 17, -.5); n++;
        });
      }); D.papan = PAPAN;
      /* gapura */
      var B = atlas(1024, 1536), i0 = 0; D.gerbang = []; var awal = P.tempat[0], kosongDi = function (x, z) { return Math.min.apply(null, HAL.map(function (t) { return Math.hypot(t.x - x, t.z - z) - t.R; })); };
      var bPap2 = [], gp = []; KEC.forEach(function (k) {
        var x = B.x, r, i, S = 0, b = null, bn = -1e9, e; if (k.nama === "Tenggarong") { e = P.geser(117.01415, -.475); r = [{ x: 0, z: 0 }]; e = P.dekatJalan(e.x, e.z, function (e) { return e.id === "k103"; }); b = { x: e.x, z: e.z, dx: e.x < 0 ? 0 : 0, dz: 0 }; var l0 = e.e.x.length; b.dx = e.e.x[l0 - 3] - e.x; b.dz = e.e.z[l0 - 3] - e.z; if (b.dz > 0) { b.dx = -b.dx; b.dz = -b.dz; } }
        else { r = P.rute(awal.sx, awal.sz, { x: k.x, z: k.z }); for (i = r.length - 1; i > 1; i--) { S += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); if (S < (k.nama === "Muara Wis" ? 4 : 26) || r[i].moda !== "jalan") continue; if (S > 175) break; e = cari(r[i].x, r[i].z); if (!e || e.e.jemb || e.e.dermaga || e.e.layang) continue; var sk = -Math.abs(S - 85) * .4 + Math.min(20, kosongDi(r[i].x, r[i].z)) + Math.min(30, P.dekatBentang(r[i].x, r[i].z)) + (tepi(r[i].x, r[i].z) > 12 ? 6 : 0) + Math.min(14, Math.min(Math.hypot(P.simpul[e.e.a].x - r[i].x, P.simpul[e.e.a].z - r[i].z), Math.hypot(P.simpul[e.e.b].x - r[i].x, P.simpul[e.e.b].z - r[i].z))); var gx = r[i].x - r[i - 1].x, gz = r[i].z - r[i - 1].z, gl = Math.hypot(gx, gz) || 1, g1 = e.e.hw + 1.5, g2 = e.e.hw; [-g1, g1].forEach(function (u) { var q = cari(r[i].x - gz / gl * u, r[i].z + gx / gl * u); if (q && q.d < q.e.hw + 1) sk -= 60; }); if (sk > bn) { bn = sk; b = { x: r[i].x, z: r[i].z, dx: r[i].x - r[i - 1].x, dz: r[i].z - r[i - 1].z }; } } }
        if (!b) return; var l = Math.hypot(b.dx, b.dz) || 1, q = cari(b.x, b.z), ar = Math.atan2(b.dx / l, b.dz / l), hw = q ? q.e.hw : 4, y = q ? q.y : tinggi(b.x, b.z), cx = (i0 % 2) * 512, cy = Math.floor(i0 / 2) * 128; if (q) { ar = Math.atan2(q.dx, q.dz); if (Math.cos(ar - Math.atan2(b.dx, b.dz)) < 0) ar += Math.PI; }
        D.gerbang.push({ nama: k.nama, x: b.x, z: b.z, arah: ar }); tulis(x, cx, cy, "Selamat Datang di", (/^Teng/.test(k.nama) ? "" : "") + k.nama); var sx = (hw + 1.5) / 6.3; gp.push([b.x, y, b.z, ar, sx]);
        bPap2.push([b.x - Math.sin(ar) * .32, y + 6.55, b.z - Math.cos(ar) * .32, ar + Math.PI, 8.6 * sx, 2.15, cx / 1024, 1 - cy / 1536, .5, 128 / 1536], [b.x + Math.sin(ar) * .32, y + 6.55, b.z + Math.cos(ar) * .32, ar, 8.6 * sx, 2.15, .5, 1 - 1408 / 1536, .5, 128 / 1536]);
        [-1, 1].forEach(function (s) { daftarTb({ x: b.x + Math.cos(ar) * s * 6.3 * sx, z: b.z - Math.sin(ar) * s * 6.3 * sx, r: .75 }); lapangkan(b.x + Math.cos(ar) * s * 6.3 * sx, b.z - Math.sin(ar) * s * 6.3 * sx, 1.6); }); i0++;
      }); tulis(B.x, 512, 1408, "Sampai jumpa lagi", "Selamat Jalan"); (function (x) { x.fillStyle = "#14503f"; x.fillRect(0, 1408, 512, 128); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#f6dfa0"; muat(x, "KANTOR CAMAT", 440, 52, 800); x.fillText("KANTOR CAMAT", 256, 1440); })(B.x);
      CAMAT.forEach(function (q) { var i = D.gerbang.map(function (k) { return k.nama; }).indexOf(q.n), o = q.o, c = Math.cos(o.a), s = Math.sin(o.a), x = o.x - 4 * c + 5.4 * s, z = o.z + 4 * s + 5.4 * c; bPap2.push([x, o.y + 1.72, z, o.a, 4.6, .52, 0, 1 - 1412 / 1536, .5, 56 / 1536], [x, o.y + 1.1, z, o.a, 4.6, .66, (i % 2) * .5 + 16 / 1024, 1 - (Math.floor(i / 2) * 128 + 47) / 1536, 480 / 1024, 68 / 1536]); });
      function tulis(x, cx, cy, a, b) { x.fillStyle = "#14503f"; x.fillRect(cx, cy, 512, 128); x.strokeStyle = "#f0b52c"; x.lineWidth = 6; x.strokeRect(cx + 8, cy + 8, 496, 112); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#f6dfa0"; muat(x, a, 420, 27, 600); x.fillText(a, cx + 256, cy + 33); x.fillStyle = "#fffaf0"; muat(x, b, 456, 60, 800); x.fillText(b, cx + 256, cy + 80); }
      function lembar(L, at) { var p = [], u = [], nr = [], I = []; L.forEach(function (q, k) { var c = Math.cos(q[3]), s = Math.sin(q[3]), o = q[10] || 0; [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]].forEach(function (f) { p.push(q[0] + c * f[0] * q[4] + s * o, q[1] + f[1] * q[5], q[2] - s * f[0] * q[4] + c * o); nr.push(s, 0, c); u.push(q[6] + (f[0] + .5) * q[8], q[7] - (.5 - f[1]) * q[9]); }); k *= 4; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); });
        var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nr, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); g.setIndex(I); buang.push(g); at.t.needsUpdate = true; var m = new T.Mesh(g, bahan({ peta: at.t, terang: .22 })); m.frustumCulled = false; m.name = "papan"; grup.add(m); }
      lembar(bPapan, A); lembar(bPap2, B);
      var r = new Rakit(); r.batang(BETON, 0, -.6, 0, 0, 5.2, 0, .1, .1, 5).kotak(W("#c3cbc7"), 4.3, 2.2, .1, 0, 4.1, 0, 0, 0, 0, 1, 1).kotak(W("#8f9a96"), 4, .1, .14, 0, 4.6, -.04, 0, 0, 0, 1, 1).kotak(W("#8f9a96"), 4, .1, .14, 0, 3.6, -.04, 0, 0, 0, 1, 1); kolam("tiangP", r.jadi(), bSudut, tiangP.length, 1);
      r = new Rakit(); var hj = W("#1f6b52"); r.kembar(function (k) {
        r.kotak(BETON, 1.35, 1.2, 1.35, k * 6.3, .2, 0).kotak(W("#6f4429"), .74, 7.4, .74, k * 6.3, 4, 0); for (var i = 0; i < 5; i++) r.kotak([KUNING, hj, KUNING][i % 3], .84, .24, .84, k * 6.3, 1.5 + i * 1.1, 0); r.kotak(LAMPU, .5, .6, .5, k * 5.1, 4.9, 0).kotak(HITAM, .56, .1, .56, k * 5.1, 5.25, 0);
        r.sisi(hj, [[-1, 7.6], [0, 9], [1, 7.6]], 2.4, 0, k * 6.3).batang(KUNING, k * 6.3, 8.8, 0, k * 6.3, 9.9, 0, .13, .02, 4).batang(KUNING, k * 5.1, 8.3, 0, k * 6, 9.1, 0, .1, .02, 4); });
      r.kotak(W("#6f4429"), 13, .5, .6, 0, 7.8, 0, 0, 0, 0, 1, 1).kotak(W("#6f4429"), 13, .3, .5, 0, 5.3, 0, 0, 0, 0, 1, 1).kotak(KUNING, 9, 2.4, .5, 0, 6.55, 0).sisi(hj, [[-1.3, 8], [0, 9.6], [1.3, 8]], 8.6).batang(KUNING, 0, 9.4, 0, 0, 10.8, 0, .16, .02, 4); kolam("gapura", r.jadi(), bSudut, 22, 1);
      D.susunTiang = function (px, pz) { KL.tiangP.count = KL.gapura.count = 0; tiangP.forEach(function (q) { if (Math.abs(q[0] - px) < 210 && Math.abs(q[2] - pz) < 210) taruhK("tiangP", q[0], q[1], q[2], q[3], 1, 1, 1, 1); }); gp.forEach(function (q) { if (Math.abs(q[0] - px) < 330 && Math.abs(q[2] - pz) < 330) taruhK("gapura", q[0], q[1], q[2], q[3], 1, 1, 1, 1, 0, q[4], 1); }); kirimK("tiangP"); kirimK("gapura"); };
    })();

    /* ---------------- jembatan, dermaga, dan feri ---------------- */
    yield;
    var BNG = []; /* {m, x, z, r}: bentang yang disembunyikan bila jauh */
    function rangka(X, Y, Z) { /* titik pada garis: s = jarak susur, u = ke kanan, h = naik */
      var S = [0], n = X.length - 1, i, ox = X[n >> 1], oz = Z[n >> 1]; for (i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]));
      return { L: S[n], ox: ox, oz: oz, at: function (s, u, h) { s = jepit(s, 0, S[n]); var i = 0; while (i < n - 1 && S[i + 1] < s) i++; var f = (s - S[i]) / (S[i + 1] - S[i] || 1), dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], l = Math.hypot(dx, dz) || 1; return V(X[i] + dx * f - dz / l * u - ox, Y[i] + (Y[i + 1] - Y[i]) * f + h, Z[i] + dz * f + dx / l * u - oz); } };
    }
    function dirikan(r, k, bayang) { var m = new T.Mesh(r.jadi(), bSudut); m.position.set(k.ox, 0, k.oz); m.castShadow = bayang !== false; m.receiveShadow = true; m.name = "bentang"; grup.add(m); BNG.push({ m: m, x: k.ox, z: k.oz, r: k.L / 2 }); return m; }
    function susur(k, r, w, u, h, l, t, ds, s0, s1) { for (var s = s0 || 0, e = s1 || k.L; s < e - .1; s += ds) r.balok(w, k.at(s, u, h), k.at(Math.min(e, s + ds), u, h), l, t); }
    var terbuka = null; /* fn(titik) -> true bila titik itu di badan jalan lain */
    function carikanLain(e) { var L = []; [e.a, e.b].forEach(function (n) { SM[n].dkt.forEach(function (f) { if (f !== e && L.indexOf(f) < 0) { L.push(f); [f.a, f.b].forEach(function (m) { if (f.L < 24) SM[m].L.forEach(function (g) { if (g !== e && L.indexOf(g) < 0) L.push(g); }); }); } }); }); return function (x, z) { return L.some(function (f) { for (var i = 0; i < f.x.length - 1; i++) { var dx = f.x[i + 1] - f.x[i], dz = f.z[i + 1] - f.z[i], l = dx * dx + dz * dz || 1e-9, t = jepit(((x - f.x[i]) * dx + (z - f.z[i]) * dz) / l, 0, 1); if (Math.hypot(x - f.x[i] - dx * t, z - f.z[i] - dz * t) < f.hw + .15) return true; } return false; }); }; }
    function dekJembatan(k, r, hw, w, rel1, rel2, tebal) { /* pelat, pagar dua susun, tiang pagar */
      susur(k, r, w, 0, -.08 - tebal / 2, hw * 2 + .5, tebal, 6); [-1, 1].forEach(function (d) { var u = d * (hw + .15); var buka = function (s) { var p = k.at(s, u, 0); return terbuka && terbuka(p.x + k.ox, p.z + k.oz); }, s0 = 0, s1 = k.L; while (s0 < k.L * .4 && buka(s0)) s0 += 1; while (s1 > k.L * .6 && buka(s1)) s1 -= 1; susur(k, r, rel1, u, .95, .13, .13, 6, s0, s1); susur(k, r, rel2, u, .55, .08, .08, 6, s0, s1); for (var s = s0; s <= s1 + .1; s += 3) r.balok(rel1, k.at(s, u, -.1), k.at(s, u, 1), .12); });
    }
    function pelengkung(k, r, hw, o) { /* pelengkung baja di kedua sisi; o.ganda = bersusun rangka */
      var n = o.n, a = o.a * k.L, L = k.L - 2 * a, y = function (t) { return o.kaki + (o.puncak - o.kaki) * (1 - Math.pow(2 * t - 1, 2)); }, i, p = [[], []], q = [[], []];
      [-1, 1].forEach(function (d, g) { for (i = 0; i <= n; i++) { var t = i / n, m = lerp(1.1, .35, o.miring ? 1 - Math.pow(2 * t - 1, 2) : 0); p[g].push(k.at(a + L * t, d * (hw + m), y(t))); if (o.ganda) q[g].push(k.at(a + L * t, d * (hw + m), y(t) + o.ganda * (.45 + .55 * (1 - Math.abs(2 * t - 1))))); }
        for (i = 0; i < n; i++) { r.balok(o.w1, p[g][i], p[g][i + 1], o.t, o.t * 1.25); if (o.ganda) { r.balok(o.w1, q[g][i], q[g][i + 1], o.t * .8, o.t * .8); r.balok(o.w2, i % 2 ? p[g][i] : q[g][i], i % 2 ? q[g][i + 1] : p[g][i + 1], o.t * .4); } if (o.ganda && i) r.balok(o.w2, p[g][i], q[g][i], o.t * .4); if (i && y(i / n) > 1.4) r.balok(o.w2, k.at(a + L * i / n, d * (hw + .75), .2), p[g][i], .13); } });
      for (i = 1; i < n; i++) if (y(i / n) > 5.6) { r.balok(o.w1, p[0][i], p[1][i], o.t * .55); if (i < n - 1 && y((i + 1) / n) > 5.6) r.balok(o.w2, p[i % 2][i], p[1 - i % 2][i + 1], .22); }
    }
    function pilar(k, r, s, hw, w) { var b = k.at(s, 0, -.8); if (b.y < .6) return; r.kotak(w, hw * 2 + 1, .9, 2, b.x, b.y - .3, b.z, 0, Math.atan2(k.at(s + 1, 0, 0).x - b.x, k.at(s + 1, 0, 0).z - b.z)); [-1, 1].forEach(function (d) { var a = k.at(s, d * hw * .62, 0); r.batang(w, a.x, -7, a.z, a.x, b.y - .5, a.z, .8, .7, 7); }); }
    RU.forEach(function (e) {
      if (e.jemb === "feri" || !e.jemb && !e.layang) return; var k = rangka(e.x, e.y, e.z), r = new Rakit(), hw = e.hw, i, nm = e.namaJemb, mr = W("#c9352a"), pt = PUTIH; terbuka = carikanLain(e);
      if (e.layang) { for (var s = 0; s < k.L - 4; s += 40) { var n1 = Math.round(s / 5), n2 = Math.min(e.x.length - 1, n1 + 8); if (n2 - n1 < 2) break; var k2 = rangka(e.x.slice(n1, n2 + 1), e.y.slice(n1, n2 + 1), e.z.slice(n1, n2 + 1)), r2 = new Rakit(); dekJembatan(k2, r2, hw, BETON, W("#d6d2c4"), W("#d6d2c4"), .6); pilar(k2, r2, k2.L * .25, hw, BETON); pilar(k2, r2, k2.L * .75, hw, BETON); dirikan(r2, k2); } return; }
      if (e.jemb === "kecil") { dekJembatan(k, r, hw, BETON, e.sungai === "tenggarong" ? W("#e6b93a") : pt, e.sungai === "tenggarong" ? W("#2f8f6a") : mr, .8); pilar(k, r, k.L * .33, hw, BETON); pilar(k, r, k.L * .67, hw, BETON); dirikan(r, k); return; }
      if (nm === "Jembatan Kartanegara") { /* pelengkung baja merah dengan penggantung putih */
        dekJembatan(k, r, hw, W("#8f8c84"), mr, pt, 1.1); pelengkung(k, r, hw, { n: 16, a: .06, kaki: -2.2, puncak: 17.5, t: .95, w1: mr, w2: pt, miring: 1 }); pilar(k, r, k.L * .07, hw + .8, W("#cfcabd")); pilar(k, r, k.L * .93, hw + .8, W("#cfcabd"));
        [0, k.L].forEach(function (s) { [-1, 1].forEach(function (d) { var a = k.at(s, d * (hw + 1), 0); r.kotak(W("#e9e3d2"), 1.1, 4.6, 1.1, a.x, a.y + 1.7, a.z, 0, 0, 0, .8).kotak(LAMPU, .7, .6, .7, a.x, a.y + 4.3, a.z).kotak(mr, 1.2, .3, 1.2, a.x, a.y + 3.4, a.z); }); });
      } else if (nm === "Jembatan Martadipura") { dekJembatan(k, r, hw, W("#8b8d8c"), W("#9fb4b8"), W("#9fb4b8"), .9); pelengkung(k, r, hw, { n: 14, a: .05, kaki: .2, puncak: 9.4, ganda: 2.5, t: .62, w1: W("#7f9aa3"), w2: W("#b4c4c6") }); pilar(k, r, k.L * .06, hw + .8, BETON); pilar(k, r, k.L * .94, hw + .8, BETON); }
      else if (/Mahkota/.test(nm)) { /* cable-stayed dua menara */
        dekJembatan(k, r, hw, W("#a3a19a"), pt, pt, 1); [.27, .73].forEach(function (f) { var s = k.L * f; [-1, 1].forEach(function (d) { r.balok(W("#e4dfd2"), k.at(s, d * (hw + 1.5), -9), k.at(s, d * 1.1, 21), 1.05); for (var j = 1; j < 6; j++) [-1, 1].forEach(function (q) { r.balok(KUNING, k.at(s, d * 1.2, 20.5 - j * 1.4), k.at(s + q * j * k.L * .044, d * (hw + .3), .2), .1); }); }); r.balok(W("#e4dfd2"), k.at(s, -1.4, 20.6), k.at(s, 1.4, 20.6), 1).balok(W("#e4dfd2"), k.at(s, -hw - 1.2, -1.4), k.at(s, hw + 1.2, -1.4), .9); });
      } else if (/Kembar/.test(nm)) { /* rangka baja kotak */
        var b1 = W("#c99a3a"), b2 = W("#a77d30"), nn = 18, y = 6.2; dekJembatan(k, r, hw, W("#8f8c84"), b1, b1, 1); [-1, 1].forEach(function (d) { for (i = 0; i < nn; i++) { var s1 = k.L * i / nn, s2 = k.L * (i + 1) / nn, u = d * (hw + .5); if (i && i < nn - 1) r.balok(b1, k.at(s1, u, y), k.at(s2, u, y), .42); r.balok(b2, k.at(i % 2 ? s2 : s1, u, .1), k.at(i % 2 ? s1 : s2, u, y), .3); if (d > 0 && i && i % 2) r.balok(b2, k.at(s1, -u, y), k.at(s1, u, y), .3); } }); [.2, .4, .6, .8].forEach(function (f) { pilar(k, r, k.L * f, hw, BETON); });
      } else if (/Ulu/.test(nm)) { dekJembatan(k, r, hw, W("#98968e"), W("#3f7fb0"), pt, 1); pelengkung(k, r, hw, { n: 14, a: .16, kaki: -1.4, puncak: 13, t: .8, w1: W("#3f7fb0"), w2: pt, miring: 1 }); [.16, .84].forEach(function (f) { pilar(k, r, k.L * f, hw + .6, BETON); }); }
      else { dekJembatan(k, r, hw, W("#9b988f"), /27/.test(nm) ? mr : W("#3f8f7a"), pt, 1); [.2, .5, .8].forEach(function (f) { pilar(k, r, k.L * f, hw, BETON); }); }
      dirikan(r, k);
    });
    TURAP.forEach(function (o) { /* turap beton, pagar kuning-hijau, dan bangku menghadap sungai */
      for (var a = 0; a < o.x.length - 1; a += 16) { var b = Math.min(o.x.length - 1, a + 16), r = new Rakit(), ox = o.x[a], oz = o.z[a], i, kn = W("#e6b93a"), hj = W("#2f8f6a"), at = function (i, u, y) { var c = Math.max(0, i - 1), d = Math.min(o.x.length - 1, i + 1), l = Math.hypot(o.x[d] - o.x[c], o.z[d] - o.z[c]) || 1; return V(o.x[i] - (o.z[d] - o.z[c]) / l * u - ox, y, o.z[i] + (o.x[d] - o.x[c]) / l * u - oz); };
        for (i = a; i < b; i++) { r.segi4(at(i + 1, 0, -2.4), at(i, 0, -2.4), at(i, 0, 1.86), at(i + 1, 0, 1.86), BETON).segi4(at(i + 1, 0, 1.86), at(i, 0, 1.86), at(i, .5, 1.86), at(i + 1, .5, 1.86), PUTIH).segi4(at(i, .5, 1.5), at(i + 1, .5, 1.5), at(i + 1, .5, 1.86), at(i, .5, 1.86), BETON); r.balok(hj, at(i, .25, 2.75), at(i + 1, .25, 2.75), .13).balok(kn, at(i, .25, 2.3), at(i + 1, .25, 2.3), .08); var q = at(i, .25, 1.8); r.kotak(kn, .15, 1.05, .15, q.x, 2.3, q.z);
          if (i % 5 === 0 && i > a) { q = at(i, 2, 0); var ry = Math.atan2(at(i + 1, 0, 0).x - at(i, 0, 0).x, at(i + 1, 0, 0).z - at(i, 0, 0).z); r.kotak(KAYU2, .5, .09, 1.8, q.x, 2.12, q.z, 0, ry).kotak(BETON, .4, .42, .3, at(i, 2, 0).x, 1.88, at(i, 2, 0).z, 0, ry); } }
        dirikan(r, { ox: ox, oz: oz, L: 64 }); } });
    (function () { /* Repo-Repo: jembatan pejalan kaki yang melengkung, ujungnya gerbang kecil; motor tidak lewat */
      var q = P.repo, n = 16, X = [], Y = [], Z = [], i, t, L = Math.hypot(q.x[1] - q.x[0], q.z[1] - q.z[0]), y0 = tinggi(q.x[0], q.z[0]) + .1, y1 = tinggi(q.x[1], q.z[1]) + .1; for (i = 0; i <= n; i++) { t = i / n; X.push(lerp(q.x[0], q.x[1], t)); Z.push(lerp(q.z[0], q.z[1], t)); Y.push(lerp(y0, y1, t) + 3.1 * Math.sin(t * Math.PI)); }
      var k = rangka(X, Y, Z), r = new Rakit(), or = W("#d8622c"), kn = W("#f0c23a"); susur(k, r, KAYU2, 0, -.05, 3.2, .25, L / n); [-1, 1].forEach(function (d) { susur(k, r, or, d * 1.65, 1, .12, .12, L / n); susur(k, r, kn, d * 1.65, .5, .07, .07, L / n); for (i = 0; i <= L; i += 2) { r.balok(or, k.at(i, d * 1.65, 0), k.at(i, d * 1.65, 1.05), .1); if (i % 4 === 0) r.kotak([MERAH, KUNING, W("#3f8fb0"), W("#3f9a6a")][(i / 4 + (d > 0 ? 1 : 0)) % 4], .18, .22, .1, k.at(i, d * 1.65, .72).x, k.at(i, 0, .72).y, k.at(i, d * 1.65, .72).z, 0, Math.atan2(Z[1] - Z[0], X[1] - X[0])); } });
      pelengkung(k, r, 1.2, { n: 14, a: .08, kaki: .1, puncak: 6.2, t: .34, w1: or, w2: kn, miring: 0 }); [.22, .5, .78].forEach(function (f) { var a = k.at(L * f, 0, 0); r.batang(BETON, a.x, -7, a.z, a.x, a.y - .2, a.z, .45, .4, 6); });
      dirikan(r, k); daftarTb({ x: q.x[0], z: q.z[0], w: .8, d: 3.6, arah: Math.atan2(q.x[1] - q.x[0], q.z[1] - q.z[0]) + Math.PI / 2 }); P.repo.k = k;
    })();
    D.dermaga = P.dermaga.map(function (d) {
      var r = new Rakit(), s = Math.sin(d.arah), c = Math.cos(d.arah), k = { ox: d.x, oz: d.z, L: 14 }, y = d.apung ? .5 : 1.05, i, ry = d.arah, at = function (u, h, m) { return V(c * u + s * m, h, -s * u + c * m); }, kt = function (w, l, t, p, u, h, m) { var a = at(u, h, m); r.kotak(w, l, t, p, a.x, a.y, a.z, 0, ry); };
      kt(KAYU2, 6.6, .22, 4.6, 0, y - .1, -.6); [-3, 0, 3].forEach(function (u) { [-2.6, 1.4].forEach(function (m) { var a = at(u, 0, m); r.batang(KAYU, a.x, -3.4, a.z, a.x, y + .9, a.z, .16, .16, 4); }); });
      if (!d.apung) for (i = 1; i < 4; i++) [-1, 1].forEach(function (u) { var a = at(u * 2.2, 0, -.6 - i * 3); r.batang(KAYU, a.x, -3, a.z, a.x, y + .7, a.z, .12, .12, 4); });
      [[-2.9, -2.4], [-2.9, .9], [-.9, -2.4], [-.9, .9]].forEach(function (q) { var a = at(q[0], 0, q[1]); r.batang(PUTIH, a.x, y, a.z, a.x, y + 2.5, a.z, .07, .07, 4); }); kt(W("#2f7d74"), 2.9, .14, 4.3, -1.9, y + 2.6, -.75); kt(W("#d9a53a"), 2.9, .3, .1, -1.9, y + 2.4, 1.4); kt(KAYU, .5, .1, 2.6, -2.7, y + .5, -.75); kt(LAMPU, .3, .24, .3, -1.9, y + 2.36, -.7);
      if (d.apung) kt(KAYU2, 1.7, .16, 7, 0, y - .12, -6);
      kt(W("#c2372b"), .5, .5, .3, 3.1, y + .3, 1.5); var b = at(3, 0, -2.4); r.batang(PUTIH, b.x, y, b.z, b.x, y + 4, b.z, .05, .04, 4); r.segi4(V(b.x, y + 4, b.z), V(b.x, y + 3.6, b.z), V(b.x + 1.1, y + 3.6, b.z + .2), V(b.x + 1.1, y + 4, b.z + .2), MERAH).segi4(V(b.x, y + 3.6, b.z), V(b.x, y + 3.2, b.z), V(b.x + 1.1, y + 3.2, b.z + .2), V(b.x + 1.1, y + 3.6, b.z + .2), PUTIH); dirikan(r, k);
      LM.push({ x: d.x, z: d.z, y: y - 4.2, a: 0, air: 1, gx: d.x + at(-1.9, 0, -.7).x, gz: d.z + at(-1.9, 0, -.7).z }); return { id: d.id, nama: d.nama, x: d.x, z: d.z, arah: d.arah, y: y, darat: d.darat, apung: !!d.apung };
    });
    D.feri = RU.filter(function (e) { return e.jemb === "feri"; }).map(function (e) {
      var n = e.x.length - 1, dx = e.x[n] - e.x[0], dz = e.z[n] - e.z[0], L = Math.hypot(dx, dz), ar = Math.atan2(dx, dz), r = new Rakit(), k; dx /= L; dz /= L;
      var tm = function (x, z, a) { for (var s = 0; s < 40 && tepi(x + dx * a * s, z + dz * a * s) > -1.5; s++); return s; }, a = tm(e.x[0], e.z[0], 1), b = tm(e.x[n], e.z[n], -1); /* landasan miring sampai ke air */
      var rm = new Rakit(), k1 = rangka([e.x[0] - dx * .4, e.x[0] + dx * (a + 3)], [1.3, -.1], [e.z[0] - dz * .4, e.z[0] + dz * (a + 3)]), k2 = rangka([e.x[n] + dx * .4, e.x[n] - dx * (b + 3)], [1.3, -.1], [e.z[n] + dz * .4, e.z[n] - dz * (b + 3)]); susur(k1, rm, W("#7f7d76"), 0, -.2, 9, .7, 3); dirikan(rm, k1, false); rm = new Rakit(); susur(k2, rm, W("#7f7d76"), 0, -.2, 9, .7, 3); dirikan(rm, k2, false);
      r.kotak(W("#c9562f"), 9, 1, 16, 0, .1, 0).kotak(KAYU2, 8.2, .12, 15.4, 0, .64, 0); r.kembar(function (s) { r.kotak(PUTIH, .16, .9, 14, s * 4.3, 1.1, 0).kotak(BETON, 7, .14, 3, 0, .5, s * 9.2, s * .12, 0, 0, 1, 1); }); r.kotak(W("#e9e3d2"), 2, 2.6, 2.6, 3.2, 1.9, 0).kotak(LAMPU, 2.06, .8, 2.1, 3.2, 2.5, 0).kotak(W("#2f7d74"), 2.6, .2, 3.2, 3.2, 3.3, 0);
      var m = new T.Mesh(r.jadi(), bSudut); m.castShadow = true; m.name = "feri"; m.rotation.y = ar; grup.add(m); return { id: e.id, nama: e.nama, a: { x: e.x[0], z: e.z[0] }, b: { x: e.x[n], z: e.z[n] }, arah: ar, L: L, s0: a + 11, s1: L - b - 11, dx: dx, dz: dz, m: m, t: cacah(n, 3) * 20, s: 0 };
    });

    /* ---------------- lalu lintas ringan dan kapal ---------------- */
    yield;
    kolam("motor", sepedaMotor(), bSudut, 8, 1); kolam("mobil", mobil(), bSudut, 4, 1); kolam("angkot", angkot(), bSudut, 4, 1); kolam("truk", truk(), bSudut, 4, 1); kolam("klotok", klotokG(), bSudut, 6, 1); kolam("tongkang", tongkang(), bSudut, 2, 1);
    var LL = [], KP = [], rl = acak(5150), KK = { motor: [1, 1.1, 8.5], mobil: [2.1, 1.3, 8], angkot: [2.1, 1.3, 6.8], truk: [3.4, 1.6, 6.4] }, WL = ["#c9402f", "#2f6d9c", "#e8b23a", "#f2f0ea", "#3f8f6a", "#3a3d42"].map(function (h) { return W(h); });
    ["motor", "motor", "motor", "motor", "motor", "motor", "mobil", "mobil", "angkot", "angkot", "truk", "truk"].forEach(function (j) { LL.push({ j: j, e: null }); }); for (var ik = 0; ik < 5; ik++) KP.push({ j: "klotok", s: null }); KP.push({ j: "tongkang", s: null });
    function susurE(e) { if (!e.S) { e.S = [0]; for (var i = 1; i < e.x.length; i++) e.S.push(e.S[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1])); e.L = e.S[e.S.length - 1]; } return e; }
    function munculLL(o, px, pz) { /* muncul di jalan 110-230 unit dari pemain */
      o.e = null; for (var c = 0; c < 8; c++) { var a = rl() * 6.28, d = 110 + rl() * 110, q = RT[Math.floor((px + Math.cos(a) * d) / TL) * 4096 + Math.floor((pz + Math.sin(a) * d) / TL)]; if (!q || !q.length) continue; var i = q[Math.floor(rl() * q.length)], e = RU[JE[i]]; d = Math.hypot(JX[i] - px, JZ[i] - pz);
        if (d < 100 || d > 260 || e.hw < 3 || e.dermaga || e.kelas === "kampung" || e.L < 14) continue; var kota = e.kota && Math.hypot(JX[i], JZ[i]) < 480; if (o.j === "angkot" && !kota || o.j === "truk" && (kota || e.hw < 4)) continue; susurE(e); o.e = e; o.s = JS[i]; o.a = rl() < .5 ? -1 : 1; o.v = 0; o.w = WL[Math.floor(rl() * 6)]; if (o.j === "angkot") o.w = rl() < .5 ? W("#3f9a62") : W("#2f7fa8"); o.k = .85 + rl() * .3; o.i = 0; return; }
    }
    function gerakLL(dt, px, pz) {
      ["motor", "mobil", "angkot", "truk"].forEach(function (n) { KL[n].count = 0; }); var batas = [12, 9, 6, 3][mutu];
      for (var n = 0; n < LL.length; n++) {
        var o = LL[n], e = o.e; if (n >= batas) { o.e = null; continue; } if (!e) { if (rl() < dt * 3 || dt === 0) munculLL(o, px, pz); e = o.e; if (!e) continue; }
        var K = KK[o.j], i = Math.min(o.i, e.S.length - 2), vt = K[2] * o.k * (e.kota ? .9 : 1.15); while (i > 0 && e.S[i] > o.s) i--; while (i < e.S.length - 2 && e.S[i + 1] < o.s) i++; o.i = i;
        var f = jepit((o.s - e.S[i]) / (e.S[i + 1] - e.S[i] || 1), 0, 1), dx = (e.x[i + 1] - e.x[i]), dz = (e.z[i + 1] - e.z[i]), l = Math.hypot(dx, dz) || 1, lj = Math.min(e.hw * .48, 2.1); dx = dx / l * o.a; dz = dz / l * o.a; o.x = lerp(e.x[i], e.x[i + 1], f) + dz * lj; o.z = lerp(e.z[i], e.z[i + 1], f) - dx * lj; o.y = lerp(e.y[i], e.y[i + 1], f);
        var ex = px - o.x, ez = pz - o.z, mj = ex * dx + ez * dz, sp = Math.abs(ex * dz - ez * dx), jr = Math.hypot(ex, ez); if (jr > 285) { o.e = null; continue; }
        if (mj > 0 && mj < 9 + o.v && sp < 2.4) vt = mj < 5.5 ? 0 : vt * .4; for (var m = 0; m < LL.length; m++) { var q = LL[m]; if (m !== n && q.e === e && q.a === o.a) { var g = (q.s - o.s) * o.a; if (g > 0 && g < 9) vt = Math.min(vt, g < 6 ? 0 : q.v); } }
        var sisa = o.a > 0 ? e.L - o.s : o.s; if (sisa < 10) vt = Math.min(vt, 4.5); o.v += jepit(vt - o.v, -14 * dt, 4 * dt); o.s += o.v * o.a * dt; if (o.v < .1 && jr < 6) o.diam = (o.diam || 0) + dt;
        if (o.s > e.L || o.s < 0) { var nd = o.a > 0 ? e.b : e.a, C = P.simpul[nd].ru.filter(function (r) { var u = RU[r]; return u !== e && u.jemb !== "feri" && !u.dermaga && u.hw >= (o.j === "truk" ? 3.6 : 3) && u.kelas !== "kampung"; }), b = C.filter(function (r) { return RU[r].hw >= e.hw - .4; }); if (b.length && rl() < .8) C = b; if (!C.length) { o.a = -o.a; o.s = jepit(o.s, 0, e.L); } else { var u = susurE(RU[C[Math.floor(rl() * C.length)]]); o.a = u.a === nd ? 1 : -1; o.s = o.a > 0 ? 0 : u.L; o.e = u; o.i = 0; } }
        var ar = Math.atan2(dx, dz); if (o.r == null || jr > 200) o.r = ar; var bd = Math.atan2(Math.sin(ar - o.r), Math.cos(ar - o.r)); o.r += bd * Math.min(1, dt * 6); if (Math.abs(bd) > 2) o.r = ar; if (o.gx == null || Math.hypot(o.gx - o.x, o.gz - o.z) > 5) { o.gx = o.x; o.gz = o.z; } o.gx += (o.x - o.gx) * Math.min(1, dt * 9); o.gz += (o.z - o.gz) * Math.min(1, dt * 9);
        taruhK(o.j, o.gx, o.y, o.gz, o.r, 1, o.w.r, o.w.g, o.w.b, -Math.atan2((e.y[i + 1] - e.y[i]) * o.a, l));
      }
      ["motor", "mobil", "angkot", "truk"].forEach(kirimK);
    }
    function munculKP(o, px, pz) {
      for (var c = 0; c < 6; c++) { var s = P.sungai[o.j === "tongkang" ? 0 : Math.floor(rl() * 1.7) * Math.floor(rl() * P.sungai.length)], i = Math.floor(rl() * (s.x.length - 2)) + 1; for (var t = 0; t < 24; t++) { var d = Math.hypot(s.x[i] - px, s.z[i] - pz); if (d > 150 && d < 330 && s.h[i] > (o.j === "tongkang" ? 26 : 7)) { if (o.j === "tongkang" && P.dekatBentang(s.x[i], s.z[i]) < 60) break; o.s = s; o.i = i; o.a = rl() < .5 ? 1 : -1; o.v = o.j === "tongkang" ? 1.7 : 3 + rl() * 2.5; o.w = [W("#3f8f86"), W("#d9a53a"), W("#c9553a"), W("#5f8fb8")][Math.floor(rl() * 4)]; o.x = null; return; } i = Math.floor(rl() * (s.x.length - 2)) + 1; } }
    }
    function gerakKP(dt, t, px, pz) {
      KL.klotok.count = KL.tongkang.count = 0;
      KP.forEach(function (o, n) {
        if (!o.s) { if (rl() < dt * 2 || dt === 0) munculKP(o, px, pz); if (!o.s) return; } var s = o.s, i = Math.floor(o.i); if (i < 1 || i > s.x.length - 3) { o.s = null; return; }
        var f = o.i - i, dx = s.x[i + 1] - s.x[i], dz = s.z[i + 1] - s.z[i], l = Math.hypot(dx, dz) || 1, u = s.h[i] * .36 * o.a, x = lerp(s.x[i], s.x[i + 1], f), z = lerp(s.z[i], s.z[i + 1], f); o.i += o.v * o.a * dt / l; dx = dx / l * o.a; dz = dz / l * o.a; var x1 = x - dz * Math.abs(u), z1 = z + dx * Math.abs(u); if (tepi(x1, z1) > -(o.j === "tongkang" ? 12 : 6)) { x1 = x; z1 = z; }
        if (o.x == null) { o.x = x1; o.z = z1; o.r = Math.atan2(dx, dz); } var k = Math.min(1, dt * .8); o.x += (x1 - o.x) * k + dx * o.v * dt * (1 - k); o.z += (z1 - o.z) * k + dz * o.v * dt * (1 - k); var bd = Math.atan2(Math.sin(Math.atan2(dx, dz) - o.r), Math.cos(Math.atan2(dx, dz) - o.r)); o.r += bd * Math.min(1, dt * .9); if (Math.hypot(o.x - px, o.z - pz) > 380) { o.s = null; return; }
        taruhK(o.j, o.x, o.j === "tongkang" ? 0 : Math.sin(t * 1.4 + n) * .06, o.z, o.r, 1, o.w.r, o.w.g, o.w.b);
      }); kirimK("klotok"); kirimK("tongkang");
      D.feri.forEach(function (f) { f.t += dt; var T0 = 14, L = Math.max(4, f.s1 - f.s0), j = L / 3.2, p = f.t % (2 * (T0 + j)), u = p < T0 ? 0 : p < T0 + j ? halus(0, 1, (p - T0) / j) : p < 2 * T0 + j ? 1 : 1 - halus(0, 1, (p - 2 * T0 - j) / j); f.s = f.s0 + L * u; f.x = f.a.x + f.dx * f.s; f.z = f.a.z + f.dz * f.s; f.m.position.set(f.x, Math.sin(t * 1.1) * .05, f.z); f.m.visible = Math.abs(f.x - px) < 420 && Math.abs(f.z - pz) < 420; });
    }

    /* ---------------- letak landmark, dermaga, dan kontrak D ---------------- */
    yield;
    D.ke = function (lon, lat) { return P.proyeksi.ke(lon, lat); }; D.lonlat = function (x, z) { return P.proyeksi.balik(x, z); }; D.peta = P;
    var tempatD = function (t) { return { id: t.id, x: t.x, z: t.z, y: t.y, arah: t.arah || 0, radius: Math.max(t.R + 8, t.pulau ? 0 : Math.min(40, Math.hypot(t.sx - t.x, t.sz - t.z) + 4)), tapak: t.R, singgah: { x: t.sx, z: t.sz } }; };
    D.tempat = P.tempat.map(tempatD); D.hias = P.hias.map(tempatD);
    D.pasang = function (g, e, tb) { g.position.set(e.x, e.y || 0, e.z); g.rotation.y = e.arah || 0; grup.add(g); var c = Math.cos(e.arah || 0), s = Math.sin(e.arah || 0); (tb || []).forEach(function (o) { var q = { x: e.x + o.x * c + o.z * s, z: e.z - o.x * s + o.z * c }; if (o.r) q.r = o.r; else { q.w = o.w; q.d = o.d; q.arah = (e.arah || 0) + (o.arah || 0); } daftarTb(q); }); return g; };
    D.jalanDekat = function (x, z) { var j = cari(x, z); if (!j || j.d > 26) { var q = P.dekatJalan(x, z, function (e) { return e.jemb !== "feri"; }); return { x: q.x, z: q.z, arah: Math.atan2(q.dx, q.dz), nama: q.e.namaJemb || q.e.nama, jarak: q.d, kelas: q.e.kelas, lebar: q.e.hw }; } return { x: j.x, z: j.z, arah: Math.atan2(j.dx, j.dz), nama: j.e.namaJemb || j.e.nama, jarak: j.d, kelas: j.e.kelas, lebar: j.e.hw }; };
    D.rute = P.rute; D.kecamatanDi = P.kecamatanDi; D.tepi = tepi;
    (function () { var b = D.tempat.filter(function (t) { return t.id === "bps-kukar"; })[0].singgah, q = P.dekatJalan(b.x, b.z, function (e) { return !e.jemb; }), r = P.rute(b.x, b.z, D.tempat.filter(function (t) { return t.id === "museum-mulawarman"; })[0]), a = Math.atan2(q.dx, q.dz), m = r[Math.min(3, r.length - 1)]; if (Math.sin(a) * (m.x - b.x) + Math.cos(a) * (m.z - b.z) < 0) a += Math.PI; D.awal = { x: q.x - Math.cos(a) * -q.e.hw * .45, z: q.z + Math.sin(a) * -q.e.hw * .45, arah: a }; })();
    var KS = { trunk: .02, primary: .03, secondary: .05, tertiary: .1, unclassified: .16, residential: .14, setapak: .55, kampung: .3 }, _k = { y: 0, jenis: "tanah", kasar: .5 };
    D.permukaan = function (x, z, y) {
      var j = cari(x, z), s = tepi(x, z), e, i, d; if (y == null) y = 99;
      if (j) { e = j.e; if (j.d <= e.hw + .3) { var bt = e.jemb || e.layang; if (!(bt && y < j.y - 2.4) && !((e.dermaga || e.kelas === "kampung") && s < 2.5 && y < -5)) { _k.y = j.y + .02; _k.jenis = bt ? "jembatan" : s < 2.5 ? "dermaga" : "jalan"; _k.kasar = KS[e.kelas] == null ? .06 : KS[e.kelas]; return _k; } } }
      if (j && j.e.putar && j.d < 9) for (i = 0; i < j.e.putar.length; i++) { d = j.e.putar[i]; if (Math.hypot(d.x - x, d.z - z) < d.r) { _k.y = d.y + .03; _k.jenis = "jalan"; _k.kasar = .1; return _k; } }
      if (y > -5) for (i = 0; i < D.dermaga.length; i++) { d = D.dermaga[i]; if (Math.abs(d.x - x) < 5 && Math.abs(d.z - z) < 5) { var dx = x - d.x, dz = z - d.z, u = dx * Math.cos(d.arah) - dz * Math.sin(d.arah), m = dx * Math.sin(d.arah) + dz * Math.cos(d.arah); if (Math.abs(u) < 3.3 && m > -2.9 && m < 1.7) { _k.y = d.y; _k.jenis = "dermaga"; _k.kasar = .2; return _k; } } }
      if (s < 2.2) { var h = tinggi(x, z); if (h < .02) { _k.y = 0; _k.jenis = "air"; _k.kasar = 0; return _k; } }
      _k.y = tinggi(x, z); _k.jenis = "tanah"; _k.kasar = _k.y < -.05 ? .9 : .55; return _k;
    };
    D.tabrak = function (x, z, r, moda) {
      var kena = false, n, i, L, o, dx, dz, d, s, g, air = moda === "perahu", q;
      for (n = 0; n < 3; n++) {
        var ulang = false; L = TB[Math.floor(x / 16) * 8192 + Math.floor(z / 16)];
        if (L) for (i = 0; i < L.length; i++) { o = L[i]; dx = x - o.x; dz = z - o.z;
          if (o.r) { d = dx * dx + dz * dz; s = o.r + r; if (d < s * s) { d = Math.sqrt(d) || .01; x = o.x + dx / d * s; z = o.z + dz / d * s; ulang = true; } continue; }
          var c = Math.cos(o.arah), sn = Math.sin(o.arah), a = dx * c - dz * sn, b = dx * sn + dz * c, hx = o.w / 2 + r, hz = o.d / 2 + r; if (Math.abs(a) >= hx || Math.abs(b) >= hz) continue; if (hx - Math.abs(a) < hz - Math.abs(b)) a = a < 0 ? -hx : hx; else b = b < 0 ? -hz : hz; x = o.x + a * c + b * sn; z = o.z - a * sn + b * c; ulang = true; }
        if (air) { s = tepi(x, z); if (s > -r - .8) { g = P.lereng(x, z); d = s + r + .8; x -= g.x * d; z -= g.z * d; ulang = true; } KP.forEach(function (k) { if (k.s && k.x != null) { var R = (k.j === "tongkang" ? 9 : 2.6) + r, a = x - k.x, b = z - k.z, m = Math.sin(k.r) * a + Math.cos(k.r) * b; if (k.j === "tongkang") { m = jepit(m, -26, 20); a -= Math.sin(k.r) * m; b -= Math.cos(k.r) * m; } d = Math.hypot(a, b); if (d < R && d > .01) { x += a / d * (R - d); z += b / d * (R - d); ulang = true; } } }); }
        else {
          var j = cari(x, z), bt = j && (j.e.jemb || j.e.layang || j.e.dermaga || j.e.kelas === "kampung"); q = bt && j.d < j.e.hw + .5 ? null : PI[kunci(x, z)]; if (q) for (i = 0; i < q.tb.length; i += 3) { dx = x - q.tb[i]; dz = z - q.tb[i + 1]; s = q.tb[i + 2] + r; d = dx * dx + dz * dz; if (d < s * s) { d = Math.sqrt(d) || .01; x = q.tb[i] + dx / d * s; z = q.tb[i + 1] + dz / d * s; ulang = true; } }
          s = tepi(x, z); j = cari(x, z); bt = j && (j.e.jemb || j.e.layang || j.e.dermaga || j.e.kelas === "kampung"); var dk = false; if (s < 6 && !(j && j.e.jemb && j.d < j.e.hw + .5)) for (i = 0; i < D.dermaga.length; i++) { o = D.dermaga[i]; if (Math.abs(o.x - x) < 3 && Math.abs(o.z - z) < 3) { dk = true; dx = x - o.x; dz = z - o.z; d = Math.hypot(dx, dz); if (d > 2.6 - r * .5) { x = o.x + dx / d * (2.6 - r * .5); z = o.z + dz / d * (2.6 - r * .5); ulang = true; } } }
          if (!dk) { if (bt && j.d < j.e.hw + 2.6 && (s < 3 || j.e.layang && tinggi(x, z) < j.y - .7 || j.e.jemb && tinggi(x, z) < j.y - .7)) { d = j.e.hw - .25 - r * .4; if (j.d > d) { dx = x - j.x; dz = z - j.z; s = Math.hypot(dx, dz) || 1; x = j.x + dx / s * d; z = j.z + dz / s * d; ulang = true; } } else if (s < 2.4 && !(j && j.d < j.e.hw + .4)) { g = P.lereng(x, z); x += g.x * (2.4 - s); z += g.z * (2.4 - s); ulang = true; } }
          LL.forEach(function (k) { if (k.e && k.gx != null) { var R = KK[k.j][1] * .8 + r, a = x - k.gx, b = z - k.gz, m = jepit(Math.sin(k.r) * a + Math.cos(k.r) * b, -KK[k.j][0], KK[k.j][0]); a -= Math.sin(k.r) * m; b -= Math.cos(k.r) * m; var d = Math.hypot(a, b); if (d < R && d > .01) { x += a / d * (R - d) * .5; z += b / d * (R - d) * .5; } } });
        }
        if (x < -2540) { x += (-2540 - x) * .3 + .05; ulang = true; } if (x > 1880) { x += (1880 - x) * .3 - .05; ulang = true; } if (z < -2700) { z += (-2700 - z) * .3 + .05; ulang = true; } if (z > 2130) { z += (2130 - z) * .3 - .05; ulang = true; }
        if (!ulang) break; kena = true;
      }
      return { x: x, z: z, kena: kena };
    };

    /* ---------------- suasana menurut jam ---------------- */
    yield;
    SUASANA.forEach(function (s) { s.w = {}; ["a", "b", "k1", "k2", "sc", "hs", "hb", "bk", "air"].forEach(function (k) { s.w[k] = W(s[k]); }); });
    var SU = { langit: { atas: new T.Color(), bawah: new T.Color(), kabut: new T.Color() }, matahari: { warna: new T.Color(), arah: V(0, 1, 0), kuat: 1 }, arah: V(0, 1, 0), malam: 0, lampu: 0, kabut: .003 }, jamKini = -1;
    function rasa(jam) { jam = ((jam % 24) + 24) % 24; var i = SUASANA.length - 1; while (i > 0 && SUASANA[i].j > jam) i--; var a = SUASANA[i], b = SUASANA[(i + 1) % SUASANA.length], j2 = b.j <= a.j ? b.j + 24 : b.j, t = (jam - a.j) / (j2 - a.j); return { a: a, b: b, t: t * t * (3 - 2 * t), jam: jam }; }
    D.suasana = function (jam) {
      if (Math.abs(jam - jamKini) < .004) return SU; jamKini = jam; var q = rasa(jam), w = function (c, k) { return c.copy(q.a.w[k]).lerp(q.b.w[k], q.t); }, n = function (k) { return lerp(q.a[k], q.b[k], q.t); };
      w(SU.langit.atas, "a"); w(SU.langit.bawah, "b"); w(SU.langit.kabut, "k1"); w(SU.matahari.warna, "sc"); SU.matahari.kuat = n("si"); SU.kabut = n("kd"); SU.lampu = n("ny"); SU.malam = jepit(n("bt") * 1.15 + halus(1.3, 2.1, n("ny")) * .25, 0, 1);
      var hari = q.jam > 5.35 && q.jam < 18.55, th = hari ? (q.jam - 5.6) / 12.75 * Math.PI : ((q.jam + 24 - 18.4) % 24) / 11.4 * Math.PI, el = Math.sin(th); SU.siang = hari; SU.arah.set(Math.cos(th) * .96, Math.max(hari ? .035 : .3, el * .94), hari ? .3 : -.42).normalize(); SU.matahari.arah = SU.arah; return SU;
    };
    var hH = V(), hR = V(), hU = V();
    var tinggiK = 0;
    function terapkan(jam, px, py, pz, dt) {
      var s = D.suasana(jam), q = rasa(jam), w = function (c, k) { c.copy(q.a.w[k]).lerp(q.b.w[k], q.t); }, n = function (k) { return lerp(q.a[k], q.b[k], q.t); };
      w(U.uA.value, "a"); w(U.uB.value, "b"); w(U.uK1.value, "k1"); w(U.uK2.value, "k2"); w(U.uBk.value, "bk"); w(U.uAir.value, "air"); w(U.uMt.value, "sc"); U.uKd.value = n("kd") * [1, 1.12, 1.35, 1.7][mutu] * (1 - .42 * halus(12, 70, tinggiK)); U.uAw.value = n("aw"); U.uNy.value = n("ny"); U.uBt.value = n("bt"); U.uSi.value = jepit(n("si") / 3.2, 0, 1); U.uS.value.copy(s.arah);
      var A = P.wilayah(0, px, pz), lt = P.jenisAir(px, pz) === 1 && tepi(px, pz) < 50 ? .4 : 1, tg = (.045 + Math.min(.15, A / 480)) * lt; U.uTg.value = U.uTg.value ? U.uTg.value + (tg - U.uTg.value) * Math.min(1, dt * .5) : tg;
      surya.color.copy(s.matahari.warna); surya.intensity = n("si"); w(langitL.color, "hs"); w(langitL.groundColor, "hb"); langitL.intensity = n("hi"); kabut.color.copy(U.uK1.value).lerp(U.uK2.value, .18).lerp(U.uBk.value, .14); kabut.density = U.uKd.value * 1.14;
      /* bayangan digeser per teksel supaya tidak bergetar */
      hH.copy(s.arah); if (hH.y < .2) { hH.y = .2; hH.normalize(); } hR.set(0, 1, 0).cross(hH).normalize(); hU.copy(hH).cross(hR); var tk = 88 / 1024, a = Math.round((px * hR.x + py * hR.y + pz * hR.z) / tk) * tk, b = Math.round((px * hU.x + py * hU.y + pz * hU.z) / tk) * tk, c = px * hH.x + py * hH.y + pz * hH.z;
      surya.target.position.set(hR.x * a + hU.x * b + hH.x * c, hR.y * a + hU.y * b + hH.y * c, hR.z * a + hU.z * b + hH.z * c); surya.position.copy(surya.target.position).addScaledVector(hH, 120);
    }

    /* ---------------- penyegaran tiap bingkai: pekerjaan berat dicicil ---------------- */
    yield;
    var isiX = 1e9, isiZ = 1e9, isiA = 9, kotor = true, sinarX = 1e9, sinarNy = -1, petakX = 1e9, petakZ = 1e9, antreI = [], pertama = true, _f = V(), waktu = function () { return performance.now(); };
    function daftarPekerjaan(px, pz) { /* petak apa saja yang dibutuhkan di sekitar pemain, terdekat dulu */
      var a = Math.floor((px - JAUH) / TL), b = Math.floor((px + JAUH) / TL), c = Math.floor((pz - JAUH) / TL), d = Math.floor((pz + JAUH) / TL), i, j, q, l, o; antreP = [];
      for (i = a; i <= b; i++) for (j = c; j <= d; j++) { l = lodPetak(i, j, px, pz); q = i * 4096 + j; o = PT[q]; if (l < 0 || o && (o.lod === l || o.lod === 3)) continue; antreP.push([Math.hypot((i + .5) * TL - px, (j + .5) * TL - pz) + (o ? 90 : 0), i, j, l, q]); }
      antreP.sort(function (a, b) { return b[0] - a[0]; }); for (q in PT) { i = Math.round(q / 4096); j = q - i * 4096; if (Math.max(Math.abs((i + .5) * TL - px), Math.abs((j + .5) * TL - pz)) > JAUH + TL * 1.3) { grup.remove(PT[q].m); PT[q].m.geometry.dispose(); delete PT[q]; } }
      antreI = []; var R = 470 * SKM[mutu]; a = Math.floor((px - R) / SP); b = Math.floor((px + R) / SP); c = Math.floor((pz - R) / SP); d = Math.floor((pz + R) / SP); for (i = a; i <= b; i++) for (j = c; j <= d; j++) { q = i * 4096 + j; if (PI[q]) continue; l = Math.hypot((i + .5) * SP - px, (j + .5) * SP - pz); if (l < R) antreI.push([l, i, j, q]); }
      antreI.sort(function (a, b) { return b[0] - a[0]; }); for (q in PI) if (Math.abs(PI[q].x - px) > R + 150 || Math.abs(PI[q].z - pz) > R + 150) delete PI[q];
    }
    function cicil(batas) {
      var t0 = waktu(), h, o; do {
        if (kerjaP) { h = kerjaP.g.next(); if (h.done) { if (kerjaP.isi) { PI[kerjaP.q] = h.value; kotor = true; } else pasangPetak(kerjaP.q, kerjaP.l, h.value); kerjaP = null; } continue; }
        o = antreI.length && (!antreP.length || antreI[antreI.length - 1][0] < antreP[antreP.length - 1][0] - 40) ? 1 : 0;
        if (o) { o = antreI.pop(); if (!PI[o[3]]) kerjaP = { g: buatIsi(o[1], o[2]), q: o[3], isi: 1 }; } else if (antreP.length) { o = antreP.pop(); kerjaP = { g: buatPetak(o[1], o[2], o[3]), q: o[4], l: o[3] }; } else return;
      } while (waktu() - t0 < batas);
    }
    D.segarkan = function (dt, t, p, jam, kam) {
      if (tamat) return; if (grup.parent && grup.parent.isScene && !grup.parent.fog) grup.parent.fog = kabut; /* sebelum shader dirakit */
      var px = p.x, pz = p.z, py = p.y == null ? Math.max(0, tinggi(px, pz)) : p.y, k = kam || kamera, jl, bx = px, bz = pz; U.uT.value = t;
      if (k && Math.hypot(k.position.x - px, k.position.z - pz) > 24) { px = k.position.x; pz = k.position.z; py = Math.max(0, tinggi(px, pz)); } /* kamera pembuka/foto jauh dari pemain: rincian mengikuti kamera */
      if (Math.abs(px - petakX) > 14 || Math.abs(pz - petakZ) > 14) { jl = Math.hypot(px - petakX, pz - petakZ); petakX = px; petakZ = pz; daftarPekerjaan(px, pz); if (jl > 160 && !pertama) kerjaP = null; if (jl > 160) { cicil(pertama ? 900 : 260); } pertama = false; }
      cicil(kerjaP || antreP.length > 12 ? 4.5 : 3);
      if (k) { k.getWorldDirection(_f); var l = Math.hypot(_f.x, _f.z), as = k.aspect || 1, vf = (k.fov || 60) * Math.PI / 360; pandang.ada = l > .35; pandang.x = _f.x / (l || 1); pandang.z = _f.z / (l || 1); pandang.sudut = Math.max(Math.atan(Math.tan(vf) * as), vf); if (l < .8) pandang.sudut += .5; }
      var a = Math.atan2(pandang.x, pandang.z), da = Math.abs(Math.atan2(Math.sin(a - isiA), Math.cos(a - isiA))); if (Math.abs(px - isiX) > 9 || Math.abs(pz - isiZ) > 9 || da > .15 || kotor && (D.n = (D.n || 0) + 1) % 6 === 0 || dt === 0) { isiX = px; isiZ = pz; isiA = a; kotor = false; susunIsi(px, pz); if (!D.t0 || Math.abs(px - sinarX) > 14 || dt === 0 || Math.abs(U.uNy.value - sinarNy) > .3) { sinarX = px; D.t0 = 1; sinarNy = U.uNy.value; susunSinar(px, pz); D.susunTiang(px, pz); } }
      tinggiK = k ? k.position.y - py : 0; terapkan(jam, px, py, pz, dt || .02); (k ? k.matrixWorldInverse : _m.identity()); if (k) { U.uSv.value.copy(U.uS.value).transformDirection(k.matrixWorldInverse); }
      air.position.set(Math.round(px / 50) * 50, 0, Math.round(pz / 50) * 50); gerakLL(dt, bx, bz); gerakKP(dt, t, bx, bz); BNG.forEach(function (b) { b.m.visible = Math.hypot(b.x - px, b.z - pz) - b.r < 430; });
    };
    D.mutu = function (n) { mutu = jepit(n | 0, 0, 3); surya.castShadow = mutu < 2; JAUH = [560, 480, 400, 330][mutu]; petakX = 1e9; kotor = true; };
    D.siap = function () { return !antreP.length && !antreI.length && !kerjaP; };
    D.hancurkan = function () { if (tamat) return; tamat = true; if (surya.shadow.map) surya.shadow.map.dispose(); Object.keys(PT).forEach(function (q) { PT[q].m.geometry.dispose(); }); buang.forEach(function (b) { b.dispose(); }); if (grup.parent) grup.parent.remove(grup); grup.clear(); PT = {}; PI = {}; TB = {}; };
    D.suasana(12); return D;
  }
  function habiskan(g) { var h; do h = g.next(); while (!h.done); return h.value; }
  J.susunPeta = function (data) { return habiskan(susunPeta(data)); };
  J.dunia = function (api, data) { return habiskan(bangun(api, data)); };
  J.dunia.cicil = bangun;
})();
