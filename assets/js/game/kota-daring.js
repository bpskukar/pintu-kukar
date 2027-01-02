/* =====================================================================
   Virtual Office BPS Kukar, bagian daring: siapa yang sedang online,
   obrolan tulisan, dan bicara lewat mikrofon.

   Kehadiran dan gerak lewat kanal Supabase PINTAR Kukar (kunci terbitan,
   memang boleh terlihat publik). Isi percakapan disandikan dari perangkat
   ke perangkat (ECDH lalu AES-GCM), jadi pihak lain di kanal yang sama
   hanya melihat deretan acak. Suara mengalir langsung antarperangkat.
   Tidak ada yang direkam atau disimpan.

   Pegawai dikenali lewat tanda pengenal dari server PINTU; tamu tidak bisa
   mengaku sebagai petugas.
   ===================================================================== */
(function () {
  "use strict";
  const J = window.PINTU_KOTA = window.PINTU_KOTA || {}, LOKAL = location.hostname === "localhost", UJI = LOKAL && window.PINTU_KOTA_UJI || {};
  const KANAL = UJI.kanal || "wss://yslpnfzvvhamxrdjhklb.supabase.co/realtime/v1/websocket", KUNCI = "sb_publishable_wZ4zGWGpcEAegYiRIoNqUA_epqtmeAo", TOPIK = "realtime:virtual-office-1";
  const ES = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }], MAKS = 4;
  const S = window.crypto && window.crypto.subtle, en = new TextEncoder(), de = new TextDecoder();
  const b64 = a => { let s = ""; const u = new Uint8Array(a); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), hexa = a => Array.from(new Uint8Array(a), x => x.toString(16).padStart(2, "0")).join("");
  const rapi = (t, n) => String(t == null ? "" : t).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, n), acakId = () => hexa(crypto.getRandomValues(new Uint8Array(6)));
  J.rapiNama = rapi;

  /* ---------------- kanal: sambungan WebSocket ke Supabase Realtime ---------------- */
  function Kanal(id, o) {
    let w = null, ref = 1, hidup = true, nyala = false, jeda = 1200, jejak = null, tunggu = 0, tBuka = 0; const ada = new Map(), jr = "1";
    const kirim = (ev, p, tp) => { if (!w || w.readyState !== 1) return false; w.send(JSON.stringify({ topic: tp || TOPIK, event: ev, payload: p, ref: String(++ref), join_ref: jr })); return true; };
    const lacak = () => { if (nyala && jejak) kirim("presence", { type: "presence", event: "track", payload: jejak }); };
    const pasang = (k, metas) => { let m = ada.get(k); if (!m) ada.set(k, m = new Map()); metas.forEach(q => m.set(q.phx_ref, q)); const t = Array.from(m.values()).pop(); if (k !== id) o.hadir(k, t); }, lepas = (k, metas) => { const m = ada.get(k); if (!m) return; metas.forEach(q => m.delete(q.phx_ref)); if (!m.size) { ada.delete(k); if (k !== id) o.pergi(k); } };
    function buka() {
      if (!hidup) return; clearTimeout(tBuka); try { w = new WebSocket(KANAL + "?apikey=" + KUNCI + "&vsn=1.0.0"); } catch (e) { o.status("putus"); return; }
      const ini = w; ini.onopen = () => { tunggu = 0; ini.send(JSON.stringify({ topic: TOPIK, event: "phx_join", payload: { config: { broadcast: { self: false, ack: false }, presence: { key: id, enabled: true }, postgres_changes: [], private: false } }, ref: "1", join_ref: jr })); };
      ini.onmessage = e => { if (ini !== w) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } const p = d.payload || {}; if (d.topic === "phoenix") { tunggu = 0; return; }
        if (d.event === "phx_reply" && d.ref === "1") { if (p.status === "ok") { nyala = true; jeda = 1200; o.status("nyala"); lacak(); } else { o.status("putus"); ini.close(); } }
        else if (d.event === "presence_state") { const kini = new Set(Object.keys(p)); Array.from(ada.keys()).forEach(k => { if (!kini.has(k)) { ada.delete(k); if (k !== id) o.pergi(k); } else ada.delete(k); }); kini.forEach(k => pasang(k, p[k].metas || [])); }
        else if (d.event === "presence_diff") { const m = p.joins || {}, l = p.leaves || {}; Object.keys(m).forEach(k => pasang(k, m[k].metas || [])); Object.keys(l).forEach(k => lepas(k, l[k].metas || [])); }
        else if (d.event === "broadcast") o.siar(p.event, p.payload || {}); else if (d.event === "phx_error" || d.event === "phx_close") ini.close(); };
      ini.onclose = () => { if (ini !== w) return; nyala = false; w = null; if (!hidup) return; o.status("putus"); tBuka = setTimeout(buka, jeda); jeda = Math.min(25000, jeda * 1.8); }; ini.onerror = () => {};
    }
    /* detak dari worker supaya tetap jalan saat tab di belakang */ let wk = null, ti = 0; const detak = () => { if (!w || w.readyState !== 1) return; if (++tunggu > 2) { w.close(); return; } kirim("heartbeat", {}, "phoenix"); }; try { const u = URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},22000)"], { type: "text/javascript" })); wk = new Worker(u); wk.onmessage = detak; URL.revokeObjectURL(u); } catch (e) { ti = setInterval(detak, 22000); }
    buka(); return { siar: (ev, p) => nyala && kirim("broadcast", { type: "broadcast", event: ev, payload: p }), hadir: d => { jejak = d; lacak(); }, nyala: () => nyala, tutup: () => { hidup = false; clearTimeout(tBuka); if (wk) wk.terminate(); clearInterval(ti); if (w) { try { w.close(); } catch (e) { /* sudah tertutup */ } } w = null; } };
  }

  /* o: { tamu, host, dengar(pc) } */
  J.Daring = function (o) {
    const H = o.host, dengar = {}, pada = (n, f) => { (dengar[n] = dengar[n] || []).push(f); }, picu = (n, v) => (dengar[n] || []).forEach(f => { try { f(v); } catch (e) { if (window.console) console.error(e); } });
    const D = { orang: new Map(), pada: pada, status: "mati", tamu: !!o.tamu, aku: null, sah: !!o.tamu, bicara: null, antre: [], loket: 0, maks: MAKS, didukung: !!(S && window.WebSocket) }; if (!D.didukung) return D;
    let kn = null, kp = null, urut = 0, jejak = null, masuk = false, mati = false, tiket = null; const periksa = [], hasil = new Map(); let tPeriksa = 0;
    const nama = () => rapi(o.nama(), 24), asal = () => rapi(o.asal ? o.asal() : "", 32);

    /* ---------------- kehadiran ---------------- */
    const pancar = () => { if (!masuk || !kn) return; jejak = { k: D.aku.k, j: D.tamu ? "t" : "p", a: o.rupa(), d: D.sah && !D.tamu ? D.loket : 0 }; if (tiket) { jejak.e = tiket.e; jejak.m = tiket.m; } kn.hadir(jejak); };
    async function hadir(id, m) {
      if (!m || typeof m.k !== "string" || m.k.length !== 88) return; let q = D.orang.get(id); const baru = !q; if (baru) { let h; try { h = hexa(await S.digest("SHA-256", un64(m.k))).slice(0, 16); } catch (e) { return; } if (h !== id || mati) return; q = D.orang.get(id) || { id: id, k: m.k, nama: "", asal: "", x: null, l: "", n: -1 }; D.orang.set(id, q); } else if (q.k !== m.k) return; clearTimeout(q.tHilang); q.tHilang = 0; q.tanpa = 0;
      q.j = m.j === "p" ? "p" : "t"; q.a = Math.max(0, Math.min(3, m.a | 0)); q.mauLoket = m.d | 0; if (q.j === "t") { q.sah = true; q.d = 0; } else { const kc = m.k + "|" + m.e + "|" + m.m, v = hasil.get(kc); if (v === true) sahkan(q); else if (v === undefined) { q.sah = false; q.d = 0; if (m.e && m.m) { hasil.set(kc, null); periksa.push({ kc: kc, k: m.k, e: m.e, m: m.m }); clearTimeout(tPeriksa); tPeriksa = setTimeout(cekTiket, 150); } } }
      if (baru) { ulangGerak = performance.now() + 300 + Math.random() * 900; picu("datang", q); } picu("orang", q);
    }
    function sahkan(q) { const b = !q.sah; q.sah = true; if (q.calonNama) q.nama = q.calonNama; q.d = q.mauLoket === 1 || q.mauLoket === 2 ? q.mauLoket : 0; if (b && !D.tamu && D.sah) kirimKe(q.id, { t: "nama", n: nama() }); picu("orang", q); }
    async function cekTiket() { const l = periksa.splice(0, 12); if (!l.length) return; try { const r = await H.kotaPeriksa(l.map(q => ({ k: q.k, e: q.e, m: q.m }))); if (mati) return; l.forEach((q, i) => { const v = !!(r.h && r.h[i]); hasil.set(q.kc, v); if (v) D.orang.forEach(p => { if (p.k === q.k && p.j === "p") sahkan(p); }); }); } catch (e) { l.forEach(q => hasil.delete(q.kc)); setTimeout(() => { if (!mati) { l.forEach(q => { if (!hasil.has(q.kc)) { hasil.set(q.kc, null); periksa.push(q); } }); cekTiket(); } }, 9000); } if (periksa.length) tPeriksa = setTimeout(cekTiket, 400); }
    /* sinyal kehadiran kadang berkedip (pindah wifi, server menyambung ulang). Selama suaranya masih jalan, percakapan tidak ikut diputus */
    const pergi = id => { const q = D.orang.get(id); if (!q) return; const p = D.bicara && D.bicara.orang.get(id), w = performance.now(); if (p && p.pc && p.st !== "gagal" && !(q.pamit && w - q.pamit < 9000)) { clearTimeout(q.tHilang); q.tHilang = setTimeout(() => { q.tHilang = 0; if (!mati && D.orang.get(id) === q) pergi(id); }, 9000); q.tanpa = (q.tanpa || 0) + 1; if (p.pc.connectionState === "connected" || q.tanpa < 3) return; clearTimeout(q.tHilang); } D.orang.delete(id); D.antre = D.antre.filter(a => a.id !== id); if (D.bicara) { if (D.bicara.ke === id) akhir("pergi"); else keluarkan(id); } picu("pergi", q); picu("orang", q); };

    /* ---------------- pesan rahasia antarperangkat ---------------- */
    const kunciDengan = q => q.kc || (q.kc = S.importKey("raw", un64(q.k), { name: "ECDH", namedCurve: "P-256" }, false, []).then(pk => S.deriveKey({ name: "ECDH", public: pk }, kp.privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])));
    function kirimKe(id, d) { const q = D.orang.get(id); if (!q || !kn) return; const isi = en.encode(JSON.stringify(Object.assign({}, d, { _: ++urut }))); q.kirim = (q.kirim || Promise.resolve()).then(async () => { const kc = await kunciDengan(q), iv = crypto.getRandomValues(new Uint8Array(12)), c = await S.encrypt({ name: "AES-GCM", iv: iv, additionalData: en.encode(D.aku.id + ">" + id) }, kc, isi); kn.siar("p", { d: D.aku.id, k: id, i: b64(iv), c: b64(c) }); }).catch(() => {}); return q.kirim; }
    function terimaRahasia(p) { if (p.k !== D.aku.id || typeof p.d !== "string" || typeof p.c !== "string" || p.c.length > 60000) return; const q = D.orang.get(p.d); if (!q) return; q.baca = (q.baca || Promise.resolve()).then(async () => { let d; try { d = JSON.parse(de.decode(await S.decrypt({ name: "AES-GCM", iv: un64(p.i), additionalData: en.encode(p.d + ">" + D.aku.id) }, await kunciDengan(q), un64(p.c)))); } catch (e) { return; } if (mati || !(d._ > q.n)) return; q.n = d._; await pesan(q, d); }).catch(e => { if (window.console) console.warn(e); }); }

    /* ---------------- siapa boleh mengajak siapa ---------------- */
    D.boleh = q => !!q && (D.tamu ? q.j === "p" && q.sah && q.d > 0 : D.sah && (q.j === "p" ? q.sah : true)); const layak = q => D.tamu ? q.j === "p" && q.sah : D.sah && (q.j === "p" ? q.sah : D.loket > 0);

    async function pesan(q, d) {
      const B = D.bicara, sama = B && d.r === B.r;
      if (d.t === "nama") { if (q.j === "p") { q.calonNama = rapi(d.n, 24); if (q.sah) { q.nama = q.calonNama; picu("orang", q); } } }
      else if (d.t === "minta") { if (typeof d.r !== "string" || d.r.length !== 12) return; if (!layak(q)) { kirimKe(q.id, { t: "tolak", r: d.r, a: "tutup" }); return; } if (D.tamu && d.n) q.nama = rapi(d.n, 24); else if (!D.tamu) { q.nama = rapi(d.n, 24) || q.nama; q.asal = rapi(d.u, 32); } D.antre = D.antre.filter(a => a.id !== q.id); if (D.antre.length > 8) { kirimKe(q.id, { t: "tolak", r: d.r, a: "penuh" }); return; } D.antre.push({ id: q.id, r: d.r, s: d.s ? 1 : 0, a: Array.isArray(d.a) ? d.a.filter(x => typeof x === "string").slice(0, MAKS) : [], w: Date.now() }); if (B && B.s === "panggil" && B.ke === q.id) { if (D.aku.id > q.id) { await D.terima(q.id); return; } return; } if (B) kirimKe(q.id, { t: "antre", r: d.r, n: D.antre.length }); picu("minta", q); }
      else if (d.t === "batal") { D.antre = D.antre.filter(a => !(a.id === q.id && a.r === d.r)); picu("antre", q); }
      else if (!sama) return;
      else if (d.t === "antre") { B.urutan = d.n | 0; picu("bicara", B); }
      else if (d.t === "tolak") { if (B.ke === q.id && B.s === "panggil") akhir(d.a === "tutup" ? "tutup" : d.a === "penuh" ? "penuh" : "tolak"); else picu("tolakUndang", q); }
      else if (d.t === "terima") { if (d.n && D.tamu) q.nama = rapi(d.n, 24); if (B.undang && B.undang.has(q.id)) { B.undang.delete(q.id); const lain = Array.from(B.orang.keys()); lain.forEach(x => kirimKe(x, { t: "tambah", r: B.r, x: q.id })); } else if (B.s !== "panggil" || B.ke !== q.id) return; B.s = "aktif"; B.mulai = B.mulai || Date.now(); clearTimeout(B.jam); await sambung(q.id); picu("bicara", B); }
      else if (d.t === "tambah") { const x = D.orang.get(d.x); if (x && B.orang.has(q.id) && B.orang.size < MAKS) { await sambung(x.id); picu("bicara", B); } }
      else if (!B.orang.has(q.id)) { if (d.t === "sdp") (B.tunda = B.tunda || {})[q.id] = d; }
      else if (d.t === "tulis") { const t = String(d.s || "").slice(0, 600).trim(); if (t) picu("tulis", { q: q, t: t }); }
      else if (d.t === "sdp") await sdp(q.id, d);
      else if (d.t === "ulang") { const p = B.orang.get(q.id); if (D.aku.id < q.id && p.pc && p.pc.signalingState === "stable") await tawarkan(p, true); }
      else if (d.t === "mik") { B.orang.get(q.id).mik = !!d.s; picu("bicara", B); }
      else if (d.t === "tutup") { keluarkan(q.id); }
    }
    const keluarkan = id => { const B = D.bicara, p = B && B.orang.get(id); if (!p) return; lepasP(p); B.orang.delete(id); if (!B.orang.size) akhir("selesai"); else picu("bicara", B); }, lepasP = p => { clearTimeout(p.jam); clearTimeout(p.jamP); if (p.pc) { p.pc.onconnectionstatechange = p.pc.ontrack = null; try { p.pc.close(); } catch (e) { /* sudah tertutup */ } } if (p.aud) { p.aud.srcObject = null; p.aud.remove(); } };

    /* ---------------- suara langsung antarperangkat ----------------
       Peredam gema peramban memotong ucapan saat dua orang bicara bersamaan, bahkan saat memakai
       headset (terukur 11 sampai 28% ucapan hilang, padahal tidak ada paket yang hilang). Jadi peredam
       itu hanya dipakai kalau suara memang keluar dari speaker; lihat cekGema. */
    const SETEL = { headset: { echoCancellation: false, noiseSuppression: true, autoGainControl: true }, speaker: { echoCancellation: "remote-only", noiseSuppression: true, autoGainControl: true } }, tunda = ms => new Promise(ok => setTimeout(ok, ms));
    D.dengar = ""; D.dengarPilih = o.dengar === "headset" || o.dengar === "speaker" ? o.dengar : "auto";
    /* nada singkat "tersambung" diputar sambil mendengarkan mikrofon: terdengar lagi berarti speaker, tidak terdengar berarti headset */
    async function cekGema(aliran) {
      const c = o.konteks && o.konteks(); if (!c) return "speaker"; try { if (c.state !== "running") await Promise.race([c.resume(), tunda(400)]); if (c.state !== "running") return "speaker";
        const sr = c.sampleRate, n1 = Math.round(sr * .13), nada = F => { const d = new Float32Array(n1 * 3); F.forEach((f, k) => { for (let i = 0; i < n1; i++) { const u = i / n1; d[k * n1 + i] = Math.sin(2 * Math.PI * f * i / sr) * Math.min(1, u * 12) * Math.min(1, (1 - u) * 6); } }); return d; }, asli = nada([784, 1047, 1568]), kecoh = nada([868, 1187, 1409]);
        const m = c.createMediaStreamSource(aliran), a = c.createAnalyser(), bf = c.createBuffer(1, asli.length, sr), sm = c.createBufferSource(), g = c.createGain(), KERAS = .24; a.fftSize = 32768; m.connect(a); bf.getChannelData(0).set(asli); sm.buffer = bf; g.gain.value = KERAS; sm.connect(g); g.connect(c.destination);
        const f = Math.max(1, Math.round(sr / 8000)), kecil = x => { const n = Math.floor(x.length / f), y = new Float32Array(n); for (let i = 0; i < n; i++) { let t = 0; for (let k = 0; k < f; k++) t += x[i * f + k]; y[i] = t / f; } return y; }, ra = kecil(asli), rk = kecil(kecoh), cocok = (x, t) => { let e = 0, mx = 0; for (const v of t) e += v * v; for (let g2 = 0; g2 + t.length <= x.length; g2++) { let q = 0; for (let i = 0; i < t.length; i++) q += x[g2 + i] * t[i]; q = Math.abs(q); if (q > mx) mx = q; } return mx / e; };
        await tunda(120); sm.start(); const t0 = c.currentTime, rek = new Float32Array(a.fftSize); let kuat = 0, acuan = 1e-9; for (const w of [.52, .72, .95]) { await tunda(Math.max(0, (t0 + w - c.currentTime) * 1000)); a.getFloatTimeDomainData(rek); const x = kecil(rek), q = cocok(x, ra) / KERAS; if (q > kuat) { kuat = q; acuan = cocok(x, rk) / KERAS + 1e-9; } if (kuat > .02 && kuat > acuan * 3) break; } m.disconnect(); D.gema = [kuat, kuat / acuan]; return kuat > .008 && kuat > acuan * 2.6 ? "speaker" : "headset";
      } catch (e) { return "speaker"; }
    }
    const ambilMik = m => navigator.mediaDevices.getUserMedia({ audio: m }), henti = a => a && a.getTracks().forEach(t => t.stop());
    /* membuka mikrofon dengan setelan yang cocok, lalu memasangnya ke semua lawan bicara */
    async function bukaMik(B, ulang) {
      let m = D.dengarPilih, a; if (m === "auto") { if (!ulang && B.dengar) m = B.dengar; else { const k = await ambilMik({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }); if (D.bicara !== B) { henti(k); return false; } m = await cekGema(k); henti(k); if (D.bicara !== B) return false; } }
      a = await ambilMik(SETEL[m]); if (D.bicara !== B) { henti(a); return false; } const lama = B.aliran, t = a.getAudioTracks()[0]; B.aliran = a; B.dengar = D.dengar = m; t.enabled = B.mik || !lama; t.contentHint = "speech"; t.onmute = () => { B.diam = true; picu("bicara", B); }; t.onunmute = () => { B.diam = false; picu("bicara", B); }; t.onended = () => { if (D.bicara === B && B.aliran === a) bukaMik(B, true).catch(() => { B.aliran = null; B.mik = false; picu("mikGagal", "putus"); picu("bicara", B); }); };
      for (const p of B.orang.values()) await pasangMik(p); henti(lama); picu("dengar", m); picu("aliran", B); return true;
    }
    D.aturDengar = async m => { D.dengarPilih = m; const B = D.bicara; if (B && B.aliran && !B.siapMik) { B.siapMik = true; picu("bicara", B); try { await bukaMik(B, true); } catch (e) { picu("mikGagal", e && e.name); } B.siapMik = false; if (D.bicara === B) picu("bicara", B); } };
    let tAlat = 0; const gantiAlat = () => { clearTimeout(tAlat); tAlat = setTimeout(() => { const B = D.bicara; D.dengarPilih = "auto"; if (B && B.aliran && B.mik) D.aturDengar("auto"); }, 1400); }; if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener("devicechange", gantiAlat);
    const esSiap = pc => new Promise(ok => { if (pc.iceGatheringState === "complete") return ok(); const t = setTimeout(ok, 2600); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); });
    const pasangMik = async p => { const B = D.bicara; if (!p.tr || !B) return; try { await p.tr.sender.replaceTrack(B.aliran ? B.aliran.getAudioTracks()[0] : null); } catch (e) { /* sambungan sudah ditutup */ } };
    const ubahP = (p, st) => { if (p.st !== st) { p.st = st; if (D.bicara) picu("bicara", D.bicara); } }, masih = p => !!(D.bicara && D.bicara.orang.get(p.id) === p);
    async function tawarkan(p, ulang) { const B = D.bicara; await p.pc.setLocalDescription(await p.pc.createOffer(ulang ? { iceRestart: true } : undefined)); await esSiap(p.pc); if (p.pc.signalingState !== "closed" && masih(p)) kirimKe(p.id, { t: "sdp", r: B.r, j: "offer", s: p.pc.localDescription.sdp }); }
    /* jalur suara putus di tengah jalan: cari jalur baru, percakapan tetap berjalan */
    function pulihkan(p) { clearTimeout(p.jamP); if (!masih(p) || p.pc.connectionState === "connected") return; p.ulang = (p.ulang || 0) + 1; if (p.ulang > 6) { ubahP(p, "gagal"); return; } ubahP(p, p.pernah ? "pulih" : "menyambung"); if (D.aku.id < p.id) tawarkan(p, true).catch(() => {}); else kirimKe(p.id, { t: "ulang", r: D.bicara.r }); p.jamP = setTimeout(() => pulihkan(p), 5000 + p.ulang * 1000); }
    async function sambung(id) {
      const B = D.bicara; if (!B || B.orang.has(id)) return; const p = { id: id, st: "menyambung", mik: false }; B.orang.set(id, p); if (!window.RTCPeerConnection) { p.st = "gagal"; return; }
      const pc = p.pc = new RTCPeerConnection({ iceServers: ES }); p.jam = setTimeout(() => { if (p.st !== "nyala" && !p.pernah) ubahP(p, "gagal"); }, 22000);
      pc.ontrack = e => { const a = p.aud = p.aud || new Audio(); a.autoplay = true; a.playsInline = true; a.srcObject = e.streams[0] || new MediaStream([e.track]); try { if ("jitterBufferTarget" in e.receiver) e.receiver.jitterBufferTarget = 120; else if ("playoutDelayHint" in e.receiver) e.receiver.playoutDelayHint = .12; } catch (x) { /* peramban lama */ } a.play().catch(() => { p.bisu = true; picu("ketuk"); }); };
      pc.onconnectionstatechange = () => { const s = pc.connectionState; clearTimeout(p.jamP); if (s === "connected") { clearTimeout(p.jam); p.ulang = 0; p.pernah = true; ubahP(p, "nyala"); } else if (s === "failed") pulihkan(p); else if (s === "disconnected") p.jamP = setTimeout(() => pulihkan(p), 2200); };
      try { if (D.aku.id < id) { p.tr = pc.addTransceiver("audio", { direction: "sendrecv" }); await pasangMik(p); await tawarkan(p); if (pc.signalingState === "closed") return; } else if (B.tunda && B.tunda[id]) { const d = B.tunda[id]; delete B.tunda[id]; await sdp(id, d); } } catch (e) { ubahP(p, "gagal"); }
      if (B.mik) kirimKe(id, { t: "mik", r: B.r, s: 1 }); if (!B.ukur) B.ukur = setInterval(() => ukurMutu(B), 2000);
    }
    async function sdp(id, d) { const B = D.bicara, p = B && B.orang.get(id); if (!p || !p.pc || typeof d.s !== "string" || !/^v=0/.test(d.s)) return; try { if (d.j === "offer") { await p.pc.setRemoteDescription({ type: "offer", sdp: d.s }); p.tr = p.pc.getTransceivers()[0]; if (p.tr) p.tr.direction = "sendrecv"; await pasangMik(p); await p.pc.setLocalDescription(await p.pc.createAnswer()); await esSiap(p.pc); if (p.pc.signalingState === "closed") return; kirimKe(id, { t: "sdp", r: B.r, j: "answer", s: p.pc.localDescription.sdp }); } else if (p.pc.signalingState === "have-local-offer") await p.pc.setRemoteDescription({ type: "answer", sdp: d.s }); } catch (e) { if (!p.pernah) { p.st = "gagal"; picu("bicara", B); } } }
    /* mutu suara yang datang: berapa persen yang harus ditambal karena paketnya telat atau hilang */
    async function ukurMutu(B) { if (D.bicara !== B) { clearInterval(B.ukur); return; } for (const p of B.orang.values()) { if (!p.pc || p.st !== "nyala") continue; try { const s = await p.pc.getStats(); let q = null, r = null; s.forEach(x => { if (x.type === "inbound-rtp") q = x; else if (x.type === "candidate-pair" && x.nominated && x.currentRoundTripTime != null) r = x.currentRoundTripTime; }); if (!q) continue; const l = p.lalu, k = { n: q.totalSamplesReceived || 0, h: (q.concealedSamples || 0) - (q.silentConcealedSamples || 0), e: q.totalAudioEnergy || 0 }; p.lalu = k; p.rtt = r; if (!l) continue; const n = k.n - l.n, u = n > 0 ? 100 * Math.max(0, k.h - l.h) / n : 0; p.tambal = (p.tambal || 0) * .5 + u * .5; const g = p.tambal > 5 ? 1 : p.tambal < 2 ? 0 : p.goyah || 0, hn = p.mik && k.e - l.e < 1e-9 ? (p.hening || 0) + 1 : 0, ub = g !== p.goyah || (hn > 4) !== ((p.hening || 0) > 4); p.goyah = g; p.hening = hn; if (ub && D.bicara === B) picu("bicara", B); } catch (e) { /* sambungan sedang ditutup */ } } }
    D.mik = async nyala => {
      const B = D.bicara; if (!B || B.siapMik) return false; if (nyala && !B.aliran) { B.siapMik = true; picu("bicara", B); let ok = false; try { ok = await bukaMik(B); } catch (e) { B.siapMik = false; if (D.bicara === B) picu("bicara", B); picu("mikGagal", e && e.name); return false; } B.siapMik = false; if (!ok) return false; }
      B.mik = !!nyala && !!B.aliran; if (B.aliran) B.aliran.getAudioTracks().forEach(t => { t.enabled = B.mik; }); B.orang.forEach(p => kirimKe(p.id, { t: "mik", r: B.r, s: B.mik ? 1 : 0 })); picu("bicara", B); return B.mik;
    };
    /* siapa yang sedang bersuara, untuk penanda di atas kepala */
    D.dengarkan = () => { const B = D.bicara; if (!B) return; const w = performance.now(); B.orang.forEach(p => { if (p.st !== "nyala" || !p.mik) return; const r = p.pc.getReceivers()[0], s = r && r.getSynchronizationSources && r.getSynchronizationSources()[0]; if (s && s.audioLevel > .018) { const q = D.orang.get(p.id); if (q) q.suara = w; } }); };
    D.putar = () => { if (D.bicara) D.bicara.orang.forEach(p => { if (p.bisu && p.aud) p.aud.play().then(() => { p.bisu = false; }).catch(() => {}); }); };

    /* ---------------- mengajak, menerima, mengakhiri ---------------- */
    D.minta = (id, suara) => { const q = D.orang.get(id); if (!D.boleh(q)) return false; if (D.bicara) D.akhiri(); const B = D.bicara = { r: acakId(), s: "panggil", ke: id, suara: !!suara, orang: new Map(), mik: false, aliran: null, undang: new Set() }; B.jam = setTimeout(() => { if (D.bicara === B && B.s === "panggil" && !B.urutan) { kirimKe(id, { t: "batal", r: B.r }); akhir("diam"); } }, 60000); kirimKe(id, { t: "minta", r: B.r, n: nama(), u: asal(), s: suara ? 1 : 0, a: [] }); picu("bicara", B); return true; };
    D.terima = async id => { const a = D.antre.find(q => q.id === id) || D.antre[0]; if (!a || !D.orang.has(a.id)) return false; if (D.bicara) D.akhiri(); D.antre = D.antre.filter(q => q !== a); const B = D.bicara = { r: a.r, s: "aktif", ke: a.id, orang: new Map(), mik: false, aliran: null, undang: new Set(), mulai: Date.now() }; kirimKe(a.id, { t: "terima", r: a.r, n: D.orang.get(a.id).j === "p" ? nama() : "" }); picu("bicara", B); await sambung(a.id); for (const x of a.a) if (D.orang.has(x) && B.orang.size < MAKS) await sambung(x); picu("bicara", B); picu("antre"); return true; };
    D.tolak = id => { const a = D.antre.find(q => q.id === id); if (!a) return; D.antre = D.antre.filter(q => q !== a); kirimKe(id, { t: "tolak", r: a.r }); picu("antre"); };
    D.undang = id => { const B = D.bicara, q = D.orang.get(id); if (!B || B.s !== "aktif" || D.tamu || !q || !D.sah || B.orang.has(id) || B.orang.size >= MAKS) return false; B.undang.add(id); kirimKe(id, { t: "minta", r: B.r, n: nama(), s: 1, a: Array.from(B.orang.keys()) }); return true; };
    D.tulis = t => { const B = D.bicara; t = String(t || "").slice(0, 600).trim(); if (!B || B.s !== "aktif" || !t) return false; B.orang.forEach(p => kirimKe(p.id, { t: "tulis", r: B.r, s: t })); return true; };
    function akhir(sebab) { const B = D.bicara; if (!B) return; D.bicara = null; clearTimeout(B.jam); clearInterval(B.ukur); B.orang.forEach(lepasP); if (B.aliran) B.aliran.getTracks().forEach(t => t.stop()); picu("usai", { sebab: sebab, B: B }); picu("bicara", null); }
    D.akhiri = () => { const B = D.bicara; if (!B) return; if (B.s === "panggil") kirimKe(B.ke, { t: "batal", r: B.r }); else B.orang.forEach(p => kirimKe(p.id, { t: "tutup", r: B.r })); if (B.undang) B.undang.forEach(x => kirimKe(x, { t: "batal", r: B.r })); akhir("aku"); };

    /* ---------------- gerak: dikirim seperlunya, sisanya diperkirakan di layar penerima ---------------- */
    let lg = null, tg = 0, ulangGerak = 0; D.gerak = s => {
      if (!masuk || !kn || !kn.nyala() || !D.orang.size) return; const w = performance.now(), dt = (w - tg) / 1000; let kirim = !lg || ulangGerak && w > ulangGerak; if (lg && !kirim) { if (dt < (s.ramai ? .11 : .28)) return; const f = Math.min(dt, 1.6) * lg.v, jx = s.x - lg.x - Math.sin(lg.y) * f, jz = s.z - lg.z - Math.cos(lg.y) * f, j = Math.hypot(jx, jz), dy = Math.abs(Math.atan2(Math.sin(s.y - lg.y), Math.cos(s.y - lg.y))); let dekat = false; D.orang.forEach(q => { if (q.l === s.l && q.x != null && Math.hypot(q.x - s.x, q.z - s.z) < 260) dekat = true; }); const jd = s.ramai ? .12 : dekat ? .6 : 4; kirim = lg.l !== s.l || lg.g !== s.g || lg.m !== s.m || lg.n !== s.n || lg.kur !== s.kur || !s.n && dt > jd && (j > (s.ramai ? .12 : s.m ? 1.2 : .4) || dy > (s.ramai ? .04 : .35) || lg.v > .1 !== s.v > .1); } if (!kirim) return; ulangGerak = 0; lg = Object.assign({}, s); tg = w;
      kn.siar("g", { a: [D.aku.id, +s.x.toFixed(2), +s.z.toFixed(2), +s.y.toFixed(2), +s.v.toFixed(1), s.l, s.g || "", s.m || "", s.w || "", s.n || "", s.kur | 0] }); };
    const geser = a => { if (!Array.isArray(a)) return; const q = D.orang.get(a[0]); if (!q) return; const x = +a[1], z = +a[2], y = +a[3], v = +a[4]; if (![x, z, y, v].every(isFinite) || Math.abs(x) > 9000 || Math.abs(z) > 9000) return; const l = String(a[5] || "").slice(0, 3); if (q.l !== l || q.x == null) { q.lx = x; q.lz = z; q.ly = y; } q.x = x; q.z = z; q.y = y; q.v = Math.max(-10, Math.min(60, v)); q.l = l; q.g = String(a[6] || "").slice(0, 8); q.m = String(a[7] || "").slice(0, 10); q.w = /^#[0-9a-f]{6}$/i.test(a[8]) ? a[8] : ""; const n = /^[0-9a-f]{16}$/.test(a[9]) && a[9] !== q.id ? a[9] : "", kr = Math.max(0, Math.min(30, a[10] | 0)), ub = (q.n2 || "") !== n || q.kur !== kr; q.n2 = n; q.kur = kr; q.t = performance.now(); if (ub) picu("tumpang", q); };
    /* letak orang lain pada saat ini, halus */
    D.letak = (q, dt) => { if (q.x == null) return null; const f = Math.min(1.6, (performance.now() - q.t) / 1000) * (q.v || 0), x = q.x + Math.sin(q.y) * f, z = q.z + Math.cos(q.y) * f, k = Math.hypot(x - q.lx, z - q.lz) > 14 ? 1 : 1 - Math.exp(-7 * dt), dy = Math.atan2(Math.sin(q.y - q.ly), Math.cos(q.y - q.ly)); const x0 = q.lx, z0 = q.lz; q.lx += (x - q.lx) * k; q.lz += (z - q.lz) * k; q.ly += dy * (1 - Math.exp(-8 * dt)); q.lv = k === 1 ? 0 : Math.hypot(q.lx - x0, q.lz - z0) / Math.max(dt, .004); q.ph = (q.ph || 0) + (q.lv * 2.05 + (q.lv > .2 ? 2.6 : 0)) * dt; return q; };

    /* ---------------- buka, masuk, jaga, tutup ---------------- */
    D.buka = async () => {
      if (D.aku || mati) return; D.aku = {}; try { kp = await S.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]); const raw = await S.exportKey("raw", kp.publicKey); D.aku.k = b64(raw); D.aku.id = hexa(await S.digest("SHA-256", raw)).slice(0, 16); } catch (e) { D.didukung = false; return; } if (mati) return;
      kn = Kanal(D.aku.id, { hadir: hadir, pergi: pergi, siar: (ev, p) => { if (ev === "g") geser(p.a); else if (ev === "p") terimaRahasia(p); else if (ev === "x") { const q = D.orang.get(p.d); if (q) q.pamit = performance.now(); } }, status: s => { D.status = s; if (s === "nyala") { ulangGerak = performance.now() + 500; } picu("status", s); } }); if (!D.tamu && !o.lihat) ambilTiket(); window.addEventListener("pagehide", tinggalkan); window.addEventListener("pageshow", kembali);
    };
    /* halaman yang ditinggalkan bisa disimpan hidup-hidup oleh peramban; hadirnya dicabut saat itu juga, dan dibuka segar bila kembali */
    const pamit = k => { if (k && D.aku && D.aku.id) k.siar("x", { d: D.aku.id }); }, tinggalkan = () => { if (D.bicara) akhir("aku"); const k = kn; kn = null; pamit(k); if (k) k.tutup(); }, kembali = e => { if (e.persisted && !mati) location.reload(); };
    async function ambilTiket() { try { const r = await H.kotaTiket(D.aku.k); if (mati) return; if (!r || !r.m) throw new Error("kosong"); tiket = { e: r.e, m: r.m }; D.sah = true; hasil.forEach((v, k) => { if (v === true) D.orang.forEach(q => { if (k.indexOf(q.k + "|") === 0) kirimKe(q.id, { t: "nama", n: nama() }); }); }); pancar(); picu("sah", true); } catch (e) { if (!mati) { picu("sah", false); setTimeout(() => { if (!mati && !D.sah) ambilTiket(); }, 20000); } } }
    D.masuk = () => { masuk = true; lg = null; pancar(); }; D.segar = pancar; D.jaga = n => { D.loket = n; pancar(); picu("loket", n); };
    D.petugas = () => Array.from(D.orang.values()).filter(q => q.j === "p" && q.sah && q.d > 0); D.pegawai = () => Array.from(D.orang.values()).filter(q => q.j === "p" && q.sah); D.tamuLain = () => Array.from(D.orang.values()).filter(q => q.j === "t");
    D.tutup = () => { if (D.bicara) D.akhiri(); const k = kn; mati = true; window.removeEventListener("pagehide", tinggalkan); window.removeEventListener("pageshow", kembali); clearTimeout(tPeriksa); setTimeout(() => { pamit(k); if (k) k.tutup(); }, 250); kn = null; D.orang.forEach(q => clearTimeout(q.tHilang)); if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) navigator.mediaDevices.removeEventListener("devicechange", gantiAlat); };
    return D;
  };
})();
