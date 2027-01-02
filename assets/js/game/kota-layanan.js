/* =====================================================================
   Virtual Office BPS Kukar, bagian rekap layanan PST.

   Di sisi petugas loket: percakapan dengan tamu dicatat otomatis satu baris
   (waktu mulai, lama, jalur, loket, petugas), lalu muncul kartu kecil untuk
   memilih topik dan hasilnya. Di sisi tamu: kartu nilai sesudah selesai.
   Kedua pihak memakai kode percakapan yang sama, jadi nilai tamu menempel
   ke baris yang benar tanpa menyebut siapa tamunya. Nama tamu dan isi
   percakapan tidak pernah masuk ke bagian ini.
   ===================================================================== */
(function () {
  "use strict";
  const J = window.PINTU_KOTA = window.PINTU_KOTA || {};
  /* sama persis dengan LAYANAN_TOPIK, LAYANAN_HASIL, LAYANAN_ASAL di apps-script/Kode.gs */
  const TOPIK = ["Kependudukan", "Kemiskinan dan sosial", "Ketenagakerjaan", "IPM", "Ekonomi dan PDRB", "Harga dan inflasi", "Pertanian", "Data kecamatan atau desa", "Konsep dan metodologi", "Rekomendasi statistik", "Data mikro", "Publikasi", "Lainnya"];
  const HASIL = ["Terjawab", "Perlu tindak lanjut", "Dirujuk ke instansi lain"], ASAL = ["Pelajar atau mahasiswa", "Dosen atau peneliti", "Instansi pemerintah", "Swasta", "Media", "Umum"], NILAI = ["Kurang sekali", "Kurang", "Cukup", "Baik", "Sangat baik"];
  const KUNCI = "pintu-layanan-antre", CATAT = 30000, MIN = 20000, HARI = 864e5, LAMA_NILAI = 90000;
  const CSS = `
.kt-lay{position:absolute;right:16px;bottom:16px;width:min(430px,calc(100% - 32px));max-height:calc(100% - 80px);display:none;flex-direction:column;background:#F7F4E8;color:#1B2420;border-radius:14px;padding:14px 8px 14px 16px;pointer-events:auto;box-shadow:0 14px 40px rgba(0,0,0,.45);animation:kt-lay .22s ease-out}.kt-lay.ada{display:flex}.kt-lay.rinci{width:min(500px,calc(100% - 32px))}.kt-lay:focus{outline:none}@keyframes kt-lay{from{opacity:0}}
.kt-lay header{display:flex;align-items:flex-start;gap:8px}.kt-lay header div{flex:1;min-width:0}.kt-lay h3{margin:0;font:800 18px/1.25 var(--f-display)}.kt-lay header p{margin:2px 0 0;font-size:14px;line-height:1.4;color:#47564E}.kt-lay .kt-lx{appearance:none;border:0;background:none;cursor:pointer;width:44px;height:44px;margin:-8px 0 -6px;border-radius:10px;display:grid;place-items:center;flex:none}.kt-lay .kt-lx:hover{background:#E6E1CF}
.kt-lis{flex:0 1 auto;min-height:0;overflow:auto;touch-action:pan-x pan-y;overscroll-behavior:contain;padding:6px 8px 6px;margin:-2px 0 0 -8px}.kt-lis h4{margin:10px 0 7px;font:700 14px/1.3 var(--f-body)}.kt-lp{display:flex;flex-wrap:wrap;gap:6px}.kt-lp button,.kt-ln button{appearance:none;border:0;cursor:pointer;background:#E2DDCB;border-radius:10px;min-height:44px;padding:6px 12px;font-weight:600;font-size:14px;line-height:1.2}.kt-lp button:hover,.kt-ln button:hover{background:#D5CFB9}.kt-lay button[aria-pressed=true]{background:#14713F;color:#fff}.kt-lay button:focus-visible{outline:3px solid #0E4F2C;outline-offset:2px}.kt-lay button:disabled{opacity:.6;cursor:default}
.kt-ln{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:4px}.kt-ln button{min-height:64px;padding:7px 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:13px}.kt-ln button b{font:800 20px/1 var(--f-display)}
.kt-lay footer{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 8px 0 0}.kt-lay footer p{flex:1;min-width:170px;margin:0;font-size:13.500px;line-height:1.4;color:#47564E}.kt-lay footer p.awas{color:#8A2F1C;font-weight:600}.kt-lay footer p.beres{color:#14532D;font-weight:600}.kt-lay footer .kt-b.ya{background:#14713F;color:#fff!important}.kt-lay footer .kt-b.nanti{background:#E2DDCB}
.kt-panggil.ada~.kt-lay{max-height:calc(100% - 176px)}.kt-cakap[style*=block]~.kt-lay,.kt.hp .kt-panggil.ada~.kt-lay{visibility:hidden}.berlayanan .kt-petunjuk,.berlayanan .kt-kartu,.kt.hp.berlayanan .kt-jalan,.kt.hp.berlayanan .kt-jam{display:none}.berlayanan:not(.hp) .kt-pesan,.berlayanan:not(.hp) .kt-ajak{left:auto;right:532px;transform:none;max-width:max(200px,calc(100% - 560px))}.berlayanan:not(.hp) .kt-jalan{max-width:max(170px,calc(100% - 772px))}
.kt.hp .kt-lay,.kt.hp .kt-lay.rinci{right:auto;left:50%;bottom:8px;transform:translateX(-50%);width:min(560px,calc(100% - 20px));max-height:calc(100% - 64px);padding:8px 6px 10px 14px}.kt.hp .kt-lay.rinci{width:min(680px,calc(100% - 20px));padding:4px 6px 8px 14px}.kt.hp .kt-lay header div{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px}.kt.hp .kt-lay h3{font-size:16px}.kt.hp .kt-lay header p{margin:0;font-size:13px}.kt.hp .kt-lay header{align-items:center}.kt.hp .kt-lay .kt-lx{margin:-4px 0}.kt.hp .kt-lis h4{margin:6px 0 5px;font-size:13px}.kt.hp .rinci .kt-lis{padding:3px 8px 3px}.kt.hp .rinci h4{margin:3px 0 3px}.kt.hp .kt-lp{gap:5px}.kt.hp .kt-lp button{font-size:13px;padding:6px 10px}.kt.hp .kt-ln{margin-top:0}.kt.hp .kt-ln button{min-height:54px;padding:5px 3px;gap:3px;font-size:12.500px}.kt.hp .kt-ln button b{font-size:18px}.kt.hp .kt-lay footer{padding-top:6px}.kt.hp .rinci footer{padding-top:2px}.kt.hp .kt-lay footer p{font-size:12.500px;line-height:1.35}.kt.hp.berlayanan .kt-pesan{bottom:auto;top:8px}
@media(prefers-reduced-motion:reduce){.kt-lay{animation:none}}`;

  /* o: { api, U, D, petugas() } */
  J.Layanan = function (o) {
    const api = o.api, U = o.U, D = o.D, H = api.host, lp = U.el, hp = U.hp, panggung = lp.closest(".gm-panggung"), gaya = document.createElement("style"), e = document.createElement("section"); gaya.textContent = CSS; document.head.appendChild(gaya);
    e.className = "kt-lay"; e.tabIndex = -1; e.setAttribute("role", "dialog"); e.setAttribute("aria-labelledby", "kt-lay-j"); lp.insertBefore(e, lp.querySelector(".kt-tirai"));
    let mati = false, c = null, kartu = null, tMuncul = 0, tTutup = 0;

    /* ---------------- catatan yang belum sampai ke server ----------------
       Ditulis dulu ke perangkat, dihapus sesudah server menjawab. Jadi internet putus atau tab ditutup
       tepat di akhir percakapan tidak menghilangkan catatan. Isinya hanya yang dikirim, tanpa nama tamu. */
    let ingat = [], jalan = false, tUlang = 0, jeda = 0; const sampai = new Set(), lewat = new Set();
    const baca = () => { let a; try { a = JSON.parse(localStorage.getItem(KUNCI) || "[]"); } catch (x) { a = ingat; } return (Array.isArray(a) ? a : []).filter(q => q && /^[0-9a-f]{12}$/.test(q.id) && Date.now() - q.w < 7 * HARI); }, tulis = a => { ingat = a = a.slice(-80); try { if (a.length) localStorage.setItem(KUNCI, JSON.stringify(a)); else localStorage.removeItem(KUNCI); } catch (x) { /* penyimpanan ditutup: cukup diingat selama halaman terbuka */ } };
    const keServer = async d => H.layananCatat ? H.layananCatat(d) : H.panggil ? H.panggil("layananCatat", d) : Promise.reject(new Error("Belum tersambung ke server."));
    const antre = d => { const a = baca(), l = a.find(q => q.id === d.id); if (l) Object.assign(l, d, { v: l.v + 1 }); else a.push(Object.assign({}, d, { v: 1, w: Date.now(), s: sampai.has(d.id) ? 1 : 0 })); tulis(a); lewat.delete(d.id); kirim(); };
    async function kirim() {
      if (jalan) return; jalan = true; clearTimeout(tUlang); lewat.clear();
      for (let q; (q = baca().find(x => !lewat.has(x.id)));) {
        const d = Object.assign({}, q); delete d.v; delete d.w; delete d.s;
        /* server hanya menerima waktu mulai sampai sehari ke belakang; lewat dari itu waktu aslinya ditulis di catatan */
        if (!q.s && Date.now() - q.mulai > HARI - 36e5) d.catatan = "Terkirim terlambat. Mulai " + new Date(q.mulai).toLocaleString("id-ID", { timeZone: "Asia/Makassar", dateStyle: "medium", timeStyle: "short" }) + " WITA.";
        try { await keServer(d); sampai.add(q.id); const a = baca(), k = a.find(x => x.id === q.id); if (k && k.v !== q.v) { k.s = 1; tulis(a); } else tulis(a.filter(x => x !== k)); } catch (x) { lewat.add(q.id); }
        kabari(q.id);
      }
      jalan = false; jeda = lewat.size ? Math.min(300000, jeda ? jeda * 2 : 15000) : 0; if (jeda && !mati) tUlang = setTimeout(kirim, jeda);
    }

    /* ---------------- mengikuti percakapan ---------------- */
    const jenis = id => (D.orang.get(id) || {}).j, dijaga = id => { const q = D.orang.get(id); return !!q && q.j === "p" && q.sah && q.d > 0; }, panjang = k => (k.akhir || Date.now()) - k.mulai;
    /* petugas kedua yang diundang bergabung tidak ikut mencatat, supaya lama layanan di baris yang sama tidak tertimpa lamanya sendiri */
    const layak = k => !D.tamu && k.tamu && k.loket > 0 && !k.lain;
    function ikuti(B) {
      B = B || D.bicara; if (mati || !B || B.s !== "aktif") return; const ids = Array.from(B.orang.keys());
      if (!c || c.r !== B.r) { const k = c = { r: B.r, mulai: B.mulai || Date.now(), akhir: 0, tamu: false, hadir: false, suara: false, pesan: 0, loket: 0, lain: false, undangan: jenis(B.ke) === "p" }; k.jam = setTimeout(() => { if (!mati && c === k && layak(k)) catat(k); }, Math.max(0, CATAT - panjang(k))); }
      if (jenis(B.ke) === "t") c.tamu = true; if (!D.tamu && !c.loket) c.loket = D.loket; if (D.tamu) { if (dijaga(B.ke) || ids.some(dijaga)) c.loket = 1; } else if (c.undangan && ids.some(dijaga)) c.lain = true;
      if (B.mik || Array.from(B.orang.values()).some(p => p.mik)) c.suara = true;
      /* tamu sudah pamit tetapi sesama pegawai masih mengobrol: lama layanan berhenti di sini */
      if (!D.tamu) { const ada = ids.some(x => jenis(x) === "t"); if (ada) { c.tamu = c.hadir = true; c.akhir = 0; } else if (c.hadir && !c.akhir) c.akhir = Date.now(); }
    }
    const catat = k => { const d = { id: k.r, mulai: k.mulai, menit: Math.max(.1, Math.round(panjang(k) / 6000) / 10), jalur: k.suara ? "suara" : "tulisan", loket: k.loket, petugas: String(o.petugas && o.petugas() || "").slice(0, 60) }; if (k.topik) d.topik = k.topik; if (k.hasil) d.hasil = k.hasil; antre(d); };
    const kirimAsli = D.tulis, hitungP = () => { ikuti(); if (c) c.pesan++; }, tulisHitung = t => { const ok = kirimAsli(t); if (ok) hitungP(); return ok; }; if (kirimAsli) D.tulis = tulisHitung;
    D.pada("tulis", hitungP); D.pada("loket", () => { if (!mati) ikuti(); });
    D.pada("bicara", () => { if (mati) return; if (D.bicara) { clearTimeout(tMuncul); tutup(); } ikuti(); });
    D.pada("usai", d => {
      ikuti(d && d.B); const k = c; c = null; if (mati || !k) return; clearTimeout(k.jam); k.akhir = k.akhir || Date.now(); if (panjang(k) < MIN && !k.pesan) return; if (D.tamu ? !k.loket : !layak(k)) return; if (!D.tamu) catat(k);
      /* ditunda sebentar: kalau langsung disambung percakapan berikutnya, kartunya tidak jadi muncul */ clearTimeout(tMuncul); tMuncul = setTimeout(() => { if (!mati && !D.bicara) tampil(k); }, 400);
    });

    /* ---------------- kartu ---------------- */
    const tombol = (k, l) => l.map((t, i) => '<button type="button" aria-pressed="false" data-' + k + '="' + i + '">' + t + "</button>").join(""), silang = '<button type="button" class="kt-lx" data-tutup aria-label="Tutup"><svg class="kt-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>', $ = s => e.querySelector(s);
    const status = (t, kelas) => { const p = $("footer p"); if (p && p.textContent !== t) p.textContent = t; if (p) p.className = kelas || ""; }, hitungMundur = ms => { clearTimeout(tTutup); tTutup = ms ? setTimeout(tutup, ms) : 0; };
    function tampil(k) {
      kartu = k; const mnt = Math.round(panjang(k) / 60000);
      e.innerHTML = D.tamu
        ? '<header><div><h3 id="kt-lay-j">Bagaimana layanannya?</h3></div>' + silang + '</header><div class="kt-lis"><div class="kt-ln" role="group" aria-label="Nilai layanan, 1 sampai 5">' + NILAI.map((t, i) => '<button type="button" aria-pressed="false" data-nilai="' + (i + 1) + '"><b>' + (i + 1) + "</b><span>" + t + '</span></button>').join("") + '</div><h4 id="kt-lay-a">Kamu dari mana? (boleh dilewati)</h4><div class="kt-lp" role="group" aria-labelledby="kt-lay-a">' + tombol("asal", ASAL) + '</div></div><footer><p role="status">Dikirim tanpa nama dan tanpa isi percakapan.</p><button type="button" class="kt-b nanti" data-tutup>Lewati</button><button type="button" class="kt-b ya" data-kirim>Kirim</button></footer>'
        : '<header><div><h3 id="kt-lay-j">Layanan tercatat</h3><p>' + (mnt < 1 ? "Kurang dari 1 menit" : mnt + " menit") + " lewat " + (k.suara ? "suara" : "tulisan") + " di loket " + k.loket + ".</p></div>" + silang + '</header><div class="kt-lis"><h4 id="kt-lay-t">Topik yang ditanyakan</h4><div class="kt-lp" role="group" aria-labelledby="kt-lay-t">' + tombol("topik", TOPIK) + '</div><h4 id="kt-lay-h">Hasilnya</h4><div class="kt-lp" role="group" aria-labelledby="kt-lay-h">' + tombol("hasil", HASIL) + '</div></div><footer><p role="status"></p></footer>';
      e.classList.toggle("rinci", !D.tamu); e.classList.add("ada"); lp.classList.add("berlayanan"); U.lepasKunci(); if (D.tamu) hitungMundur(LAMA_NILAI); else kabari(k.r);
      /* fokus ke kartunya, bukan ke tombol, supaya Enter yang baru saja ditekan tidak memilih apa pun */ const f = document.activeElement; if (!/^(INPUT|TEXTAREA|SELECT)$/.test((f || {}).tagName || "") || !f.getClientRects().length) { if (!U.bukuAda() && !api.dijeda()) e.focus({ preventScroll: true }); }
    }
    function tutup() { if (!kartu) return; kartu = null; hitungMundur(0); const f = e.contains(document.activeElement); e.classList.remove("ada"); e.textContent = ""; lp.classList.remove("berlayanan"); if (f && panggung) panggung.focus({ preventScroll: true }); }
    /* keadaan simpanan di kartu petugas */
    function kabari(id) {
      const k = kartu; if (!k || D.tamu || k.r !== id) return; const sisa = baca().some(q => q.id === id), isi = [k.topik, k.hasil].filter(Boolean).join(", ");
      if (sisa && !lewat.has(id)) { status("Menyimpan\u2026"); return; } if (sisa) status("Server belum terjangkau. Catatan aman di perangkat ini dan dikirim ulang otomatis.", "awas"); else if (isi) { status("Tersimpan: " + isi + ".", "beres"); } else status("Bisa dilengkapi nanti di halaman Layanan PST.");
      if (k.topik && k.hasil) hitungMundur(sisa ? 9000 : 5000);
    }
    const tekan = (sel, b) => { e.querySelectorAll(sel).forEach(x => x.setAttribute("aria-pressed", String(x === b))); }, nilai = n => { if (!kartu || kartu.kirim) return; kartu.nilai = n; tekan("[data-nilai]", $('[data-nilai="' + n + '"]')); status("Nilaimu " + n + ", " + NILAI[n - 1].toLowerCase() + ". Tekan Kirim kalau sudah pas."); };
    const keNilai = async d => { if (H.layananNilai) return H.layananNilai(d); const r = await fetch(window.PINTU_KONFIG.backend, { method: "POST", body: JSON.stringify(Object.assign({ aksi: "layananNilai" }, d)) }).then(r => r.json()); if (!r || !r.ok) throw new Error(r && r.pesan || "server"); return r; };
    async function kirimNilai() {
      const k = kartu; if (!k || k.kirim) return; if (!k.nilai) { status("Pilih dulu nilainya, 1 sampai 5.", "awas"); $("[data-nilai]").focus({ preventScroll: true }); return; }
      const d = { id: k.r, nilai: k.nilai }, aktif = nyala => e.querySelectorAll("button:not(.kt-lx)").forEach(b => { b.disabled = !nyala; }); if (k.asal) d.asal = k.asal; k.kirim = true; aktif(false); hitungMundur(0); status("Mengirim\u2026"); let ok = true; try { await keNilai(d); } catch (x) { ok = false; } if (kartu !== k) return;
      if (!ok) { k.kirim = false; aktif(true); hitungMundur(LAMA_NILAI); status("Belum terkirim. Periksa internet, lalu tekan Kirim lagi.", "awas"); $("[data-kirim]").focus({ preventScroll: true }); return; }
      $(".kt-lis").remove(); e.querySelectorAll("footer button").forEach(b => b.remove()); $("h3").textContent = "Terima kasih"; status("Penilaianmu sudah terkirim."); e.focus({ preventScroll: true }); hitungMundur(3500);
    }
    e.addEventListener("click", ev => {
      const b = ev.target.closest("button"), k = kartu; if (!b || !k || b.disabled) return; const q = b.dataset; if ("tutup" in q) { tutup(); return; } if ("kirim" in q) { kirimNilai(); return; }
      if (q.nilai) nilai(+q.nilai); else if (q.asal) { k.asal = ASAL[q.asal]; tekan("[data-asal]", b); } else { if (q.topik) { k.topik = TOPIK[q.topik]; tekan("[data-topik]", b); } else { k.hasil = HASIL[q.hasil]; tekan("[data-hasil]", b); } hitungMundur(0); catat(k); kabari(k.r); }
    });
    /* selama kartunya dipakai, kartu tidak menghilang sendiri */ ["pointerdown", "keydown"].forEach(n => e.addEventListener(n, () => { if (kartu && tTutup) hitungMundur(D.tamu ? kartu.kirim ? 3500 : LAMA_NILAI : 5000); }));
    /* tombol yang dipakai kartu tidak diteruskan ke permainan; huruf W A S D tetap menggerakkan orangnya */
    e.addEventListener("keydown", ev => { if (ev.key === "Escape") { tutup(); ev.preventDefault(); ev.stopPropagation(); } else if (ev.key === "Tab" || (ev.key === "Enter" || ev.key === " ") && ev.target !== e) ev.stopPropagation(); });
    api.pada(document, "keydown", ev => {
      if (!kartu || ev.metaKey || ev.ctrlKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || "") || U.bukuAda() || U.sedangCakap() || api.dijeda() || getComputedStyle(e).visibility === "hidden") return;
      if (ev.key === "Tab" && !e.contains(ev.target)) { const b = $(".kt-lis button") || $(".kt-lx"); if (b) { b.focus(); ev.preventDefault(); ev.stopPropagation(); } } else if (D.tamu && $(".kt-ln") && /^[1-5]$/.test(ev.key)) { nilai(+ev.key); ev.stopPropagation(); }
    });
    if (!D.tamu) { api.pada(window, "online", () => { if (baca().length) kirim(); }); tUlang = setTimeout(() => { if (baca().length) kirim(); }, 4000); }
    return { buang: () => { if (mati) return; mati = true; if (c) clearTimeout(c.jam); [tUlang, tMuncul, tTutup].forEach(clearTimeout); if (D.tulis === tulisHitung) D.tulis = kirimAsli; kartu = null; e.remove(); lp.classList.remove("berlayanan"); gaya.remove(); } };
  };
})();
