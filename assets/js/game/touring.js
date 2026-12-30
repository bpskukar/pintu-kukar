/* =====================================================================
   Touring Kukar — touring motor 3D untuk halaman Main.
   Semua bentuk, suara, dan langit dibuat dari kode; tanpa berkas luar.
   Koordinat jalan: s = jarak menyusuri jalan (m), d = geser ke kanan (m).
   ===================================================================== */
(function () {
  "use strict";
  var POS = ["Tenggarong", "Loa Kulu", "Loa Janan", "Samboja Barat", "Samboja", "Muara Jawa", "Sanga-Sanga", "Anggana"];
  var RUAS = 700, S0 = 30, P = 40, DEPAN = 9, SISI = 5.9;
  /* Satu baris = suasana satu ruas. a/b langit atas/bawah, k1/k2 kabut & semburat matahari, el/az letak matahari,
     bk/tg siluet bukit, aw awan, ny lampu, bt bintang, tn jalan tanah, lk kelokan, am tanjakan,
     tanah = [bahu, rumput, rumput terang, jauh, tepi air] */
  var BABAK = [
    { a: "#3f97cf", b: "#c4e6ea", k1: "#d3e6dc", k2: "#ffdc9c", kd: .0029, el: 24, az: -24, sc: "#ffe2b0", si: 3.3, hs: "#bfe3f5", hb: "#a39a62", hi: 1.9, bk: "#3f7f78", tg: .12, aw: .4, air: "#6d6a48", ny: .3, bt: 0, tn: 0, lk: .8, am: 1.2, aspal: "#676a6d", tanah: ["#b3a468", "#7da24a", "#a0b95a", "#5c9150", "#94805a"] },
    { a: "#2b86cc", b: "#b5dff0", k1: "#cfe4cf", k2: "#fff0bd", kd: .0036, el: 46, az: 40, sc: "#fff0cc", si: 3.5, hs: "#c5e6f7", hb: "#97a052", hi: 1.8, bk: "#4a8a5c", tg: .1, aw: .37, air: "#6a7a50", ny: .25, bt: 0, tn: 0, lk: .95, am: 5, aspal: "#6d6962", tanah: ["#bd8650", "#6f9a3c", "#93b34a", "#4a8440", "#94805a"] },
    { a: "#79adb4", b: "#cfdfd6", k1: "#bcd0c8", k2: "#f4ecc4", kd: .0062, el: 34, az: -30, sc: "#fff0c8", si: 2.5, hs: "#cfe6e4", hb: "#6f8a5a", hi: 2, bk: "#3f6f62", tg: .22, aw: .36, air: "#4f7a6a", ny: .4, bt: 0, tn: 0, lk: 1.3, am: 15, aspal: "#565c5e", tanah: ["#7d8a4c", "#4a7f46", "#669a52", "#356b4c", "#6d6a48"] },
    { a: "#4d98c6", b: "#f0d8b0", k1: "#eccb9c", k2: "#ffd389", kd: .0042, el: 30, az: 34, sc: "#ffdca0", si: 3.5, hs: "#d9e2e4", hb: "#c07a48", hi: 1.8, bk: "#b0714a", tg: .11, aw: .45, air: "#2f9c98", ny: .3, bt: 0, tn: 1, lk: 1.1, am: 10, aspal: "#ad5c38", tanah: ["#dda06a", "#b9603a", "#e2ab74", "#a85c38", "#e0b27a"] },
    { a: "#2a869e", b: "#ffcb8a", k1: "#f6a869", k2: "#ffd98a", kd: .0034, el: 6, az: -9, sc: "#ffb468", si: 3.4, hs: "#ffc9a0", hb: "#a5714c", hi: 1.9, bk: "#a65c48", tg: .045, aw: .36, air: "#2d7480", ny: .8, bt: 0, tn: 0, lk: .9, am: 1.6, aspal: "#6b625e", tanah: ["#e3b981", "#dfbe85", "#b9ad62", "#83924e", "#caa06a"] },
    { a: "#081a33", b: "#1f4f66", k1: "#15384c", k2: "#4c7f94", kd: .0044, el: 32, az: 26, sc: "#a9cdf0", si: 1.1, hs: "#5b8db8", hb: "#3a4a48", hi: 1.25, bk: "#0c2536", tg: .1, aw: .46, air: "#0c2c3a", ny: 2.2, bt: 1, tn: 0, lk: 1, am: 3, aspal: "#5a6068", tanah: ["#7a7a5a", "#4c7350", "#5d8558", "#33594c", "#5a5a48"] },
    { a: "#4a8fb4", b: "#ffd9ac", k1: "#f0d0b2", k2: "#ffe2a2", kd: .0044, el: 13, az: 9, sc: "#ffcf96", si: 3.1, hs: "#dfe4e8", hb: "#a08a58", hi: 1.9, bk: "#86907c", tg: .07, aw: .38, air: "#5d7a6a", ny: .6, bt: 0, tn: 0, lk: .9, am: 1, aspal: "#686866", tanah: ["#b0a066", "#76994c", "#9bb25c", "#5c8a58", "#8d7a56"] }
  ];
  var KEND = { dump: { p: 3.5, l: 1.25, v: 10 }, sawitT: { p: 3.4, l: 1.2, v: 11 }, mobil: { p: 2.2, l: .9, v: 15 }, angkot: { p: 2.2, l: .9, v: 13 } };
  var KELIR = ["#f2f0ea", "#c9402f", "#2f6d9c", "#e8b23a", "#3f8f6a", "#d9d4c8"];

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

  /* ---------------- jalur jalan (dibangkitkan sambil jalan) ---------------- */
  var J = { x: [], y: [], z: [], h: [], k: [] }, _j = { x: 0, y: 0, z: 0, h: 0, k: 0, m: 0 };
  function campur(s) { /* ruas ke berapa dan seberapa jauh berganti ke ruas berikutnya (gerbang = tengah peralihan) */
    var i = Math.floor((s - S0 + 60) / RUAS), t = halus(0, 120, (s - S0 + 60) - i * RUAS);
    return i <= 0 ? { a: 0, b: 0, t: 0 } : { a: (i - 1) % 7, b: i % 7, t: t };
  }
  function jembatan(s) { var u = s % (RUAS * 7); return halus(424, 430, u) * (1 - halus(636, 642, u)); }
  function panjangkan(sampai) {
    while (J.x.length * 2 < sampai + 6) {
      var n = J.x.length, s = n * 2, q = campur(s), A = BABAK[q.a], B = BABAK[q.b], u = s % (RUAS * 7);
      var lk = lerp(A.lk, B.lk, q.t) * (1 - .9 * halus(380, 430, u) * (1 - halus(640, 690, u))) * halus(70, 170, s), am = lerp(A.am, B.am, q.t);
      var h = n ? J.h[n - 1] : 0, k = lk * (.0088 * Math.sin(s / 61 + 1.1) + .0055 * Math.sin(s / 37 + .4) + .003 * Math.sin(s / 143)) - h * .0046;
      J.k.push(k); J.h.push(h + k * 2);
      J.x.push(n ? J.x[n - 1] + Math.sin(h) * 2 : 0); J.z.push(n ? J.z[n - 1] - Math.cos(h) * 2 : 0);
      J.y.push(4 + am * (.5 + .4 * Math.sin(s / 52 - .8) + .13 * Math.sin(s / 23)) + 6 * halus(350, 440, u) * (1 - halus(625, 715, u)));
    }
  }
  function jalan(s, o) {
    if (s < 0) s = 0; panjangkan(s + 4); var f = s / 2, i = Math.floor(f), t = f - i;
    o.x = lerp(J.x[i], J.x[i + 1], t); o.y = lerp(J.y[i], J.y[i + 1], t); o.z = lerp(J.z[i], J.z[i + 1], t);
    o.h = lerp(J.h[i], J.h[i + 1], t); o.k = lerp(J.k[i], J.k[i + 1], t); o.m = (J.y[i + 1] - J.y[i]) / 2; return o;
  }
  /* Bentuk tanah tiap ruas pada jarak a = |d| dari as jalan; y = tinggi jalan, permukaan air = 0 */
  function profil(b, s, d, y) {
    var a = Math.abs(d), kiri = d < 0, n1 = derau(s / 34 + b * 7, d / 34), n2 = derau(s / 95 + 5, d / 95 + b * 3), t;
    if (b === 0) return kiri ? (a < 150 ? -3.6 : lerp(-3.6, 5 + n1 * 6, halus(150, 185, a))) : 4.1 + n1 * 1.8 + halus(60, 260, a) * (4 + n2 * 30);
    if (b === 1) return y * .7 + 1 + (n1 - .4) * 5 + halus(50, 260, a) * n2 * 26;
    if (b === 2) return kiri ? y - halus(12, 60, a) * 9 + n1 * 5 + halus(80, 260, a) * (10 + n2 * 44) : y + halus(8, 70, a) * (9 + n1 * 15) + halus(60, 300, a) * 34 * n2;
    if (b === 3) { t = Math.floor(halus(9, 110, a) * 4.6 + (n1 - .3) * 1.6) * 4.2; return kiri ? Math.max(-3.6, y - t * 1.1) + halus(110, 230, a) * (14 + n2 * 24) : y + Math.max(0, t); }
    if (b === 4) return kiri ? Math.max(-3.6, 3.4 - (a - 8) * .17 + n1 * .5) : 4 + n1 * 2.4 + halus(40, 240, a) * n2 * 20;
    if (b === 5) return kiri ? lerp(3.4 + n1, -3.6, halus(17, 25, a)) + halus(140, 175, a) * (8 + n1 * 5) : 4 + n1 * 1.4 + halus(70, 280, a) * n2 * 34;
    return a < 13 ? 3.2 : jepit((n1 - .56) * 13, -2.4, 2) + halus(180, 330, a) * 7;
  }
  function tinggi(s, d, j) {
    var a = Math.abs(d), miring = j.y - d * jepit(j.k * 5.5, -.1, .1), br = jembatan(s);
    if (a <= SISI && (br < .5 || a < 5.95)) return miring;
    var q = campur(s), h = profil(q.a, s, d, j.y); if (q.t > 0) h = lerp(h, profil(q.b, s, d, j.y), q.t);
    return lerp(lerp(miring - .04, h, halus(6.4, 22, a)) + lerp(BABAK[q.a].tn, BABAK[q.b].tn, q.t) * 1.2 * halus(6.4, 8.4, a) * halus(11.5, 8.6, a), -4, br);
  }

  PINTU_GAME.daftarkan("touring", function (api) {
    var T = api.THREE, tenang = api.kurangiGerak, buang = [], U = {}, G, Pm;
    J = { x: [], y: [], z: [], h: [], k: [] }; /* jalur dihitung ulang tiap buka */
    var W = function (hex, k) { var c = new T.Color(hex); return k ? c.multiplyScalar(k) : c; };
    var V = function (x, y, z) { return new T.Vector3(x, y, z); };
    var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, "YXZ"), _p = V(), _s = V(), _a = V(), _b = V(), _w = new T.Color();

    /* ---------------- perender, adegan, cahaya ---------------- */
    var R; try { R = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch (e) { throw new Error("Perangkat atau peramban ini belum bisa menampilkan gambar 3D. Coba buka lewat Chrome versi terbaru, atau pakai perangkat lain."); }
    R.shadowMap.enabled = true; api.wadah.appendChild(R.domElement);
    var A = new T.Scene(), K = new T.PerspectiveCamera(60, 1, .2, 1200);
    var surya = new T.DirectionalLight(0xffffff, 3), langitL = new T.HemisphereLight(0xffffff, 0x888888, 2);
    surya.castShadow = true; surya.shadow.mapSize.set(1024, 1024); surya.shadow.bias = -.002; surya.shadow.radius = 2.4;
    var bc = surya.shadow.camera; bc.left = -30; bc.right = 30; bc.top = 40; bc.bottom = -40; bc.near = 1; bc.far = 190;
    A.add(surya, surya.target, langitL);

    /* Tekstur awan/riak/butir: noise berulang yang dipakai semua shader */
    var peta = (function () {
      var n = 128, x = new Uint8Array(n * n * 4), i, j, o;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
        var f = function (g) { var v = 0, a = .52, p = 4; for (o = 0; o < 5; o++) { v += a * derau(i / n * p + g * p, j / n * p + g * p, p); a *= .5; p *= 2; } return jepit((v - .5) * 1.5 + .5, 0, 1) * 255; };
        x.set([f(0), f(3), f(9), 255], (j * n + i) * 4);
      }
      var t = new T.DataTexture(x, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; buang.push(t); return t;
    })();
    ["uA", "uB", "uK1", "uK2", "uBk", "uAir", "uMt", "uLk"].forEach(function (k) { U[k] = { value: new T.Color() }; });
    ["uS", "uSv", "uLp", "uLd"].forEach(function (k) { U[k] = { value: V() }; });
    ["uT", "uKd", "uTg", "uAw", "uNy", "uBt", "uHa", "uPj"].forEach(function (k) { U[k] = { value: 0 }; });
    U.uN = { value: peta }; U.uHa.value = 1;
    var SERAGAM = "uniform vec3 uA,uB,uK1,uK2,uBk,uAir,uMt,uLk,uS,uSv,uLp,uLd; uniform float uT,uKd,uTg,uAw,uNy,uBt,uHa,uPj; uniform sampler2D uN;\n" +
      "float tiang(vec2 r){ vec2 a=vec2(r.x+4.,mod(r.y-5.+20.,40.)-20.),b=vec2(r.x-4.,mod(r.y-25.+20.,40.)-20.); return uPj*(exp(-dot(a,a)*.022)+exp(-dot(b,b)*.022)); }\n" +
      "vec3 kabut(float m){ return mix(uK1,uK2,pow(max(m,0.),4.)*.9); } float tebal(float r){ float x=r*uKd; return 1.-exp(-x*x*1.3); }\n";
    /* Langit: gradasi, matahari, awan, bintang, dan tiga lapis siluet bukit. Dipakai juga untuk pantulan air. */
    var LANGIT = SERAGAM + "float bukit(float a,float s){ return sin(a*5.+s)*.5+sin(a*11.+s*2.3)*.28+sin(a*23.+s*4.1)*.15+sin(a*49.+s)*.06; }\n" +
      "vec3 langit(vec3 d,float rinci){ float m=dot(d,uS); vec3 kb=kabut(m); float h=max(d.y,0.); vec3 c=mix(uB,uA,1.-exp(-h*4.)); c=mix(kb,c,smoothstep(0.,.24,h));\n" +
      "if(rinci>.5&&uHa>.5){ vec2 q=d.xz/(h+.16); float n=texture2D(uN,q*.055+uT*.0012).r*.75+texture2D(uN,q*.21-uT*.002).g*.32; float f=smoothstep(uAw,uAw+.26,n)*smoothstep(.03,.2,h);\n" +
      " c=mix(c,mix(mix(uB,kb,.35)*.93,uMt*.5+kb*.55,smoothstep(uAw+.02,uAw+.42,n)),f*.82*(1.-uBt*.75));\n" +
      " if(uBt>.01){ vec2 g=vec2(atan(d.x,-d.z)*46.,d.y*52.); vec2 i=floor(g); float z=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); c+=uBt*step(.93,z)*smoothstep(.13,0.,length(fract(g)-.5+(z-.965)*9.*vec2(.6,.4)))*(1.-f)*h*2.2; } }\n" +
      " c+=uMt*(smoothstep(.9986,.9991,m)*1.1*rinci+pow(max(m,0.),220.)*.4+pow(max(m,0.),18.)*.16);\n" +
      " float a=atan(d.x,-d.z),e=mix(.045,.0016,rinci); for(int i=0;i<3;i++){ float f=float(i),g=uTg*(1.2-.36*f)*(.62+.38*bukit(a,f*2.7+1.)); vec3 w=mix(kb,uBk,.17+.19*f); w=mix(kb,w,smoothstep(-.15,1.,d.y/g)); c=mix(c,w,smoothstep(-e,e,g-d.y)); } return c; }\n";
    var AKHIR = "\n#include <colorspace_fragment>\n";

    /* Bahan standar: warna vertex (nilai >1,5 berarti menyala), lampu depan motor, kabut searah matahari */
    function bahan(o) {
      o = o || {};
      var m = new T.MeshLambertMaterial({ vertexColors: !o.peta, map: o.peta || null, side: o.dua ? T.DoubleSide : T.FrontSide, flatShading: !!o.rata, transparent: !!o.tembus, opacity: o.tembus || 1, depthWrite: !o.tembus });
      if (o.tempel) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
      m.onBeforeCompile = function (s) {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;" + (o.vKepala || "")).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (o.vIsi || ""));
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + SERAGAM + (o.fKepala || ""))
          .replace("#include <color_fragment>", "float ny=0.;\n#ifdef USE_COLOR\nvec3 wc=vColor; if(max(wc.r,max(wc.g,wc.b))>1.5){ wc*=.25; ny=1.; } diffuseColor.rgb*=wc;\n#endif\n" + (o.fIsi || ""))
          .replace("#include <opaque_fragment>", "vec3 vp=-vViewPosition; float jr=length(vp); vec3 kl=vp-uLp; float lr=length(kl); float sorot=smoothstep(.86,.985,dot(kl/lr,uLd))/(1.+lr*lr*.0011)*smoothstep(1.,4.,lr);\n" +
            "sorot*=smoothstep(.2,.03,kl.y/lr-uLd.y); outgoingLight+=diffuseColor.rgb*(uLk*sorot+ny*uNy+" + (o.terang || 0).toFixed(2) + (o.lampu ? "+tiang(vR)*vec3(1.5,.98,.46)" : "") + "); outgoingLight=mix(outgoingLight,kabut(dot(vp/jr,uSv)),tebal(jr));\n#include <opaque_fragment>");
      };
      m.customProgramCacheKey = function () { return "touring" + JSON.stringify([o.vIsi, o.fIsi, o.terang, o.lampu]); };
      buang.push(m); return m;
    }
    function shader(v, f, o) {
      var m = new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: v, fragmentShader: f }, o || {})); buang.push(m); return m;
    }

    /* ---------------- perakit bentuk ---------------- */
    function Rakit() { this.p = []; this.n = []; this.c = []; }
    Rakit.prototype = {
      geo: function (g, w, mulus) {
        var a = g.index ? g.toNonIndexed() : g, i, c; if (!mulus) a.computeVertexNormals(); var p = a.attributes.position.array, n = a.attributes.normal.array;
        for (i = 0; i < p.length; i += 3) { c = typeof w === "function" ? w(p[i], p[i + 1], p[i + 2]) : w; this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(c.r, c.g, c.b); }
        g.dispose(); if (a !== g) a.dispose(); return this;
      },
      kotak: function (w, l, t, p, x, y, z, rx, ry, rz, lancip) {
        var g = new T.BoxGeometry(l, t, p), a = g.attributes.position.array; if (lancip) for (var i = 0; i < a.length; i += 3) if (a[i + 1] > 0) { a[i] *= lancip; a[i + 2] *= lancip; }
        g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(1, 1, 1))); return this.geo(g, w);
      },
      batang: function (w, x1, y1, z1, x2, y2, z2, r1, r2, n, buka) {
        _a.set(x2 - x1, y2 - y1, z2 - z1); var t = _a.length(), g = new T.CylinderGeometry(r2 == null ? r1 : r2, r1, t, n || 7, 1, !!buka);
        g.applyMatrix4(_m.compose(_p.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), _q.setFromUnitVectors(_b.set(0, 1, 0), _a.normalize()), _s.set(1, 1, 1))); return this.geo(g, w, true);
      },
      kembar: function (f) { f(-1); f(1); return this; },
      bola: function (w, x, y, z, sx, sy, sz, n) { var g = new T.SphereGeometry(1, n || 10, (n || 10) - 3); g.applyMatrix4(_m.makeScale(sx, sy, sz).setPosition(x, y, z)); return this.geo(g, w, true); },
      gumpal: function (w, x, y, z, r, pipih, det, b) { /* gumpalan daun/batu: ikosahedron yang dipenyokkan */
        var g = det < 0 ? new T.OctahedronGeometry(r, 0) : new T.IcosahedronGeometry(r, det || 0), a = g.attributes.position.array;
        for (var i = 0; i < a.length; i += 3) { var f = .8 + .4 * cacah(Math.round(a[i] * 9) + (b || 0), Math.round(a[i + 1] * 9 + a[i + 2] * 31)); a[i] = a[i] * f + x; a[i + 1] = a[i + 1] * f * (pipih || 1) + y;
          a[i + 2] = a[i + 2] * f + z; }
        return this.geo(g, w);
      },
      sisi: function (w, t, lebar, bul, x) { /* siluet samping [z,y] yang ditebalkan ke arah x */
        var s = new T.Shape(), g; t.forEach(function (q, i) { i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]); });
        g = new T.ExtrudeGeometry(s, { depth: lebar - 2 * (bul || 0), bevelEnabled: !!bul, bevelSize: bul, bevelThickness: bul, bevelSegments: 1 });
        g.applyMatrix4(_m.set(0, 0, -1, lebar / 2 - (bul || 0) + (x || 0), 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); return this.geo(g, w);
      },
      seg: function (a, b, c, w1, w2, w3, atas) { /* satu segitiga daun, normal dicondongkan ke atas supaya lembut */
        var n = _a.subVectors(b, a).cross(_b.subVectors(c, a)).normalize(), s = this, k; if (n.y < 0) { n.negate(); k = b; b = c; c = k; k = w2; w2 = w3; w3 = k; } n.y += atas || 0; n.normalize();
        [[a, w1], [b, w2], [c, w3]].forEach(function (q) { s.p.push(q[0].x, q[0].y, q[0].z); s.n.push(n.x, n.y, n.z); s.c.push(q[1].r, q[1].g, q[1].b); }); return this;
      },
      jadi: function () { var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
        g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); buang.push(g); return g; }
    };
    var HITAM = W("#24262b"), KARET = W("#1b1c1f"), KROM = W("#b9bec4"), KREM = W("#f4ead6"), KAYU = W("#8a5f3c"), KAYU2 = W("#b58554"), ORANYE = W("#ff8a1f"), TOSKA = W("#0f8f88"), TOSKA2 = W("#0a6b69"), KUNING = W("#f3b428"), MERAH = W("#c8372b"), LAMPU = W("#ffd37a", 4), REM = W("#ff3a22", 4), SEIN = W("#ff9a2a", 4), KACA = W("#243a46"), KULIT = W("#b97b52");

    /* Pohon palem: sawit (gemuk, tajuk lebat) dan kelapa (tinggi melengkung). "ringan" = versi hemat untuk yang jauh. */
    function palem(o) {
      var r = new Rakit(), rn = acak(o.b), n = o.pelepah, sg = o.ruas, i, j, W1 = W(o.w1), W2 = W(o.w2), bt = W(o.batang), bt2 = W(o.batang2), x = 0, tr = o.ringan ? 1 : 3, atas;
      for (i = 0; i < tr; i++) { var y1 = o.t * i / tr, y2 = o.t * (i + 1) / tr, l1 = o.lengkung * Math.pow(i / tr, 2), l2 = o.lengkung * Math.pow((i + 1) / tr, 2);
        r.batang(i % 2 ? bt2 : bt, l1, y1, 0, l2, y2, 0, lerp(o.r, o.r * .7, i / tr) * (o.sisik ? 1.12 : 1), lerp(o.r, o.r * .7, (i + 1) / tr) * (o.sisik ? .86 : 1), 5, 1); x = l2; }
      atas = V(x, o.t, 0);
      for (i = 0; i < n; i++) {
        var az = i * 2.39996 + rn() * .3, u = i / n, naik = lerp(o.naik, o.turun, u) + rn() * .12, L = o.l * (.86 + rn() * .24), ca = Math.cos(az), sa = Math.sin(az), puntir = (rn() - .5) * .5;
        var ttk = function (t) { return V(atas.x + ca * L * t, atas.y + .15 + L * (naik * t - (o.kulai + u * .25) * t * t), atas.z + sa * L * t); };
        for (j = 0; j < sg; j++) {
          var A1 = ttk(j / sg), B1 = ttk(Math.min(1, (j + 1.45) / sg)), M1 = ttk((j + .95) / sg), lb = o.daun * Math.sin(Math.PI * jepit((j + .9) / (sg + .5), 0, 1)), g1 = _w.copy(W1).lerp(W2, .25 + .75 * j / sg).clone().multiplyScalar(1 - .32 * u), g2 = g1.clone().multiplyScalar(1.28), g0 = g1.clone().multiplyScalar(.72);
          for (var k = -1; k < 2; k += 2) r.seg(A1, B1, V(M1.x - sa * lb * k + ca * lb * .35, M1.y - lb * (.42 + k * puntir), M1.z + ca * lb * k + sa * lb * .35), g0, g1, g2, 1.1);
        }
      }
      if (o.buah && !o.ringan) for (i = 0; i < 4; i++) r.gumpal(W(i % 2 ? "#d0561c" : "#8a2f1a"), atas.x + Math.cos(i * 1.7) * o.r * 1.1, atas.y - .35, Math.sin(i * 1.7) * o.r * 1.1, .4, 1, -1, i);
      return r.jadi();
    }
    function gradasi(w1, w2, y1, y2) { w1 = W(w1); w2 = W(w2); return function (x, y) { return _w.copy(w1).lerp(w2, jepit((y - y1) / (y2 - y1), 0, 1)); }; }
    function kendaraan(r, zs, x, rr) { zs.forEach(function (z) { r.kembar(function (k) { r.batang(KARET, k * (x - .16), rr, z, k * (x + .1), rr, z, rr, rr, 10).batang(KROM, k * (x + .1), rr, z, k * (x + .12), rr, z, rr * .5, rr * .42, 8);
        }); }); return r; }

    /* Semua barang di dunia. Tiap entri: [geometri, bahan, kapasitas, bayangan] */
    var bSudut = bahan(), bTetap = bahan(), bDaun = bahan({ dua: true, vIsi: "vec2 ay=vec2(0.);\n#ifdef USE_INSTANCING\nay=vec2(sin(uT*1.5+instanceMatrix[3].x*.7),cos(uT*1.2+instanceMatrix[3].z*.7))*position.y*position.y*.0022;\n#endif\ntransformed.xz+=ay;" });
    var bRumput = bahan({ dua: true }), bTempel = bahan({ tempel: true, dua: true }), bNyala = bahan({ dua: true, terang: .42 }), bGaris = bahan({ tembus: .26, terang: .8 });
    var sawitO = { b: 3, t: 4.6, r: .42, l: 4.5, daun: 1.25, pelepah: 13, ruas: 5, naik: 1.02, turun: .12, kulai: .92, lengkung: .1, sisik: 1, buah: 1, w1: "#33691f", w2: "#7fa63a", batang: "#6b5236", batang2: "#82663f" };
    var kelapaO = { b: 8, t: 8.6, r: .24, l: 3.6, daun: .85, pelepah: 12, ruas: 5, naik: .72, turun: -.2, kulai: .95, lengkung: 1.7, w1: "#3f7a2a", w2: "#9dba4c", batang: "#9a7f5c", batang2: "#866b4a" };
    var ringan = function (o) { return Object.assign({}, o, { pelepah: 8, ruas: 2, ringan: 1, daun: o.daun * 1.8 }); };
    var hutan = function (det) {
      var r = new Rakit(), h = gradasi("#2c5a35", "#7da84e", 5, 11.5); r.batang(W("#6d5a45"), 0, 0, 0, .3, 7.5, 0, .34, .2, 5, 1);
      if (det) r.batang(W("#6d5a45"), .2, 5, 0, 2.2, 7.4, .6, .14, .08, 4).batang(W("#6d5a45"), .2, 5.4, 0, -1.8, 7.8, -.8, .14, .08, 4);
      return r.gumpal(h, .3, 9.4, 0, 3.1, .62, det, 1).gumpal(h, 2.4, 7.9, .7, 2, .6, 0, 2).gumpal(h, -2.1, 8.2, -.8, 2.2, .58, 0, 3).jadi();
    };
    function rumah(o) {
      var r = new Rakit(), w = W(o.dinding), w2 = w.clone().multiplyScalar(.82), a = W(o.atap), a2 = a.clone().multiplyScalar(.75), t = o.t, i;
      [[-2.3, -1.8], [2.3, -1.8], [-2.3, 3], [2.3, 3], [-2.3, 1.8], [2.3, 1.8], [0, -1.8], [0, 1.8]].slice(0, o.ringan ? 4 : 8).forEach(function (q) { r.batang(KAYU, q[0], -3.5, q[1], q[0], t, q[1], .13, .13, 4, 1); });
      r.kotak(KAYU2, 5.4, .2, 5.6, 0, t + .1, .55).kotak(w, 4.8, 2.3, 3.8, 0, t + 1.35, 0).kotak(w2, 4.86, .5, 3.86, 0, t + .45, 0);
      if (o.ringan) return r.kotak(LAMPU, 3.6, .8, .1, 0, t + 1.5, 1.93).sisi(a, [[-2.5, t + 2.4], [0, t + 4.3], [2.5, t + 2.4]], 6).jadi();
      [-1.45, 1.45].forEach(function (x) { r.kotak(KREM, 1.12, 1.12, .08, x, t + 1.5, 1.92).kotak(LAMPU, .92, .92, .1, x, t + 1.5, 1.93).kotak(KREM, .06, .92, .14, x, t + 1.5, 1.93); });
      r.kotak(KAYU, .9, 1.8, .1, 0, t + 1.1, 1.93).kotak(LAMPU, .1, .9, .9, 2.4, t + 1.5, 0).kotak(LAMPU, .1, .9, .9, -2.4, t + 1.5, 0);
      r.sisi(function (x) { return Math.abs(x) > 2.9 ? KREM : a; }, [[-2.5, t + 2.45], [0, t + 4.3], [2.5, t + 2.45], [2.3, t + 2.4], [0, t + 4.02], [-2.3, t + 2.4]], 6);
      r.sisi(w2, [[-1.9, t + 2.45], [0, t + 4], [1.9, t + 2.45]], 4.7).kotak(a2, 6, .1, 1.7, 0, t + 2.45, 2.85, .3);
      for (i = -2; i < 3; i++) r.kotak(KAYU2, .07, .7, .07, i * 1.2, t + .5, 3.3); r.kotak(KAYU2, 5.3, .08, .1, 0, t + .85, 3.3);
      for (i = 0; i < 5; i++) r.kotak(KAYU, 1, .09, .34, 1.6, t - i * .38, 3.5 + i * .34);
      return r.jadi();
    }
    function warung() {
      var r = new Rakit(), i; r.kotak(W("#e9dcc0"), 4, 2.3, 2.4, 0, 1.2, -.6).kotak(LAMPU, 3.2, 1, .1, 0, 1.55, .62).kotak(KAYU2, 3.6, .9, .5, 0, .45, .9);
      for (i = 0; i < 8; i++) r.kotak(i % 2 ? W("#d9452f") : KREM, .56, .06, 1.7, -1.96 + i * .56, 2.45, 1.05, .28);
      r.kotak(W("#a8492f"), 4.5, .14, 3, 0, 2.62, -.6, -.08); [-1.2, -.4, .4, 1.2].forEach(function (x, k) { r.batang(k % 2 ? ORANYE : TOSKA, x, .9, .9, x, 1.25, .9, .1, .08, 6); });
      return r.kembar(function (k) { r.batang(KAYU, k * 2.1, 0, 1.7, k * 2.1, 2.3, 1.7, .05, .05, 5); }).jadi();
    }
    function ekskavator() {
      var r = new Rakit(); r.kembar(function (k) { r.sisi(HITAM, [[-1.7, .1], [-1.9, .5], [-1.6, .85], [1.6, .85], [1.9, .5], [1.7, .1]], .55, .04, k * 1.05); });
      r.kotak(KUNING, 2.3, .9, 2.6, 0, 1.5, .4).kotak(W("#c98d16"), 2.3, .7, .8, 0, 1.6, 1.6).kotak(KACA, .95, 1.2, 1.2, -.6, 2.4, -.5).kotak(KUNING, 1.05, .14, 1.35, -.6, 3.05, -.5);
      return r.batang(KUNING, .4, 1.6, -.6, .4, 4.6, -2.9, .2, .17, 4).batang(KUNING, .4, 4.6, -2.9, .4, 2.2, -4.9, .16, .13, 4).batang(KROM, .4, 2.4, -1.2, .4, 4, -2.4, .07, .07, 5).kotak(W("#8f8a80"), 1.1, .8, .8, .4, 1.6, -4.9, .5, 0, 0, .7).jadi();
    }
    function pompa() { /* pompa angguk khas kota minyak */
      var r = new Rakit(), h = W("#2f7f86"); r.kotak(W("#9a958a"), 2, .3, 6, 0, .15, 0).kembar(function (k) { r.batang(h, k * .8, .3, -.9, 0, 4, 0, .12, .1, 5).batang(h, k * .8, .3, .9, 0, 4, 0, .12, .1, 5); });
      return r.batang(KUNING, 0, 3.6, 2.8, 0, 4.7, -2.9, .2, .2, 4).kotak(KUNING, .4, 1.5, .6, 0, 4.2, -3.1, -.15).batang(KROM, 0, 3.6, -3.3, 0, .2, -3.3, .04, .04, 4).batang(h, .5, .9, 2.3, .5, 3.6, 2.6, .09, .09, 4).batang(MERAH, .3, 1.1, 2.3, .8, 1.1, 2.3, .85, .85, 9).jadi();
    }
    function perahu() {
      var r = new Rakit(), lb = W("#2f8f7f");
      r.sisi(lb, [[-3.9, .85], [-3.1, .32], [-2, .02], [2.6, .02], [3, .5], [-2.6, .5]], 1, .12).sisi(ORANYE, [[-3.95, .9], [-2.6, .52], [3.05, .52], [3.05, .62], [-2.6, .64], [-3.98, .98]], 1.12);
      [-.8, .2, 1.2].forEach(function (z) { r.kotak(KAYU2, .8, .06, .3, 0, .62, z); });
      r.kembar(function (k) { r.batang(KAYU, k * .45, .6, -.9, k * .45, 1.7, -.9, .03, .03, 4).batang(KAYU, k * .45, .6, 1, k * .45, 1.7, 1, .03, .03, 4); });
      return r.kotak(W("#d9b04a"), 1.15, .07, 2.3, 0, 1.73, .05).batang(HITAM, 0, .9, 2.4, 0, .1, 4.6, .04, .03, 4).kotak(MERAH, .3, .35, .45, 0, .95, 2.3).bola(W("#33507a"), 0, .95, 1.8, .2, .34, .18, 7).bola(KULIT, 0, 1.38, 1.8, .13, .15, .13, 7).jadi();
    }
    function orang() {
      var r = new Rakit();
      r.kembar(function (k) { r.batang(W("#3b4a63"), k * .1, 0, 0, k * .1, .8, 0, .085, .1, 6).batang(KULIT, k * .24, 1.35, 0, k * .42, 1.9, .05, .055, .045, 5).bola(KULIT, k * .43, 1.97, .05, .07, .08, .05, 6); });
      return r.batang(KREM, 0, .78, 0, 0, 1.42, 0, .2, .24, 8).bola(KULIT, 0, 1.63, 0, .14, .17, .15, 8).bola(HITAM, 0, 1.7, -.03, .15, .13, .16, 8).jadi();
    }
    var TK = {
      dump: function () {
        var r = kendaraan(new Rakit(), [-2.3, 1.2, 2.3], 1, .52), bk = W("#e9a51d"), bk2 = W("#c4830f");
        r.kotak(HITAM, 1.6, .3, 6.4, 0, .75, 0).kotak(bk, 2.3, 1.5, 1.7, 0, 1.75, -2.55, 0, 0, 0, .93).kotak(KACA, 2.02, .72, .1, 0, 2.05, -3.4, -.08).kembar(function (k) { r.kotak(KACA, .06, .6, .9, k * 1.12, 2.05, -2.6); });
        r.sisi(bk, [[-1.6, 1.15], [-1.9, 3], [-3.1, 3.05], [-3.1, 3.2], [-1.6, 3.2], [3.3, 2.75], [3.45, 1.3], [3.2, 1.05]], 2.5, .05).kotak(W("#5b4a3a"), 2.2, .3, 4.4, 0, 3, .8, .08);
        for (var i = 0; i < 6; i++) r.kotak(i % 2 ? KREM : MERAH, .4, .22, .05, -1 + i * .4, 1.18, 3.42); [-.8, 0, .8].forEach(function (x) { r.kotak(bk2, .12, 1.25, .1, x, 2, 3.42, -.1); });
        return r.kembar(function (k) { r.kotak(REM, .3, .18, .06, k * .95, .9, 3.32).kotak(LAMPU, .34, .24, .08, k * .85, 1.15, -3.42).kotak(KARET, .5, .5, .05, k * .95, .5, 3); }).jadi();
      },
      sawitT: function () {
        var r = kendaraan(new Rakit(), [-2.2, 1.7], .98, .48), hj = W("#2f7f5a"), i, rn = acak(5);
        r.kotak(HITAM, 1.6, .28, 6.2, 0, .72, .1).kotak(hj, 2.2, 1.6, 1.6, 0, 1.7, -2.45, 0, 0, 0, .92).kotak(KACA, 1.95, .7, .1, 0, 2.05, -3.24, -.08).kotak(KREM, 2.24, .14, 1.64, 0, 1.3, -2.45);
        r.kotak(KAYU, 2.4, .16, 4.7, 0, .98, .95).kotak(KAYU, 2.4, 1.3, .1, 0, 1.6, -1.45); for (i = 0; i < 3; i++) { r.kembar(function (k) { r.kotak(i % 2 ? KAYU : KAYU2, .08, .34, 4.7, k * 1.18, 1.25 + i * .42, .95);
          }).kotak(i % 2 ? KAYU2 : KAYU, 2.4, .34, .08, 0, 1.25 + i * .42, 3.32); }
        for (i = 0; i < 16; i++) r.gumpal(W(["#c2521f", "#8a2e18", "#e07a2a", "#5a2418"][i % 4]), -.75 + (i % 3) * .75, 2.3 + rn() * .45, -1 + (i / 3 | 0) * .84, .52, .9, 0, i);
        return r.kembar(function (k) { r.kotak(REM, .3, .16, .06, k * .9, .95, 3.4).kotak(LAMPU, .32, .24, .08, k * .82, 1.12, -3.26).kotak(KARET, .5, .5, .05, k * .92, .5, 2.6); }).jadi();
      },
      mobil: function () {
        var r = kendaraan(new Rakit(), [-1.35, 1.35], .76, .34), pt = W("#ffffff"); r.sisi(pt, [[-2.15, .36], [-2.2, .72], [-1.95, .9], [-1.05, 1.04], [2, 1.08], [2.18, .95], [2.2, .4], [1.9, .28], [-1.9, .28]], 1.72, .06);
        r.sisi(KACA, [[-1.15, 1.02], [-.45, 1.58], [1.7, 1.6], [2.02, 1.06]], 1.52, .05).sisi(pt, [[-.6, 1.5], [-.4, 1.64], [1.68, 1.68], [1.82, 1.5], [1.6, 1.56], [-.42, 1.55]], 1.5, .02).kotak(HITAM, 1.6, .16, .1, 0, .42, 2.2).kotak(HITAM, 1.2, .2, .1, 0, .55, -2.18).kotak(KREM, .42, .13, .04, 0, .72, 2.21);
        return r.kembar(function (k) { r.kotak(REM, .24, .3, .08, k * .7, .92, 2.14).kotak(LAMPU, .34, .16, .1, k * .62, .78, -2.13).kotak(pt, .16, .12, .1, k * .92, 1.1, -.85); }).jadi();
      },
      angkot: function () {
        var r = kendaraan(new Rakit(), [-1.35, 1.4], .76, .33), pt = W("#ffffff");
        r.sisi(pt, [[-2.15, .32], [-2.2, .95], [-1.75, 1.85], [2.05, 1.9], [2.18, 1.7], [2.18, .32]], 1.7, .07).sisi(W("#f0c23a"), [[-2.2, .72], [-2.17, .92], [2.2, .92], [2.2, .72]], 1.72);
        r.kotak(KACA, 1.45, .58, .08, 0, 1.4, -1.98, -.45).kotak(KACA, 1.36, .5, .06, 0, 1.45, 2.17).kembar(function (k) { [-1.1, 0, 1.1].forEach(function (z) { r.kotak(KACA, .05, .48, .9, k * .85, 1.42, z); });
          r.kotak(REM, .16, .34, .06, k * .74, .95, 2.18).kotak(LAMPU, .28, .2, .08, k * .6, .62, -2.17); });
        return r.kotak(HITAM, 1.3, .05, 2.2, 0, 1.98, .3).kotak(W("#b9793f"), .6, .36, .7, -.25, 2.18, 0).kotak(W("#4d7c5a"), .5, .3, .9, .35, 2.15, .7).kotak(KREM, .42, .13, .04, 0, .55, 2.2).jadi();
      }
    };
    function sapi(kaki) { /* sapi bali: cokelat bata, kaus kaki dan pantat putih */
      var r = new Rakit(), c = W("#9a5630"), pt = W("#efe2cc");
      if (kaki) return r.batang(c, 0, 0, 0, 0, -.32, .02, .11, .08, 6).batang(pt, 0, -.32, .02, 0, -.72, 0, .07, .06, 6).kotak(HITAM, .13, .08, .16, 0, -.74, -.02).jadi();
      r.bola(c, 0, 1.12, 0, .4, .44, .86).bola(c, 0, 1.24, -.6, .32, .4, .4).bola(pt, 0, 1.08, .72, .3, .32, .2).batang(c, 0, 1.3, -.8, 0, 1.52, -1.18, .22, .17).kotak(c, .3, .32, .5, 0, 1.54, -1.38, .35, 0, 0, .85).kotak(pt, .26, .18, .16, 0, 1.4, -1.62, .35).batang(W("#5b3320"), 0, 1.35, .86, .06, .6, 1, .035, .05, 4);
      return r.kembar(function (k) { r.batang(KREM, k * .1, 1.72, -1.22, k * .28, 1.92, -1.26, .045, .012, 5).kotak(c, .26, .1, .14, k * .28, 1.6, -1.18, 0, k * -.4, k * -.3); }).jadi();
    }
    function kuesioner() {
      var r = new Rakit(), kt = W("#fffaf0"), ti = W("#3d5a80"), k; r.kotak(W("#d9731c"), .84, 1.12, .06, 0, 0, 0);
      r.kotak(kt, .7, .9, .1, 0, -.05, 0).kotak(KROM, .34, .13, .14, 0, .5, 0); var pl = function (w, l, t, x, y, k) { r.geo(new T.PlaneGeometry(l, t).rotateY(k > 0 ? 0 : Math.PI).translate(x, y, k * .06), w); };
      for (k = -1; k < 2; k += 2) [.2, .02, -.16, -.34].forEach(function (y, i) { pl(ti, .36, .05, k * .07, y, k); pl(i < 2 ? TOSKA : ti, .09, .09, k * -.23, y, k); });
      return r.jadi();
    }
    function cakram(r1, w, r2, w2, y) { var r = new Rakit(), n = 11, i, q = []; for (i = 0; i < n; i++) q.push(.82 + .3 * cacah(i, 77));
      var t = function (i, k) { var a = i / n * 6.2832; return V(Math.cos(a) * k * q[i % n], y || 0, Math.sin(a) * k * 1.25 * q[i % n]); };
      for (i = 0; i < n; i++) { r.seg(V(0, y || 0, 0), t(i, r2), t(i + 1, r2), w2, w2, w2, 9); if (w) r.seg(t(i, r2), t(i, r1), t(i + 1, r1), w2, w, w, 9).seg(t(i, r2), t(i + 1, r1), t(i + 1, r2), w2, w, w2, 9);
      } return r.jadi(); }
    var C = {}; /* kolam instance: nama → InstancedMesh */
    function kolam(n, geo, mat, cap, bayang, urut) {
      var m = new T.InstancedMesh(geo, mat, cap); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!bayang; m.count = 0; m.visible = false; m.renderOrder = urut || 0; C[n] = m; A.add(m); buang.push(m);
    }
    function taruh(n, m, w) { var k = C[n], i = k.count; if (i >= k.instanceMatrix.count) return; m.toArray(k.instanceMatrix.array, i * 16);
      if (w) { k.instanceColor.array[i * 3] = w.r; k.instanceColor.array[i * 3 + 1] = w.g; k.instanceColor.array[i * 3 + 2] = w.b; } else k.instanceColor.array.fill(1, i * 3, i * 3 + 3); k.count++; }
    function kosong(l) { l.forEach(function (n) { C[n].count = 0; }); }
    function kirim(l) { l.forEach(function (n) { var k = C[n]; k.visible = k.count > 0; if (k.count) { k.instanceMatrix.needsUpdate = k.instanceColor.needsUpdate = true; } }); }
    var rumputG = (function () { var r = new Rakit(), rn = acak(4), a = W("#6d9a40"), b = W("#cbd873");
      for (var i = 0; i < 9; i++) { var z = rn() * 6.28, x = Math.cos(z) * rn() * .4, y = Math.sin(z) * rn() * .4, h = .35 + rn() * .5;
        r.seg(V(x - .07, 0, y), V(x + .07, 0, y), V(x + (rn() - .5) * .4, h, y + (rn() - .5) * .4), a, a, b, 1.5); } return r.jadi(); })();
    var DIAM = ["sawit", "sawitR", "kelapa", "kelapaR", "pohon", "pohonR", "semak", "rumput", "rumah", "rumahR", "rumah2", "rumah2R", "semakR", "warung", "perahu", "balok", "ekskavator", "pompa", "tiang", "orang", "batu", "sinarD"], GERAK = ["dump", "sawitT", "mobil", "angkot", "sapi", "kakiSapi", "kues", "cone", "lubang", "genang", "lompatan", "asap", "kertas", "garis", "sinar", "perahuJ", "burung"];
    kolam("sawit", palem(sawitO), bDaun, 100, 1); kolam("sawitR", palem(ringan(sawitO)), bDaun, 330); kolam("kelapa", palem(kelapaO), bDaun, 60, 1); kolam("kelapaR", palem(ringan(kelapaO)), bDaun, 130);
    kolam("pohon", hutan(1), bDaun, 70, 1); kolam("pohonR", hutan(0), bDaun, 260);
    [["semak", 1, 70], ["semakR", 0, 160]].forEach(function (x) { kolam(x[0], new Rakit().gumpal(gradasi("#35682f", "#94b752", 0, 1.1), 0, .45, 0, .95, .75, x[1], 4).gumpal(gradasi("#35682f", "#a8c45c", 0, .9), .85, .3, .3, .62, .8, 0, 5).jadi(), bDaun, x[2]);
    }); kolam("rumput", rumputG, bRumput, 420);
    [["rumah", "#d9a86a", "#a8472f"], ["rumah2", "#6fa8a0", "#7a4a34"]].forEach(function (x) { var o = { dinding: x[1], atap: x[2], t: 1.7 }; kolam(x[0], rumah(o), bSudut, 14, 1); o.ringan = 1;
      kolam(x[0] + "R", rumah(o), bSudut, 36); }); kolam("warung", warung(), bSudut, 16, 1);
    kolam("perahu", perahu(), bSudut, 26); kolam("balok", new T.BoxGeometry(1, 1, 1), bSudut, 700, 1); C.balok.geometry.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(72).fill(1), 3));
    buang.push(C.balok.geometry);
    kolam("ekskavator", ekskavator(), bSudut, 10, 1); kolam("pompa", pompa(), bSudut, 10, 1);
    kolam("orang", orang(), bahan({ vIsi: "\n#ifdef USE_INSTANCING\ntransformed.y+=abs(sin(uT*6.+instanceMatrix[3].x*3.))*.16;\n#endif\n" }), 24, 1);
    kolam("tiang", new Rakit().batang(W("#6f7a80"), 0, -.5, 0, 0, 6.6, 0, .11, .07, 6).batang(W("#6f7a80"), 0, 6.5, 0, 2.2, 7, 0, .06, .05, 5).kotak(LAMPU, .8, .12, .3, 2.3, 6.95, 0).jadi(), bSudut, 40, 1);
    kolam("batu", new Rakit().gumpal(W("#ffffff"), 0, .3, 0, 1, .7, 0, 9).jadi(), bSudut, 60);
    Object.keys(TK).forEach(function (n) { kolam(n, TK[n](), bSudut, 14, 1); });
    kolam("sapi", sapi(), bSudut, 10, 1); kolam("kakiSapi", sapi(1), bSudut, 40, 1); kolam("kues", kuesioner(), bNyala, 90); kolam("perahuJ", perahu(), bSudut, 4);
    kolam("burung", new Rakit().seg(V(0, 0, -.5), V(-1.6, 0, .3), V(0, 0, .35), HITAM, HITAM, HITAM).seg(V(0, 0, -.5), V(0, 0, .35), V(1.6, 0, .3), HITAM, HITAM, HITAM).jadi(), bahan({ dua: true, vIsi: "\n#ifdef USE_INSTANCING\ntransformed.y+=abs(position.x)*sin(uT*7.+instanceMatrix[3].z)*.45;\n#endif\n" }), 9);
    kolam("cone", new Rakit().kotak(HITAM, .52, .06, .52, 0, .03, 0).batang(ORANYE, 0, .05, 0, 0, .34, 0, .2, .14, 9).batang(KREM, 0, .34, 0, 0, .5, 0, .14, .1, 9).batang(ORANYE, 0, .5, 0, 0, .78, 0, .1, .035, 9).jadi(), bSudut, 40, 1);
    kolam("lubang", cakram(.95, W("#7a7369"), .66, W("#2a2522")), bTempel, 36);
    kolam("lompatan", new Rakit().sisi(function (x, y, z) { return Math.floor((z + 4) / .55) % 2 ? KAYU2 : ORANYE; }, [[2, 0], [-1.6, 1.15], [-1.6, 0]], 2.7).jadi(), bSudut, 10, 1);
    kolam("kertas", new Rakit().kotak(W("#ffffff"), .3, .4, .01, 0, 0, 0).jadi(), bNyala, 60); kolam("garis", new Rakit().kotak(W("#ffffff"), .03, .03, 4, 0, 0, 0).jadi(), bGaris, 26);
    /* Sinar: papan cahaya aditif yang menghadap kamera; "sorot" terbaring di jalan */
    var vSinar = function (datar) { return "varying vec2 vU; varying vec3 vC; varying float vJ; void main(){ vU=position.xy*2.; vC=instanceColor; " + (datar ? "vec4 c=modelViewMatrix*instanceMatrix*vec4(position.x,0.,position.y,1.);" : "vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)); c.z+=.12;") + " vJ=length(c.xyz); gl_Position=projectionMatrix*c; }";
    };
    var fSinar = SERAGAM + "varying vec2 vU; varying vec3 vC; varying float vJ; void main(){ float r=dot(vU,vU); if(r>1.) discard; r=1.-r; gl_FragColor=vec4(vC*(pow(r,7.)+r*r*r*.16)*(1.-tebal(vJ*.8)),1.);" + AKHIR + "}";
    var aditif = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }, bS1 = shader(vSinar(0), fSinar, aditif), kotakS = new T.PlaneGeometry(1, 1); buang.push(kotakS);
    kolam("sinar", kotakS, bS1, 120);
    kolam("asap", kotakS, shader(vSinar(0), SERAGAM + "varying vec2 vU; varying vec3 vC; varying float vJ; void main(){ float r=1.-dot(vU,vU); if(r<0.) discard; gl_FragColor=vec4(mix(vC*(uK1*.45+uMt*.4+.12*uNy),uK1,tebal(vJ)),r*r*.55);" + AKHIR + "}", { transparent: true, depthWrite: false }), 90);
    kolam("sinarD", kotakS, bS1, 90);

    /* Air: memantulkan langit yang sama, dengan riak dari noise */
    var buatAir = function () { return shader("varying vec3 vW; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p; vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      LANGIT + "varying vec3 vW; void main(){ vec3 v=vW-cameraPosition; float r=length(v); v/=r; vec2 q=vW.xz; vec2 n=texture2D(uN,q*.021+uT*vec2(.006,.011)).rg+texture2D(uN,q*.077-uT*vec2(.013,.008)).gb-1.;\n" +
      "float am=mix(.3,.075,smoothstep(8.,170.,r)); vec3 N=normalize(vec3(n.x*am,1.,n.y*am)); vec3 f=reflect(v,N); f.y=abs(f.y)+.004; float fr=.1+.9*pow(1.-max(dot(-v,N),0.),3.2);\n" +
      "vec3 c=mix(uAir*(.75+.5*texture2D(uN,q*.009).r),langit(normalize(f),0.),clamp(fr,0.,.94)); c+=uMt*pow(max(dot(normalize(f),uS),0.),420.)*1.6; c=mix(c,kabut(dot(v,uS)),tebal(r)); gl_FragColor=vec4(c,1.);" + AKHIR + "}", { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); }, bAir = buatAir(); /* genangan (instance) memakai salinan sendiri supaya programnya tidak bolak-balik */
    var airG = new T.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), air = new T.Mesh(airG, bAir); air.frustumCulled = false; air.renderOrder = 5; A.add(air); buang.push(airG);
    kolam("genang", cakram(1.35, null, 1.35, W("#ffffff")), buatAir(), 36);
    var kubahG = new T.SphereGeometry(1, 24, 16), kubah = new T.Mesh(kubahG, shader("varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }", LANGIT + "varying vec3 vD; void main(){ gl_FragColor=vec4(langit(normalize(vD),1.),1.);" + AKHIR + "}", { side: T.BackSide, depthWrite: false }));
    kubah.frustumCulled = false; kubah.renderOrder = 9; A.add(kubah); buang.push(kubahG);

    /* ---------------- potongan jalan dan tanah (didaur ulang) ---------------- */
    var bJalan = bahan({ lampu: 1, vKepala: "attribute vec3 aB; attribute vec2 aR; attribute float aT; varying vec3 vB; varying vec2 vR; varying float vT;", vIsi: "vB=aB; vR=aR; vT=aT;", fKepala: "varying vec3 vB; varying vec2 vR; varying float vT; float grs(float x,float l,float e){ return 1.-smoothstep(l-e,l+e,abs(x)); }",
      fIsi: "float g1=texture2D(uN,vR*.09).r,g2=texture2D(uN,vR*vec2(.9,.55)).g,e=fwidth(vR.x)+.004,ax=abs(vR.x); vec3 jl=diffuseColor.rgb*(.66+.36*g1+.2*g2+.17*texture2D(uN,vR*vec2(2.7,1.3)).b);\n" +
        "float alur=grs(ax-1.6,.42,.5)+grs(ax-3.7,.42,.5); jl*=1.-alur*mix(.07,.24,vT)*(.6+.8*g1);\n" +
        "float usang=smoothstep(.16,.44,g2*.6+g1*.5)*(1.-vT); jl=mix(jl,vec3(.86,.84,.76),usang*.92*max(grs(vR.x,.075,e)*smoothstep(.5,.5-fwidth(vR.y)/9.,abs(fract(vR.y/9.)*2.-1.)),grs(ax-4.75,.07,e)));\n" +
        "diffuseColor.rgb=mix(jl,vB*(.8+.4*g2),smoothstep(5.02,5.3,ax+(g1-.5)*.9+(g2-.5)*.4));" });
    var bTanah = bahan({ rata: 1, lampu: 1, vKepala: "attribute vec2 aR; varying vec2 vR;", vIsi: "vR=aR;", fKepala: "varying vec2 vR;", fIsi: "diffuseColor.rgb*=.7+.26*texture2D(uN,vR*.045).r+.2*texture2D(uN,vR*.31).g+.18*texture2D(uN,vR*1.4).b;" });
    var KJ = [-SISI, -4.9, 0, 4.9, SISI], KT = [5.2, 6.4, 8.5, 11, 14.5, 19, 25, 34, 47, 66, 95, 140, 200, 270, 360], BJ = P / 2 + 1, BT = P / 4 + 1, potong = {}, bebas = [];
    function geoPotong(baris, kolom, celah) {
      var g = new T.BufferGeometry(), n = baris * kolom, ix = [], i, j; ["position", "normal", "color"].concat(celah ? [] : ["aB"]).forEach(function (a) { g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * 3), 3)); });
      g.setAttribute("aR", new T.BufferAttribute(new Float32Array(n * 2), 2)); if (!celah) g.setAttribute("aT", new T.BufferAttribute(new Float32Array(n), 1));
      for (i = 0; i < baris - 1; i++) for (j = 0; j < kolom - 1; j++) if (j !== celah - 1) { var a = i * kolom + j, b = a + 1, c = a + kolom, d = c + 1; ix.push(a, b, c, b, d, c); }
      g.setIndex(ix); buang.push(g); return g;
    }
    function warnaTanah(B, a, t, nn, w) { /* a = jarak dari as jalan, t = tinggi, nn = noise; tambang diberi garis lapisan batuan */
      var L = B.w.tanah; w.copy(L[1]).lerp(L[2], B.tn && a > 9 ? (Math.floor(t / 2.1) % 2 ? .95 : nn * .4) : nn).lerp(L[3], halus(30, 130, a));
      if (a < 10) w.lerp(L[0], halus(10, 7, a) * .8 + nn * .2); return w.lerp(L[4], halus(1.3, .2, t));
    }
    function buatPotong(c) {
      var o = bebas.pop(), nT = KT.length; if (!o) { o = { j: new T.Mesh(geoPotong(BJ, 5), bJalan), t: new T.Mesh(geoPotong(BT, nT * 2, nT), bTanah) }; [o.j, o.t].forEach(function (m) { m.receiveShadow = true;
          m.frustumCulled = false; A.add(m); }); }
      var s0 = c * P, j = {}, i, k, x, y, z, d, s, n, w = new T.Color(), w2 = new T.Color(), gj = o.j.geometry.attributes, gt = o.t.geometry.attributes, q, c1 = new T.Color();
      jalan(s0, j); x = j.x; y = 0; z = j.z; o.j.position.set(x, y, z); o.t.position.set(x, y, z);
      for (i = 0; i < BJ; i++) {
        s = s0 + i * 2; q = campur(s); jalan(s, j); var asp = _w.copy(BABAK[q.a].w.aspal).lerp(BABAK[q.b].w.aspal, q.t), br = jembatan(s), bh = c1.copy(BABAK[q.a].w.tanah[0]).lerp(BABAK[q.b].w.tanah[0], q.t);
        if (br) { bh.lerp(W("#8c8a84"), br); }
        for (k = 0; k < 5; k++) { d = KJ[k]; n = i * 5 + k; gj.position.setXYZ(n, j.x + Math.cos(j.h) * d - x, j.y - d * jepit(j.k * 5.5, -.1, .1) + (k === 2 ? .06 : 0), j.z + Math.sin(j.h) * d - z);
          gj.color.setXYZ(n, asp.r, asp.g, asp.b); gj.aB.setXYZ(n, bh.r, bh.g, bh.b); gj.aR.setXY(n, d, s); gj.aT.setX(n, lerp(BABAK[q.a].tn, BABAK[q.b].tn, q.t)); }
      }
      o.j.geometry.computeVertexNormals();
      for (i = 0; i < BT; i++) {
        s = s0 + i * 4; q = campur(s); jalan(s, j);
        for (k = 0; k < nT * 2; k++) {
          d = k < nT ? -KT[nT - 1 - k] : KT[k - nT]; var a = Math.abs(d), h = j.h * (a < 12 ? 1 : Math.exp((12 - a) / 45)), t = tinggi(s, a < SISI ? d / a * (SISI + .1) : d, j) - (a < SISI ? .1 : 0), nn = derau(s / 11 + d, d / 9);
          warnaTanah(BABAK[q.a], a, t, nn, w); if (q.t) w.lerp(warnaTanah(BABAK[q.b], a, t, nn, w2), q.t);
          n = i * nT * 2 + k; gt.position.setXYZ(n, j.x + Math.cos(h) * d - x, t, j.z + Math.sin(h) * d - z); gt.normal.setXYZ(n, 0, 1, 0); gt.color.setXYZ(n, w.r, w.g, w.b); gt.aR.setXY(n, d, s);
        }
      }
      [gj, gt].forEach(function (g) { Object.keys(g).forEach(function (n) { g[n].needsUpdate = true; }); });
      o.j.visible = o.t.visible = true; o.isi = hias(c); return o;
    }

    /* ---------------- hiasan tepi jalan ---------------- */
    var pakai = null, _m2 = new T.Matrix4(); /* pakai: matriks bersama saat menggambar, supaya tidak menumpuk sampah memori */
    function letak(s, d, dy, sk, ry, rx, rz) { var j = jalan(s, _j), a = Math.abs(d), h = j.h * (a < 12 ? 1 : Math.exp((12 - a) / 45)); _p.set(j.x + Math.cos(h) * d, tinggi(s, d, j) + (dy || 0), j.z + Math.sin(h) * d);
      return (pakai || new T.Matrix4()).compose(_p, _q.setFromEuler(_e.set(rx || 0, -h + (ry || 0), rz || 0)), typeof sk === "object" ? sk : _s.setScalar(sk || 1)); }
    function titik(s, d, y) { var j = jalan(s, _j); return V(j.x + Math.cos(j.h) * d, j.y + y, j.z + Math.sin(j.h) * d); }
    function bentang(a, b, t) { var v = b.clone().sub(a), l = v.length(); return new T.Matrix4().compose(a.clone().lerp(b, .5), new T.Quaternion().setFromUnitVectors(V(0, 0, 1), v.normalize()), V(t, t, l)); }
    function kabel(u) { var x = u < 470 ? (u - 430) / 40 : u > 590 ? (636 - u) / 46 : 0; return x ? 1 + 21 * Math.pow(jepit(x, 0, 1), 1.5) : 3.2 + 18.8 * Math.pow((u - 530) / 60, 2); }
    function hias(c) {
      var L = [], r = acak(c * 977 + 13), s0 = c * P, q = campur(s0 + 20), b = r() < q.t ? q.b : q.a, i, k, s, d;
      var t = function (n, s, d, sk, ry, w, dy) { if (jembatan(s) > 0 && n !== "balok") return; L.push([n, letak(s, d, dy, sk, ry), w]); };
      var sebar = function (n, jml, d1, d2, sk1, sk2, sisi, minY) { for (var i = 0; i < jml; i++) { var s = s0 + r() * P, d = (sisi || (r() < .5 ? -1 : 1)) * lerp(d1, d2, r()), v = .82 + r() * .3;
          if (minY != null && tinggi(s, d, jalan(s, _j)) < minY) continue; t(n, s, d, lerp(sk1, sk2, r()), r() * 6.28, _w.setRGB(v * (.94 + r() * .16), v, v * .92).clone()); } };
      var papan = function (s, d, ry, w, l, t1, y) { L.push(["balok", letak(s, d, y, V(l, t1, .1), ry), w]); };
      sebar("rumput", b === 3 ? 6 : 26, 6.3, 12, .8, 1.7, 0, .6);
      /* jembatan gantung */
      for (s = s0; s < s0 + P; s += 8) { var u = s % (RUAS * 7); if (u < 424 || u > 640) continue;
        [-1, 1].forEach(function (k) {
          var x = k * 6.3, m1 = W("#c5432c"), m2 = W("#eadfc8");
          L.push(["balok", bentang(titik(s, k * 6, -.35), titik(s + 8, k * 6, -.35), .9), W("#b9ad98")], ["balok", bentang(titik(s, x, 1.05), titik(s + 8, x, 1.05), .12), m1], ["balok", bentang(titik(s, x, .6), titik(s + 8, x, .6), .07), m2]);
          for (i = 0; i < 8; i += 4) L.push(["balok", bentang(titik(s + i, x, -.2), titik(s + i, x, 1.05), .12), m1]);
          if (u >= 430 && u < 636) { L.push(["balok", bentang(titik(s, x, kabel(u)), titik(s + 8, x, kabel(u + 8)), .26), m1]);
            if (u !== 470 && u !== 590) L.push(["balok", bentang(titik(s, x, .9), titik(s, x, kabel(u)), .07), m2]); }
          if (Math.abs(u - 470) < 4 || Math.abs(u - 590) < 4) { var sp = s + Math.round((u < 500 ? 470 : 590) - u), y;
            L.push(["balok", bentang(titik(sp, k * 6.9, -14), titik(sp, k * 6.6, 24), 1.05), m1], ["balok", bentang(titik(sp, k * 6.6, 24), titik(sp, k * 6.6, 25.4), 1.5), m2]);
            if (k > 0) for (y = 8; y < 25; y += 7.5) L.push(["balok", bentang(titik(sp, -6.6, y), titik(sp, 6.6, y), .8), y > 20 ? m2 : m1]);
            if (k > 0) L.push(["balok", bentang(titik(sp, -6.6, 9), titik(sp, 6.6, 15), .35), m1], ["balok", bentang(titik(sp, 6.6, 9), titik(sp, -6.6, 15), .35), m1]); }
        });
      }
      if (b === 0) {
        for (s = s0 + 6; s < s0 + P; s += 17) { d = 14 + r() * 3; if (r() < .8) t(r() < .5 ? "rumah" : "rumah2", s, d, .95 + r() * .15, -Math.PI / 2, _w.setHSL(.09, .2, .8 + r() * .14).clone(), -.6);
          if (r() < .4) t(r() < .5 ? "rumah" : "rumah2", s, d + 15, 1, -Math.PI / 2, null, -.5); }
        sebar("kelapa", 3, 9, 13, .8, 1.15, -1, .6); sebar("kelapa", 2, 20, 30, .85, 1.2, 1); sebar("pohon", 3, 34, 80, .7, 1.1, 1); sebar("pohonR", 7, 80, 200, 1.2, 2.2, 1); sebar("semak", 5, 8, 14, .6, 1.2, 0, 1);
        sebar("pohonR", 13, 172, 260, 1.4, 2.6, -1, 1);
        if (r() < .55) L.push(["perahu", letak(s0 + 10 + r() * 20, -20 - r() * 6, 0, 1, r() * .6 - .3), null]); if (r() < .3) t("rumah2", s0 + 24, -23, .8, Math.PI / 2, null, 3.4);
      } else if (b === 1) {
        for (s = s0; s < s0 + P; s += 10) for (k = 0; k < 4; k++) [-1, 1].forEach(function (z) { if (r() < .85) t("sawit", s + (k % 2) * 5 + r(), z * (11.5 + k * 9.5 + r()), .9 + r() * .28, r() * 6.28, _w.setScalar(.85 + r() * .25).clone());
        });
        sebar("semak", 5, 7.5, 11, .5, .9); sebar("sawitR", 8, 52, 150, 1.1, 1.5); if (r() < .5) for (i = 0; i < 5; i++) t("batu", s0 + 12 + r() * 2, 7.6 + r() * 1.4, .5, r() * 6, W("#b04a1e"), i > 2 ? .3 : 0);
        if (r() < .25) t("warung", s0 + 30, 9.5, 1, -Math.PI / 2);
      } else if (b === 2) {
        sebar("pohon", 11, 9, 30, .8, 1.35); sebar("pohonR", 26, 30, 150, 1, 2); sebar("semak", 14, 7, 20, .7, 1.7); sebar("batu", 3, 7.5, 14, .6, 1.5); sebar("kelapaR", 3, 12, 40, .7, 1);
      } else if (b === 3) {
        if (r() < .55) t("ekskavator", s0 + 20, (r() < .5 ? -1 : 1) * (15 + r() * 8), 1.15, r() * 6.28); sebar("batu", 7, 8, 40, .6, 2.2); L.forEach(function (x) { if (x[0] === "batu") x[2] = W("#b8683c"); });
        sebar("semak", 3, 8, 30, .5, .9); sebar("pohonR", 5, 90, 200, .8, 1.5);
        for (i = 0; i < 4; i++) if (c % 3) { papan(s0 + i * 10, 6.9, Math.PI / 2, i % 2 ? KREM : MERAH, 3.4, .5, .55); }
      } else if (b === 4) {
        sebar("kelapa", 6, 8, 20, .8, 1.25, -1, .5); sebar("kelapa", 3, 9, 30, .8, 1.2, 1); sebar("kelapaR", 8, 30, 110, .9, 1.4, 1); sebar("semak", 5, 8, 30, .5, 1.1, 1);
        if (r() < .6) t("perahu", s0 + r() * 30, -20 - r() * 5, 1.1, r() * 6.28, null, .1); if (r() < .55) t(r() < .5 ? "warung" : "rumah", s0 + 20, 12.5, 1, -Math.PI / 2, null, -.3);
        if (r() < .4) t("warung", s0 + 8, -10.5, 1, Math.PI / 2);
      } else if (b === 5) {
        for (s = s0 + 4; s < s0 + P; s += 14) { if (r() < .8) t(r() < .3 ? "warung" : r() < .5 ? "rumah" : "rumah2", s, 13.5 + r() * 3, 1, -Math.PI / 2, null, -.5); if (r() < .3) t("rumah", s, 30, 1, -Math.PI / 2, null, -.4); }
        if (r() < .7) t("pompa", s0 + 20, 25 + r() * 14, 1.25, r() * 6); sebar("pohonR", 8, 40, 170, .9, 1.7, 1); sebar("kelapa", 2, 9, 15, .8, 1.1, -1, .5); sebar("semak", 5, 7.5, 16, .6, 1.1, 0, .5);
        sebar("pohonR", 7, 165, 230, 1.1, 2, -1);
        for (i = 0; i < 5; i++) L.push(["sinarD", letak(s0 + r() * P, -160 - r() * 20, 3 + r() * 3, 2.4), _w.set(r() < .6 ? "#ffb458" : "#ffe6b0").multiplyScalar(.9).clone()]);
      } else {
        sebar("semak", 10, 8, 40, .8, 1.9, 0, .5); sebar("pohonR", 14, 24, 160, .5, 1.1, 0, .7); sebar("kelapa", 3, 8, 13, .8, 1.1, 0, .6);
        if (r() < .6) t(r() < .5 ? "rumah" : "rumah2", s0 + 18, (r() < .5 ? -1 : 1) * 15, 1, r() < 0 ? 0 : -Math.PI / 2, null, 0);
        if (r() < .7) L.push(["perahu", letak(s0 + r() * 30, (r() < .5 ? -1 : 1) * (22 + r() * 14), 0, 1, r() * 6), null]);
      }
      for (i = 0; i < L.length; i++) if (L[i][0] === "perahu") { var e = L[i][1].elements; if (e[13] < .9) e[13] = -.08; } /* perahu mengapung */
      if (b === 5) for (i = 0; i < 2; i++) { s = s0 + i * 20 + 5; k = i ? 1 : -1; t("tiang", s, k * 7.2, 1, k > 0 ? Math.PI : 0); L.push(["sinarD", letak(s, k * 4.9, 6.8, 3.6), W("#ffc46a", .9)]); }
      /* warga menyambut di tiap pos */
      s = Math.round((s0 + 20 - S0) / RUAS) * RUAS + S0; if (s < 100) s = 58;
      if (s >= s0 && s < s0 + P) for (i = 0; i < 7; i++) t("orang", s - 7 + r() * 16, (i % 2 ? 1 : -1) * (7.4 + r() * 1.6), .95 + r() * .15, (i % 2 ? -1 : 1) * 1.57, W(["#ffffff", "#ffd9a0", "#b9e0d8", "#ffc0a8"][i % 4]));
      return L;
    }
    function segarkanDiam(c0) {
      kosong(DIAM); Object.keys(potong).forEach(function (c) { var dekat = c - c0 < 2; potong[c].isi.forEach(function (x) { var n = x[0]; if (!dekat && C[n + "R"]) n += "R"; if (x[0] === "rumput" && c - c0 > 4) return;
          taruh(n, x[1], x[2]); }); }); kirim(DIAM);
    }
    var pusat = -99, cicil = false;
    function perbaruiDunia() { /* maju satu potong: dicicil satu pekerjaan per bingkai supaya tidak tersendat */
      var c0 = Math.floor(Pm.s / P), c, lompat = Math.abs(c0 - pusat) > 1;
      if (c0 === pusat) {
        if (!cicil) return; for (c = Math.max(0, c0 - 1); c <= c0 + DEPAN; c++) if (!potong[c]) { potong[c] = buatPotong(c); return; }
        cicil = false; segarkanDiam(c0); return;
      }
      pusat = c0; cicil = !lompat;
      Object.keys(potong).forEach(function (k) { if (k < c0 - 1 || k > c0 + DEPAN) { potong[k].j.visible = potong[k].t.visible = false; bebas.push(potong[k]); delete potong[k]; } });
      if (lompat) { for (c = Math.max(0, c0 - 1); c <= c0 + DEPAN; c++) if (!potong[c]) potong[c] = buatPotong(c); segarkanDiam(c0); }
    }
    BABAK.forEach(function (b) { b.w = { tanah: b.tanah.map(function (x) { return W(x); }), aspal: W(b.aspal) }; ["a", "b", "k1", "k2", "sc", "hs", "hb", "bk", "air"].forEach(function (k) { b.w[k] = W(b[k]); }); });
    /* ---------------- motor bebek dan petugas ---------------- */
    var motor = new T.Group(), miring = new T.Group(), bMotor = bahan({ terang: .24 }), bag = {};
    motor.add(miring); A.add(motor); motor.rotation.order = "YXZ";
    function bagian(n, r, x, y, z) { var g = r.jadi(), m = new T.Mesh(g.translate(-x, -y, -z), bMotor); m.position.set(x, y, z); m.castShadow = true; miring.add(m); bag[n] = m; return m; }
    (function () {
      var JKT = W("#23456e"), JKT2 = W("#2f5a8c"), JIN = W("#39414f"), PANTUL = W("#dfe9dc"), KL = W("#f3a03c"), r = new Rakit();
      r.sisi(TOSKA, [[-.5, .9], [-.36, 1], [-.22, .86], [-.04, .74], [.24, .72], [.56, .84], [.9, 1], [.95, .93], [.7, .7], [.38, .58], [.2, .44], [-.12, .42], [-.3, .58], [-.44, .74]], .2, .03);
      r.sisi(KREM, [[.12, .64], [.5, .77], [.84, .94], [.6, .7], [.3, .58]], .25, .02).sisi(ORANYE, [[-.4, .8], [-.3, .9], [-.14, .7], [.1, .6], [.02, .52], [-.2, .56]], .24, .02).sisi(HITAM, [[-.08, .76], [.02, .82], [.3, .81], [.6, .92], [.82, 1.02], [.86, .98], [.56, .83], [.25, .73], [-.06, .73]], .27, .035);
      r.kotak(W("#4a4e55"), .24, .2, .34, 0, .4, -.06).kotak(KROM, .27, .03, .3, 0, .46, -.08).kotak(KROM, .27, .03, .3, 0, .4, -.08).batang(KROM, -.16, .35, .08, .16, .35, .08, .1, .1, 10).batang(KROM, .13, .34, -.12, .17, .31, .3, .03, .035).batang(KROM, .18, .33, .28, .22, .52, .86, .058, .066, 9).batang(HITAM, .22, .52, .85, .223, .53, .9, .045, .04, 9);
      r.sisi(HITAM, [[.4, .66], [.7, .66], [.98, .46], [1.01, .5], [.86, .74], [.62, .8]], .15).kotak(REM, .24, .08, .06, 0, .91, .95, -.3).kotak(HITAM, .4, .03, .03, 0, .83, .93).kotak(KREM, .24, .12, .02, 0, .7, .98, -.35).kotak(HITAM, .15, .025, .024, 0, .7, .985, -.35);
      r.kembar(function (k) { r.kotak(SEIN, .06, .06, .06, k * .2, .83, .93).batang(HITAM, k * .1, .36, .1, k * .1, .31, .62, .028).batang(KUNING, k * .13, .76, .44, k * .12, .36, .6, .036).kotak(HITAM, .14, .03, .07, k * .2, .33, .06);
        r.batang(JIN, k * .1, .9, .18, k * .21, .74, -.26, .115, .085, 8).bola(JIN, k * .21, .74, -.26, .088, .088, .088, 8).batang(JIN, k * .21, .74, -.26, k * .19, .42, .02, .08, .06, 8).kotak(W("#5a3a26"), .11, .12, .27, k * .2, .38, -.02).kotak(KARET, .12, .035, .29, k * .2, .32, -.02);
        });
      bagian("rangka", r, 0, 0, 0);
      var rd = function () { var r = new Rakit(), i, c = function (w, a, b, x) { r.geo(new T.TorusGeometry(a, b, 7, 18).rotateY(Math.PI / 2).translate(x || 0, 0, 0), w, true); }; c(KARET, .245, .068); c(KL, .185, .018, .03);
        c(KL, .185, .018, -.03); r.batang(KROM, -.07, 0, 0, .07, 0, 0, .05, .05, 8); for (i = 0; i < 6; i++) r.batang(KROM, 0, 0, 0, 0, Math.cos(i * 1.047) * .19, Math.sin(i * 1.047) * .19, .011, .011, 3); return r; };
      bagian("rodaB", rd(), 0, 0, 0).position.set(0, .31, .62); bagian("rodaD", rd(), 0, 0, 0); miring.remove(bag.rodaD);
      r = new Rakit();
      r.kembar(function (k) { r.batang(KROM, k * .09, .92, -.46, k * .09, .31, -.7, .028).batang(HITAM, 0, 1.03, -.42, k * .38, 1.1, -.34, .02).batang(KARET, k * .27, 1.085, -.36, k * .42, 1.105, -.33, .032).batang(HITAM, k * .27, 1.1, -.37, k * .33, 1.32, -.36, .011).bola(HITAM, k * .35, 1.35, -.36, .085, .062, .03, 8).bola(W("#a9d3e0"), k * .35, 1.35, -.34, .07, .048, .016, 8);
      });
      r.kotak(TOSKA, .26, .22, .16, 0, .98, -.52, .25, 0, 0, .8).kotak(LAMPU, .17, .12, .03, 0, .97, -.61, .25).sisi(TOSKA2, [[-1.02, .5], [-.8, .7], [-.6, .7], [-.4, .5], [-.44, .46], [-.62, .64], [-.8, .64], [-.98, .46]], .15);
      bagian("stang", r, 0, .9, -.46).add(bag.rodaD); bag.rodaD.position.set(0, -.59, -.24);
      r = new Rakit();
      r.batang(JKT, 0, .84, .2, 0, 1.2, .1, .165, .2, 10).batang(JKT, 0, 1.18, .105, 0, 1.44, 0, .2, .13, 10).batang(PANTUL, 0, .99, .158, 0, 1.03, .147, .19, .193, 10).batang(KULIT, 0, 1.42, 0, 0, 1.54, -.04, .062, .06, 8).batang(ORANYE, 0, 1.42, .01, 0, 1.48, -.01, .1, .085, 9);
      r.kembar(function (k) { r.bola(JKT, k * .19, 1.36, .03, .105, .1, .1, 8).batang(JKT, k * .2, 1.36, .03, k * .36, 1.15, -.1, .082, .066, 8).bola(JKT, k * .36, 1.15, -.1, .066, .066, .066, 7).batang(JKT2, k * .36, 1.15, -.1, k * .34, 1.11, -.3, .064, .05, 8).batang(PANTUL, k * .3, 1.23, -.05, k * .322, 1.2, -.07, .077, .075, 8).bola(HITAM, k * .34, 1.11, -.34, .058, .05, .065, 7).batang(ORANYE, k * .11, 1.46, .02, k * .13, 1.2, -.1, .028, .028, 4);
      });
      bagian("badan", r, 0, .86, .2);
      r = new Rakit();
      r.bola(KREM, 0, 1.66, -.04, .172, .175, .19, 14).bola(HITAM, 0, 1.64, -.085, .158, .1, .165, 12).kotak(KREM, .2, .09, .14, 0, 1.53, -.15, .2, 0, 0, .9).geo(new T.TorusGeometry(.178, .024, 4, 16, Math.PI).rotateY(Math.PI / 2).scale(1.6, 1, 1.08).translate(0, 1.662, -.04), ORANYE).kotak(HITAM, .2, .035, .05, 0, 1.56, .11);
      bagian("kepala", r, 0, 1.5, -.02);
      r = new Rakit();
      r.sisi(ORANYE, [[.13, .96], [.31, .93], [.36, 1.04], [.33, 1.38], [.24, 1.47], [.07, 1.46], [.1, 1.2]], .38, .045).sisi(W("#d96a12"), [[.3, .97], [.39, 1], [.4, 1.16], [.33, 1.18]], .27, .03).kotak(W("#ffe9b8", 2.2), .3, .035, .015, 0, 1.075, .407).kotak(HITAM, .12, .03, .05, 0, 1.49, .15).kotak(KREM, .05, .12, .02, -.05, 1.27, .345, -.08, 0, .75).kotak(KREM, .05, .22, .02, .035, 1.3, .345, -.08, 0, -.62);
      r.kotak(W("#fffdf4"), .25, .26, .035, -.02, 1.52, .22, -.1, 0, .08).kotak(W("#e8dcc0"), .24, .24, .03, .04, 1.5, .26, -.16, 0, -.12).kotak(W("#8a5a30"), .27, .3, .02, 0, 1.5, .19, -.1).batang(TOSKA, .14, 1.4, .3, .17, 1.62, .28, .018, .018, 6);
      bagian("ransel", r, 0, 1.2, .1);
    })();
    var bBayang = shader(vSinar(1), "varying vec2 vU; varying vec3 vC; varying float vJ; void main(){ float r=1.-dot(vU,vU); if(r<0.) discard; gl_FragColor=vec4(.02,.03,.05,r*.62*vC.r); }", { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    kolam("bayang", kotakS, bBayang, 26); GERAK.push("bayang");

    /* ---------------- gapura pos dan penanda rekor ---------------- */
    function plang(w, h, latar, tinta) {
      var c = document.createElement("canvas"), x = c.getContext("2d"), t = new T.CanvasTexture(c); c.width = 512; c.height = 512 * h / w | 0; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; buang.push(t);
      var g = new T.PlaneGeometry(w, h), m = new T.Mesh(g, bahan({ peta: t, terang: .5 })); buang.push(g);
      m.tulis = function (a, b) {
        var H = c.height; x.fillStyle = latar; x.fillRect(0, 0, 512, H); x.fillStyle = tinta; x.fillRect(8, 8, 496, 3); x.fillRect(8, H - 11, 496, 3); x.textAlign = "center"; x.textBaseline = "middle";
        var u = H * .52; do { x.font = "800 " + u + "px 'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif"; u -= 2; } while (x.measureText(a).width > 470); x.fillText(a, 256, H * (b ? .4 : .53));
        if (b) { x.font = "700 " + H * .2 + "px system-ui, sans-serif"; x.fillText(b, 256, H * .79); } t.needsUpdate = true;
      }; return m;
    }
    var gapura = new T.Group(), papanPos = plang(9.4, 1.9, "#1d4a4a", "#fdf1d6"), pita = new T.Group(), papanRk = plang(6.4, 1, "#f4ead6", "#b0381f");
    (function () {
      var r = new Rakit(), i; r.kembar(function (k) {
        r.kotak(W("#8c8a84"), 1.3, 1, 1.3, k * 7.6, .3, 0).kotak(W("#7a4a2c"), .72, 7, .72, k * 7.6, 4, 0); for (i = 0; i < 5; i++) r.kotak([KUNING, MERAH, TOSKA][i % 3], .8, .22, .8, k * 7.6, 1.6 + i * 1.05, 0);
        r.kotak(LAMPU, .5, .6, .5, k * 6.3, 5.1, 0).kotak(HITAM, .56, .1, .56, k * 6.3, 5.45, 0);
        r.sisi(W("#a8472f"), [[-1, 7.5], [0, 8.9], [1, 7.5]], 2.6, 0, k * 7.6).batang(KUNING, k * 7.6, 8.7, 0, k * 7.6, 9.6, 0, .12, .02, 5).batang(KUNING, k * 5.2, 8.5, 0, k * 6.2, 9.2, 0, .1, .02, 4);
      });
      r.kotak(W("#7a4a2c"), 15.6, .5, .6, 0, 7.6, 0).kotak(W("#7a4a2c"), 15.6, .3, .5, 0, 5.4, 0).kotak(KUNING, 10, 2.2, .2, 0, 6.5, .16).sisi(W("#a8472f"), [[-1.2, 7.8], [0, 9.2], [1.2, 7.8]], 11);
      for (i = 0; i < 28; i++) r.kotak(i % 2 ? HITAM : KREM, .5, .26, .06, -6.75 + i * .5, 5.1, .1);
      var m = new T.Mesh(r.jadi(), bTetap); m.castShadow = true; papanPos.position.set(0, 6.5, .3); gapura.add(m, papanPos); A.add(gapura);
    })();
    (function () { var r = new Rakit(), m;
      [-1, 1].forEach(function (k) { r.batang(KREM, k * 6.2, 0, 0, k * 6.2, 5.6, 0, .07, .06, 6).kotak(ORANYE, 1.3, .8, .04, k * 5.5, 5.1, 0, 0, .2).batang(MERAH, k * 6.2, 4.6, 0, k * 3.2, 4.3, 0, .035, .035, 4); });
      m = new T.Mesh(r.jadi(), bTetap); papanRk.position.y = 4.2; pita.add(m, papanRk); A.add(pita); })();
    function dirikan(o, s) { letak(s, 0, 0, 1, 0).decompose(o.position, o.quaternion, o.scale); o.s = s; }
    var namaPos = function (i) { return POS[i % 8]; }, sPos = function (i) { return i ? S0 + i * RUAS : 58; }, laju = function (s) { return Math.min(42, 23.5 + (s - S0) * .00165);
    }, bonus = function (i) { return Math.round(RUAS / laju(sPos(i)) * Math.max(.66, 1.03 - i * .036)); };
    function pasangPos(i) { gapura.i = i; dirikan(gapura, sPos(i)); papanPos.tulis(namaPos(i), i ? "Pos singgah  +" + bonus(i) + " detik" : "Mulai touring"); }

    /* ---------------- HUD ---------------- */
    var gaya = document.createElement("style"); gaya.textContent =
      ".touring-hud{font-family:var(--f-display);color:#fff8ea;text-shadow:0 1px 3px rgba(30,16,6,.75),0 0 14px rgba(30,16,6,.35)}.touring-hud *{box-sizing:border-box}.touring-hud.sembunyi{opacity:0}" +
      ".touring-atas{position:absolute;left:0;right:0;top:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:start;padding:10px max(14px,env(safe-area-inset-right,0px)) 10px max(14px,env(safe-area-inset-left,0px));background:linear-gradient(rgba(16,24,30,.3),transparent)}" +
      ".touring-atas small{display:block;font:600 12px/1.2 var(--f-body)}.touring-atas b{font-variant-numeric:tabular-nums;font-weight:800;line-height:1}.touring-skor b{font-size:26px}.touring-waktu{text-align:center}.touring-waktu b{font-size:44px;display:block}.touring-waktu.gawat b{color:#ffb199;transform:scale(1.12)}" +
      ".touring-kanan{text-align:right}.touring-kanan b{font-size:17px;line-height:1.25!important}.touring-ruas{display:block;width:108px;margin-left:auto;height:5px;border-radius:3px;background:rgba(255,248,234,.3);margin-top:5px;overflow:hidden}.touring-ruas i{display:block;height:100%;background:#ffc14d;transform-origin:0 0}" +
      ".touring-kombo{display:inline-block;margin-top:6px;padding:4px 9px 6px;border-radius:9px;background:#d9571a;font-size:17px;font-weight:800;position:relative;overflow:hidden;text-shadow:none;transition:opacity .2s,transform .15s}.touring-kombo.kosong{opacity:0}.touring-kombo i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#ffe2a8;transform-origin:0 0}" +
      ".touring-pesan{position:absolute;left:0;right:0;top:max(20%,126px);text-align:center;white-space:pre-line}.touring-pesan span{position:absolute;left:8px;right:8px;top:0;font-weight:800;font-size:clamp(20px,6.4vw,34px);line-height:1.1;animation:touring-naik 1.15s ease-out forwards}.touring-pesan .buruk{color:#ffb199}.touring-pesan .pos{color:#ffe08a;font-size:clamp(26px,8.4vw,48px);animation-duration:2s}" +
      "@keyframes touring-naik{0%{opacity:0;transform:translateY(16px) scale(.7)}14%{opacity:1;transform:translateY(0) scale(1.08)}24%{transform:scale(1)}72%{opacity:1}100%{opacity:0;transform:translateY(-34px)}}" +
      ".touring-bawah{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;justify-content:space-between;padding:0 max(16px,env(safe-area-inset-right,0px)) calc(18px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}.touring-laju{text-align:center;padding-bottom:4px}.touring-laju b{display:block;font-size:34px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}.touring-laju small{font:600 12.5px var(--f-body)}" +
      ".touring-tbl{pointer-events:auto;touch-action:none;width:86px;height:86px;border-radius:50%;border:0;padding:0;color:#fff8ea;font:800 15px/1.1 var(--f-display);position:relative;background:rgba(36,22,12,.55);transition:transform .1s;text-shadow:none}.touring-tbl.kecil{width:66px;height:66px;margin-bottom:6px}.touring-tbl.tekan{transform:scale(.92);background:rgba(217,87,26,.85)}.touring-tbl span{display:block;position:relative}.touring-tbl small{display:block;font:600 11px var(--f-body);opacity:.85}" +
      ".touring-gas::before{content:'';position:absolute;inset:0;border-radius:50%;background:conic-gradient(#ffb52e calc(var(--n)*1turn),rgba(255,248,234,.22) 0);-webkit-mask:radial-gradient(closest-side,transparent 83%,#000 85%);mask:radial-gradient(closest-side,transparent 83%,#000 85%)}.touring-gas.siap{background:rgba(201,82,16,.8)}" +
      ".touring-kilat{position:absolute;inset:0;background:radial-gradient(closest-side,transparent 55%,rgba(196,48,22,.6));opacity:0}@media (max-height:460px){.touring-pesan{top:24%}.touring-waktu b{font-size:34px}.touring-tbl{width:74px;height:74px}.touring-tbl.kecil{width:60px;height:60px}.touring-laju{margin-left:auto;margin-right:18px}.touring-rinci{display:grid;grid-template-columns:1fr 1fr;column-gap:22px}}@media (prefers-reduced-motion:reduce){.touring-pesan span{animation-name:touring-diam}@keyframes touring-diam{0%,80%{opacity:1}100%{opacity:0}}}";
    document.head.appendChild(gaya);
    var tk = !api.sentuh, hud = api.hud('<div class="touring-kilat"></div><div class="touring-atas"><div class="touring-skor"><small>Skor</small><b>0</b><br><span class="touring-kombo kosong"><span></span><i></i></span></div><div class="touring-waktu"><b>40</b><small>detik</small></div><div class="touring-kanan"><small></small><b></b><span class="touring-ruas"><i></i></span></div></div>' +
      '<div class="touring-pesan" aria-live="polite"></div><div class="touring-bawah"><button type="button" tabindex="-1" class="touring-tbl kecil touring-rem"><span>Rem' + (tk ? "<small>S / \u2193</small>" : "") + '</span></button><div class="touring-laju"><b>0</b><small>km/jam</small></div><button type="button" tabindex="-1" class="touring-tbl touring-gas"><span>Gas pol' + (tk ? "<small>Spasi</small>" : "") + "</span></button></div>");
    hud.classList.add("touring-hud", "sembunyi");
    var $ = function (s) { return hud.querySelector(".touring-" + s);
    }, E = { skor: $("skor b"), kombo: $("kombo"), kT: $("kombo span"), kI: $("kombo i"), w: $("waktu"), wB: $("waktu b"), pK: $("kanan small"), pB: $("kanan b"), pI: $("ruas i"), pesan: $("pesan"), laju: $("laju b"), rem: $("rem"), gas: $("gas"), kilat: $("kilat") }, lama = {};
    function tulis(k, v) { if (lama[k] !== v) { lama[k] = v; E[k].textContent = v; } }
    function kelas(k, c, v) { if (lama[k + c] !== v) { lama[k + c] = v; E[k].classList.toggle(c, v); } }
    function pesan(t, c) { var e = document.createElement("span"); e.className = c || ""; e.textContent = t; E.pesan.textContent = ""; E.pesan.appendChild(e); }
    function ribu(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "."); }

    /* ---------------- kendali: geser jempol di mana saja, papan ketik, tombol ---------------- */
    var PETA = { ArrowLeft: "kiri", a: "kiri", ArrowRight: "kanan", d: "kanan", ArrowDown: "rem", s: "rem", ArrowUp: "gas", w: "gas", " ": "gas" };
    var tekan = {}, jari = {}, jariX = {}, setir = { k: 0, d: 0, sentuh: false, awalX: 0, awalD: 0, id: null, ulang: false }; /* tekan: tombol fisik → aksi; jari: id sentuhan → aksi */
    function tahan(n) { var i; for (i in tekan) if (tekan[i] === n) return true; for (i in jari) if (jari[i] === n) return true; return false; }
    function pegang(id, x) { setir.id = id; setir.awalX = x; setir.awalD = setir.sentuh ? setir.d : Pm.d; setir.ulang = false; }
    function lepasSemua() { tekan = {}; jari = {}; jariX = {}; setir.id = null; }
    var tblJeda = api.wadah.parentNode.querySelector('[data-g="jeda"]');
    function jedaDulu() { if (!api.dijeda() && (G.st === "main" || G.st === "habis")) tblJeda.click(); }
    api.pada(window, "keydown", function (e) { var k = PETA[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!k || e.ctrlKey || e.metaKey || e.altKey || api.dijeda()) return; tekan[e.code || k] = k; if (k === "kiri" || k === "kanan") setir.sentuh = false; if (k === "gas" && !e.repeat) nitro(); });
    api.pada(window, "keyup", function (e) { var k = PETA[e.key.length === 1 ? e.key.toLowerCase() : e.key]; delete tekan[e.code || k]; });
    api.pada(window, "blur", function () { lepasSemua(); jedaDulu(); });
    api.pada(api.wadah, "pointerdown", function (e) {
      if (e.button) return; var b = e.target.closest && e.target.closest(".touring-tbl"), n = b ? (b === E.gas ? "gas" : "rem") : "setir"; jari[e.pointerId] = n; jariX[e.pointerId] = e.clientX; if (n === "gas") nitro(); if (e.cancelable) e.preventDefault();
      if (setir.id == null || n === "setir") { pegang(e.pointerId, e.clientX); if (n === "setir") { setir.sentuh = true; setir.d = setir.awalD; } }
    });
    api.pada(window, "pointermove", function (e) {
      if (jariX[e.pointerId] != null) jariX[e.pointerId] = e.clientX; if (e.pointerId !== setir.id) return; if (setir.ulang) pegang(e.pointerId, e.clientX); /* layar baru diputar: titik acuan diambil ulang */
      var dx = e.clientX - setir.awalX; if (!setir.sentuh) { if (Math.abs(dx) < 8) return; setir.sentuh = true; }
      var u = 11.5 / Math.min(api.wadah.clientWidth * .64, 310), t = setir.awalD + dx * u; setir.d = jepit(t, -5.7, 5.7); if (t !== setir.d) { setir.awalX = e.clientX; setir.awalD = setir.d; }
    });
    ["pointerup", "pointercancel"].forEach(function (n) { api.pada(window, n, function (e) { delete jari[e.pointerId]; delete jariX[e.pointerId]; if (e.pointerId !== setir.id) return;
      setir.id = null; for (var i in jari) if (jari[i] === "setir") pegang(+i, jariX[i]); }); }); /* jempol lain yang masih menempel meneruskan setir */

    /* ---------------- suara mesin dan angin ---------------- */
    var suara = null;
    function siapkanSuara() {
      var c = api.bunyi.konteks(); if (!c || suara) return;
      var g = c.createGain(), f = c.createBiquadFilter(), o1 = c.createOscillator(), o2 = c.createOscillator(), lf = c.createOscillator(), lg = c.createGain(), gd = c.createGain(), n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate, c.sampleRate), x = b.getChannelData(0), fa = c.createBiquadFilter(), ga = c.createGain();
      for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; fa.type = "bandpass"; fa.frequency.value = 700; fa.Q.value = .5; ga.gain.value = 0; g.gain.value = 0; f.type = "lowpass";
      f.frequency.value = 500; f.Q.value = 2; o1.type = "sawtooth"; o2.type = "square"; gd.gain.value = .7; lg.gain.value = .3; lf.type = "triangle";
      lf.connect(lg); lg.connect(gd.gain); o1.connect(gd); o2.connect(gd); gd.connect(f); f.connect(g); g.connect(api.bunyi.keluar()); n.connect(fa); fa.connect(ga); ga.connect(api.bunyi.keluar());
      [o1, o2, lf, n].forEach(function (o) { o.start(); });
      suara = { c: c, g: g, ga: ga, fa: fa, f: f, o1: o1, o2: o2, lf: lf, src: [o1, o2, lf, n], semua: [o1, o2, lf, n, lg, gd, f, g, fa, ga] };
    }
    function bunyikan(mati) {
      if (!suara) return; var S = suara, t = S.c.currentTime, v = Pm.v, bts = [0, 9, 17, 26, 60], i = 0, r; while (i < 3 && v > bts[i + 1]) i++; r = (v - bts[i]) / (i === 3 ? 22 : bts[i + 1] - bts[i]);
      var hz = 46 + 52 * jepit(.25 * i + r * .75, 0, 1.5) + (Pm.nT > 0 ? 16 : 0) + (Pm.l > .1 ? 14 : 0), a = function (p, x, k) { p.setTargetAtTime(x, t, k || .05); };
      a(S.o1.frequency, hz * 1.5); a(S.o2.frequency, hz * .75); a(S.lf.frequency, hz * .37); a(S.f.frequency, 320 + hz * 7 + (Pm.nT > 0 ? 500 : 0)); a(S.g.gain, mati ? 0 : .085 + v * .0011, mati ? .03 : .08);
      a(S.ga.gain, mati ? 0 : Math.pow(jepit(v / 46, 0, 1), 2) * .16, .08); a(S.fa.frequency, 400 + v * 26);
    }
    api.onJeda(function () { bunyikan(true); lepasSemua(); }); api.onLanjut(function () { akhirT = um.f = 0; });
    function klakson(b) { api.bunyi.nada(b ? 185 : 370, .55, "sawtooth", .11); api.bunyi.nada(b ? 233 : 466, .55, "sawtooth", .09); }

    /* ---------------- aturan main ---------------- */
    var rn = acak(Date.now() & 0xffffff), kamera = { x: 0, g: 0, r: 0, o: 1 }, akhirT = 0;
    function mulaiBaru(st) {
      G = { st: st, t: 0, waktu: 45, poin: 0, rantai: 0, rT: 0, kues: 0, mepet: 0, tabrak: 0, pos: 0, gen: 92, sp: [3, 2.5], benda: [], mobil: [], butir: [], rk: api.ambil("jarak", 0), sudah: false, sisa: 0 };
      Pm = { s: S0, d: -2.4, v: 0, vd: 0, l: 0, vl: 0, n: .35, nT: 0, oleng: 0, kebal: 0, licin: 0, geser: 0, gT: 0, m: 0, sorak: 0, td: -2.4, tb: 0 };
      setir.sentuh = false; setir.d = -2.4; pusat = -99; pasangPos(0); G.mobil.push({ n: "sawitT", arah: 1, s: 150, d: -2.4, v: 9, v0: 9 }, { n: "mobil", arah: -1, s: 330, d: 2.4, v: 14, v0: 14, w: W(KELIR[3]) });
      pita.visible = G.rk > 150; if (pita.visible) { dirikan(pita, S0 + G.rk); papanRk.tulis("Rekormu " + ribu(G.rk) + " m"); }
    }
    var kali = function () { return Math.min(8, 1 + Math.floor(G.rantai / 5)); };
    function tambahRantai(n) { var a = kali(); G.rantai += n; G.rT = 5; if (kali() > a) api.bunyi.main("combo"); }
    function nitro() { if (G.st === "main" && !api.dijeda() && Pm.n > .12 && Pm.nT <= 0) { Pm.nT = .9; Pm.sorak = 1; api.bunyi.derau(.5, .35, 1800); api.bunyi.nada(160, .5, "sawtooth", .1, 0, 420); api.getar(20); } }
    var RINTANG = [["cone", "sapi", "lubang"], ["sapi", "lubang", "genang", "lompatan"], ["lubang", "genang", "genang", "sapi"], ["lubang", "lompatan", "cone", "lompatan"], ["sapi", "cone", "lompatan"], ["lubang", "cone", "genang"], ["genang", "genang", "sapi", "lompatan"]];
    function isiJalan() {
      while (G.gen < Pm.s + 340) {
        var s = G.gen, su = jepit(s / 6000, 0, 1), q = campur(s), n = 5 + (rn() * 4 | 0), L = [-3.6, -2.2, 0, 2.2, 3.6], d1 = s < 120 ? -2.4 : L[rn() * 5 | 0], d2 = s < 120 ? -2.4 : L[rn() * 5 | 0], i, ps = Math.abs((s - S0 + 350) % RUAS - 350) < 45, br = jembatan(s) + jembatan(s + 40) > 0, B = G.benda;
        var j = !ps && s > 150 && rn() < .6 + su * .35 ? (br ? "cone" : RINTANG[q.t > .5 ? q.b : q.a][rn() * RINTANG[q.a].length | 0] || "lubang") : "", k = d1 + d2 > .1 || (d1 + d2 > -.1 && rn() < .5) ? -1 : 1, o = s + 14 + rn() * 16;
        if (j === "lompatan") { B.push({ j: j, s: o, d: k * 2.5 }); for (i = 0; i < 6; i++) B.push({ j: "kues", s: o + 9 + i * 5, d: k * 2.5, y: 1.9 * Math.sin((i + .8) / 6.6 * Math.PI) }); }
        else {
          if (rn() < .85) for (i = 0; i < n; i++) B.push({ j: "kues", s: s + i * 6.4, d: lerp(d1, d2, halus(0, n - 1, i)), y: 0 });
          var jauh = function (s2, d) { var r = lerp(d1, d2, halus(0, n - 1, (s2 - s) / 6.4)); return Math.abs(d - r) < 1.7 ? r + k * 1.7 : d; }, ck = rn() < .45 ? 2.4 : 4.9; /* rintangan menjauhi jejak kuesioner; garis tengah juga tidak selalu aman */
          if (j === "cone") for (i = 0; i < 5; i++) B.push({ j: j, s: o + i * 2.6, d: jauh(o + i * 2.6, k * (ck - i * .62)), vx: 0, y: 0 }); else if (j === "sapi") B.push({ j: j, s: o + 12, d: k * 8, a: -k, v: 1.2 + rn() * .5 }); else if (j) for (i = 0; i < 1 + rn() * 2.4; i++) B.push({ j: j, s: o + i * 8, d: jauh(o + i * 8, k * rn() * 4.4), u: .85 + rn() * .4 });
        }
        G.gen += 50 + rn() * 26 - 14 * su;
      }
    }
    function munculKendaraan(dt) {
      var su = jepit((Pm.s - 150) / 6000, 0, 1), i, q = campur(Pm.s + 320), b = q.t > .5 ? q.b : q.a;
      for (i = 0; i < 2; i++) if ((G.sp[i] -= dt) < 0) {
        G.sp[i] = i ? lerp(3.8, 1.7, su) + rn() * 1.8 : lerp(5.6, 3, su) + rn() * 2;
        var ar = i ? -1 : 1, n = rn() < .5 ? (b === 1 ? "sawitT" : b === 3 ? "dump" : i ? "mobil" : "sawitT") : ["dump", "sawitT", "mobil", "angkot"][rn() * 4 | 0], s = Pm.s + 345, v = KEND[n].v * (.9 + rn() * .25) + (i ? 2 : 0);
        if (!G.mobil.some(function (k) { return k.arah === ar && Math.abs(k.s - s) < 26;
        }) && G.mobil.length < 14) G.mobil.push({ n: n, arah: ar, s: s, d: -ar * (rn() < .2 + su * .25 ? 1.95 - rn() * .6 : 2.2 + rn() * .5), v: v, v0: v, w: n === "mobil" ? W(KELIR[rn() * 6 | 0]) : n === "angkot" ? W(rn() < .5 ? "#3f9a62" : "#2f7fa8") : W("#ffffff").multiplyScalar(.85 + rn() * .15) });
      }
    }
    function butir(j, p, v, o) { if (G.butir.length < 130) G.butir.push(Object.assign({ j: j, p: p, v: v, u: 0, m: .7, r: .2, g: 0, w: null, x: rn() * 6, y: rn() * 6 }, o)); }
    function hambur(n, w, y) { for (var i = 0; i < n; i++) butir("kertas", titik(Pm.s, Pm.d, y || 1.3), V(rn() * 9 - 4.5, 3 + rn() * 5, -Pm.v * .35 * Math.cos(_j.h) + rn() * 6 - 3), { m: 1.5 + rn(), g: 7, r: 1, w: w ? W(w[i % w.length]) : null });
    }
    function celaka(o, x) { /* o: rem = sisa laju, t = detik hilang, q = teks */
      Pm.v *= o.rem; Pm.oleng = o.o; Pm.kebal = o.o + .5; Pm.nT = 0; if (G.st === "main") G.waktu = Math.max(.1, G.waktu - (o.t || 0)); G.rantai = o.t ? 0 : Math.floor(G.rantai / 2);
      if (o.t) { G.tabrak++; hambur(16); if (x != null) { Pm.geser = Pm.d >= x ? 1 : -1; Pm.gT = .5; } }
      kamera.g = o.g; api.bunyi.main(o.t ? "tabrak" : "ketuk"); api.getar(o.t ? 120 : 40); pesan(o.q, "buruk"); if (!tenang && o.t && E.kilat.animate) E.kilat.animate([{ opacity: 1 }, { opacity: 0 }], 450);
    }
    function dapat(p, t) { p = p * kali(); G.poin += p; if (t) pesan(t + " +" + p); return p; }
    function langkah(dt) {
      var j = jalan(Pm.s, _j), h = j.h, kk = j.k, m = j.m, main = G.st === "main", i, x, sL = Pm.s, s0; G.t += dt;
      if (main) { G.waktu -= dt; if (G.waktu <= 0) { G.waktu = 0; G.st = "habis"; G.sisa = 3.4; Pm.nT = 0; pesan("Waktu habis!", "buruk"); api.bunyi.main("kalah");
        } else if (G.waktu < 9 && Math.ceil(G.waktu) !== Math.ceil(G.waktu + dt)) api.bunyi.nada(880, .07, "square", .07); }
      else { G.sisa -= dt; if (G.sisa <= 0 || Pm.v < 2) return selesai(); }
      /* laju */
      var dasar = laju(Pm.s) * (1 - jepit(m, -.25, .25) * .55), pol = Pm.nT > 0, rem = main && tahan("rem"), br = jembatan(Pm.s) > 0, luar = Math.abs(Pm.d) > 5.35 && !br;
      if (pol) { Pm.n -= dt * .27; Pm.nT -= dt; if (tahan("gas") && Pm.n > 0) Pm.nT = Math.max(Pm.nT, .12); if (Pm.n <= 0) { Pm.n = 0; Pm.nT = 0; } }
      var tv = !main ? 0 : dasar * (pol ? 1.42 : 1) * (rem ? .4 : 1) * (luar ? .62 : 1); Pm.v += jepit(tv - Pm.v, -dt * (!main ? 7 : rem ? 26 : luar ? 20 : 9), dt * (pol ? 24 : Pm.v < 14 ? 15 : 7.5));
      if (main) Pm.v = Math.max(Pm.v, 3 * jepit(G.t * 3, 0, 1));
      /* setir: jempol menentukan posisi, papan ketik menentukan arah; tikungan menarik motor ke luar */
      var kd = (tahan("kanan") ? 1 : 0) - (tahan("kiri") ? 1 : 0), ma = 5.5 + Pm.v * .17, tj; setir.k += (kd - setir.k) * Math.min(1, dt * 9);
      if (setir.sentuh && !kd) tj = jepit((setir.d - Pm.d) * 7.5, -ma, ma); else { tj = setir.k * ma; setir.d = Pm.d; }
      if (kd || setir.sentuh && Math.abs(setir.d - Pm.td) > .25) { Pm.td = setir.d; Pm.tb = G.t; } /* kapan terakhir benar-benar menyetir */
      if (Pm.gT > 0) { Pm.gT -= dt; tj = Pm.geser * 7; setir.d = Pm.d; setir.awalD = Pm.d; }
      Pm.vd += (tj - Pm.vd) * (1 - Math.exp(-dt * (Pm.licin > 0 ? 2.2 : Pm.l > .15 ? 3 : 10))); var tarik = -kk * Pm.v * Pm.v * .25 * (Pm.l > 0 ? 0 : 1);
      Pm.d += (Pm.vd + tarik) * dt; s0 = br ? 5.55 : 7; if (Math.abs(Pm.d) > s0) { Pm.d = jepit(Pm.d, -s0, s0); Pm.vd = 0; }
      Pm.m += (jepit((Pm.vd * .055 + kk * Pm.v * Pm.v * .045), -.72, .72) - Pm.m) * Math.min(1, dt * 11); ["oleng", "kebal", "licin", "sorak"].forEach(function (n) { Pm[n] = Math.max(0, Pm[n] - dt); });
      Pm.s += Pm.v * dt * (1 + kk * Pm.d * .6); if (Pm.l > 0 || Pm.vl > 0) { Pm.l += Pm.vl * dt; Pm.vl -= 13 * dt; if (Pm.l <= 0) { Pm.l = 0; Pm.vl = 0; kamera.g = .25; api.bunyi.main("ketuk"); for (i = 0; i < 8; i++) debu(1.4);
        } }
      G.poin += Pm.s - sL; if (G.rT > 0 && (G.rT -= dt) <= 0) G.rantai = 0;
      /* pos dan rekor */
      if (Pm.s >= gapura.s && sL < gapura.s) {
        if (gapura.i) { x = bonus(gapura.i); if (G.st === "habis") G.st = "main"; G.waktu += x; G.pos = gapura.i; G.poin += 300; Pm.n = Math.min(1, Pm.n + .2); pesan(namaPos(gapura.i) + "!\n+" + x + " detik", "pos");
          api.bunyi.main("menang"); hambur(26, ["#f3b428", "#c8372b", "#0f8f88", "#fffaf0"], 3.4); } else pesan("Gas!", "pos");
      } if (Pm.s > gapura.s + 14) pasangPos(gapura.i + 1);
      if (!G.sudah && G.rk > 150 && Pm.s - S0 > G.rk) { G.sudah = true; pesan("Rekor baru!", "pos"); api.bunyi.main("combo"); hambur(20, ["#f3b428", "#fffaf0"], 3); }
      isiJalan(); munculKendaraan(dt);
      /* kendaraan lain */
      for (i = G.mobil.length - 1; i >= 0; i--) {
        var k = G.mobil[i], K1 = KEND[k.n], dsL = k.s - sL, tk = k.v0; G.mobil.forEach(function (o) { var z = (o.s - k.s) * k.arah; if (o !== k && o.arah === k.arah && z > 0 && z < 15) tk = Math.min(tk, o.v * .92); });
        G.benda.forEach(function (o) { var z = (o.s - k.s) * k.arah; if (o.j === "sapi" && z > 0 && z < 24 && Math.abs(o.d) < 5.5) tk = 0; });
        if (k.arah > 0 && dsL < 0 && dsL > -K1.p - 14 && Math.abs(k.d - Pm.d) < K1.l + .7) tk = Math.min(tk, Pm.v * .85); /* dari belakang: mengerem, bukan menyeruduk */
        k.v += (tk - k.v) * Math.min(1, dt * 2.4); k.s += k.v * k.arah * dt; var ds = k.s - Pm.s, dd = Math.abs(k.d - Pm.d);
        if (k.arah < 0 && !k.kl && ds > 0 && ds < 62 && dd < 1.8) { k.kl = 1; klakson(k.n === "dump" || k.n === "sawitT"); }
        if (Math.abs(ds) < K1.p + .85 && dd < K1.l + .3 && Pm.l < 1.7) { if (!Pm.kebal) { k.ms = 1; celaka({ rem: k.arah < 0 ? .3 : .45, t: 3, o: 1.2, g: 1, q: "Nabrak! \u22123 dtk" }, k.d); if (k.arah < 0) klakson(1);
          } if (k.arah > 0 && ds > 0) Pm.v = Math.min(Pm.v, k.v * .9); }
        if (dsL > 0 && ds <= 0 && main) { if (!k.ms && !k.lw && !Pm.kebal && dd < K1.l + 1.2 && G.t - Pm.tb < 3) { /* diam di garis tengah tidak dihitung menyalip */ k.lw = 1; G.mepet++; tambahRantai(2); Pm.n = Math.min(1, Pm.n + .13); dapat(25, "Mepet!"); api.bunyi.derau(.35, .4, 2400); api.bunyi.main("loncat");
            api.getar(25); } else if (dd < 5) api.bunyi.derau(.3, .16, 900); }
        if (ds < -30 || ds > 420) G.mobil.splice(i, 1);
      }
      /* barang di jalan */
      for (i = G.benda.length - 1; i >= 0; i--) {
        var o = G.benda[i], a = o.s - Pm.s, b = Math.abs(o.d - Pm.d), kena = a < 1 && o.s - sL > -1; if (a < -16) { G.benda.splice(i, 1); continue; }
        if (o.j === "kues") { if (!o.ok && kena && b < 1.15 && Math.abs(o.y - Pm.l) < 1.5) { o.ok = 1; G.kues++; tambahRantai(1); Pm.n = Math.min(1, Pm.n + .038); G.poin += 10 * kali();
            var no = [523, 587, 659, 784, 880, 1047, 1175, 1319][Math.min(7, G.rantai % 8)]; api.bunyi.nada(no, .1, "triangle", .2); api.bunyi.nada(no * 1.5, .12, "sine", .12, .05);
            for (var z = 0; z < 5; z++) butir("sinar", titik(o.s, o.d, 1 + o.y), V(rn() * 6 - 3, rn() * 4, rn() * 6 - 3 - Pm.v * .5 * Math.cos(h)), { m: .4, r: .5, w: W("#ffc861") }); G.benda.splice(i, 1); } continue; }
        if (o.j === "sapi") { if (a < 85 && Math.abs(o.d) < 8.5) { if (!o.mu) { o.mu = 1; api.bunyi.nada(165, .9, "sawtooth", .07, .1, 118); } o.d += o.a * o.v * dt; o.f = (o.f || 0) + dt * 7;
          } if (Math.abs(a) < .85 && b < 1.1 && Pm.l < 1.2 && !Pm.kebal) celaka({ rem: .3, t: 3, o: 1.2, g: 1, q: "Permisi, Pak Sapi! \u22123 dtk" }, o.d); continue; }
        if (o.vy != null) { o.vy -= 16 * dt; o.y += o.vy * dt; o.s += o.vs * dt; o.d += o.vx * dt; o.p += dt * 9; if (o.y < 0) { o.y = 0; o.vy *= -.4; o.vx *= .6; o.vs *= .6; } continue; }
        if (!kena || o.ok || Pm.l > .5) continue;
        if (o.j === "cone" && b < .6) { o.ok = 1; o.vy = 5 + rn() * 3; o.vs = Pm.v * .8; o.vx = (o.d - Pm.d) * 8 + rn() * 2 - 1; o.p = 0; if (!Pm.kebal) celaka({ rem: .8, o: .5, g: .4, q: "Kena cone!" }); }
        else if (o.j === "lubang" && b < .85 * o.u && !Pm.kebal) { o.ok = 1; celaka({ rem: .66, o: .8, g: .7, q: "Kena lubang!" }); }
        else if (o.j === "genang" && b < 1.35 * o.u) { o.ok = 1; Pm.licin = .7; api.bunyi.derau(.4, .4, 1500);
          for (z = 0; z < 16; z++) butir("asap", titik(Pm.s, Pm.d + (z % 2 ? .4 : -.4), .1), V((z % 2 ? 1 : -1) * (2 + rn() * 3), 2.5 + rn() * 3, rn() * 3 - 1.5 - Pm.v * .6 * Math.cos(h)), { m: .6, r: .13, g: 11, w: W("#cfe6ea") });
        }
        else if (o.j === "lompatan" && b < 1.5 && a < .6) { o.ok = 1; Pm.vl = 4.2 + Pm.v * .1; Pm.l = .05; tambahRantai(2); dapat(30, "Terbang!"); api.bunyi.main("loncat"); }
      }
      /* debu dan asap */
      Pm.db = (Pm.db || 0) - dt; if (Pm.db < 0 && Pm.v > 3 && !Pm.l) { var tn = campur(Pm.s); tn = lerp(BABAK[tn.a].tn, BABAK[tn.b].tn, tn.t); Pm.db = pol ? .02 : luar || tn > .5 ? .035 : .13; if (luar || tn > .5) debu(1);
        if (pol && rn() < .5) butir("sinar", titik(Pm.s - .4, Pm.d + .22, .5), V(rn() * 2 - 1 + Math.sin(h) * Pm.v * .8, rn() * 1.4, rn() * 2 - 1 - Math.cos(h) * Pm.v * .8), { m: .3, r: .4, w: W(rn() < .5 ? "#ff8a24" : "#ffd36b", 1.6) }); else if (!pol && !luar) butir("asap", titik(Pm.s - .95, Pm.d + .22, .52), V(rn() * .6 - .3, .7, rn() * .6 - .3), { m: .55, r: .1, w: W("#cfcfca") });
      }
    }
    function debu(k) { var q = campur(Pm.s), w = BABAK[q.t > .5 ? q.b : q.a].w.tanah[0];
      butir("asap", titik(Pm.s - .7, Pm.d + rn() * .4 - .2, .12), V(rn() * 2 - 1, .8 + rn() * 1.4, rn() * 2 - 1), { m: .7 + rn() * .4, r: .28 * k, w: w }); }

    /* ---------------- menggambar satu bingkai ---------------- */
    function suasana(s) {
      var x = s - S0, i = Math.max(0, Math.floor((x + RUAS / 2) / RUAS)), t = i ? halus(-150, 150, x - i * RUAS) : 1, a = BABAK[(i + 6) % 7], b = BABAK[i % 7], w = function (u, k) { u.copy(a.w[k]).lerp(b.w[k], t);
      }, n = function (k) { return lerp(a[k], b[k], t); };
      w(U.uA.value, "a"); w(U.uB.value, "b"); w(U.uK1.value, "k1"); w(U.uK2.value, "k2"); w(U.uBk.value, "bk"); w(U.uAir.value, "air"); w(U.uMt.value, "sc"); U.uKd.value = n("kd"); U.uTg.value = n("tg"); U.uAw.value = n("aw");
      U.uNy.value = n("ny"); U.uBt.value = n("bt"); U.uMt.value.multiplyScalar(lerp(1, .55, U.uBt.value));
      var el = n("el") * .01745, az = n("az") * .01745, e2 = Math.max(el, .3); U.uS.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
      w(surya.color, "sc"); surya.intensity = n("si"); w(langitL.color, "hs"); w(langitL.groundColor, "hb"); langitL.intensity = n("hi"); surya.target.position.copy(titik(s + 24, 0, 0));
      surya.position.set(Math.sin(az) * Math.cos(e2), Math.sin(e2), -Math.cos(az) * Math.cos(e2)).multiplyScalar(95).add(surya.target.position);
    }
    var PUTIH = W("#ffffff"), W_KUES = W("#ffb84a", .3), W_API = [W("#8fc4ff", .5), W("#ffb347", .5), W("#ff6a14", .5), W("#ff6a14", .5)], W_DPN = W("#ffe2a8"), W_BLK = W("#ff3a1c"), W_REM = W("#ff4020"), W_LMP = W("#ffe6bd"), KAKI = [[-1, -1], [1, -1], [-1, 1], [1, 1]], _k = V(), _c = new T.Color();
    var redup = function (w, k) { return _c.copy(w).multiplyScalar(k); };
    function gambar(dt, t) {
      var j = jalan(Pm.s, _j), h = j.h, i, x, w, main = G.st !== "awal", goy = tenang ? 0 : 1, uj = Math.sin(G.t * 19) * Pm.oleng * .34, malam; U.uT.value = t; pakai = null; perbaruiDunia(); pakai = _m2; suasana(Pm.s);
      malam = halus(.8, 2.2, U.uNy.value); U.uPj.value = malam; jalan(Pm.s, j);
      /* motor */
      var bk = jepit(j.k * 5.5, -.1, .1), pm = titik(Pm.s, Pm.d, 0); pm.y += -Pm.d * bk + Pm.l + .02; motor.position.copy(pm);
      motor.rotation.set(Math.atan(j.m) + (Pm.sorak > 0 ? Math.sin(Pm.sorak * Math.PI) * .16 : 0) + jepit(Pm.vl * .035, -.2, .2), -h - Math.atan2(Pm.vd * .8, Pm.v + 6) - uj * .4, 0); miring.rotation.z = -Pm.m - uj - bk * .5;
      var ge = Math.sin(t * 34) * .004 * (1 + Pm.v * .02), pu = Math.sin(Pm.s * .55) * jepit(Pm.v / 30, 0, 1); bag.rodaB.rotation.x = bag.rodaD.rotation.x = -Pm.s / .31; bag.stang.rotation.y = -Pm.vd * .035 - uj * .8;
      bag.rangka.position.y = ge; bag.badan.rotation.set(-jepit(Pm.v / 46, 0, 1) * .16 + (Pm.nT > 0 ? -.12 : 0), 0, -Pm.m * .22); bag.badan.position.y = .86 + pu * .012;
      _a.set(0, .64, -.22).applyEuler(bag.badan.rotation).add(bag.badan.position); bag.kepala.position.copy(_a); bag.kepala.rotation.set(.05 - pu * .02, -Pm.vd * .03 + (main ? 0 : Math.sin(t * .7) * .4), Pm.m * .45);
      _a.set(0, .34, -.1).applyEuler(bag.badan.rotation).add(bag.badan.position); bag.ransel.position.copy(_a); bag.ransel.position.y += Math.abs(pu) * .035 + Math.max(0, Pm.vl) * .01;
      bag.ransel.rotation.set(bag.badan.rotation.x + pu * .05, 0, bag.badan.rotation.z + Math.cos(Pm.s * .28) * .05 * jepit(Pm.v / 30, 0, 1) + uj * .5);
      motor.visible = tenang || !(Pm.kebal && Pm.oleng <= 0 && Math.sin(t * 40) > .3);
      /* kamera */
      var lebar = K.aspect > .85, kj = lebar ? 5 : 4.9;
      if (kameraUji) kameraUji(K, pm, h, t);
      else if (!main || G.st === "selesai") { kamera.o = G.st === "awal" ? 1 : kamera.o + (1 - kamera.o) * Math.min(1, dt * 1.5); x = (Math.PI - .75 + Math.sin(t * .22) * .5) * kamera.o; /* memutar ke depan motor, tidak menembusnya */
        i = Pm.s - Math.cos(x) * 4.3; w = tinggi(i, Pm.d - Math.sin(x) * 4.3, jalan(i, _j)) + .9; x += h; _a.set(pm.x - Math.sin(x) * 4.3, Math.max(pm.y + 1.5, w), pm.z + Math.cos(x) * 4.3); K.position.lerp(_a, G.st === "awal" ? 1 : Math.min(1, dt * 6));
        K.lookAt(pm.x, pm.y + (lebar ? .9 : -.55), pm.z); K.fov += ((lebar ? 46 : 62) - K.fov) * Math.min(1, dt * 3); if (lebar) K.rotateY(G.st === "awal" ? -.42 : 0); K.updateProjectionMatrix(); kamera.x = Pm.d; }
      else {
        kamera.o = 0; x = Math.max(.6, kj * Math.tan(K.fov * .00873) * K.aspect - 1.1); kamera.x = jepit(kamera.x + (Pm.d * .8 - kamera.x) * Math.min(1, dt * 6), Pm.d - x, Pm.d + x); /* motor selalu di dalam layar, juga saat terpental */ kamera.r += (Pm.m * (tenang ? .05 : .2) - kamera.r) * Math.min(1, dt * 5); kamera.g = Math.max(0, kamera.g - dt * 1.9); x = kamera.g * kamera.g * .35 * goy;
        var c1 = titik(Pm.s - kj, kamera.x, 0); c1.y = Math.max(c1.y - kamera.x * bk, jalan(Pm.s, _j).y - .7) + 2.2 + Pm.l * .5; c1.x += Math.sin(t * 61) * x; c1.y += Math.sin(t * 53) * x;
        var tj = titik(Pm.s + 13, kamera.x * .55 + Pm.d * .1, 1.05); K.position.lerp(c1, G.t < 1.2 && K.position.distanceTo(c1) < 14 ? Math.min(1, dt * 5) : 1); K.lookAt(tj); K.rotateZ(-kamera.r);
        x = (lebar ? 56 : 72) + jepit(Pm.v - 20, 0, 24) * .35 + (Pm.nT > 0 ? 9 * goy : 0); K.fov += (x - K.fov) * Math.min(1, dt * 4); K.updateProjectionMatrix();
      }
      K.updateMatrixWorld(); air.position.set(K.position.x, 0, K.position.z);
      U.uSv.value.copy(U.uS.value).transformDirection(K.matrixWorldInverse); motor.updateMatrixWorld(true); U.uLp.value.set(0, .97, -.55).applyMatrix4(motor.matrixWorld).applyMatrix4(K.matrixWorldInverse);
      U.uLd.value.set(-Pm.vd * .012, -.06, -1).normalize().transformDirection(motor.matrixWorld).transformDirection(K.matrixWorldInverse); U.uLk.value.copy(W_LMP).multiplyScalar(malam * 4.6);
      /* barang bergerak */
      kosong(GERAK);
      G.benda.forEach(function (o) {
        if (o.s < Pm.s - 12) return; var dy = o.y || 0, jj = jalan(o.s, _j), m = Math.atan(jj.m);
        if (o.j === "kues") { taruh("kues", letak(o.s, o.d, .95 + dy + Math.sin(t * 3 + o.s) * .1, 1, t * 2.4 + o.s * .3)); if (o.s - Pm.s < 90) taruh("sinar", letak(o.s, o.d, 1 + dy, 2.3), W_KUES); }
        else if (o.j === "sapi") { var ry = o.a > 0 ? -Math.PI / 2 : Math.PI / 2, f = o.f || 0; taruh("sapi", letak(o.s, o.d, Math.abs(Math.sin(f)) * .05, 1, ry));
          KAKI.forEach(function (q, n) { x = letak(o.s, o.d, 0, 1, ry);
            x.multiply(_m.compose(_p.set(q[0] * .22, .78, q[1] * .52), _q.setFromEuler(_e.set(Math.sin(f + (n % 3 ? Math.PI : 0)) * .45, 0, 0)), _s.set(1, 1, 1))); taruh("kakiSapi", x); });
          taruh("bayang", letak(o.s, o.d, .03, _k.set(2.6, 1, 1.5)), PUTIH); }
        else if (o.j === "cone") taruh("cone", letak(o.s, o.d, dy, 1, 0, o.p || 0, (o.p || 0) * .7)); else if (o.j === "lompatan") { taruh(o.j, letak(o.s, o.d, 0, 1, 0, m));
        } else taruh(o.j, letak(o.s, o.d, .035, o.u, o.s, m * Math.cos(o.s)));
      });
      G.mobil.forEach(function (k) {
        if (k.s < Pm.s - 25) return; var jj = jalan(k.s, _j), m = Math.atan(jj.m), z = KEND[k.n], y = k.arah < 0 ? Math.PI : 0; taruh(k.n, letak(k.s, k.d, Math.sin(t * 17 + k.v0) * .012, 1, y, m * k.arah), k.w);
        taruh("bayang", letak(k.s, k.d, .04, _k.set(z.l * 3, 1, z.p * 2.5), 0, m), PUTIH);
        if (U.uNy.value > .5) [-1, 1].forEach(function (q) { var dpn = k.arah < 0;
          taruh("sinar", letak(k.s - z.p, k.d + q * z.l * .7, dpn ? .85 : .95, dpn ? 2.6 : 1.1), dpn ? redup(W_DPN, .25 + malam * .8) : redup(W_BLK, .3 + malam * .5)); });
      });
      for (i = -1; i < 3; i++) { x = (t * 5 + i * 170) % 680; s0i = Math.floor(Pm.s / 680) * 680 + x; if (s0i < Pm.s - 40) s0i += 680; w = campur(s0i);
        if ((w.a === 0 || w.a === 5 || w.a === 6 || w.a === 4) && !w.t && !(jembatan(s0i + 40) + jembatan(s0i - 40)) && s0i - Pm.s < 400) taruh("perahuJ", letak(s0i, -46 - (i + 1) * 14, 0, 1.25, i % 2 ? 0 : Math.PI, Math.sin(t * 1.6 + i) * .03, Math.sin(t + i) * .05));
      } C.perahuJ.count && (function (a, n) { for (var i = 0; i < n; i++) a[i * 16 + 13] = -.1 + Math.sin(t * 1.4 + i) * .06; })(C.perahuJ.instanceMatrix.array, C.perahuJ.count);
      if (malam < .1) for (i = 0; i < 9; i++) { x = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
        _a.set(Math.sin(t * .13) * 26 + x * 3.4, 34 + Math.sin(t * .4 + i) * .8, -105 - Math.sin(t * .09) * 30 + Math.abs(x) * 3).applyAxisAngle(_b.set(0, 1, 0), -h * .6);
        taruh("burung", _m.compose(_a.add(pm), _q.setFromEuler(_e.set(0, -Math.cos(t * .13) * .9, 0)), _s.setScalar(.9))); }
      for (i = G.butir.length - 1; i >= 0; i--) { var b = G.butir[i]; b.u += dt; if (b.u > b.m) { G.butir.splice(i, 1); continue; } b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); x = b.u / b.m;
        w = b.j === "kertas" ? b.r * (1 - x * x) : b.j === "sinar" ? b.r * (1 - x) : b.r * (b.g ? 1 - x : (.5 + x * 2.2) * (1 - x * x));
        taruh(b.j, _m.compose(b.p, _q.setFromEuler(_e.set(b.x + t * (b.j === "kertas" ? 7 : 1), b.y + t * 4, 0)), _s.setScalar(Math.max(.001, w))), b.w); }
      if (main && !tenang && Pm.nT > 0) for (i = 0; i < 22; i++) { x = cacah(i, 3) * 60; x = Pm.s - 4 + ((x - Pm.s * .55) % 60 + 60) % 60; w = 2.4 + cacah(i, 9) * 4;
        taruh("garis", letak(x, Pm.d + (i % 2 ? w : -w), .3 + cacah(i, 5) * 2.6, _k.set(.6, .6, .8), 0, Math.atan(j.m))); }
      jalan(Pm.s, j); taruh("bayang", letak(Pm.s, Pm.d, .045, _k.set(1.15, 1, 2.5), 0, Math.atan(j.m)), redup(PUTIH, 1 / (1 + Pm.l))); x = tahan("rem") && G.st === "main";
      _a.set(0, .92, 1.3).applyMatrix4(miring.matrixWorld); taruh("sinar", _m.makeScale(x ? 1.7 : .7, x ? 1.7 : .7, 1).setPosition(_a), redup(W_REM, motor.visible ? (x ? 1 : .07) + malam * .24 : 0));
      if (Pm.nT > 0) for (i = 0; i < 4; i++) { _a.set(.225, .53, .95 + i * .17).applyMatrix4(miring.matrixWorld); x = motor.visible ? (.74 - i * .13) * (.8 + Math.sin(t * 70 + i * 2) * .22) : 0;
        taruh("sinar", _m.makeScale(x, x, 1).setPosition(_a), W_API[i]); }
      kirim(GERAK);
      /* papan angka */
      if (main) {
        tulis("skor", ribu(G.poin)); tulis("wB", String(Math.ceil(G.waktu))); kelas("w", "gawat", G.waktu < 9 && G.st === "main"); tulis("laju", String(Math.round(Pm.v * 3.6))); x = gapura.s - Pm.s;
        if (gapura.i) { tulis("pK", ribu(Math.max(0, x)) + " m lagi"); tulis("pB", namaPos(gapura.i)); E.pI.style.transform = "scaleX(" + jepit(1 - x / RUAS, 0, 1).toFixed(3) + ")"; } else { tulis("pK", "Mulai dari");
          tulis("pB", POS[0]); }
        kelas("kombo", "kosong", G.rantai < 1); tulis("kT", kali() > 1 ? "Combo x" + kali() : "Combo " + G.rantai + "/5"); E.kI.style.transform = "scaleX(" + (G.rT / 5).toFixed(3) + ")";
        E.gas.style.setProperty("--n", Pm.n.toFixed(3)); kelas("gas", "siap", Pm.n > .3); kelas("gas", "tekan", Pm.nT > 0); kelas("rem", "tekan", tahan("rem"));
      }
      R.info.reset(); R.render(A, K);
    }
    var s0i = 0, kameraUji = null;

    /* ---------------- mutu otomatis: dpr dan bayangan turun bila perangkat berat ---------------- */
    /* um: n/t jumlah & lama bingkai, f bingkai yang diabaikan (kompilasi shader), a rata-rata sebelum diturunkan, asal mutu saat itu, baik = jendela lancar berturut-turut, naik = sedang mencoba naik, coba = gagal naik */
    var mutu = 0, kunciMutu = false, um = { n: 0, t: 0, f: 0, a: 0, asal: 0, baik: 0, naik: false, coba: 0 };
    function aturMutu(n) { mutu = n; var u = api.ukuran(); R.setPixelRatio(Math.min(u.dpr, 1.5) * [1, .8, .7, .55][n]); surya.castShadow = n < 2; U.uHa.value = n < 3 ? 1 : 0;
      R.setSize(u.w, u.h, false); um.n = um.t = um.f = 0; }
    function nilaiMutu(i) { /* i = rata-rata ms per bingkai selama 2 detik */
      if (i > 28 && mutu < 3) { if (!um.a) { um.a = i; um.asal = mutu; } if (um.naik) { um.naik = false; um.coba++; } um.baik = 0; aturMutu(mutu + 1); }
      else if (i > 28 && um.a && i > um.a * .9) { kunciMutu = true; aturMutu(um.asal); } /* paling ringan pun sama saja: layar dikunci 30 fps, jadi pakai mutu semula */
      else { um.a = 0; if (i < 19 && mutu && um.coba < 2) { if (++um.baik > 3) { um.baik = 0; um.naik = true; aturMutu(mutu - 1); } } else um.baik = 0; }
    }
    R.info.autoReset = false; R.shadowMap.type = T.PCFShadowMap;
    api.onUkur(function (w, h) { K.aspect = w / h; K.updateProjectionMatrix(); aturMutu(mutu); setir.ulang = true; if (Pm && !putus) R.render(A, K); });

    /* ---------------- gambar 3D terputus (HP kehabisan memori grafis) ---------------- */
    var putus = false, tamat = false;
    function muatUlang() { location.hash = "#/main"; setTimeout(function () { location.hash = "#/main/touring"; }, 80); }
    var keluar = { teks: "Keluar", aksi: function () { location.hash = "#/main"; } };
    function tampilPutus() { jedaDulu(); if (api.dijeda()) api.overlay({ judul: "Gambar 3D terputus", isi: "<p>Memori grafis perangkat sedang penuh. Tutup aplikasi lain, lalu muat ulang gamenya.</p>", tombol: [{ teks: "Muat ulang", utama: true, aksi: muatUlang }, keluar] }); }
    api.pada(R.domElement, "webglcontextlost", function () { if (tamat) return; putus = true; tampilPutus(); }); /* di panel awal/akhir cukup diam: tombol "Gas!" yang memuat ulang */
    api.onLanjut(function () { if (putus) tampilPutus(); });
    api.pada(R.domElement, "webglcontextrestored", function () { if (tamat) return; putus = false; R.shadowMap.needsUpdate = true; if (!api.dijeda()) return;
      api.overlay({ judul: "Siap lanjut", isi: "<p>Gambarnya sudah pulih.</p>", tombol: [{ teks: "Lanjut", utama: true, aksi: function () { tblJeda.click(); } }, keluar] }); });

    /* ---------------- panel ---------------- */
    function mulai() { if (putus) return muatUlang(); mulaiBaru("main"); hud.classList.remove("sembunyi"); siapkanSuara(); api.bunyi.nada(90, .5, "sawtooth", .14, 0, 260); }
    function panelAwal() {
      var b = api.skor.terbaik();
      api.overlay({ kecil: b ? "Rekormu " + ribu(b) + " poin" : "Tugas lapangan hari ini", judul: "Touring Kukar", isi: "<p>Antar kuesioner dari pos ke pos sebelum waktu habis. Salip truk, hindari lubang dan sapi.</p><p>" + (api.sentuh ? "<b>Geser jempol</b> untuk menyetir. Tahan <b>Gas pol</b> saat barnya terisi." : "<b>\u2190 \u2192</b> atau <b>A D</b> untuk menyetir, <b>Spasi</b> gas pol, <b>S</b> rem.") + '</p><p style="font-size:13px;margin:0">Rute dibuat untuk permainan, bukan peta.</p>', tombol: [{ teks: "Gas!", utama: true, aksi: mulai }] });
    }
    function selesai() {
      G.st = "selesai"; bunyikan(true); hud.classList.add("sembunyi"); var jr = Math.round(Pm.s - S0), n = Math.round(G.poin), r = api.skor.simpan(n), km = (jr / 1000).toFixed(1).replace(".", ",");
      if (jr > G.rk) api.simpan("jarak", jr);
      var li = function (a, b) { return "<li><span>" + a + "</span><b>" + b + "</b></li>"; }, ket = r.rekor || r.pertama ? "Rekor baru di perangkat ini." : "Rekormu " + ribu(r.terbaik) + ".";
      api.overlay({ kecil: (G.pos ? "Sampai " : "Masih di ") + namaPos(G.pos) + (G.pos > 7 ? ", putaran " + (1 + (G.pos / 8 | 0)) : ""), judul: G.pos >= 7 ? "Semua pos terlewati!" : r.rekor ? "Rekor baru!" : "Istirahat dulu", isi: '<div class="gm-angka">' + ribu(n) + "</div><p>" + ket + (G.mepet > 3 ? " Menyalip mepet " + G.mepet + " kali. Di jalan asli jangan begini, ya." : G.tabrak > 2 ? " Motornya minta ke bengkel." : " Kuesionernya aman sampai pos.") + '</p><ul class="gm-rincian touring-rinci">' + li("Jarak", km + " km") + li("Kuesioner", G.kues) + li("Salip mepet", G.mepet) + li("Tabrakan", G.tabrak) + "</ul>",
        tombol: [{ teks: "Main lagi", utama: true, aksi: mulai }, { teks: "Salin hasil", tetap: true, aksi: function () { api.bagikan("Touring Kukar: " + ribu(n) + " poin, " + km + " km sampai " + namaPos(G.pos) + ", " + G.kues + " kuesioner. Berani adu? PINTU Kukar > Main");
          } }, keluar] });
      if (r.rekor) api.bunyi.main("menang");
    }

    mulaiBaru("awal"); R.compile(A, K); panelAwal();
    api.bingkai(function (dt, t) {
      if (putus) return; var kini = performance.now(), n, i; if (akhirT && ++um.f > 8 && !kunciMutu) { um.t += Math.min(400, kini - akhirT); um.n++; }
      if (um.t > 2000) { i = um.t / um.n; um.n = um.t = 0; nilaiMutu(i); }
      akhirT = kini;
      if (G.st === "main" || G.st === "habis") { n = Math.ceil(dt / .02); for (i = 0; i < n && G.st !== "selesai"; i++) langkah(dt / n); if (G.st !== "selesai") bunyikan(false); }
      gambar(dt, t);
    });
    if (location.hostname === "localhost") window.__uji = { G: function () { return G; }, Pm: function () { return Pm; }, mutu: function (n) { kunciMutu = true; aturMutu(n);
      }, info: function () { return { seg: R.info.render.triangles, gbr: R.info.render.calls, geo: R.info.memory.geometries, tek: R.info.memory.textures, prog: R.info.programs.length, mutu: mutu };
      }, ke: function (s) { Pm.s = s; G.gen = Math.max(G.gen, s + 60); G.benda = []; G.mobil = []; pasangPos(Math.max(0, Math.ceil((s - S0) / RUAS))); }, kamera: function (f) { kameraUji = f;
      }, langkah: langkah, mulai: mulai, bot: null, setir: setir, tekan: function (n, v) { tekan[n] = v ? n : ""; }, suara: function () { return suara && { g: suara.g.gain.value, a: suara.ga.gain.value, hz: suara.o1.frequency.value };
      }, jalan: jalan, miring: miring, tinggi: tinggi, T: T, C: C, nilaiMutu: nilaiMutu, memori: function () { return [buang.length, bebas.length, J.x.length, G.benda.length, G.mobil.length, G.butir.length]; } };

    return { hancurkan: function () {
      tamat = true;
      if (suara) { suara.src.forEach(function (o) { try { o.stop(); } catch (e) {} }); suara.semua.forEach(function (o) { o.disconnect(); }); suara = null; }
      buang.forEach(function (o) { o.dispose(); }); surya.dispose(); R.renderLists.dispose(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); hud.remove(); gaya.remove(); A.clear(); if (window.__uji) delete window.__uji;
    } };
  });
})();
