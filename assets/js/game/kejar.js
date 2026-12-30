/* =====================================================================
   PINTU Kukar — game "Kejar Responden".
   Aksi kampung tepi sungai: datangi rumah yang lampunya menyala,
   kabur dari soang, selesaikan target kuesioner sebelum magrib.
   Urutan berkas: alat kecil, tukang bentuk, kampung, tokoh, aturan main, gambar.
   Sumbu: x ke kanan, z ke arah kamera (selatan), y ke atas. Satuan kira-kira 1 meter.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2, abs = Math.abs, sin = Math.sin, cos = Math.cos, jarak = Math.hypot;
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), campur = (a, b, k) => a + (b - a) * k;
  const halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const kejarNilai = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
  const beda = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const pilih = (d, r) => d[Math.floor((r || Math.random)() * d.length)], antara = (a, b, r) => a + (r || Math.random)() * (b - a);
  const acak = b => () => { b = (b * 16807) % 2147483647; return (b - 1) / 2147483646; };
  const kocok = (d, r) => { for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };

  /* ---------------- aturan per hari ---------------- */
  const LAMA = 120, YAW = .3;
  const hariKe = h => ({ target: [7, 9, 11][h - 1] || Math.min(20, 9 + h), soang: Math.min(8, h + 1), laju: Math.min(6.7, 5 + h * .3), lihat: Math.min(9, 5.6 + h * .5), siaga: Math.max(.55, .95 - h * .1), hilang: Math.min(2, h) + (h > 2 ? 1 : 0),
    nyala: h < 3 ? 4 : 3, lamaNyala: Math.max(13, 24 - h * 2), motor: Math.max(8, 19 - h * 2.5), ayam: Math.min(9, 3 + h), licin: Math.min(8, 1 + h), hujan: h < 2 ? 0 : h < 4 ? 1 : 2 });
  const KATA = {
    masuk: ["Masuk, Mbak/Mas!", "Oh, petugas sensus! Sini.", "Silakan duduk dulu.", "Pas banget, baru pulang.", "Lagi masak, sebentar ya!", "Sini, sudah ditunggu."],
    selesai: ["Sudah lengkap, ya!", "Semangat, Kak!", "Hati-hati soangnya!", "Hus, hus! Ini tamu saya.", "Jangan lupa makan, ya."],
    kopi: ["Kopi dulu biar kuat!", "Kopi hitam, manisnya pas."], pergi: ["Maaf, harus berangkat dulu!", "Besok mampir lagi, ya!", "Ke kebun dulu, ya!"],
    honk: ["NGAK!", "NGOOOK!", "NGAAAK!", "NGAK NGAK!"], kaget: ["Waduh!", "Aduh!", "Ampun!", "Kuesionerku!"], warung: ["Kerupuknya dibawa, Kak!", "Buat soang? Boleh."]
  };
  const GAMBAR = {
    kertas: '<svg viewBox="0 0 24 24"><path d="M5 2h10l4 4v16H5z" fill="#fff" stroke="#8A5A2B" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 9h8M8 13h8M8 17h5" stroke="#E2711D" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lari: '<svg viewBox="0 0 32 32"><path d="M5 21c5 0 7-2 9-8l5 4c3 2 5 2 8 3 1 1 1 4-1 4H7c-2 0-3-2-2-3z" fill="#fff"/><path d="M2 9h8M1 14h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
    kerupuk: '<svg viewBox="0 0 32 32"><path d="M16 4c4-1 7 2 9 5s4 6 2 10-6 8-11 8-10-2-11-7 0-9 3-12 5-3 8-4z" fill="#FFF3D6" stroke="#D99A4E" stroke-width="1.8"/><path d="M11 12c2-2 4 1 6-1M20 14c1 2-2 3 0 5M11 19c2-1 3 2 6 1" fill="none" stroke="#D99A4E" stroke-width="1.8" stroke-linecap="round"/></svg>',
    panah: '<svg viewBox="0 0 48 48"><path d="M36 7l22 15-22 15z" fill="#7A4A12"/><path d="M24 3a19 19 0 1 1 0 38 19 19 0 0 1 0-38z" fill="#FFD04A" stroke="#7A4A12" stroke-width="2.5"/><path d="M24 12a7.5 7.5 0 0 0-4 14v3h8v-3a7.5 7.5 0 0 0-4-14zM21 32h6" fill="#fff" stroke="#7A4A12" stroke-width="2" stroke-linejoin="round"/></svg>'
  };
  const CSS = `
.kejar-hud{font-family:var(--f-body);color:#4A2C12}
.kejar-hud:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(52,22,6,.34))}
.kejar-atas{position:absolute;left:10px;right:10px;top:10px;display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:8px}
.kejar-kartu{justify-self:start;display:inline-flex;align-items:center;gap:7px;background:#FFF6E1;border-radius:13px;padding:7px 12px 7px 8px;box-shadow:0 3px 0 #CFA66C,0 9px 18px rgba(50,25,5,.28);font:800 21px/1 var(--f-display);font-variant-numeric:tabular-nums}
.kejar-kartu svg{width:25px;height:25px}.kejar-kartu i{font-style:normal;font-size:15px;color:#A2713C}
.kejar-kartu.denyut{animation:kejar-denyut .4s}
.kejar-kanan{justify-self:end;padding:7px 12px;flex-direction:column;align-items:flex-end;gap:4px}
.kejar-kanan small{font:700 12px/1 var(--f-body);color:#fff;background:#D9541E;border-radius:7px;padding:4px 7px;display:none}
.kejar-surya{width:124px;margin-top:-4px;text-align:center;filter:drop-shadow(0 4px 7px rgba(50,25,5,.35))}
.kejar-surya svg{display:block;width:100%}.kejar-surya b{display:block;margin-top:-20px;font:800 17px/1 var(--f-display);color:#4A2C12;font-variant-numeric:tabular-nums}
.kejar-surya.genting b{color:#C62F12;animation:kejar-denyut 1s infinite}
.kejar-tbl{position:absolute;pointer-events:auto;touch-action:none;border:0;border-radius:50%;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 5px 0 rgba(70,30,5,.55),0 12px 22px rgba(40,20,5,.35);transition:transform .08s}
.kejar-tbl:active,.kejar-tbl.tekan{transform:translateY(4px) scale(.95)}
.kejar-tbl svg{width:56%;height:56%}.kejar-tbl em{position:absolute;bottom:-3px;font:700 11px/1 var(--f-body);background:#4A2C12;color:#FFF6E1;border-radius:6px;padding:4px 6px}
.kejar-dash{width:84px;height:84px;right:18px;bottom:calc(26px + env(safe-area-inset-bottom,0px));background:conic-gradient(#E2621B var(--isi,360deg),#8C5A3A 0)}
.kejar-lempar{width:64px;height:64px;right:108px;bottom:calc(20px + env(safe-area-inset-bottom,0px));background:#B07A35}
.kejar-lempar b{position:absolute;top:-6px;right:-4px;min-width:25px;height:25px;border-radius:13px;background:#FFF6E1;color:#4A2C12;font:800 15px/25px var(--f-display)}
.kejar-lempar.habis{filter:grayscale(.75) brightness(.85)}
.kejar-tuas{position:absolute;width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;border:3px solid rgba(255,246,225,.75);background:rgba(74,44,18,.22);transition:opacity .2s}
.kejar-tuas i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:#FFF6E1;box-shadow:0 4px 0 #CFA66C}
.kejar-balon{position:absolute;left:0;top:0;white-space:nowrap;visibility:hidden;will-change:transform}
.kejar-balon span{display:block;position:relative;background:#fff;color:#33210F;font:700 14px/1.2 var(--f-body);padding:8px 12px;border-radius:14px;box-shadow:0 4px 12px rgba(40,20,5,.3);animation:kejar-muncul .22s cubic-bezier(.3,1.7,.5,1)}
.kejar-balon span:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-top-color:#fff;border-bottom:0}
.kejar-balon.keras span{background:none;box-shadow:none;padding:0;color:#fff;font:900 25px/1 var(--f-display);transform:rotate(var(--r,-6deg));-webkit-text-stroke:6px #C62F12;paint-order:stroke fill;letter-spacing:.02em}
.kejar-balon.poin span{background:none;box-shadow:none;padding:0;color:#FFE07A;font:900 22px/1 var(--f-display);-webkit-text-stroke:5px #6B3A10;paint-order:stroke fill}
.kejar-balon.keras span:after,.kejar-balon.poin span:after{display:none}
.kejar-panah{position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px;display:none}.kejar-panah svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 5px rgba(50,25,5,.4))}
.kejar-seru{position:absolute;left:0;right:0;top:23%;text-align:center;font:900 clamp(30px,9vw,54px)/1.05 var(--f-display);color:#FFF6E1;-webkit-text-stroke:8px #7A3410;paint-order:stroke fill;opacity:0;white-space:pre-line}
.kejar-seru.ada{animation:kejar-seru 1.9s both}
.kejar-cara{display:grid;grid-template-columns:auto 1fr;gap:8px 12px;align-items:center;font-size:14.5px;color:var(--ink-2);margin-top:14px}
.kejar-cara b{color:var(--ink);white-space:nowrap}
.kejar-pilih{display:flex;gap:8px;margin-top:14px;align-items:center;font-size:14.5px;color:var(--ink-2)}
.kejar-pilih button{min-height:44px;flex:1;border-radius:12px;border:2px solid var(--line-strong);background:transparent;color:var(--ink);font:700 14.5px var(--f-body);cursor:pointer}
.kejar-pilih button[aria-pressed=true]{border-color:#E2621B;background:rgba(226,98,27,.14)}
@media (max-width:374px){.kejar-kartu{font-size:18px;padding:6px 9px 6px 6px}.kejar-surya{width:104px}}
@media (max-height:460px){.kejar-seru{top:27%;font-size:32px}.gm-panel:has(.kejar-isi){width:min(700px,100%);padding:14px 20px}.gm-panel:has(.kejar-isi) .gm-tombol{margin-top:12px}.kejar-isi .gm-rincian{display:grid;grid-template-columns:1fr 1fr;column-gap:24px}.kejar-isi .gm-angka{font-size:36px}.kejar-cara{grid-template-columns:repeat(3,auto);grid-auto-flow:column;grid-template-rows:auto auto;gap:2px 16px;margin-top:8px}.kejar-dash{width:74px;height:74px}.kejar-lempar{right:100px}}
@keyframes kejar-denyut{35%{transform:scale(1.18)}}
@keyframes kejar-muncul{from{transform:scale(.3)}}
@keyframes kejar-seru{0%{opacity:0;transform:scale(.4)}14%{opacity:1;transform:scale(1.12)}22%,78%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-22px)}}
@media (prefers-reduced-motion:reduce){.kejar-hud *{animation-duration:.01s!important}.kejar-seru.ada{animation:kejar-tampak 1.9s both!important}@keyframes kejar-tampak{0%,80%{opacity:1}100%{opacity:0}}}`;

  PINTU_GAME.daftarkan("kejar", function (api) {
    const T = api.THREE, V = (x, y, z) => new T.Vector3(x, y, z), diam = api.kurangiGerak, bunyi = api.bunyi;
    const seri = { uT: { value: 0 }, uLangit: { value: new T.Color() }, uMalam: { value: 0 } };
    const buang = []; /* semua yang perlu di-dispose saat keluar */
    const simpanBuang = o => { buang.push(o); return o; };

    /* ================= tukang: gabungkan bentuk kecil jadi satu geometri berwarna ================= */
    const DASAR = {};
    { const G = { kotak: new T.BoxGeometry(1, 1, 1), tabung: new T.CylinderGeometry(.5, .5, 1, 6), tirus: new T.CylinderGeometry(.36, .5, 1, 9), kerucut: new T.CylinderGeometry(0, .5, 1, 7), limas: new T.CylinderGeometry(0, .7071, 1, 4),
        bola: new T.SphereGeometry(.5, 10, 7), bulat: new T.SphereGeometry(.5, 6, 4), batu: new T.IcosahedronGeometry(.5, 0), daun: new T.IcosahedronGeometry(.5, 1), intan: new T.OctahedronGeometry(.5) };
      G.limas.rotateY(Math.PI / 4);
      const s3 = new T.BufferGeometry(), a = [-.5, -.5], b = [.5, -.5], c = [0, .5], p = [], sg = (q, z) => p.push(q[0], q[1], z); /* prisma segitiga untuk ujung atap */
      sg(a, .5); sg(b, .5); sg(c, .5); sg(b, -.5); sg(a, -.5); sg(c, -.5);
      [[b, c], [c, a], [a, b]].forEach(([u, v]) => { sg(u, .5); sg(u, -.5); sg(v, -.5); sg(u, .5); sg(v, -.5); sg(v, .5); });
      s3.setAttribute("position", new T.Float32BufferAttribute(p, 3)); s3.computeVertexNormals(); G.segi3 = s3;
      for (const k in G) { const g = G[k].index ? G[k].toNonIndexed() : G[k]; if (/tabung|kerucut|limas|tirus/.test(k)) g.computeVertexNormals(); DASAR[k] = { p: g.attributes.position.array, n: g.attributes.normal.array }; } }
    const m4 = new T.Matrix4(), m3 = new T.Matrix3(), v3 = V(), s3 = V(), qt = new T.Quaternion(), eu = new T.Euler(), wr = new T.Color();
    let R = Math.random; /* pengacak dunia yang sedang dibangun */
    function tukang() {
      const P = [], N = [], C = [], G = [], B = new T.Matrix4();
      const t = {
        di(x, y, z, ry = 0, s = 1) { B.compose(v3.set(x, y, z), qt.setFromEuler(eu.set(0, ry, 0)), s3.set(s, s, s)); return t; },
        /* goy > 0: seluruh bentuk ikut angin; goy < 0: hanya bagian bawahnya (kain jemuran) */
        b(jenis, warna, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, goy = 0) {
          const d = DASAR[jenis], n = d.p.length, balik = sx * sy * sz < 0;
          m4.compose(v3.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), s3.set(sx, sy, sz)).premultiply(B); m3.getNormalMatrix(m4);
          wr.set(warna).multiplyScalar(1 + (R() - .5) * .12);
          for (let i = 0; i < n; i += 9) for (let j = 0; j < 3; j++) {
            const k = i + (balik ? 2 - j : j) * 3, ly = d.p[k + 1], ao = .8 + .2 * (ly + .5);
            v3.fromArray(d.p, k).applyMatrix4(m4); P.push(v3.x, v3.y, v3.z); v3.fromArray(d.n, k).applyMatrix3(m3).normalize(); N.push(v3.x, v3.y, v3.z);
            C.push(wr.r * ao, wr.g * ao, wr.b * ao); G.push(goy < 0 ? -goy * (.5 - ly) : goy);
          }
          return t;
        },
        /* bidang datar bersudut banyak di tanah (jalan, genangan, rumput) */
        datar(titik, y, warna) { wr.set(warna).multiplyScalar(1 + (R() - .5) * .07); for (let i = 1; i < titik.length - 1; i++) [titik[0], titik[i + 1], titik[i]].forEach(q => { P.push(q[0], y, q[1]); N.push(0, 1, 0); C.push(wr.r, wr.g, wr.b); G.push(0); }); return t; },
        jadi() { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("goyang", new T.Float32BufferAttribute(G, 1)); g.computeBoundingSphere(); return g; },
        isi: () => P.length
      };
      return t;
    }
    const buat = f => { const t = tukang(); f(t); return simpanBuang(t.jadi()); };
    const bundar = (x, z, rx, rz, n = 11, kasar = .18) => { const d = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 - R() * kasar; d.push([x + cos(a) * rx * k, z + sin(a) * rz * k]); } return d; };

    /* ================= mesin gambar ================= */
    const kanvas = document.createElement("canvas"); api.wadah.appendChild(kanvas);
    let gl = null; for (const antialias of [true, false]) if (!gl) try { gl = new T.WebGLRenderer({ canvas: kanvas, antialias, powerPreference: "high-performance" }); } catch (e) {}
    if (!gl) throw new Error("Browser ini belum bisa menampilkan gambar 3D. Perbarui Chrome atau tutup beberapa aplikasi, lalu coba lagi.");
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08;
    const adegan = new T.Scene(), kamera = new T.PerspectiveCamera(32, 1, 4, 170); adegan.fog = new T.Fog(0, 40, 90); adegan.background = new T.Color();
    const langit = new T.HemisphereLight(0xffffff, 0x888888, 1.5), surya = new T.DirectionalLight(0xffffff, 3), senter = new T.PointLight(0xffb765, 0, 11, 1.4);
    surya.castShadow = true; surya.shadow.mapSize.set(api.sentuh ? 1024 : 2048, api.sentuh ? 1024 : 2048); surya.shadow.bias = -.0006; surya.shadow.normalBias = .05;
    adegan.add(langit, surya, surya.target, senter);

    const MAT = simpanBuang(new T.MeshLambertMaterial({ vertexColors: true }));
    MAT.onBeforeCompile = s => { s.uniforms.uT = seri.uT;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float goyang; uniform float uT;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nif (goyang > 0.) { float f = uT * 1.7 + position.x * .5 + position.z * .35; transformed += vec3(sin(f), sin(f * 1.6) * .35, cos(f * .8) * .6) * goyang; }"); };
    const POLOS = simpanBuang(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), POLOS1 = simpanBuang(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    const AIR = simpanBuang(new T.MeshLambertMaterial({ color: 0x3f9a8f }));
    AIR.onBeforeCompile = s => { Object.assign(s.uniforms, seri);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vA;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvA = (modelMatrix * vec4(position, 1.)).xz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vA; uniform float uT, uMalam; uniform vec3 uLangit;")
        .replace("#include <color_fragment>", `float a = sin(vA.x * .62 + uT * .5 + sin(vA.y * .9 - uT * .3) * 1.7), b = sin(vA.y * 2.7 + uT * .8 + sin(vA.x * .8 + uT * .22) * 2.);
          float kilau = smoothstep(.84, .95, b * .6 + a * .4), pinggir = smoothstep(4.3, 2.4, vA.y + a * .35);
          diffuseColor.rgb = mix(diffuseColor.rgb * .82, diffuseColor.rgb * 1.16, .5 + .5 * a * b); diffuseColor.rgb = mix(diffuseColor.rgb, uLangit * .62, .16);
          diffuseColor.rgb += pinggir * .1 + kilau * (.16 + .12 * uLangit);`)
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += uLangit * (.045 + .05 * max(0., a * b) + kilau * .3) + vec3(0., .03, .035);"); };
    const kabur = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return simpanBuang(new T.CanvasTexture(c)); })();
    const SINAR = { map: kabur, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false };

    /* kumpulan benda kembar (satu draw call per jenis) */
    const RIG = new T.Object3D();
    function kembar(geo, n, mat = MAT, bayang = true, warna = false) {
      const k = new T.InstancedMesh(geo, mat, n); k.frustumCulled = false; k.castShadow = bayang; k.count = n; k.instanceMatrix.setUsage(T.DynamicDrawUsage); m4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) k.setMatrixAt(i, m4);
      if (warna) { wr.set(0xffffff); for (let i = 0; i < n; i++) k.setColorAt(i, wr); } simpanBuang(k); adegan.add(k); return k;
    }
    function taruh(k, i, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) { k.setMatrixAt(i, m4.compose(v3.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz, "YXZ")), s3.set(sx, sy, sz))); eu.order = "XYZ"; k.instanceMatrix.needsUpdate = true; }

    /* ================= kampung ================= */
    const KOL = [-21, -12.6, -4.2, 4.2, 12.6, 21], CELAH = [-16.8, -8.4, 0, 8.4, 16.8], TEPI = 2.5, YAIR = -1.15;
    const BARIS = [{ z: -15.8 }, { z: -4.9 }, { z: 7.6, air: 1 }, { z: 17.8, air: 1 }], ULIN = ["#6E5642", "#7A6049", "#65503F", "#836A52"], TIANG = "#4E3B2E";
    const CAT = ["#2FA39A", "#EDB13F", "#E8785A", "#6BA9CF", "#9CC67F", "#F2E0B6", "#DE8FA4", "#D0673F", "#58B5A6", "#F4C869"], ATAP = ["#8AA3AF", "#A84F36", "#4E8064", "#BF6238", "#7C5440", "#5F8FA8"];
    let D = null; /* dunia hari ini */

    const pohon = {
      kelapa(t, x, z, h) { const a = R() * TAU, l = antara(.5, 1.3, R); t.di(x, 0, z, a);
        for (let i = 0; i < 5; i++) { const k = i / 5; t.b("tabung", i % 2 ? "#8C7355" : "#9B8263", l * k * k + .06, h * (k + .1), 0, .36 - k * .14, h / 5 + .1, .36 - k * .14, 0, 0, -l * k * .3); }
        for (let i = 0; i < 8; i++) { const b = i / 8 * TAU + R() * .3, c = cos(b), s = -sin(b), hj = pilih(["#4E8F45", "#5DA04A", "#3F7F44"], R);
          t.b("intan", hj, l + c * .85, h + .32, s * .85, 2, .16, .62, 0, b, .2, .05); t.b("intan", hj, l + c * 2.05, h - .12, s * 2.05, 1.7, .12, .5, 0, b, -.72, .12); }
        for (let i = 0; i < 3; i++) t.b("bulat", "#B98A3C", l + cos(i * 2) * .26, h - .12, sin(i * 2) * .26, .34, .38, .34); },
      pisang(t, x, z) { t.di(x, 0, z, R() * TAU, antara(.85, 1.15, R)); t.b("tabung", "#8DA35C", 0, .75, 0, .3, 1.5, .3);
        for (let i = 0; i < 7; i++) { const b = i / 7 * TAU, c = cos(b), s = -sin(b); t.b("intan", i % 2 ? "#7DBB4C" : "#66A845", c * .7, 1.85 + (i % 3) * .14, s * .7, 1.75, .1, .7, 0, b, i % 2 ? -.12 : .35, .06); }
        t.b("intan", "#7A2E46", .3, 1.25, .25, .2, .45, .2); },
      rindang(t, x, z, s) { t.di(x, 0, z, R() * TAU, s); t.b("tabung", "#7B5B41", 0, .9, 0, .42, 1.9, .42, 0, 0, .06);
        const h = pilih([["#4C8B4A", "#5FA04F", "#7AB35A"], ["#3F7D4C", "#529056", "#6AA65C"], ["#6E9A3E", "#83AE48", "#9DC25A"]], R);
        t.b("daun", h[0], .1, 2.5, 0, 2.7, 1.8, 2.6, 0, 0, 0, .03); t.b("daun", h[1], -.6, 3.1, .4, 1.8, 1.4, 1.8, 1, 0, 0, .04); t.b("daun", h[2], .6, 3.4, -.1, 1.6, 1.2, 1.6, 0, 1, 0, .05); },
      semak(t, x, z, s = 1, bunga) { t.di(x, 0, z, R() * TAU, s); t.b("daun", pilih(["#5C9A4C", "#4B8B4E", "#79AC4B"], R), 0, .32, 0, 1.1, .85, 1); t.b("batu", "#7DB557", .42, .26, .2, .7, .6, .7);
        if (bunga) for (let i = 0; i < 5; i++) t.b("batu", bunga, cos(i * 1.4) * .42, .5 + (i % 2) * .16, sin(i * 1.4) * .42, .17, .17, .17); }
    };
    function pagar(t, x0, x1, z, warna) { const n = Math.round((x1 - x0) / .42); t.di(0, 0, 0); for (let i = 0; i <= n; i++) { const x = campur(x0, x1, i / n); t.b("kotak", warna, x, .4, z, .2, .8, .07).b("limas", warna, x, .87, z, .2, .16, .07); } t.b("kotak", "#E9DCC0", (x0 + x1) / 2, .55, z + .05, x1 - x0, .09, .05).b("kotak", "#E9DCC0", (x0 + x1) / 2, .25, z + .05, x1 - x0, .09, .05); }
    function jemuran(t, w) { t.b("tabung", "#8A6A48", -w / 2, .85, 0, .1, 1.7, .1).b("tabung", "#8A6A48", w / 2, .85, 0, .1, 1.7, .1).b("kotak", "#EEE", 0, 1.6, 0, w, .03, .03);
      for (let x = -w / 2 + .4; x < w / 2 - .2; x += .55) t.b("kotak", pilih(["#E8785A", "#FFF3DC", "#5FA9C9", "#EDB13F", "#8CC084", "#D97F9B"], R), x, 1.6 - .38, 0, .42, pilih([.5, .75, .65], R), .04, 0, 0, 0, -.16); }
    const pot = (t, x, y, z) => t.b("tirus", "#C5643B", x, y + .14, z, .3, -.28, .3).b("daun", "#5FA350", x, y + .45, z, .46, .5, .46, 0, 0, 0, .02).b("batu", pilih(["#F25C54", "#FFD166", "#F7F3E8"], R), x + .1, y + .62, z + .12, .16, .16, .16);

    function rumah(t, r) {
      const w = r.w, f = r.f, A = r.atap, bawah = r.air ? 1.8 : 0, putih = "#F8EFDC", gelap = new T.Color(r.cat).multiplyScalar(.8);
      t.di(r.x, 0, r.z);
      for (const x of [-w / 2 + .2, 0, w / 2 - .2]) for (const z of [-1.8, .4, 2.9]) t.b("kotak", TIANG, x, (f - bawah) / 2, z, .2, f + bawah, .2);
      t.b("kotak", "#94714E", 0, f - .08, .57, w + .3, .16, 5.3).b("kotak", r.cat, 0, f + 1.05, 0, w, 2.1, 4.1);
      for (let i = 0; i < 4; i++) t.b("kotak", gelap, 0, f + .32 + i * .5, 0, w + .04, .05, 4.14);
      for (const s of [-1, 1]) { t.b("kotak", putih, s * w / 2, f + 1.05, 2.04, .15, 2.1, .15).b("kotak", putih, s * (w / 2 - .12), f + 1.08, 3.05, .12, 2.16, .12);
        const x = s * w * .3; t.b("kotak", putih, x, f + 1.2, 2.06, .98, 1.06, .08).b("kotak", r.pintu, x - .62, f + 1.2, 2.13, .3, .94, .05, 0, .4).b("kotak", r.pintu, x + .62, f + 1.2, 2.13, .3, .94, .05, 0, -.4);
        t.b("kotak", putih, s * w / 2, f + 1.2, -.2, .08, .96, 1.1); r.jendela.push([r.x + x, f + 1.2, r.z + 2.12, .8, .88, .05], [r.x + s * (w / 2 + .03), f + 1.2, r.z - .2, .05, .78, .92]);
        /* pagar teras */
        const l = w / 2 - .85; t.b("kotak", putih, s * (w / 2 - l / 2 - .08), f + .62, 3.08, l, .08, .08); for (let i = 0; i < 5; i++) t.b("kotak", putih, s * (.82 + l * i / 4.4), f + .32, 3.08, .07, .6, .06);
        t.b("kotak", putih, s * (w / 2 - .1), f + .62, 2.6, .07, .08, 1); }
      t.b("kotak", putih, 0, f + .87, 2.07, 1.14, 1.76, .07); r.jendela.push([r.x, f + .82, r.z + 2.1, .9, 1.62, .06]);
      t.b("kotak", A, 0, f + 2.3, 2.55, w + .5, .1, 1.3, .2).b("kotak", putih, 0, f + 2.17, 3.19, w + .5, .15, .06); /* atap teras */
      if (r.air) t.b("kotak", ULIN[1], 0, .02, 3.5, 1.7, .1, .7); else for (let i = 0; i < 2; i++) t.b("kotak", "#A88760", 0, f * (.66 - i * .34), 3.3 + i * .27, 1.3, .12, .32);
      const y = f + 2.1;
      if (r.gaya === 2) { t.b("limas", A, 0, y + .72, 0, w + .9, 1.45, 5).b("kotak", putih, 0, y + .02, 0, w + .8, .09, 4.9).b("bulat", putih, 0, y + 1.5, 0, .2, .3, .2); }
      else { const dpn = r.gaya === 1, lb = dpn ? w : 4.1, pj = dpn ? 4.75 : w + .75, a = Math.atan2(1.3, lb / 2), L = lb / 2 / cos(a) + .5; /* 0: bubungan melintang, 1: gewel menghadap jalan */
        t.b("segi3", r.cat, 0, y + .62, 0, lb, 1.24, dpn ? 4.1 : w, 0, dpn ? 0 : Math.PI / 2);
        for (const s of [-1, 1]) { const c = s * (lb / 4 + .1), yy = y + .62;
          dpn ? t.b("kotak", A, c, yy, 0, L, .13, pj, 0, 0, -s * a).b("kotak", putih, c, yy, pj / 2 + .03, L, .2, .07, 0, 0, -s * a) : t.b("kotak", A, 0, yy, c, pj, .13, L, s * a).b("kotak", putih, pj / 2 + .03, yy, c, .07, .2, L, s * a).b("kotak", putih, -pj / 2 - .03, yy, c, .07, .2, L, s * a);
          for (let i = 0; i < 7; i++) { const g = (i / 6 - .5) * (pj - .5); dpn ? t.b("kotak", A, c + s * .03, yy + .08, g, L, .07, .09, 0, 0, -s * a) : t.b("kotak", A, g, yy + .08, c + s * .03, .09, .07, L, s * a); } }
        t.b("kotak", putih, 0, y + 1.36, 0, dpn ? .2 : pj, .13, dpn ? pj : .2); if (dpn) t.b("tabung", putih, 0, y + .55, 2.08, .5, .06, .5, Math.PI / 2).b("tabung", r.pintu, 0, y + .55, 2.11, .36, .06, .36, Math.PI / 2); }
      /* pernak-pernik */
      pot(t, -w / 2 + .5, f, 2.72); if (R() < .6) pot(t, w / 2 - .5, f, 2.72);
      t.b("kotak", "#3D6FB0", .62, f + .03, 2.75, .14, .05, .3, 0, .2).b("kotak", "#3D6FB0", .82, f + .03, 2.8, .14, .05, .3, 0, -.1);
      const u = R(); if (u < .5) { t.b("tabung", "#888", -w / 2 + .4, y + 1.3, -.4, .05, 2.2, .05); for (let i = 0; i < 4; i++) t.b("kotak", "#999", -w / 2 + .4, y + 2.3 - i * .14, -.4, .9 - i * .14, .03, .03, 0, .5); }
      if (R() < .35) t.b("tabung", "#2E74B5", -w / 2 - .4, f + .42 - (r.air ? 0 : f), 1.6, .62, .85, .62).b("kotak", "#94714E", -w / 2 - .4, f - .08, 1.6, .9, .14, .9);
      if (R() < .3) { const k = pilih(["#E39A4B", "#F4F0E6", "#5A5148"], R); t.b("bulat", k, w * .3, f + .16, 2.75, .52, .3, .3).b("bulat", k, w * .3 + .28, f + .24, 2.82, .24, .22, .22).b("limas", k, w * .3 + .24, f + .37, 2.84, .08, .1, .08).b("limas", k, w * .3 + .34, f + .37, 2.84, .08, .1, .08); } /* kucing tidur */
    }
    function warung(t, w) {
      t.di(w.x, 0, w.z); if (w.air) for (const x of [-1.9, 1.9]) for (const z of [-1.4, 2.6]) t.b("kotak", TIANG, x, -.9, z, .2, 1.8, .2);
      t.b("kotak", "#94714E", 0, .04, .6, 4.6, .12, 5).b("kotak", "#58B5A6", 0, 1.2, -.9, 4.2, 2.3, 2).b("kotak", "#F2E0B6", 0, .55, 1.5, 4, 1, .8).b("kotak", "#C98A4B", 0, 1.08, 1.55, 4.3, .1, 1.1);
      for (const s of [-1, 1]) t.b("tabung", "#F8EFDC", s * 2, 1.3, 2.7, .12, 2.6, .12);
      for (let i = 0; i < 9; i++) t.b("kotak", i % 2 ? "#FFF6E1" : "#D9541E", (i - 4) * .52, 2.55, 1.6, .52, .09, 2.9, .24).b("kotak", i % 2 ? "#FFF6E1" : "#D9541E", (i - 4) * .52, 2.1, 3.02, .52, .28, .05);
      t.b("kotak", "#A84F36", 0, 2.75, -.9, 4.7, .14, 2.6, -.18);
      for (let i = 0; i < 4; i++) t.b("tabung", ["#E8785A", "#EDB13F", "#9CC67F", "#6BA9CF"][i], -.4 + i * .5, 1.33, 1.6, .3, .42, .3).b("tabung", "#D8433A", -.4 + i * .5, 1.57, 1.6, .32, .08, .32);
      t.b("tabung", "#B9D7DC", -1.4, 1.5, 1.6, .8, .8, .8).b("tabung", "#D9541E", -1.4, 1.93, 1.6, .84, .1, .84); for (let i = 0; i < 5; i++) t.b("tabung", "#FFF3D6", -1.4 + cos(i * 2) * .14, 1.3 + i * .13, 1.7 + sin(i * 2) * .1, .52, .08, .52, .5 * sin(i), 0, .3);
      for (let i = 0; i < 9; i++) t.b("kotak", pilih(["#F25C54", "#FFD166", "#4FB286", "#5FA9C9"], R), -1.7 + i * .42, 1.75, 2.35, .22, .5, .04, 0, 0, 0, -.06);
      t.b("kotak", "#94714E", -.2, .42, 3.05, 2.4, .1, .4).b("kotak", TIANG, -1.2, .2, 3.05, .1, .4, .3).b("kotak", TIANG, .8, .2, 3.05, .1, .4, .3);
    }
    const perahuGeo = c => buat(t => { t.di(0, 0, 0); t.b("kotak", c, 0, .1, 0, 1.35, .5, 2.7).b("limas", c, 0, .16, 1.85, 1.35, 1, .5, Math.PI / 2, 0, 0).b("limas", c, 0, .16, -1.85, 1.35, 1, .5, -Math.PI / 2, 0, 0).b("kotak", "#4E3B2E", 0, .34, 0, 1.08, .06, 2.5).b("kotak", "#FFF6E1", .66, .33, 0, .08, .1, 2.75).b("kotak", "#FFF6E1", -.66, .33, 0, .08, .1, 2.75);
      for (const z of [-.8, .1, 1]) t.b("kotak", "#B98B5C", 0, .42, z, 1.2, .08, .34); });

    function buatDunia(h, benih) {
      R = acak(benih); const atur = hariKe(h), petak = {}, tanah = tukang();
      const d = { h, atur, papan: [], halangan: [], rumah: [], warung: [], lampu: [], perahu: [], licin: [], semak: [], grup: new T.Group(), geo: [] };
      const di = (x, z) => { const k = Math.floor(x / 17) + "," + Math.floor(z / 14); return petak[k] || (petak[k] = tukang()); };
      const kotak = (x0, x1, z0, z1, rendah) => d.halangan.push({ x0, x1, z0, z1, rendah }), lingkar = (x, z, r) => d.halangan.push({ x, z, r });

      /* petak-petak: rumah, warung, kolam, kebun, jemuran, keramba, dermaga kosong */
      const darat = kocok(["r", "r", "r", "r", "r", "r", "r", "r", "warung", "kolam", "kebun", "jemur"], R), sungai = kocok(["r", "r", "r", "r", "r", "r", "r", "r", "warung", "keramba", "keramba", "kosong"], R);
      for (const i of [8, 9]) if (darat[i] !== "r") { const j = darat.indexOf("r"); darat[j] = darat[i]; darat[i] = "r"; } /* dekat titik mulai selalu ada rumah */
      const cat = kocok(CAT.concat(CAT), R);
      BARIS.forEach((b, i) => KOL.forEach((kx, j) => {
        const jenis = (i < 2 ? darat : sungai)[(i % 2) * 6 + j], x = kx + antara(-.35, .35, R), z = b.z, t = di(x, z);
        if (jenis === "r") { const r = { x, z, w: antara(4.5, 5.2, R), f: b.air ? .12 : .62, air: b.air, cat: cat.pop(), atap: pilih(ATAP, R), pintu: pilih(["#8A4B2D", "#2F6E73", "#B5482F", "#3E6B4A"], R), gaya: Math.floor(R() * 3), jendela: [], px: x, pz: z + (b.air ? 4.25 : 4.5), nyala: 0, akhir: -99 };
          rumah(t, r); d.rumah.push(r); kotak(x - r.w / 2 - .1, x + r.w / 2 + .1, z - 2.1, z + (b.air ? 3.2 : 3.6)); }
        else if (jenis === "warung") { const w = { x, z, air: b.air, stok: 0, px: x, pz: z + 4.1 }; warung(t, w); d.warung.push(w); kotak(x - 2.2, x + 2.2, z - 2, z + 3.2); }
        else if (jenis === "kolam") { tanah.datar(bundar(x, z + .3, 3, 2.3, 14), .03, "#CDB88B").datar(bundar(x, z + .3, 2.6, 1.95, 14, .1), .05, "#5AA6A0").datar(bundar(x - .4, z + .1, 1.5, .8), .06, "#7CC2B8"); t.di(x, 0, z + .3); lingkar(x, z + .3, 2.5);
          for (let k = 0; k < 13; k++) { const a = k / 13 * TAU; t.b("batu", pilih(["#A9A294", "#C2B8A3", "#8F8A80"], R), cos(a) * 2.75, .12, sin(a) * 2.1, .6, .42, .5, R(), R(), 0); }
          for (let k = 0; k < 5; k++) { const a = R() * TAU, q = R() * 1.5; t.b("tabung", "#5DA04A", cos(a) * q, .08, sin(a) * q * .7, .55, .03, .55); if (k < 3) t.b("batu", "#F49AB5", cos(a) * q, .18, sin(a) * q * .7, .24, .2, .24); } }
        else if (jenis === "kebun") { tanah.datar(bundar(x, z, 3.3, 2.6), .025, "#93704A"); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, q = k ? 1.9 : 0, px = x + cos(a) * q, pz = z + sin(a) * q * .8 - .5; pohon.pisang(di(px, pz), px, pz); lingkar(px, pz, .3); }
          t.di(x, 0, z + 2); for (let k = 0; k < 8; k++) t.b("batu", "#7DBB4C", -2.4 + k * .68, .15, 0, .4, .34, .4); }
        else if (jenis === "jemur") { t.di(x, 0, z - .6); jemuran(t, 4.4); t.di(x - .5, 0, z + .9, .12); jemuran(t, 3.4); kotak(x - 2.3, x + 2.3, z - .7, z - .5, 1);
          t.di(x + 1.7, 0, z + 1.9); t.b("tabung", "#B9AFA0", 0, .35, 0, 1.3, .7, 1.3).b("tabung", "#3E5F66", 0, .71, 0, 1, .03, 1).b("kotak", TIANG, -.6, 1, 0, .1, 1.5, .1).b("kotak", TIANG, .6, 1, 0, .1, 1.5, .1).b("limas", "#A84F36", 0, 2, 0, 1.8, .6, 1.4).b("tirus", "#D8433A", .1, .95, .1, .3, -.3, .3); lingkar(x + 1.7, z + 1.9, .75); }
        else if (jenis === "keramba") { t.di(x, 0, z + .6); for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) { const ox = -1.5 + a * 3, oz = -1.2 + c * 2.4; for (const s of [-1, 1]) t.b("kotak", "#A88760", ox, -.92, oz + s * 1.1, 3, .12, .28).b("kotak", "#A88760", ox + s * 1.4, -.92, oz, .28, .12, 2.2); t.b("kotak", "#2F5F5E", ox, -1.12, oz, 2.6, .06, 2); }
          for (const s of [-1, 1]) for (const q of [-1, 1]) t.b("tabung", "#2E74B5", s * 2.9, -1.05, q * 2.2, .6, 1, .6, 0, 0, Math.PI / 2); }
      }));

      /* tanah, jalan, dan tepian */
      const gx = (i, j) => { const x = i * 2.6, z = Math.min(TEPI, j * 2.6), k = j > 0 ? 0 : 1.1; return [x + sin(i * 12.9 + j * 78.2) * k, z + cos(i * 39.3 + j * 11.1) * k]; };
      for (let i = -24; i < 24; i++) for (let j = -24; j < 1; j++) tanah.datar([gx(i, j), gx(i + 1, j), gx(i + 1, j + 1), gx(i, j + 1)], 0, pilih(j < -7 ? ["#5E9148", "#639748", "#5A8D48"] : ["#8DB35A", "#88AE56", "#93B85F", "#90B25C"], R));
      const pita = (z, l, y, c) => { let a = z - l / 2, b = z + l / 2; for (let x = -62; x < 62; x += 1.7) { const a2 = z - l / 2 + (R() - .5) * .35, b2 = z + l / 2 + (R() - .5) * .35; tanah.datar([[x, a], [x + 1.7, a2], [x + 1.7, b2], [x, b]], y, c); a = a2; b = b2; } };
      pita(-9.9, 4.5, .012, "#B69A6B"); pita(-9.9, 3.7, .024, "#D3B684"); pita(-9.2, .3, .034, "#C0A272"); pita(-10.6, .3, .034, "#C0A272"); pita(-.35, 3.5, .012, "#B69A6B"); pita(-.35, 2.8, .024, "#DCC08E"); pita(TEPI - .35, .8, .03, "#C3A878");
      const tb = di(0, 3); for (let x = -61; x < 61; x += .74) { const t = abs(x) < 30 ? di(x, 3) : tb; t.di(0, 0, 0).b("tabung", pilih(ULIN, R), x, -.75, TEPI + .1, .6, 1.6 + R() * .22, .32); } /* turap kayu */
      d.rumah.forEach(r => { if (!r.air) tanah.datar(bundar(r.x, r.z + 4.2, 1.5, 1.2), .03, "#DCC08E"); });

      /* gang papan ulin dan penghubungnya */
      const papan = (x0, x1, z0, z1, tegak) => { d.papan.push({ x0, x1, z0, z1 }); const n = Math.round((tegak ? z1 - z0 : x1 - x0) / .46), p = (tegak ? z1 - z0 : x1 - x0) / n;
        for (let i = 0; i < n; i++) { const x = tegak ? (x0 + x1) / 2 : x0 + (i + .5) * p, z = tegak ? z0 + (i + .5) * p : (z0 + z1) / 2, j = (R() - .5) * .16; di(x, z).di(0, 0, 0).b("kotak", pilih(ULIN, R), x + (tegak ? j : 0), -.06 + (R() - .5) * .03, z + (tegak ? 0 : j), tegak ? x1 - x0 : p - .05, .12, tegak ? p - .05 : z1 - z0);
          if (i % 5 === 2) for (const s of [-1, 1]) di(x, z).b("tabung", TIANG, tegak ? x + s * (x1 - x0) / 2 : x, -.7, tegak ? z : z + s * (z1 - z0) / 2, .2, 1.7 + (i % 10 === 2 ? .7 : 0), .2); } };
      const putus = [pilih([-1, ...CELAH], R), pilih([-1, ...CELAH], R)], hub = [];
      [[TEPI - .5, 11, 12.05], [13, 21.2, 22.4]].forEach(([z0, z1, zg], i) => { const c = kocok([-24.6, ...CELAH, 24.6].filter(x => x !== putus[i] && x !== putus[i - 1]), R);
        const ki = c.find(x => x < 0), ka = c.find(x => x > 0), la = c.find(x => x !== ki && x !== ka); hub.push([ki, ka, la]);
        [ki, ka, la].forEach((x, k) => papan(x - (k === 2 ? .8 : 1.15), x + (k === 2 ? .8 : 1.15), z0, z1, true));
        if (putus[i] === -1) papan(-26, 26, zg - 1.35, zg + 1.35); else { papan(-26, putus[i] - 1.05, zg - 1.35, zg + 1.35); papan(putus[i] + 1.05, 26, zg - 1.35, zg + 1.35); }
        /* celah tanpa jembatan: perahu jadi batu loncatan */
        CELAH.filter(x => ![ki, ka, la].includes(x)).forEach(x => { const z = i ? 17.1 : 6.75; d.perahu.push({ x, z, ry: 0 }); d.papan.push({ x0: x - .85, x1: x + .85, z0: z - 2.2, z1: z + 2.2, perahu: d.perahu.length - 1 }); }); });

      /* celah antar-rumah di darat: terbuka atau berpagar rendah (bisa dilompati) */
      const buka = kocok(CELAH.slice(), R).slice(0, 3);
      CELAH.forEach(x => { if (buka.includes(x)) { tanah.datar([[x - .9, -8.2], [x + .8, -8.2], [x + 1, -1.8], [x - .8, -1.8]], .018, "#CDB280"); } else { pagar(di(x, -4.4), x - 1.75, x + 1.75, -4.4, pilih(["#F8EFDC", "#58B5A6", "#EDB13F"], R)); kotak(x - 1.9, x + 1.9, -4.55, -4.25, 1); if (R() < .7) pohon.semak(di(x, -6.6), x + 1, -6.7, .8, pilih(["#F25C54", "#FFD166", "#F49AB5"], R)); } });
      CELAH.concat(-25.4, 25.4).forEach(x => { const u = R(), px = x + antara(-.4, .4, R); if (u < .45) { pohon.kelapa(di(px, -15), px, -15.2, antara(4.8, 6.4, R)); lingkar(px, -15.2, .3); } else if (u < .75) { pohon.rindang(di(px, -15.6), px, -15.8, .85); lingkar(px, -15.8, .4); } else { pohon.pisang(di(px, -14.8), px, -14.8); lingkar(px, -14.8, .3); } if (R() < .6) pohon.semak(di(x, -13), x + antara(-.8, .8, R), -13.3, .7, pilih(["#F25C54", "#FFD166", "#F7F3E8"], R)); });
      [-25, 25].forEach(x => { if (R() < .9) { const px = x + antara(-.3, .3, R); if (d.papan.some(p => px > p.x0 - .7 && px < p.x1 + .7 && p.z0 < 3)) return; pohon.kelapa(di(px, 1.7), px, 1.75, antara(5, 6.6, R)); lingkar(px, 1.75, .28); } });

      /* lampu jalan */
      [[-17, -12.5], [-5, -7.7], [8, -12.5], [20, -7.7], [-10.4, 1.7], [6.4, 1.7], [18.7, 1.7], [-18.7, 13.35], [-6.4, 13.35], [10.4, 13.35], [-10.4, 23.7], [6.4, 23.7], [18.7, 23.7]].forEach(([x, z]) => { if (d.papan.some(p => p.z0 > 12.5 && p.z0 < 14 && x > p.x0 - .4 && x < p.x1 + .4)) x += 2; const s = z > 0 ? -1 : 1, t = di(x, z).di(x, 0, z), w = z > 3 ? -1.5 : 0; t.b("tabung", TIANG, 0, 1.6 + w / 2, 0, .14, 3.3 - w, .14).b("kotak", TIANG, 0, 3.15, s * .35, .08, .08, .8).b("kerucut", "#2F6E73", 0, 3.1, s * .7, .55, .26, .55); d.lampu.push([x, 2.92, z + s * .7]); lingkar(x, z, .16); });

      /* latar: hutan di utara dan sisi kampung, eceng gondok di sungai */
      for (let i = 0; i < 74; i++) { const s = R(), x = s < .6 ? antara(-40, 40, R) : (R() < .5 ? -1 : 1) * antara(28.5, 44, R), z = s < .6 ? -19.8 - R() * R() * 20 : antara(-20, 0, R); if (abs(z + 9.9) < 3.4 || abs(z + .6) < 2.4) continue; const t = di(x, z), u = R(); u < .5 ? pohon.rindang(t, x, z, antara(1, 1.7, R)) : u < .75 ? pohon.kelapa(t, x, z, antara(5, 8, R)) : u < .88 ? pohon.pisang(t, x, z) : pohon.semak(t, x, z, 1.6); }
      for (let x = -26; x < 27; x += 2.1) pohon.semak(di(x, -18.6), x + R(), -18.7 - R() * .5, antara(.9, 1.35, R), R() < .35 ? pilih(["#F25C54", "#FFD166", "#F49AB5"], R) : 0);
      for (const s of [-1, 1]) for (const z of [-15, -13, -6.6, -4.6, -2.8, 1.6]) pohon.semak(di(s * 27, z), s * antara(26.8, 27.6, R), z, 1.2);
      for (let i = 0; i < 26; i++) { const x = antara(-34, 34, R), z = R() < .55 ? antara(25.6, 33, R) : pilih([4.2, 14.4, 20.2], R); if (d.papan.some(p => x > p.x0 - 1 && x < p.x1 + 1 && z > p.z0 - .5 && z < p.z1 + .5)) continue; const t = di(x, z).di(x, YAIR, z, R() * 6); for (let k = 0; k < 6; k++) t.b("tabung", pilih(["#5DA04A", "#79B552"], R), cos(k) * .5, .05, sin(k * 1.7) * .5, .5, .06, .5); t.b("intan", "#A77BC9", 0, .3, 0, .22, .5, .22).b("intan", "#B78FD6", .4, .25, .2, .18, .36, .18); }
      for (let i = 0; i < 190; i++) { const x = antara(-27, 27, R), z = antara(-18, 1.6, R); if (abs(z + 9.9) < 2.4 || abs(z + .35) < 2 || d.halangan.some(k => k.r ? jarak(x - k.x, z - k.z) < k.r + .3 : x > k.x0 - .3 && x < k.x1 + .3 && z > k.z0 - .3 && z < k.z1 + .3)) continue; const t = di(x, z).di(x, 0, z, R() * 6), u = R(); if (u < .7) for (let k = 0; k < 3; k++) t.b("limas", "#7FA84C", (k - 1) * .13, .15, 0, .1, .34 + (k % 2) * .14, .1, (k - 1) * .3, 0, (1 - k) * .35); else if (u < .85) t.b("batu", "#B9B09E", 0, .06, 0, .34, .22, .3); else t.b("batu", pilih(["#FFD166", "#F7F3E8", "#F28B82"], R), 0, .22, 0, .16, .14, .16).b("limas", "#7FA84C", 0, .1, 0, .08, .2, .08); }

      /* genangan licin */
      for (let i = 0; i < atur.licin * 6 && d.licin.length < atur.licin; i++) { const x = antara(-23, 23, R), z = R() < .5 ? antara(-11, -8.8, R) : antara(-1.2, .6, R); if (abs(x) < 4 && z > -3 || d.licin.some(q => abs(q.x - x) < 5) || d.rumah.some(r => jarak(r.px - x, r.pz - z) < 2.2)) continue; d.licin.push({ x, z }); tanah.datar(bundar(x, z, 1.35, .85, 12, .25), .045, "#8C7A58").datar(bundar(x, z, 1.15, .68, 12, .22), .055, "#8FC3CC").datar(bundar(x - .25, z - .12, .5, .2, 8), .062, "#D8EEF0"); }

      const pasang = (t, bayang) => { if (!t.isi()) return; const g = t.jadi(), m = new T.Mesh(g, MAT); m.castShadow = bayang; m.receiveShadow = true; m.matrixAutoUpdate = false; d.geo.push(g); d.grup.add(m); };
      pasang(tanah, false); for (const k in petak) pasang(petak[k], true);
      return d;
    }

    /* ---------------- kisi jalan (untuk soang, dan memastikan semua rumah bisa dicapai) ---------------- */
    const SEL = .75, NX = 72, NZ = 60, OX = -27, OZ = -19.5, antre = new Int32Array(NX * NZ), kolomDi = x => jepit(Math.floor((x - OX) / SEL), 0, NX - 1), barisDi = z => jepit(Math.floor((z - OZ) / SEL), 0, NZ - 1);
    const bolehInjak = (x, z) => abs(x) < 26 && (z < TEPI ? z > -18.5 : D.papan.some(p => x > p.x0 + .18 && x < p.x1 - .18 && z > p.z0 && z < p.z1));
    function kisi(untukSoang) { const g = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = OX + (i + .5) * SEL, z = OZ + (j + .5) * SEL, r = .42; g[j * NX + i] = (untukSoang ? abs(x) > 26 || z < -18.5 : !bolehInjak(x, z)) || D.halangan.some(k => k.r ? jarak(x - k.x, z - k.z) < k.r + r - .1 : x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r) ? 1 : 0; } return g; }
    function alir(padat, x, z, isi) { isi.fill(-1); let a = 0, b = 0; const s = barisDi(z) * NX + kolomDi(x); isi[s] = 0; antre[b++] = s; while (a < b) { const c = antre[a++], i = c % NX, d = isi[c] + 1; for (const n of [i > 0 ? c - 1 : -1, i < NX - 1 ? c + 1 : -1, c - NX, c + NX]) if (n >= 0 && n < isi.length && isi[n] < 0 && !padat[n]) { isi[n] = d; antre[b++] = n; } } return isi; }
    function arahAlir(isi, x, z, keluar) { const i = kolomDi(x), j = barisDi(z); let t = isi[j * NX + i], bx = 0, bz = 0; if (t < 0) t = 1e9; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const v = isi[b * NX + a]; if (v < 0 || di && dj && (isi[j * NX + a] < 0 || isi[b * NX + i] < 0)) continue; const n = v + (di && dj ? .4 : 0); if (n < t) { t = n; bx = di; bz = dj; } } const l = jarak(bx, bz) || 1; keluar.x = bx / l; keluar.z = bz / l; return t < 1e9; }

    /* ================= tokoh ================= */
    /* pemain: petugas sensus */
    const PM = {}, sosok = new T.Group(), badan = new T.Group(); adegan.add(sosok); sosok.add(badan);
    const siluet = simpanBuang(new T.MeshBasicMaterial({ color: 0xf2792b, depthFunc: T.GreaterDepth, depthWrite: false, blending: T.CustomBlending, opacity: .55, fog: false })); /* tampak samar saat tertutup atap */
    function bagian(nama, induk, x, y, z, f, bayang = true) { const m = new T.Mesh(buat(f), MAT); m.position.set(x, y, z); m.castShadow = bayang; m.renderOrder = 2; induk.add(m); PM[nama] = m; if (bayang) { const s = new T.Mesh(m.geometry, siluet); s.renderOrder = 1; m.add(s); } return m; }
    const KULIT = "#C98A5C", ROMPI = "#F0641E";
    bagian("torso", badan, 0, .66, 0, t => t.b("bola", "#2C3E57", 0, .04, 0, .56, .4, .46).b("tirus", "#F7F1E3", 0, .34, 0, .6, .66, .5).b("tirus", ROMPI, 0, .33, -.015, .68, .56, .57).b("kotak", "#F7F1E3", 0, .32, .27, .16, .5, .06)
      .b("tabung", "#FFE08A", 0, .22, -.01, .67, .07, .57).b("kotak", "#FFE08A", .2, .42, .235, .07, .34, .05).b("kotak", "#FFE08A", -.2, .42, .235, .07, .34, .05).b("kotak", "#7A4A28", .4, .02, .05, .16, .34, .36).b("kotak", "#5E371C", 0, .36, -.29, .08, .74, .05, 0, 0, .7));
    const kepala = bagian("kepala", badan, 0, 1.27, 0, t => t.b("bola", KULIT, 0, .34, 0, .92, .84, .84).b("bulat", KULIT, .46, .3, 0, .16, .22, .16).b("bulat", KULIT, -.46, .3, 0, .16, .22, .16).b("bulat", "#B97748", 0, .27, .43, .13, .11, .1)
      .b("bola", "#EE9A79", .27, .2, .33, .17, .1, .08).b("bola", "#EE9A79", -.27, .2, .33, .17, .1, .08));
    const rambut = bagian("rambut", kepala, 0, 0, 0, t => t.b("bola", "#2B1D17", 0, .42, -.07, .98, .8, .88)), kerudung = bagian("kerudung", kepala, 0, 0, 0, t => t.b("bola", "#1F8A80", 0, .33, -.09, 1.08, 1, .94).b("tirus", "#1F8A80", 0, -.17, .02, 1, .5, .82).b("bola", "#27A093", 0, -.05, .27, .62, .3, .3));
    bagian("mata", kepala, 0, .36, .37, t => { for (const s of [-1, 1]) t.b("bola", "#FFFFFF", s * .19, 0, 0, .23, .27, .12).b("bola", "#20140E", s * .175, -.01, .05, .12, .15, .06).b("bulat", "#FFFFFF", s * .175 + .03, .035, .075, .045, .05, .03); }, false);
    bagian("alis", kepala, 0, .56, .4, t => { for (const s of [-1, 1]) t.b("kotak", "#2B1D17", s * .19, 0, 0, .2, .045, .05, 0, 0, -s * .12); }, false);
    bagian("mulut", kepala, 0, .12, .39, t => t.b("bola", "#7A1F1C", 0, 0, 0, .22, .2, .08).b("bola", "#E8696B", 0, -.05, .02, .13, .08, .06), false);
    bagian("topi", kepala, 0, .62, 0, t => t.b("tabung", "#FFE9BC", 0, .02, .02, 1.3, .07, 1.26).b("tirus", "#FFE9BC", 0, .19, 0, .9, .38, .88).b("tabung", ROMPI, 0, .1, 0, 1.0, .12, .98));
    bagian("tanganKi", badan, .34, 1.16, .04, t => t.b("tirus", "#F7F1E3", 0, -.13, 0, .2, .3, .2).b("tabung", KULIT, -.02, -.3, .12, .14, .3, .14, -1).b("kotak", "#8A4B2D", -.12, -.27, .42, .46, .05, .58, .55).b("kotak", "#D9D9D9", -.12, -.12, .64, .2, .06, .08, .55));
    PM.tumpuk = new T.Mesh(buat(t => t.b("kotak", "#FFFFFF", 0, .5, 0, .4, 1, .5).b("kotak", "#E2711D", -.02, 1, -.12, .26, .03, .04).b("kotak", "#9BB4C4", 0, 1, .02, .28, .03, .03).b("kotak", "#9BB4C4", 0, 1, .12, .28, .03, .03)), MAT); PM.tumpuk.position.set(-.12, -.24, .43); PM.tumpuk.rotation.x = .55; PM.tumpuk.renderOrder = 2; PM.tanganKi.add(PM.tumpuk);
    bagian("tanganKa", badan, -.36, 1.16, 0, t => t.b("tirus", "#F7F1E3", 0, -.13, 0, .2, .3, .2).b("tabung", KULIT, 0, -.36, 0, .13, .28, .13).b("bulat", KULIT, 0, -.52, 0, .17, .17, .17).b("tabung", "#2C5FA8", .02, -.5, .1, .04, .26, .04, 1.2));
    const kaki = t => t.b("tabung", "#2C3E57", 0, -.17, 0, .23, .42, .23).b("tabung", KULIT, 0, -.44, 0, .15, .2, .15).b("bulat", KULIT, 0, -.56, .07, .19, .13, .3).b("kotak", "#2B6CB0", 0, -.625, .06, .22, .05, .4).b("kotak", "#F7F1E3", 0, -.52, .1, .2, .05, .05);
    bagian("kakiKi", badan, .16, .66, 0, kaki); bagian("kakiKa", badan, -.16, .66, 0, kaki);
    const pakai = k => { rambut.visible = !k; kerudung.visible = k; }; let berkerudung = api.ambil("kerudung", false); pakai(berkerudung);

    /* soang: rangka sendi satu, digambar untuk semua soang */
    const MAKS = 8, sendi = {}, SOANG = {};
    { const s = (n, induk, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); induk.add(o); sendi[n] = o; return o; };
      s("badan", RIG, 0, .66, 0); s("l1", sendi.badan, 0, .14, .36); s("l2", sendi.l1, 0, .27, 0); s("l3", sendi.l2, 0, .27, 0); s("kepala", sendi.l3, 0, .27, 0); s("paruh", sendi.kepala, 0, .03, .12); s("ka", sendi.badan, -.27, .13, .14); s("ki", sendi.badan, .27, .13, .14); s("k1", RIG, .17, .42, 0); s("k2", RIG, -.17, .42, 0);
      const PT = "#FBF7EA", JG = "#F28A1C", sayap = s => t => t.b("bola", PT, s * .28, 0, -.03, .66, .13, .5).b("intan", "#E9E2CF", s * .66, 0, -.08, .72, .08, .26, 0, s * .1).b("intan", "#DCD3BC", s * .6, -.01, -.24, .7, .07, .24, 0, s * .35).b("intan", "#CFC5AC", s * .46, -.02, -.34, .6, .06, .22, 0, s * .65);
      const G = { badan: t => t.b("bola", PT, 0, 0, 0, .68, .6, 1.02).b("bola", PT, 0, .07, .28, .54, .56, .56).b("bola", "#E4DCC8", 0, .08, -.26, .56, .4, .6).b("intan", PT, 0, .2, -.58, .42, .2, .5, .5).b("intan", "#DCD3BC", 0, .13, -.62, .3, .14, .44, .3),
        leher: t => t.b("bulat", PT, 0, .14, 0, .25, .42, .25), kepala: t => t.b("bola", PT, 0, .08, .03, .33, .31, .4).b("bulat", JG, 0, .05, .3, .19, .11, .34).b("bulat", "#E06A10", 0, .19, .2, .16, .16, .16).b("bulat", "#15100C", .145, .13, .12, .07, .09, .09).b("bulat", "#15100C", -.145, .13, .12, .07, .09, .09).b("kotak", "#3A2A1C", .12, .21, .15, .15, .04, .06, 0, 0, .55).b("kotak", "#3A2A1C", -.12, .21, .15, .15, .04, .06, 0, 0, -.55),
        paruh: t => t.b("bulat", "#D9680F", 0, -.02, .15, .15, .06, .28).b("bulat", "#E8696B", 0, .005, .14, .08, .03, .2), ka: sayap(-1), ki: sayap(1), kaki: t => t.b("tabung", JG, 0, -.2, 0, .08, .36, .08).b("intan", JG, 0, -.39, .1, .34, .06, .42) };
      for (const k in G) SOANG[k] = kembar(buat(G[k]), MAKS * (k === "leher" ? 3 : k === "kaki" ? 2 : 1), MAT, k !== "kaki" && k !== "paruh", k !== "kepala" && k !== "paruh");
      const samar = simpanBuang(siluet.clone()); samar.color.set("#FFF6E1"); ["badan", "leher"].forEach(k => { const b = kembar(SOANG[k].geometry, MAKS * 3, samar, false); b.instanceMatrix = SOANG[k].instanceMatrix; b.renderOrder = 1; SOANG[k].samar = b; }); for (const k in SOANG) SOANG[k].renderOrder = 2; }

    const AYAM = kembar(buat(t => { t.b("bola", "#FFFFFF", 0, .36, 0, .44, .4, .56).b("bulat", "#FFFFFF", 0, .62, .2, .24, .32, .24).b("bulat", "#D83A2E", 0, .8, .2, .08, .16, .2).b("limas", "#F2A93B", 0, .62, .36, .1, .16, .1, Math.PI / 2).b("bulat", "#D83A2E", 0, .52, .32, .07, .1, .06).b("bulat", "#111", .1, .67, .27, .05, .05, .05).b("bulat", "#111", -.1, .67, .27, .05, .05, .05); for (let i = 0; i < 3; i++) t.b("intan", "#6B5B4A", 0, .56 + i * .07, -.32 - i * .02, .1, .16, .44, .7 + i * .25, 0, 0); t.b("bola", "#E9DFD0", .22, .38, -.02, .1, .26, .38).b("bola", "#E9DFD0", -.22, .38, -.02, .1, .26, .38).b("tabung", "#F2A93B", .09, .1, 0, .04, .24, .04).b("tabung", "#F2A93B", -.09, .1, 0, .04, .24, .04); }), 10, MAT, true, true);
    const MOTOR = kembar(buat(t => { for (const z of [-.72, .72]) t.b("tabung", "#2A2622", 0, .32, z, .64, .14, .64, 0, 0, Math.PI / 2).b("tabung", "#C9C3B6", 0, .32, z, .34, .16, .34, 0, 0, Math.PI / 2);
      t.b("kotak", "#D8433A", 0, .56, 0, .26, .3, .9).b("kotak", "#D8433A", 0, .82, .5, .3, .66, .16, -.3).b("kotak", "#2A2622", 0, .78, -.35, .3, .14, .9).b("kotak", "#F7F1E3", 0, .98, .6, .34, .18, .12).b("tabung", "#777", 0, 1.12, .48, .05, .8, .05, 0, 0, Math.PI / 2).b("bulat", "#FFF3C4", 0, .98, .68, .2, .18, .1)
        .b("tirus", "#3E7F9B", 0, 1.16, -.18, .5, .66, .4, .14).b("bola", KULIT, 0, 1.64, -.06, .4, .4, .4).b("bola", "#F2B632", 0, 1.72, -.08, .52, .46, .54).b("kotak", "#2C3E57", 0, 1.67, .17, .36, .15, .1).b("kotak", "#3A3A44", .17, .72, .06, .16, .18, .6).b("kotak", "#3A3A44", -.17, .72, .06, .16, .18, .6);
      for (const s of [-1, 1]) t.b("tabung", "#3E7F9B", s * .3, 1.18, .18, .12, .62, .12, 1.1, 0, 0); t.b("kotak", "#4E8064", 0, 1.02, -.86, .72, .44, .5).b("daun", "#7DBB4C", .15, 1.3, -.86, .4, .3, .4).b("batu", "#E8785A", -.18, 1.3, -.86, .28, .28, .28); }), 2);
    const orang = (baju, kepalaW, gaya) => buat(t => { t.b("tirus", gaya === 1 ? baju : "#5A4A6A", 0, .4, 0, .62, .82, .46).b("tirus", baju, 0, .92, 0, .58, .6, .42).b("bola", KULIT, 0, 1.46, 0, .56, .54, .52).b("bulat", "#1c120c", .11, 1.49, .25, .06, .08, .04).b("bulat", "#1c120c", -.11, 1.49, .25, .06, .08, .04).b("bola", "#7A1F1C", 0, 1.36, .245, .14, .06, .04).b("tirus", baju, .32, .86, .06, .16, .5, .16, -.2);
      if (gaya === 1) t.b("bola", kepalaW, 0, 1.46, -.06, .66, .64, .56).b("tirus", kepalaW, 0, 1.12, 0, .62, .32, .5); else t.b("bola", kepalaW, 0, 1.55, -.05, .6, .5, .54); });
    const WARGA = [["#C2557A", "#F4C2A8", 1], ["#4B8F6B", "#D9D6CF", 0], ["#3F6FA3", "#2B1D17", 0], ["#E0A030", "#7A3E5C", 1], ["#A5533A", "#2B1D17", 0]].map(a => kembar(orang(...a), 1, MAT, false)), LAMBAI = kembar(buat(t => t.b("tirus", "#F2E0B6", 0, .16, 0, .15, .36, .15).b("bulat", KULIT, 0, .4, 0, .17, .19, .17)), 5, MAT, false);
    const PERAHU = [perahuGeo("#2F7F86"), perahuGeo("#C2502E")].map(g => kembar(g, 6));
    const KERTAS = kembar(buat(t => t.b("kotak", "#FFFFFF", 0, 0, 0, .5, .03, .64).b("kotak", "#E2711D", 0, .02, -.2, .34, .02, .06).b("kotak", "#9BB4C4", 0, .02, -.04, .36, .02, .04).b("kotak", "#9BB4C4", 0, .02, .08, .36, .02, .04).b("kotak", "#9BB4C4", 0, .02, .2, .36, .02, .04)), 26);
    const KERUPUK = kembar(buat(t => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; t.b("bulat", i % 2 ? "#FFF3D6" : "#FFE3AE", cos(a) * .27, 0, sin(a) * .27, .3, .14, .3); } t.b("bulat", "#FFF8E6", 0, .02, 0, .42, .12, .42); }), 10);
    const AWAN = kembar(buat(t => [[0, 0, 0, 2.6], [1.3, -.1, .2, 1.8], [-1.3, -.15, .1, 1.9], [.4, .35, -.6, 1.8], [-.5, .1, .8, 1.7]].forEach(a => t.b("daun", "#9FB2BF", a[0], a[1], a[2], a[3], a[3] * .62, a[3]))), 2, simpanBuang(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false })));
    const HUJAN = kembar(simpanBuang(new T.BoxGeometry(.035, .8, .035)), 120, simpanBuang(new T.MeshBasicMaterial({ color: 0xd8eef5, transparent: true, opacity: .6 })), false);
    const JENDELA = kembar(simpanBuang(new T.BoxGeometry(1, 1, 1)), 90, POLOS1, false, true);
    const TANDA = [t => t.b("bola", "#FFE04D", 0, .16, 0, .84, .84, .84).b("tirus", "#FFE04D", 0, -.28, 0, .5, -.4, .5).b("tabung", "#8A8F96", 0, -.56, 0, .34, .26, .34).b("tabung", "#5F646B", 0, -.72, 0, .22, .1, .22).b("bulat", "#FFFFFF", -.18, .32, .28, .2, .24, .12),
      t => t.b("tirus", "#FFF6E1", 0, 0, 0, .84, -.74, .84).b("tabung", "#5A2F16", 0, .36, 0, .74, .06, .74).b("kotak", "#FFF6E1", .56, .06, 0, .3, .1, .14).b("kotak", "#FFF6E1", .66, -.06, 0, .1, .3, .14).b("kotak", "#FFF6E1", .52, -.2, 0, .26, .1, .14).b("tabung", "#E2711D", 0, -.42, 0, 1.15, .08, 1.15).b("bulat", "#FFFFFF", -.12, .66, 0, .14, .34, .14).b("bulat", "#FFFFFF", .14, .78, 0, .13, .32, .13)].map(f => kembar(buat(f), 6, POLOS, false, true));
    const cincinGeo = simpanBuang(new T.RingGeometry(1.05, 1.28, 36).rotateX(-Math.PI / 2)), CINCIN = kembar(cincinGeo, 8, simpanBuang(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthWrite: false, toneMapped: false })), false, true);
    const PIE = new T.Mesh(simpanBuang(new T.CircleGeometry(1.02, 48, Math.PI / 2).rotateX(-Math.PI / 2)), simpanBuang(new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .85, depthWrite: false, toneMapped: false }))); PIE.visible = false; adegan.add(PIE);
    const KOLAMSINAR = kembar(simpanBuang(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), 36, simpanBuang(new T.MeshBasicMaterial(SINAR)), false, true); KOLAMSINAR.renderOrder = 3;
    const titikSinar = (n, ukuran) => { const g = simpanBuang(new T.BufferGeometry()); g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); const p = new T.Points(g, simpanBuang(new T.PointsMaterial(Object.assign({ size: ukuran, vertexColors: true }, SINAR)))); p.frustumCulled = false; p.renderOrder = 4; adegan.add(p); return g.attributes; };
    const HALO = titikSinar(20, 3.4), KUNANG = titikSinar(44, .85), kunang = Array.from({ length: 44 }, () => [antara(-25, 25), antara(.6, 2.6), antara(-17, 25), Math.random() * 9]);
    const air = new T.Mesh(simpanBuang(new T.PlaneGeometry(150, 80).rotateX(-Math.PI / 2)), AIR); air.position.set(0, YAIR, TEPI + 40); air.receiveShadow = true; adegan.add(air);

    /* partikel: debu, cipratan, bulu, uap, kertas warna */
    const NP = 130, PARTIKEL = kembar(simpanBuang(new T.IcosahedronGeometry(.5, 0)), NP, simpanBuang(new T.MeshLambertMaterial({ flatShading: true })), false, true), butir = Array.from({ length: NP }, () => ({ u: 0 })); let kursor = 0;
    function semprot(n, x, y, z, warna, o) { for (let i = 0; i < n; i++) { const b = butir[kursor = (kursor + 1) % NP], a = Math.random() * TAU, k = antara(.3, 1) * (o.sebar || 1); b.x = x + cos(a) * .2; b.y = y; b.z = z + sin(a) * .2; b.vx = cos(a) * k + (o.vx || 0); b.vz = sin(a) * k + (o.vz || 0); b.vy = antara(.5, 1) * (o.naik || 1); b.g = o.g == null ? 5 : o.g; b.s = antara(.6, 1.2) * (o.s || .2); b.u = b.l = antara(.7, 1.2) * (o.umur || .5); b.tipis = o.tipis || 1; PARTIKEL.setColorAt(kursor, wr.set(Array.isArray(warna) ? pilih(warna) : warna)); } PARTIKEL.instanceColor.needsUpdate = true; }
    const debu = (n, x, z, k = 1) => D && z > TEPI ? semprot(n, x, .1, z, "#CDB79A", { sebar: 1.4 * k, naik: 1, s: .16, umur: .35 }) : semprot(n, x, .1, z, ["#E3CDA2", "#D2B886"], { sebar: 1.6 * k, naik: 1.5, s: .26 * k, umur: .5, g: 1.5 });

    /* ================= HUD ================= */
    const gaya = document.createElement("style"); gaya.textContent = CSS; document.head.appendChild(gaya);
    const hud = api.hud(`<div class="kejar-atas"><div class="kejar-kartu" data-k="kues">${GAMBAR.kertas}<span><b>0</b><i>/7</i></span></div>
      <div class="kejar-surya"><svg viewBox="0 0 124 66"><path d="M4 60a58 56 0 0 1 116 0z" fill="#BFE3E6" stroke="#FFF6E1" stroke-width="4"/><circle r="11" fill="#FFC93C" stroke="#fff" stroke-width="2.5"/><path d="M4 60V44c14-7 22 1 34-3s20-6 32 0 26-5 50 2v17z" fill="#FFF6E1"/></svg><b>2:00</b></div>
      <div class="kejar-kartu kejar-kanan"><b>0</b><small></small></div></div><div class="kejar-seru" aria-live="polite"></div>
      <div class="kejar-panah"></div><div class="kejar-panah"></div>${'<div class="kejar-balon"></div>'.repeat(7)}<div class="kejar-tuas" style="opacity:0"><i></i></div>
      <button type="button" class="kejar-tbl kejar-lempar" aria-label="Lempar kerupuk">${GAMBAR.kerupuk}<b>2</b>${api.sentuh ? "" : "<em>K</em>"}</button>
      <button type="button" class="kejar-tbl kejar-dash" aria-label="Lompat cepat">${GAMBAR.lari}${api.sentuh ? "" : "<em>Spasi</em>"}</button>`);
    hud.classList.add("kejar-hud"); const q = s => hud.querySelector(s), semua = s => Array.from(hud.querySelectorAll(s));
    const elKues = q("[data-k=kues]"), elSurya = q(".kejar-surya"), elKanan = q(".kejar-kanan"), elSeru = q(".kejar-seru"), elTuas = q(".kejar-tuas"), elDash = q(".kejar-dash"), elLempar = q(".kejar-lempar"), panah = semua(".kejar-panah"), atas = q(".kejar-atas");
    const [elAda, elTarget, elWaktu, elStok] = ["[data-k=kues] b", "[data-k=kues] i", ".kejar-surya b", ".kejar-lempar b"].map(q);
    panah.forEach(e => { e.innerHTML = GAMBAR.panah; });
    const balon = semua(".kejar-balon").map(el => ({ el, t: 0 })); let kBalon = 0;
    const isiTeks = {}; const tulis = (k, el, v) => { if (isiTeks[k] !== v) { isiTeks[k] = v; el.textContent = v; return true; } };
    function ucap(teks, di, lama = 1.7, jenis = "") { const b = balon[kBalon = (kBalon + 1) % balon.length], p = di(); if (!jenis) balon.forEach(o => { if (o.t > 0 && !o.jenis && jarak(o.di()[0] - p[0], o.di()[2] - p[2]) < 4) { o.t = 0; o.el.style.visibility = "hidden"; } }); b.jenis = jenis; b.di = di; b.t = lama; b.el.className = "kejar-balon " + jenis; b.el.innerHTML = `<span style="--r:${antara(-12, 12).toFixed(0)}deg"></span>`; b.el.firstChild.textContent = teks; b.w = b.el.offsetWidth / 2; }
    const seru = t => { elSeru.textContent = t; elSeru.classList.remove("ada"); void elSeru.offsetWidth; elSeru.classList.add("ada"); };
    const diatas = (o, y) => () => [o.x, (o.y || 0) + y, o.z];

    /* ================= keadaan main ================= */
    const S = { mode: "menu", t: 0, hari: 1, sisa: LAMA, kues: 0, skor: 0, combo: 0, tCombo: 0, kerupuk: 2, di: null, isi: 0, total: 0, comboMaks: 0, lolos: 0, patuk: 0, guncang: 0, tAkhir: 0 }, P = { x: 0, z: -.6, y: 0 };
    let soang = [], ayam = [], motor = [], awan = [], kertas = [], umpan = [], gP, gS, tAlir = 0, tMotor = 6, tNyala = [];
    const alurS = new Int16Array(NX * NZ), alurP = new Int16Array(NX * NZ), arahnya = { x: 0, z: 0 }, tombol = new Set(), tuas = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
    const sel = (x, z) => barisDi(z) * NX + kolomDi(x), dasar = (x, z) => z < TEPI || D.papan.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) ? 0 : YAIR;
    const titikBebas = min => { for (let n = 0; n < 300; n++) { const x = antara(-24, 24), z = antara(-12.5, 23.5); if (alurP[sel(x, z)] >= 0 && jarak(x - P.x, z - P.z) > min) return { x, z }; } return { x: 20, z: -.6 }; };
    const lepasDunia = () => { if (D) { adegan.remove(D.grup); D.geo.forEach(g => g.dispose()); } };
    const pulihkan = () => Object.assign(P, { x: 0, z: -.6, y: 0, vx: 0, vz: 0, arah: .3, fase: 0, dash: 0, isi: 1, jatuh: 0, kebal: 1.5, licin: 0, byur: 0, kopi: 0, panik: 0, gepeng: 0, miring: 0, sx: 0, sz: -.6, basah: false, sorak: 0 });

    function siapkan(h) {
      pulihkan();
      for (let n = 0; n < 9; n++) { lepasDunia(); D = buatDunia(h, Math.floor(Math.random() * 1e9) + 7); gP = kisi(false); alir(gP, 0, -.6, alurP); if (D.rumah.concat(D.warung).every(r => alurP[sel(r.px, r.pz)] >= 0)) break; }
      gS = kisi(true); adegan.add(D.grup); const a = D.atur;
      soang = Array.from({ length: a.soang }, (_, i) => { const p = titikBebas(i ? 11 : 8); return { x: p.x, z: p.z, y: 0, rx: p.x, rz: p.z, a: Math.random() * 6, st: "santai", t: Math.random() * 3, sabar: 2 + i, fase: Math.random() * 9, nada: antara(330, 480), sk: antara(1.05, 1.28), l: [.5, -.35, -.3, .1], sayap: 0, kep: 0, buka: 0, ty: .66, h: 9 }; });
      ayam = Array.from({ length: a.ayam }, () => { let p; do p = titikBebas(5); while (p.z > TEPI && Math.random() < .7); return { x: p.x, z: p.z, y: 0, vy: 0, a: Math.random() * 6, t: Math.random() * 2, w: pilih(["#FFFFFF", "#C27A3E", "#8A5A3A", "#E9C48A"]), put: 0 }; });
      ayam.forEach((c, i) => AYAM.setColorAt(i, wr.set(c.w))); if (AYAM.instanceColor) AYAM.instanceColor.needsUpdate = true;
      soang.forEach((g, i) => { wr.set(i % 3 === 2 ? "#CDBFA8" : "#FFFFFF"); SOANG.badan.setColorAt(i, wr); for (let k = 0; k < 3; k++) SOANG.leher.setColorAt(i * 3 + k, wr); SOANG.ka.setColorAt(i, wr); SOANG.ki.setColorAt(i, wr); }); ["badan", "leher", "ka", "ki"].forEach(k => { SOANG[k].instanceColor.needsUpdate = true; });
      awan = Array.from({ length: a.hujan }, (_, i) => ({ x: i ? 16 : -16, z: i ? -8 : 8, vx: antara(.7, 1.2) * (i ? -1 : 1), vz: antara(-.6, .6) })); motor = []; kertas = []; umpan = []; tNyala = []; tMotor = 7;
      butir.forEach(b => { b.u = 0; }); D.warung.forEach(w => { w.stok = 1; });
      Object.assign(S, { hari: h, sisa: LAMA, kues: 0, combo: 0, tCombo: 0, di: null, isi: 0, t: 0 }); alir(gS, P.x, P.z, alurS);
      D.rumah.slice().sort((p, r) => jarak(p.px, p.pz + .6) - jarak(r.px, r.pz + .6)).slice(0, 1).forEach(r => nyalakan(r)); for (let i = 1; i < a.nyala; i++) nyalakan();
      fokus.set(P.x, 0, P.z); kunci.jendela = "";
    }
    function nyalakan(r) {
      if (!r) r = D.rumah.filter(c => !c.nyala && S.t - c.akhir > 10 && D.rumah.every(o => !o.nyala || jarak(o.x - c.x, o.z - c.z) > 6)).map(c => [abs(jarak(c.px - P.x, c.pz - P.z) - 13) + Math.random() * 14, c]).sort((a, b) => a[0] - b[0]).map(c => c[1])[0];
      if (!r) { tNyala.push(1); return; } const pakaiSlot = D.rumah.filter(c => c.nyala).map(c => c.slot); r.slot = [0, 1, 2, 3, 4].filter(i => !pakaiSlot.includes(i))[0]; r.nyala = r.lama = D.atur.lamaNyala * antara(.85, 1.15); r.kopi = S.hari + S.total > 1 && Math.random() < .24; r.muncul = 0;
    }
    const padamkan = r => { r.nyala = 0; r.akhir = S.t; tNyala.push(antara(.6, 2)); };
    const mulutRumah = r => () => [r.x, r.f + 2.5, r.z + 2.8];
    const tambahSkor = (n, di, teks) => { S.skor += n; ucap((teks ? teks + " " : "") + "+" + n, di, 1.1, "poin"); };

    function selesaiWawancara(r) {
      S.kues++; S.total++; S.combo++; S.tCombo = 16; S.comboMaks = Math.max(S.comboMaks, S.combo); const kali = Math.min(5, S.combo);
      tambahSkor(100 * kali, diatas({ x: P.x, z: P.z }, 2.6), kali > 1 ? "x" + kali : ""); bunyi.main(kali > 2 ? "combo" : "ambil"); api.getar(25); P.sorak = .6; P.gepeng = .25;
      semprot(12, P.x, 1.6, P.z, ["#FFFFFF", "#FFD94A", "#F0641E", "#58B5A6"], { sebar: 3, naik: 4.5, s: .16, umur: .8, g: 9 });
      if (r.kopi) { P.kopi = 7; ucap(pilih(KATA.kopi), mulutRumah(r), 2); bunyi.nada(520, .3, "sine", .12, .1, 1040); } else ucap(pilih(KATA.selesai), mulutRumah(r), 1.8);
      soang.forEach(g => { if (jarak(g.x - r.px, g.z - r.pz) < 6.5 && g.st !== "makan") ganti(g, "kabur", 1.7); }); /* tuan rumah menghalau soang */
      padamkan(r); S.di = null; S.isi = 0; elKues.classList.remove("denyut"); void elKues.offsetWidth; elKues.classList.add("denyut"); if (S.kues >= D.atur.target) usai(true);
    }
    const titikDekat = (x, z) => { for (let c = 0; c < 40; c++) { const a = Math.random() * TAU, j = antara(1.7, 3.4 + c * .1), p = { x: x + cos(a) * j, z: z + sin(a) * j }; if (alurP[sel(p.x, p.z)] >= 0) return p; } return { x: P.x, z: P.z }; };
    function tumpah(n) { n = Math.min(n, S.kues); S.kues -= n; for (let i = 0; i < n; i++) kertas.push(Object.assign(titikDekat(P.x, P.z), { x0: P.x, z0: P.z, t: 0, u: 18, a: Math.random() * 6 })); }
    function celaka(dx, dz, n, kata, lama) { const l = jarak(dx, dz) || 1; P.jatuh = P.jatuh0 = lama; P.kebal = lama + 1.5; P.vx = dx / l * 5; P.vz = dz / l * 5; P.dash = 0; S.combo = 0; S.isi = 0; tumpah(n); S.guncang = diam ? 0 : .5; api.getar(90); bunyi.main("tabrak"); ucap(kata, diatas(P, 2.7), 1.2); semprot(9, P.x, .8, P.z, ["#FFFFFF", "#E3CDA2"], { sebar: 3.4, naik: 3.4, s: .22, umur: .55, g: 7 }); }
    const ganti = (g, st, t) => { if (g.bawa && st !== "maling" && st !== "bangga") { g.bawa.soang = null; g.bawa = null; } g.st = st; g.t = t; g.kena = false; };
    function honk(g, teks) {
      const d = jarak(g.x - P.x, g.z - P.z); if (teks) ucap(pilih(KATA.honk), diatas(g, 3.1), .95, "keras"); if (d > 22) return;
      const c = bunyi.konteks(), k = bunyi.keluar(); if (!c || !k) return; const vol = .7 * jepit(1.2 - d / 18, .06, 1);
      for (let i = 0; i < (teks && Math.random() < .5 ? 2 : 1); i++) { const t = c.currentTime + i * .2, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(), n = g.nada * antara(.94, 1.08); o.type = "sawtooth"; o2.type = "square";
        [o, o2].forEach((x, j) => { const m = j ? 1.013 : 1; x.frequency.setValueAtTime(n * .72 * m, t); x.frequency.linearRampToValueAtTime(n * 1.12 * m, t + .045); x.frequency.exponentialRampToValueAtTime(n * .62 * m, t + .23); x.connect(f); x.start(t); x.stop(t + .26); });
        f.type = "bandpass"; f.Q.value = 2.6; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1350, t + .05); f.frequency.linearRampToValueAtTime(640, t + .23); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .018); v.gain.linearRampToValueAtTime(vol * .75, t + .15); v.gain.exponentialRampToValueAtTime(.001, t + .25); f.connect(v); v.connect(k); }
    }
    const petok = k => [0, .07, .13, .22].forEach((t, i) => bunyi.nada(antara(700, 900) + (i === 3 ? 380 : 0), .07, "sawtooth", .07 * k, t, 520));

    /* geser benda dengan tabrakan; mengembalikan true bila tertahan */
    function geser(o, dx, dz, r, lompat) {
      let x = o.x + dx, z = o.z + dz, kena = false;
      for (let u = 0, lagi = true; u < 2 && lagi; u++) { lagi = false; /* putaran kedua: dorongan pagar jangan sampai memasukkan ke rumah sebelahnya */
      for (const k of D.halangan) { if (lompat && k.rendah) continue;
        if (k.r) { const ax = x - k.x, az = z - k.z, d = jarak(ax, az), m = k.r + r; if (d < m && d > .001) { x = k.x + ax / d * m; z = k.z + az / d * m; kena = lagi = true; } }
        else { const cx = jepit(x, k.x0, k.x1), cz = jepit(z, k.z0, k.z1), ax = x - cx, az = z - cz, d = jarak(ax, az); if (d >= r) continue; kena = lagi = true;
          if (d > .0001) { x = cx + ax / d * r; z = cz + az / d * r; } else { const s = [x - k.x0, k.x1 - x, z - k.z0, k.z1 - z], n = s.indexOf(Math.min(...s)); if (n === 0) x = k.x0 - r; else if (n === 1) x = k.x1 + r; else if (n === 2) z = k.z0 - r; else z = k.z1 + r; } } } }
      o.nx = x; o.nz = z; return kena;
    }
    const mainkan = () => { S.mode = "main"; P.kebal = 1.5; seru("Hari " + S.hari + "\nTarget " + D.atur.target); bunyi.main("menang"); };

    let mintaDash = 0, mintaLempar = 0; /* permintaan disimpan sebentar supaya tombol yang ditekan sedikit terlalu cepat tetap jalan */
    function pemain(dt, ix, iz) {
      const jalan = S.mode === "main"; let l = jarak(ix, iz); if (l > 1) { ix /= l; iz /= l; l = 1; } if (!jalan || P.jatuh > 0 || P.byur > 0) ix = iz = l = 0;
      P.kopi -= dt; P.kebal -= dt; P.licin -= dt; P.isi = Math.min(1, P.isi + dt / (P.kopi > 0 ? .9 : 1.45)); P.gepeng = kejarNilai(P.gepeng, 0, 12, dt); P.sorak -= dt;
      const basah = awan.some(a => jarak(a.x - P.x, a.z - P.z) < 3.4); if (basah && !P.basah) ucap("Hujan lokal!", diatas(P, 2.7), 1.2); P.basah = basah;
      if (P.byur > 0) { P.byur -= dt; P.vx = P.vz = 0; P.y = YAIR - .75 + sin(S.t * 6) * .08; if (P.byur <= 0) { P.x = P.sx; P.z = P.sz; P.y = 0; P.kebal = 1.6; semprot(10, P.x, .6, P.z, "#BFE6EA", { sebar: 2.4, naik: 3, s: .16, g: 9 }); } return; }
      if (P.dash <= 0 && !bolehInjak(P.x, P.z)) mendarat(); /* kena soang saat melompat di atas air */
      if (mintaDash > 0 && jalan && P.isi >= 1 && P.jatuh <= 0 && P.dash <= 0) { const a = l > .15 ? Math.atan2(ix, iz) : P.arah; P.arah = a; P.dash = .38; P.isi = mintaDash = 0; P.vx = sin(a) * 13.4; P.vz = cos(a) * 13.4; P.gepeng = -.3; bunyi.main("loncat"); debu(8, P.x, P.z); }
      const maks = 6.5 * (P.kopi > 0 ? 1.35 : 1) * (basah ? .62 : 1);
      if (P.dash > 0) { P.dash -= dt; P.y = sin(Math.PI * jepit(1 - P.dash / .38, 0, 1)) * 1.15; if (P.dash <= 0) mendarat(); }
      else { const laju = P.jatuh > 0 ? 5 : P.licin > 0 ? .8 : l ? 11 : 15, k = 1 - Math.exp(-laju * dt); P.vx += (ix * maks - P.vx) * k; P.vz += (iz * maks - P.vz) * k; P.y = kejarNilai(P.y, 0, 18, dt); }
      const v = jarak(P.vx, P.vz), udara = P.dash > 0;
      if (v > .5 && P.jatuh <= 0) { const b = beda(P.arah, Math.atan2(P.vx, P.vz)); P.miring = kejarNilai(P.miring, jepit(b * 2, -1, 1), 9, dt); P.arah += b * Math.min(1, 14 * dt); } else P.miring = kejarNilai(P.miring, 0, 9, dt);
      const tabrak = geser(P, P.vx * dt, P.vz * dt, .4, udara); let x = P.nx, z = P.nz;
      if (udara) { x = jepit(x, -25.8, 25.8); z = jepit(z, -18.4, 24.6); } else if (!bolehInjak(x, z)) { /* tepi papan: meluncur di pinggir, dan digeser pelan ke mulut jembatan yang dekat */
        const tegak = abs(iz) > abs(ix), s = 2.8 * dt, ke = f => ([1, -1].find(f) || 0) * s;
        if (bolehInjak(x, P.z)) { if (tegak) x += ke(k => bolehInjak(x + k * .5, z)); z = P.z; } else if (bolehInjak(P.x, z)) { if (!tegak) z += ke(k => bolehInjak(x, z + k * .5)); x = P.x; } else if (tegak) { x = P.x + ke(k => bolehInjak(P.x + k * .5, z)); z = P.z; } else { z = P.z + ke(k => bolehInjak(x, P.z + k * .5)); x = P.x; }
        if (!bolehInjak(x, z)) { x = P.x; z = P.z; } }
      if (tabrak && v > 5) { P.vx = (x - P.x) / Math.max(dt, .001); P.vz = (z - P.z) / Math.max(dt, .001); }
      P.x = x; P.z = z; if (!udara && bolehInjak(x, z) && !gP[sel(x, z)]) { P.sx = x; P.sz = z; }
      if (P.jatuh > 0) { P.jatuh -= dt; return; }
      const fl = P.fase; P.fase += v * dt * 1.75; if (!udara && v > 3.5 && Math.floor(P.fase / Math.PI) !== Math.floor(fl / Math.PI)) { debu(2, P.x, P.z, .7); bunyi.derau(.03, .05, P.z > TEPI ? 500 : 1500); if (P.kopi > 0) semprot(2, P.x, 1.9, P.z, "#FFF6E1", { naik: 1.6, g: -1, s: .2, sebar: .5 }); }
      if (!udara && P.licin < -1 && v > 2.5 && D.licin.some(q => abs(q.x - P.x) < 1.1 && abs(q.z - P.z) < .75)) { P.licin = .75; P.vx *= 1.3; P.vz *= 1.3; ucap("Licin!", diatas(P, 2.7), .9); bunyi.nada(900, .4, "sine", .12, 0, 260); semprot(8, P.x, .1, P.z, "#BFE6EA", { sebar: 3, naik: 2.4, s: .14, g: 9 }); }
    }
    function mendarat() {
      P.y = 0; P.gepeng = .32;
      if (!bolehInjak(P.x, P.z)) { let k = null; for (let j = .2; j < 1 && !k; j += .2) for (let i = 0; i < 12; i++) { const x = P.x + cos(i / 12 * TAU) * j, z = P.z + sin(i / 12 * TAU) * j; if (bolehInjak(x, z)) { k = [x, z]; break; } }
        if (k) { P.x = k[0]; P.z = k[1]; } else { P.byur = 1.15; P.jatuh = 0; S.combo = 0; bunyi.derau(.5, .5, 900); bunyi.nada(300, .4, "sine", .2, 0, 70); ucap("Byur!", () => [P.x, 1.4, P.z], 1.1, "keras"); semprot(26, P.x, YAIR + .2, P.z, ["#DDF3F2", "#A9DAD6", "#FFFFFF"], { sebar: 3.4, naik: 7, s: .3, umur: .8, g: 12 }); api.getar(60); return; } }
      debu(9, P.x, P.z, 1.2); bunyi.derau(.07, .22, 420); const b = D.papan.find(p => p.perahu != null && P.x > p.x0 && P.x < p.x1 && P.z > p.z0 && P.z < p.z1); if (b) D.perahu[b.perahu].oleng = 1;
    }
    function lempar() {
      if (S.kerupuk < 1) { bunyi.nada(200, .1, "square", .06); ucap("Kerupuk habis, ke warung dulu", diatas(P, 2.7), 1.2); return; }
      const dekat = soang.map(g => ({ g, d: jarak(g.x - P.x, g.z - P.z) - (g.st === "kejar" || g.st === "patuk" ? 6 : 0) })).filter(o => o.d < 8 && o.g.st !== "makan" && o.g.st !== "kabur").sort((a, b) => a.d - b.d)[0]; let x = P.x + sin(P.arah) * 5, z = P.z + cos(P.arah) * 5;
      if (dekat) { const g = dekat.g, l = jarak(g.x - P.x, g.z - P.z) || 1; x = g.x + (g.x - P.x) / l * 2.4; z = g.z + (g.z - P.z) / l * 2.4; if (gS[sel(x, z)]) { x = g.x; z = g.z; } }
      S.kerupuk--; umpan.push({ x0: P.x, z0: P.z, x, z, t: 0, sisa: 3 }); bunyi.nada(420, .25, "triangle", .14, 0, 900); P.lempar = .3;
    }

    function gerakSoang(g, dt) {
      const dx = P.x - g.x, dz = P.z - g.z, d = jarak(dx, dz) || 1, a = D.atur, jalan = S.mode === "main"; g.t -= dt; g.sabar -= dt; g.h -= dt; let tx = 0, tz = 0, v = 0;
      if (g.st === "santai") {
        if (g.t <= 0) { g.t = antara(1.4, 3.6); const s = Math.random() * TAU; g.tx = g.rx + cos(s) * 3.2; g.tz = g.rz + sin(s) * 3.2; g.jln = Math.random() < .65; }
        if (g.jln) { tx = g.tx - g.x; tz = g.tz - g.z; v = 1.4; if (jarak(tx, tz) < .4) g.jln = false; }
        if (jalan && d < a.lihat && P.kebal <= 0 && P.byur <= 0 && g.sabar <= 0) { ganti(g, "siaga", a.siaga); honk(g, true); }
      } else if (g.st === "siaga") { tx = dx; tz = dz; if (g.t <= 0) ganti(g, "kejar", antara(6, 8) - (S.hari < 2 ? 1.5 : 0)); }
      else if (g.st === "kejar") {
        if (d < 2.4) { tx = dx; tz = dz; } else { arahAlir(alurS, g.x, g.z, arahnya); tx = arahnya.x; tz = arahnya.z; }
        for (const o of soang) if (o !== g) { const e = jarak(o.x - g.x, o.z - g.z); if (e < 1.5 && e > .01) { tx += (g.x - o.x) / e * .7; tz += (g.z - o.z) / e * .7; } }
        v = a.laju * (g.y < -.5 ? .82 : 1); if (g.h <= 0) { g.h = antara(1.1, 2.4); honk(g, Math.random() < .45); }
        if (!jalan || P.byur > 0) { ganti(g, "santai", 1); g.sabar = 3; } else if (d < 1.55 && P.y < .6 && P.kebal <= 0) ganti(g, "patuk", .36);
        else if (g.t <= 0 || d > a.lihat * 1.9) { S.lolos++; tambahSkor(50, diatas(g, 2.4), "Lolos!"); bunyi.nada(660, .1, "triangle", .12); ganti(g, "capek", 2.4); }
      } else if (g.st === "patuk") { tx = dx; tz = dz; v = g.t > .2 ? .6 : 7;
        if (!g.kena && g.t < .16 && d < 1.5 && P.y < .6 && P.kebal <= 0 && P.jatuh <= 0) { g.kena = true; S.patuk++; celaka(dx, dz, S.kues > 5 ? a.hilang : Math.min(2, a.hilang), pilih(KATA.kaget), .85); honk(g); semprot(8, g.x, 1, g.z, "#FFFFFF", { sebar: 2, naik: 3, s: .24, umur: 1.1, g: 3, tipis: .3 }); const k = kertas[kertas.length - 1]; if (k && !k.t && !k.soang) { k.soang = g; g.bawa = k; } }
        if (g.t <= 0) ganti(g, g.kena ? "bangga" : "kejar", g.kena ? (g.bawa ? 1.1 : 2.2) : 3); }
      else if (g.st === "makan") { const k = g.u; if (!k || k.sisa <= 0) { ganti(g, "santai", 1); g.sabar = 3; } else { tx = k.x - g.x; tz = k.z - g.z; const j = jarak(tx, tz); v = j > .95 ? 6 : 0; if (j < 1.2 && k.t >= 1) { k.sisa -= dt; if (Math.random() < dt * 9) { bunyi.derau(.04, .16, 3200); semprot(2, k.x, .2, k.z, "#FFF3D6", { sebar: 1.6, naik: 2.4, s: .1, g: 9 }); } } } }
      else if (g.st === "maling") { /* gantian: soang lari membawa kuesioner, pemain mengejar */
        const k = g.bawa, s = sin(S.t * 1.3 + g.fase * .02) * .7; tx = -dx / d + dz / d * s; tz = -dz / d - dx / d * s; v = d < 7 ? 5.2 : 2; k.x = k.x0 = g.x; k.z = k.z0 = g.z; k.t = 1; k.u = 14; if (g.h <= 0) { g.h = 1.5; ucap("Hmmpf!", diatas(g, 2.2), .8, "keras"); bunyi.nada(g.nada * .6, .16, "sawtooth", .09, 0, g.nada * .45); }
        const rebut = g.t < 5.3 && d < 1.35 && P.jatuh <= 0 && P.byur <= 0; if (rebut) { k.x = P.x; k.z = P.z; tambahSkor(50, diatas(g, 2.2), "Rebut!"); honk(g, true); } if (rebut || g.t <= 0) { if (!rebut && gP[sel(g.x, g.z)]) { const b = titikDekat(g.x, g.z); k.x = b.x; k.z = b.z; k.x0 = g.x; k.z0 = g.z; k.t = 0; } k.soang = g.bawa = null; g.sabar = 4; ganti(g, rebut ? "kabur" : "santai", 1.6); } }
      else if (g.st === "kabur") { tx = -dx; tz = -dz; v = 6.4; if (g.t <= 0) { ganti(g, "santai", 1); g.sabar = 3; } }
      else if (g.t <= 0) { g.sabar = g.st === "bangga" ? 4 : 2.5; if (g.bawa) ganti(g, "maling", 6); else ganti(g, "santai", 1.5); }
      if (g.st === "bangga" && g.h <= 0) { g.h = .7; honk(g, Math.random() < .5); }
      const l = jarak(tx, tz); if (l > .01) { g.a += beda(g.a, Math.atan2(tx, tz)) * Math.min(1, dt * (g.st === "kejar" ? 9 : 7)); g.v = kejarNilai(g.v || 0, v, 7, dt); } else g.v = kejarNilai(g.v || 0, 0, 9, dt);
      if (g.v > .05) { const f = /kejar|kabur|makan|maling/.test(g.st) ? .75 : 1, gx = campur(sin(g.a), l > .01 ? tx / l : 0, f * .5), gz = campur(cos(g.a), l > .01 ? tz / l : 0, f * .5); if (geser(g, gx * g.v * dt, gz * g.v * dt, .38) && g.st === "santai") g.jln = false; g.x = jepit(g.nx, -25.8, 25.8); g.z = jepit(g.nz, -18.4, 25); if (g.st !== "santai") { g.rx = g.x; g.rz = g.z; } }
      if (d < 1.05 && P.y < .6) { g.x = P.x - dx / d * 1.05; g.z = P.z - dz / d * 1.05; } /* jangan sampai menumpuk dengan pemain */
      const y = dasar(g.x, g.z) < 0 ? YAIR - .3 : 0; if (y < -.5 && g.y > -.3) semprot(7, g.x, YAIR + .1, g.z, "#DDF3F2", { sebar: 2, naik: 3, s: .2, g: 9 }); g.y = kejarNilai(g.y, y, 9, dt);
    }

    function logika(dt, ix, iz) {
      S.t += dt; let jalan = S.mode === "main"; const a = D.atur;
      if (jalan) { S.sisa = Math.max(0, S.sisa - dt); if (S.combo && (S.tCombo -= dt) <= 0) S.combo = 0; }
      if (mintaLempar > 0 && jalan && P.jatuh <= 0 && P.byur <= 0) { mintaLempar = 0; lempar(); }
      pemain(dt, ix, iz); mintaDash -= dt; mintaLempar -= dt;
      if ((tAlir -= dt) <= 0) { tAlir = .3; alir(gS, P.x, P.z, alurS); }
      soang.forEach(g => gerakSoang(g, dt)); S.dikejar = soang.some(g => (g.st === "kejar" || g.st === "patuk") && jarak(g.x - P.x, g.z - P.z) < 9);
      P.panik = kejarNilai(P.panik, S.dikejar || P.jatuh > 0 || P.byur > 0 ? 1 : 0, 6, dt);

      /* rumah: siapa yang menyala, wawancara */
      if (jalan) {
        for (const r of D.rumah) if (r.nyala) { r.muncul = Math.min(1, r.muncul + dt * 3); if (r !== S.di) r.nyala -= dt; if (r.nyala <= 0) { ucap(pilih(KATA.pergi), mulutRumah(r), 1.7); padamkan(r); } }
        for (let i = tNyala.length - 1; i >= 0; i--) if ((tNyala[i] -= dt) <= 0) { tNyala.splice(i, 1); nyalakan(); }
        const r = P.jatuh <= 0 && P.byur <= 0 && P.dash <= 0 && D.rumah.find(r => r.nyala && jarak(P.x - r.px, P.z - r.pz) < 1.35);
        if (r) { if (S.di !== r) { S.di = r; S.isi = 0; bunyi.main("ketuk"); ucap(pilih(KATA.masuk), mulutRumah(r), 1.5); S.detak = 0; } S.isi += dt / 1.2; if (S.isi * 5 > S.detak) { S.detak++; bunyi.nada(440 + S.detak * 70, .06, "triangle", .08); } if (S.isi >= 1) selesaiWawancara(r); }
        else { S.isi = Math.max(0, S.isi - dt * 1.6); if (!S.isi) S.di = null; }
        for (const w of D.warung) { if (w.stok <= 0 && (w.tunggu -= dt) <= 0) w.stok = 1; if (w.stok > 0 && S.kerupuk < 5 && jarak(P.x - w.px, P.z - w.pz) < 1.7 && P.dash <= 0) { w.stok = 0; w.tunggu = 22; S.kerupuk = Math.min(5, S.kerupuk + 3); ucap(pilih(KATA.warung), () => [w.x, 3.2, w.z + 2], 1.7); bunyi.main("ambil"); } }
        if (!S.sisa && !r) usai(false); /* wawancara yang sudah berjalan boleh dituntaskan */
        jalan = S.mode === "main";
      }

      /* ayam: mondar-mandir, bikin tersandung */
      for (const c of ayam) {
        c.t -= dt; if (c.t <= 0) { c.t = antara(.8, 2.6); c.v = Math.random() < .6 ? antara(.8, 1.7) : 0; c.a += antara(-2, 2); }
        if (c.vy || c.y > 0) { c.vy -= 13 * dt; c.y += c.vy * dt; c.put += dt * 11; c.v = 3; if (c.y <= 0) { c.y = c.vy = c.put = 0; c.t = 0; } }
        if (c.v) { geser(c, sin(c.a) * c.v * dt, cos(c.a) * c.v * dt, .3); if (bolehInjak(c.nx, c.nz)) { c.x = c.nx; c.z = c.nz; } else c.a += 2; }
        if (jalan && !c.y && P.jatuh <= 0 && P.kebal <= 0 && P.y < .35 && jarak(P.vx, P.vz) > 3.6 && jarak(c.x - P.x, c.z - P.z) < .72) { c.vy = 6; c.y = .01; c.a = P.arah + antara(-1, 1); petok(1); celaka(P.vx, P.vz, 1, "Eh, ayam!", .7); semprot(6, c.x, .6, c.z, c.w, { sebar: 1.6, naik: 3, s: .2, umur: 1, g: 3, tipis: .3 }); }
      }

      /* motor lewat di jalan besar */
      if (jalan && (tMotor -= dt) <= 0 && motor.length < 2) { tMotor = a.motor * antara(.8, 1.2); const s = Math.random() < .5 ? 1 : -1; motor.push({ x: -34 * s, z: s > 0 ? -9.1 : -10.4, s, v: antara(8.5, 10) + S.hari * .3 }); if (P.z < -6) { seru("Awas motor!"); } [0, .2].forEach(t => bunyi.nada(587, .15, "square", P.z < -4 ? .09 : .03, t)); }
      for (let i = motor.length - 1; i >= 0; i--) { const m = motor[i]; m.x += m.s * m.v * dt; m.b = (m.b || 0) - dt; const d = jarak(m.x - P.x, m.z - P.z); if (d < 16 && m.b <= 0) { m.b = .075; bunyi.nada(78, .05, "square", .07 * (1 - d / 17)); }
        if (jalan && abs(m.x - P.x) < 1.15 && abs(m.z - P.z) < .72 && P.kebal <= 0 && P.y < .9) { celaka(m.s, P.z - m.z || .5, Math.min(2, a.hilang), "Aduh!", .9); ucap("Maaf, Kak! Permisi!", () => [m.x, 2.6, m.z], 1.6); } if (abs(m.x) > 36) motor.splice(i, 1); }
      for (const w of awan) { w.x += w.vx * dt; w.z += w.vz * dt; if (abs(w.x) > 21) w.vx = -abs(w.vx) * Math.sign(w.x); if (w.z > 21 || w.z < -13) w.vz = -w.vz; }

      /* kuesioner tercecer dan kerupuk umpan */
      for (let i = kertas.length - 1; i >= 0; i--) { const k = kertas[i]; if (k.soang) continue; k.t = Math.min(1, k.t + dt * 1.8); k.u -= dt; if (k.t >= 1 && jalan && P.jatuh <= 0 && jarak(k.x - P.x, k.z - P.z) < 1.05) { S.kues++; kertas.splice(i, 1); bunyi.nada(880, .09, "triangle", .16); ucap("Dapat lagi!", diatas(P, 2.6), .7, "poin"); if (S.kues >= a.target) usai(true); } else if (k.u <= 0) kertas.splice(i, 1); }
      for (let i = umpan.length - 1; i >= 0; i--) { const k = umpan[i], t0 = k.t; k.t = Math.min(1, k.t + dt * 2.3); if (t0 < 1 && k.t >= 1) { bunyi.derau(.08, .3, 2600); let n = 0; soang.forEach(g => { if (jarak(g.x - k.x, g.z - k.z) < 8 && g.st !== "makan") { if (g.st === "kejar" || g.st === "patuk") n++; ganti(g, "makan", 9); g.u = k; } }); if (n) { S.lolos += n; tambahSkor(50 * n, () => [k.x, 1.9, k.z], "Kena umpan!"); } } k.sisa -= dt * .25; if (k.sisa <= 0) umpan.splice(i, 1); }
      for (const b of butir) if (b.u > 0) { b.u -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
      if (S.mode === "akhir" && (S.tAkhir -= dt) <= 0 && (!tombol.size || S.tAkhir < -2)) { S.mode = "panel"; S.lanjut(); }
    }

    /* ================= akhir hari dan panel ================= */
    function usai(menang) {
      if (S.mode !== "main") return; S.mode = "akhir"; S.tAkhir = menang ? 1.7 : 2; soang.forEach(g => { if (g.st !== "makan") ganti(g, menang ? "santai" : "bangga", 9); g.sabar = 99; });
      if (menang) { const b = Math.ceil(S.sisa) * 10 + 200 * S.hari; S.bonus = b; S.skor += b; seru("Target beres!"); bunyi.main("menang"); P.sorak = 9; for (let i = 0; i < 3; i++) semprot(16, P.x, 2, P.z, ["#FFD94A", "#F0641E", "#58B5A6", "#FFFFFF", "#F49AB5"], { sebar: 5, naik: 8, s: .2, umur: 1.6, g: 8 }); S.lanjut = panelHari; }
      else { seru("Sudah magrib!"); bunyi.main("kalah"); S.lanjut = panelAkhir; }
    }
    const rinci = d => '<ul class="gm-rincian">' + d.map(x => `<li><span>${x[0]}</span><b>${x[1]}</b></li>`).join("") + "</ul>", angka = n => api.host.angka(n);
    function panelHari() { const h = S.hari; api.overlay({ kecil: "Hari " + h + " selesai", judul: pilih(["Target beres sebelum magrib!", "Rapi. Semua kuesioner masuk.", "Mantap, lapangan aman!"]), isi: `<div class="kejar-isi"><div class="gm-angka">${angka(S.skor)}</div>` + rinci([["Bonus sisa waktu dan hari", "+" + angka(S.bonus)], ["Lolos dari soang", S.lolos + " kali"], ["Besok", hariKe(h + 1).soang + " soang, target " + hariKe(h + 1).target]]) + "</div>", tombol: [{ teks: "Lanjut hari " + (h + 1), utama: true, aksi: () => { S.kerupuk = Math.max(2, S.kerupuk); siapkan(h + 1); mainkan(); } }] }); }
    function panelAkhir() {
      const r = api.skor.simpan(S.skor), gelar = S.patuk === 0 && S.total > 4 ? "Pawang soang" : S.patuk > 5 ? "Langganan dipatuk soang" : S.hari > 3 ? "Andalan lapangan" : S.hari > 1 ? "Petugas tangguh" : "Petugas pemanasan";
      api.overlay({ kecil: r.rekor ? "Rekor baru!" : r.pertama ? "Skor pertamamu" : "Rekormu " + angka(r.terbaik), judul: "Magrib tiba, saatnya pulang", isi: `<div class="kejar-isi"><div class="gm-angka">${angka(S.skor)}</div><p>Gelar hari ini: <b>${gelar}</b></p>` + rinci([["Sampai hari ke-" + S.hari, S.kues + " dari " + D.atur.target], ["Total wawancara", S.total], ["Beruntun terbaik", "x" + S.comboMaks], ["Lolos / dipatuk soang", S.lolos + " / " + S.patuk]]) + "</div>",
        tombol: [{ teks: "Main lagi", utama: true, aksi: () => { mulaiBaru(); mainkan(); } }, { teks: "Salin hasil", tetap: true, aksi: () => api.bagikan(`Kejar Responden di PINTU Kukar: skor ${angka(S.skor)}, sampai hari ke-${S.hari}, ${S.total} wawancara, lolos dari soang ${S.lolos} kali, dipatuk ${S.patuk} kali. Gelar: ${gelar}. Ada yang bisa lebih tinggi?`) }, { teks: "Keluar", aksi: () => { location.hash = "#/main"; } }] });
    }
    const mulaiBaru = () => { Object.assign(S, { mode: "menu", skor: 0, total: 0, comboMaks: 0, lolos: 0, patuk: 0, kerupuk: 2 }); siapkan(1); };
    function panelAwal() {
      const rek = api.skor.terbaik(); api.overlay({ kecil: rek ? "Rekormu " + angka(rek) : "Aksi kampung tepi sungai", judul: "Kejar Responden", isi: '<div class="kejar-isi"><p>Datangi rumah yang lampunya menyala dan tunggu di lingkaran sampai penuh. Penuhi target sebelum magrib, dan jangan sampai dipatuk soang.</p><div class="kejar-cara">' + (api.sentuh ? "<b>Jempol kiri</b><span>Geser di mana saja untuk lari</span><b>Tombol oranye</b><span>Lompat: hindari soang, pagar, celah air</span><b>Kerupuk</b><span>Lempar untuk mengalihkan soang</span>" : "<b>WASD / panah</b><span>Lari</span><b>Spasi</b><span>Lompat: hindari soang, pagar, celah air</span><b>K atau E</b><span>Lempar kerupuk untuk mengalihkan soang</span>") + '</div><div class="kejar-pilih"><span>Petugas</span><button type="button" data-p="0">Topi</button><button type="button" data-p="1">Kerudung</button></div></div>', tombol: [{ teks: "Mulai", utama: true, aksi: mainkan }] });
      const t = Array.from(api.wadah.parentNode.querySelectorAll(".kejar-pilih button")), tandai = () => t.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === berkerudung))); tandai();
      t.forEach((b, i) => b.addEventListener("click", () => { berkerudung = !!i; api.simpan("kerudung", berkerudung); pakai(berkerudung); tandai(); bunyi.main("klik"); }));
    }

    /* ================= masukan ================= */
    api.pada(window, "keydown", e => { const k = e.key.toLowerCase(); if (S.mode === "main" && !e.repeat) { if (k === " ") mintaDash = .3; if (k === "k" || k === "e") mintaLempar = .3; } tombol.add(k); });
    api.pada(window, "keyup", e => tombol.delete(e.key.toLowerCase())); api.pada(window, "blur", () => tombol.clear());
    const gambarTuas = () => { const l = Math.min(1, jarak(tuas.dx, tuas.dy) / 48) * 48, a = Math.atan2(tuas.dy, tuas.dx); elTuas.firstChild.style.transform = `translate(${cos(a) * l}px,${sin(a) * l}px)`; };
    const geserTuas = () => { elTuas.style.left = tuas.x - tuas.kx + "px"; elTuas.style.top = tuas.y - tuas.ky + "px"; };
    const letak = () => { const u = api.ukuran(); if (tuas.id == null) { elTuas.style.left = "86px"; elTuas.style.top = u.h - 100 + "px"; tuas.dx = tuas.dy = 0; gambarTuas(); } };
    api.pada(api.wadah, "pointerdown", e => { const b = e.target.closest && e.target.closest(".kejar-tbl"); if (S.mode !== "main") return; if (b) { e.preventDefault(); b.classList.add("tekan"); setTimeout(() => b.classList.remove("tekan"), 120); if (b === elDash) mintaDash = .3; else mintaLempar = .3; return; }
      if (tuas.id != null && !(e.isPrimary && e.pointerType === "touch") || e.pointerType === "mouse" && e.button) return; /* sentuhan utama baru = yang lama sudah basi */
      const k = api.wadah.getBoundingClientRect(); Object.assign(tuas, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, kx: k.left, ky: k.top }); geserTuas(); gambarTuas(); });
    api.pada(window, "pointermove", e => { if (e.pointerId !== tuas.id) return; tuas.dx = e.clientX - tuas.x; tuas.dy = e.clientY - tuas.y; const l = jarak(tuas.dx, tuas.dy);
      if (l > 62) { const k = 1 - 62 / l; tuas.x += tuas.dx * k; tuas.y += tuas.dy * k; tuas.dx *= 62 / l; tuas.dy *= 62 / l; geserTuas(); } gambarTuas(); }); /* alas tuas ikut jempol, balik arah tetap cepat */
    const lepas = e => { if (e.pointerId === tuas.id) { tuas.id = null; letak(); } }; api.pada(window, "pointerup", lepas); api.pada(window, "pointercancel", lepas); api.pada(api.wadah, "contextmenu", e => e.preventDefault());
    api.onJeda(() => { tombol.clear(); tuas.id = null; letak(); }); api.onLanjut(() => { P.kebal = Math.max(P.kebal, .8); });
    function arahMasukan() {
      if (tuas.id != null) { const l = jarak(tuas.dx, tuas.dy); if (l < 7) return [0, 0]; const k = Math.min(1, l / 44); let a = Math.atan2(tuas.dy, tuas.dx) - YAW; const s = Math.round(a / (Math.PI / 2)) * Math.PI / 2; if (abs(a - s) < .2) a = s; return [cos(a) * k, sin(a) * k]; } /* sedikit bantuan supaya lurus di gang */
      const ada = (...k) => k.some(x => tombol.has(x)) ? 1 : 0; return [ada("d", "arrowright") - ada("a", "arrowleft"), ada("s", "arrowdown") - ada("w", "arrowup")];
    }

    /* ================= suasana, kamera, gambar ================= */
    const SUASANA = [[0, "#BFE4E4", "#FFF0CF", 3.3, 50, "#E4F4F2", "#9C8A62", 1.55], [.34, "#F6DFA8", "#FFD78A", 3.5, 37, "#FFF0CF", "#8E774E", 1.4], [.58, "#F5A96C", "#FFA35A", 3.5, 24, "#FFD6AC", "#7C6554", 1.3], [.8, "#B9729A", "#F58A72", 1.9, 17, "#CDA6CC", "#5A5270", 1.35], [1, "#2C477C", "#86A6EE", 1.15, 26, "#7F9CDC", "#38406A", 1.3]].map(a => a.map((v, i) => typeof v === "string" ? new T.Color(v) : v));
    const w1 = new T.Color(), fokus = V(), kunci = { jendela: "", mutu: false }, layarV = V(), elSuryaBulat = q(".kejar-surya circle"), elSuryaLatar = q(".kejar-surya path"); let malam = 0, arahSurya = V(), jarakKam = 30, lebar = 1, tinggi = 1, putarMenu = 0;
    function suasana(k) {
      let i = 0; while (i < SUASANA.length - 2 && k > SUASANA[i + 1][0]) i++; const a = SUASANA[i], b = SUASANA[i + 1], f = jepit((k - a[0]) / (b[0] - a[0]), 0, 1);
      adegan.background.copy(a[1]).lerp(b[1], f); adegan.fog.color.copy(adegan.background); seri.uLangit.value.copy(adegan.background); surya.color.copy(a[2]).lerp(b[2], f); surya.intensity = campur(a[3], b[3], f);
      langit.color.copy(a[5]).lerp(b[5], f); langit.groundColor.copy(a[6]).lerp(b[6], f); langit.intensity = campur(a[7], b[7], f); const e = campur(a[4], b[4], f) * Math.PI / 180, az = -1.05 + k * .5; arahSurya.set(sin(az) * cos(e), sin(e), cos(az) * cos(e) * .75).normalize(); malam = halus(.56, .88, k);
    }
    const MUTU = [[1.5, 0], [1.15, 1024], [1, 512], [.8, -1]]; let mutu = Math.max(0, api.ambil("mutu", 0) - 1), hitungF = 0, jumlahF = 0, tBingkai = 0;
    function aturMutu(n) { mutu = n; const m = MUTU[n]; if (m[1] < 0) surya.castShadow = false; else if (m[1]) surya.shadow.mapSize.set(m[1], m[1]); if (m[1] && surya.shadow.map) { surya.shadow.map.dispose(); surya.shadow.map = null; } ukur(lebar, tinggi, api.ukuran().dpr); }
    function ukur(w, h, dpr) {
      lebar = w; tinggi = h; gl.setPixelRatio(Math.min(dpr, MUTU[mutu][0])); gl.setSize(w, h, false); kamera.aspect = w / h; const tv = Math.tan(kamera.fov * Math.PI / 360); jarakKam = Math.max(7 / (tv * kamera.aspect), campur(6.8, 8.8, halus(400, 720, h)) / tv); kamera.updateProjectionMatrix();
      adegan.fog.near = jarakKam + 12; adegan.fog.far = jarakKam + 52; const s = surya.shadow.camera, j = jepit(jarakKam * .5, 17, 24); s.left = s.bottom = -j; s.right = s.top = j; s.near = 1; s.far = 90; s.updateProjectionMatrix(); letak();
    }
    const kePx = (x, y, z) => { layarV.set(x, y, z).project(kamera); return [(layarV.x + 1) / 2 * lebar, (1 - layarV.y) / 2 * tinggi]; };
    const dibelakang = (x, y, z) => layarV.set(x, y, z).applyMatrix4(kamera.matrixWorldInverse).z > -8; /* proyeksinya terbalik, jangan dipakai */

    function gambarPemain(dt) {
      const v = jarak(P.vx, P.vz), k = P.jatuh > 0 ? 0 : jepit(v / 6.5, 0, 1.2), f = P.fase, pn = P.panik, t = S.t, u = P.dash > 0, tulis = S.di && S.isi > 0 && v < 2 ? 1 : 0; sosok.position.set(P.x, P.y, P.z);
      if (tulis) P.arah += beda(P.arah, Math.PI) * Math.min(1, dt * 9); sosok.rotation.y = P.arah; sosok.visible = diam || !(P.kebal > 0 && P.jatuh <= 0 && S.mode === "main" && S.t > 2 && t * 12 % 2 < .45);
      const loncat = P.sorak > 0 && !k ? abs(sin(t * 9)) * .5 : 0; badan.position.y = abs(cos(f)) * .13 * k + loncat; badan.scale.set(1 + P.gepeng * .5, 1 - P.gepeng * .6, 1 + P.gepeng * .5);
      badan.rotation.set(u ? .5 : k * .17 + (P.licin > 0 ? -.35 : 0), 0, -P.miring * .16 + sin(f) * .06 * k + (P.licin > 0 ? sin(t * 26) * .2 : 0));
      const j = P.jatuh > 0 ? 1 - P.jatuh / P.jatuh0 : 0, topi = PM.topi; if (P.jatuh > 0) { badan.rotation.x = sin(Math.PI * Math.min(1, j * 1.15)) * -1.55; badan.position.y = sin(Math.PI * j) * .35 + .1; }
      topi.position.y = .62 + (P.jatuh > 0 ? sin(Math.PI * j) * 1.5 : P.byur > 0 ? .1 : abs(sin(f)) * .05 * k); topi.rotation.set(P.jatuh > 0 ? j * TAU : -.06, 0, .05);
      const ay = sin(f); PM.kakiKi.rotation.x = u ? -1.1 : P.jatuh > 0 ? -.6 + sin(t * 30) * .4 : ay * 1.02 * k; PM.kakiKa.rotation.x = u ? 1.1 : P.jatuh > 0 ? -.6 - sin(t * 30) * .4 : -ay * 1.02 * k;
      const angkat = Math.max(pn, P.sorak > 0 ? 1 : 0, P.licin > 0 ? 1 : 0); PM.tanganKa.rotation.set(P.lempar > 0 ? -2.6 + (P.lempar -= dt) * 6 : tulis ? -1.35 + sin(t * 24) * .09 : campur(-ay * 1.05 * k + sin(t * 2) * .05, -2.75 + sin(t * 21) * .4, angkat), tulis ? .75 : 0, tulis ? .2 : campur(-.18, -.35, angkat));
      PM.tanganKi.rotation.set(campur(ay * .28 * k, -.55, pn) - tulis * .25, 0, campur(.12, .3 + sin(t * 23) * .2, pn)); PM.tumpuk.scale.y = .03 + Math.min(S.kues, 14) * .035;
      kepala.rotation.set(tulis ? .22 + sin(t * 8) * .05 : -k * .1, k > .2 ? sin(f) * .05 + pn * sin(t * 7) * .5 : sin(t * .9) * .3, sin(f) * .05 * k); const kd = t % 3.4 < .12 && pn < .5 ? .12 : 1, bm = 1 + pn * .38; PM.mata.scale.set(bm, bm * kd, 1); PM.alis.position.y = .56 + pn * .1; PM.alis.rotation.z = 0; PM.alis.scale.x = 1;
      const mk = pn > .5 ? 1.7 + sin(t * 18) * .3 : P.kopi > 0 || P.sorak > 0 ? 1.1 : .32; PM.mulut.scale.y = kejarNilai(PM.mulut.scale.y, mk, 14, dt); PM.mulut.scale.x = campur(1.15, .95, pn);
      if (pn > .6 && k > .4 && Math.random() < dt * 7) semprot(1, P.x, 2.2, P.z, "#BFE6EA", { sebar: 2, naik: 2, s: .13, g: 8, umur: .4 });
    }
    function gambarSoang(dt) {
      const t = S.t; soang.forEach((g, i) => {
        const v = g.v || 0, st = g.st, lari = st === "kejar" || st === "kabur"; g.fase += dt * (3 + v * 2.6); const ay = sin(g.fase), renang = g.y < -.2; let l = [.42, -.3, -.32, .22], sy = 0, bk = 0, pj = 1, bx = 0;
        if (st === "santai") { if (!g.jln && g.t < 1.5 && !renang) l = [1.25, .55, .45, .1 + sin(t * 9 + i) * .25]; }
        else if (st === "siaga") { l = [-.12, .02, .06, .04]; pj = 1.5; bk = 1; sy = .35 + sin(t * 30) * .1; }
        else if (st === "kejar") { l = [1.05, .22, -.1, -1.1]; pj = 1.3; bk = .5 + .5 * sin(t * 15 + i); sy = .75 + sin(t * 17 + i) * .3; bx = .1; }
        else if (st === "patuk") { l = g.t > .2 ? [-.5, -.5, .5, .5] : [1.42, .1, 0, -1.3]; pj = g.t > .2 ? .9 : 1.75; bk = 1; sy = 1; }
        else if (st === "bangga") { l = [-.25 + sin(t * 10) * .14, .05, .1, .1 - .3 * abs(sin(t * 5))]; pj = 1.25; bk = .5 + .5 * sin(t * 14); sy = 1.05 + sin(t * 20) * .45; }
        else if (st === "makan") l = v > 1 ? [1.0, .2, 0, -1] : [1.35, .65, .5, sin(t * 22 + i) * .4]; else if (st === "maling") { l = [.35, -.1, 0, -.15]; bk = .3; sy = .45 + sin(t * 16) * .2; pj = 1.2; } else if (st === "kabur") { l = [.2, -.1, 0, -.1]; bk = 1; sy = 1 + sin(t * 26) * .5; pj = 1.2; } else if (st === "capek") { l = [1.1, .7, .4, -.3]; bk = .6 + .4 * sin(t * 12); sy = .18; }
        const c = 1 - Math.exp(-13 * dt); for (let k = 0; k < 4; k++) g.l[k] += (l[k] - g.l[k]) * c; g.sayap += (sy - g.sayap) * Math.min(1, c * 1.6); g.buka += (bk - g.buka) * c; g.pj = (g.pj || 1) + (pj - (g.pj || 1)) * c;
        const s = sendi, k = jepit(v / 4, 0, 1.2); RIG.position.set(g.x, g.y + (renang ? sin(t * 2.4 + i) * .05 : 0), g.z); RIG.rotation.y = g.a; RIG.scale.setScalar(g.sk); s.badan.position.y = .66 + abs(ay) * .1 * k; s.badan.rotation.set(bx - (st === "bangga" ? .4 : 0), sin(g.fase) * .08 * k, ay * (renang ? .03 : .2) * Math.max(k, .02));
        const p = .27 * g.pj; s.l1.rotation.x = g.l[0]; s.l2.rotation.x = g.l[1]; s.l3.rotation.x = g.l[2]; s.kepala.rotation.x = g.l[3]; s.l2.position.y = s.l3.position.y = s.kepala.position.y = p; s.paruh.rotation.x = g.buka * .62;
        const lp = campur(1.38, 0, jepit(g.sayap, 0, 1)), kp = g.sayap > .25 ? .25 + sin(t * (lari ? 24 : 18) + i) * .55 * g.sayap : .06; s.ki.rotation.set(0, lp, kp); s.ka.rotation.set(0, -lp, -kp); s.k1.rotation.x = ay * (renang ? 1.1 : .85) * k; s.k2.rotation.x = -ay * (renang ? 1.1 : .85) * k; RIG.updateMatrixWorld(true);
        SOANG.badan.setMatrixAt(i, s.badan.matrixWorld); SOANG.kepala.setMatrixAt(i, s.kepala.matrixWorld); SOANG.paruh.setMatrixAt(i, s.paruh.matrixWorld); SOANG.ka.setMatrixAt(i, s.ka.matrixWorld); SOANG.ki.setMatrixAt(i, s.ki.matrixWorld); SOANG.kaki.setMatrixAt(i * 2, s.k1.matrixWorld); SOANG.kaki.setMatrixAt(i * 2 + 1, s.k2.matrixWorld);
        ["l1", "l2", "l3"].forEach((n, k) => SOANG.leher.setMatrixAt(i * 3 + k, m4.copy(s[n].matrixWorld).scale(s3.set(1, g.pj, 1))));
      });
      for (const k in SOANG) { SOANG[k].count = soang.length * (k === "leher" ? 3 : k === "kaki" ? 2 : 1); SOANG[k].instanceMatrix.needsUpdate = true; if (SOANG[k].samar) SOANG[k].samar.count = SOANG[k].count; }
    }
    function gambarDunia(dt) {
      const t = S.t; ayam.forEach((c, i) => taruh(AYAM, i, c.x, c.y + abs(sin(t * 12 + i)) * (c.v ? .05 : 0), c.z, c.a, .95, .95, .95, c.y ? c.put : c.v ? 0 : .45 * jepit(sin(t * 3 + i * 2) * 3, 0, 1), sin(t * 14 + i) * (c.v ? .1 : 0))); AYAM.count = ayam.length;
      motor.forEach((m, i) => taruh(MOTOR, i, m.x, abs(sin(t * 16)) * .05, m.z, m.s * Math.PI / 2, 1.12)); MOTOR.count = motor.length;
      let a = 0, b = 0; D.perahu.forEach((p, i) => { p.oleng = kejarNilai(p.oleng || 0, 0, 2.2, dt); const y = YAIR + .5 + sin(t * 1.4 + i) * .05 - p.oleng * .14, z = sin(t * 1.1 + i * 2) * .04 + sin(t * 9) * p.oleng * .14; i % 2 ? taruh(PERAHU[1], a++, p.x, y, p.z, 0, 1.18, 1.3, 1, 0, z) : taruh(PERAHU[0], b++, p.x, y, p.z, 0, 1.18, 1.3, 1, 0, z); }); taruh(PERAHU[0], b++, (t * 1.6 + 20) % 90 - 45, YAIR + .22, 28.5, Math.PI / 2, 1.2); PERAHU[0].count = b; PERAHU[1].count = a;
      /* warga, tanda, cincin, jendela */
      const nyala = D.rumah.filter(r => r.nyala); WARGA.forEach(w => { w.count = 0; }); let n = 0, tk = [0, 0], ip = 0, ih = 0; const hp = HALO.position, hc = HALO.color;
      const kolamSinar = (x, y, z, s, w, k) => { taruh(KOLAMSINAR, ip, x, y, z, 0, s); KOLAMSINAR.setColorAt(ip++, wr.set(w).multiplyScalar(k)); }, halo = (x, y, z, w, k) => { hp.setXYZ(ih, x, y, z); wr.set(w).multiplyScalar(k); hc.setXYZ(ih++, wr.r, wr.g, wr.b); };
      nyala.forEach(r => { const m = r.muncul, akhir = r.nyala < 5, kedip = akhir && !diam ? .6 + .4 * sin(t * 12) : 1, u = S.di === r; WARGA[r.slot].count = 1; taruh(WARGA[r.slot], 0, r.x + .1, r.f + (u ? abs(sin(t * 6)) * .04 : 0), r.z + 3.02, sin(t * 2 + r.slot) * .15, 1.06, 1.06 * m, 1.06); taruh(LAMBAI, n, r.x - .24, r.f + 1.22, r.z + 3.08, 0, 1.06, 1.06 * m, 1.06, 0, .5 + sin(t * 9 + r.slot) * .45);
        const i = r.kopi ? 1 : 0; taruh(TANDA[i], tk[i], r.x, r.f + 4.75 + sin(t * 2.6 + r.slot) * .16, r.z + 1.2, i ? sin(t * 1.4) * .5 : t * 1.3, m * (1.02 + .06 * sin(t * 5))); TANDA[i].setColorAt(tk[i]++, wr.setRGB(1, akhir ? .55 * kedip : 1, akhir ? .4 * kedip : 1));
        taruh(CINCIN, n, r.px, .07, r.pz, t * .5, m * (1 + .06 * sin(t * 4))); CINCIN.setColorAt(n++, wr.set(akhir ? "#FF5A36" : r.kopi ? "#FFB066" : "#FFD94A").multiplyScalar(kedip)); kolamSinar(r.px, .08, r.pz - .2, 6.5, "#FFC45C", (.025 + malam * .3) * m); halo(r.x, r.f + 4.75, r.z + 1.2, "#FFCF5A", (.08 + malam * .35) * m * kedip); });
      LAMBAI.count = CINCIN.count = n; TANDA.forEach((k, i) => { k.count = tk[i]; if (k.instanceColor) k.instanceColor.needsUpdate = true; }); CINCIN.instanceColor.needsUpdate = true;
      D.warung.forEach(w => { if (w.stok > 0 && S.kerupuk < 5) { taruh(CINCIN, CINCIN.count, w.px, .07, w.pz, -t * .4, .95); CINCIN.setColorAt(CINCIN.count++, wr.set("#FFF3D6")); } });
      if (malam > .01) { D.lampu.forEach(l => { kolamSinar(l[0], .06, l[2], 6.8, "#FFA54A", malam * .3); halo(l[0], l[1], l[2], "#FFC070", malam * .8); }); motor.forEach(m => kolamSinar(m.x + m.s * 2.8, .07, m.z, 4.6, "#FFE9B0", malam * .4)); }
      KOLAMSINAR.count = ip; KOLAMSINAR.instanceColor.needsUpdate = true; while (ih < hp.count) hc.setXYZ(ih++, 0, 0, 0); hp.needsUpdate = hc.needsUpdate = true;
      let kj = Math.round(malam * 12); D.rumah.forEach((r, i) => { if (r.nyala) kj += 16 * 2 ** i; }); if (kunci.jendela !== kj) { kunci.jendela = kj; let i = 0; D.rumah.forEach(r => r.jendela.forEach((j, x) => { taruh(JENDELA, i, j[0], j[1], j[2], 0, j[3], j[4], j[5]); wr.set(r.nyala ? "#FFE27A" : x === 4 ? r.pintu : "#41606B"); if (!r.nyala && x !== 4) wr.lerp(w1.set("#B9742C"), malam * .8); else if (!r.nyala) wr.multiplyScalar(1 - malam * .6); JENDELA.setColorAt(i++, wr); })); JENDELA.count = i; JENDELA.instanceColor.needsUpdate = true; }
      PIE.visible = !!S.di && S.isi > 0; if (PIE.visible) { PIE.position.set(S.di.px, .09, S.di.pz); PIE.geometry.setDrawRange(0, Math.ceil(jepit(S.isi, 0, 1) * 48) * 3); }
      kertas.forEach((k, i) => { if (k.soang) { const g = k.soang; taruh(KERTAS, i, g.x + sin(g.a) * 1.25 * g.sk, g.y + (g.st === "maling" ? 1.55 : 1.9) * g.sk * .95, g.z + cos(g.a) * 1.25 * g.sk, g.a, 1, 1, 1, 1.2 + sin(t * 14) * .2); return; } const y = k.t < 1 ? .4 + sin(Math.PI * k.t) * 2.3 : dasar(k.x, k.z) + .22 + sin(t * 4 + i) * .06; taruh(KERTAS, i, campur(k.x0, k.x, k.t), y, campur(k.z0, k.z, k.t), k.a + t * (k.t < 1 ? 9 : 1.2), k.u < 4 && t * 8 % 2 < 1 ? .01 : 1.15, 1.15, 1.15, k.t < 1 ? t * 13 : .5); }); KERTAS.count = Math.min(26, kertas.length);
      n = 0; umpan.forEach(k => { const y = k.t < 1 ? 1.4 + sin(Math.PI * k.t) * 2 - k.t * 1.3 : dasar(k.x, k.z) + .16; taruh(KERUPUK, n++, campur(k.x0, k.x, k.t), y, campur(k.z0, k.z, k.t), t * (k.t < 1 ? 14 : 0), 1.5 * jepit(k.sisa / 2 + .25, .3, 1), 1.5, 1.5 * jepit(k.sisa / 2 + .25, .3, 1), k.t < 1 ? .5 : 0); }); D.warung.forEach(w => { if (w.stok > 0 && n < 9) taruh(KERUPUK, n++, w.x, 3.75 + sin(t * 2.4) * .15, w.z + 1.8, t * 1.4, 1.9, 1.9, 1.9, 1.25); }); KERUPUK.count = n;
      awan.forEach((w, i) => taruh(AWAN, i, w.x, 7 + sin(t + i) * .15, w.z - 1.2, i, 1.2)); AWAN.count = awan.length; HUJAN.count = awan.length * 60; for (let i = 0; i < HUJAN.count; i++) { const w = awan[Math.floor(i / 60)], a = i * 2.4, r = Math.sqrt((i % 60) / 60) * 3.2, f = (t * 1.9 + i * .37) % 1; taruh(HUJAN, i, w.x + cos(a) * r, 6.4 - f * 6.4, w.z + sin(a) * r, 0, 1); }
      PARTIKEL.count = 0; butir.forEach((b, i) => { if (b.u > 0) PARTIKEL.count = i + 1; const s = b.u > 0 ? b.s * jepit(b.u / b.l * 1.6, 0, 1) : 0; taruh(PARTIKEL, i, b.x || 0, Math.max(b.y || 0, YAIR), b.z || 0, i, s, s * (b.tipis || 1), s, b.u * 5, b.u * 4); });
      kunang.forEach((k, i) => { const s = malam * jepit(sin(t * 1.7 + k[3] * 3) * 1.3, 0, 1); KUNANG.position.setXYZ(i, k[0] + sin(t * .5 + k[3]) * 1.6, k[1] + sin(t * .8 + k[3] * 2) * .5, k[2] + cos(t * .4 + k[3]) * 1.6); KUNANG.color.setXYZ(i, .85 * s, 1 * s, .3 * s); }); KUNANG.position.needsUpdate = KUNANG.color.needsUpdate = true;
    }
    function gambarHud(dt) {
      const jalan = S.mode === "main" || S.mode === "akhir", a = D.atur; atas.style.opacity = elDash.style.opacity = elLempar.style.opacity = jalan ? 1 : 0; elTuas.style.opacity = !jalan || !api.sentuh && tuas.id == null ? 0 : tuas.id == null ? .5 : 1;
      tulis("k", elAda, S.kues); tulis("tg", elTarget, "/" + a.target); if (tulis("w", elWaktu, Math.floor(Math.ceil(S.sisa) / 60) + ":" + String(Math.ceil(S.sisa) % 60).padStart(2, "0")) && S.mode === "main" && S.sisa < 10.5) bunyi.nada(S.sisa < 4 ? 880 : 660, .08, "square", .07); elSurya.classList.toggle("genting", S.sisa < 20);
      tulis("s", elKanan.firstChild, angka(S.skor)); const c = elKanan.lastChild; if (tulis("c", c, "Beruntun x" + Math.min(5, S.combo))) c.style.display = S.combo > 1 ? "block" : "none"; if (S.combo > 1) c.style.opacity = S.tCombo < 4 ? .55 : 1; if (tulis("r", elStok, S.kerupuk)) elLempar.classList.toggle("habis", !S.kerupuk);
      const isi = Math.round(P.isi * 60) * 6; if (isiTeks.d !== isi) { isiTeks.d = isi; elDash.style.setProperty("--isi", isi + "deg"); }
      const k = 1 - S.sisa / LAMA, sd = campur(100, 2, k) * Math.PI / 180, wl = Math.round(k * 60); if (isiTeks.sr !== wl) { isiTeks.sr = wl; elSuryaBulat.setAttribute("cx", 62 + cos(sd) * 46); elSuryaBulat.setAttribute("cy", 58 - sin(sd) * 42); elSuryaBulat.setAttribute("fill", k > .7 ? "#FF7A3C" : "#FFC93C"); elSuryaLatar.setAttribute("fill", "#" + adegan.background.getHexString()); }
      for (const b of balon) if (b.t > 0) { b.t -= dt; const p = b.di(), e = kePx(p[0], p[1], p[2]), naik = b.el.classList.contains("poin") ? (1.1 - b.t) * 26 : 0; b.el.style.visibility = b.t > 0 && !dibelakang(p[0], p[1], p[2]) && e[1] > -20 && e[1] < tinggi + 60 && e[0] > -60 && e[0] < lebar + 60 ? "visible" : "hidden"; b.el.style.transform = `translate(${jepit(e[0], b.w + 6, lebar - b.w - 6).toFixed(1)}px,${Math.max(e[1] - naik, 96).toFixed(1)}px) translate(-50%,-100%)`; }
      const cari = S.mode === "main" ? D.rumah.filter(r => r.nyala).map(r => { const dx = r.px - fokus.x, dz = r.pz - fokus.z, e = dibelakang(r.px, .5, r.pz) ? [lebar / 2 + (dx * cos(YAW) - dz * sin(YAW)) * 999, tinggi / 2 + (dx * sin(YAW) + dz * cos(YAW)) * 731] : kePx(r.px, .5, r.pz); return { r, x: e[0], y: e[1], d: jarak(r.px - P.x, r.pz - P.z) }; }).sort((a, b) => a.d - b.d) : [], luar = cari.filter(o => o.x < 8 || o.x > lebar - 8 || o.y < 70 || o.y > tinggi - 20), dekat = cari.length && !luar.includes(cari[0]);
      panah.forEach((el, i) => { const o = luar[i]; el.style.display = o ? "block" : "none"; if (!o) return; const cx = lebar / 2, cy = tinggi * .46, dx = o.x - cx, dy = o.y - cy, rx = lebar / 2 - 42, ry1 = dy < 0 ? cy - (tinggi > 480 ? 106 : 74) : tinggi - cy - (api.sentuh && tinggi > 480 ? 150 : 38), s = Math.min(rx / (abs(dx) || 1), ry1 / (abs(dy) || 1)), ang = Math.atan2(dy, dx), g = el.firstChild, px = cx + dx * s, py = cy + dy * s; if (i && jarak(px - panah.x, py - panah.y) < 48) { el.style.display = "none"; return; } panah.x = px; panah.y = py; /* dua rumah searah cukup satu panah */ el.style.transform = `translate(${px}px,${py}px) scale(${i || dekat ? .72 : 1 + .06 * sin(S.t * 6)}) rotate(${ang}rad)`; el.style.opacity = i || dekat ? .75 : 1; g.lastElementChild.style.cssText = `transform:rotate(${-ang}rad);transform-origin:24px 22px`; });
    }
    /* musik kecil: petikan lima nada dan ketukan; lebih cepat saat dikejar */
    let ketuk = 0, langkah = 0, pola = [0, 2, 4, 2, 3, 4, 2, 1];
    function musik(dt) {
      if (S.mode !== "main" || (ketuk -= dt) > .08) return; const cepat = S.dikejar, d = cepat ? .13 : P.kopi > 0 ? .16 : .21, n = [0, 2, 4, 7, 9, 12, 14, 16], i = langkah++, j = Math.max(0, ketuk), dsr = cepat ? 165 : 147;
      if (i % 32 === 0) pola = Array.from({ length: 8 }, () => Math.floor(Math.random() * 8)); if (i % 2 === 0 || cepat && i % 3 === 0) bunyi.nada(dsr * 2 * Math.pow(2, n[pola[(i >> 1) % 8]] / 12), .24, "triangle", .05, j);
      if (i % 8 === 0) bunyi.nada(dsr / 2 * (i % 16 ? 1.5 : 1), .3, "sine", .13, j); if (i % 4 === 2 || cepat) bunyi.derau(.03, .05, cepat ? 2600 : 900); if (malam > .5 && i % 16 === 7) [0, .07, .14].forEach(t => bunyi.nada(4200, .04, "sine", .02, j + t)); ketuk += d;
    }

    function tampil(dt) {
      const m = S.mode === "menu", k = m ? .3 : 1 - S.sisa / LAMA; putarMenu += dt; suasana(k); seri.uT.value = S.t * (diam ? .3 : 1); seri.uMalam.value = malam; senter.intensity = malam * 26; senter.position.set(P.x, 3.1, P.z + .6);
      const lx = P.x + P.vx * .42, lz = P.z + P.vz * .36; fokus.x = kejarNilai(fokus.x, jepit(lx, -20, 20), 3.2, dt); fokus.z = kejarNilai(fokus.z, jepit(lz, -15, 21), 3.2, dt); S.guncang = Math.max(0, S.guncang - dt * 1.6);
      const zoom = S.zoom = kejarNilai(S.zoom || .6, m ? .62 : S.mode === "akhir" ? .8 : S.di ? .93 : 1, 2.4, dt), j = jarakKam * zoom, y = S.yaw = kejarNilai(S.yaw || YAW, YAW + (m && !diam ? sin(putarMenu * .25) * .35 : 0), 5, dt), nd = 47 * Math.PI / 180, g = S.guncang * S.guncang * 2.4; kamera.position.set(fokus.x + sin(y) * cos(nd) * j + sin(S.t * 71) * g, sin(nd) * j + sin(S.t * 83) * g, fokus.z + cos(y) * cos(nd) * j); kamera.lookAt(fokus.x + sin(S.t * 67) * g, 1, fokus.z); kamera.updateMatrixWorld();
      const tx = 2 * surya.shadow.camera.right / surya.shadow.mapSize.x; surya.target.position.set(Math.round(fokus.x / tx) * tx, 0, Math.round(fokus.z / tx) * tx); surya.position.copy(surya.target.position).addScaledVector(arahSurya, 45);
      gambarPemain(dt); gambarSoang(dt); gambarDunia(dt); gambarHud(dt); gl.render(adegan, kamera);
    }
    /* gambar 3D bisa diputus sistem, misalnya HP kehabisan memori atau lama di latar belakang */
    let putus = 0, diberitahu = false; /* 1: gambar hilang, 2: sudah pulih, menunggu pemain */
    api.pada(kanvas, "webglcontextlost", e => { e.preventDefault(); putus = 1; diberitahu = false; }); api.pada(kanvas, "webglcontextrestored", () => { putus = 2; diberitahu = false; });
    function urusPutus() {
      if (S.mode !== "main" && S.mode !== "akhir") { if (putus === 2) putus = 0; return; } if (diberitahu) return; diberitahu = true; tombol.clear(); tuas.id = null; letak();
      api.overlay(putus === 2 ? { judul: "Gambar sudah pulih", isi: "<p>Permainanmu masih di tempat yang sama.</p>", tombol: [{ teks: "Lanjut", utama: true, aksi: () => { putus = 0; P.kebal = Math.max(P.kebal, 1.5); } }] }
        : { judul: "Gambar terhenti sebentar", isi: "<p>Memori gambar perangkat ini sedang penuh. Tunggu sebentar, atau muat ulang gamenya. Skor yang sudah didapat tetap dihitung.</p>", tombol: [{ teks: "Muat ulang", utama: true, aksi: () => { api.skor.simpan(S.skor); location.hash = "#/main"; setTimeout(() => { location.hash = "#/main/kejar"; }, 120); } }, { teks: "Keluar", aksi: () => { api.skor.simpan(S.skor); location.hash = "#/main"; } }] });
    }
    api.onUkur(ukur); if (mutu) aturMutu(mutu); mulaiBaru(); panelAwal();
    api.bingkai(dt => {
      if (putus) return urusPutus();
      const [ix, iz] = arahMasukan(); logika(dt, ix, iz); if (S.mode === "mati") return; musik(dt); tampil(dt);
      /* turunkan mutu gambar kalau perangkat keberatan */
      const kini = performance.now(), lama = Math.min(.5, (kini - tBingkai) / 1000); tBingkai = kini; /* waktu asli; dt dibatasi mesin */
      if (dt && !kunci.mutu && S.t > 1) { hitungF++; jumlahF += lama; if (jumlahF > 2) { if (jumlahF / hitungF > .028 && mutu < MUTU.length - 1) { aturMutu(mutu + 1); api.simpan("mutu", mutu); } hitungF = jumlahF = 0; } }
    });

    if (location.hostname === "localhost") window.__uji = { S, P, gl, adegan, kamera, alurP, get D() { return D; }, get soang() { return soang; }, get gP() { return gP; }, logika, sel, alir, arahAlir, NX, NZ, aturMutu, kunciMutu: () => { kunci.mutu = true; }, detik: x => { S.sisa = LAMA - x; }, menang: () => usai(true), kalah: () => usai(false), hari: h => { siapkan(h); mainkan(); }, dash: () => { mintaDash = .3; }, lempar: () => { mintaLempar = .3; }, tampil, setP: o => Object.assign(P, o), ganti, celaka, nyalakan };

    return { hancurkan() {
      S.mode = "mati"; lepasDunia(); buang.forEach(o => o.dispose && o.dispose()); surya.dispose(); gl.dispose(); gl.forceContextLoss(); gaya.remove(); if (location.hostname === "localhost") delete window.__uji;
    } };
  });
})();
