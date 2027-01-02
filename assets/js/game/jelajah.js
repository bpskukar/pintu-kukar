/* =====================================================================
   Jelajah Kukar — inti permainan: motor, klotok, kamera, mode Otomatis,
   penemuan tempat, kejutan kecil, suara, dan simpanan.
   Dunia: jelajah-dunia.js, bangunan: jelajah-landmark.js, layar: jelajah-antar.js.
   Arah = rotation.y; maju = (sin arah, cos arah); belok kanan = arah berkurang.
   ===================================================================== */
(function () {
  "use strict";
  var J = window.PINTU_JELAJAH = window.PINTU_JELAJAH || {}, PI = Math.PI;
  var LAJU = 15.6, LARI = 22.6, PERAHU = 10.5, PERAHU_LARI = 15.5; /* satuan/detik; tampilan = kali 3,6 */
  var MULAI_JAM = 16.75; /* sore hangat */

  /* ---------------- alat hitung ---------------- */
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var jepit = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var halus = function (a, b, x) { x = jepit((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  var redam = function (a, b, laju, dt) { return a + (b - a) * (1 - Math.exp(-laju * dt)); };
  var putar = function (a) { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }; /* -PI..PI */
  var jarak = function (a, b) { return Math.hypot(a.x - b.x, a.z - b.z); };
  var acak = Math.random, antara = function (a, b) { return a + acak() * (b - a); };
  var angka = function (x) { return x === true ? 1 : isFinite(x) ? +x || 0 : 0; };

  PINTU_GAME.daftarkan("jelajah", function (api) {
    var T = api.THREE, data = J.data, tenang = api.kurangiGerak, buang = [], tamat = false, putus = false;
    if (!data || !J.dunia || !J.landmark || !J.antar) throw new Error("Peta Kukar belum termuat lengkap. Periksa internet lalu coba lagi.");
    var V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); };
    var W = function (h, k) { var c = new T.Color(h); return k ? c.multiplyScalar(k) : c; };
    var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, "YXZ"), _p = V(), _s = V(), _a = V(), _b = V(), _c = new T.Color(), SATU = V(1, 1, 1);
    var D, L, U, G, P, sua = { malam: 0 }, tempat = {}, lm = [], isi = {};
    var khidmat = data.tempat.filter(function (t) { return t.nada === "hormat"; }), kecAda = {}; data.tempat.forEach(function (t) { isi[t.id] = t; }); data.kecamatan.forEach(function (k) { kecAda[k.nama] = 1; });

    /* ---------------- perender dan adegan ---------------- */
    var R; try { R = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch (e) { throw new Error("Perangkat atau peramban ini belum bisa menampilkan gambar 3D. Coba buka lewat Chrome versi terbaru, atau pakai perangkat lain."); }
    R.info.autoReset = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; api.wadah.appendChild(R.domElement);
    var A = new T.Scene(), K = new T.PerspectiveCamera(60, 1, .15, 1500), surya = null, langitL = null;
    var gaya = document.createElement("style"); gaya.textContent =
      ".jelajah-tirai{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;transition:opacity .4s ease;background:radial-gradient(circle at 50% 42%,#ffe9c2,#f1bf86 55%,#c98a63)}.jelajah-tirai.tutup{opacity:1}" +
      ".jelajah-siap{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff4dc;font:600 15px var(--f-body);background:linear-gradient(#26476a,#c97b52 62%,#f0b26c);transition:opacity .5s}" +
      ".jelajah-siap b{font:800 30px/1 var(--f-display)}.jelajah-siap i{display:block;width:min(220px,60vw);height:5px;border-radius:3px;background:rgba(255,244,220,.28);overflow:hidden}.jelajah-siap i::after{content:'';display:block;height:100%;width:100%;background:#ffd98a;transform-origin:0 0;transform:scaleX(var(--n,0));transition:transform .2s}.jelajah-siap{overflow:hidden}.jelajah-siap::before{content:'';position:absolute;left:0;bottom:16%;width:200%;height:4px;opacity:.5;background:repeating-linear-gradient(90deg,#fff4dc 0 46px,transparent 46px 92px);animation:jelajah-marka 1.1s linear infinite;will-change:transform}@keyframes jelajah-marka{to{transform:translateX(-92px)}}@media (prefers-reduced-motion:reduce){.jelajah-siap::before{animation:none}}" + /* marka jalan bergerak di kompositor, jadi tetap hidup walau pembuatan dunia sedang berat */
      ".jelajah-pita{position:absolute;left:0;right:0;height:11%;background:#0a0f16;z-index:1;pointer-events:none;transition:transform .7s ease}.jelajah-pita.a{top:0;transform:translateY(-101%)}.jelajah-pita.b{bottom:0;transform:translateY(101%)}.jelajah-film .jelajah-pita{transform:none}";
    document.head.appendChild(gaya);
    var layar = document.createElement("div"); layar.className = "jelajah-siap"; layar.setAttribute("role", "status"); layar.innerHTML = "<b>Keliling Kabupaten</b><i></i><span>Menyiapkan jalan-jalan\u2026</span>"; api.wadah.appendChild(layar);
    var tirai = document.createElement("div"); tirai.className = "jelajah-tirai"; tirai.innerHTML = ""; api.wadah.appendChild(tirai);
    var pita = ["a", "b"].map(function (k) { var d = document.createElement("div"); d.className = "jelajah-pita " + k; api.wadah.appendChild(d); return d; });

    /* ---------------- bentuk kecil milik berkas ini (warga, sepeda, enggang) ---------------- */
    function Rakit() { this.p = []; this.n = []; this.c = []; }
    Rakit.prototype = {
      geo: function (g, w, m) {
        if (m) g.applyMatrix4(m); var a = g.index ? g.toNonIndexed() : g, i; a.computeVertexNormals(); var p = a.attributes.position.array, n = a.attributes.normal.array; w = w.isColor ? w : W(w);
        for (i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(w.r, w.g, w.b); }
        g.dispose(); if (a !== g) a.dispose(); return this;
      },
      kotak: function (w, l, t, d, x, y, z, rx, ry, rz) { return this.geo(new T.BoxGeometry(l, t, d), w, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), SATU)); },
      bola: function (w, x, y, z, a, b, c) { return this.geo(new T.IcosahedronGeometry(1, 1), w, _m.makeScale(a, b, c).setPosition(x, y, z)); },
      batang: function (w, a, b, r, r2) {
        _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); var t = _a.length();
        return this.geo(new T.CylinderGeometry(r2 == null ? r : r2, r, t, 5, 1), w, _m.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q.setFromUnitVectors(_b.set(0, 1, 0), _a.normalize()), SATU));
      },
      jadi: function () { var g = new T.BufferGeometry(), s = this; [["position", "p"], ["normal", "n"], ["color", "c"]].forEach(function (k) { g.setAttribute(k[0], new T.Float32BufferAttribute(s[k[1]], 3)); }); buang.push(g); return g; }
    };
    var bWarga = new T.MeshLambertMaterial({ vertexColors: true }); buang.push(bWarga);
    function jamak(g, b, n) { var m = new T.InstancedMesh(g, b, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); A.add(m); buang.push(m); return m; }

    /* ---------------- partikel: asap/percik (biasa), sinar (menyala), riak (rebah di air) ---------------- */
    function kolam(n, o) {
      var g = new T.InstancedBufferGeometry(), a = new Float32Array(n * 4), w = new Float32Array(n * 4);
      g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute("aP", new T.InstancedBufferAttribute(a, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute("aW", new T.InstancedBufferAttribute(w, 4).setUsage(T.DynamicDrawUsage));
      var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.sinar ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide,
        vertexShader: "attribute vec4 aP,aW; varying vec4 vW; varying vec2 vU; void main(){ vW=aW; vU=position.xy; vec4 v=viewMatrix*vec4(aP.xyz" + (o.datar ? "+vec3(position.x,0.,position.y)*aP.w" : "") + ",1.); " + (o.datar ? "" : "v.xy+=position.xy*aP.w; ") + "gl_Position=projectionMatrix*v; }",
        fragmentShader: "varying vec4 vW; varying vec2 vU; void main(){ float r=length(vU); if(r>1.) discard; float a=" + (o.datar ? "smoothstep(1.,.82,r)*smoothstep(.45,.8,r)" : o.sinar ? "pow(1.-r,2.2)" : "smoothstep(1.,.25,r)") + "; gl_FragColor=vec4(vW.rgb,vW.a*a);\n#include <colorspace_fragment>\n}" });
      var me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = o.datar ? 2 : 4; A.add(me); buang.push(g, m);
      return { b: [], n: n, g: g, a: a, w: w, me: me };
    }
    var asap, sinar, riak;
    function butir(k, x, y, z, vx, vy, vz, o) { if (k.b.length >= k.n) k.b.shift(); o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.u = 0; k.b.push(o); }
    function gerakButir(k, dt) {
      var n = 0, i, o, x, f; for (i = k.b.length - 1; i >= 0; i--) {
        o = k.b[i]; o.u += dt; if (o.u >= o.m) { k.b.splice(i, 1); continue; }
        o.vy -= (o.g || 0) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.h) { f = Math.exp(-o.h * dt); o.vx *= f; o.vy *= f; o.vz *= f; }
        x = o.u / o.m; k.a[n * 4] = o.x; k.a[n * 4 + 1] = o.y; k.a[n * 4 + 2] = o.z; k.a[n * 4 + 3] = lerp(o.r, o.r2 == null ? o.r : o.r2, x);
        k.w[n * 4] = o.w.r; k.w[n * 4 + 1] = o.w.g; k.w[n * 4 + 2] = o.w.b; k.w[n * 4 + 3] = (o.a == null ? 1 : o.a) * (1 - x * x); n++;
      }
      k.g.instanceCount = n; k.me.visible = n > 0; if (n) { k.g.attributes.aP.needsUpdate = true; k.g.attributes.aW.needsUpdate = true; }
    }
    /* buih di belakang perahu: dua pita yang melebar lalu hilang */
    var alur = { t: [], n: 34, me: null };
    function siapkanAlur() { var g = new T.BufferGeometry(), n = alur.n, i, k, x = []; g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 12), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("aA", new T.BufferAttribute(new Float32Array(n * 4), 1).setUsage(T.DynamicDrawUsage)); for (i = 0; i < n - 1; i++) for (k = 0; k < 4; k += 2) x.push(i * 4 + k, i * 4 + k + 1, i * 4 + k + 4, i * 4 + k + 1, i * 4 + k + 5, i * 4 + k + 4); g.setIndex(x);
      var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: "attribute float aA; varying float a; varying vec3 p; void main(){ a=aA; p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying float a; varying vec3 p; void main(){ float r=.72+.28*sin(p.x*3.1+sin(p.z*2.3)*2.)*sin(p.z*2.7); gl_FragColor=vec4(.93,.98,.97,a*r); }" });
      alur.me = new T.Mesh(g, m); alur.me.frustumCulled = false; alur.me.renderOrder = 2; A.add(alur.me); buang.push(g, m); }
    function gambarAlur(dt) { var L = alur.t, i, k, q, a = alur.me.geometry.attributes, s, c, u, j; L.forEach(function (q) { q.u += dt; }); while (L.length && L[L.length - 1].u > 4.2) L.pop();
      if (P.air && G.st !== "awal") { s = Math.sin(P.arah); c = Math.cos(P.arah); q = { x: P.x - s * 3.2, z: P.z - c * 3.2, y: P.y + .05, s: c, c: -s, v: Math.abs(P.v), u: 0 }; if (!L.length || Math.hypot(L[0].x - P.x, L[0].z - P.z) > 40) L.length = 0; if (L.length < 2 || Math.hypot(L[1].x - q.x, L[1].z - q.z) > 1.7) { L.unshift(q); if (L.length > alur.n) L.pop(); } else L[0] = q; }
      alur.me.visible = L.length > 2; if (!alur.me.visible) return; for (i = 0; i < alur.n; i++) { q = L[Math.min(i, L.length - 1)]; u = q.u; for (k = 0; k < 4; k++) { j = (k < 2 ? -1 : 1) * (.95 + u * .75 + (k % 2 ? .28 + u * .5 : 0)); a.position.setXYZ(i * 4 + k, q.x + q.s * j, q.y, q.z + q.c * j); a.aA.setX(i * 4 + k, i >= L.length ? 0 : jepit(q.v / 9, 0, 1) * (k % 2 ? .02 : .62) * Math.pow(1 - u / 4.2, 1.5)); } } a.position.needsUpdate = a.aA.needsUpdate = true; }
    var W_AIR = W("#dff1f2"), W_DEBU = W("#c9a97a"), W_PASIR = W("#b58d62"), W_BUIH = W("#eaf6f4");
    function percik(x, y, z, n, k) { for (var i = 0; i < n; i++) { var a = acak() * 6.28, v = antara(.6, 2.4) * k; butir(asap, x, y, z, Math.sin(a) * v, antara(1.6, 4) * k, Math.cos(a) * v, { m: antara(.35, .7), r: .09 * k, r2: .05, g: 9.5, w: W_AIR, a: .85 }); } }
    function cincin(x, y, z, r1, r2, m, a) { butir(riak, x, y, z, 0, 0, 0, { m: m, r: r1, r2: r2, w: W_BUIH, a: a }); }
    function kertasWarna(x, y, z) { var w = ["#ffd36b", "#e4572e", "#2f9c98", "#f7efe0", "#6fae4a"]; for (var i = 0; i < (tenang ? 14 : 46); i++) { var a = acak() * 6.28, v = antara(1, 5); butir(asap, x, y, z, Math.sin(a) * v, antara(3, 8), Math.cos(a) * v, { m: antara(1.2, 2.4), r: antara(.06, .13), g: 5, h: 1.1, w: W(w[i % 5]) }); } }

    /* ---------------- motor dan klotok ---------------- */
    var motor = new T.Group(), rebah = new T.Group(), badan = null, sm = 1, klotok = null, kl = new T.Group(), dek = { y: .5, z: 0 }, bayang, sorot, tersorot;
    motor.rotation.order = "YXZ"; kl.rotation.order = "YXZ"; motor.add(rebah);
    function pasangKendaraan() {
      badan = L.motor(); rebah.add(badan.grup); badan.grup.updateMatrixWorld(true);
      /* pembuat motor bebas memilih depan +z atau -z: dibaca dari letak rodanya */
      if (badan.rodaDepan && badan.rodaBelakang) { badan.rodaDepan.getWorldPosition(_a); badan.rodaBelakang.getWorldPosition(_b); sm = _a.z >= _b.z ? 1 : -1; }
      if (sm < 0) badan.grup.rotation.y += PI; if (!badan.gerak) ["tubuh", "kepala", "tanganKiri", "tanganKanan", "setang"].forEach(function (k) { if (badan[k]) badan[k].userData.a = badan[k].rotation.clone(); });
      klotok = L.klotok(); kl.add(klotok.grup); if (klotok.haluan === -1) klotok.grup.rotation.y += PI; kl.visible = false;
      if (klotok.dek) { dek.y = klotok.dek.y != null ? klotok.dek.y : dek.y; dek.z = klotok.dek.z || 0; }
      ["tanganKiri", "tanganKanan", "kakiKiri", "kakiKanan", "setang", "lampu"].forEach(function (k) { if (badan[k]) badan[k].traverse(function (o) { if (o !== badan.rodaDepan) o.castShadow = false; }); }); /* bayangannya cukup dari badan, kepala, dan roda */
      A.add(motor, kl);
      sorot = new T.SpotLight(0xffe2b0, 0, 46, .52, .75, 1.1); tersorot = new T.Object3D(); motor.add(sorot, tersorot); sorot.position.set(0, 1.15, .7); tersorot.position.set(0, -.6, 14); sorot.target = tersorot;
      var g = new T.PlaneGeometry(1, 1).rotateX(-PI / 2), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec2 v; void main(){ float r=1.-dot(v,v); if(r<0.) discard; gl_FragColor=vec4(.03,.03,.05,r*.5); }" });
      bayang = new T.Mesh(g, m); bayang.scale.set(1.2, 1, 2.6); bayang.renderOrder = 1; A.add(bayang); buang.push(g, m);
    }

    /* ---------------- tempat dan hiasan ---------------- */
    function pasangTempat(e) {
      var d = isi[e.id], o = L.buat(d.model, d); D.pasang(o.grup, e, o.tabrakan || []); if (!o.grup.parent) { o.grup.position.set(e.x, e.y || 0, e.z); o.grup.rotation.y = e.arah || 0; A.add(o.grup); }
      var q = D.lonlat(e.x, e.z); e.dLon = d.lon - q.lon; e.dLat = d.lat - q.lat; e.lm = o; e.nama = d.judulPendek || d.nama; e.nada = d.nada; tempat[e.id] = e; lm.push({ x: e.x, z: e.z, r: o.jejak || e.radius || 14, o: o });
    }
    function pasangHias(h) {
      var o = L.hias(h.id); if (!o || !o.grup) return; var e = (D.hias || []).filter(function (x) { return x.id === h.id; })[0];
      if (!e) { /* dunia tidak menatanya: dekatkan ke jalan tanpa menimpa jalan dan tempat lain */
        var p = D.ke(h.lon, h.lat), q = D.jalanDekat(p.x, p.z), r = o.jejak || 8, a, i; e = { id: h.id, x: p.x, z: p.z, radius: r };
        if (q && !/^jembatan/.test(h.id)) { a = Math.atan2(p.x - q.x, p.z - q.z); if (q.jarak < r + 5) { e.x = q.x + Math.sin(a) * (r + 5); e.z = q.z + Math.cos(a) * (r + 5); }
          for (i = 0; i < 12; i++) lm.forEach(function (l) { var d = Math.hypot(e.x - l.x, e.z - l.z), k = l.r + r + 1 - d; if (k > 0) { e.x += (e.x - l.x) / (d || 1) * k; e.z += (e.z - l.z) / (d || 1) * k; } }); e.arah = Math.atan2(q.x - e.x, q.z - e.z); }
        else e.arah = q ? q.arah : 0;
        e.y = D.tinggi(e.x, e.z);
      }
      D.pasang(o.grup, e, o.tabrakan || []); if (!o.grup.parent) { o.grup.position.set(e.x, e.y || 0, e.z); o.grup.rotation.y = e.arah || 0; A.add(o.grup); }
      lm.push({ x: e.x, z: e.z, r: o.jejak || 8, o: o });
    }

    /* ---------------- keadaan permainan ---------------- */
    var kunjung = new Set(), kec = new Set(), antre = [], kam, hujan, rute = null;
    function nanti(d, f) { antre.push({ t: d, f: f }); }
    function keadaanAwal() {
      var a = D.awal || { x: 0, z: 0, arah: 0 };
      G = { st: "siap", t: 0, jam: MULAI_JAM, jamTuju: null, hari: 0, tujuan: null, oto: false, tiba: null, dekat: null, wilayah: null, wilT: 0, jalan: "", km: 0, tersangkut: 0, pesut: 0, jbt: null, jbtT: 0, simpanT: 0, awasT: 0, tamu: null, pesanT: 0, klak: 0, ambil: 0, tunggu: 0, sapaT: 0, spanduk: {} };
      P = { x: a.x, z: a.z, y: 0, arah: a.arah || 0, v: 0, belok: 0, miring: 0, ang: 0, ys: 0, vs: 0, vy: 0, air: false, jenis: "jalan", kasar: 0, gas: 0, rem: 0, roda: 0, hop: 0 };
      P.y = lantai(P.x, P.z, 99).y; kam = { mode: 0, yaw: P.arah, d: 7, bebas: 1, fov: 62, pos: V(), lihat: V(), dari: V(), dariL: V(), campur: 1, guncang: 0, bidik: null, bidikT: 0, geser: 0, lebar: 0, y: P.y, lx: 0, ly: 0, lt: 0 };
      hujan = { f: 0, tuju: 0, t: antara(150, 230), pelangi: 0, genang: 0 };
    }
    var _l = { y: 0, jenis: "tanah", kasar: 0 };
    function lantai(x, z, y) { var q = D.permukaan(x, z, y); _l.y = q.y; _l.jenis = q.jenis; _l.kasar = q.kasar || 0; return _l; }
    function catat() { /* simpan posisi sebagai lon/lat supaya tetap benar bila dunia ditata ulang */
      if (!D || !G || G.st === "siap" || G.st === "awal") return; var q = D.lonlat(P.x, P.z);
      api.simpan("jalan", { lon: +q.lon.toFixed(5), lat: +q.lat.toFixed(5), arah: +P.arah.toFixed(2), air: P.air, jam: +G.jam.toFixed(2), hari: G.hari, km: Math.round(G.km), kunjung: Array.from(kunjung), kec: Array.from(kec), kam: G.oto ? kam.lama || 0 : kam.mode, pesut: G.pesut, tujuan: G.tujuan && G.tujuan.id });
    }
    /* dunia menggeser tempat sedikit supaya muat; di peta asli penanda pemain dikoreksi mengikuti tempat di dekatnya */
    function diPeta(x, z) { var q = D.lonlat(x, z), a = 0, b = 0, w = 0, i, e, r; for (i in tempat) { e = tempat[i]; r = (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z); if (r > 3e4) continue; r = Math.exp(-r / 3600); w += r; a += e.dLon * r; b += e.dLat * r; } w = Math.max(1, w); return { lon: q.lon + a / w, lat: q.lat + b / w }; }
    function pesan(t, penting) { if (!U || (!penting && G.t < G.pesanT)) return; G.pesanT = G.t + 4; U.pesan(t); }
    function kilas(f) { tirai.classList.add("tutup"); G.st = "pindah"; nanti(.45, function () { f(); kam.yaw = P.arah; kam.bidik = null; kam.campur = 1; nanti(.12, function () { tirai.classList.remove("tutup"); }); }); }
    function letakkan(x, z, arah, air) { P.x = x; P.z = z; P.arah = arah; P.air = !!air; P.feri = null; G.lintas = null; P.v = P.belok = P.miring = P.vy = P.vs = P.ys = 0; P.y = lantai(x, z, 99).y; kam.y = P.y; kam.yaw = arah; G.tersangkut = 0; G.dekat = null; segarkanDekat(); }
    function keJalan() { var q = D.jalanDekat(P.x, P.z); kilas(function () { var a = q.arah || 0; if (Math.cos(a - P.arah) < 0) a += PI; letakkan(q.x, q.z, a, false); G.st = "main"; hitungRute(); }); }

    /* cari air yang cukup lapang di sekitar titik (untuk naik perahu) */
    function airDekat(x, z, arah, jauh) {
      for (var r = 0; r <= (jauh || 44); r += 2.5) for (var i = 0; i < 16; i++) { var a = (arah || 0) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI / 8, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
        if (lantai(px, pz, -99).jenis === "air" && !D.tabrak(px, pz, 4, "perahu").kena) return { x: px, z: pz, arah: a }; if (!r) break; }
      return null;
    }

    /* ---------------- masukan pemain ---------------- */
    function panelBuka() { return !!(U && U.terbuka && U.terbuka()); }
    var msk = { gas: 0, belok: 0, rem: 0, lari: false, klakson: false }, paksa = null;
    function masukan() {
      var m = (typeof paksa === "function" ? paksa(P, G) : paksa) || (U && !panelBuka() && (typeof U.masukan === "function" ? U.masukan() : U.masukan)) || {};
      msk.gas = jepit(angka(m.gas), 0, 1); msk.belok = jepit(angka(m.belok), -1, 1); msk.rem = jepit(angka(m.rem), 0, 1); msk.lari = !!m.lari; msk.klakson = !!m.klakson; return msk;
    }

    /* ---------------- fisika motor ---------------- */
    var _t = { x: 0, z: 0 };
    function geserKe(nx, nz, r, moda) { /* tabrakan lembut: digeser, laju berkurang sesuai arah benturan */
      var q = D.tabrak(nx, nz, r, moda), dx = q.x - nx, dz = q.z - nz, n = Math.hypot(dx, dz), k = 0;
      if (q.kena && n > 1e-4) { dx /= n; dz /= n; k = Math.max(0, -(dx * Math.sin(P.arah) + dz * Math.cos(P.arah)) * (P.v < 0 ? -1 : 1));
        if (k > .25) { if (Math.abs(P.v) * k > 5) { api.bunyi.derau(.16, .3, 420); api.getar(20); kam.guncang = Math.min(1, Math.abs(P.v) * k * .05); P.vs += 1.2; } P.v *= 1 - Math.min(.85, k * .8); }
        /* hidung ikut membelok menyusuri dinding, jadi menahan gas saja sudah lolos */
        var s = dx * Math.cos(P.arah) - dz * Math.sin(P.arah); P.arah += jepit(s, -1, 1) * k * .06 * (P.v < 0 ? -1 : 1);
        if (k > .8 && moda === "motor" && P.v >= 0 && G.jd) P.arah += jepit(putar(Math.atan2(G.jd.x - P.x, G.jd.z - P.z) - P.arah), -1, 1) * .03; } /* mentok lurus: pelan-pelan menoleh ke jalan */
      _t.x = q.x; _t.z = q.z; return k;
    }
    function tapak(dt, naikTurun) { /* ikut permukaan, loncatan kecil di tanjakan, suspensi, dan kemiringan badan */
      var s = Math.sin(P.arah), c = Math.cos(P.arah), d = lantai(P.x + s * .7, P.z + c * .7, P.y + .6).y, b = lantai(P.x - s * .7, P.z - c * .7, P.y + .6).y, q = lantai(P.x, P.z, P.y + .6), lama = P.dasar == null ? q.y : P.dasar;
      P.jenis = q.jenis; P.kasar = q.kasar; P.dasar = q.y; var naik = jepit((q.y - lama) / Math.max(dt, .001), -14, 9);
      if (Math.abs(q.y - lama) > 1.6) naik = 0;
      if (P.y <= q.y + .02) { P.vy = naikTurun ? naik : 0; P.y = q.y; } else { P.vy -= 19 * dt; P.y += P.vy * dt; if (P.y <= q.y) { if (P.vy < naik - 4) { P.vs -= 1.7; api.bunyi.derau(.08, .22, 380); debu(5); } P.y = q.y; P.vy = naik; } }
      if (P.y > q.y + 4) P.y = redam(P.y, q.y, 6, dt);
      if (P.vy > 6) P.vy = 6;
      var ay = -P.ys * 150 - P.vs * 11, goy = P.kasar * Math.min(1, Math.abs(P.v) / 9); if (goy > .05 && acak() < dt * 16) P.vs += antara(-1, 1) * goy * 1.5; P.vs += ay * dt; P.ys = jepit(P.ys + P.vs * dt, -.13, .12);
      P.ang = redam(P.ang, jepit(Math.atan2(d - b, 1.4), -.6, .6), 12, dt);
    }
    function langkahMotor(dt, m) {
      var x = P.x, z = P.z, tanah = P.jenis === "tanah" || P.jenis === "air", puncak = (m.lari ? LARI : LAJU) * (tanah ? .55 : 1), v = P.v, a;
      P.gas = redam(P.gas, m.gas, 7, dt); P.rem = m.rem;
      if (m.rem > .1) { v -= (v > .3 ? 17 : 4.5) * m.rem * dt; if (v < -3.4) v = -3.4; }
      else if (m.gas > .05) { a = puncak * Math.max(.35, m.gas); v += v < a ? (8.4 * (1 - .62 * Math.max(0, v) / puncak)) * dt : -Math.min(v - a, (tanah ? 11 : 5) * dt); }
      else v -= Math.sign(v) * Math.min(Math.abs(v), (1.7 + Math.abs(v) * .17) * dt);
      P.v = v - Math.sin(P.ang) * 3.2 * dt;
      P.belok = redam(P.belok, m.belok, Math.abs(m.belok) > .02 ? 7 : 10, dt);
      var av = Math.abs(P.v), gir = Math.min(av * .34, 1.75 - .036 * av) * P.belok * (P.v < -.1 ? -1 : 1); P.arah -= gir * dt;
      /* bantuan halus: selama setir dibiarkan lurus, motor mengikuti lajur kiri jalan yang ada di depannya */
      if (!tanah && Math.abs(m.belok) < .08 && P.v > 4) {
        if ((G.bantuT = (G.bantuT || 0) - dt) < 0) { G.bantuT = .1; a = 4.5 + av * .42; var q = D.jalanDekat(P.x + Math.sin(P.arah) * a, P.z + Math.cos(P.arah) * a), h = q ? q.arah || 0 : 0; if (Math.cos(h - P.arah) < 0) h += PI;
          G.bantu = q && q.jarak < 6.5 ? putar(Math.atan2(q.x + Math.cos(h) * 1.1 - P.x, q.z - Math.sin(h) * 1.1 - P.z) - P.arah) : 0; if (Math.abs(G.bantu) > .75) G.bantu = 0; }
        a = jepit((G.bantu || 0) * 2.6, -1, 1); P.arah += a * dt; P.miring = redam(P.miring, jepit(-a * av * .036, -.36, .36), 5, dt);
      } else G.bantuT = 0;
      P.miring = redam(P.miring, jepit(gir * av * .036, -.46, .46), 7, dt);
      geserKe(x + Math.sin(P.arah) * P.v * dt, z + Math.cos(P.arah) * P.v * dt, .75, "motor"); P.x = _t.x; P.z = _t.z; tapak(dt, true);
      a = Math.hypot(P.x - x, P.z - z); G.km += a; P.roda += P.v * dt / .3;
      G.tersangkut = m.gas > .3 && a < .5 * dt ? G.tersangkut + dt : Math.max(0, G.tersangkut - dt * 2);
      if (av > 3) { P.db = (P.db || 0) - dt * av; if (P.db < 0) { P.db = tanah ? .8 : P.kasar > .3 ? 1.5 : 1e3; if (P.db < 99) debu(1); if (P.db > 99) P.db = 2; } }
      if (hujan.genang > .1 && av > 4) cekGenang(av);
    }
    function debu(n) { if (hujan.genang > .3) return; for (var i = 0; i < n; i++) butir(asap, P.x - Math.sin(P.arah) * .7 + antara(-.2, .2), P.y + .12, P.z - Math.cos(P.arah) * .7 + antara(-.2, .2), antara(-.7, .7), antara(.4, 1.1), antara(-.7, .7), { m: antara(.6, 1.2), r: .16, r2: .85, h: 1.4, w: P.jenis === "tanah" ? W_DEBU : W_PASIR, a: .34 }); }

    /* ---------------- fisika klotok ---------------- */
    function langkahPerahu(dt, m) {
      var x = P.x, z = P.z, puncak = m.lari ? PERAHU_LARI : PERAHU, a; P.gas = redam(P.gas, m.gas, 3, dt); P.rem = m.rem;
      if (m.rem > .1) P.v = Math.max(-2.5, P.v - 5 * m.rem * dt); else if (m.gas > .05) { a = puncak * Math.max(.3, m.gas); P.v += (a - P.v) * (1 - Math.exp(-.55 * dt)); } else P.v *= Math.exp(-.34 * dt);
      P.belok = redam(P.belok, m.belok, 1.7, dt); var av = Math.abs(P.v), gir = P.belok * Math.min(.18 + av * .1, .82); P.arah -= gir * dt; P.miring = redam(P.miring, -gir * av * .02, 2.5, dt);
      geserKe(x + Math.sin(P.arah) * P.v * dt, z + Math.cos(P.arah) * P.v * dt, 2.2, "perahu"); P.x = _t.x; P.z = _t.z;
      var s = Math.sin(P.arah), c = Math.cos(P.arah), h = D.tabrak(P.x + s * 3.6, P.z + c * 3.6, 1.3, "perahu"), dx = h.x - P.x - s * 3.6, dz = h.z - P.z - c * 3.6; if (h.kena) { P.x += dx * .5; P.z += dz * .5; P.arah += jepit((dx * c - dz * s) * .12, -.03, .03); if (P.v > 3) P.v *= 1 - .9 * dt; } apung(dt); a = Math.hypot(P.x - x, P.z - z); G.km += a;
      G.tersangkut = m.gas > .3 && a < .4 * dt ? G.tersangkut + dt : Math.max(0, G.tersangkut - dt * 2);
    }
    function apung(dt) {
      var q = lantai(P.x, P.z, -99), av = Math.abs(P.v); P.jenis = "air"; P.kasar = 0; if (q.jenis === "air") P.muka = q.y; P.y = redam(P.y, P.muka == null ? q.y : P.muka, 8, dt); P.dasar = null; P.vy = 0;
      P.ang = redam(P.ang, -av * .006, 2, dt); P.ys = redam(P.ys, 0, 6, dt); P.vs = 0; P.rk = (P.rk || 0) - dt * (1 + av);
      if (P.rk < 0) { P.rk = 2.1; var s = Math.sin(P.arah), c = Math.cos(P.arah), i; if (av < 1.5) cincin(P.x, P.y + .04, P.z, 1.6, 4.5, 3, .1);
        if (av > 6) for (i = -1; i < 2; i += 2) butir(asap, P.x + s * 3.9 + c * i * .8, P.y + .15, P.z + c * 3.9 - s * i * .8, c * i * 1.6, antara(.6, 1.3), -s * i * 1.6, { m: .55, r: .12, r2: .4, g: 4, w: W_AIR, a: .5 }); }
    }
    function arahLapang(x, z, arah) { /* haluan ke perairan yang paling panjang, condong ke arah tujuan */
      var b = arah, bn = -1, i, a, r, n, t = G.tujuan ? Math.atan2(G.tujuan.x - x, G.tujuan.z - z) : arah; for (i = 0; i < 16; i++) { a = arah + i * PI / 8; for (r = 4; r < 72 && lantai(x + Math.sin(a) * r, z + Math.cos(a) * r, -99).jenis === "air"; r += 4); n = r + 14 * Math.cos(a - t); if (n > bn) { bn = n; b = a; } } return b;
    }
    function naikPerahu(d) {
      var q = airDekat(d.x, d.z, d.arah, 60); if (!q) return pesan("Perahunya belum bisa merapat di sini.", true); api.bunyi.main("klik");
      kilas(function () { letakkan(q.x, q.z, arahLapang(q.x, q.z, q.arah), true); G.st = "main"; hitungRute(); pesan("Naik klotok. Motornya ikut di atas.", true); });
    }
    function turunPerahu(d) { kilas(function () { var q = d.darat, a = (d.arah || 0) + PI; if (!q) { q = D.jalanDekat(d.x, d.z); a = q.arah || 0; } letakkan(q.x, q.z, a, false); G.st = "main"; hitungRute(); }); }

    /* ---------------- feri milik dunia: menunggu di sisi pemain, lalu ikut membawa motornya ---------------- */
    function posFeri(f, x, z) { return (x - f.a.x) * f.dx + (z - f.a.z) * f.dz; }
    function feriDekat(x, z, r) { var b = null; (D.feri || []).forEach(function (f) { var s = jepit(posFeri(f, x, z), 0, f.L), d = Math.hypot(f.a.x + f.dx * s - x, f.a.z + f.dz * s - z); if (d < r) { r = d; b = f; } }); return b; }
    function sandar(f, b) { f.t = b ? 14 + Math.max(4, f.s1 - f.s0) / 3.2 : 0; }
    function naikFeri(f) { var s = posFeri(f, P.x, P.z), b = s > f.L / 2, u = b ? f.a : f.b, r = { p: [{ x: P.x, z: P.z, m: "feri", s: 0 }, { x: b ? f.b.x : f.a.x, z: b ? f.b.z : f.a.z, m: "feri" }, { x: u.x, z: u.z, m: "feri" }], s: 0, i: 0 }, q = D.jalanDekat(u.x + f.dx * (b ? -7 : 7), u.z + f.dz * (b ? -7 : 7)); if (jarak(q, u) < 16) r.p.push({ x: q.x, z: q.z, m: "motor" }); if (s > 1 && s < f.L - 1) r.p.splice(1, 1); for (s = 1; s < r.p.length; s++) r.p[s].s = r.p[s - 1].s + Math.max(.01, jarak(r.p[s], r.p[s - 1])); r.pj = r.p[s - 1].s; G.lintas = r; }

    /* ---------------- rute: dihaluskan, dipakai penunjuk jalan dan mode Otomatis ---------------- */
    function buatRute(t) {
      var r = D.rute(P.x, P.z, { x: t.x, z: t.z }) || [], a = [{ x: P.x, z: P.z, m: P.air ? "perahu" : "motor" }], o = [], i, j, n, s = 0;
      r.forEach(function (q) { var k = a[a.length - 1]; if (Math.hypot(q.x - k.x, q.z - k.z) > .6) a.push({ x: q.x, z: q.z, m: String(q.moda || "motor") }); });
      if (a.length < 2) a.push({ x: t.x, z: t.z, m: a[0].m });
      while (a.length > 2) { /* titik pertama ada di belakang padahal jalannya lewat sini */
        var ux = a[1].x - a[0].x, uz = a[1].z - a[0].z, wx = a[2].x - a[1].x, wz = a[2].z - a[1].z, l = Math.hypot(wx, wz), p = -(ux * wx + uz * wz) / (l * l); if (p <= 0 || p >= 1 || Math.abs(ux * wz - uz * wx) / l > 7) break; a.splice(1, 1); }
      o.push(a[0]);
      for (i = 1; i < a.length - 1; i++) {
        var A0 = a[i - 1], B = a[i], C = a[i + 1], l1 = jarak(A0, B), l2 = jarak(B, C), x1 = (B.x - A0.x) / l1, z1 = (B.z - A0.z) / l1, x2 = (C.x - B.x) / l2, z2 = (C.z - B.z) / l2, sd = Math.acos(jepit(x1 * x2 + z1 * z2, -1, 1)), k = Math.min(8, l1 * .45, l2 * .45);
        if (sd < .1 || k < .3) { o.push(B); continue; }
        for (n = Math.ceil(sd / .2) + 1, j = 0; j <= n; j++) { var u = j / n, w1 = (1 - u) * (1 - u), w2 = 2 * u * (1 - u), w3 = u * u; o.push({ x: w1 * (B.x - x1 * k) + w2 * B.x + w3 * (B.x + x2 * k), z: w1 * (B.z - z1 * k) + w2 * B.z + w3 * (B.z + z2 * k), m: u < .5 ? B.m : C.m }); }
      }
      o.push(a[a.length - 1]); o[0].s = 0; for (i = 1; i < o.length; i++) o[i].s = s += jarak(o[i], o[i - 1]);
      return { p: o, pj: s, s: 0, i: 0 };
    }
    function diRute(r, s, o) { var i = r.i, p = r.p, t, a, b; s = jepit(s, 0, r.pj); while (i > 0 && p[i].s > s) i--; while (i < p.length - 2 && p[i + 1].s < s) i++; a = p[i]; b = p[i + 1]; t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0; o.x = lerp(a.x, b.x, t); o.z = lerp(a.z, b.z, t); o.m = b.m; o.i = i; o.dx = (b.x - a.x) / (b.s - a.s || 1); o.dz = (b.z - a.z) / (b.s - a.s || 1); return o; }
    function hitungRute() {
      rute = G.tujuan ? ukurNyata(buatRute(G.tujuan)) : null; G.jauhT = 0; panah.t = 0; if (U.tujuan) U.tujuan(G.tujuan ? G.tujuan.id : null); if (!U.rute) return; if (!rute) return U.rute(null);
      var t = [], l = -99, n = rute.p.length; rute.p.forEach(function (q, i) { if (q.s - l > 9 || i === n - 1) { l = q.s; t.push(diPeta(q.x, q.z)); } }); U.rute(t);
    }
    /* jarak di dunia dipadatkan; yang ditulis di layar tetap jarak sebenarnya (km), sama seperti di peta */
    function ukurNyata(r) { var a = null, n = 0; r.p.forEach(function (q) { var b = D.lonlat(q.x, q.z); if (a) n += Math.hypot((b.lon - a.lon) * 111.32, (b.lat - a.lat) * 110.57); q.n = n; a = b; }); return r; }
    function sisaNyata() { if (!rute) return null; var p = rute.p, i = Math.min(rute.i || 0, p.length - 2), a = p[i], b = p[i + 1], n = p[p.length - 1].n - lerp(a.n, b.n, jepit((rute.s - a.s) / (b.s - a.s || 1), 0, 1)); return isFinite(n) ? n : null; }
    function batalTujuan() { G.tujuan = null; rute = null; hitungRute(); }
    var _r1 = {}, _r2 = {}, _r3 = {};
    function ikutiRute(dt) { /* mode manual: majukan penunjuk; hitung ulang bila pemain memilih jalan lain */
      if (!rute || !G.tujuan) return; var i, b = 1e9, s = rute.s, d; for (i = -12; i <= 40; i += 4) { diRute(rute, rute.s + i, _r1); d = Math.hypot(_r1.x - P.x, _r1.z - P.z); if (d < b) { b = d; s = jepit(rute.s + i, 0, rute.pj); } }
      rute.s = s; rute.i = diRute(rute, s, _r1).i; G.jauhT = b > 26 ? (G.jauhT || 0) + dt : 0; if (G.jauhT > 2.5) hitungRute();
    }

    /* ---------------- mode Otomatis: bergerak persis di rute, jadi tidak bisa tersangkut ---------------- */
    var airModa = /air|perahu|feri|klotok/i;
    function aturOto(ya, diambil) {
      if (G.oto === ya) return; G.oto = ya; G.ambil = 0; G.tunggu = 0; kam.bidikT = 0; kam.bidik = null; kam.no = -1; mulaiCampur(); if (ya) { kam.lama = kam.mode; if (!kam.mode) kam.mode = 1; } else if (kam.mode === 1) kam.mode = kam.lama || 0;
      if (ya) { if (!G.tujuan) saran(true); hitungRute(); if (!diambil) pesan("Otomatis menyala. Santai saja, belok kapan pun untuk ambil setang.", true); } else if (diambil) pesan("Setang di tanganmu.", true);
      if (U.otomatis) U.otomatis(ya); if (!ya && (P.feri || P.jenis === "feri")) { var f = feriDekat(P.x, P.z, 30); if (f) naikFeri(f); } /* setang diserahkan setelah sampai seberang */ segarkanDekat();
    }
    function langkahOto(dt, m) {
      var r = G.lintas || rute; if (!G.lintas && (Math.abs(m.belok) > .35 || m.rem > .35)) { G.ambil += dt; if (G.ambil > .1) return aturOto(false, true); } else G.ambil = 0;
      P.belok = 0; P.rem = 0;
      if (G.tunggu > 0) { G.tunggu -= dt; P.v = redam(P.v, 0, 6, dt); P.air ? apung(dt) : tapak(dt, false); P.miring = redam(P.miring, 0, 5, dt); return; }
      if (!r || !(G.tujuan || G.lintas)) { P.v = redam(P.v, 0, 3, dt); P.air ? apung(dt) : tapak(dt, true); P.miring = redam(P.miring, 0, 5, dt); if (!G.tiba && !G.habis) { saran(true); hitungRute(); } return; }
      var sisa = r.pj - r.s, o = diRute(r, r.s, _r1), cepat = m.gas > .5 || m.lari, puncak = P.feri ? 6.5 : o.m === "feri" ? 5 : P.air ? (cepat ? PERAHU_LARI : PERAHU) : cepat ? LARI : G.wilayah === "Tenggarong" ? LAJU : LAJU * 1.2, d1, d2, x = P.x, z = P.z; r.i = o.i;
      d1 = diRute(r, r.s + 2 + Math.abs(P.v) * .55, _r2); var bk = Math.acos(jepit(d1.dx * o.dx + d1.dz * o.dz, -1, 1)); d2 = diRute(r, r.s + 4 + Math.abs(P.v) * 1.1, _r3); bk = Math.max(bk, .7 * Math.acos(jepit(d2.dx * o.dx + d2.dz * o.dz, -1, 1)));
      var tj = diRute(r, r.s + 3.2, _r2), beda = putar(Math.atan2(tj.x - o.x, tj.z - o.z) - P.arah), mau = Math.min(puncak * jepit(1.08 - bk * .62, .34, 1), Math.sqrt(7 * Math.max(0, sisa)) + .5); if (Math.abs(beda) > .8 && r.s < 6) mau = Math.min(mau, 2.6);
      if (P.jenis === "tanah" && r.s > 14) mau = Math.min(mau, LAJU * .75);
      if (P.air && !cepat && pesut.k.length && !pesut.k[0].kabur) mau = Math.min(mau, 3); /* motorisnya tahu diri: pelan selama ada pesut */
      P.v += jepit(mau - P.v, -9 * dt, (P.air ? 3 : 5.5) * dt); P.gas = redam(P.gas, mau > P.v + .2 ? .9 : .45, 3, dt); r.s += P.v * dt;
      o = diRute(r, r.s, _r1); r.i = o.i; var f = o.m === "feri" ? feriDekat(o.x, o.z, 9) : null, sf = 0; if (f) { P.ramp = sf = posFeri(f, o.x, o.z); f.pakai = G.t; f.ps = jepit(sf, f.s0, f.s1); P.feri = Math.abs(sf - f.ps) < 8 ? f : null; } else P.feri = null;
      if (f) { G.lajur = 0; P.air = false; P.x = redam(P.x, o.x, 6, dt); P.z = redam(P.z, o.z, 6, dt); P.arah += jepit(beda * 4, -2, 2) * dt; P.belok = P.miring = P.ang = 0; P.dasar = null; P.kasar = 0; P.jenis = "feri"; P.y = redam(P.y, P.feri ? .74 : lerp(1.4, .4, jepit((Math.min(sf, f.L - sf) + 3) / (f.s0 - 5), 0, 1)), 9, dt); G.km += P.v * dt; P.roda += (P.feri && f.ps > f.s0 && f.ps < f.s1 ? 0 : P.v * dt / .3); if (sisa < .6) usaiLintas(); return; }
      var ada = airModa.test(o.m) || lantai(o.x, o.z, P.y + .6).jenis === "air";
      if (ada !== P.air) { /* naik/turun feri atau klotok: berhenti sejenak lalu lompatan kecil */
        P.air = ada; P.hop = 1; G.tunggu = 1; P.dasar = null; if (ada) { P.muka = null; P.yA = P.y; } api.bunyi.main("loncat"); if (kam.mode === 1) kam.bidikT = 0; else mulaiCampur(); }
      if ((G.lajurT = (G.lajurT || 0) - dt) < 0) { G.lajurT = .3; G.lajurTuju = lantai(o.x + o.dz * 3, o.z - o.dx * 3, P.y + .6).jenis === "tanah" ? .35 : 1.7; } G.lajur = redam(G.lajur || 0, P.air ? 0 : G.lajurTuju, 1.4, dt); /* lajur kiri bila jalannya cukup lebar */
      var k, kiri = G.lajur * halus(2, 16, r.s) * halus(1, 14, sisa), px = o.x + o.dz * kiri, pz = o.z - o.dx * kiri; k = 1 - Math.exp(-10 * dt); P.x = lerp(P.x, px, k); P.z = lerp(P.z, pz, k); if (Math.hypot(P.x - px, P.z - pz) > 6) { P.x = px; P.z = pz; }
      var gir = jepit(beda * (P.air ? 2 : 5), -2.6, 2.6); P.arah += gir * dt; P.miring = redam(P.miring, P.air ? gir * P.v * .012 : jepit(-gir * P.v * .034, -.42, .42), P.air ? 2.5 : 5, dt); P.belok = -gir * .4;
      P.air ? apung(dt) : tapak(dt, true); G.km += Math.hypot(P.x - x, P.z - z); P.roda += P.v * dt / .3;
      if (!P.air && P.kasar > .3 && acak() < dt * P.v * .5) debu(1); if (hujan.genang > .1 && !P.air) cekGenang(P.v);
      if (G.lintas) { if (sisa < .6) usaiLintas(); return; }
      if (sisa < .6 || (jarak(P, G.tujuan) < jangkau(G.tujuan) * .8 && sisa < 6)) tiba();
    }
    function usaiLintas() { G.lintas = null; P.feri = null; P.dasar = null; P.jenis = "jalan"; if (G.tujuan) hitungRute(); G.sudahF = G.t; }
    function tiba() {
      var e = G.tujuan; batalTujuan(); P.v *= .4; if (e.kec) { pesan("Sampai di " + e.nama + ".", true); G.habis = true; nanti(4, function () { G.habis = false; }); return; }
      G.tiba = e.id; nanti(.7, function coba() { if (G.st !== "main" || G.tiba !== e.id || !G.oto) return; if (panelBuka()) nanti(1, coba); else singgah(e.id); });
    }

    /* ---------------- tujuan dan saran ---------------- */
    function cari(id) { /* tempat biasa atau ibu kota kecamatan ("kec:Tabang") */
      if (tempat[id]) return tempat[id]; var n = String(id).replace(/^kec:/, ""), k = data.geo.kecamatan.filter(function (x) { return x.nama === n; })[0], p; if (!k) return null; p = k.simpul ? D.ke(k.simpul[0], k.simpul[1]) : D.ke(k.lon, k.lat); return { id: "kec:" + n, nama: n, x: p.x, z: p.z, y: D.tinggi(p.x, p.z), radius: 12, kec: true };
    }
    function aturTujuan(id, diam) { if (id == null) { batalTujuan(); G.habis = true; if (G.oto) aturOto(false); return; } var e = cari(id); if (!e) return; G.tujuan = e; G.tiba = null; G.habis = false; hitungRute(); if (!diam) pesan((G.oto ? "Berangkat ke " : "Tujuan: ") + e.nama, true); }
    function saran(diam) { /* yang belum dikunjungi, dekat, dan kira-kira searah */
      var b = 1e9, p = null; Object.keys(tempat).forEach(function (id) { var e = tempat[id], d; if (kunjung.has(id) || id === G.tiba) return; d = jarak(e, P); d *= 1 + .45 * (1 - Math.cos(Math.atan2(e.x - P.x, e.z - P.z) - P.arah)) * halus(20, 80, d); if (isi[id].kecamatan === "Tenggarong") d *= .8; if (d < b) { b = d; p = e; } });
      if (!p && G.oto) { var k = Object.keys(tempat).filter(function (id) { return id !== G.tiba && id !== G.sudah; }), m = k.filter(function (id) { return jarak(tempat[id], P) < 900; }); if (m.length) k = m; p = tempat[k[Math.floor(acak() * k.length)]]; } /* paspor penuh: Otomatis keliling lagi */
      G.habis = !p; if (p) aturTujuan(p.id, diam); return p;
    }
    function jangkau(e) { return Math.max(e.radius || 0, (e.lm && e.lm.jejak || 3) + 9); }

    /* ---------------- singgah, cap, dan loncat ---------------- */
    function singgah(id) {
      var e = tempat[id], d = isi[id], baru = !kunjung.has(id), hormat = d.nada === "hormat"; if (!e || G.st !== "main") return;
      G.st = "singgah"; G.tamu = id; G.dekat = null; G.tiba = null; P.v = 0; mulaiCampur(); kam.orbit = 0; kam.sisi = sisiSinggah(e); hudKini(true); if (G.tujuan && G.tujuan.id === id) batalTujuan();
      if (baru) { kunjung.add(id); api.skor.simpan(kunjung.size); } catat(); if (hormat && U.musik && U.musik()) { G.hormat = true; U.musik(false); }
      nanti(tenang ? .3 : baru ? 1.5 : .8, function () {
        if (baru && !hormat) { kertasWarna(P.x + Math.sin(P.arah), P.y + 2, P.z + Math.cos(P.arah)); api.bunyi.main("menang"); api.getar(30); } else if (baru) { api.bunyi.nada(392, 1.6, "sine", .1); api.bunyi.nada(588, 2, "sine", .06, .3); }
        var j; G.kartu = true; G.diam = 0; try { j = U.kartu(id, { baru: baru }); } catch (x) { if (window.console) console.error(x); } Promise.resolve(j).then(function () { usaiSinggah(id, baru); });
      });
    }
    function sisiSinggah(e) { /* sudut kamera terbaik di sekeliling tempat: paling sedikit terhalang dan paling dekat ke depannya */
      var p = e.lm.pandang || {}, d = (p.jarak || (e.lm.jejak || 10) * 2) * (K.aspect < .85 ? 1.25 : 1), s0 = p.sudut || 0, b = s0, bn = 1e9; [0, -2 * s0, -s0, .35, -.35, .8, -.8, 1.3, -1.3].forEach(function (g, i) {
        var n = i * .5, a, k, x, z; for (a = -.5; a <= .5; a += .25) for (k = 1.06; k > .5; k -= .09) { x = e.x + Math.sin((e.arah || 0) + s0 + g + a) * d * k; z = e.z + Math.cos((e.arah || 0) + s0 + g + a) * d * k; if (D.tabrak(x, z, k > .8 ? 1.1 : .5, "motor").kena && lantai(x, z, 99).jenis !== "air") n += k > .8 ? 1.6 : .5; } if (n < bn) { bn = n; b = s0 + g; } }); return b;
    }
    function usaiSinggah(id, baru) {
      if (tamat || G.st !== "singgah" || G.tamu !== id) return; G.st = "main"; G.tamu = null; G.kartu = false; mulaiCampur(); musikLagi(); G.sudah = id;
      if (!G.tujuan) { var p = saran(true); if (p) pesan("Berikutnya: " + p.nama + ".", true); else if (G.oto) aturOto(false); } catat();
    }
    function musikLagi() { if (G && G.hormat) { G.hormat = false; U.musik(true); } }
    function depan(e) { /* titik parkir di depan tempat; di air bila tempatnya memang hanya bisa didatangi dengan perahu */
      var t = e.singgah && isFinite(e.singgah.x) ? e.singgah : D.jalanDekat(e.x, e.z), l = lantai(t.x, t.z, 99).jenis, a = Math.atan2(e.x - t.x, e.z - t.z), q, w; if (l === "air") { w = airDekat(t.x, t.z, a, 90); if (w) return { x: w.x, z: w.z, arah: Math.atan2(e.x - w.x, e.z - w.z), air: true }; }
      q = D.jalanDekat(t.x, t.z); if (q && q.jarak < 5) { a = q.arah || 0; if (Math.cos(a - Math.atan2(e.x - q.x, e.z - q.z)) < 0) a += PI; if (!e.kec && lantai(q.x - Math.sin(a) * 6, q.z - Math.cos(a) * 6, 99).jenis !== "air" && l !== "dermaga") { q.x -= Math.sin(a) * 6; q.z -= Math.cos(a) * 6; } return { x: q.x, z: q.z, arah: a, air: false }; } return { x: t.x, z: t.z, arah: a, air: false };
    }
    function loncat(id) {
      var e = cari(id); if (!e || !(e.kec ? kec.has(e.nama) : kunjung.has(id)) || (G.st !== "main" && G.st !== "singgah")) return; api.bunyi.nada(330, .7, "sine", .12, 0, 880);
      kilas(function () { var q = depan(e); letakkan(q.x, q.z, q.arah, q.air); G.st = "main"; G.sudah = id; if (G.tujuan) hitungRute(); pesan("Sampai di " + e.nama, true); catat(); });
    }

    /* ---------------- yang ada di dekat pemain ---------------- */
    function segarkanDekat() {
      var b = null, bd = 1e9, d, i, e, q; G.khidmat = khidmat.some(function (t) { return tempat[t.id] && jarak(tempat[t.id], P) < 90; }); G.jd = D.jalanDekat(P.x, P.z); if (G.jd) { G.jd = { x: G.jd.x, z: G.jd.z, arah: G.jd.arah || 0, nama: G.jd.nama, jarak: G.jd.jarak }; if (G.jd.jarak < 12) { if (G.jd.nama) { G.jalan = G.jd.nama; G.anonim = 0; } else if ((G.anonim = (G.anonim || 0) + 1) > 4) G.jalan = ""; } } /* jalan tanpa nama di peta: rambu lama jangan terbawa */
      if (G.tersangkut > 3) { G.dekat = { id: "jalan", teks: "Balik ke jalan" }; return; }
      Object.keys(tempat).forEach(function (id) { e = tempat[id]; d = jarak(e, P) - jangkau(e); if (e.singgah && isFinite(e.singgah.x)) d = Math.min(d, Math.max(-1, jarak(e.singgah, P) - 11)); if (e === G.tujuan && d < 0) d -= 50; if (G.tiba === id) d = -99; if (kunjung.has(id)) d += 3; if (id === G.sudah && d > -99) { if (d > 12) G.sudah = null; else return; } if (d < 0 && d < bd) { bd = d; b = e; } });
      if (b) { G.dekat = { id: b.id, teks: "Singgah" }; return; }
      q = !P.air && !G.lintas && G.t - (G.sudahF || -9) > 6 && feriDekat(P.x, P.z, 9); if (q && !G.oto) { G.dekat = { id: "feri", teks: "Naik feri", d: q }; return; }
      if (G.lintas) { G.dekat = null; return; }
      for (i = 0, bd = P.air ? 16 : 9; i < (D.dermaga || []).length; i++) { q = D.dermaga[i]; d = jarak(q, P); if (q.darat && !P.air) d = Math.min(d, jarak(q.darat, P)); if (d < bd) { bd = d; b = q; } }
      G.dekat = b ? { id: P.air ? "turun" : "naik", nama: b.nama, teks: P.air ? "Naik ke darat" : "Naik klotok", d: b } : null;
    }
    function aksi() {
      var d = G.dekat; if (G.st === "pembuka") return lewatiPembuka(); if (!d || G.st !== "main") return; api.bunyi.main("klik");
      if (d.id === "jalan") keJalan(); else if (d.id === "feri") { naikFeri(d.d); G.dekat = null; pesan("Naik feri. Santai dulu, sebentar juga sampai.", true); } else if (d.id === "naik") { aturOto(false); naikPerahu(d.d); } else if (d.id === "turun") { aturOto(false); turunPerahu(d.d); } else singgah(d.id);
    }
    function cekWilayah(dt) { /* gapura dan batas kecamatan */
      G.awasT -= dt; if (G.awasT > 0) return; G.awasT = .25; segarkanDekat(); if (!G.oto) ikutiRute(.25); if (G.kenal && (G.oto || !G.dekat)) { if (G.oto) G.kenal = false; else tunjukkan(kunjung.size === 1 && G.sudah === "bps-kukar"); }
      var n = D.kecamatanDi(P.x, P.z), g = null; G.kec = kecAda[n] ? n : ""; (D.gerbang || []).forEach(function (q) { if (Math.abs(q.x - P.x) < 14 && jarak(q, P) < 14) g = q; });
      if (n && !kecAda[n]) { if (G.wilayah !== "" && G.wilayah != null) pesan("Melintas di " + (/^Kota/.test(n) ? n : "Kota " + n) + "."); G.wilayah = ""; } else if (n && n !== G.wilayah) { G.wilT += .25; if ((g || G.wilT > 1.6) && G.t > G.sapaT) { var awal = G.wilayah == null; G.wilayah = n; G.wilT = 0; if (!(G.t - (G.spanduk[n] == null ? -99 : G.spanduk[n]) < 90)) U.kecamatan(n); G.spanduk[n] = G.t; if (!kec.has(n)) { kec.add(n); if (!awal) api.bunyi.main("ambil"); } } } else G.wilT = 0;
      /* momen kecil di jembatan */
      if (!P.air && P.jenis === "jembatan") { G.jbtT += .25; if (G.jbtT > .6 && G.jbt !== G.jalan) { G.jbt = G.jalan; kam.lebar = 1; if (/jembatan/i.test(G.jalan || "")) { pesan(G.jalan.replace("Jembatan Kartanegara", "Jembatan Kutai Kartanegara").replace("Jembatan Mahkota II", "Jembatan Achmad Amins") + ". Sungainya kelihatan luas dari sini."); if (!G.khidmat) [523, 659, 784].forEach(function (f, i) { api.bunyi.nada(f, .5, "sine", .06, i * .12); }); } } }
      else { G.jbtT = 0; if (G.jbt && G.jalan !== G.jbt) G.jbt = null; }
      kam.lebar = P.jenis === "jembatan" ? 1 : 0;
    }

    /* ---------------- waktu dan cuaca ---------------- */
    function majukanJam(dt) {
      if (G.jamTuju != null) { var d = ((G.jamTuju - G.jam) % 24 + 36) % 24 - 12; G.jam += jepit(d, -5.5 * dt, 5.5 * dt); if (Math.abs(d) < .03) G.jamTuju = null; }
      else G.jam += dt / (G.jam > 16.4 && G.jam < 18.8 ? 125 : G.jam > 19 || G.jam < 5 ? 62 : 85); /* sore dibuat lebih lama */
      if (G.jam >= 24) { G.jam -= 24; G.hari++; } if (G.jam < 0) G.jam += 24;
    }
    function erau() { return G.hari % 2 === 0 && sua.malam > .6 && (G.jam > 18.8 || G.jam < 4.8) && hujan.f < .15 && !G.khidmat && P.x * P.x + P.z * P.z < 330 * 330; } /* suasana festival di Tenggarong, malam selang-seling */

    /* ---------------- kejutan kecil ---------------- */
    var warga, tangan, sepeda, enggang, panah, tetes, busur, genang, kunang, tiang, mercu = { t: 2, n: 0 }, orang = [], anak = [], burung = { t: 25, b: [] }, pesut = { t: 14, k: [], g: [] };
    function siapkanKejutan() {
      asap = kolam(170, {}); sinar = kolam(200, { sinar: true }); riak = kolam(60, { datar: true }); siapkanAlur();
      /* warga: badan dan lengan terpisah supaya bisa melambai */
      var r = new Rakit(), i; r.batang("#3d4a5e", [-.1, 0, 0], [-.1, .8, 0], .09).batang("#3d4a5e", [.1, 0, 0], [.1, .8, 0], .09).batang("#ffffff", [0, .76, 0], [0, 1.4, 0], .2, .23).batang("#ffffff", [-.24, 1.32, 0], [-.3, .85, .04], .06).bola("#c48a60", 0, 1.6, 0, .14, .17, .15).bola("#241d1b", 0, 1.68, -.03, .155, .13, .16);
      warga = jamak(r.jadi(), bWarga, 12); r = new Rakit(); r.batang("#ffffff", [0, 0, 0], [0, .28, .02], .06, .055).batang("#c48a60", [0, .26, .02], [0, .55, .04], .05, .045).bola("#c48a60", 0, .6, .04, .06, .08, .05); tangan = jamak(r.jadi(), bWarga, 12);
      r = new Rakit(); [-.5, .5].forEach(function (z) { r.geo(new T.TorusGeometry(.27, .035, 4, 12).rotateY(PI / 2), "#26262a", _m.makeTranslation(0, .3, z)); });
      r.batang("#e4572e", [0, .3, -.5], [0, .75, -.2], .035).batang("#e4572e", [0, .75, -.2], [0, .72, .35], .035).batang("#e4572e", [0, .72, .35], [0, .3, .5], .035).batang("#e4572e", [0, .32, 0], [0, .72, .3], .03).batang("#26262a", [-.2, .92, .32], [.2, .92, .32], .025).kotak("#26262a", .16, .06, .24, 0, .8, -.22)
        .batang("#ffffff", [0, .82, -.2], [0, 1.22, -.08], .13, .15).bola("#c48a60", 0, 1.4, -.04, .12, .14, .13).bola("#241d1b", 0, 1.46, -.07, .13, .11, .13).batang("#ffffff", [-.15, 1.15, -.05], [-.18, .94, .28], .045).batang("#ffffff", [.15, 1.15, -.05], [.18, .94, .28], .045).batang("#34506e", [-.08, .84, -.18], [-.1, .45, .08], .06).batang("#34506e", [.08, .84, -.18], [.1, .5, .04], .06);
      sepeda = jamak(r.jadi(), bWarga, 3);
      /* enggang: badan hitam, ekor putih, paruh dengan tanduk kuning-merah; sayap mengepak di shader */
      r = new Rakit(); r.bola("#1c1c20", 0, 0, 0, .3, .28, .8).bola("#1c1c20", 0, .16, .95, .17, .18, .3).kotak("#f4ecd9", .5, .05, .8, 0, 0, -1.15).kotak("#1c1c20", .52, .055, .16, 0, 0, -1.2).batang("#f2c14b", [0, .12, 1.15], [0, 0, 1.75], .1, .02).kotak("#e4572e", .1, .13, .42, 0, .32, 1.2, -.2);
      [-1, 1].forEach(function (k) { r.kotak("#1c1c20", 1.3, .05, .7, k * .85, .05, .05).kotak("#1c1c20", .9, .04, .5, k * 1.85, .05, -.05).kotak("#f4ecd9", .5, .045, .5, k * 2.3, .05, -.08); });
      var b = new T.MeshLambertMaterial({ vertexColors: true }); b.uniforms = { uT: { value: 0 } }; b.onBeforeCompile = function (s) { s.uniforms.uT = b.uniforms.uT; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat sy=max(0.,abs(position.x)-.25); transformed.y+=sy*sin(uT*7.5+instanceMatrix[3].x*.02-sy*.5)*.55;"); }; buang.push(b); enggang = jamak(r.jadi(), b, 5);
      /* pesut: sepasang-dua pasang, digambar ulang dari satu bentuk */
      for (i = 0; i < 3; i++) { var q = L.pesut(); q.grup.visible = false; A.add(q.grup); pesut.g.push(q); }
      /* panah penunjuk rute dan tiang cahaya di tujuan */
      var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 1.7, -.95, 0, .1, -.95, 0, -.95, 0, 0, .65, .95, 0, .1, .95, 0, -.95], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 0, 4, 5, 0, 5, 3]);
      var bp = new T.MeshBasicMaterial({ color: "#ffbe3c", transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }); buang.push(g, bp); panah = jamak(g, bp, 9); panah.castShadow = false; panah.renderOrder = 2;
      g = new T.CylinderGeometry(1.1, 1.6, 60, 14, 1, true).translate(0, 30, 0); var bt = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uK: { value: 1 } }, vertexShader: "varying float h; varying vec3 n; varying vec3 e; void main(){ h=position.y/60.; vec4 v=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-v.xyz; gl_Position=projectionMatrix*v; }", fragmentShader: "uniform float uK; varying float h; varying vec3 n; varying vec3 e; void main(){ float f=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(1.,.82,.42,uK*.55*pow(1.-h,1.8)*f*f); }" });
      buang.push(g, bt); tiang = new T.Mesh(g, bt); tiang.renderOrder = 5; tiang.visible = false; A.add(tiang);
      /* hujan: garis jatuh yang berputar di sekitar kamera */
      var n = 850, a = new Float32Array(n * 6), k = new Float32Array(n * 2), j; for (j = 0; j < n; j++) { var x = acak(), y = acak(), z = acak(); a.set([x, y, z, x, y, z], j * 6); k[j * 2 + 1] = 1; }
      g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("ujung", new T.BufferAttribute(k, 1));
      var bh = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uF: { value: 0 }, uC: { value: V() } }, vertexShader: "attribute float ujung; uniform float uT; uniform vec3 uC; varying float a; void main(){ vec3 p=position; p.y=fract(p.y-uT*(1.05+p.x*.25)); p.xz=fract(p.xz-uC.xz/26.)-.5; vec3 w=vec3(uC.x+p.x*26.,uC.y-7.+p.y*18.,uC.z+p.z*26.); w.y+=ujung*.75; w.x+=ujung*.09; a=.2+ujung*.5; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }", fragmentShader: "uniform float uF; varying float a; void main(){ gl_FragColor=vec4(.82,.9,.96,a*uF); }" });
      tetes = new T.LineSegments(g, bh); tetes.frustumCulled = false; tetes.visible = false; tetes.renderOrder = 6; A.add(tetes); buang.push(g, bh);
      g = new T.RingGeometry(.88, 1, 56, 1, 0, PI); var bb = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uF: { value: 0 } }, vertexShader: "varying float r; varying float h; void main(){ r=(length(position.xy)-.88)/.12; h=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: "uniform float uF; varying float r; varying float h; void main(){ vec3 c=clamp(abs(fract(vec3(.0,.667,.333)+(1.-r)*.78)*6.-3.)-1.,0.,1.); gl_FragColor=vec4(mix(vec3(1.),c,.86),uF*.4*smoothstep(0.,.16,r)*smoothstep(1.,.86,r)*smoothstep(-.02,.3,h)); }" }); busur = new T.Mesh(g, bb); busur.visible = false; busur.frustumCulled = false; A.add(busur); buang.push(g, bb);
      g = new T.CircleGeometry(1, 14).rotateX(-PI / 2); var bg = new T.MeshLambertMaterial({ color: "#a3b2b4", transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, emissive: "#6f8890", emissiveIntensity: .3 }); buang.push(g, bg); genang = jamak(g, bg, 10); genang.castShadow = false; genang.d = []; genang.renderOrder = 1;
      /* kunang-kunang: titik menyala yang melayang di tepi air */
      n = 60; a = new Float32Array(n * 3); for (j = 0; j < n * 3; j++) a[j] = acak(); g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3));
      var bk = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uF: { value: 0 }, uC: { value: V() }, uH: { value: 1 } }, vertexShader: "uniform float uT,uH; uniform vec3 uC; varying float a; void main(){ vec3 p=position; float f=p.y*40.; p.xz=fract(p.xz-uC.xz/34.)-.5; vec3 w=vec3(uC.x+p.x*34.+sin(uT*.7+f)*.9,uC.y+.5+p.y*2.6+sin(uT*.9+f*2.)*.4,uC.z+p.z*34.+cos(uT*.6+f)*.9); a=smoothstep(.1,.9,sin(uT*1.7+f*3.)); vec4 v=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(uH*.26/-v.z,3.,22.); }", fragmentShader: "uniform float uF; varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.86,1.,.42,uF*a*pow(max(0.,1.-r),1.6)); }" });
      kunang = new T.Points(g, bk); kunang.frustumCulled = false; kunang.visible = false; kunang.dekat = 0; A.add(kunang); buang.push(g, bk);
    }
    var BAJU = ["#e8e2d2", "#d9734a", "#3f8f8a", "#e6b84c", "#7a9cc4", "#c25b6a", "#8fae5d"].map(function (w) { return W(w); });
    function kampung(x, z) { for (var i = 0; i < 8; i++) { var a = i * .785, px = x + Math.sin(a) * 13, pz = z + Math.cos(a) * 13; if (D.tabrak(px, pz, 2.5, "motor").kena && lantai(px, pz, 99).jenis !== "air") return true; } return false; }
    function pinggir(jauh1, jauh2, sempit) { /* titik di jalan, di depan pemain */
      var a = P.arah + antara(-sempit, sempit), d = antara(jauh1, jauh2), q = D.jalanDekat(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d); return q && q.jarak < 24 && Math.hypot(q.x - P.x, q.z - P.z) > 30 ? q : null;
    }
    function hidupkanWarga(dt) {
      var i, o, q, k, s, l; warga.t = (warga.t || 0) - dt;
      if (warga.t < 0) { warga.t = .12; i = Math.floor(acak() * 12); o = orang[i];
        if (!o || Math.hypot(o.x - P.x, o.z - P.z) > 95) { q = pinggir(42, 80, 1.1); if (q) { k = acak() < .5 ? -1 : 1; s = antara(4.6, 6.2) * k; l = { x: q.x + Math.cos(q.arah) * s, z: q.z - Math.sin(q.arah) * s }; var lt = lantai(l.x, l.z, 99);
          if (lt.jenis === "tanah" && !D.tabrak(l.x, l.z, .5, "motor").kena && (kampung(l.x, l.z) || acak() < .06)) orang[i] = { x: l.x, z: l.z, y: lt.y, a: Math.atan2(q.x - l.x, q.z - l.z), l: 0, w: BAJU[Math.floor(acak() * 7)], f: acak() * 6, u: antara(.92, 1.06) }; else if (o) orang[i] = null; } } 
        i = Math.floor(acak() * 3); o = anak[i]; if ((!o || Math.hypot(o.x - P.x, o.z - P.z) > 110) && sua.malam < .5) { q = pinggir(45, 75, .8); if (q && !P.air && kampung(q.x, q.z)) anak[i] = { x: q.x, z: q.z, y: lantai(q.x, q.z, 99).y, a: q.arah + (acak() < .5 ? PI : 0), t: 0, v: antara(2.6, 3.8), sisi: antara(1.6, 2.6), l: 0, w: BAJU[(i * 2 + 1) % 7], ax: q.x, az: q.z }; else anak[i] = null; } }
      for (i = 0; i < 3; i++) { o = anak[i]; if (!o) continue; o.t -= dt; o.l = Math.max(0, o.l - dt); if (o.t < 0) { o.t = .3; q = D.jalanDekat(o.ax + Math.sin(o.a) * 1.5, o.az + Math.cos(o.a) * 1.5); if (!q || q.jarak > 5) { anak[i] = null; continue; } k = q.arah; if (Math.cos(k - o.a) < 0) k += PI; o.ta = k; o.ax = q.x; o.az = q.z; }
        o.a += putar(o.ta - o.a) * Math.min(1, dt * 4); s = Math.hypot(o.x - P.x, o.z - P.z) < 3.2 ? .3 : 1; o.ax += Math.sin(o.a) * o.v * dt * s; o.az += Math.cos(o.a) * o.v * dt * s; /* di lajur kiri */
        o.x = redam(o.x, o.ax + Math.cos(o.a) * o.sisi, 3, dt); o.z = redam(o.z, o.az - Math.sin(o.a) * o.sisi, 3, dt); o.y = redam(o.y, lantai(o.x, o.z, o.y + 1).y, 10, dt); }
    }
    function klakson() {
      if (G.t < G.klak) return; G.klak = G.t + .6; if (P.air) { api.bunyi.nada(208, .7, "sawtooth", .08); api.bunyi.nada(262, .7, "square", .04); } else { api.bunyi.nada(523, .14, "square", .07); api.bunyi.nada(659, .14, "square", .06); api.bunyi.nada(523, .2, "square", .07, .19); api.bunyi.nada(659, .2, "square", .06, .19); }
      var n = 0; orang.concat(anak).forEach(function (o) { if (o && Math.hypot(o.x - P.x, o.z - P.z) < 34) { o.l = 3 + acak(); o.tg = acak() * .5; n++; } });
      if (n) { [0, .12, .3].slice(0, n).forEach(function (t, i) { api.bunyi.nada(480 + i * 90, .16, "triangle", .07, .35 + t, 640 + i * 60); }); if (!G.sapa) { G.sapa = true; pesan("Warga membalas lambaianmu."); } }
      pesut.k.forEach(function (o) { o.kabur = true; });
    }
    function langkahPesut(dt) { /* jarang, singkat, dan pergi bila perahu ngebut */
      var q, i, o, d, av = Math.abs(P.v); if (pesut.zt == null || (pesut.zt -= dt) < 0) { pesut.zt = 1; q = D.lonlat(P.x, P.z); pesut.zona = q.lon > 116.38 && q.lon < 116.77 && q.lat > -.31 && q.lat < -.11; }
      if (!pesut.k.length) { if (!pesut.zona || !P.air) return; pesut.t -= dt; if (pesut.t > 0) return; pesut.t = antara(4, 8); var a = P.arah + antara(.35, .8) * (acak() < .5 ? -1 : 1), j = antara(17, 25), x = P.x + Math.sin(a) * j, z = P.z + Math.cos(a) * j;
        if (lantai(x, z, -99).jenis !== "air" || D.tabrak(x, z, 5, "perahu").kena) return; var n = 2 + (acak() < .5 ? 1 : 0), ar = P.arah + antara(-.5, .5); for (i = 0; i < n; i++) pesut.k.push({ x: x + antara(-2.5, 2.5) + i * 1.5, z: z + antara(-2.5, 2.5), a: ar + antara(-.2, .2), f: -i * .55, m: 3.3, n: 0, y: lantai(x, z, -99).y }); pesut.u = 0; return; }
      pesut.u += dt; for (i = pesut.k.length - 1; i >= 0; i--) { o = pesut.k[i]; d = Math.hypot(o.x - P.x, o.z - P.z); o.f += dt; if (!o.kabur && ((d < 13 && av > 4) || (d < 26 && av > 13))) { pesut.k.forEach(function (p) { p.kabur = true; }); pesan("Pesutnya menjauh. Lain kali pelan-pelan, ya.", true); }
        var v = o.kabur ? 5.5 : 1.6; if (o.kabur || d < 10) o.a += putar(Math.atan2(o.x - P.x, o.z - P.z) - o.a) * dt * 1.5; x = o.x + Math.sin(o.a) * v * dt; z = o.z + Math.cos(o.a) * v * dt; if (lantai(x, z, -99).jenis === "air") { o.x = x; o.z = z; } else o.a += dt * 2;
        if (o.f > o.m) { o.f -= o.m; o.n++; o.h = 0; } if (o.f > .28 && !o.h) { o.h = 1; percik(o.x, o.y + .2, o.z, 7, .8); cincin(o.x, o.y + .05, o.z, .5, 3.6, 2.6, .5); api.bunyi.derau(.35, .12, 2400); if (o.n === 0 && i === 0) { G.pesut++; pesan(G.pesut === 1 ? "Pesut Mahakam! Pelankan perahu, jaga jarak." : "Ada pesut lagi. Jaga jarak, ya.", true); if (G.pesut === 1) api.bunyi.main("ambil"); catat(); } }
        if (o.f > 1.25 && o.h === 1) { o.h = 2; percik(o.x + Math.sin(o.a), o.y, o.z + Math.cos(o.a), 5, .6); cincin(o.x + Math.sin(o.a), o.y + .05, o.z + Math.cos(o.a), .4, 2.6, 2.2, .4); }
        if (d > 70 || o.n > (o.kabur ? 1 : 6)) pesut.k.splice(i, 1); }
      if (!pesut.k.length) pesut.t = antara(45, 110);
    }
    function cekGenang(av) { genang.d.forEach(function (o) { if (!o.k && Math.hypot(o.x - P.x, o.z - P.z) < o.r * .9) { o.k = 1; percik(P.x, P.y + .1, P.z, 12, .7 + av * .03); api.bunyi.derau(.3, .22, 1700); P.v *= .96; } }); }
    function langkahCuaca(dt) {
      hujan.t -= dt; if (hujan.t < 0) { if (hujan.tuju) { hujan.tuju = 0; hujan.t = antara(210, 340); hujan.pelangi = sua.malam < .35 ? 42 : 0; if (hujan.pelangi) nanti(5, function () { if (G.st === "main") pesan("Hujannya reda. Ada pelangi."); }); } else { hujan.tuju = 1; hujan.t = antara(24, 36); } }
      hujan.f = redam(hujan.f, hujan.tuju, .5, dt); if (hujan.f < .004 && !hujan.tuju) hujan.f = 0; hujan.genang = hujan.tuju ? Math.min(1, hujan.genang + dt * .08) : Math.max(0, hujan.genang - dt * .012); hujan.pelangi = Math.max(0, hujan.pelangi - dt);
      if (hujan.genang > .15) { genang.t = (genang.t || 0) - dt; if (genang.t < 0) { genang.t = .4; for (var i = 0; i < 10; i++) { var o = genang.d[i]; if (o && Math.hypot(o.x - P.x, o.z - P.z) < 75) continue; var q = pinggir(35, 68, .7); if (q) { var s = antara(-1.7, 1.7), x = q.x + Math.cos(q.arah) * s, z = q.z - Math.sin(q.arah) * s, l = lantai(x, z, 99); if (l.jenis === "jalan") genang.d[i] = { x: x, z: z, y: l.y + .03, r: antara(.6, 1.3) }; } break; } } } else if (!hujan.genang) genang.d.length = 0;
    }
    function langkahLangit(dt) { /* enggang di hulu, kuntul di tempat lain, kembang api Erau */
      var i, b; burung.t -= dt; if (burung.t < 0 && !burung.b.length && sua.malam < .4 && hujan.f < .3) { var q = D.lonlat(P.x, P.z), hulu = q.lon < 116.72 && q.lat > -.13; burung.t = hulu ? antara(35, 70) : antara(70, 130); burung.hulu = hulu; var a = P.arah + (acak() < .5 ? -1 : 1) * antara(1.1, 1.9), n = hulu ? 2 + Math.floor(acak() * 2) : 5;
        for (i = 0; i < n; i++) burung.b.push({ x: P.x + Math.sin(P.arah) * 42 - Math.sin(a) * (75 + i * 3), z: P.z + Math.cos(P.arah) * 42 - Math.cos(a) * (75 + i * 3), y: P.y + (hulu ? 15 : 24) + i * .8, sx: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3, a: a, u: 0 });
        if (hulu) { nanti(2.2, function () { if (G.st === "main") pesan("Burung enggang melintas."); }); [0, .3, .7, .95].forEach(function (t) { api.bunyi.nada(300, .16, "sawtooth", .05, 1 + t, 420); }); } }
      for (i = burung.b.length - 1; i >= 0; i--) { b = burung.b[i]; b.u += dt; b.x += Math.sin(b.a) * 13 * dt; b.z += Math.cos(b.a) * 13 * dt; if (b.u > 14) burung.b.splice(i, 1); }
      if (erau()) { mercu.t -= dt; if (!mercu.sapa) { mercu.sapa = true; pesan("Malam ini Tenggarong bersuasana Erau. Lihat kembang apinya."); } if (mercu.t < 0) { mercu.t = antara(1.4, 4) * (tenang ? 2.5 : 1); var p = D.ke(116.9975, -.414), w = W(["#ffd36b", "#ff7a4d", "#7fe0c8", "#ffe9c2", "#ff9fb0"][Math.floor(acak() * 5)], 1.3), x = p.x + antara(-60, 60), y = antara(34, 56), z = p.z + antara(-60, 60), v = antara(9, 15);
        for (i = 0; i < 34; i++) { var u = acak() * 2 - 1, th = acak() * 6.28, s = Math.sqrt(1 - u * u); butir(sinar, x, y, z, s * Math.cos(th) * v, u * v, s * Math.sin(th) * v, { m: antara(1.3, 2.1), r: 2.1, r2: .5, g: 3.4, h: 1.1, w: w }); } api.bunyi.derau(.7, .07, 260);
        /* sekilas gamelan jauh */ if (acak() < .55) [0, 2, 4, 2, 5].forEach(function (d, i) { api.bunyi.nada(330 * Math.pow(2, [0, 2, 4, 7, 9, 12][(d + mercu.n) % 6] / 12), .9, "sine", .035, i * .24); }); mercu.n++; } }
      else { if (sua.malam < .2) mercu.sapa = false; sinar.b.forEach(function (o) { o.u += dt * 3; }); } /* percik yang tersisa cepat padam */
    }

    /* ---------------- satu langkah permainan (juga dipakai bot uji) ---------------- */
    var aman = null, celaka = 0;
    function pulihkan() { /* ada angka rusak atau dunia gagal di satu titik: kembali ke letak terakhir yang baik daripada layar membeku */
      var a = celaka > 2 || !aman ? D.awal : aman; P.ang = P.gas = P.rem = P.roda = P.rodaL = P.hop = P.kasar = 0; P.dasar = P.muka = null; G.bantu = 0; kam.lx = kam.ly = kam.naik = kam.lb = 0; kam.bebas = 1; kam.d = 7; kam.campur = 1; kam.bidik = null; if (celaka > 2) batalTujuan(); letakkan(a.x, a.z, a.arah || 0, a.air); if (G.st === "main" && G.tujuan) hitungRute();
    }
    function jaga(dt) {
      if (isFinite(P.x + P.z + P.y + P.v + P.arah + P.ang + P.miring + P.belok + P.gas + P.ys + P.vs + P.vy + P.roda)) { if ((G.amanT = (G.amanT || 0) - dt) < 0) { G.amanT = 1; celaka = 0; aman = { x: P.x, z: P.z, arah: P.arah, air: P.air }; } } else { celaka++; pulihkan(); }
      if (!isFinite(G.jam)) { G.jam = MULAI_JAM; G.jamTuju = null; } if (!isFinite(G.km)) G.km = 0;
    }
    function langkahAman(dt) { try { detak(dt); } catch (e) { if (!celaka++ && window.console) console.warn(e); if (celaka > 8) throw e; pulihkan(); } }
    function detak(dt) {
      for (var i = antre.length - 1, a = []; i >= 0; i--) if ((antre[i].t -= dt) <= 0) a.push(antre.splice(i, 1)[0].f); while (a.length) a.pop()();
      G.t += dt; if (G.st === "main" || G.st === "singgah") majukanJam(dt); if (G.st === "singgah" && G.kartu && G.oto && U.tutup && (G.diam += dt) > 13) { G.diam = 6; U.tutup(); } /* mode menonton: kartu menutup sendiri bila tidak disentuh */
      if (G.st !== "main") return;
      var m = masukan(); if (m.klakson && !G.klT) klakson(); G.klT = m.klakson;
      if (G.oto || G.lintas) langkahOto(dt, m); else if (P.air) langkahPerahu(dt, m); else langkahMotor(dt, m);
      if (G.st !== "main") return; P.arah = putar(P.arah); P.hop = Math.max(0, P.hop - dt * 1.6); cekWilayah(dt); hidupkanWarga(dt); langkahPesut(dt); langkahCuaca(dt); langkahLangit(dt);
      jaga(dt); G.simpanT += dt; if (G.simpanT > 6) { G.simpanT = 0; catat(); }
    }

    /* ---------------- kamera ---------------- */
    function mulaiCampur() { kam.dari.copy(kam.pos); kam.dariL.copy(kam.lihat); kam.campur = 0; }
    function halang(x0, z0, x1, z1) { /* bagian garis yang bebas dari bangunan/pohon, 0..1 */
      var d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.1), i, x, z; for (i = 1; i <= n; i++) { x = lerp(x0, x1, i / n); z = lerp(z0, z1, i / n); if (D.tabrak(x, z, .3, "motor").kena && lantai(x, z, 99).jenis !== "air") return Math.max(0, (i - 1) / n - .5 / d); } return 1;
    }
    function sesak(x, z) { return D.tabrak(x, z, 2.6, "motor").kena && lantai(x, z, 99).jenis !== "air"; } /* kamera menempel rumah: teras dan tangganya memenuhi layar */
    function dasar(x, z, y) { return Math.max(lantai(x, z, y).y, D.tinggi(x, z)); }
    /* bidikan sinematik; tiap bidikan mengisi _a (letak) dan _b (yang dilihat) */
    var BIDIK = [
      { n: "ekor", t: 9, f: function (o) { var j = P.air || P.feri ? 17 : 11, a = kam.yaw + o.k * .22; _a.set(P.x - Math.sin(a) * j, P.y + (P.air || P.feri ? 6.5 : 4.2), P.z - Math.cos(a) * j); _b.set(P.x + Math.sin(P.arah) * 7, P.y + 1.4, P.z + Math.cos(P.arah) * 7); return 50; } },
      { n: "samping", t: 7, f: function (o) { var a = P.arah + o.k * 1.75, l = K.aspect > .85, j = (P.air || P.feri ? 13 : 6.4) * (l ? 1 : 1.3); _a.set(P.x + Math.sin(a) * j, P.y + 1.5, P.z + Math.cos(a) * j); j = l ? 1.6 : .35; _b.set(P.x + Math.sin(P.arah) * j, P.y + 1.35, P.z + Math.cos(P.arah) * j); return 46; } },
      { n: "depan", t: 7, f: function (o) { var a = P.arah + o.k * .42; _a.set(P.x + Math.sin(a) * (P.air || P.feri ? 14 : 8.2), P.y + 1.7, P.z + Math.cos(a) * (P.air || P.feri ? 14 : 8.2)); _b.set(P.x, P.y + 1.35, P.z); return 44; } },
      { n: "tripod", t: 9, f: function (o) { if (!o.p) { var q = rute ? diRute(rute, rute.s + 26, _r3) : { x: P.x + Math.sin(P.arah) * 26, z: P.z + Math.cos(P.arah) * 26, dx: Math.sin(P.arah), dz: Math.cos(P.arah) }; o.p = V(q.x + q.dz * o.k * 5, 0, q.z - q.dx * o.k * 5); o.p.y = dasar(o.p.x, o.p.z, P.y + 2) + antara(1.2, 3.4); } _a.copy(o.p); _b.set(P.x, P.y + 1.2, P.z); return jepit(60 - o.p.distanceTo(_b) * .75, 34, 58); } },
      { n: "drone", t: 10, f: function (o, t) { var a = kam.yaw + o.k * .5 + t * .05 * o.k, j; o.tegak = redam(o.tegak || 0, o.halang ? 1 : 0, 1.2, o.dt || 0); j = lerp(26, 15, o.tegak); _a.set(P.x - Math.sin(a) * j, P.y + lerp(16, 27, o.tegak), P.z - Math.cos(a) * j); _b.set(P.x + Math.sin(P.arah) * 10, P.y, P.z + Math.cos(P.arah) * 10); return 46; } },
      { n: "dekat", t: 5, f: function () { var s = Math.sin(kam.yaw), c = Math.cos(kam.yaw), j = P.air || P.feri ? 15 : 7.5; j *= Math.max(.3, halang(P.x, P.z, P.x - s * j, P.z - c * j)); _a.set(P.x - s * j, P.y + (P.air || P.feri ? 6.2 : 2.9), P.z - c * j); _b.set(P.x + s * 6, P.y + 1.2, P.z + c * 6); return 54; } }
    ];
    var URUT = [0, 3, 1, 4, 2, 3, 0, 1], URUT2 = [0, 4]; /* disetir sendiri: hanya bidikan dari belakang */
    function gantiBidik() { var u = G.oto ? URUT : URUT2, b; kam.no = ((kam.no == null ? -1 : kam.no) + 1) % u.length; b = BIDIK[u[kam.no]]; kam.bidik = { b: b, k: acak() < .5 ? -1 : 1, u: 0, buta: 0, awal: true }; kam.bidikT = b.t; }
    function kameraFilm(dt) {
      if (!kam.bidik || (kam.bidikT -= dt) < 0) gantiBidik(); var o = kam.bidik, n = o.b.n, f, h, jauh; o.u += dt; o.dt = dt; f = o.b.f(o, o.u); if (K.aspect < .85) f += 14;
      _a.y = Math.max(_a.y, dasar(_a.x, _a.z, _a.y) + (n === "drone" ? 6 : .7));
      if ((kam.cek = (kam.cek || 0) - dt) < 0 || o.awal) { /* pengendara harus selalu kelihatan; bidikan yang terhalang diganti */
        kam.cek = .2; if (n === "drone") { o.halang = halang(P.x, P.z, lerp(P.x, _a.x, .55), lerp(P.z, _a.z, .55)) < .97; if (o.awal && o.halang) { o.tegak = 1; o.b.f(o, 0); } if (P.jenis === "jembatan") { gantiBidik(); return kameraFilm(0); } }
        else if (n !== "dekat") { h = halang(P.x, P.z, _a.x, _a.z); if (h >= .93 && !P.air && !P.feri && sesak(_a.x, _a.z)) h = 0; jauh = Math.hypot(_a.x - P.x, _a.z - P.z); if (h < .93 || (n === "tripod" && o.u > 2 && jauh > 30)) o.buta += o.awal ? 9 : .2; else o.buta = 0;
          if (o.buta > .3) { kam.coba = (kam.coba || 0) + 1; if (kam.coba < 5) gantiBidik(); else { kam.coba = 0; kam.bidik = { b: BIDIK[5], k: 0, u: 0, buta: 0, awal: true }; kam.bidikT = 5; } return kameraFilm(0); } kam.coba = 0; }
      }
      if (o.awal) { kam.pos.copy(_a); kam.lihat.copy(_b); kam.fov = f; o.awal = false; } else { kam.pos.lerp(_a, 1 - Math.exp(-dt * 7)); kam.lihat.lerp(_b, 1 - Math.exp(-dt * 9)); kam.fov = redam(kam.fov, f, 4, dt); }
    }
    function gerakKamera(dt, t) {
      var potret = K.aspect < .85, av = Math.abs(P.v), a, d, h, f, film = false, s, c, e; kam.y = redam(kam.y, P.y, 9, dt); if (Math.abs(kam.y - P.y) > 3) kam.y = P.y;
      if (kam.lt > 0) kam.lt -= dt; else { kam.lx = redam(kam.lx, 0, 2.2, dt); kam.ly = redam(kam.ly, 0, 2.2, dt); }
      kam.yaw += putar(P.arah - kam.yaw) * (1 - Math.exp(-dt * (P.air ? 1.5 : 2.4 + av * .1)));
      if (kam.uji) { kam.campur = 1; kam.uji(kam, K, t); }
      else if (G.st === "awal") { a = P.arah + PI * .8 + Math.sin(t * .13) * .5; d = potret ? 7 : 6; kam.pos.set(P.x + Math.sin(a) * d, P.y + 1.9, P.z + Math.cos(a) * d); kam.pos.y = Math.max(kam.pos.y, dasar(kam.pos.x, kam.pos.z, kam.pos.y) + .7); kam.lihat.set(P.x, P.y + 1.5, P.z); kam.fov = 50; }
      else if (G.st === "pembuka") { film = true; h = jepit((G.t - G.buka) / 5.8, 0, 1); s = h * h * (3 - 2 * h); buka.a.getPoint(s, kam.pos); buka.b.getPoint(s, kam.lihat); kam.fov = lerp(potret ? 66 : 52, potret ? 72 : 60, s); if (h >= 1) lewatiPembuka(); }
      else if (G.st === "singgah" && G.tamu) { film = potret; e = tempat[G.tamu]; var p = e.lm.pandang || {}; d = p.jarak || (e.lm.jejak || 10) * 2; h = p.tinggi || d * .35; kam.orbit += dt * (tenang ? 0 : .12); a = (e.arah || 0) + kam.sisi + Math.sin(kam.orbit) * .5; if (potret) d *= 1.25;
        kam.pos.lerp(_a.set(e.x + Math.sin(a) * d, (e.y || 0) + h, e.z + Math.cos(a) * d), 1); kam.pos.y = Math.max(kam.pos.y, dasar(kam.pos.x, kam.pos.z, kam.pos.y) + 1); kam.lihat.set(e.x, (e.y || 0) + h * .42, e.z); kam.fov = potret ? 58 : 48; }
      else if (kam.mode === 1) { film = true; kameraFilm(dt); }
      else if (kam.mode === 2) { s = Math.sin(P.arah); c = Math.cos(P.arah); h = P.air ? dek.y : 0; a = (P.air ? dek.z : 0) - .2; kam.pos.set(P.x + s * a, P.y + 1.76 + h + P.ys, P.z + c * a); a = P.arah - P.belok * .18 + kam.lx; kam.lihat.set(P.x + Math.sin(a) * 12, P.y + h + .1 + Math.sin(P.ang) * 10 - kam.ly * 9, P.z + Math.cos(a) * 12); kam.fov = redam(kam.fov, potret ? 84 : 74, 4, dt); }
      else {
        d = (P.air || P.feri ? 14.5 : potret ? 6.6 : 5.9) + av * .1 + kam.lebar * 2.6; h = (P.air || P.feri ? 6.2 : 2.25) + av * .03 + kam.lebar * 1.1; kam.lb = redam(kam.lb || 0, kam.lebar, 1.2, dt); h += kam.ly * 4; s = Math.sin(kam.yaw + kam.lx); c = Math.cos(kam.yaw + kam.lx);
        f = halang(P.x, P.z, P.x - s * d, P.z - c * d); kam.bebas = f < kam.bebas ? redam(kam.bebas, f, 14, dt) : redam(kam.bebas, f, 1.6, dt); kam.d = redam(kam.d, d, 3, dt); d = Math.max(1.6, kam.d * kam.bebas); h += (1 - kam.bebas) * 1.6;
        kam.pos.set(P.x - s * d, kam.y + h, P.z - c * d); a = 0; for (f = .35; f < 1.01; f += .32) a = Math.max(a, dasar(P.x - s * d * f, P.z - c * d * f, kam.pos.y) + .75 - lerp(P.y + 1.2, kam.pos.y, f)); kam.naik = redam(kam.naik || 0, a, a > (kam.naik || 0) ? 12 : 2, dt); kam.pos.y += kam.naik;
        kam.lihat.set(P.x + s * 6 * Math.cos(kam.lx * .6), kam.y + (potret ? .75 : 1.15) + (P.air ? .4 : 0) + Math.sin(P.ang) * 2.5, P.z + c * 6 * Math.cos(kam.lx * .6)); kam.fov = redam(kam.fov, (potret ? 70 : 56) + av * .38, 3, dt);
      }
      K.position.copy(kam.pos); _b.copy(kam.lihat);
      if (kam.campur < 1 && kam.dari.distanceTo(kam.pos) > 120) kam.campur = 1; if (kam.campur < 1) { kam.campur = Math.min(1, kam.campur + dt / (tenang ? .01 : 1.1)); h = kam.campur; h = h * h * (3 - 2 * h); K.position.lerpVectors(kam.dari, kam.pos, h); _b.lerpVectors(kam.dariL, kam.lihat, h); if (G.st === "main") { K.position.y = Math.max(K.position.y, dasar(K.position.x, K.position.z, K.position.y) + .6); kam.dari.x = redam(kam.dari.x, kam.pos.x, 1, dt); kam.dari.z = redam(kam.dari.z, kam.pos.z, 1, dt); } }
      kam.guncang = Math.max(0, kam.guncang - dt * 2.4); if (kam.guncang && !tenang) { K.position.y += Math.sin(t * 57) * kam.guncang * .07; K.position.x += Math.sin(t * 71) * kam.guncang * .05; }
      K.up.set(0, 1, 0); K.lookAt(_b); if (kam.mode === 2 && G.st === "main" && !tenang) K.rotateZ(-P.miring * .45);
      if (K.fov !== kam.fov) { K.fov = kam.fov; }
      /* kartu menutup sisi bawah (potret) atau kanan (lebar): geser gambar supaya tempatnya tetap kelihatan */
      kam.geser = redam(kam.geser, G.kartu ? 1 : 0, 4, dt); var u = ukur; if (kam.geser > .01) K.setViewOffset(u.w, u.h, potret ? 0 : u.w * .16 * kam.geser, potret ? u.h * .27 * kam.geser : 0, u.w, u.h); else if (K.view && K.view.enabled) K.clearViewOffset(); K.updateProjectionMatrix(); K.updateMatrixWorld();
      s = G.st === "main" || G.st === "pindah"; if (kam.hud !== s) { kam.hud = s; if (U.hud.tampil) U.hud.tampil(s); }
      film = film && G.st === "pembuka"; if (kam.film !== film) { kam.film = film; api.wadah.classList.toggle("jelajah-film", film && !potret); }
    }
    var buka = {};
    function siapkanPembuka() { /* dari Pulau Kumala menyeberang ke kota menghadap matahari sore, lalu memutar ke belakang motor */
      var k = tempat["pulau-kumala"] || P, r = tempat["jembatan-repo-repo"] || P, s = Math.sin(P.arah), c = Math.cos(P.arah), q = function (e, dx, dy, dz) { return V(e.x + dx, dasar(e.x + dx, e.z + dz, 99) + dy, e.z + dz); }, b = function (maju, kiri, y) { return V(P.x + s * maju + c * kiri, P.y + y, P.z + c * maju - s * kiri); };
      buka.a = new T.CatmullRomCurve3([q(k, 84, 20, -16), q(k, 12, 22, -62), q(r, -30, 21, -44), b(44, 24, 15), b(-12, 17, 10), b(-6.6, 0, 2.4)]);
      buka.b = new T.CatmullRomCurve3([q(k, -11, 4, -31), q(r, -40, 3, -24), b(44, 10, 2), b(4, 2, 2), b(3, 0, 1.6), b(6, 0, 1.1)]);
    }

    /* ---------------- menggambar ---------------- */
    var lampuD = [], ukur = { w: 1, h: 1 }, air0 = W("#ffffff");
    function warnaL(w, bawaan) { return w && w.isColor ? w : _c.set(w && !w.isVector3 && (typeof w === "string" || typeof w === "number") ? w : bawaan); }
    function siapkanCahaya() { /* dunia biasanya membawa matahari sendiri; bila tidak, dibuat di sini */
      D.grup.traverse(function (o) { if (o.isLight) lampuD.push(o); }); if (lampuD.length) return;
      surya = new T.DirectionalLight(0xffffff, 2.6); langitL = new T.HemisphereLight(0xffffff, 0x8a8a60, 1.6); surya.castShadow = true; surya.shadow.mapSize.set(1024, 1024); surya.shadow.bias = -.002; var b = surya.shadow.camera; b.left = b.bottom = -34; b.right = b.top = 34; b.near = 1; b.far = 180; A.add(surya, surya.target, langitL); R.shadowMap.enabled = true; if (!A.fog) A.fog = new T.Fog(0xffffff, 60, 620);
    }
    var langitU = null;
    function mendung(f) { /* langit dunia dihitung ulang tiap bingkai, jadi cukup diwarnai kelabu sesudahnya */
      if (langitU === null) { var k = D.grup.getObjectByName("langit"); langitU = k && k.material && k.material.uniforms || false; } var u = langitU, w, t; if (!u || !u.uA || !u.uB) return; w = u.uB.value; t = w.r * .3 + w.g * .59 + w.b * .11;
      var abu = function (w, k) { if (w && w.isColor) w.lerp(_c.setRGB(t * k * .86, t * k * .95, t * k), f * .85); }; [["uA", .5], ["uK1", .66], ["uK2", .66], ["uBk", .42], ["uB", .7]].forEach(function (k) { if (u[k[0]]) abu(u[k[0]].value, k[1]); });
      if (u.uMt) u.uMt.value.multiplyScalar(1 - .8 * f); [["uSi", -.9], ["uBt", -1], ["uAw", -.5], ["uKd", .45]].forEach(function (k) { if (u[k[0]]) u[k[0]].value *= 1 + k[1] * f; }); if (A.fog && A.fog.color) { abu(A.fog.color, .62); if (A.fog.density) A.fog.density *= 1 + .45 * f; }
    }
    function cahaya() {
      if (hujan.f > .01) { lampuD.forEach(function (l) { l.intensity *= 1 - (l.isHemisphereLight ? .15 : .7) * hujan.f; }); mendung(hujan.f); }
      if (surya) { var s = sua, el = Math.sin((G.jam - 6) / 12 * PI), a = (G.jam - 6) / 12 * PI; _a.set(Math.cos(a), Math.max(.18, Math.abs(el)), .35).normalize(); surya.target.position.set(P.x, P.y, P.z); surya.position.copy(_a).multiplyScalar(90).add(surya.target.position); surya.color.copy(warnaL(s.matahari && (s.matahari.warna || s.matahari), "#ffd9a8")); surya.intensity = lerp(2.8, .5, s.malam); langitL.intensity = lerp(1.7, .55, s.malam);
        var l = warnaL(s.langit && (s.langit.bawah || s.langit.kabut || s.langit), "#e9c9a0"); if (A.fog && A.fog.color) { A.fog.color.copy(l); if (!A.background || !A.background.isColor) A.background = new T.Color(); A.background.copy(l); } }
      sorot.intensity = redam(sorot.intensity, badan.lampu && badan.lampu.isLight ? 0 : halus(.35, .75, sua.malam) * (P.air ? 26 : 60), 3, .03); if (badan.lampu && badan.lampu.isLight) badan.lampu.intensity = halus(.35, .75, sua.malam) * 60;
    }
    function tata(me, i, x, y, z, a, s, rx) { me.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, a, 0)), _s.setScalar(s))); }
    function gambarMotor(dt, t) {
      var h = P.hop > 0 ? Math.sin(P.hop * PI) * .7 : 0, b = badan, goy = Math.sin(t * 33) * .004, br = P.air ? Math.sin(t * 1.5) * .06 : 0, s = Math.sin(P.arah), c = Math.cos(P.arah), dy = P.air ? dek.y + br : 0, r0, s0;
      kl.visible = P.air; s0 = !(kam.mode === 2 && G.st === "main"); if (b.kepala && b.kepala.visible !== s0) { b.kepala.visible = s0; if (b.tubuh) b.tubuh.children.forEach(function (o) { if (o.isMesh) o.visible = s0; }); } /* dari atas motor: tinggal lengan dan setang */ if (P.air) { kl.position.set(P.x, P.y + br, P.z); kl.rotation.set(P.ang + Math.sin(t * 1.1) * .012, P.arah, P.miring + Math.sin(t * .9) * .025); dy = dek.y + br + Math.sin(kl.rotation.x) * -dek.z; if (klotok.segarkan) klotok.segarkan(dt, t, sua.malam, Math.abs(P.v) / PERAHU); }
      motor.position.set(P.x + (P.air ? s * dek.z : 0), P.y + dy + h, P.z + (P.air ? c * dek.z : 0)); motor.rotation.set(P.air ? kl.rotation.x : -P.ang, P.arah, 0); rebah.rotation.z = P.air ? kl.rotation.z : P.miring; rebah.position.y = P.ys + goy;
      if (b.gerak) { rebah.rotation.z = P.air ? kl.rotation.z : 0; r0 = (P.roda - (P.rodaL || 0)) * .292 / Math.max(dt, .001); P.rodaL = P.roda; b.gerak(dt, { laju: P.air ? 0 : r0, belok: P.belok, miring: P.air ? 0 : P.miring, rem: P.rem, sapa: G.t < G.klak + 1.4 || G.st === "singgah" && kam.orbit < .4 && isi[G.tamu].nada !== "hormat" ? 1 : 0, t: t }); }
      else { if (b.rodaDepan) b.rodaDepan.rotation.x = sm * P.roda; if (b.rodaBelakang) b.rodaBelakang.rotation.x = sm * P.roda;
      if (b.setang) { r0 = b.setang.userData.a; b.setang.rotation.y = r0.y - P.belok * .34 * halus(16, 3, Math.abs(P.v)) - P.belok * .05; }
      if (b.tubuh) { r0 = b.tubuh.userData.a; b.tubuh.rotation.set(r0.x + sm * (Math.min(1, Math.abs(P.v) / 24) * .1 - P.rem * .06), r0.y, r0.z - sm * P.miring * .25); } if (b.kepala) { r0 = b.kepala.userData.a; b.kepala.rotation.set(r0.x, r0.y - P.belok * .3 + (Math.abs(P.v) < .4 ? Math.sin(t * .6) * .35 : 0), r0.z); } }
      bayang.visible = !P.air && !P.feri && P.jenis !== "feri"; bayang.position.set(P.x, (P.dasar == null ? P.y : P.dasar) + .035, P.z); bayang.rotation.set(-P.ang, P.arah, 0, "YXZ");
    }
    function gambarKejutan(dt, t) {
      var i, n, o, q, m, x;
      for (i = n = 0; i < 12; i++) { o = orang[i]; if (!o) continue; o.l = Math.max(0, o.l - dt); m = o.l > 0 && !(o.tg > 0 && (o.tg -= dt) > 0); if (m) o.a += putar(Math.atan2(P.x - o.x, P.z - o.z) - o.a) * Math.min(1, dt * 4); tata(warga, n, o.x, o.y + (m ? Math.abs(Math.sin(t * 6 + o.f)) * .05 : 0), o.z, o.a, o.u); warga.setColorAt(n, o.w);
        _e.set(0, o.a, 0); _q.setFromEuler(_e); o.k = redam(o.k || 0, m ? 1 : 0, 9, dt); x = lerp(PI - .15, .45 + Math.sin(t * 11 + o.f) * .38, o.k); _p.set(.24 * o.u, 1.34 * o.u, 0).applyQuaternion(_q).add(_a.set(o.x, o.y, o.z)); _q.multiply(new T.Quaternion().setFromAxisAngle(_b.set(0, 0, 1), -x)); tangan.setMatrixAt(n, _m.compose(_p, _q, _s.setScalar(o.u))); tangan.setColorAt(n, o.w); n++; }
      [warga, tangan].forEach(kirim(n));
      for (i = n = 0; i < 3; i++) { o = anak[i]; if (!o) continue; tata(sepeda, n, o.x, o.y + (o.l > 0 ? Math.abs(Math.sin(t * 9)) * .06 : 0), o.z, o.a, .92); sepeda.setColorAt(n++, o.w); } kirim(n)(sepeda);
      for (i = 0; i < burung.b.length; i++) { o = burung.b[i]; tata(enggang, i, o.x + Math.cos(o.a) * o.sx, o.y + Math.sin(o.u * .8 + i) * .8, o.z - Math.sin(o.a) * o.sx, o.a, burung.hulu ? 1.25 : .55); enggang.setColorAt(i, burung.hulu ? air0 : _c.set("#ffffff").multiplyScalar(6)); } kirim(burung.b.length)(enggang); enggang.material.uniforms.uT.value = t;
      pesut.g.forEach(function (g, i) { var o = pesut.k[i]; g.grup.visible = !!(o && o.f > 0 && o.f < 1.6); if (!g.grup.visible) return; var u = o.f / 1.6; g.grup.position.set(o.x, o.y - 1.05 + Math.sin(u * PI) * 1.15, o.z); g.grup.rotation.set(lerp(-.55, .6, u), o.a, 0, "YXZ"); if (g.segarkan) g.segarkan(dt, t); });
      /* panah di jalan: hanya beberapa di depan, memudar makin dekat */
      n = 0; if (rute && G.tujuan && G.st === "main" && !G.oto) { panah.t = (panah.t + dt * 3) % 7; for (i = 0; i < 9; i++) { x = Math.ceil((rute.s + 9 - panah.t) / 7) * 7 + i * 7 + panah.t; if (x > rute.pj - 1) break; q = diRute(rute, x, _r1); m = lantai(q.x, q.z, P.y + 2 + i * .6); tata(panah, n++, q.x, m.y + .12, q.z, Math.atan2(q.dx, q.dz), (.35 + .65 * halus(66, 40, x - rute.s)) * halus(5, 12, x - rute.s)); } } kirim(n)(panah);
      tiang.visible = !!G.tujuan && G.st === "main"; if (tiang.visible) { tiang.position.set(G.tujuan.x, (G.tujuan.y || 0) - 1, G.tujuan.z); tiang.material.uniforms.uK.value = halus(6, 40, jarak(G.tujuan, P)) * (.8 + Math.sin(t * 2) * .2) * lerp(1, .6, sua.malam); }
      tetes.visible = hujan.f > .02; if (tetes.visible) { o = tetes.material.uniforms; o.uT.value = t; o.uF.value = hujan.f; o.uC.value.copy(K.position); }
      busur.visible = hujan.pelangi > 0; if (busur.visible) { x = halus(0, 8, hujan.pelangi) * halus(42, 36, hujan.pelangi) * (1 - sua.malam); busur.material.uniforms.uF.value = x; m = sua.arah || (sua.matahari && sua.matahari.isVector3 ? sua.matahari : null) || (surya ? _a.copy(surya.position).sub(surya.target.position) : _a.set(-1, .3, 0)); x = Math.atan2(-m.x, -m.z); busur.position.set(K.position.x + Math.sin(x) * 560, -40, K.position.z + Math.cos(x) * 560); busur.rotation.y = x + PI; busur.scale.setScalar(410); }
      for (i = n = 0; i < genang.d.length; i++) { o = genang.d[i]; if (o) tata(genang, n++, o.x, o.y, o.z, i, o.r * Math.min(1, hujan.genang * 2.5)); } kirim(n)(genang);
      kunang.t = (kunang.t || 0) - dt; if (kunang.t < 0) { kunang.t = .8; m = 0; for (i = 0; i < 8; i++) if (lantai(P.x + Math.sin(i * .785) * 16, P.z + Math.cos(i * .785) * 16, 0).jenis === "air") m = 1; kunang.air = m * .04; kunang.tuju = m * halus(.4, .8, sua.malam) * (1 - hujan.f); }
      kunang.dekat = redam(kunang.dekat, kunang.tuju || 0, 1.2, dt); kunang.visible = kunang.dekat > .02; if (kunang.visible) { o = kunang.material.uniforms; o.uT.value = t; o.uF.value = kunang.dekat; o.uH.value = ukur.h * R.getPixelRatio(); o.uC.value.set(P.x, P.y, P.z); }
      gerakButir(asap, dt); gerakButir(sinar, dt); gerakButir(riak, dt); gambarAlur(dt);
    }
    function kirim(n) { return function (m) { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }; }
    var jauhPandang = 420;
    function gambar(dt, t) {
      gambarMotor(dt, t); gerakKamera(dt, t); D.segarkan(dt, t, P, G.jam, K); sua = D.suasana(G.jam) || sua; if (sua.malam == null) sua.malam = 0; cahaya();
      if (L.segarkan) L.segarkan(dt, t, sua.malam);
      (D.feri || []).forEach(function (f) { if (f.pakai === G.t || G.t - f.pakai < .1) { f.m.position.set(f.a.x + f.dx * f.ps, .02, f.a.z + f.dz * f.ps); f.m.visible = true; sandar(f, f.ps > f.L / 2); } else if (Math.abs(f.a.x - P.x) < 220 && Math.abs(f.a.z - P.z) < 220 && (d = jarak(P, { x: f.a.x + f.dx * f.L / 2, z: f.a.z + f.dz * f.L / 2 })) < f.L / 2 + 70) sandar(f, jarak(P, f.b) < jarak(P, f.a)); }); var d;
      lm.forEach(function (l) { var d = Math.hypot(l.x - K.position.x, l.z - K.position.z) - l.r, y = d < jauhPandang; if (l.o.grup.visible !== y) l.o.grup.visible = y; if (y && l.dekat !== d < 30) { l.dekat = d < 30; l.o.grup.children.forEach(function (o) { if (o.isMesh && o.name === "inti") o.castShadow = d < 30; }); } if (y && d < 160 && l.o.segarkan) l.o.segarkan(dt, t, sua.malam); });
      gambarKejutan(dt, t); hudKini(false); R.info.reset(); R.render(A, K);
    }

    /* ---------------- HUD ---------------- */
    var hudT = 0;
    function hudKini(paksa) {
      if (!U || !U.hud || (!paksa && performance.now() - hudT < 110)) return; hudT = performance.now(); var tj = null, q, d;
      if (G.tujuan) { q = rute ? diRute(rute, rute.s + (P.air ? 30 : 20), _r1) : G.tujuan; d = rute ? rute.pj - rute.s : jarak(P, G.tujuan); if (d < 24) q = G.tujuan; tj = { id: G.tujuan.id, nama: G.tujuan.nama, jarak: d, km: sisaNyata(), sampai: !!G.dekat && G.dekat.id === G.tujuan.id, sudut: -putar(Math.atan2(q.x - P.x, q.z - P.z) - P.arah) }; } /* sudut + = kanan */
      U.hud.segarkan({ laju: Math.round(Math.abs(P.v) * 3.6), jam: G.jam, kecamatan: G.kec || "", jalan: P.air ? "" : P.jenis === "tanah" && G.jd && G.jd.jarak > 14 ? "" : G.jalan || "", luar: P.jenis === "tanah" && !!G.jd && G.jd.jarak > 14, arah: P.arah, lon: (d = diPeta(P.x, P.z)).lon, lat: d.lat, tujuan: tj, moda: P.feri ? "feri" : P.air ? "klotok" : "motor", dekat: G.st === "main" && G.dekat ? { id: G.dekat.id, teks: G.dekat.teks, nama: tempat[G.dekat.id] ? tempat[G.dekat.id].nama : G.dekat.nama || "" } : null, otomatis: G.oto, kamera: kam.mode, dikunjungi: kunjung.size, total: data.tempat.length, status: G.st });
    }
    function kaitkan() {
      U.pada("tujuan", function (id) { aturTujuan(id); }); U.pada("loncat", loncat); U.pada("aksi", aksi); U.pada("otomatis", function (b) { if (G.st === "main" || G.st === "singgah") aturOto(b == null ? !G.oto : !!b); });
      U.pada("lihat", function (d) { if (kam.mode === 1 && G.oto) return; kam.lx = jepit(kam.lx - d.dx * .006, -2.6, 2.6); kam.ly = jepit(kam.ly + d.dy * .004, -.5, .8); kam.lt = 1.6; });
      U.pada("jam", function (j) { if (isFinite(j)) G.jamTuju = (+j % 24 + 24) % 24; }); U.pada("kamera", function () { kam.mode = (kam.mode + 1) % 3; mulaiCampur(); kam.bidik = null; pesan(["Kamera belakang", "Kamera sinematik", "Dari atas motor"][kam.mode], true); });
      U.pada("foto", foto); U.pada("klakson", function () { if (G.st === "main") klakson(); });
    }
    function foto() { /* isi kanvas WebGL hilang setelah bingkai lewat, jadi digambar tajam lalu disalin saat itu juga */
      if (putus) return; var c = document.createElement("canvas"), e = R.domElement, u = ukur, l = R.getPixelRatio(), id = G.tamu || (G.dekat && tempat[G.dekat.id] ? G.dekat.id : G.sudah);
      R.setPixelRatio(jepit(1440 / Math.max(u.w, u.h), 1, 3)); R.render(A, K); c.width = e.width; c.height = e.height; c.getContext("2d").drawImage(e, 0, 0); R.setPixelRatio(l);
      U.foto(c, { id: id || undefined, tempat: id ? tempat[id].nama : undefined, kecamatan: G.kec || undefined });
    }

    /* ---------------- suara: mesin, angin, serangga, air, hujan ---------------- */
    var suara = null;
    function siapkanSuara() {
      var c = api.bunyi.konteks(), k = api.bunyi.keluar(); if (!c || !k || suara) return; var S = { c: c, src: [], semua: [] }, i;
      var bk = function (o) { S.semua.push(o); return o; }, gn = function (v) { var g = bk(c.createGain()); g.gain.value = v; return g; }, os = function (j, f) { var o = bk(c.createOscillator()); o.type = j; o.frequency.value = f; S.src.push(o); return o; }, sr = function (j, f, q) { var o = bk(c.createBiquadFilter()); o.type = j; o.frequency.value = f; o.Q.value = q; return o; };
      var b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), x = b.getChannelData(0); for (i = 0; i < x.length; i++) x[i] = acak() * 2 - 1; var n = bk(c.createBufferSource()); n.buffer = b; n.loop = true; S.src.push(n);
      /* mesin: dua nada rendah yang berdenyut, disaring supaya empuk */
      S.o1 = os("triangle", 60); S.o2 = os("sawtooth", 30); S.lf = os("sine", 14); S.gm = gn(0); S.fm = sr("lowpass", 300, 1); var d = gn(.62), l = gn(.34), g2 = gn(.35); S.o1.connect(d); S.o2.connect(g2); g2.connect(d); S.lf.connect(l); l.connect(d.gain); d.connect(S.fm); S.fm.connect(S.gm); S.gm.connect(k);
      var jalur = function (f, g) { n.connect(f); f.connect(g); g.connect(k); return g; }; S.fa = sr("bandpass", 600, .5); S.ga = jalur(S.fa, gn(0)); S.gh = jalur(sr("highpass", 1700, .3), gn(0));
      S.gw = jalur(sr("lowpass", 420, .6), gn(0)); var lw = os("sine", .23), hw = gn(.03); lw.connect(hw); S.hw = hw; hw.connect(S.gw.gain);
      /* serangga malam: pita tinggi yang bergetar dan datang-pergi */
      var fs = sr("bandpass", 4700, 16), am = gn(.5), t1 = os("square", 17), g1 = gn(.5); S.gs = gn(0); n.connect(fs); fs.connect(am); t1.connect(g1); g1.connect(am.gain); am.connect(S.gs); S.gs.connect(k);
      S.src.forEach(function (o) { o.start(); }); suara = S; S.kicau = 6;
    }
    function bunyikan(dt, mati) {
      if (!suara) return; var S = suara, t = S.c.currentTime, v = Math.abs(P.v), a = function (p, x, k) { if (isFinite(x)) p.setTargetAtTime(x, t, k || .09); }, jln = !mati && G.st === "main", dgr = !mati && G.st !== "awal" && G.st !== "siap", mal = sua.malam || 0, hz, r;
      if (P.air) { hz = 21 + v * 1.5 + P.gas * 3; a(S.o1.frequency, hz * 2.6); a(S.o2.frequency, hz * 1.3); a(S.lf.frequency, hz * .42); a(S.fm.frequency, 230 + v * 12); }
      else { r = v < 5 ? v / 5 : v < 10.5 ? .35 + (v - 5) / 9 : v < 16 ? .45 + (v - 10.5) / 12 : .55 + (v - 16) / 18; hz = 38 + r * 46 + P.gas * 7; a(S.o1.frequency, hz * 1.5); a(S.o2.frequency, hz * .75); a(S.lf.frequency, hz * .3); a(S.fm.frequency, 220 + r * 330 + P.gas * 120); }
      a(S.gm.gain, jln ? .05 + P.gas * .035 + v * .0009 : dgr && G.st === "singgah" ? .014 : 0, mati ? .03 : .12); a(S.ga.gain, jln ? Math.pow(jepit(v / 24, 0, 1), 2) * .1 : 0, .15); a(S.fa.frequency, 380 + v * 26); a(S.gh.gain, dgr ? hujan.f * .07 : 0, .3);
      a(S.gs.gain, dgr ? mal * (1 - hujan.f) * .16 * (.7 + .3 * Math.sin(t * .5)) : 0, .5); r = dgr ? P.air ? .05 + v * .005 : kunang.air || 0 : 0; a(S.gw.gain, r, .4); a(S.hw.gain, r * .4, .4);
      if (dgr && dt && mal < .3 && hujan.f < .2 && (S.kicau -= dt) < 0) { S.kicau = antara(5, 13); r = antara(1900, 2900); for (hz = 0; hz < 2 + acak() * 3; hz++) api.bunyi.nada(r, .09, "sine", .018, hz * .15, r * antara(1.1, 1.35)); }
    }

    /* ---------------- mutu otomatis ---------------- */
    var mutu = 0, kunciMutu = false, um = { n: 0, t: 0, f: 0, a: 0, asal: 0, baik: 0, naik: false, coba: 0 }, akhirT = 0;
    function aturMutu(n) { mutu = n; if (L && L.jauh) L.jauh([80, 64, 50, 38][n]); var u = api.ukuran(); ukur = { w: Math.max(1, u.w), h: Math.max(1, u.h) }; R.setPixelRatio(Math.min(u.dpr, 1.5) * [1, .82, .7, .55][n]); R.setSize(u.w, u.h, false); jauhPandang = [api.sentuh ? 330 : 420, 330, 280, 230][n]; if (surya) surya.castShadow = n < 2; if (D && D.mutu) D.mutu(api.sentuh ? Math.max(1, n) : n); /* HP mulai setingkat lebih ringan */ um.n = um.t = um.f = 0; }
    function nilaiMutu(i) { /* i = rata-rata ms per bingkai selama 2 detik */
      if (i > 28 && mutu < 3) { if (!um.a) { um.a = i; um.asal = mutu; } if (um.naik) { um.naik = false; um.coba++; } um.baik = 0; aturMutu(mutu + 1); }
      else if (i > 28 && um.a && i > um.a * .9) { kunciMutu = true; aturMutu(um.asal); } /* paling ringan pun sama: layar dikunci 30 fps */
      else { um.a = 0; if (i < 19 && mutu && um.coba < 2) { if (++um.baik > 3) { um.baik = 0; um.naik = true; aturMutu(mutu - 1); } } else um.baik = 0; }
    }
    api.onUkur(function (w, h) { K.aspect = (w || 1) / (h || 1); K.updateProjectionMatrix(); aturMutu(mutu); });

    /* ---------------- gambar 3D terputus ---------------- */
    var tblJeda = api.wadah.parentNode.querySelector('[data-g="jeda"]'), keluar = { teks: "Keluar", aksi: function () { location.hash = "#/main"; } };
    function jedaDulu() { if (!api.dijeda() && G && G.st !== "siap" && G.st !== "awal") tblJeda.click(); }
    function muatUlang() { catat(); location.hash = "#/main"; setTimeout(function () { location.hash = "#/main/jelajah"; }, 80); }
    function tampilPutus() { jedaDulu(); api.overlay({ judul: "Gambar 3D terputus", isi: "<p>Memori grafis perangkat sedang penuh. Tutup aplikasi lain, lalu muat ulang. Perjalananmu sudah tersimpan.</p>", tombol: [{ teks: "Muat ulang", utama: true, aksi: muatUlang }, keluar] }); }
    api.pada(R.domElement, "webglcontextlost", function (e) { if (tamat) return; e.preventDefault(); putus = true; catat(); tampilPutus(); });
    api.pada(R.domElement, "webglcontextrestored", function () { if (tamat) return; putus = false; if (!api.dijeda()) return; api.overlay({ judul: "Siap lanjut", isi: "<p>Gambarnya sudah pulih.</p>", tombol: [{ teks: "Lanjut", utama: true, aksi: function () { tblJeda.click(); } }, keluar] }); });
    api.onJeda(function () { bunyikan(0, true); catat(); }); api.onLanjut(function () { akhirT = um.f = 0; if (putus) tampilPutus(); }); api.pada(window, "pagehide", catat);

    /* ---------------- panel awal dan pembuka ---------------- */
    function simpananLama() { /* bisa rusak atau dari versi lain: hanya yang masuk akal yang dipakai */
      var s = api.ambil("jalan", null), n = function (x, a, b, lain) { return typeof x === "number" && x >= a && x <= b ? x : lain; }, d = function (x, f) { return Array.isArray(x) ? x.filter(f) : []; }; if (!s || typeof s !== "object") return null;
      return { lon: n(s.lon, 114, 119, null), lat: n(s.lat, -2.5, 3, null), arah: n(s.arah, -7, 7, 0), air: s.air === true, jam: n(s.jam, 0, 24, MULAI_JAM), hari: Math.floor(n(s.hari, 0, 1e6, 0)), km: n(s.km, 0, 1e9, 0), kunjung: d(s.kunjung, function (i) { return !!tempat[i]; }), kec: d(s.kec, function (k) { return !!kecAda[k]; }), kam: n(s.kam, 0, 2, 0) | 0, pesut: Math.floor(n(s.pesut, 0, 1e6, 0)), tujuan: typeof s.tujuan === "string" ? s.tujuan : null };
    }
    function panelAwal() {
      G.st = "awal"; var s = simpananLama(), ada = s && (s.kunjung.length || s.km > 60 && s.lon != null && s.lat != null); layar.style.opacity = 0; setTimeout(function () { layar.remove(); }, 500);
      if (ada) { s.kunjung.forEach(function (i) { kunjung.add(i); }); s.kec.forEach(function (n) { kec.add(n); }); if (U.terkunjungi) U.terkunjungi({ tempat: kunjung, kecamatan: kec }); G.pesut = s.pesut; G.km = s.km; }
      var cara = api.sentuh ? "Tahan <b>Gas</b>, geser jempol kiri untuk belok. Capek? Tekan <b>Otomatis</b>, motornya jalan sendiri." : "<b>W A S D</b> atau panah untuk jalan, <b>Shift</b> lebih cepat, <b>E</b> singgah. Capek? Tekan <b>O</b>, motornya jalan sendiri.";
      var o = { kecil: ada && kunjung.size ? kunjung.size + " dari " + data.tempat.length + " tempat sudah disinggahi" : "Jalan-jalan sore, tanpa buru-buru", judul: "Keliling Kabupaten", isi: "<p>Naik motor keliling Kutai Kartanegara. Singgah di tempat yang menarik dan kumpulkan cap paspornya. Tidak diburu waktu, tidak ada kalah.</p><p>" + cara + '</p><p style="font-size:13px;margin:0">Peta mengikuti OpenStreetMap. Jalannya dipadatkan, jadi ke Tabang pun cepat sampai.</p>',
        tombol: ada ? [{ teks: "Lanjut jalan-jalan", utama: true, aksi: function () { lanjutkan(s); } }, { teks: "Mulai dari kantor", aksi: mulai }] : [{ teks: "Ayo jalan", utama: true, aksi: mulai }] };
      api.overlay(o);
    }
    function nyalakan() { if (putus) { muatUlang(); return false; } siapkanSuara(); api.bunyi.nada(70, .5, "sawtooth", .07, 0, 150); return true; }
    function mulai() { if (!nyalakan()) return; var a = D.awal; letakkan(a.x, a.z, a.arah || 0, false); G.jam = MULAI_JAM; siapkanPembuka(); G.buka = G.t; if (tenang) { G.st = "main"; sapaan(); } else { G.st = "pembuka"; kam.campur = 1; } }
    function lewatiPembuka() { if (G.st !== "pembuka") return; G.st = "main"; mulaiCampur(); sapaan(); }
    function sapaan() { G.sapaT = G.t + 9; segarkanDekat(); var d = null; Object.keys(tempat).forEach(function (id) { if (!kunjung.has(id) && id !== "bps-kukar" && isi[id].kecamatan === "Tenggarong" && isi[id].nada !== "hormat" && (!d || jarak(tempat[id], P) < jarak(d, P))) d = tempat[id]; }); if (d) { aturTujuan(d.id, true); G.kenal = !G.oto; if (G.dekat && G.dekat.id === "bps-kukar" && !kunjung.size) pesan("Ini Kantor BPS Kukar. Tekan " + (api.sentuh ? "Singgah" : "E") + " untuk cap pertamamu.", true); else tunjukkan(); } else saran(); catat(); }
    function tunjukkan(cap) { G.kenal = false; if (G.tujuan) pesan((cap ? "Cap pertama! " : "") + "Ikuti panah kuning ke " + G.tujuan.nama + ", atau nyalakan Otomatis.", true); } /* sekali saja, setelah beranjak dari titik awal */
    function lanjutkan(s) { if (!nyalakan()) return; var q = s.lon == null || s.lat == null ? D.awal : D.ke(s.lon, s.lat), l; if (s.air) { l = airDekat(q.x, q.z, s.arah, 60); if (l) letakkan(l.x, l.z, s.arah || 0, true); } if (!l) { l = D.tabrak(q.x, q.z, .8, "motor"); var j = D.jalanDekat(q.x, q.z), a = s.arah || 0; if (l.kena || j.jarak > (j.lebar || 4) + 1) { l = j; a = j.arah || 0; if (Math.cos(a - (s.arah || 0)) < 0) a += PI; } letakkan(l.x, l.z, a, false); }
      G.jam = s.jam; G.hari = s.hari; kam.mode = s.kam; G.st = "main"; mulaiCampur(); if (s.tujuan && !kunjung.has(s.tujuan) && cari(s.tujuan)) aturTujuan(s.tujuan, true); else saran(true); pesan("Lanjut lagi. " + (G.tujuan ? "Yang dekat: " + G.tujuan.nama + "." : "Bebas mau ke mana saja."), true); }
    ["pointerdown", "wheel", "keydown"].forEach(function (n) { api.pada(n === "keydown" ? window : api.wadah, n, function () { if (G && G.kartu) G.diam = -25; }, { capture: true, passive: true }); }); /* kartunya sedang dibaca: jangan ditutup sendiri */
    api.pada(window, "keydown", function () { if (G && G.st === "pembuka" && G.t - G.buka > .4) lewatiPembuka(); }); api.pada(api.wadah, "pointerdown", function () { if (G && G.st === "pembuka" && G.t - G.buka > .4) lewatiPembuka(); });

    /* ---------------- penyiapan dicicil: satu-dua pekerjaan tiap bingkai ---------------- */
    var kerja = [["Membentang peta dan sungai", function () { /* bila dunia menyediakan versi bertahap (generator), jalankan sepotong demi sepotong */
        if (J.dunia.cicil) { cicilan = cicilan || J.dunia.cicil(api, data); var h, m0 = performance.now(); do h = cicilan.next(); while (!h.done && performance.now() - m0 < 24); if (!h.done) { noKerja--; terus = true; return; } D = h.value; } else D = J.dunia(api, data); A.add(D.grup); }], ["Memanaskan motor", function () { L = J.landmark(T); pasangKendaraan(); }],
      ["Mendirikan tempat-tempat", function () { var k = D.tempat.map(function (e) { return ["Mendirikan tempat-tempat", function () { pasangTempat(e); }]; }).concat((data.geo.hias || []).map(function (h) { return ["Menata kota", function () { if (L.hias) pasangHias(h); }]; })); kerja.splice.apply(kerja, [noKerja, 0].concat(k)); }],
      ["Memanggil warga", function () { siapkanKejutan(); keadaanAwal(); siapkanCahaya(); }], ["Menyiapkan paspor", function () { U = J.antar(api, data, L); kaitkan(); if (U.hud.tampil) U.hud.tampil(false); }], ["Sebentar lagi", function () { aturMutu(mutu); gambarMotor(0, 0); D.segarkan(0, 0, P, G.jam, K); sua = D.suasana(G.jam) || sua; }], ["Menanam pohon dan rumah", function () { var a = performance.now(); if (!tanamT) tanamT = a; D.segarkan(0, 0, P, G.jam, K); if (D.siap && !D.siap() && a - tanamT < 2600) { noKerja--; tundaKerja = 1; } }], ["Sebentar lagi", function () { R.compile(A, K); }], ["Siap", panelAwal]], noKerja = 0, tundaKerja = 2, tanamT = 0, lamaKerja = [], cicilan = null, terus = false;
    function siapkan() {
      if (tundaKerja-- > 0) return; var t = performance.now(); try { while (noKerja < kerja.length && performance.now() - t < 26) { var k = kerja[noKerja++]; layar.lastChild.textContent = k[0] + "\u2026"; layar.children[1].style.setProperty("--n", (noKerja / kerja.length).toFixed(2)); var t1 = performance.now(); k[1](); lamaKerja.push([k[0], Math.round(performance.now() - t1)]); if (terus) { terus = false; break; } if (tundaKerja > 0) break; if (noKerja < 3) { tundaKerja = 1; break; } } }
      catch (e) { if (window.console) console.error(e); noKerja = kerja.length; layar.remove(); gagal = true; api.overlay({ judul: "Petanya gagal disiapkan", isi: "<p>Ada bagian dunia yang tidak bisa dibuat di perangkat ini. Coba muat ulang.</p>", tombol: [{ teks: "Muat ulang", utama: true, aksi: function () { location.reload(); } }, keluar] }); }
    }
    var gagal = false, kali = 1;
    api.bingkai(function (dt, t) {
      if (tamat || gagal || putus) return; if (noKerja < kerja.length) return siapkan();
      var kini = performance.now(), i, n; if (akhirT && ++um.f > 8 && !kunciMutu) { um.t += Math.min(400, kini - akhirT); um.n++; } if (um.t > 2000) { i = um.t / um.n; um.n = um.t = 0; nilaiMutu(i); } akhirT = kini;
      n = Math.max(1, Math.ceil(dt * kali / .02)); for (i = 0; i < n; i++) langkahAman(dt * kali / n); bunyikan(dt, false); gambar(dt, t);
    });

    if (location.hostname === "localhost") window.__uji = { G: function () { return G; }, P: function () { return P; }, D: function () { return D; }, U: function () { return U; }, L: function () { return L; }, T: T, A: A, K: K, R: R, kam: function () { return kam; }, gerakKamera: gerakKamera, bidik: function (n) { kam.bidik = { b: BIDIK[n], k: 1, u: 0, buta: 0, awal: true }; kam.bidikT = 99; }, hujan: function () { return hujan; }, rute: function () { return rute; }, tempat: tempat, kunjung: kunjung, pesut: pesut, orang: orang, anak: anak, burung: burung, mercu: mercu,
      siap: function () { return noKerja >= kerja.length; }, lama: lamaKerja, kali: function (n) { kali = n; }, paksa: function (m) { paksa = m; }, maju: function (d, h) { h = h || 1 / 40; for (var s = 0; s < d; s += h) { detak(h); if (G.st === "singgah" && !antre.length) return s; } return d; }, detak: detak, ke: letakkan, depan: depan, singgah: singgah, saran: saran, tujuan: aturTujuan, oto: aturOto, loncat: loncat, aksi: aksi, dekat: segarkanDekat, naik: naikPerahu, airDekat: airDekat, lewati: lewatiPembuka, foto: foto, klakson: klakson, mutu: function (n) { kunciMutu = true; aturMutu(n); }, gambar: gambar,
      info: function () { return { seg: R.info.render.triangles, gbr: R.info.render.calls, geo: R.info.memory.geometries, tek: R.info.memory.textures, prog: R.info.programs.length, mutu: mutu }; }, suara: function () { return suara && { gm: suara.gm.gain.value, ga: suara.ga.gain.value, gs: suara.gs.gain.value, gw: suara.gw.gain.value, gh: suara.gh.gain.value }; }, hilang: function () { R.forceContextLoss(); } };

    return { hancurkan: function () {
      try { catat(); musikLagi(); } catch (e) {} tamat = true; antre.length = 0; if (suara) { suara.src.forEach(function (o) { try { o.stop(); } catch (e) {} }); suara.semua.forEach(function (o) { o.disconnect(); }); suara = null; }
      [U, D, L].forEach(function (o) { try { if (o && o.hancurkan) o.hancurkan(); } catch (e) { if (window.console) console.error(e); } });
      buang.forEach(function (o) { o.dispose(); }); if (surya) surya.dispose(); if (sorot) sorot.dispose(); A.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); A.clear(); R.renderLists.dispose(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); [gaya, layar, tirai].concat(pita).forEach(function (e) { e.remove(); }); api.wadah.classList.remove("jelajah-film"); if (window.__uji) delete window.__uji;
    } };
  });
})();
