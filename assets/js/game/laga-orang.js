/* =====================================================================
   PINTU Kukar — game "Adu Jurus", bagian orang: rangka, badan, wajah, gerakan.
   Satu petarung = satu SkinnedMesh + garis tepi + wajah, jadi ringan di HP.
   Model menghadap +Z. Semua sudut pose dalam derajat.
   ===================================================================== */
(function () {
  "use strict";
  const L = window.PINTU_LAGA, TAU = Math.PI * 2, RAD = Math.PI / 180, sin = Math.sin, cos = Math.cos;
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), campur = (a, b, k) => a + (b - a) * k;
  const halus = (a, b, v) => { v = jepit((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* ---------------- rangka ---------------- */
  const TULANG = [["pinggul", -1, 0, .88, 0], ["perut", 0, 0, .1, 0], ["dada", 1, 0, .17, 0], ["leher", 2, 0, .235, -.01], ["kepala", 3, 0, .075, .012],
    ["bahuL", 2, .172, .165, 0], ["sikuL", 5, 0, -.245, 0], ["tanganL", 6, 0, -.225, 0], ["bahuR", 2, -.172, .165, 0], ["sikuR", 8, 0, -.245, 0], ["tanganR", 9, 0, -.225, 0],
    ["pahaL", 0, .092, -.03, 0], ["lututL", 11, 0, -.4, 0], ["kakiL", 12, 0, -.385, 0], ["pahaR", 0, -.092, -.03, 0], ["lututR", 14, 0, -.4, 0], ["kakiR", 15, 0, -.385, 0],
    ["pita1", 4, 0, .2, -.17], ["pita2", 17, 0, 0, -.2], ["pita3", 18, 0, 0, -.2]];
  const B = {}; TULANG.forEach((t, i) => { B[t[0]] = i; });
  const ASAL = []; TULANG.forEach((t, i) => { const p = t[1] < 0 ? [0, 0, 0] : ASAL[t[1]]; ASAL[i] = [p[0] + t[2], p[1] + t[3], p[2] + t[4]]; });
  const KULIT = ["#F6CFAE", "#E9B68F", "#D29A70", "#BE8660"], RAMBUT = ["#1B1614", "#2A1D17", "#141519", "#35241B"];

  /* ---------------- tukang bentuk: semua bagian masuk ke satu geometri ---------------- */
  function Adonan(THREE) {
    const pos = [], nor = [], uv = [], war = [], si = [], sw = [], idx = [], c = new THREE.Color();
    const A = {
      /* cincin demi cincin. ring = [y, rx, rz, cx, cz]; bobot(y, x, z) -> [[tulang, w], ...]; warna string atau fungsi */
      tabung(ring, seg, warna, bobot, o) {
        o = o || {}; const awal = pos.length / 3, n = ring.length, T = o.asal || [0, 0, 0], P = [];
        for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
          const r = ring[i], a = j / seg * TAU + Math.PI, lipat = o.lipat ? 1 + o.lipat * sin(a * (o.nLipat || 9)) * (i / (n - 1)) : 1; /* a=0 depan; jahitan di belakang */
          const x = sin(a) * r[1] * lipat + (r[3] || 0), z = cos(a) * r[2] * lipat + (r[4] || 0); P.push([x, r[0], z, a]);
        }
        P.forEach((p, k) => {
          const i = Math.floor(k / (seg + 1)), j = k % (seg + 1); pos.push(p[0] + T[0], p[1] + T[1], p[2] + T[2]); nor.push(0, 0, 0);
          if (o.uv) uv.push(campur(o.uv[0], o.uv[2], j / seg), campur(o.uv[1], o.uv[3], 1 - i / (n - 1))); else uv.push(.995, .995);
          c.set(typeof warna === "function" ? warna(p[1], p[0], p[2], p[3]) : warna); war.push(c.r, c.g, c.b);
          let w = bobot(p[1], p[0], p[2]).filter(x => x[1] > .001).sort((x, y) => y[1] - x[1]).slice(0, 4), s = w.reduce((q, x) => q + x[1], 0) || 1; while (w.length < 4) w.push([0, 0]);
          w.forEach(x => { si.push(x[0]); sw.push(x[1] / s); });
        });
        for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { if (o.lubang && o.lubang(P[i * (seg + 1) + j], P[(i + 1) * (seg + 1) + j + 1])) continue; const a = awal + i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        A.jahit.push([awal, n, seg]); return A;
      },
      jahit: [],
      /* pita tipis dua sisi memanjang ke -Z */
      lembar(pjg, n, lebar, dy, dx, warna, a, bobot) {
        c.set(warna); [1, -1].forEach(sisi => { const awal = pos.length / 3; for (let i = 0; i <= n; i++) { const k = i / n, w = bobot(k); while (w.length < 4) w.push([0, 0]); [1, -1].forEach(t => { pos.push(a[0] + dx * k, a[1] + dy + t * lebar(k), a[2] - pjg * k); nor.push(sisi, 0, 0); uv.push(.995, .995); war.push(c.r, c.g, c.b); w.forEach(x => { si.push(x[0]); sw.push(x[1]); }); }); if (i < n) { const b = awal + i * 2; if (sisi > 0) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } }); return A;
      },
      /* geometri three.js apa saja, menempel penuh ke satu tulang */
      tempel(g, warna, tulang, m) {
        if (m) g.applyMatrix4(m); if (g.index) { const h = g.toNonIndexed(); g.dispose(); g = h; }
        const awal = pos.length / 3, p = g.attributes.position, h = new Map(); g.computeVertexNormals();
        const N = g.attributes.normal; /* ratakan normal titik kembar supaya garis tepinya tidak pecah */
        const kunci = i => Math.round(p.getX(i) * 2000) + "," + Math.round(p.getY(i) * 2000) + "," + Math.round(p.getZ(i) * 2000);
        for (let i = 0; i < p.count; i++) { const k = kunci(i), q = h.get(k) || [0, 0, 0]; q[0] += N.getX(i); q[1] += N.getY(i); q[2] += N.getZ(i); h.set(k, q); }
        c.set(warna); const s = ASAL[tulang];
        for (let i = 0; i < p.count; i++) { const q = h.get(kunci(i)), l = Math.hypot(q[0], q[1], q[2]) || 1; pos.push(p.getX(i) + s[0], p.getY(i) + s[1], p.getZ(i) + s[2]); nor.push(q[0] / l, q[1] / l, q[2] / l); uv.push(.995, .995); war.push(c.r, c.g, c.b); si.push(tulang, 0, 0, 0); sw.push(1, 0, 0, 0); idx.push(awal + i); }
        g.dispose(); return A;
      },
      jadi() {
        const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
        /* normal halus untuk bagian tabung */
        const milik = new Uint8Array(pos.length / 3); A.jahit.forEach(j => milik.fill(1, j[0], j[0] + j[1] * (j[2] + 1)));
        const P = i => v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).clone();
        for (let i = 0; i < idx.length; i += 3) { if (!milik[idx[i]]) continue; const p = P(idx[i]), q = P(idx[i + 1]), r = P(idx[i + 2]); a.subVectors(q, p); b.subVectors(r, p); a.cross(b); for (let k = 0; k < 3; k++) { const t = idx[i + k] * 3; nor[t] += a.x; nor[t + 1] += a.y; nor[t + 2] += a.z; } }
        A.jahit.forEach(j => { for (let i = 0; i < j[1]; i++) { const s = (j[0] + i * (j[2] + 1)) * 3, e = s + j[2] * 3; for (let k = 0; k < 3; k++) { const t = nor[s + k] + nor[e + k]; nor[s + k] = nor[e + k] = t; } } });
        for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
        g.setAttribute("position", F(pos, 3)); g.setAttribute("normal", F(nor, 3)); g.setAttribute("uv", F(uv, 2)); g.setAttribute("color", F(war, 3));
        g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", F(sw, 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 6); return g;
      }
    };
    return A;
  }

  /* bentuk kepala: bulat di atas, dagu meruncing. dipakai juga oleh wajah dan rambut supaya pas menempel */
  function titikKepala(az, el, tebal) {
    const y = sin(el), h = cos(el), bawah = halus(.1, -1, y); let rx = .16 * (1 - bawah * bawah * .34), rz = .165 * (1 - bawah * .18), x = sin(az) * h * rx, z = cos(az) * h * rz, yy = y * (y < 0 ? .176 : .178);
    if (y < 0) z += bawah * .028 * cos(az); const t = 1 + tebal / .16; return [x * t, yy * t + .13, z * t + .012];
  }

  /* ---------------- kain baju digambar di kanvas ---------------- */
  function kain(w, h, gambar, THREE) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); gambar(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
  }
  const gelap = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(jepit(v * k, 0, 255)); return "rgb(" + f(n >> 16) + "," + f(n >> 8 & 255) + "," + f(n & 255) + ")"; };
  const hexnya = s => { const m = s.match(/\d+/g); return "#" + m.map(v => (+v).toString(16).padStart(2, "0")).join(""); };
  /* motif tenun belah ketupat khas pesisir sungai, dibuat sendiri */
  function motif(x, x0, y0, w, h, warna, besar) {
    x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.strokeStyle = warna; x.fillStyle = warna; x.lineWidth = besar * .09;
    for (let r = 0, y = y0; y < y0 + h + besar; y += besar * .75, r++) for (let q = x0 - besar + (r % 2) * besar * .5; q < x0 + w + besar; q += besar) {
      const k = besar * .4; x.beginPath(); x.moveTo(q, y - k); x.lineTo(q + k, y); x.lineTo(q, y + k); x.lineTo(q - k, y); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(q, y - k * .45); x.lineTo(q + k * .45, y); x.lineTo(q, y + k * .45); x.lineTo(q - k * .45, y); x.closePath(); x.fill();
    } x.restore();
  }
  /* badan: u .5 = depan, u 0/1 = punggung; v 1 = bahu */
  function gambarBaju(d, bu) {
    const w1 = d.w[0], w2 = d.w[1];
    return (x, w, h) => {
      const bw = w * .875, D = bw / 2, isi = (warna, a, b, c, e) => { x.fillStyle = warna; x.fillRect(a, b, c, e); };
      x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); isi(w1, 0, 0, bw, h);
      const kancing = (n, y0, y1, warna) => { for (let i = 0; i < n; i++) { x.fillStyle = warna; x.beginPath(); x.arc(D, campur(y0, y1, i / (n - 1)) * h, w * .008, 0, TAU); x.fill(); } };
      if (d.b === "batik") { motif(x, 0, 0, bw, h, gelap(w2, .92), w * .085); isi(gelap(w1, .6), D - w * .012, 0, w * .024, h); kancing(5, .16, .86, w2); }
      else if (d.b === "rompi") {
        isi("#EEF1F4", 0, 0, bw, h); isi(gelap("#EEF1F4", .86), D - 1, 0, 2, h); isi(w1, 0, 0, D - w * .075, h); isi(w1, D + w * .075, 0, D, h);
        isi(gelap(w1, .7), D - w * .075, 0, w * .014, h); isi(gelap(w1, .7), D + w * .061, 0, w * .014, h);
        [[-1, .2], [-1, .6], [1, .2], [1, .6]].forEach(s => { const a = D + s[0] * w * .17 - w * .05; isi(gelap(w1, .78), a, s[1] * h, w * .1, h * .17); isi(w2, a, s[1] * h, w * .1, h * .035); });
        isi(w2, 0, h * .46, D - w * .075, h * .06); isi(w2, D + w * .075, h * .46, D, h * .06);
      } else if (d.b === "jaket") {
        isi(w2, D - w * .01, 0, w * .02, h); isi(gelap(w1, .72), 0, h * .84, bw, h * .16); x.fillStyle = w2; x.beginPath(); x.moveTo(0, h * .3); x.lineTo(D * .72, h * .3); x.lineTo(D * .62, h * .42); x.lineTo(0, h * .42); x.fill(); x.beginPath(); x.moveTo(bw, h * .3); x.lineTo(D * 1.28, h * .3); x.lineTo(D * 1.38, h * .42); x.lineTo(bw, h * .42); x.fill();
      } else if (d.b === "safari") {
        isi(gelap(w1, .72), D - w * .015, 0, w * .03, h); kancing(4, .22, .8, w2); [-1, 1].forEach(s => { const a = D + s * w * .15 - w * .055; isi(gelap(w1, .8), a, h * .22, w * .11, h * .22); isi(gelap(w1, .66), a, h * .22, w * .11, h * .06); });
        isi(w2, 0, h * .8, bw, h * .07);
      } else if (d.b === "tunik") {
        isi(gelap(w1, .84), D - w * .1, 0, w * .2, h); motif(x, D - w * .1, 0, w * .2, h, w2, w * .066); isi(w2, D - w * .108, 0, w * .012, h); isi(w2, D + w * .096, 0, w * .012, h); isi(w2, 0, h * .66, bw, h * .075); isi(gelap(w2, .8), D - w * .03, h * .655, w * .06, h * .085);
      } else { /* kemeja */
        isi(gelap(w1, .76), D - w * .014, 0, w * .028, h); kancing(5, .18, .84, "#fff"); isi(gelap(w1, .8), D + w * .1, h * .24, w * .1, h * .2); isi(w2, D + w * .1, h * .24, w * .1, h * .03);
        x.fillStyle = w2; x.beginPath(); x.moveTo(D, h * .02); x.lineTo(D + w * .03, h * .1); x.lineTo(D + w * .034, h * .5); x.lineTo(D, h * .58); x.lineTo(D - w * .034, h * .5); x.lineTo(D - w * .03, h * .1); x.fill();
      }
      if (d.b !== "tunik") { x.fillStyle = d.b === "rompi" ? "#fff" : gelap(w1, 1.18); x.beginPath(); x.moveTo(D - w * .1, 0); x.lineTo(D, h * .13); x.lineTo(D + w * .1, 0); x.fill(); x.fillStyle = KULIT[d.k]; x.beginPath(); x.moveTo(D - w * .055, 0); x.lineTo(D, h * .09); x.lineTo(D + w * .055, 0); x.fill(); }
      /* lengan: kotak kain tersendiri di kanan bawah, dipakai batik */
      if (d.b === "batik") { isi(w1, bw + 2, h * .5, w - bw - 2, h * .5); motif(x, bw + 2, h * .5, w - bw - 2, h * .5, gelap(w2, .92), w * .06); }
      x.fillStyle = "#fff"; x.fillRect(bw + 2, 0, w - bw, h * .45);
    };
  }

  /* ---------------- wajah: 6 ekspresi dalam satu kanvas ---------------- */
  const EKSPRESI = { biasa: 0, kedip: 1, garang: 2, sakit: 3, senang: 4, kaget: 5 };
  function gambarWajah(d, bu, benih) {
    return (x, W, H) => {
      const s = W / 3, iris = ["#5B3A1E", "#3B2A1C", "#6B4423", "#46302A"][benih % 4], alis = RAMBUT[benih % 4], kulit = KULIT[d.k], gar = gelap(kulit, .56), nyala = d.w[2];
      for (let e = 0; e < 6; e++) {
        x.save(); x.translate((e % 3) * s, Math.floor(e / 3) * s); x.beginPath(); x.rect(1, 1, s - 2, s - 2); x.clip(); x.scale(s / 100, s / 100); x.lineCap = "round"; x.lineJoin = "round";
        const mata = (cx, a) => {
          x.save(); x.translate(cx, 45); x.scale(a, 1);
          if (e === 1 || e === 4) { x.strokeStyle = "#221510"; x.lineWidth = 3.4; x.beginPath(); if (e === 4) { x.moveTo(-10, 3); x.quadraticCurveTo(0, -9, 10, 2); } else { x.moveTo(-10, 0); x.quadraticCurveTo(0, 6, 10, 0); } x.stroke(); }
          else if (e === 3) { x.strokeStyle = "#221510"; x.lineWidth = 3.8; x.beginPath(); x.moveTo(-9, -7); x.lineTo(5, 0); x.lineTo(-9, 7); x.stroke(); }
          else {
            const t = e === 2 ? 9 : e === 5 ? 15 : 12.5, l = 10.5; x.fillStyle = "#fff"; x.beginPath(); x.moveTo(-l, 1); x.quadraticCurveTo(-l * .7, -t, 1, -t); x.quadraticCurveTo(l, -t * .8, l, 1); x.quadraticCurveTo(l * .5, t * .82, -1, t * .8); x.quadraticCurveTo(-l * .9, t * .66, -l, 1); x.fill(); x.save(); x.clip();
            const r = e === 5 ? 5.4 : 7.6; x.fillStyle = iris; x.beginPath(); x.ellipse(1, 0, r * .92, r * 1.12, 0, 0, TAU); x.fill(); x.fillStyle = e === 2 ? nyala : gelap(hexnya(gelap(iris, 1)), 1.7); x.beginPath(); x.ellipse(1, 3.4, r * .62, r * .55, 0, 0, TAU); x.fill();
            x.fillStyle = "#120B08"; x.beginPath(); x.arc(1, -.4, r * .46, 0, TAU); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(-1.8, -4, 2.5, 0, TAU); x.arc(4, 3, 1.2, 0, TAU); x.fill(); x.fillStyle = "rgba(40,20,20,.25)"; x.fillRect(-12, -t, 26, 4); x.restore();
            x.strokeStyle = "#1C110D"; x.lineWidth = bu ? 3.8 : 3.2; x.beginPath(); x.moveTo(-l - .5, 0); x.quadraticCurveTo(-l * .7, -t, 1, -t); x.quadraticCurveTo(l, -t * .8, l + 1, 0); x.stroke();
            if (bu) { x.lineWidth = 2.4; x.beginPath(); x.moveTo(l, -3); x.lineTo(l + 4.5, -7); x.moveTo(l - 2, -7); x.lineTo(l + 1.6, -11); x.stroke(); }
          } x.restore();
        };
        mata(27, -1); mata(73, 1);
        x.strokeStyle = alis; x.lineWidth = bu ? 2.8 : 4.4; [[27, -1], [73, 1]].forEach(q => { x.save(); x.translate(q[0], 26); x.scale(q[1], 1); x.beginPath(); if (e === 2) { x.moveTo(-12, 8); x.lineTo(10, -2); } else if (e === 3) { x.moveTo(-11, -1); x.lineTo(9, 5); } else { const n = e === 5 ? -5 : 0; x.moveTo(-10, 2 + n); x.quadraticCurveTo(0, -4 + n, 11, 1 + n); } x.stroke(); x.restore(); });
        x.strokeStyle = gar; x.lineWidth = 1.8; x.beginPath(); x.moveTo(51, 57); x.lineTo(48.5, 63); x.lineTo(51.5, 63.6); x.stroke();
        x.fillStyle = "rgba(240,90,70,.2)"; if (bu || e === 4) [18, 82].forEach(q => { x.beginPath(); x.ellipse(q, 62, 8, 4.6, 0, 0, TAU); x.fill(); });
        x.strokeStyle = bu ? "#B23A48" : "#7A3B2C"; x.lineWidth = 2.6; x.beginPath();
        if (e === 2 || e === 5) { const w = e === 2 ? 12 : 6, h = e === 2 ? 13 : 9; x.moveTo(50 - w, 73); x.quadraticCurveTo(50, 70, 50 + w, 73); x.quadraticCurveTo(50 + w * .7, 73 + h, 50, 73 + h); x.quadraticCurveTo(50 - w * .7, 73 + h, 50 - w, 73); x.fillStyle = "#6E1F1F"; x.fill(); x.stroke(); if (e === 2) { x.fillStyle = "#fff"; x.fillRect(41, 73, 18, 3.6); } }
        else if (e === 3) { x.moveTo(40, 79); x.lineTo(45, 74); x.lineTo(50, 79); x.lineTo(55, 74); x.lineTo(60, 79); x.stroke(); }
        else if (e === 4) { x.moveTo(37, 71); x.quadraticCurveTo(50, 88, 63, 71); x.closePath(); x.fillStyle = "#7B2323"; x.fill(); x.stroke(); x.fillStyle = "#fff"; x.fillRect(41, 72, 18, 3.4); }
        else { x.moveTo(43, 75); x.quadraticCurveTo(50, 78.5, 58, 73.5); x.stroke(); }
        if (d.c) { x.strokeStyle = "#20242B"; x.lineWidth = 2.6; x.fillStyle = "rgba(190,225,255,.16)"; [27, 73].forEach(q => { x.beginPath(); x.roundRect(q - 17, 30, 34, 29, 11); x.fill(); x.stroke(); }); x.beginPath(); x.moveTo(44, 43); x.quadraticCurveTo(50, 39, 56, 43); x.stroke(); x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 2; x.beginPath(); x.moveTo(18, 51); x.lineTo(27, 36); x.moveTo(64, 51); x.lineTo(73, 36); x.stroke(); }
        x.restore();
      }
    };
  }

  /* ---------------- badan lengkap ---------------- */
  function buatGeometri(THREE, d, bu, kostum, benih) {
    const A = Adonan(THREE), M = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((rx || 0) * RAD, (ry || 0) * RAD, (rz || 0) * RAD)), new THREE.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
    const w1 = d.w[0], w2 = d.w[1], kulit = KULIT[d.k], rambut = RAMBUT[benih % 4], kuat = d.t === "kuat" ? 1.12 : d.t === "cepat" ? .94 : 1, jilbab = bu && kostum === 0, tunik = d.b === "tunik";
    const bajuLengan = d.b === "rompi" ? "#EEF1F4" : w1, celana = tunik ? gelap(w1, .62) : d.b === "safari" ? gelap(w1, .7) : d.b === "rompi" ? "#3A4048" : "#262B36", sepatu = tunik ? gelap(w2, .7) : "#1D2026";
    const panjang = d.b === "batik" ? .3 : d.b === "safari" || d.b === "kemeja" && !bu ? .33 : 1; /* batas ujung lengan baju: 1 = lengan panjang */
    /* badan */
    const Yb = ASAL[B.pinggul][1], lebar = kuat * (bu ? .92 : 1);
    A.tabung([[.52, .046, .05], [.505, .07, .066], [.485, .115 * lebar, .082], [.455, .158 * lebar, .096], [.41, .18 * lebar, .108], [.33, .188 * lebar, .12], [.23, .182 * lebar, .122], [.13, (bu ? .135 : .155) * lebar, .104], [.05, (bu ? .14 : .15) * lebar, .104], [-.03, (bu ? .165 : .156) * lebar, .115], [-.1, (bu ? .176 : .162) * lebar, .124]], 20, "#ffffff",
      y => { const c = halus(.12, .24, y), p = halus(-.02, .08, y) * (1 - c); return [[B.dada, c], [B.perut, p], [B.pinggul, 1 - c - p]]; }, { asal: [0, Yb, 0], uv: [0, 0, .87, 1] });
    /* rok/ujung baju ikut paha supaya tidak tembus */
    const ujung = bu ? tunik ? -.5 : -.3 : d.b === "safari" ? -.2 : d.b === "jaket" ? -.12 : -.17, warnaUjung = d.b === "rompi" ? w1 : d.b === "tunik" ? w1 : w1;
    const bobotRok = (y, x) => { const k = halus(.0, -.2, y) * .97, l = halus(-.07, .07, x); return [[B.pinggul, 1 - k], [B.pahaL, k * l], [B.pahaR, k * (1 - l)]]; };
    const tb = ujung * .84; A.tabung([[-.07, .176 * lebar, .126], [ujung * .4, (bu ? .205 : .192) * lebar, .158], [tb, (bu ? .228 : .2) * lebar, .176], [tb - .001, (bu ? .23 : .2) * lebar, .177], [ujung, (bu ? .232 : .196) * lebar, .176], [ujung + .012, (bu ? .2 : .17) * lebar, .15]], 22, y => y < tb && (tunik || d.b === "batik") ? w2 : warnaUjung, bobotRok, { asal: [0, Yb, 0], lipat: bu ? .05 : .02, nLipat: 7 });
    if (d.b !== "tunik" && d.b !== "batik") A.tabung([[-.025, .172 * lebar, .124], [-.05, .182 * lebar, .134], [-.078, .182 * lebar, .134], [-.1, .172 * lebar, .124]], 18, "#20160F", bobotRok, { asal: [0, Yb, 0] });
    /* leher */
    A.tabung([[.09, .048, .05], [.02, .05, .052], [-.03, .062, .06]], 10, kulit, y => [[B.leher, halus(-.03, .03, y)], [B.dada, 1 - halus(-.03, .03, y)]], { asal: ASAL[B.leher] });
    /* lengan dan tungkai */
    [["L", 1], ["R", -1]].forEach(q => {
      const s = q[0], a = ASAL[B["bahu" + s]], bh = B["bahu" + s], sk = B["siku" + s], tg = B["tangan" + s], K = kuat * (bu ? .88 : 1), batas = -.47 * panjang;
      const wr = y => y > batas ? (d.b === "batik" ? "#ffffff" : bajuLengan) : kulit, o = d.b === "batik" ? { asal: a, uv: [.89, .03, .99, .47] } : { asal: a };
      const R = panjang < 1 ? [[.045, .02, .02], [.036, .05, .052], [0, .068, .07], [-.08, .064, .066], [batas + .012, .066, .068], [batas, .062, .064], [batas - .001, .046, .046], [-.22, .043, .044], [-.25, .044, .046], [-.3, .045, .046], [-.4, .036, .036], [-.46, .031, .031]] : [[.045, .02, .02], [.036, .05, .052], [0, .068, .07], [-.08, .06, .062], [-.18, .054, .056], [-.235, .053, .055], [-.29, .053, .054], [-.38, .046, .046], [-.44, .048, .048], [-.455, .044, .044]];
      A.tabung(R.map(r => [r[0], r[1] * K, r[2] * K]), 11, (y, x, z) => wr(y - 0), y => { const k = halus(-.19, -.3, y), b = halus(.05, -.03, y); return [[B.dada, (1 - b) * .6], [bh, (1 - k) * (.4 + b * .6)], [sk, k]]; }, d.b === "batik" ? Object.assign(o, {}) : o);
      if (panjang === 1) A.tabung([[-.425, .05 * K, .05 * K], [-.45, .052 * K, .052 * K], [-.47, .047 * K, .047 * K]], 10, d.b === "rompi" ? w2 : w2, () => [[sk, 1]], { asal: a });
      /* sarung tangan + kepalan */
      A.tempel(new THREE.SphereGeometry(.05 * K, 9, 7), kulit, tg, M(0, -.045, .004, 0, 0, 0, .86, 1.08, 1.12)); A.tempel(new THREE.BoxGeometry(.028, .05, .03), kulit, tg, M(-q[1] * .034, -.036, .032, 20, 0, q[1] * 24));
      A.tempel(new THREE.CylinderGeometry(.043 * K, .04 * K, .04, 10, 1, true), w2, tg, M(0, .004, 0));
      const p = ASAL[B["paha" + s]], ph = B["paha" + s], lt = B["lutut" + s], kk = B["kaki" + s], lg = tunik ? 1.16 : 1;
      A.tabung([[.05, .075 * K, .08], [0, .092 * K, .1], [-.12, .088 * K * lg, .094 * lg], [-.28, .073 * K * lg, .078 * lg], [-.37, .064 * K * lg, .07 * lg], [-.43, .064 * K * lg, .068 * lg], [-.56, .064 * K * lg, .066 * lg], [-.7, .056 * K * lg, .06 * lg], [-.76, .058 * K * lg, .062 * lg], [-.775, .05 * K, .054]], 12, y => y < -.735 ? gelap(hexnya(celana.charAt(0) === "#" ? gelap(celana, 1) : celana), .7) : celana, y => { const k = halus(-.33, -.47, y), b = halus(.05, -.06, y); return [[B.pinggul, (1 - b) * .7], [ph, (1 - k) * (.3 + b * .7)], [lt, k]]; }, { asal: p });
      A.tempel(new THREE.SphereGeometry(.06, 10, 7, 0, TAU, 0, Math.PI * .62), sepatu, kk, M(0, -.045, .05, 0, 0, 0, .86, .92, 1.9)); A.tempel(new THREE.BoxGeometry(.1, .024, .215), "#F3F4F6", kk, M(0, -.066, .048)); A.tempel(new THREE.CylinderGeometry(.05, .055, .07, 10), sepatu, kk, M(0, -.012, -.006));
    });
    /* kepala */
    const kep = [], NE = 11; for (let i = 0; i <= NE; i++) { const el = campur(Math.PI / 2 - .02, -Math.PI / 2 + .02, i / NE), a = titikKepala(Math.PI / 2, el, 0), z0 = titikKepala(0, el, 0), z1 = titikKepala(Math.PI, el, 0); kep.push([a[1], a[0], (z0[2] - z1[2]) / 2, 0, (z0[2] + z1[2]) / 2]); }
    A.tabung(kep, 18, kulit, () => [[B.kepala, 1]], { asal: ASAL[B.kepala] });
    [1, -1].forEach(s => { if (!jilbab) A.tempel(new THREE.SphereGeometry(.03, 7, 6), kulit, B.kepala, M(s * .156, .118, .004, 0, s * 18, 0, .5, 1.15, .85)); });
    const K = B.kepala, duri = (az, el, pjg, tb, miring, ng) => { const p = titikKepala(az * RAD, el * RAD, -.012), g = new THREE.ConeGeometry(tb, pjg, 5, 2); g.translate(0, pjg * .42, 0); const arah = new THREE.Vector3(p[0], (p[1] - .13) + (miring || 0), p[2] - .012 + (ng || 0)).normalize(), qt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), qt, new THREE.Vector3(1, 1, 1))); A.tempel(g, rambut, K); };
    const tempurung = (tebal, bawahDepan, bawahBelakang, warna) => { /* rambut dasar yang mengikuti bentuk kepala */
      const R = []; for (let i = 0; i <= 7; i++) R.push(i / 7); const awal = [];
      const g = new THREE.BufferGeometry(), v = [], id = []; for (let i = 0; i <= 9; i++) for (let j = 0; j <= 20; j++) { const az = j / 20 * TAU, dp = .5 + .5 * cos(az), bw = campur(bawahBelakang, bawahDepan, halus(.35, .85, dp)) * RAD, el = campur(Math.PI / 2, bw, i / 9), p = titikKepala(az, el, i === 9 ? 0 : tebal); v.push(p[0], p[1], p[2]); if (i < 9 && j < 20) { const a = i * 21 + j; id.push(a, a + 21, a + 1, a + 21, a + 22, a + 1); } }
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); A.tempel(g, warna || rambut, K); };
    if (jilbab) {
      const wj = kainJilbab(d), dpn = 47, G = (az, el, t) => titikKepala(az, el, t);
      /* tudung: menutup kepala, terbuka di wajah */
      const g = new THREE.BufferGeometry(), v = [], id = [], NA = 30, NB = 14; for (let i = 0; i <= NB; i++) for (let j = 0; j <= NA; j++) { const az = campur(-Math.PI, Math.PI, j / NA), el = campur(Math.PI / 2, -Math.PI / 2 * .92, i / NB), p = G(az, el, .022 + .008 * halus(.2, 1, Math.abs(az) / Math.PI)); v.push(p[0], p[1], p[2]); }
      const terbuka = (az, el) => { const x = az / ((dpn + 7) * RAD), y = (el - 2 * RAD) / (54 * RAD); return x * x + y * y < 1; };
      for (let i = 0; i < NB; i++) for (let j = 0; j < NA; j++) { const az = campur(-Math.PI, Math.PI, (j + .5) / NA), el = campur(Math.PI / 2, -Math.PI / 2 * .92, (i + .5) / NB); if (terbuka(az, el)) continue; const a = i * (NA + 1) + j; id.push(a, a + NA + 1, a + 1, a + NA + 1, a + NA + 2, a + 1); }
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); A.tempel(g, wj, K);
      /* bingkai wajah yang tebal, rapi menutup tepi lubang */
      const c = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, p = G(cos(a) * (dpn - 1) * RAD, 2 * RAD + sin(a) * 47 * RAD, .02); c.push(new THREE.Vector3(p[0], p[1], p[2])); }
      A.tempel(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c, true), 40, .023, 7, true), wj, K); 
      /* juntaian menutup leher, bahu, dan dada */
      A.tabung([[.06, .118, .125, 0, .012], [0, .112, .115, 0, .012], [-.05, .15, .13, 0, .01], [-.1, .2 * lebar, .15, 0, .008], [-.2, .218 * lebar, .162, 0, .012], [-.29, .2 * lebar, .16, 0, .02], [-.3, .185 * lebar, .15, 0, .02]], 22, y => y < -.27 ? w2 : wj, y => { const k = halus(-.03, .05, y), l = halus(-.09, 0, y) * (1 - k); return [[B.kepala, k], [B.leher, l], [B.dada, 1 - k - l]]; }, { asal: [0, ASAL[B.leher][1] + .05, 0], lipat: .04, nLipat: 6 });
    } else if (bu) {
      const r = kostum === 1 ? d.r : d.r === "bob" ? "ekor" : "bob"; tempurung(.024, 38, r === "bob" ? -48 : -34); [[-34, 40], [-14, 43], [8, 43], [30, 41]].forEach((q, i) => { const p = titikKepala(q[0] * RAD, q[1] * RAD, .016), g = new THREE.SphereGeometry(.045, 7, 6); A.tempel(g, rambut, K, M(p[0], p[1] - .012, p[2], 0, q[0], i % 2 ? 10 : -10, .95, 1.1, .5)); });
      [-1, 1].forEach(s => { const c = new THREE.ConeGeometry(.034, r === "bob" ? .27 : .22, 6); A.tempel(c, rambut, K, M(s * .15, r === "bob" ? .05 : .08, .07, 172, 0, s * -5, .8, 1, 1.3)); });
      if (r === "ekor" || r === "kuncir") (r === "ekor" ? [0] : [-1, 1]).forEach(s => { [[.24, -.15, .07], [.19, -.215, .075], [.1, -.245, .068], [0, -.25, .05], [-.09, -.235, .03]].forEach(q => A.tempel(new THREE.SphereGeometry(q[2] * (s ? .8 : 1), 8, 7), rambut, K, M(s * (.12 + (.24 - q[0]) * .1), q[0] - (s ? .06 : 0), q[1] + (s ? .1 : 0)))); A.tempel(new THREE.TorusGeometry(.04, .016, 5, 10), w2, K, M(s * .12, .24 - (s ? .06 : 0), -.13 + (s ? .08 : 0), 60)); });
      if (r === "sanggul") { A.tempel(new THREE.SphereGeometry(.085, 10, 8), rambut, K, M(0, .2, -.185)); A.tempel(new THREE.TorusGeometry(.06, .015, 5, 12), w2, K, M(0, .19, -.15, 20)); }
    } else if (kostum === 1) { /* topi lapangan */
      tempurung(.012, 34, -28); A.tempel(new THREE.CylinderGeometry(.155, .182, .13, 18), w1, K, M(0, .262, .004)); A.tempel(new THREE.SphereGeometry(.156, 18, 6, 0, TAU, 0, Math.PI / 2), w1, K, M(0, .325, .004, 0, 0, 0, 1, .28, 1)); A.tempel(new THREE.CylinderGeometry(.19, .28, .035, 22), gelap(w1, .84), K, M(0, .195, .012)); A.tempel(new THREE.CylinderGeometry(.184, .188, .03, 18), w2, K, M(0, .222, .004));
    } else {
      const r = d.r;
      if (r === "cepak") { tempurung(.014, 42, -20); for (let i = -2; i <= 2; i++) duri(i * 17, 50, .06, .032, .05, .01); }
      if (r === "rapi" || r === "samping") { tempurung(.026, 42, -24); for (let i = 0; i < 6; i++) { const az = r === "rapi" ? -42 + i * 17 : -30 + i * 15, p = titikKepala(az * RAD, 47 * RAD, .02); A.tempel(new THREE.SphereGeometry(.056, 8, 6), rambut, K, M(p[0], p[1] + .004, p[2] - .01, -24, az, r === "rapi" ? 0 : -26, .66, 1.05, .62)); } }
      if (r === "jabrik") { tempurung(.02, 40, -26); [[0, 88, .2], [40, 66, .19], [-40, 66, .19], [90, 58, .18], [-90, 58, .18], [140, 60, .2], [-140, 60, .2], [180, 48, .21], [150, 14, .16], [-150, 14, .16], [105, 24, .14], [-105, 24, .14], [180, 2, .16]].forEach(q => duri(q[0], q[1], q[2], .062, .05, -.03)); [[-30, 46], [-8, 50], [14, 48], [34, 44]].forEach((q, i) => duri(q[0], q[1], .12, .038, i % 2 ? -.02 : .02, .11)); }
      if (r === "ikal") { tempurung(.02, 40, -30); for (let i = 0; i < 30; i++) { const az = i * 137.5, el = 84 - i * 3.3, d0 = Math.abs(((az + 180) % 360 + 360) % 360 - 180); if (d0 < 62 && el < 36) continue; const p = titikKepala(az * RAD, el * RAD, .022); A.tempel(new THREE.IcosahedronGeometry(.05, 1), rambut, K, M(p[0], p[1], p[2])); } }
      if (r === "gondrong") { tempurung(.026, 36, -50); [[-34, 50, .1], [-14, 54, .1], [8, 54, .1], [30, 50, .1]].forEach(q => duri(q[0], q[1], q[2], .042, -.02, .08));  [[120, -30], [150, -34], [180, -36], [-150, -34], [-120, -30], [84, -14], [-84, -14]].forEach(q => duri(q[0], q[1], .15, .05, -.2, -.02)); }
    }
    /* ikat kepala + pita panjang yang berkibar */
    if (!(kostum === 1 && !bu)) { const t = jilbab ? .034 : .03, c = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, p = titikKepala(a, (33 - 11 * (1 - cos(a)) / 2) * RAD, t); c.push([p[0], p[1], p[2]]); } const v = [], id = []; c.forEach((p, i) => { v.push(p[0], p[1] + .021, p[2], p[0] * 1.03, p[1], p[2] * 1.03, p[0], p[1] - .021, p[2]); if (i < 28) { const a = i * 3; id.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); A.tempel(g, jilbab ? w1 : w2, K); const p = titikKepala(0, 33 * RAD, t + .008); A.tempel(new THREE.OctahedronGeometry(.026), d.w[2], K, M(p[0], p[1], p[2], 0, 0, 0, 1, 1, .5)); }
    [[.02, .016], [-.02, -.02]].forEach(q => A.lembar(.56, 6, i => .026 + .01 * i, q[0], q[1], jilbab ? w1 : w2, ASAL[B.pita1], k => k < .36 ? [[B.pita1, 1 - halus(.2, .5, k)], [B.pita2, halus(.2, .5, k)]] : [[B.pita2, 1 - halus(.52, .82, k)], [B.pita3, halus(.52, .82, k)]]));
    return A.jadi();
  }
  function kainJilbab(d) { const n = parseInt(d.w[1].slice(1), 16), t = ((n >> 16) + (n >> 8 & 255) + (n & 255)) / 765; return t > .93 ? gelap(d.w[1], .95) : hexnya(gelap(d.w[1], .97)); }

  L.orang = { B: B, TULANG: TULANG, ASAL: ASAL, Adonan: Adonan, KULIT: KULIT, EKSPRESI: EKSPRESI, gelap: gelap, _: { buatGeometri: buatGeometri, gambarBaju: gambarBaju, gambarWajah: gambarWajah, kain: kain, titikKepala: titikKepala, halus: halus, jepit: jepit, campur: campur, RAD: RAD, TAU: TAU } };
  /* =================================================================
     GERAKAN. Pose = kumpulan sudut (derajat). Lengan & tungkai: + ke depan, siku/lutut + menekuk, o = ke luar.
     ================================================================= */
  const SENDI = ["py", "pz", "rx", "ry", "rz", "pb", "pt", "ps", "db", "dt", "ds", "kb", "kt", "ks", "aL", "oL", "yL", "eL", "aR", "oR", "yR", "eR", "pL", "qL", "kL", "fL", "pR", "qR", "kR", "fR"], NS = SENDI.length, NO = {}; SENDI.forEach((s, i) => { NO[s] = i; });
  const POSE = {}, pose = (nama, o, dasar) => { const p = new Float32Array(dasar ? POSE[dasar] : NS); Object.keys(o).forEach(k => { p[NO[k]] = o[k]; }); POSE[nama] = p; return p; };
  pose("nol", { oL: 8, oR: 8 });
  /* kuda-kuda: kiri di depan, badan sedikit rendah */
  pose("siaga", { py: -.075, ry: -24, pb: 6, db: 8, dt: -8, kb: -6, kt: 26, aL: 52, oL: 14, yL: -12, eL: 82, aR: 30, oR: 22, yR: 18, eR: 104, pL: 30, qL: 6, kL: 34, fL: 2, pR: -16, qR: 12, kR: 34, fR: -14 });
  pose("siaga2", { py: -.1, db: 11, aL: 48, aR: 26, eL: 86, kL: 40, kR: 40, pL: 34 }, "siaga");
  pose("kuat", { py: -.12, ry: -30, pb: 10, db: 10, dt: -6, kb: -8, kt: 32, aL: 40, oL: 34, yL: 0, eL: 88, aR: 34, oR: 40, yR: 0, eR: 92, pL: 38, qL: 14, kL: 46, fL: 6, pR: -18, qR: 20, kR: 44, fR: -18 });
  pose("kuat2", { py: -.145, db: 13, aL: 36, aR: 30, kL: 52, kR: 50, pL: 41 }, "kuat");
  pose("santai", { py: -.03, ry: -14, pb: 2, db: 2, kt: 16, aL: 8, oL: 16, eL: 26, aR: 34, oR: 24, yR: -34, eR: 118, pL: 12, qL: 8, kL: 12, pR: -8, qR: 10, kR: 16, fR: -6 });
  pose("santai2", { py: -.04, db: 4, oL: 18, eR: 112 }, "santai");
  /* lari: badan condong, dua lengan terentang ke belakang */
  pose("lari1", { py: -.07, rx: 26, pb: 8, db: 8, kb: -26, aL: -62, oL: 18, eL: 8, aR: -58, oR: 18, eR: 8, pL: 74, kL: 66, fL: 6, pR: -34, kR: 32, fR: -26 });
  pose("lari2", { py: .0, rx: 26, pb: 8, db: 8, kb: -26, aL: -66, oL: 20, eL: 12, aR: -62, oR: 20, eR: 12, pL: 24, kL: 14, fL: 8, pR: 18, kR: 104, fR: -10 });
  pose("lari3", { py: -.07, rx: 26, pb: 8, db: 8, kb: -26, aL: -58, oL: 18, eL: 8, aR: -62, oR: 18, eR: 8, pR: 74, kR: 66, fR: 6, pL: -34, kL: 32, fL: -26 });
  pose("lari4", { py: .0, rx: 26, pb: 8, db: 8, kb: -26, aL: -62, oL: 20, eL: 12, aR: -66, oR: 20, eR: 12, pR: 24, kR: 14, fR: 8, pL: 18, kL: 104, fL: -10 });
  pose("mundur", { py: -.05, rx: -14, ry: -16, db: 6, kt: 16, aL: 60, oL: 16, eL: 90, aR: 44, oR: 22, eR: 96, pL: 42, kL: 30, pR: -6, kR: 52, fR: -20 });
  pose("melesat", { py: -.16, rx: 46, pb: 10, db: 4, kb: -44, aL: -84, oL: 14, eL: 4, aR: -84, oR: 14, eR: 4, pL: 76, kL: 80, fL: 10, pR: -42, kR: 14, fR: -36 });
  pose("jongkok", { py: -.3, rx: 6, pb: 16, db: 14, kb: -16, aL: 30, oL: 30, eL: 60, aR: 24, oR: 30, eR: 70, pL: 88, qL: 12, kL: 112, fL: 24, pR: 40, qR: 16, kR: 104, fR: -26 });
  pose("naik", { rx: 6, ry: -10, db: -6, kb: -12, aL: 118, oL: 26, eL: 34, aR: -34, oR: 34, eR: 46, pL: 66, kL: 92, fL: -14, pR: -10, kR: 26, fR: -34 });
  pose("turun", { rx: 10, ry: -12, db: 6, kb: 4, aL: 70, oL: 64, eL: 26, aR: 40, oR: 72, eR: 30, pL: 42, kL: 56, fL: -20, pR: 4, kR: 58, fR: -34 });
  pose("salto", { py: .05, pb: 30, db: 30, kb: 30, aL: 60, oL: 6, eL: 90, aR: 60, oR: 6, eR: 90, pL: 116, kL: 128, pR: 112, kR: 124 });
  /* pukulan */
  pose("jabA", { ry: -30, dt: -18, aL: 40, eL: 118, aR: 34, eR: 110 }, "siaga");
  pose("jabB", { py: -.09, pz: .08, rx: 8, ry: -44, dt: -26, pb: 8, kt: 52, aL: 90, oL: 4, yL: -36, eL: 3, aR: 20, eR: 122, pL: 44, kL: 34, pR: -34, kR: 14, fR: -30 }, "siaga");
  pose("lurusA", { ry: -46, dt: -26, aR: 6, oR: 30, eR: 124, aL: 60 }, "siaga");
  pose("lurusB", { py: -.13, pz: .12, rx: 12, ry: 26, dt: 32, pb: 8, kt: -34, aR: 92, oR: 2, yR: 38, eR: 2, aL: 14, oL: 24, eL: 116, pL: 52, kL: 48, pR: -40, kR: 14, fR: -36 }, "siaga");
  pose("sikutA", { ry: -50, dt: -24, aR: 26, oR: 50, eR: 140 }, "siaga");
  pose("sikutB", { py: -.12, pz: .14, rx: 10, ry: 44, dt: 38, kt: -48, aR: 88, oR: 26, yR: 56, eR: 144, aL: 10, eL: 100, pL: 54, kL: 52, pR: -40, kR: 18, fR: -34 }, "siaga");
  pose("kaitA", { py: -.14, ry: -64, dt: -30, kt: 60, aR: 30, oR: 76, eR: 84, kL: 50 }, "siaga");
  pose("kaitB", { py: -.1, pz: .1, ry: 40, dt: 44, rz: -4, kt: -44, aR: 84, oR: 40, yR: 66, eR: 66, aL: 20, eL: 110, pL: 46, kL: 42, pR: -36, kR: 24, fR: -40 }, "siaga");
  pose("lututA", { ry: -20, aL: 96, eL: 40, aR: 92, eR: 40, pR: -30 }, "siaga");
  pose("lututB", { py: .06, pz: .14, rx: -8, ry: 22, db: 16, aL: 40, oL: 20, eL: 60, aR: 34, oR: 20, eR: 60, pR: 104, qR: 0, kR: 124, fR: -30, pL: -10, qL: 6, kL: 14, fL: -10 }, "siaga");
  pose("tendangA", { py: -.03, rx: -8, ry: -10, pR: 78, qR: 24, kR: 120, pL: -2, kL: 22, aL: 60, aR: 20 }, "siaga");
  pose("tendangB", { py: .0, pz: .1, rx: -26, ry: -34, rz: 0, kt: 36, db: 10, pR: 104, qR: 10, kR: 4, fR: 20, pL: -30, qL: 4, kL: 16, fL: -8, aL: 40, oL: 40, eL: 60, aR: -36, oR: 40, eR: 40 }, "siaga");
  pose("putarA", { py: -.14, ry: 90, dt: 40, kt: 20, pL: 26, kL: 46, pR: 10, kR: 60, aL: 40, oL: 30, eL: 90, aR: 40, oR: 30, eR: 90 });
  pose("putarB", { py: .02, ry: 330, rx: -20, rz: 16, dt: -20, kt: 40, pR: 92, qR: 40, kR: 6, fR: 24, pL: -14, kL: 14, aL: 20, oL: 74, eL: 30, aR: -30, oR: 70, eR: 20 });
  pose("putarC", { py: -.08, ry: 372, pR: 40, qR: 24, kR: 40 }, "siaga"); POSE.putarC[NO.ry] = 336;
  pose("kapakA", { py: .08, rx: -20, ry: -10, pR: 150, qR: 8, kR: 14, fR: 10, pL: -20, kL: 8, aL: 30, oL: 60, eL: 40, aR: -20, oR: 60, eR: 40, kb: -10 }, "siaga");
  pose("kapakB", { py: -.18, pz: .14, rx: 22, ry: 6, pR: 58, qR: 4, kR: 10, fR: 6, pL: -18, qL: 6, kL: 70, fL: -30, aL: -20, oL: 50, eL: 40, aR: -40, oR: 50, eR: 40, kb: -20 }, "siaga");
  pose("hantamA", { py: -.2, rx: -6, ry: -70, dt: -34, kt: 66, aR: -40, oR: 46, eR: 110, aL: 84, oL: 10, eL: 20, pL: 50, kL: 66, pR: -10, kR: 60 }, "kuat");
  pose("hantamB", { py: -.16, pz: .24, rx: 20, ry: 34, dt: 40, pb: 10, kt: -40, aR: 94, oR: 0, yR: 40, eR: 0, aL: -30, oL: 34, eL: 80, pL: 70, kL: 62, pR: -52, kR: 8, fR: -44 }, "kuat");
  pose("angkatA", { py: -.3, rx: 14, ry: -40, dt: -20, pb: 20, aR: -10, oR: 20, eR: 90, aL: 60, eL: 90, pL: 78, kL: 98, pR: 14, kR: 84, fR: -20 }, "siaga");
  pose("angkatB", { py: .1, pz: .1, rx: -14, ry: 28, dt: 26, db: -14, kb: -28, kt: -20, aR: 168, oR: 4, yR: 10, eR: 14, aL: 0, oL: 28, eL: 90, pL: 26, kL: 16, pR: -26, kR: 6, fR: -40 }, "siaga");
  pose("sapuA", { py: -.4, rx: 10, ry: -40, pb: 14, pL: 100, qL: 10, kL: 130, fL: 20, pR: 30, qR: 40, kR: 60, aL: 40, oL: 30, eL: 40, aR: -20, oR: 40, eR: 20 });
  pose("sapuB", { py: -.44, rx: 4, ry: 44, pb: 16, kt: -40, pL: 104, qL: 10, kL: 134, fL: 22, pR: 82, qR: 14, kR: 2, fR: 30, aL: 60, oL: 40, eL: 30, aR: -50, oR: 40, eR: 10 });
  pose("udaraA", { rx: -6, ry: -20, pR: 60, kR: 120, pL: 40, kL: 100, aL: 60, oL: 40, eL: 60, aR: 20, oR: 50, eR: 60 });
  pose("udaraB", { rx: -34, ry: -20, kt: 20, pR: 96, kR: 2, fR: 24, pL: 20, kL: 110, aL: 30, oL: 60, eL: 40, aR: -40, oR: 50, eR: 20 });
  pose("udara2A", { ry: -60, dt: -30, kt: 50, aR: 10, oR: 60, eR: 120, aL: 70, eL: 60, pL: 50, kL: 80, pR: 10, kR: 70 });
  pose("udara2B", { rx: 10, ry: 40, dt: 40, kt: -40, aR: 96, oR: 0, yR: 40, eR: 0, aL: 0, oL: 40, eL: 100, pL: 40, kL: 60, pR: -30, kR: 40, fR: -30 });
  pose("bantingA", { rx: -20, db: -16, aL: 170, oL: 16, eL: 60, aR: 170, oR: 16, eR: 60, pL: 40, kL: 100, pR: 30, kR: 100 });
  pose("bantingB", { rx: 40, pb: 20, db: 20, aL: 60, oL: 6, yL: -14, eL: 6, aR: 60, oR: 6, yR: 14, eR: 6, pL: 10, kL: 60, pR: -10, kR: 60, fR: -30 });
  pose("lemparA", { ry: -56, dt: -26, kt: 50, aR: -30, oR: 60, eR: 110, aL: 80, oL: 10, eL: 20 }, "siaga");
  pose("lemparB", { pz: .06, rx: 10, ry: 30, dt: 34, kt: -30, aR: 78, oR: 6, yR: 30, eR: 10, aL: 0, oL: 30, eL: 90, pL: 44, kL: 40, pR: -30, kR: 12, fR: -30 }, "siaga");
  /* tendangan tambahan */
  pose("sampingA", { py: -.04, ry: 40, dt: 20, kt: -40, pR: 60, qR: 30, kR: 118, pL: 6, kL: 24, aL: 50, oL: 30, eL: 80, aR: 30, oR: 30, eR: 90 }, "siaga");
  pose("sampingB", { py: .02, pz: .1, ry: 82, rz: 22, dt: 6, kt: -74, pR: 12, qR: 92, kR: 3, fR: 0, pL: 4, qL: 8, kL: 18, aL: 20, oL: 50, eL: 60, aR: 10, oR: 20, eR: 60 }, "siaga");
  pose("tinggiA", { py: -.05, ry: 20, pR: 88, qR: 20, kR: 126, pL: -4, kL: 26, aL: 70, oL: 20, eL: 80, aR: 10, oR: 40, eR: 60 }, "siaga");
  pose("tinggiB", { py: .04, pz: .06, rx: -34, ry: 48, rz: -6, kt: -34, db: 8, pR: 128, qR: 26, kR: 4, fR: 18, pL: -26, kL: 12, fL: -10, aL: 30, oL: 60, eL: 40, aR: -40, oR: 50, eR: 20 }, "siaga");
  pose("terbangA", { py: .1, rx: 14, ry: -20, pR: 80, kR: 110, pL: 60, kL: 110, aL: 60, eL: 80, aR: 30, eR: 90 });
  pose("terbangB", { py: .34, rx: -24, ry: -30, kt: 28, db: 10, pR: 104, qR: 4, kR: 2, fR: 22, pL: 58, qL: 10, kL: 128, aL: 60, oL: 40, eL: 60, aR: -50, oR: 44, eR: 20 });
  pose("kapakUA", { rx: -18, ry: -10, pR: 152, qR: 8, kR: 16, fR: 14, pL: 20, kL: 80, aL: 40, oL: 60, eL: 40, aR: 0, oR: 60, eR: 40 });
  pose("kapakUB", { rx: 26, ry: 6, pb: 12, pR: 48, qR: 4, kR: 6, fR: 0, pL: -10, kL: 90, fL: -30, aL: -20, oL: 56, eL: 30, aR: -40, oR: 56, eR: 30 });
  /* ayunan senjata */
  pose("tebas1A", { ry: -52, dt: -28, kt: 54, aR: 148, oR: 34, yR: -10, eR: 66, aL: 50, oL: 14, eL: 70 }, "siaga");
  pose("tebas1B", { py: -.14, pz: .12, rx: 14, ry: 36, dt: 36, pb: 8, kt: -44, aR: 60, oR: -6, yR: 52, eR: 8, aL: -10, oL: 40, eL: 70, pL: 54, kL: 50, pR: -40, kR: 14, fR: -36 }, "siaga");
  pose("tebas2A", { ry: 38, dt: 34, kt: -40, aR: 66, oR: -14, yR: 66, eR: 74, aL: 10, oL: 30, eL: 90, pL: 48, kL: 44, pR: -30, kR: 20 }, "siaga");
  pose("tebas2B", { py: -.1, pz: .12, rx: 4, ry: -34, dt: -28, kt: 38, aR: 104, oR: 62, yR: -30, eR: 6, aL: 40, oL: 20, eL: 90, pL: 50, kL: 44, pR: -36, kR: 14, fR: -32 }, "siaga");
  pose("tusukA", { ry: -56, dt: -28, kt: 56, aR: 40, oR: 26, eR: 116, aL: 84, oL: 4, yL: -20, eL: 24 }, "siaga");
  pose("tusukB", { py: -.2, pz: .2, rx: 16, ry: 28, dt: 34, pb: 8, kt: -36, aR: 88, oR: 0, yR: 34, eR: 2, aL: -20, oL: 34, eL: 40, pL: 74, kL: 68, pR: -52, kR: 6, fR: -46 }, "siaga");
  pose("putarTA", { py: -.08, ry: -20, aR: 86, oR: 6, yR: 14, eR: 56, aL: 86, oL: 6, yL: -14, eL: 56 }, "siaga");
  pose("putarTB", { py: -.1, pz: .1, ry: 20, dt: 16, aR: 92, oR: 4, yR: 16, eR: 26, aL: 92, oL: 4, yL: -16, eL: 34, pL: 46, kL: 42, pR: -32, kR: 16 }, "siaga");
  pose("ayunPA", { py: -.14, ry: -74, dt: -36, kt: 68, aR: 62, oR: 56, eR: 40, aL: 88, yL: -44, eL: 30, pL: 40, kL: 54, pR: -4, kR: 54 }, "kuat");
  pose("ayunPB", { py: -.14, pz: .16, rx: 10, ry: 46, dt: 40, kt: -50, aR: 78, oR: 0, yR: 46, eR: 4, aL: 74, yL: -6, eL: 14, pL: 60, kL: 56, pR: -44, kR: 10, fR: -38 }, "kuat");
  pose("godamA", { py: .06, rx: -18, db: -18, kb: -18, aR: 172, oR: 10, eR: 56, aL: 172, oL: 10, eL: 56, pL: 34, kL: 30, pR: -22, kR: 20 });
  pose("godamB", { py: -.32, pz: .14, rx: 34, pb: 24, db: 20, kb: -26, aR: 58, oR: 0, yR: 14, eR: 4, aL: 58, oL: 0, yL: -14, eL: 4, pL: 88, qL: 8, kL: 100, fL: 14, pR: -6, qR: 12, kR: 76, fR: -34 });
  pose("silangA", { py: -.12, rx: 4, aR: 118, oR: -14, yR: 62, eR: 76, aL: 118, oL: -14, yL: -62, eL: 76, pL: 34, kL: 44, pR: -14, kR: 46 }, "siaga");
  pose("silangB", { py: -.16, pz: .18, rx: 20, db: -8, aR: 52, oR: 74, eR: 6, aL: 52, oL: 74, eL: 6, pL: 68, kL: 62, pR: -48, kR: 8, fR: -40 }, "siaga");
  pose("cambuk1A", { ry: -50, dt: -28, kt: 52, aR: 158, oR: 28, eR: 84, aL: 60, eL: 60 }, "siaga");
  pose("cambuk1B", { py: -.1, pz: .08, rx: 10, ry: 24, dt: 28, kt: -30, aR: 86, oR: 2, yR: 26, eR: 4, aL: -10, oL: 36, eL: 70, pL: 48, kL: 44, pR: -34, kR: 14 }, "siaga");
  pose("cambuk2A", { ry: 30, dt: 30, kt: -34, aR: 60, oR: -20, yR: 70, eR: 90, aL: 20, eL: 80 }, "siaga");
  pose("cambuk2B", { py: -.1, pz: .08, rx: 6, ry: -10, dt: -10, kt: 12, aR: 92, oR: 24, yR: 0, eR: 4, aL: 30, oL: 26, eL: 80, pL: 48, kL: 42, pR: -34, kR: 14 }, "siaga");
  pose("bidikA", { py: -.1, ry: -6, dt: -4, kt: 8, aR: 88, oR: 4, yR: 20, eR: 12, aL: 84, oL: 4, yL: -32, eL: 40, pL: 36, kL: 40, pR: -26, kR: 24 }, "siaga");
  pose("bidikB", { py: -.1, pz: -.08, rx: -8, ry: -14, dt: -8, kt: 14, aR: 104, oR: 6, yR: 18, eR: 34, aL: 96, oL: 4, yL: -30, eL: 56, pL: 32, kL: 36, pR: -30, kR: 26 }, "siaga");
  pose("tebasAA", { py: -.3, rx: 14, ry: -44, dt: -22, pb: 18, aR: -24, oR: 24, eR: 30, aL: 60, eL: 80, pL: 78, kL: 98, pR: 14, kR: 84, fR: -20 }, "siaga");
  pose("tebasAB", { py: .1, pz: .1, rx: -14, ry: 26, dt: 24, db: -14, kb: -24, aR: 166, oR: 6, yR: 10, eR: 6, aL: 0, oL: 34, eL: 70, pL: 26, kL: 16, pR: -26, kR: 6, fR: -40 }, "siaga");
  pose("tebasUA", { ry: -46, dt: -24, kt: 40, aR: 150, oR: 34, eR: 60, aL: 60, eL: 60, pL: 50, kL: 90, pR: 20, kR: 80 });
  pose("tebasUB", { rx: 16, ry: 38, dt: 34, kt: -36, aR: 50, oR: 0, yR: 46, eR: 6, aL: 0, oL: 46, eL: 60, pL: 30, kL: 70, pR: -20, kR: 50, fR: -30 });
  pose("bantingSB", { rx: 38, pb: 20, db: 20, aR: 50, oR: 2, yR: 12, eR: 4, aL: 50, oL: 2, yL: -12, eL: 6, pL: 14, kL: 70, pR: -10, kR: 60, fR: -30 });
  pose("pegang", { ry: -30, aR: 58, oR: 26, yR: 8, eR: 64, aL: 40, oL: 20, eL: 92 }, "siaga"); pose("pegang2", { py: -.1, db: 11, aR: 54, eR: 68, kL: 40, kR: 40, pL: 34 }, "pegang");
  /* bertahan, isi tenaga, kena */
  pose("tangkis", { py: -.12, rx: 4, ry: -20, pb: 10, db: 14, kb: 4, kt: 18, aL: 86, oL: 4, yL: -40, eL: 116, aR: 84, oR: 4, yR: 40, eR: 118, pL: 34, kL: 46, pR: -14, kR: 48, fR: -20 }, "siaga");
  pose("isi", { py: -.2, rx: 4, ry: -4, pb: 14, db: 6, kb: -14, aL: 26, oL: 40, yL: 30, eL: 96, aR: 26, oR: 40, yR: -30, eR: 96, pL: 44, qL: 26, kL: 64, fL: 16, pR: 30, qR: 28, kR: 60, fR: 14 });
  pose("isi2", { py: -.215, pb: 17, oL: 44, oR: 44, kb: -18 }, "isi");
  pose("kena1", { py: -.04, pz: -.06, rx: -16, ry: -30, db: -14, kb: -30, kt: 10, aL: 30, oL: 40, eL: 60, aR: 10, oR: 46, eR: 60, pL: 26, kL: 20, pR: -20, kR: 40, fR: -14 });
  pose("kena2", { py: -.1, pz: -.05, rx: 16, ry: 14, pb: 26, db: 22, kb: 20, kt: -14, aL: 40, oL: 16, eL: 90, aR: 50, oR: 16, eR: 90, pL: 34, kL: 44, pR: -18, kR: 50, fR: -20 });
  pose("mental", { rx: -74, pb: -8, db: -16, kb: -20, aL: 100, oL: 40, eL: 30, aR: 90, oR: 50, eR: 30, pL: 50, qL: 10, kL: 40, pR: 26, qR: 14, kR: 50 });
  pose("mental2", { rx: -84, pb: -4, db: -10, kb: -26, aL: 130, oL: 44, eL: 24, aR: 120, oR: 54, eR: 20, pL: 34, qL: 12, kL: 60, pR: 40, qR: 14, kR: 34 });
  pose("rebah", { py: -.76, rx: -88, kb: 4, kt: 20, aL: 24, oL: 62, eL: 24, aR: 10, oR: 58, eR: 30, pL: 14, qL: 10, kL: 34, fL: -20, pR: 2, qR: 14, kR: 6, fR: -20 });
  pose("bangun", { py: -.46, rx: 16, ry: -20, pb: 24, db: 14, kb: -20, aL: 50, oL: 20, eL: 20, aR: 20, oR: 30, eR: 40, pL: 96, kL: 118, fL: 20, pR: 0, kR: 110, fR: -40 });
  pose("pusing", { py: -.06, rx: 10, pb: 14, db: 16, kb: 26, ks: 14, aL: 14, oL: 10, eL: 14, aR: 10, oR: 12, eR: 18, pL: 14, kL: 26, pR: -6, kR: 34 });
  /* jurus */
  pose("segel", { py: -.1, ry: -8, pb: 4, db: 6, kb: 2, aL: 66, oL: 0, yL: -34, eL: 96, aR: 66, oR: 0, yR: 34, eR: 96, pL: 24, qL: 14, kL: 34, pR: 8, qR: 18, kR: 36 });
  pose("segelB", { ry: -14, aL: 88, yL: -44, eL: 112, aR: 46, yR: 40, eR: 84, kt: 6 }, "segel");
  pose("segelC", { ry: 10, aR: 112, oR: 6, yR: 26, eR: 128, aL: 44, yL: -52, eL: 104, kt: -8, kb: -4 }, "segel");
  pose("segelD", { py: -.14, aL: 38, yL: -44, eL: 74, aR: 38, yR: 44, eR: 74, db: 12, kb: 8 }, "segel");
  pose("tarikA", { py: -.2, ry: -62, dt: -26, kt: 58, pb: 10, aR: -18, oR: 22, yR: -14, eR: 104, aL: 30, oL: 6, yL: -58, eL: 96, pL: 52, qL: 10, kL: 66, pR: -8, qR: 18, kR: 62, fR: -18 });
  pose("melayang", { py: .34, rx: -10, db: -20, kb: -22, aL: 26, oL: 104, eL: 10, aR: 26, oR: 104, eR: 10, pL: 24, qL: 10, kL: 40, fL: -30, pR: 4, qR: 14, kR: 66, fR: -40 });
  pose("melayangK", { db: -8, kb: 2, rx: -4 }, "melayang"); pose("angkatK", { py: .02, rx: -4, db: -6, kb: 0, aL: 158, oL: 26, eL: 22, aR: 158, oR: 26, eR: 22, pL: 20, qL: 14, kL: 16, pR: -10, qR: 16, kR: 14 });
  pose("lompatHentak", { py: .5, rx: -14, db: -16, kb: -14, aL: 168, oL: 14, eL: 44, aR: 168, oR: 14, eR: 44, pL: 84, kL: 116, pR: 40, kR: 104, fR: -30 });
  pose("dorong", { py: -.14, pz: .1, rx: 10, ry: -6, pb: 8, kb: -10, aL: 88, oL: 4, yL: -8, eL: 4, aR: 88, oR: 4, yR: 8, eR: 4, pL: 56, kL: 52, pR: -42, kR: 10, fR: -36 });
  pose("angkatTangan", { py: .02, rx: -8, db: -14, kb: -34, aL: 168, oL: 16, eL: 10, aR: 168, oR: 16, eR: 10, pL: 16, qL: 10, kL: 10, pR: -10, qR: 12, kR: 10 });
  pose("hentakA", { py: .04, rx: -10, db: -12, kb: -16, aL: 160, oL: 20, eL: 40, aR: 160, oR: 20, eR: 40, pL: 70, kL: 90, pR: -10, kR: 10 });
  pose("hentakB", { py: -.42, rx: 26, pb: 26, db: 22, kb: -20, aL: 66, oL: 10, eL: 8, aR: 66, oR: 10, eR: 8, pL: 100, qL: 14, kL: 118, fL: 20, pR: 20, qR: 16, kR: 106, fR: -36 });
  pose("rentang", { py: -.04, rx: -4, db: -16, kb: -14, aL: 20, oL: 96, eL: 6, aR: 20, oR: 96, eR: 6, pL: 18, qL: 20, kL: 14, pR: 8, qR: 22, kR: 14 });
  pose("tinjuA", { py: -.26, rx: -8, ry: -84, dt: -38, kt: 80, aR: -50, oR: 30, eR: 120, aL: 88, oL: 0, eL: 6, pL: 58, qL: 10, kL: 78, pR: -8, qR: 20, kR: 70, fR: -20 });
  /* menang dan kalah */
  pose("menang1", { py: 0, ry: -6, db: -8, kb: -12, aL: 6, oL: 34, yL: 24, eL: 104, aR: 164, oR: 10, eR: 8, pL: 8, qL: 10, kL: 6, pR: -4, qR: 10, kR: 6 });
  pose("menang2", { py: -.01, ry: 0, db: -4, kb: -4, aL: 44, oL: 10, yL: -56, eL: 112, aR: 44, oR: 10, yR: 56, eR: 112, pL: 6, qL: 12, kL: 6, pR: -2, qR: 12, kR: 6 });
  pose("menang3", { py: -.02, ry: -20, rz: 4, ks: -10, kt: 18, aL: 84, oL: 0, yL: -6, eL: 6, aR: 8, oR: 34, yR: 24, eR: 100, pL: 14, qL: 8, kL: 8, pR: -8, qR: 12, kR: 14 });
  pose("duduk", { py: -.66, rx: -8, pb: 24, db: 20, kb: 24, aL: 40, oL: 14, eL: 44, aR: 40, oR: 14, eR: 44, pL: 104, qL: 16, kL: 84, pR: 98, qR: 18, kR: 96 });

  /* gerakan = [lama, [[t 0..1, pose, lengkung]...], ulang, ekspresi]. lengkung: "o" cepat di awal, "i" cepat di akhir, "" halus */
  const G = {
    siaga: [1.5, [[0, "siaga"], [.5, "siaga2"], [1, "siaga"]], 1], kuat: [1.7, [[0, "kuat"], [.5, "kuat2"], [1, "kuat"]], 1], santai: [2, [[0, "santai"], [.5, "santai2"], [1, "santai"]], 1],
    lari: [.46, [[0, "lari1"], [.25, "lari2"], [.5, "lari3"], [.75, "lari4"], [1, "lari1"]], 1], mundur: [.4, [[0, "mundur"], [.5, "siaga2"], [1, "mundur"]], 1], melesat: [.3, [[0, "melesat"], [1, "melesat"]], 1, "garang"],
    jongkok: [.12, [[0, "jongkok"], [1, "jongkok"]]], naik: [.3, [[0, "jongkok"], [.35, "naik", "o"], [1, "naik"]]], turun: [.4, [[0, "naik"], [1, "turun"]]], salto: [.42, [[0, "salto"], [1, "salto"]]], darat: [.16, [[0, "jongkok"], [1, "siaga"]]],
    jab: [.24, [[0, "jabA"], [.3, "jabB", "o"], [.62, "jabB"], [1, "siaga"]], 0, "garang"], lurus: [.27, [[0, "lurusA"], [.32, "lurusB", "o"], [.66, "lurusB"], [1, "siaga"]], 0, "garang"], sikut: [.27, [[0, "sikutA"], [.36, "sikutB", "o"], [.68, "sikutB"], [1, "siaga"]], 0, "garang"],
    kait: [.3, [[0, "kaitA"], [.36, "kaitB", "o"], [.68, "kaitB"], [1, "siaga"]], 0, "garang"], lutut: [.28, [[0, "lututA"], [.36, "lututB", "o"], [.68, "lututB"], [1, "siaga"]], 0, "garang"], tendang: [.32, [[0, "tendangA"], [.32, "tendangB", "o"], [.66, "tendangB"], [1, "siaga"]], 0, "garang"],
    putar: [.44, [[0, "siaga"], [.22, "putarA"], [.46, "putarB", "o"], [.72, "putarC"], [1, "putarC"]], 0, "garang"], kapak: [.46, [[0, "tendangA"], [.3, "kapakA", "o"], [.52, "kapakB", "i"], [.76, "kapakB"], [1, "siaga"]], 0, "garang"], hantam: [.48, [[0, "hantamA"], [.32, "hantamA"], [.46, "hantamB", "o"], [.76, "hantamB"], [1, "siaga"]], 0, "garang"],
    angkat: [.4, [[0, "angkatA"], [.22, "angkatA"], [.42, "angkatB", "o"], [.74, "angkatB"], [1, "siaga"]], 0, "garang"], sapu: [.38, [[0, "sapuA"], [.24, "sapuA"], [.46, "sapuB", "o"], [.72, "sapuB"], [1, "siaga"]], 0, "garang"],
    udara: [.32, [[0, "udaraA"], [.28, "udaraB", "o"], [.74, "udaraB"], [1, "turun"]], 0, "garang"], udara2: [.3, [[0, "udara2A"], [.3, "udara2B", "o"], [.7, "udara2B"], [1, "turun"]], 0, "garang"], banting: [.42, [[0, "bantingA"], [.26, "bantingA"], [.46, "bantingB", "o"], [1, "bantingB"]], 0, "garang"], lempar: [.3, [[0, "lemparA"], [.24, "lemparA"], [.44, "lemparB", "o"], [1, "siaga"]], 0, "garang"],
    samping: [.36, [[0, "sampingA"], [.34, "sampingB", "o"], [.66, "sampingB"], [1, "siaga"]], 0, "garang"], tinggi: [.36, [[0, "tinggiA"], [.36, "tinggiB", "o"], [.66, "tinggiB"], [1, "siaga"]], 0, "garang"], terbang: [.44, [[0, "terbangA"], [.2, "terbangB", "o"], [.76, "terbangB"], [1, "siaga"]], 0, "garang"], kapakU: [.42, [[0, "kapakUA"], [.3, "kapakUA"], [.5, "kapakUB", "i"], [1, "turun"]], 0, "garang"],
    tebas1: [.36, [[0, "tebas1A"], [.32, "tebas1A"], [.52, "tebas1B", "o"], [.76, "tebas1B"], [1, "siaga"]], 0, "garang"], tebas2: [.36, [[0, "tebas2A"], [.32, "tebas2A"], [.52, "tebas2B", "o"], [.76, "tebas2B"], [1, "siaga"]], 0, "garang"], tusuk: [.48, [[0, "tusukA"], [.36, "tusukA"], [.48, "tusukB", "o"], [.76, "tusukB"], [1, "siaga"]], 0, "garang"],
    iris1: [.24, [[0, "tebas1A"], [.26, "tebas1A"], [.46, "tebas1B", "o"], [1, "tebas1B"]], 0, "garang"], iris2: [.24, [[0, "tebas2A"], [.26, "tebas2A"], [.46, "tebas2B", "o"], [1, "tebas2B"]], 0, "garang"],
    putarT: [.42, [[0, "putarTA"], [.4, "putarTB", "o"], [.76, "putarTB"], [1, "siaga"]], 0, "garang"], ayunP: [.5, [[0, "ayunPA"], [.36, "ayunPA"], [.52, "ayunPB", "o"], [.78, "ayunPB"], [1, "siaga"]], 0, "garang"], godam: [.64, [[0, "godamA"], [.34, "godamA", "o"], [.47, "godamB", "i"], [.82, "godamB"], [1, "siaga"]], 0, "garang"], silang: [.44, [[0, "silangA"], [.34, "silangA"], [.48, "silangB", "o"], [.78, "silangB"], [1, "siaga"]], 0, "garang"],
    cambuk1: [.48, [[0, "cambuk1A"], [.3, "cambuk1A"], [.42, "cambuk1B", "o"], [.76, "cambuk1B"], [1, "siaga"]], 0, "garang"], cambuk2: [.48, [[0, "cambuk2A"], [.3, "cambuk2A"], [.42, "cambuk2B", "o"], [.76, "cambuk2B"], [1, "siaga"]], 0, "garang"], bidik: [.5, [[0, "bidikA"], [.28, "bidikA"], [.36, "bidikB", "o"], [.8, "bidikA"], [1, "bidikA"]], 0, "garang"],
    tebasA: [.44, [[0, "tebasAA"], [.26, "tebasAA"], [.46, "tebasAB", "o"], [.76, "tebasAB"], [1, "siaga"]], 0, "garang"], tebasU: [.34, [[0, "tebasUA"], [.3, "tebasUA"], [.5, "tebasUB", "o"], [1, "turun"]], 0, "garang"], bantingS: [.44, [[0, "bantingA"], [.3, "bantingA"], [.5, "bantingSB", "o"], [1, "bantingSB"]], 0, "garang"], pegang: [1.6, [[0, "pegang"], [.5, "pegang2"], [1, "pegang"]], 1],
    tangkis: [.4, [[0, "tangkis"], [1, "tangkis"]], 1, "garang"], isi: [.22, [[0, "isi"], [.5, "isi2"], [1, "isi"]], 1, "garang"], kena1: [.3, [[0, "kena1"], [.6, "kena1"], [1, "siaga"]], 0, "sakit"], kena2: [.3, [[0, "kena2"], [.6, "kena2"], [1, "siaga"]], 0, "sakit"], mental: [.6, [[0, "mental"], [.5, "mental2"], [1, "mental"]], 1, "sakit"], rebah: [.5, [[0, "rebah"], [1, "rebah"]], 1, "sakit"], bangun: [.4, [[0, "rebah"], [.45, "bangun"], [1, "siaga"]], 0, "garang"], pusing: [1.1, [[0, "pusing"], [.5, "kena2"], [1, "pusing"]], 1, "sakit"],
    dorong: [.62, [[0, "segel"], [.3, "tarikA", "o"], [.4, "tarikA"], [.5, "dorong", "o"], [.88, "dorong"], [1, "siaga"]], 0, "garang"], pancar: [2.4, [[0, "segel"], [.09, "tarikA", "o"], [.13, "tarikA"], [.16, "dorong", "o"], [.94, "dorong"], [1, "siaga"]], 0, "garang"], panggil: [.7, [[0, "segel"], [.28, "isi2"], [.44, "angkatTangan", "o"], [.86, "angkatTangan"], [1, "siaga"]], 0, "garang"], hentak: [.62, [[0, "isi"], [.32, "lompatHentak", "o"], [.38, "lompatHentak"], [.48, "hentakB", "i"], [.88, "hentakB"], [1, "siaga"]], 0, "garang"], rentang: [.66, [[0, "isi"], [.34, "isi2"], [.48, "melayang", "o"], [.84, "melayang"], [1, "siaga"]], 0, "garang"],
    melayangK: [.6, [[0, "melayangK"], [1, "melayangK"]], 1, "garang"], angkatK: [.6, [[0, "angkatK"], [1, "angkatK"]], 1, "garang"],
    sg0: [.5, [[0, "segel"], [1, "segel"]], 1, "garang"], sg1: [.5, [[0, "segelB"], [1, "segelB"]], 1, "garang"], sg2: [.5, [[0, "segelC"], [1, "segelC"]], 1, "garang"], sg3: [.5, [[0, "segelD"], [1, "segelD"]], 1, "garang"], melayangT: [.6, [[0, "melayang"], [1, "melayang"]], 1, "garang"], tarikT: [.6, [[0, "tarikA"], [1, "tarikA"]], 1, "garang"], hero: [1.8, [[0, "santai"], [.5, "santai2"], [1, "santai"]], 1, "senang"],
    segel: [.5, [[0, "segel"], [1, "segel"]], 1, "garang"], tinjuA: [.5, [[0, "tinjuA"], [1, "tinjuA"]], 1, "garang"], tinjuB: [.3, [[0, "tinjuA"], [.3, "hantamB", "o"], [1, "hantamB"]], 0, "garang"], angkatT: [.5, [[0, "angkatTangan"], [1, "angkatTangan"]], 1, "garang"], rentangT: [.5, [[0, "rentang"], [1, "rentang"]], 1, "garang"],
    menang1: [1.6, [[0, "menang1"], [.5, "menang1"], [1, "menang1"]], 1, "senang"], menang2: [1.6, [[0, "menang2"], [1, "menang2"]], 1, "senang"], menang3: [1.6, [[0, "menang3"], [1, "menang3"]], 1, "senang"], duduk: [2, [[0, "duduk"], [1, "duduk"]], 1, "sakit"]
  };
  const lengkung = (k, j) => j === "o" ? 1 - Math.pow(1 - k, 3) : j === "i" ? k * k * k : k * k * (3 - 2 * k);
  function hitungPose(nama, t, keluar) {
    const g = G[nama] || G.siaga, k = g[1]; let u = t / g[0]; u = g[2] ? u - Math.floor(u) : jepit(u, 0, 1);
    let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++;
    const a = POSE[k[i][1]], b = POSE[k[i + 1][1]], f = lengkung(jepit((u - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1), k[i + 1][2]); for (let s = 0; s < NS; s++) keluar[s] = a[s] + (b[s] - a[s]) * f;
    return keluar;
  }

  /* ---------------- petarung siap pakai ---------------- */
  let gradasi = null;
  function Orang(THREE, d, bu, o) {
    o = o || {}; const benih = d.n;
    if (!gradasi || gradasi.THREE !== THREE) { const t = new THREE.DataTexture(new Uint8Array([150, 150, 212, 255, 255]), 5, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; gradasi = { THREE: THREE, t: t }; }
    const I = o.induk, geo = I ? I.geo : buatGeometri(THREE, d, bu, o.kostum || 0, benih), baju = I ? I.baju : kain(512, 256, gambarBaju(d, bu), THREE), muka = I ? I.muka.clone() : kain(o.kecil ? 384 : 768, o.kecil ? 256 : 512, gambarWajah(d, bu, benih), THREE);
    muka.repeat.set(1 / 3, 1 / 2);
    const tulang = TULANG.map(t => { const b = new THREE.Bone(); b.name = t[0]; b.position.set(t[2], t[3], t[4]); return b; }); TULANG.forEach((t, i) => { if (t[1] >= 0) tulang[t[1]].add(tulang[i]); });
    const inv = ASAL.map(a => new THREE.Matrix4().makeTranslation(-a[0], -a[1], -a[2])), rangka = new THREE.Skeleton(tulang, inv);
    const U = { uTepi: { value: new THREE.Color(d.w[2]) }, uKuatTepi: { value: .5 }, uKilat: { value: 0 }, uWarnai: { value: new THREE.Color("#fff") }, uKuatWarna: { value: 0 }, uTebal: { value: .011 }, uGaris: { value: new THREE.Color("#1A1012") }, uHilang: { value: 1 } };
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, map: baju, gradientMap: gradasi.t });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = "varying vec3 vAsal;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAsal = position;");
      s.fragmentShader = "varying vec3 vAsal; uniform vec3 uTepi; uniform float uKuatTepi; uniform float uKilat; uniform vec3 uWarnai; uniform float uKuatWarna;\n" + s.fragmentShader.replace("#include <opaque_fragment>", [
        "vec3 dasar = max(diffuseColor.rgb, vec3(.004)); float lum0 = dot(dasar, vec3(.333)), kn = dot(reflectedLight.directDiffuse, vec3(.333)) / lum0;",
        "outgoingLight = mix(outgoingLight * vec3(.80, .77, 1.0), outgoingLight * 1.04, smoothstep(.34, .52, kn));", /* sisi teduh agak kebiruan */
        "outgoingLight *= mix(.80, 1.05, smoothstep(.0, 1.25, vAsal.y));",
        "vec3 vd = normalize(vViewPosition); float tp = pow(1. - clamp(dot(vd, normal), 0., 1.), 2.4), sisi = .45 + .55 * smoothstep(-.25, .75, normal.y * .7 + abs(normal.x) * .5);",
        "outgoingLight += (uTepi * .55 + .45) * smoothstep(.30, .52, tp) * uKuatTepi * sisi;",
        "float rb = smoothstep(.10, .02, lum0) * smoothstep(1.42, 1.5, vAsal.y); outgoingLight += vec3(.16, .19, .26) * rb * smoothstep(.09, .0, abs(normal.y - .52 - .05 * sin(vAsal.x * 90.)));", /* kilap rambut */
        "outgoingLight = mix(outgoingLight, uWarnai, uKuatWarna); outgoingLight = mix(outgoingLight, uTepi * .35 + .9, uKilat);\n#include <opaque_fragment>"].join("\n")); };
    const garis = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
    garis.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = "uniform float uTebal;\n" + s.vertexShader.replace("#include <project_vertex>", "transformed += normalize(objectNormal) * uTebal;\n#include <project_vertex>"); s.fragmentShader = "uniform vec3 uGaris;\n" + s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = uGaris;\n#include <opaque_fragment>"); };
    const akar = new THREE.Group(), badan = new THREE.Group(); akar.add(badan); badan.add(tulang[0]);
    const kulit = new THREE.SkinnedMesh(geo, mat); kulit.bind(rangka, new THREE.Matrix4()); kulit.frustumCulled = false; kulit.castShadow = !!o.bayangan; badan.add(kulit);
    const tepi = new THREE.SkinnedMesh(geo, garis); tepi.bind(rangka, new THREE.Matrix4()); tepi.frustumCulled = false; badan.add(tepi);
    /* wajah menempel mengikuti lengkung kepala */
    const gw = new THREE.BufferGeometry(), v = [], uv = [], id = []; const N1 = 14, N2 = 12; for (let i = 0; i <= N2; i++) for (let j = 0; j <= N1; j++) { const a = campur(-50, 50, j / N1) * RAD, e = campur(47, -56, i / N2) * RAD, p = titikKepala(a, e, .0035); v.push(p[0], p[1], p[2]); uv.push(j / N1, 1 - i / N2); if (i < N2 && j < N1) { const q = i * (N1 + 1) + j; id.push(q, q + N1 + 1, q + 1, q + N1 + 1, q + N1 + 2, q + 1); } }
    gw.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); gw.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gw.setIndex(id);
    const mw = new THREE.MeshBasicMaterial({ map: muka, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), wajah = new THREE.Mesh(gw, mw); wajah.frustumCulled = false; tulang[B.kepala].add(wajah); wajah.renderOrder = 1;
    const eul = new THREE.Euler(), kini = new Float32Array(NS), tuju = new Float32Array(NS); hitungPose("siaga", 0, kini);
    const S = { geo: geo, baju: baju, muka: muka, akar: akar, badan: badan, tulang: tulang, U: U, d: d, kini: kini, ekspresi: "biasa", kedip: 2 + (benih % 7) * .3, pita: [0, 0, 0, 0], laluX: 0, laluY: 0, segitiga: geo.index.count / 3 };
    function pasang() {
      const p = kini, T = tulang, r = (i, x, y, z, urut) => { eul.set(x * RAD, y * RAD, z * RAD, urut || "YXZ"); T[i].quaternion.setFromEuler(eul); };
      T[0].position.set(0, TULANG[0][3] + p[0], p[1]); r(0, p[2], p[3], p[4]); r(1, p[5], p[6], p[7]); r(2, p[8], p[9], p[10]); r(3, p[11] * .4, p[12] * .45, p[13] * .4); r(4, p[11] * .6, p[12] * .55, p[13] * .6);
      r(5, -p[14], p[16], p[15]); r(6, -p[17], 0, 0); r(8, -p[18], p[20], -p[19]); r(9, -p[21], 0, 0);
      r(11, -p[22], 0, p[23]); r(12, p[24], 0, 0); r(13, -p[25], 0, 0); r(14, -p[26], 0, -p[27]); r(15, p[28], 0, 0); r(16, -p[29], 0, 0);
    }
    S.ekspresikan = e => { const n = EKSPRESI[e] || 0; muka.offset.set((n % 3) / 3, n < 3 ? .5 : 0); };
    /* nama gerakan, waktu gerakan (detik), dt, laju pembauran */
    S.gerak = (nama, t, dt, laju) => {
      hitungPose(nama, t, tuju); const k = 1 - Math.exp(-(laju || 26) * dt); let d3 = tuju[3] - kini[3]; if (d3 > 180 || d3 < -180) kini[3] += Math.round(d3 / 360) * 360; for (let i = 0; i < NS; i++) kini[i] += (tuju[i] - kini[i]) * k; pasang();
      S.kedip -= dt; let e = S.paksa || (G[nama] && G[nama][3]) || "biasa"; if (e === "biasa" && S.kedip < 0) { e = "kedip"; if (S.kedip < -.12) S.kedip = 1.6 + (S.kedip * -31 % 1) * 3; } if (e !== S.ekspresi) { S.ekspresi = e; S.ekspresikan(e); }
      /* pita: mengikuti arah gerak seperti kain ringan */
      if (dt > 0) { const wx = akar.position.x, wy = akar.position.y, arah = badan.rotation.y > 0 ? 1 : -1, vx = jepit((wx - S.laluX) / dt * arah, -14, 14), vy = jepit((wy - S.laluY) / dt, -14, 14); S.laluX = wx; S.laluY = wy; S.jam = (S.jam || 0) + dt; const lenting = -84 + Math.min(1, Math.abs(vx) / 6) * 74 - jepit(vy * 6, -40, 80), goyang = sin(S.jam * (5 + Math.abs(vx))) * (7 + Math.abs(vx) * 1.4);
        S.pita[0] += (lenting - S.pita[0]) * (1 - Math.exp(-9 * dt)); S.pita[1] += (goyang - S.pita[1]) * (1 - Math.exp(-12 * dt)); const badanX = kini[2] + kini[5] + kini[8] + kini[11]; eul.set((S.pita[0] * .85 - badanX * .8) * RAD, S.pita[1] * RAD, 0); tulang[17].quaternion.setFromEuler(eul); eul.set(S.pita[0] * .1 * RAD, sin(S.jam * 7 - 1) * 12 * RAD, 0); tulang[18].quaternion.setFromEuler(eul); eul.set(S.pita[0] * .06 * RAD, sin(S.jam * 7 - 2) * 16 * RAD, 0); tulang[19].quaternion.setFromEuler(eul); }
    };
    S.titik = (n, v3) => { tulang[B[n]].getWorldPosition(v3); return v3; };
    /* senjata: g menempel di tangan kanan (dan kiri untuk senjata ganda), muncul hanya saat dipakai */
    /* arah bilah tiap gerakan: [waktu 0..1, sudut]. 0 = lurus ke depan, 90 = ke atas, 180 = ke belakang. Yang kedua untuk tangan kiri */
    const ARAH = { tebas1: [[0, 115], [.32, 135], [.52, -18], [.76, -34], [1, 40]], tebas2: [[0, -70], [.32, -105], [.52, 28], [.76, 56], [1, 50]], tusuk: [[0, 14], [.36, 8], [.46, 0], [.78, 0], [1, 34]], putarT: [[0, 70], [.2, 20], [.78, -640], [1, -670]], ayunP: [[0, 135], [.36, 168], [.52, 8], [.78, -14], [1, 34]], godam: [[0, 105], [.34, 140], [.47, -24], [.82, -28], [1, 24]],
      silang: [[0, 95], [.34, 125], [.48, -16], [.78, -40], [1, 24]], cambuk1: [[0, 110], [.28, 140], [.42, 4], [.76, 0], [1, 34]], cambuk2: [[0, -50], [.28, -80], [.42, 6], [.76, 4], [1, 34]], bidik: [[0, 2], [.28, 0], [.36, 13], [.75, 2], [1, 0]], tebasA: [[0, -75], [.26, -110], [.46, 62], [.76, 98], [1, 60]], tebasU: [[0, 105], [.28, 130], [.5, -36], [1, -52]], bantingS: [[0, 115], [.3, 140], [.5, -66], [1, -74]], pegang: [[0, 66], [.5, 70], [1, 66]] };
    ARAH.iris1 = [[0, 110], [.26, 130], [.48, -20], [1, -36]]; ARAH.iris2 = [[0, -70], [.26, -100], [.48, 26], [1, 52]]; const ARAH2 = { silang: [[0, -85], [.34, -115], [.48, 18], [.78, 44], [1, 30]], iris1: [[0, 30], [1, 60]], iris2: [[0, 60], [1, 20]], tebasA: [[0, -60], [.26, -90], [.5, 40], [1, 60]] };
    const SJ = { g: [], k: 0, tahan: 0, sd: [60, 60], n: "", puncak: 1.3 }, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), mb = new THREE.Matrix4(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(); S.sj = SJ;
    S.pasangSenjata = (d2, ganda, puncak) => { [d2()].concat(ganda ? [d2()] : []).forEach((m, i) => { const w = new THREE.Group(); w.add(m); w.visible = false; w.position.set(0, -.06, .02); tulang[B[i ? "tanganL" : "tanganR"]].add(w); SJ.g.push(w); }); SJ.puncak = puncak; };
    const sudut = (d, u) => { for (let i = 1; i < d.length; i++) if (u <= d[i][0]) { const a = d[i - 1], b = d[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return d[d.length - 1][1]; };
    S.senjata = (pakai, nama, t, dt, h) => {
      if (!SJ.g.length) return 0; SJ.tahan = pakai ? .24 : SJ.tahan - dt; const ada = SJ.tahan > 0, lama = SJ.k; SJ.k += ((ada ? 1 : 0) - SJ.k) * Math.min(1, dt * (ada ? 38 : 16)); const baru = SJ.n !== nama; SJ.n = nama;
      SJ.g.forEach((w, i) => {
        w.visible = SJ.k > .04; if (!w.visible) return; w.scale.setScalar(Math.max(.01, SJ.k)); const d = i && ARAH2[nama] || ARAH[nama], u = d ? G[nama][2] ? t / G[nama][0] % 1 : Math.min(1, t / G[nama][0]) : 0, tj = d ? sudut(d, u) : 72; SJ.sd[i] = d && !(baru && lama > .5) ? tj : SJ.sd[i] + (tj - SJ.sd[i]) * Math.min(1, dt * 20);
        const r = SJ.sd[i] * RAD, dl = i ? -.12 : .1; ay.set(h * Math.cos(r), Math.sin(r), dl).normalize(); az.set(0, 0, h); az.addScaledVector(ay, -az.dot(ay)).normalize(); ax.crossVectors(ay, az); mb.makeBasis(ax, ay, az); qb.setFromRotationMatrix(mb); w.parent.updateWorldMatrix(true, false); w.parent.getWorldQuaternion(qa); w.quaternion.copy(qa.invert()).multiply(qb);
      }); return ada && lama < .2 && SJ.k > .2 ? 1 : 0; };
    S.ujungSenjata = (v3, y, i) => { const w = SJ.g[i || 0]; w.updateWorldMatrix(true, false); return v3.set(0, y == null ? SJ.puncak : y, 0).applyMatrix4(w.matrixWorld); };
    S.tembus = a => { mat.transparent = garis.transparent = a < 1; mat.opacity = garis.opacity = a; mw.opacity = a; tepi.visible = a > .55; };
    /* kembaran: berbagi bentuk dan kain, warnanya setengah tembus */
    S.salin = w => { const k = Orang(THREE, d, bu, { induk: S, kostum: o.kostum }); k.U.uWarnai.value.set(w); k.U.uKuatWarna.value = .45; k.U.uGaris.value.set(w).multiplyScalar(.5); k.tembus(.72); return k; };
    S.buang = () => { if (!I) { geo.dispose(); baju.dispose(); } gw.dispose(); muka.dispose(); mat.dispose(); garis.dispose(); mw.dispose(); rangka.dispose(); };
    tulang[B.kepala].scale.setScalar(1.12); S.ekspresikan("biasa"); S.pita[0] = -84; S.gerak("siaga", 0, 1, 99); return S;
  }
  L.orang.Orang = Orang; L.orang.G = G; L.orang.lamaGerak = n => (G[n] || G.siaga)[0]; L.orang.buangGradasi = () => { if (gradasi) { gradasi.t.dispose(); gradasi = null; } };
})();
