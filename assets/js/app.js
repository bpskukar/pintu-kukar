/* =====================================================================
   PINTU Kukar — aplikasi
   ===================================================================== */
(function () {
  "use strict";
  var K = window.PINTU_KONFIG || {};
  var PC = window.PintuCari;
  var BACKEND = String(K.backend || "").trim();

  /* ---------------- ikon ---------------- */
  var ICONS = {
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.4 0 10 8 10 8a17 17 0 0 1-2.2 3.2"/><path d="M6.6 6.6C3.8 8.4 2 12 2 12s3.6 8 10 8c1.9 0 3.6-.6 5-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    textsearch: '<path d="M21 6H3"/><path d="M10 12H3"/><path d="M10 18H3"/><circle cx="17" cy="15" r="3"/><path d="m21 19-1.9-1.9"/>',
    door: '<path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16"/><path d="M2 21h20"/><path d="M14 12v.01"/>',
    search: '<circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    sheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 12h8v6H8z"/><path d="M12 12v6"/><path d="M8 15h8"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    video: '<path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    copy: '<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect width="16" height="11" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    home: '<path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>',
    store: '<path d="M3 9 5 3h14l2 6"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/><path d="M10 21v-5h4v5"/>',
    map: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/><path d="M3.2 12h6.3l.5-1 2 4.5 2-7 1.5 3.5h5.3"/>',
    school: '<path d="M21.4 10.9a1 1 0 0 0 0-1.8l-8.6-3.9a2 2 0 0 0-1.6 0L2.6 9.1a1 1 0 0 0 0 1.8l8.6 3.9a2 2 0 0 0 1.6 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    landmark: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/>',
    layers: '<path d="M12.8 2.2a2 2 0 0 0-1.6 0L2.6 6.1a1 1 0 0 0 0 1.8l8.6 3.9a2 2 0 0 0 1.6 0l8.6-3.9a1 1 0 0 0 0-1.8Z"/><path d="m22 17.6-9.2 4.2a2 2 0 0 1-1.6 0L2 17.6"/><path d="m22 12.6-9.2 4.2a2 2 0 0 1-1.6 0L2 12.6"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/>',
    fish: '<path d="M6.5 12c.9-3.5 4.9-6 8.5-6s6.1 2.5 7 6c-.9 3.5-3.4 6-7 6s-7.6-2.5-8.5-6Z"/><path d="M18 12v.5"/><path d="M7 10.7C7 8 5.6 6 2.7 5.5c-1 1.5-1 5 .2 6.5-1.2 1.5-1.2 5-.2 6.5C5.6 18 7 16 7 13.3"/>',
    briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    star: '<path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>', chevron: '<path d="M6 9l6 6 6-6"/>',
    arrowR: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    cycle: '<path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5"/>',
    kantor: '<path d="M4 21V5.500L13 3v18M13 8h6.500v13M2.500 21h19M7.500 8.500h2M7.500 12.500h2M7.500 16.500h2M16 12h.01M16 16h.01"/>',
    gim: '<path d="M7 7h10a5 5 0 0 1 4.9 6l-.7 3.4a2.6 2.6 0 0 1-4.5 1.2L15 16H9l-1.7 1.6a2.6 2.6 0 0 1-4.5-1.2L2.1 13A5 5 0 0 1 7 7z"/><path d="M8 10v4M6 12h4M15.5 11h.01M18 13h.01"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    pencil: '<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8l-1.3 4.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/><path d="m15 5 4 4"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1"/>',
    alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.7 9.7 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    gear: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    table: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    box: '<path d="M11 21.7a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7z"/><path d="M12 22V12"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="m7.5 4.3 9 5.1"/>'
  };
  function ic(nama) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[nama] || ICONS.file) + "</svg>";
  }

  /* ---------------- utilitas ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function angka(n) { return Number(n || 0).toLocaleString("id-ID"); }
  var BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var BULAN_P = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  var HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  function tglMenit(m) { return new Date(m * 60000); }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function awalHari(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }
  function waktuRingkas(menit) {
    if (!menit) return "";
    var d = tglMenit(menit), kini = new Date();
    var selisihHari = Math.round((awalHari(kini) - awalHari(d)) / 864e5);
    if (selisihHari === 0) return "Hari ini " + pad(d.getHours()) + "." + pad(d.getMinutes());
    if (selisihHari === 1) return "Kemarin";
    if (selisihHari > 1 && selisihHari < 7) return selisihHari + " hari lalu";
    return d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear();
  }
  function waktuLengkap(menit) { var d = tglMenit(menit); return d.getDate() + " " + BULAN_P[d.getMonth()] + " " + d.getFullYear() + ", " + pad(d.getHours()) + "." + pad(d.getMinutes()); }
  function sejakMs(ms) {
    if (!ms) return "belum pernah";
    var menit = Math.round((Date.now() - ms) / 60000);
    if (menit < 1) return "baru saja";
    if (menit < 60) return menit + " menit lalu";
    var jam = Math.round(menit / 60);
    if (jam < 24) return jam + " jam lalu";
    return waktuRingkas(Math.round(ms / 60000));
  }
  function ukuran(kb) {
    if (!kb) return "";
    if (kb < 1024) return kb + " KB";
    return (kb / 1024).toFixed(kb < 10240 ? 1 : 0).replace(".", ",") + " MB";
  }
  function simpanLokal(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
    return null;
  }
  function toast(pesan, ikon) {
    var t = $("#toast");
    t.innerHTML = (ikon ? ic(ikon) : "") + "<span>" + esc(pesan) + "</span>";
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function salin(teks, pesan) {
    function berhasil() { toast(pesan || "Link disalin", "check"); }
    function manual() {
      var ta = document.createElement("textarea");
      ta.value = teks; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) berhasil(); else window.prompt(pesan ? "Salin teks ini:" : "Salin link ini:", teks);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(teks).then(berhasil, manual); else manual();
  }

  /* ---------------- sesi & kata sandi ----------------
     Kata sandi tidak pernah dikirim. Browser membuat t = PBKDF2(sandi, "pintu-kukar|" + id). */
  var K_SESI = "pintu-sesi";
  function rapikanId(id) { return String(id || "").trim().toLowerCase(); }
  function buatToken(id, sandi) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.reject(new Error("Browser ini terlalu lama. Pakai Chrome, Edge, Firefox, atau Safari versi baru."));
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(sandi), "PBKDF2", false, ["deriveBits"]).then(function (kunci) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode("pintu-kukar|" + rapikanId(id)), iterations: 150000, hash: "SHA-256" }, kunci, 256);
    }).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    });
  }
  function bacaSesi() {
    var raw = null;
    try { raw = sessionStorage.getItem(K_SESI) || localStorage.getItem(K_SESI); } catch (e) { raw = null; }
    if (!raw) return null;
    try {
      var s = JSON.parse(raw);
      if (s && s.id && /^[0-9a-f]{64}$/.test(s.t) && (!s.sampai || s.sampai > Date.now())) return s;
    } catch (e) { /* abaikan */ }
    return null;
  }
  function simpanSesi(s, ingat) {
    var v = JSON.stringify({ id: s.id, t: s.t, nama: s.nama, peran: s.peran, sampai: ingat ? Date.now() + 30 * 864e5 : 0 });
    try { (ingat ? localStorage : sessionStorage).setItem(K_SESI, v); } catch (e) { /* sesi hanya di memori */ }
  }
  function hapusSesi() {
    try { sessionStorage.removeItem(K_SESI); localStorage.removeItem(K_SESI); } catch (e) { /* abaikan */ }
    if (window.PINTU_HARI_INI) window.PINTU_HARI_INI.bersihkan();
  }

  /* ---------------- panggilan ke Apps Script ---------------- */
  var sesi = null;
  function panggil(aksi, data) {
    var badan = Object.assign({ aksi: aksi }, data || {});
    if (sesi) badan.sesi = { id: sesi.id, t: sesi.t };
    return fetch(BACKEND, { method: "POST", body: JSON.stringify(badan) })
      .then(function (r) { return r.text(); }, function () { throw new Error("Tidak terhubung ke server PINTU. Periksa internet lalu coba lagi."); })
      .then(function (teks) {
        var res;
        try { res = JSON.parse(teks); } catch (e) { throw new Error("Server PINTU belum siap (jawaban tidak terbaca). Pastikan Apps Script sudah diterbitkan sebagai Aplikasi web untuk Siapa saja."); }
        if (!res || !res.ok) {
          var err = new Error((res && res.pesan) || "Permintaan gagal.");
          err.kode = res && res.kode;
          if (err.kode === "sesi" && sesi) { sesiBerakhir(err.message); }
          throw err;
        }
        return res;
      });
  }

  /* ---------------- penyimpanan daftar berkas (IndexedDB) ---------------- */
  var Gudang = {
    db: null,
    buka: function () {
      var self = this;
      if (self.db) return Promise.resolve(self.db);
      return new Promise(function (ok, gagal) {
        try {
          var r = indexedDB.open("pintu-kukar", 1);
          r.onupgradeneeded = function () { r.result.createObjectStore("data"); };
          r.onsuccess = function () { self.db = r.result; ok(self.db); };
          r.onerror = function () { gagal(r.error); };
        } catch (e) { gagal(e); }
      });
    },
    ambil: function (k) {
      return this.buka().then(function (db) {
        return new Promise(function (ok) {
          try { var r = db.transaction("data").objectStore("data").get(k); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; }
          catch (e) { ok(null); }
        });
      }, function () { return null; });
    },
    taruh: function (k, v) {
      return this.buka().then(function (db) {
        return new Promise(function (ok) {
          try { var tx = db.transaction("data", "readwrite"); tx.objectStore("data").put(v, k); tx.oncomplete = function () { ok(true); }; tx.onerror = function () { ok(false); }; }
          catch (e) { ok(false); }
        });
      }, function () { return false; });
    },
    kosongkan: function () {
      return this.buka().then(function (db) {
        return new Promise(function (ok) {
          try { var tx = db.transaction("data", "readwrite"); tx.objectStore("data").clear(); tx.oncomplete = function () { ok(true); }; tx.onerror = function () { ok(false); }; }
          catch (e) { ok(false); }
        });
      }, function () { return false; });
    }
  };

  /* ---------------- keadaan aplikasi ---------------- */
  var S = {
    saya: null, kategori: [], label: {}, pengaturan: {}, info: {},
    versi: 0, akar: null, diubah: 0, muatIndeks: false, galatIndeks: "",
    kelola: false,
    q: "", grup: "semua", waktu: "", kat: "", urut: "cocok", tampil: 30,
    isi: null
  };
  var mesin = new PC.Mesin();
  function peranMin(p) { var urut = { pengguna: 1, pengelola: 2, admin: 3 }; return S.saya && (urut[S.saya.peran] || 0) >= urut[p]; }

  /* =================================================================
     GERBANG MASUK
     ================================================================= */
  var gerbangIsi = $("#gerbang-isi");
  function tampilGerbang(html) { $("#aplikasi").hidden = true; $("#gerbang").hidden = false; gerbangIsi.innerHTML = html; }
  function isianSandi(id, label, auto) {
    return '<div class="isian"><label for="' + id + '">' + label + '</label><div class="isian-sandi"><input id="' + id + '" type="password" autocomplete="' + auto + '" required>' +
      '<button class="ikon-kecil" type="button" data-intip="' + id + '" aria-label="Tampilkan kata sandi" aria-pressed="false">' + ic("eye") + "</button></div></div>";
  }
  function pasangIntip(akar) {
    $$("[data-intip]", akar).forEach(function (b) {
      b.addEventListener("click", function () {
        var inp = document.getElementById(b.getAttribute("data-intip"));
        var lihat = inp.type === "password";
        inp.type = lihat ? "text" : "password";
        b.setAttribute("aria-pressed", lihat ? "true" : "false");
        b.innerHTML = ic(lihat ? "eyeoff" : "eye");
      });
    });
  }
  function galatGerbang(pesan) {
    var g = $(".galat", gerbangIsi);
    if (g) { g.textContent = pesan; g.hidden = false; }
  }

  function mulai() {
    if (!BACKEND) {
      tampilGerbang('<h2>PINTU belum tersambung</h2><p class="gerbang-teks">Alamat Apps Script belum diisi. Admin perlu menempel URL Aplikasi web (berakhiran <b>/exec</b>) di file <b>assets/js/config.js</b>, bagian <b>backend</b>.</p>');
      return;
    }
    var s = bacaSesi();
    if (s) { sesi = s; S.saya = { id: s.id, nama: s.nama, peran: s.peran }; bukaAplikasi(); return; }
    hapusSesi();   /* sudah keluar di tab lain atau lewat 30 hari: cadangan di tab ini ikut dibuang */
    fetch(BACKEND).then(function (r) { return r.json(); }).then(function (st) {
      if (!st.terpasang) {
        tampilGerbang('<h2>Apps Script belum dipasang</h2><p class="gerbang-teks">Buka proyek Apps Script di Gmail kantor, pilih fungsi <b>pasang</b>, lalu klik <b>Jalankan</b> dan izinkan semua akses. Setelah itu muat ulang halaman ini.</p><button class="tombol" type="button" onclick="location.reload()">Muat ulang</button>');
      } else if (!st.adaAkun) formSiapkan();
      else formMasuk();
    }).catch(function () {
      tampilGerbang('<h2>Server tidak bisa dihubungi</h2><p class="gerbang-teks">Periksa internet. Bila tetap gagal, pastikan Apps Script sudah diterbitkan sebagai <b>Aplikasi web</b> dengan akses <b>Siapa saja</b>.</p><button class="tombol" type="button" onclick="location.reload()">Coba lagi</button>');
    });
  }

  function formMasuk(pesan) {
    tampilGerbang(
      "<h2>Masuk</h2><p class=\"gerbang-teks\">Gunakan email/ID dan kata sandi PINTU dari admin kantor.</p>" +
      '<form id="form-masuk" novalidate>' +
      '<p class="galat"' + (pesan ? "" : " hidden") + ' role="alert">' + esc(pesan || "") + "</p>" +
      '<div class="isian"><label for="m-id">Email / ID</label><input id="m-id" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" inputmode="email" required></div>' +
      isianSandi("m-sandi", "Kata sandi", "current-password") +
      '<label class="centang"><input type="checkbox" id="m-ingat"> Tetap masuk di perangkat ini (30 hari)</label>' +
      '<button class="tombol" type="submit" id="m-tombol">Masuk</button></form>' +
      '<p class="catatan-kecil" style="margin-top:14px">Lupa kata sandi atau belum punya akun? Hubungi admin PINTU' + (K.emailAdmin ? ' (<a href="mailto:' + esc(K.emailAdmin) + '">' + esc(K.emailAdmin) + "</a>)" : "") + ".</p>"
    );
    pasangIntip(gerbangIsi);
    var f = $("#form-masuk");
    $("#m-id").focus();
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = rapikanId($("#m-id").value), sandi = $("#m-sandi").value, b = $("#m-tombol");
      if (!id || !sandi) return galatGerbang("Isi email/ID dan kata sandi.");
      b.disabled = true; b.innerHTML = '<span class="putar"></span>Memeriksa…';
      buatToken(id, sandi).then(function (t) {
        return panggil("masuk", { id: id, t: t }).then(function (res) {
          sesi = { id: res.saya.id, t: t, nama: res.saya.nama, peran: res.saya.peran };
          simpanSesi(sesi, $("#m-ingat").checked);
          S.saya = res.saya;
          bukaAplikasi(true);
        });
      }).catch(function (err) {
        b.disabled = false; b.textContent = "Masuk";
        galatGerbang(err.message);
      });
    });
  }

  function formSiapkan() {
    tampilGerbang(
      "<h2>Penyiapan pertama</h2><p class=\"gerbang-teks\">PINTU belum punya akun. Buat akun <b>admin</b> pertama. Admin kemudian menambah akun pegawai lain dari dalam PINTU.</p>" +
      '<form id="form-siap" novalidate><p class="galat" hidden role="alert"></p>' +
      '<div class="isian"><label for="s-nama">Nama</label><input id="s-nama" type="text" autocomplete="name" required></div>' +
      '<div class="isian"><label for="s-id">Email / ID untuk masuk</label><input id="s-id" type="text" autocapitalize="none" spellcheck="false" autocomplete="username" required></div>' +
      isianSandi("s-sandi", "Kata sandi (minimal 8 karakter)", "new-password") +
      isianSandi("s-sandi2", "Ulangi kata sandi", "new-password") +
      '<button class="tombol" type="submit" id="s-tombol">Buat akun admin</button></form>'
    );
    pasangIntip(gerbangIsi);
    $("#s-nama").focus();
    $("#form-siap").addEventListener("submit", function (e) {
      e.preventDefault();
      var nama = $("#s-nama").value.trim(), id = rapikanId($("#s-id").value), p1 = $("#s-sandi").value, p2 = $("#s-sandi2").value, b = $("#s-tombol");
      if (!nama || !id) return galatGerbang("Isi nama dan email/ID.");
      if (p1.length < 8) return galatGerbang("Kata sandi minimal 8 karakter.");
      if (p1 !== p2) return galatGerbang("Kedua kata sandi belum sama.");
      b.disabled = true; b.innerHTML = '<span class="putar"></span>Membuat akun…';
      buatToken(id, p1).then(function (t) {
        return panggil("buatAdmin", { id: id, nama: nama, t: t }).then(function (res) {
          sesi = { id: id, t: t, nama: nama, peran: "admin" };
          simpanSesi(sesi, false);
          S.saya = res.saya;
          bukaAplikasi(true);
        });
      }).catch(function (err) { b.disabled = false; b.textContent = "Buat akun admin"; galatGerbang(err.message); });
    });
  }

  function sesiBerakhir(pesan) {
    if (!sesi) return;
    if (window.PINTU_GAME) window.PINTU_GAME.tutup();
    sesi = null; S.saya = null;
    tutupDialog();   /* dialog yang masih terbuka membuat form masuk tidak bisa disentuh */
    hapusSesi();
    Gudang.kosongkan();
    formMasuk(pesan || "Sesi berakhir. Silakan masuk lagi.");
  }
  function keluar() {
    hapusSesi();
    Gudang.kosongkan().then(function () { location.replace(location.pathname); });
  }

  /* =================================================================
     MEMUAT DATA & DAFTAR BERKAS
     ================================================================= */
  var aplikasiTerbuka = false;
  function bukaAplikasi(baruMasuk) {
    $("#gerbang").hidden = true;
    $("#aplikasi").hidden = false;
    if (!aplikasiTerbuka) { aplikasiTerbuka = true; siapkanTampilan(); }
    renderKepala();
    if (baruMasuk) toast("Selamat datang, " + S.saya.nama, "check");
    // tampilkan daftar tersimpan dulu, lalu periksa pembaruan
    Gudang.ambil("indeks").then(function (simpan) {
      if (simpan && simpan.id === S.saya.id && simpan.item) {
        S.versi = simpan.versi; S.akar = simpan.akar; S.diubah = simpan.diubah;
        mesin.bangun(simpan.item, simpan.akar, S.label);
        renderSemua();
      }
      return muatData();
    }).then(function () { return sinkronIndeks(); }).catch(function (err) { if (err && err.kode !== "sesi") { S.galatIndeks = err.message; renderStatus(); } });
    if (!pemantau) pemantau = setInterval(function () { if (!document.hidden && sesi) muatData(true).then(function () { if (S.info.versi && S.info.versi !== S.versi) sinkronIndeks(); }).catch(function () {}); }, 5 * 60 * 1000);
  }
  var pemantau = null;

  function muatData(diam) {
    return panggil("data").then(function (res) {
      S.saya = res.saya;
      if (sesi) { sesi.nama = res.saya.nama; sesi.peran = res.saya.peran; }
      S.kategori = res.kategori || [];
      S.pengaturan = res.pengaturan || {};
      S.info = res.info || {};
      S.label = {};
      (res.label || []).forEach(function (l) { S.label[l.id] = l; });
      mesin.pasangLabel(S.label);
      hitungJumlahKategori();
      if (!peranMin("pengelola")) S.kelola = false;
      renderKepala();
      if (!diam || !S.q) renderSemua();
      else renderStatus();
    });
  }

  /* Hanya satu sinkron pada satu waktu, supaya jawaban lama tidak menimpa yang baru. */
  var sinkronBerjalan = null;
  function sinkronIndeks() {
    if (sinkronBerjalan) return sinkronBerjalan;
    S.muatIndeks = true; S.galatIndeks = ""; renderStatus();
    sinkronBerjalan = panggil("indeks", { dari: S.versi || 0 }).then(function (res) {
      var item = null;
      if (res.mode === "penuh") { item = res.item; S.akar = res.akar; }
      else if (res.mode === "delta") item = mesin.terapkanDelta(res.ubah, res.hapus);
      else if (res.mode === "kosong") { S.versi = 0; mesin.bangun([], null, S.label); }
      if (item) {
        S.versi = res.versi; S.diubah = res.diubah || Date.now();
        mesin.bangun(item, S.akar, S.label);
        hitungJumlahKategori();
        Gudang.taruh("indeks", { id: S.saya.id, versi: S.versi, akar: S.akar, diubah: S.diubah, item: item });
      } else if (res.mode === "sama") S.versi = res.versi;
      S.muatIndeks = false;
      sinkronBerjalan = null;
      renderSemua();
    }).catch(function (err) { S.muatIndeks = false; sinkronBerjalan = null; S.galatIndeks = err.message; renderStatus(); throw err; });
    return sinkronBerjalan;
  }

  function perbaruiSekarang(tombol) {
    if (tombol) { tombol.disabled = true; tombol.textContent = "Memperbarui…"; }
    return panggil("perbarui").then(function (res) {
      S.info = res.info || S.info;
      toast(res.pesan || "Diperbarui", "check");
      return sinkronIndeks();
    }).catch(function (err) { toast(err.message, "alert"); }).then(function () { renderStatus(); });
  }

  /* jumlah berkas per kategori (berdasarkan folder kategori) */
  var jumlahKat = {};
  function nomorFolderKategori(k) {
    var id = PC.idDrive(k.folder);
    return id ? mesin.idKeNomor[id] || 0 : 0;
  }
  function hitungJumlahKategori() {
    jumlahKat = {};
    S.kategori.forEach(function (k) {
      var n = nomorFolderKategori(k);
      if (!n) return;
      var dalam = mesin.pembatas(n), c = 0;
      mesin.item.forEach(function (it) { if (it[2] !== "f" && dalam(it[3])) c++; });
      jumlahKat[k.id] = c;
    });
  }

  /* =================================================================
     KEPALA, TEMA, AKUN
     ================================================================= */
  var root = document.documentElement;
  function temaGelap() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function renderTema() {
    var b = $("#tombol-tema"), g = temaGelap();
    b.innerHTML = ic(g ? "sun" : "moon");
    b.setAttribute("aria-label", g ? "Pakai tema terang" : "Pakai tema gelap");
    b.title = b.getAttribute("aria-label");
  }
  function inisial(nama) { return String(nama || "?").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toUpperCase(); }
  function renderKepala() {
    if (!S.saya) return;
    var ta = $("#tombol-akun");
    ta.innerHTML = '<span class="avatar" aria-hidden="true">' + esc(inisial(S.saya.nama)) + '</span><span class="akun-nama">' + esc(S.saya.nama) + "</span>";
    ta.setAttribute("aria-label", "Akun: " + S.saya.nama);
    var tk = $("#tombol-kelola");
    tk.hidden = !peranMin("pengelola");
    tk.classList.toggle("aktif", S.kelola);
    tk.setAttribute("aria-pressed", S.kelola ? "true" : "false");
    tk.innerHTML = ic("pencil");
    tk.title = S.kelola ? "Selesai mengelola" : "Kelola kategori, link tujuan, dan label";
    tk.setAttribute("aria-label", tk.title);
    document.body.classList.toggle("mode-kelola", S.kelola);
    $("#menu-akun").innerHTML =
      '<div class="akun-info"><b>' + esc(S.saya.nama) + "</b><span>" + esc(S.saya.id) + '</span> <span class="peran ' + esc(S.saya.peran) + '">' + esc(S.saya.peran) + "</span></div>" +
      '<button type="button" role="menuitem" data-aksi="ganti-sandi">' + ic("key") + "Ganti kata sandi</button>" +
      (peranMin("admin") ? '<button type="button" role="menuitem" data-aksi="akun">' + ic("users") + "Akun pegawai</button>" +
        '<button type="button" role="menuitem" data-aksi="pengaturan">' + ic("gear") + "Pengaturan &amp; daftar berkas</button>" : "") +
      (peranMin("pengelola") ? '<button type="button" role="menuitem" data-aksi="riwayat">' + ic("history") + "Riwayat &amp; sampah</button>" : "") +
      '<button type="button" role="menuitem" data-aksi="pasang">' + ic("phone") + "Pasang di HP</button>" +
      "<hr>" +
      '<button type="button" role="menuitem" data-aksi="keluar">' + ic("logout") + "Keluar</button>";
    $("#kaki-kantor").textContent = S.pengaturan.namaKantor || K.kantor || "BPS Kabupaten Kutai Kartanegara";
  }
  function menuAkun(buka) {
    var m = $("#menu-akun"), b = $("#tombol-akun");
    m.hidden = !buka;
    b.setAttribute("aria-expanded", buka ? "true" : "false");
  }

  /* =================================================================
     RUTE
     ================================================================= */
  var TAMPILAN = ["beranda", "kategori", "kategori-semua", "folder", "terbaru", "surat", "evaluasi", "kanal", "monev", "monev-tim", "persediaan", "panduan", "dls", "main", "layanan", "latihan"];
  var rute = { nama: "beranda", arg: "" };
  function tampilkan(nama) {
    var wadah = nama === "monev-dasbor" ? "monev" : nama === "evaluasi-isi" ? "evaluasi" : nama;
    TAMPILAN.forEach(function (t) { $("#v-" + t).hidden = t !== wadah; });
    var navNama = nama === "kategori-semua" || nama === "kategori" || nama === "dls" ? "kategori" : (nama === "monev-tim" || nama === "monev-dasbor") ? "monev" : nama === "evaluasi-isi" ? "evaluasi" : nama === "layanan" || nama === "latihan" ? "main" : nama === "folder" ? "" : nama;
    $$("[data-nav]").forEach(function (a) { a.classList.toggle("aktif", a.getAttribute("data-nav") === navNama); });
  }
  function bacaRute() {
    var h = location.hash || "#/";
    var m;
    if ((m = h.match(/^#\/k\/([\w-]+)/))) return { nama: "kategori", arg: m[1] };
    if ((m = h.match(/^#\/f\/(\d+)/))) return { nama: "folder", arg: +m[1] };
    if (/^#\/kategori/.test(h)) return { nama: "kategori-semua" };
    if (/^#\/terbaru/.test(h)) return { nama: "terbaru" };
    if ((m = h.match(/^#\/monev\/tim\/([\w-]+)/))) return { nama: "monev-tim", arg: m[1] };
    if (/^#\/monev\/tim/.test(h)) return { nama: "monev-dasbor" };
    if (/^#\/monev/.test(h)) return { nama: "monev" };
    if ((m = h.match(/^#\/evaluasi\/jalur(?:\/([\w\/.-]+))?/))) return { nama: "evaluasi", arg: "jalur", sub: m[1] || "" };
    if ((m = h.match(/^#\/evaluasi\/([\w-]+)(?:\/([\w.-]+))?/))) return { nama: "evaluasi-isi", arg: m[1], sub: m[2] || "" };
    if (/^#\/evaluasi/.test(h)) return { nama: "evaluasi" };
    if (/^#\/persediaan\/cek/.test(h)) return { nama: "persediaan", arg: "cek" };
    if (/^#\/persediaan\/riwayat/.test(h)) return { nama: "persediaan", arg: "riwayat" };
    if (/^#\/persediaan/.test(h)) return { nama: "persediaan", arg: "" };
    if (/^#\/kanal/.test(h)) return { nama: "kanal" };
    if (/^#\/dls/.test(h)) return { nama: "dls" };
    if ((m = h.match(/^#\/(?:main|virtual-office)(?:\/([\w-]+))?/))) return { nama: "main", arg: m[1] || "" };
    if ((m = h.match(/^#\/layanan(?:\/([\w-]+))?/))) return { nama: "layanan", arg: m[1] || "" };
    if ((m = h.match(/^#\/latihan(?:\/([\w-]+))?/))) return { nama: "latihan", arg: m[1] || "" };
    if (/^#\/surat\/pencairan/.test(h)) return { nama: "surat", arg: "pencairan" };
    if (/^#\/surat/.test(h)) return { nama: "surat" };
    if (/^#\/panduan/.test(h)) return { nama: "panduan" };
    if (/^#pd-/.test(h)) return { nama: "panduan", gulir: h.slice(1) };
    if ((m = h.match(/^#\/cari\/(.*)$/))) return { nama: "beranda", q: decodeURIComponent(m[1]) };
    return { nama: "beranda" };
  }
  function keRute() {
    var lama = rute.nama + rute.arg;
    rute = bacaRute();
    if (rute.nama !== "main" && window.PINTU_GAME) window.PINTU_GAME.tutup();
    tampilkan(rute.nama);
    if (rute.nama === "beranda" && rute.q != null && rute.q !== S.q) { $("#q").value = rute.q; S.q = rute.q; S.tampil = 30; }
    renderRute();
    if (rute.gulir) { var el = document.getElementById(rute.gulir); if (el) el.scrollIntoView(); }
    else if (lama !== rute.nama + rute.arg) window.scrollTo(0, 0);
  }
  function renderRute() {
    if (rute.nama === "beranda") renderBeranda();
    else if (rute.nama === "kategori") renderKategori(rute.arg);
    else if (rute.nama === "kategori-semua") renderSemuaKategori();
    else if (rute.nama === "folder") renderFolder(rute.arg);
    else if (rute.nama === "terbaru") renderTerbaru();
    else if (rute.nama === "evaluasi") renderEvaluasiPilih();
    else if (rute.nama === "evaluasi-isi") renderEvaluasi(rute.arg);
    else if (rute.nama === "kanal") renderKanal();
    else if (rute.nama === "dls") renderDls();
    else if (rute.nama === "main") renderMain();
    else if (rute.nama === "layanan") renderModul("layanan", "PINTU_LAYANAN", "layanan");
    else if (rute.nama === "latihan") renderModul("latihan", "PINTU_LATIHAN", "latihan-mitra");
    else if (rute.nama === "surat") renderSuratTugas();
    else if (rute.nama === "monev") renderMonev();
    else if (rute.nama === "monev-dasbor") renderMonev();
    else if (rute.nama === "monev-tim") renderMonevTim(rute.arg);
    else if (rute.nama === "persediaan") renderPersediaan();
  }
  function renderSemua() { renderStatus(); isiPilihanKategori(); renderRute(); }

  /* =================================================================
     BARIS BERKAS
     ================================================================= */
  function jenis(it) { return PC.JENIS[it[2]] || PC.JENIS.n; }
  function ikonJenis(it) {
    var g = jenis(it).grup;
    return g === "folder" ? "folder" : g === "tabel" ? "sheet" : g === "media" ? (it[2] === "v" ? "video" : "image") : g === "slide" ? "chart" : "file";
  }
  function lencana(it) {
    var j = jenis(it), folder = it[2] === "f";
    return '<span class="lencana g-' + j.grup + (folder ? "" : " ada-teks") + '" title="' + esc(j.label) + '">' + ic(ikonJenis(it)) + (folder ? "" : "<small>" + esc(j.kode) + "</small>") + "</span>";
  }
  function namaTersorot(nama, token) {
    if (!token || !token.length) return esc(nama);
    var r = PC.sorot(nama, token), out = "", i = 0;
    r.forEach(function (x) { out += esc(nama.slice(i, x[0])) + "<mark>" + esc(nama.slice(x[0], x[1])) + "</mark>"; i = x[1]; });
    return out + esc(nama.slice(i));
  }
  function htmlJalur(nomor, sampai) {
    var j = mesin.jalur(nomor);
    if (sampai) { var idx = -1; j.forEach(function (x, i) { if (x[0] === sampai) idx = i; }); if (idx > -1) j = j.slice(idx + 1); }
    if (!j.length) return "";
    var potong = j.length > 4 ? [j[0], null].concat(j.slice(-2)) : j;
    return '<span class="jalur">' + potong.map(function (x) {
      if (!x) return '<span class="sep">…</span>';
      return '<a href="#/f/' + x[0] + '">' + esc(x[1]) + "</a>";
    }).join('<span class="sep">›</span>') + "</span>";
  }
  function nomorFolderItem(it) { return it[5] || (it[8] && mesin.idKeNomor[it[8]]) || 0; }
  function barisBerkas(it, opsi) {
    opsi = opsi || {};
    var folder = it[2] === "f", nf = folder ? nomorFolderItem(it) : 0;
    var href = folder && nf ? "#/f/" + nf : PC.urlDrive(it);
    var luar = !(folder && nf);
    var lb = S.label[it[8] || it[0]] || S.label[it[0]];
    var labelHtml = lb && lb.label ? lb.label.split(",").map(function (x) { x = x.trim(); return x ? '<span class="label-chip">' + esc(x) + "</span>" : ""; }).join("") : "";
    var meta = opsi.meta === "buat" ? it[7] : it[4];
    return '<li class="baris" data-k="' + esc(it[0]) + '">' + lencana(it) +
      '<div class="baris-teks"><a class="baris-nama" href="' + esc(href) + '"' + (luar ? ' target="_blank" rel="noopener"' : "") + ">" + namaTersorot(it[1], opsi.token) + "</a>" +
      '<div class="baris-bawah">' + (opsi.tanpaJalur ? "" : htmlJalur(it[3], opsi.sampai)) + labelHtml +
      (lb && lb.catatan ? '<span class="catatan">' + esc(lb.catatan) + "</span>" : "") + "</div></div>" +
      '<div class="baris-meta" title="' + (opsi.meta === "buat" ? "Ditambahkan " : "Diubah ") + esc(waktuLengkap(meta)) + '">' + esc(waktuRingkas(meta)) + (it[6] ? "<small>" + esc(ukuran(it[6])) + "</small>" : "") + "</div>" +
      '<div class="baris-aksi">' +
      (folder && nf ? '<a class="ikon-kecil" href="' + esc(PC.urlDrive(it)) + '" target="_blank" rel="noopener" title="Buka di Google Drive" aria-label="Buka ' + esc(it[1]) + ' di Google Drive">' + ic("external") + "</a>" :
        (it[3] > 2 ? '<a class="ikon-kecil" href="#/f/' + it[3] + '" title="Buka folder tempat berkas ini" aria-label="Buka folder tempat ' + esc(it[1]) + '">' + ic("folder") + "</a>" : "")) +
      '<button class="ikon-kecil" type="button" data-aksi="salin" data-url="' + esc(PC.urlDrive(it)) + '" title="Salin link" aria-label="Salin link ' + esc(it[1]) + '">' + ic("copy") + "</button>" +
      (window.PintuKenali && window.PintuKenali.dokumen(it[1]).length ? '<button class="ikon-kecil" type="button" data-aksi="ev-dari" data-k="' + esc(it[0]) + '" title="Pasang di Satu Bukti" aria-label="Pasang ' + esc(it[1]) + ' di Satu Bukti">' + ic("clipboard") + "</button>" : "") +
      (S.kelola ? '<button class="ikon-kecil" type="button" data-aksi="label" data-k="' + esc(it[0]) + '" title="Label &amp; kata kunci" aria-label="Label untuk ' + esc(it[1]) + '">' + ic("tag") + "</button>" : "") +
      "</div></li>";
  }

  /* =================================================================
     BERANDA & PENCARIAN
     ================================================================= */
  function renderStatus() {
    var el = $("#status-indeks");
    if (!el) return;
    var nf = S.info || {}, isi = "";
    if (nf.bangun) isi = '<span><span class="titik muat"></span>Mendaftar berkas pertama kali… ' + angka(nf.bangun.n) + " sejauh ini.</span>";
    else if (S.muatIndeks && !mesin.item.length) isi = '<span><span class="titik muat"></span>Mengunduh daftar berkas…</span>';
    else if (!mesin.item.length && !S.muatIndeks) isi = "<span>Daftar berkas belum tersedia.</span>";
    else isi = '<span><span class="titik' + (S.muatIndeks ? " muat" : "") + '"></span>' + angka(mesin.item.length) + " berkas &amp; folder · diperbarui " + esc(sejakMs(nf.dicek || S.diubah)) + "</span>";
    if (S.galatIndeks) isi += '<span style="color:#F4B4AC">' + esc(S.galatIndeks) + "</span>";
    isi += '<button type="button" data-aksi="perbarui">Perbarui</button>';
    el.innerHTML = isi;
  }

  function renderChipsJenis() {
    $("#chips-jenis").innerHTML = PC.GRUP.map(function (g) {
      return '<button class="chip" type="button" data-grup="' + g.id + '" aria-pressed="' + (S.grup === g.id) + '">' + esc(g.label) + "</button>";
    }).join("");
  }
  function isiPilihanKategori() {
    var sel = $("#saring-kat");
    sel.innerHTML = '<option value="">Semua kategori</option>' + S.kategori.filter(function (k) { return nomorFolderKategori(k); }).map(function (k) {
      return '<option value="' + esc(k.id) + '"' + (S.kat === k.id ? " selected" : "") + ">" + esc(k.nama) + "</option>";
    }).join("");
    if (S.kat && !sel.value) S.kat = "";
  }
  function opsiCari() {
    var o = { grup: S.grup, urut: S.urut };
    if (S.waktu) o.sejakMenit = Math.round(Date.now() / 60000) - (+S.waktu) * 1440;
    if (S.kat) { var k = cariKategori(S.kat); var n = k ? nomorFolderKategori(k) : 0; if (n) o.dalam = n; }
    return o;
  }
  function adaSaring() { return S.grup !== "semua" || S.waktu || S.kat; }

  var hasilTerakhir = null, pilihKb = -1;
  function renderBeranda() {
    var q = S.q.trim();
    document.body.classList.toggle("ada-q", !!q || !!adaSaring());
    $("#hapus-q").hidden = !S.q;
    $("#hapus-q").innerHTML = ic("x");
    renderChipsJenis();
    $("#saring-waktu").value = S.waktu;
    var aktif = !!q || adaSaring();
    $("#hasil").hidden = !aktif;
    $("#beranda-isi").hidden = aktif;
    if (aktif) renderHasil(); else renderIsiBeranda();
  }
  function renderHasil() {
    var q = S.q.trim();
    /* Tanpa kata kunci, "paling cocok" tidak ada artinya: urutkan menurut yang terbaru. */
    var tanpaQ = !q;
    var opsi = opsiCari();
    if (tanpaQ) opsi.urut = "baru";
    var r = mesin.cari(q, opsi);
    hasilTerakhir = r;
    pilihKb = -1;
    var total = r.total;
    var teks = !mesin.item.length ? (S.muatIndeks ? "Mengunduh daftar berkas…" : "Daftar berkas belum tersedia.")
      : total ? "<b>" + angka(total) + "</b> " + (q ? "hasil untuk “" + esc(q) + "”" : "berkas") : "";
    $("#hasil-jumlah").innerHTML = teks;
    $$(".hasil-urut button").forEach(function (b) {
      var u = b.getAttribute("data-urut");
      b.disabled = tanpaQ && u === "cocok";
      b.setAttribute("aria-pressed", u === (tanpaQ ? "baru" : S.urut) ? "true" : "false");
    });
    var tampil = r.hasil.slice(0, S.tampil);
    var daftar = $("#daftar-hasil");
    if (!total && mesin.item.length) {
      daftar.innerHTML = "";
      $("#hasil-jumlah").innerHTML = "";
      $("#tombol-lagi").hidden = true;
      $("#isi-dok").innerHTML = '<div class="kosong"><h3>Tidak ada nama berkas yang cocok</h3><p>Coba kata yang lebih pendek, periksa ejaannya, atau hapus saringan.</p>' +
        (adaSaring() ? '<p><button class="tombol hantu kecil" type="button" data-aksi="hapus-saring">Hapus saringan</button></p>' : "") + "</div>" + htmlIsiDok(q);
      return;
    }
    daftar.innerHTML = tampil.map(function (h) { return barisBerkas(h.it, { token: r.token }); }).join("");
    var lagi = $("#tombol-lagi");
    lagi.hidden = r.hasil.length <= S.tampil;
    lagi.textContent = "Tampilkan " + Math.min(30, r.hasil.length - S.tampil) + " hasil lagi";
    $("#isi-dok").innerHTML = htmlIsiDok(q);
  }
  function htmlIsiDok(q) {
    if (!q || q.length < 2) return "";
    if (S.isi && S.isi.q === q) {
      if (S.isi.muat) return '<div class="isi-dok-kotak"><p><span class="putar"></span> Mencari “' + esc(q) + '” di isi dokumen…</p></div>';
      if (S.isi.galat) return '<div class="isi-dok-kotak"><p>' + esc(S.isi.galat) + '</p><button class="tombol kecil" type="button" data-aksi="cari-isi">Coba lagi</button></div>';
      var h = S.isi.hasil || [];
      return "<h2>" + ic("textsearch") + "Ditemukan di isi dokumen (" + h.length + ")</h2>" +
        (h.length ? '<ul class="daftar">' + h.map(function (it) { return barisBerkas(it, { token: [] }); }).join("") + "</ul>"
          : '<div class="kosong"><p>Google Drive tidak menemukan “' + esc(q) + '” di isi dokumen kantor.</p></div>');
    }
    return '<div class="isi-dok-kotak"><p><b>Belum ketemu?</b> Cari kata ini di <b>isi</b> Docs, Sheets, Slides, PDF, dan berkas Office lewat pencarian Google Drive. Butuh beberapa detik.</p>' +
      '<button class="tombol" type="button" data-aksi="cari-isi">' + ic("textsearch") + "Cari di isi dokumen</button></div>";
  }
  function cariIsi() {
    var q = S.q.trim();
    if (q.length < 2) return;
    S.isi = { q: q, muat: true };
    $("#isi-dok").innerHTML = htmlIsiDok(q);
    panggil("cariIsi", { q: q }).then(function (res) {
      if (S.isi && S.isi.q === q) { S.isi = { q: q, hasil: res.hasil || [] }; $("#isi-dok").innerHTML = htmlIsiDok(q); }
    }).catch(function (err) {
      if (S.isi && S.isi.q === q) { S.isi = { q: q, galat: err.message }; $("#isi-dok").innerHTML = htmlIsiDok(q); }
    });
  }

  function renderIsiBeranda() {
    var p = S.pengaturan.pintasan || [];
    $("#bagian-pintasan").hidden = !p.length && !S.kelola;
    $("#pintasan").innerHTML = p.length ? p.map(function (t) { return '<a href="' + esc(t.url) + '" target="_blank" rel="noopener"' + (t.ket ? ' title="' + esc(t.ket) + '"' : "") + ">" + ic("link") + esc(t.label) + "</a>"; }).join("")
      : '<p class="catatan-kecil">Belum ada pintasan. Tambahkan link yang sering dipakai semua pegawai.</p>';
    $("#aksi-pintasan").innerHTML = S.kelola ? '<button class="tombol hantu kecil" type="button" data-aksi="ubah-pintasan">' + ic("pencil") + "Ubah pintasan</button>" : "";
    $("#aksi-kategori-beranda").innerHTML = S.kategori.length ? '<a class="tautan-panah" href="#/kategori">Semua kategori<span>' + ic("arrow") + "</span></a>" : "";
    $("#kategori-beranda").innerHTML = htmlGridKategori(S.kategori.slice(0, 8));
    var t = mesin.terbaru({ batas: 8 });
    $("#terbaru-beranda").innerHTML = t.map(function (it) { return barisBerkas(it); }).join("");
    if (window.PINTU_HARI_INI && S.saya) window.PINTU_HARI_INI.tampil($("#bagian-hari-ini"), hostModul());
  }
  function htmlGridKategori(daftar) {
    var html = daftar.map(function (k, i) {
      var n = nomorFolderKategori(k);
      return '<a class="kartu-kat" href="#/k/' + esc(k.id) + '" style="--c:' + esc(k.warna || "#1C5AA3") + '">' +
        '<span class="kat-ikon">' + ic(k.ikon || "folder") + "</span><span><h3>" + esc(k.nama) + "</h3>" + (k.singkat ? "<p>" + esc(k.singkat) + "</p>" : "") +
        '<span class="jml">' + (n ? angka(jumlahKat[k.id] || 0) + " berkas" : k.tautan && k.tautan.length ? k.tautan.length + " link tujuan" : "belum ada folder") + "</span></span>" +
        (S.kelola ? '<span class="kartu-kat-edit">' +
          (i > 0 ? '<button class="ikon-kecil" type="button" data-aksi="kat-naik" data-id="' + esc(k.id) + '" title="Pindah ke kiri" aria-label="Geser ' + esc(k.nama) + ' ke depan">' + ic("left") + "</button>" : "") +
          (i < daftar.length - 1 ? '<button class="ikon-kecil" type="button" data-aksi="kat-turun" data-id="' + esc(k.id) + '" title="Pindah ke kanan" aria-label="Geser ' + esc(k.nama) + ' ke belakang">' + ic("right") + "</button>" : "") +
          '<button class="ikon-kecil" type="button" data-aksi="ubah-kategori" data-id="' + esc(k.id) + '" title="Ubah kategori" aria-label="Ubah kategori ' + esc(k.nama) + '">' + ic("pencil") + "</button></span>" : "") +
        "</a>";
    }).join("");
    if (S.kelola) html += '<button class="kartu-kat kartu-baru" type="button" data-aksi="tambah-kategori">' + ic("plus") + "&nbsp;Kategori baru</button>";
    if (!html) html = '<div class="kosong" style="grid-column:1/-1"><p>Belum ada kategori.' + (peranMin("pengelola") ? " Aktifkan <b>Kelola</b> (ikon pensil di kanan atas) lalu klik <b>Kategori baru</b>." : " Pengelola PINTU akan menambahkannya.") + "</p></div>";
    return html;
  }
  /* link ke halaman PINTU sendiri: "#/dls" atau "https://pintu.datakukar.com/#/dls" → "#/dls" */
  function hashInternal(url) {
    var u = String(url || "").trim();
    if (/^#\//.test(u)) return u;
    try { var x = new URL(u); if (x.host === location.host && /^#\//.test(x.hash)) return x.hash; } catch (e) {}
    return "";
  }
  function cariKategori(id) { var h = null; S.kategori.forEach(function (k) { if (k.id === id) h = k; }); return h; }

  /* =================================================================
     HALAMAN KATEGORI
     ================================================================= */
  function renderSemuaKategori() {
    $("#v-kategori-semua").innerHTML =
      '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>Kategori</p>' +
      "<h1>Kategori tim &amp; fungsi</h1><p class=\"kepala-sub\">Pintasan ke folder dan link tujuan setiap tim. Pilih kategori untuk mencari hanya di foldernya.</p></div></section>" +
      '<div class="bungkus isi-halaman"><div class="grid-kategori">' + htmlGridKategori(S.kategori) + "</div></div>";
  }
  var katState = { id: "", q: "" };
  function renderKategori(id) {
    var k = cariKategori(id), v = $("#v-kategori");
    if (!k) {
      v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><h3>Kategori tidak ditemukan</h3><p>Mungkin sudah dihapus. <a href="#/kategori">Lihat semua kategori</a>.</p></div></div>';
      return;
    }
    if (katState.id !== id) katState = { id: id, q: "" };
    var n = nomorFolderKategori(k);
    var folderUrl = PC.idDrive(k.folder) ? "https://drive.google.com/drive/folders/" + PC.idDrive(k.folder) : "";
    var halamanKat = [], tautanKat = [];
    (k.tautan || []).forEach(function (t) { var h = hashInternal(t.url); if (h) halamanKat.push({ label: t.label, ket: t.ket, hash: h }); else tautanKat.push(t); });
    v.innerHTML =
      '<section class="kepala-halaman" style="--c:' + esc(k.warna) + '"><div class="bungkus">' +
      '<p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span><a href="#/kategori">Kategori</a><span aria-hidden="true">/</span>' + esc(k.nama) + "</p>" +
      '<div class="judul-ikon"><span class="kat-ikon" style="--c:' + esc(k.warna) + '">' + ic(k.ikon || "folder") + "</span><div><h1>" + esc(k.nama) + "</h1>" + (k.singkat ? '<p class="kepala-sub" style="margin-top:2px">' + esc(k.singkat) + "</p>" : "") + "</div></div>" +
      (k.deskripsi ? '<p class="kepala-sub">' + esc(k.deskripsi) + "</p>" : "") +
      '<div class="kepala-aksi-hal">' +
      (n ? '<a class="tombol" href="#/f/' + n + '">' + ic("folder") + "Jelajahi folder</a>" : "") +
      (S.kelola ? '<button class="tombol aksen" type="button" data-aksi="ubah-kategori" data-id="' + esc(k.id) + '">' + ic("pencil") + "Ubah kategori &amp; link tujuan</button>" : "") +
      "</div></div></section>" +
      '<div class="bungkus isi-halaman">' +
      halamanKat.map(function (t) {
        return '<section><a class="tujuan-utama" href="' + esc(t.hash) + '" style="--c:' + esc(k.warna) + '">' +
          '<span class="kat-ikon">' + ic(k.ikon || "globe") + '</span><span class="tu-teks"><small>Halaman</small><b>' + esc(t.label) + "</b>" +
          (t.ket ? "<span>" + esc(t.ket) + "</span>" : "") + '</span><span class="tu-aksi">Buka halaman' + ic("right") + "</span></a></section>";
      }).join("") +
      (folderUrl ? '<section><a class="tujuan-utama" href="' + esc(folderUrl) + '" target="_blank" rel="noopener" style="--c:' + esc(k.warna) + '">' +
        '<span class="kat-ikon">' + ic("folder") + '</span><span class="tu-teks"><small>Drive utama</small><b>' + esc(n ? mesin.jalur(n).slice(-1)[0][1] : (k.singkat || k.nama)) + "</b>" +
        '<span>' + (n && jumlahKat[k.id] != null ? angka(jumlahKat[k.id]) + " berkas di dalamnya. " : "") + "Semua folder " + esc(k.nama) + " ada di sini.</span></span>" +
        '<span class="tu-aksi">Buka di Google Drive' + ic("external") + "</span></a></section>" : "") +
      (tautanKat.length ? '<section><div class="bagian-kepala"><h2>' + (folderUrl || halamanKat.length ? "Link lainnya" : "Link tujuan") + '</h2></div><div class="tujuan">' + tautanKat.map(function (t) {
        var host = ""; try { host = new URL(t.url).hostname.replace(/^www\./, ""); } catch (e) { host = ""; }
        return '<a href="' + esc(t.url) + '" target="_blank" rel="noopener" title="' + esc(t.label + (t.ket ? " — " + t.ket : "")) + '">' + ic(/drive\.google\.com\/drive\/folders/.test(t.url) ? "folder" : "link") + "<span><b>" + esc(t.label) + "</b><small>" + esc(t.ket || host) + "</small></span></a>";
      }).join("") + "</div></section>" : "") +
      (n ? '<section><div class="bagian-kepala"><h2>Cari di ' + esc(k.nama) + '</h2></div><div class="kotak-saring">' + ic("search") + '<label class="sr" for="kat-q">Cari di kategori ini</label><input id="kat-q" type="search" placeholder="Cari berkas di folder ' + esc(k.nama) + '…" value="' + esc(katState.q) + '"></div></section>' +
        '<section id="kat-hasil"></section>'
        : folderUrl ? (S.kelola ? '<div class="kosong"><p>Folder utama belum ada di daftar berkas PINTU, jadi pencarian di kategori ini belum aktif. Pastikan folder itu dibagikan ke akun kantor dan berada di folder yang dipindai PINTU.</p></div>' : "")
        : S.kelola ? '<div class="kosong"><p>Kategori ini belum punya folder Google Drive. Klik <b>Ubah kategori</b> lalu tempel link foldernya bila ingin pencarian di kategori ini.</p></div>' : "") +
      "</div>";
    if (n) {
      var inp = $("#kat-q"), tunda;
      inp.addEventListener("input", function () { clearTimeout(tunda); tunda = setTimeout(function () { katState.q = inp.value; renderKatHasil(k, n); }, 90); });
      renderKatHasil(k, n);
    }
  }
  function renderKatHasil(k, n) {
    var el = $("#kat-hasil"); if (!el) return;
    var q = katState.q.trim();
    if (q) {
      var r = mesin.cari(q, { dalam: n });
      el.innerHTML = '<p class="hasil-jumlah" style="margin-bottom:10px">' + (r.total ? "<b>" + angka(r.total) + "</b> hasil" : "Tidak ada yang cocok di kategori ini.") + "</p>" +
        '<ul class="daftar">' + r.hasil.slice(0, 60).map(function (h) { return barisBerkas(h.it, { token: r.token, sampai: n }); }).join("") + "</ul>";
      return;
    }
    var sub = mesin.isiFolder(n).filter(function (it) { return it[2] === "f"; });
    var baru = mesin.terbaru({ dalam: n, batas: 12 });
    el.innerHTML = (sub.length ? '<div class="bagian-kepala"><h2>Folder</h2></div><ul class="daftar">' + sub.map(function (it) { return barisBerkas(it, { tanpaJalur: true }); }).join("") + "</ul>" : "") +
      '<div class="bagian-kepala" style="margin-top:26px"><h2>Baru diubah</h2><a class="tautan-panah" href="#/terbaru" data-aksi="terbaru-kat" data-id="' + esc(k.id) + '">Lihat semua<span>' + ic("arrow") + "</span></a></div>" +
      (baru.length ? '<ul class="daftar">' + baru.map(function (it) { return barisBerkas(it, { sampai: n }); }).join("") + "</ul>" : '<div class="kosong"><p>Belum ada berkas.</p></div>');
  }

  /* =================================================================
     HALAMAN FOLDER
     ================================================================= */
  var folderState = { n: 0, q: "", urut: "nama" };
  function renderFolder(n) {
    var v = $("#v-folder"), f = mesin.folder[n], akar = mesin.akar[n] && !f;
    if (!f && !akar) {
      v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><h3>Folder tidak ditemukan</h3><p>' + (mesin.item.length ? "Folder ini mungkin sudah dipindah atau dihapus." : "Daftar berkas sedang dimuat…") + ' <a href="#/">Kembali ke pencarian</a>.</p></div></div>';
      return;
    }
    if (folderState.n !== n) folderState = { n: n, q: "", urut: "nama" };
    var nama = f ? f[1] : mesin.akar[n];
    var jejak = mesin.jalur(n);
    v.innerHTML =
      '<section class="kepala-halaman" style="--c:#C98A12"><div class="bungkus">' +
      '<p class="jejak"><a href="#/">Cari</a>' + jejak.slice(0, -1).map(function (x) { return '<span aria-hidden="true">/</span><a href="#/f/' + x[0] + '">' + esc(x[1]) + "</a>"; }).join("") + "</p>" +
      '<div class="judul-ikon"><span class="lencana g-folder">' + ic("folder") + "</span><h1>" + esc(nama) + "</h1></div>" +
      '<div class="kepala-aksi-hal">' +
      (f ? '<a class="tombol" href="' + esc(PC.urlDrive(f)) + '" target="_blank" rel="noopener">' + ic("external") + 'Buka di Google Drive</a><button class="tombol hantu" type="button" data-aksi="salin" data-url="' + esc(PC.urlDrive(f)) + '">' + ic("copy") + "Salin link</button>" : "") +
      (f && S.kelola ? '<button class="tombol hantu" type="button" data-aksi="label" data-k="' + esc(f[0]) + '">' + ic("tag") + "Label folder</button>" : "") +
      "</div></div></section>" +
      '<div class="bungkus isi-halaman"><div class="alat-baris"><div class="kotak-saring">' + ic("search") + '<label class="sr" for="folder-q">Saring isi folder</label><input id="folder-q" type="search" placeholder="Saring isi folder ini (termasuk subfolder)…" value="' + esc(folderState.q) + '"></div>' +
      '<div class="hasil-urut" role="group" aria-label="Urutkan"><button type="button" data-furut="nama" aria-pressed="' + (folderState.urut === "nama") + '">Nama</button><button type="button" data-furut="baru" aria-pressed="' + (folderState.urut === "baru") + '">Terbaru</button></div></div>' +
      '<div id="folder-isi"></div></div>';
    var inp = $("#folder-q"), tunda;
    inp.addEventListener("input", function () { clearTimeout(tunda); tunda = setTimeout(function () { folderState.q = inp.value; renderFolderIsi(n); }, 90); });
    renderFolderIsi(n);
  }
  function renderFolderIsi(n) {
    var el = $("#folder-isi"); if (!el) return;
    var q = folderState.q.trim();
    if (q) {
      var r = mesin.cari(q, { dalam: n, urut: folderState.urut === "baru" ? "baru" : "" });
      el.innerHTML = '<p class="hasil-jumlah" style="margin-bottom:10px">' + (r.total ? "<b>" + angka(r.total) + "</b> hasil di folder ini dan subfoldernya" : "Tidak ada yang cocok di folder ini.") + "</p>" +
        '<ul class="daftar">' + r.hasil.slice(0, 100).map(function (h) { return barisBerkas(h.it, { token: r.token, sampai: n }); }).join("") + "</ul>";
      return;
    }
    var isi = mesin.isiFolder(n);
    if (folderState.urut === "baru") isi.sort(function (a, b) { return b[4] - a[4]; });
    var nF = isi.filter(function (it) { return it[2] === "f"; }).length;
    el.innerHTML = '<p class="hasil-jumlah" style="margin-bottom:10px">' + (isi.length ? angka(nF) + " folder · " + angka(isi.length - nF) + " berkas" : "") + "</p>" +
      (isi.length ? '<ul class="daftar">' + isi.slice(0, 400).map(function (it) { return barisBerkas(it, { tanpaJalur: true }); }).join("") + "</ul>" +
        (isi.length > 400 ? '<p class="catatan-kecil" style="margin-top:10px">Menampilkan 400 dari ' + angka(isi.length) + ". Pakai kotak saring untuk mencari.</p>" : "")
        : '<div class="kosong"><p>Folder ini kosong.</p></div>');
  }

  /* =================================================================
     HALAMAN TERBARU
     ================================================================= */
  var baruState = { menurut: "ubah", hari: 30, grup: "semua", kat: "", tampil: 100 };
  function renderTerbaru() {
    var v = $("#v-terbaru");
    var rentang = [[1, "Hari ini"], [7, "7 hari"], [30, "30 hari"], [90, "3 bulan"], [365, "Setahun"]];
    v.innerHTML =
      '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>Terbaru</p>' +
      "<h1>Berkas terbaru</h1><p class=\"kepala-sub\">Berkas yang baru diubah atau baru ditambahkan di Google Drive kantor.</p></div></section>" +
      '<div class="bungkus isi-halaman"><div style="display:grid;gap:10px">' +
      '<div class="alat-baris"><div class="hasil-urut" role="group" aria-label="Urutkan menurut"><button type="button" data-bmenurut="ubah" aria-pressed="' + (baruState.menurut === "ubah") + '">Baru diubah</button><button type="button" data-bmenurut="buat" aria-pressed="' + (baruState.menurut === "buat") + '">Baru ditambahkan</button></div>' +
      '<label class="sr" for="baru-kat">Kategori</label><select class="pilih" id="baru-kat"><option value="">Semua kategori</option>' + S.kategori.filter(function (k) { return nomorFolderKategori(k); }).map(function (k) { return '<option value="' + esc(k.id) + '"' + (baruState.kat === k.id ? " selected" : "") + ">" + esc(k.nama) + "</option>"; }).join("") + "</select></div>" +
      '<div class="chips terang" role="group" aria-label="Rentang waktu">' + rentang.map(function (r) { return '<button class="chip" type="button" data-bhari="' + r[0] + '" aria-pressed="' + (baruState.hari === r[0]) + '">' + r[1] + "</button>"; }).join("") + "</div>" +
      '<div class="chips terang" role="group" aria-label="Jenis berkas">' + PC.GRUP.map(function (g) { return '<button class="chip" type="button" data-bgrup="' + g.id + '" aria-pressed="' + (baruState.grup === g.id) + '">' + esc(g.label) + "</button>"; }).join("") + "</div></div>" +
      '<div id="baru-isi"></div></div>';
    var kat = baruState.kat ? cariKategori(baruState.kat) : null;
    var idx = baruState.menurut === "buat" ? 7 : 4;
    var daftar = mesin.terbaru({ menurut: baruState.menurut, grup: baruState.grup, sejakMenit: Math.round(awalHari(Date.now() - (baruState.hari - 1) * 864e5) / 60000), dalam: kat ? nomorFolderKategori(kat) : 0, batas: 2000 });
    var tampil = daftar.slice(0, baruState.tampil), html = "", grupLama = "";
    var kini = awalHari(Date.now());
    tampil.forEach(function (it) {
      var h = awalHari(tglMenit(it[idx])), selisih = Math.round((kini - h) / 864e5), d = new Date(h);
      var g = selisih === 0 ? "Hari ini" : selisih === 1 ? "Kemarin" : HARI[d.getDay()] + ", " + d.getDate() + " " + BULAN_P[d.getMonth()] + " " + d.getFullYear();
      if (g !== grupLama) { html += (grupLama ? "</ul>" : "") + '<p class="grup-hari">' + esc(g) + '</p><ul class="daftar">'; grupLama = g; }
      html += barisBerkas(it, { meta: baruState.menurut });
    });
    if (grupLama) html += "</ul>";
    $("#baru-isi").innerHTML = (daftar.length ? '<p class="hasil-jumlah" style="margin-bottom:6px"><b>' + angka(daftar.length) + "</b> berkas" + (daftar.length >= 2000 ? " (2.000 terbaru)" : "") + "</p>" + html +
      (daftar.length > baruState.tampil ? '<div class="daftar-lagi"><button class="tombol hantu" type="button" data-aksi="baru-lagi">Tampilkan lebih banyak</button></div>' : "")
      : '<div class="kosong"><p>Tidak ada berkas pada rentang ini.</p></div>');
  }

  /* =================================================================
     DIALOG
     ================================================================= */
  var dlg = $("#dlg");
  function bukaDialog(html, lebar) {
    dlg.classList.toggle("lebar", !!lebar);
    dlg.innerHTML = '<div class="dlg-bingkai">' + html + "</div>";
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
    var f = dlg.querySelector("input:not([type=hidden]):not([type=checkbox]), textarea, select");
    if (f) setTimeout(function () { f.focus(); }, 30);
  }
  function tutupDialog() { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  dlg.addEventListener("click", function (e) { if (e.target === dlg) tutupDialog(); });
  dlg.addEventListener("close", function () { var v = dlg.querySelector("video"); if (v) v.pause(); });
  function kepalaDlg(judul, sub) {
    return '<div class="dlg-kepala"><div><h2>' + esc(judul) + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + '</div><button class="ikon-kecil" type="button" data-aksi="tutup" aria-label="Tutup">' + ic("x") + "</button></div>";
  }
  function kakiDlg(kiri, labelSimpan) {
    return '<div class="dlg-kaki"><div>' + (kiri || "") + '</div><div class="dlg-kaki-kanan"><button class="tombol hantu" type="button" data-aksi="tutup">Batal</button>' +
      (labelSimpan ? '<button class="tombol" type="submit" data-simpan>' + esc(labelSimpan) + "</button>" : "") + "</div></div>";
  }
  function galatForm(form, pesan) { var g = $(".galat", form); if (g) { g.textContent = pesan; g.hidden = false; g.scrollIntoView({ block: "nearest" }); } }
  function prosesForm(form, kerja, pesanOk) {
    var b = $("[data-simpan]", form), label = b ? b.textContent : "";
    if (b) { b.disabled = true; b.textContent = "Menyimpan…"; }
    var g = $(".galat", form); if (g) g.hidden = true;
    return Promise.resolve().then(kerja).then(function (res) {
      tutupDialog();
      if (pesanOk) toast(pesanOk, "check");
      return res;
    }, function (err) {
      if (b) { b.disabled = false; b.textContent = label; }
      galatForm(form, (err && err.message) || "Gagal menyimpan.");
    });
  }
  function terapkanData(res) {
    var d = res && res.data;
    if (!d) return;
    S.kategori = d.kategori || []; S.pengaturan = d.pengaturan || {}; S.info = d.info || S.info;
    S.label = {}; (d.label || []).forEach(function (l) { S.label[l.id] = l; });
    mesin.pasangLabel(S.label);
    hitungJumlahKategori();
    renderKepala(); renderSemua();
  }
  function pasangHapus(tombol, teksYakin, kerja) {
    var siap = false;
    tombol.addEventListener("click", function () {
      if (!siap) { siap = true; tombol.classList.add("yakin"); tombol.textContent = teksYakin; return; }
      tombol.disabled = true; tombol.textContent = "Menghapus…";
      kerja().catch(function (err) { tombol.disabled = false; tombol.textContent = "Hapus"; siap = false; tombol.classList.remove("yakin"); toast(err.message, "alert"); });
    });
  }

  /* ---------- editor daftar link (dipakai kategori & pintasan) ---------- */
  function htmlDaftarTautan(daftar) {
    return '<div class="daftar-tautan" data-tautan>' + (daftar || []).map(barisTautan).join("") + "</div>" +
      '<button class="tombol hantu kecil" type="button" data-tambah-tautan style="margin-top:8px">' + ic("plus") + "Tambah link</button>";
  }
  function barisTautan(t) {
    t = t || {};
    return '<div class="baris-tautan"><input class="lbl" type="text" placeholder="Nama link, mis. Folder Susenas" value="' + esc(t.label || "") + '" aria-label="Nama link">' +
      '<input class="url" type="url" placeholder="https://drive.google.com/…" value="' + esc(t.url || "") + '" aria-label="Alamat link">' +
      '<input class="ket" type="text" placeholder="Keterangan singkat (opsional)" value="' + esc(t.ket || "") + '" aria-label="Keterangan link">' +
      '<div class="alat"><button class="ikon-kecil" type="button" data-naik aria-label="Naikkan">' + ic("up") + '</button><button class="ikon-kecil" type="button" data-turun aria-label="Turunkan">' + ic("down") + '</button><button class="ikon-kecil" type="button" data-buang aria-label="Hapus link ini">' + ic("trash") + "</button></div></div>";
  }
  function pasangEditorTautan(akar) {
    var wadah = $("[data-tautan]", akar);
    $("[data-tambah-tautan]", akar).addEventListener("click", function () { wadah.insertAdjacentHTML("beforeend", barisTautan()); $$(".baris-tautan", wadah).pop().querySelector("input").focus(); });
    wadah.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var baris = b.closest(".baris-tautan");
      if (b.hasAttribute("data-buang")) baris.remove();
      else if (b.hasAttribute("data-naik") && baris.previousElementSibling) wadah.insertBefore(baris, baris.previousElementSibling);
      else if (b.hasAttribute("data-turun") && baris.nextElementSibling) wadah.insertBefore(baris.nextElementSibling, baris);
    });
  }
  function bacaTautan(akar) {
    var hasil = [], salah = "";
    $$(".baris-tautan", akar).forEach(function (b) {
      var l = $(".lbl", b).value.trim(), u = $(".url", b).value.trim(), k = $(".ket", b).value.trim();
      if (!l && !u) return;
      if (!l) salah = salah || "Setiap link perlu nama.";
      else if (!/^https?:\/\//.test(u)) salah = salah || "Link “" + l + "” harus diawali https://";
      hasil.push({ label: l, url: u, ket: k });
    });
    if (salah) throw new Error(salah);
    return hasil;
  }

  /* ---------- kategori ---------- */
  var IKON_KAT = ["folder", "users", "home", "chart", "clipboard", "book", "briefcase", "wallet", "map", "landmark", "store", "leaf", "school", "heart", "layers", "camera", "archive", "database", "sheet", "star", "grid", "shield"];
  var WARNA_KAT = ["#1C5AA3", "#0F7B6C", "#2E8B57", "#C27C0E", "#C2410C", "#B42318", "#7A3FB0", "#0E7490", "#4A5566", "#9D174D"];
  function dialogKategori(k) {
    var baru = !k;
    k = k || { nama: "", singkat: "", ikon: "folder", warna: WARNA_KAT[S.kategori.length % WARNA_KAT.length], deskripsi: "", folder: "", tautan: [] };
    bukaDialog(
      '<form id="f-kat" novalidate>' + kepalaDlg(baru ? "Kategori baru" : "Ubah kategori", "Tim atau fungsi, beserta folder dan link tujuannya") +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' +
      '<div class="dua-kolom"><div class="isian"><label for="fk-nama">Nama kategori</label><input id="fk-nama" type="text" maxlength="60" value="' + esc(k.nama) + '" placeholder="mis. Statistik Sosial"></div>' +
      '<div class="isian"><label for="fk-singkat">Subjudul (opsional)</label><input id="fk-singkat" type="text" maxlength="120" value="' + esc(k.singkat) + '" placeholder="mis. Susenas, Sakernas, Podes"></div></div>' +
      '<div class="isian"><span class="label">Ikon</span><div class="pilih-ikon" id="fk-ikon">' + IKON_KAT.map(function (i) { return '<button type="button" data-ikon-pilih="' + i + '" aria-pressed="' + (k.ikon === i) + '" aria-label="Ikon ' + i + '">' + ic(i) + "</button>"; }).join("") + "</div></div>" +
      '<div class="isian"><span class="label">Warna</span><div class="pilih-warna" id="fk-warna">' + WARNA_KAT.map(function (w) { return '<button type="button" data-warna="' + w + '" aria-pressed="' + (k.warna === w) + '" aria-label="Warna ' + w + '"><span style="background:' + w + '"></span></button>'; }).join("") + "</div></div>" +
      '<div class="isian"><label for="fk-desk">Deskripsi (opsional)</label><textarea id="fk-desk" maxlength="300" placeholder="Isi kategori ini, siapa penanggung jawabnya">' + esc(k.deskripsi) + "</textarea></div>" +
      '<div class="isian"><label for="fk-folder">Link folder Google Drive</label><input id="fk-folder" type="url" value="' + esc(k.folder) + '" placeholder="https://drive.google.com/drive/folders/…"><span class="petunjuk" id="fk-folder-info">Pencarian di kategori ini dibatasi ke folder ini dan semua subfoldernya.</span></div>' +
      '<div class="isian"><span class="label">Link tujuan</span><span class="petunjuk">Pintasan ke folder atau berkas yang paling sering dipakai tim ini.</span>' + htmlDaftarTautan(k.tautan) + "</div>" +
      "</div>" + kakiDlg(baru ? "" : '<button class="tombol bahaya" type="button" id="fk-hapus">' + ic("trash") + "Hapus</button>", baru ? "Buat kategori" : "Simpan") + "</form>", true);
    var f = $("#f-kat"), ikonPilih = k.ikon, warnaPilih = k.warna;
    $("#fk-ikon").addEventListener("click", function (e) { var b = e.target.closest("[data-ikon-pilih]"); if (!b) return; ikonPilih = b.getAttribute("data-ikon-pilih"); $$("#fk-ikon button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); });
    $("#fk-warna").addEventListener("click", function (e) { var b = e.target.closest("[data-warna]"); if (!b) return; warnaPilih = b.getAttribute("data-warna"); $$("#fk-warna button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); });
    function cekFolder() {
      var u = $("#fk-folder").value.trim(), info = $("#fk-folder-info"), id = PC.idDrive(u);
      if (!u) { info.textContent = "Pencarian di kategori ini dibatasi ke folder ini dan semua subfoldernya."; return; }
      if (!id) { info.textContent = "Ini bukan link folder Google Drive."; return; }
      var n = mesin.idKeNomor[id];
      info.innerHTML = n ? "Terbaca: " + esc(mesin.jalur(n).map(function (x) { return x[1]; }).join(" › ")) : "Folder belum ada di daftar berkas PINTU (belum dibagikan ke akun kantor, atau daftar belum diperbarui).";
    }
    $("#fk-folder").addEventListener("input", cekFolder); cekFolder();
    pasangEditorTautan(f);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(f, function () {
        var nama = $("#fk-nama").value.trim();
        if (!nama) throw new Error("Nama kategori wajib diisi.");
        var folder = $("#fk-folder").value.trim();
        if (folder && !PC.idDrive(folder)) throw new Error("Link folder Google Drive belum benar.");
        return panggil("simpanKategori", { kategori: { id: k.id || "", nama: nama, singkat: $("#fk-singkat").value.trim(), ikon: ikonPilih, warna: warnaPilih, deskripsi: $("#fk-desk").value.trim(), folder: folder, tautan: bacaTautan(f) } }).then(terapkanData);
      }, baru ? "Kategori dibuat" : "Kategori disimpan");
    });
    var h = $("#fk-hapus");
    if (h) pasangHapus(h, "Yakin hapus? Klik lagi", function () {
      return panggil("hapusKategori", { id: k.id }).then(function (res) {
        tutupDialog(); terapkanData(res); toast("Kategori dihapus (bisa dipulihkan dari Riwayat 30 hari)", "check");
        if (rute.nama === "kategori") location.hash = "#/kategori";
      });
    });
  }
  function geserKategori(id, arah) {
    var urut = S.kategori.map(function (k) { return k.id; }), i = urut.indexOf(id), j = i + arah;
    if (i < 0 || j < 0 || j >= urut.length) return;
    urut.splice(j, 0, urut.splice(i, 1)[0]);
    panggil("urutKategori", { urutan: urut }).then(terapkanData).catch(function (err) { toast(err.message, "alert"); });
  }

  /* ---------- label & kata kunci ---------- */
  function dialogLabel(kunci) {
    var it = mesin.perKunci[kunci] || (S.isi && (S.isi.hasil || []).filter(function (x) { return x[0] === kunci; })[0]);
    if (!it) return;
    var idB = it[8] || it[0], l = S.label[idB] || {};
    bukaDialog(
      '<form id="f-label" novalidate>' + kepalaDlg("Label & kata kunci", esc(it[1])) +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' +
      '<div class="isian"><label for="fl-kata">Kata kunci tambahan</label><input id="fl-kata" type="text" maxlength="300" value="' + esc(l.kata || "") + '" placeholder="mis. rakor, rapat koordinasi, SE2026"><span class="petunjuk">Istilah lain yang mungkin diketik pegawai. Tidak tampil, hanya membantu pencarian.</span></div>' +
      '<div class="isian"><label for="fl-label">Label</label><input id="fl-label" type="text" maxlength="200" value="' + esc(l.label || "") + '" placeholder="mis. Penting, Final, Arsip"><span class="petunjuk">Pisahkan dengan koma. Tampil sebagai penanda di hasil pencarian.</span></div>' +
      '<div class="isian"><label for="fl-cat">Catatan singkat</label><input id="fl-cat" type="text" maxlength="300" value="' + esc(l.catatan || "") + '" placeholder="mis. Versi final yang sudah ditandatangani"></div>' +
      "</div>" + kakiDlg(l.id ? '<button class="tombol bahaya" type="button" id="fl-hapus">' + ic("trash") + "Hapus label</button>" : "", "Simpan") + "</form>");
    var f = $("#f-label");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(f, function () { return panggil("simpanLabel", { id: idB, nama: it[1], kata: $("#fl-kata").value, label: $("#fl-label").value, catatan: $("#fl-cat").value }).then(terapkanData); }, "Label disimpan");
    });
    var h = $("#fl-hapus");
    if (h) pasangHapus(h, "Yakin? Klik lagi", function () { return panggil("simpanLabel", { id: idB, nama: it[1], kata: "", label: "", catatan: "" }).then(function (res) { tutupDialog(); terapkanData(res); toast("Label dihapus", "check"); }); });
  }

  /* ---------- pintasan beranda ---------- */
  function dialogPintasan() {
    bukaDialog('<form id="f-pintas" novalidate>' + kepalaDlg("Pintasan beranda", "Link yang sering dipakai semua pegawai") +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' + htmlDaftarTautan(S.pengaturan.pintasan || []) + "</div>" + kakiDlg("", "Simpan") + "</form>", true);
    var f = $("#f-pintas");
    pasangEditorTautan(f);
    if (!(S.pengaturan.pintasan || []).length) $("[data-tambah-tautan]", f).click();
    f.addEventListener("submit", function (e) { e.preventDefault(); prosesForm(f, function () { return panggil("simpanPintasan", { pintasan: bacaTautan(f) }).then(terapkanData); }, "Pintasan disimpan"); });
  }

  /* ---------- ganti kata sandi ---------- */
  function dialogGantiSandi() {
    bukaDialog('<form id="f-sandi" novalidate>' + kepalaDlg("Ganti kata sandi", esc(S.saya.nama) + " · " + esc(S.saya.id)) +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' + isianSandi("gs-1", "Kata sandi baru (minimal 8 karakter)", "new-password") + isianSandi("gs-2", "Ulangi kata sandi baru", "new-password") +
      '<p class="catatan-kecil">Perangkat lain yang masih masuk dengan sandi lama akan diminta masuk lagi.</p></div>' + kakiDlg("", "Ganti sandi") + "</form>");
    var f = $("#f-sandi");
    pasangIntip(f);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(f, function () {
        var a = $("#gs-1").value, b = $("#gs-2").value;
        if (a.length < 8) throw new Error("Kata sandi minimal 8 karakter.");
        if (a !== b) throw new Error("Kedua kata sandi belum sama.");
        return buatToken(S.saya.id, a).then(function (t) {
          return panggil("gantiSandi", { tBaru: t }).then(function () {
            sesi.t = t;
            var ingat = false; try { ingat = !!localStorage.getItem(K_SESI); } catch (x) { ingat = false; }
            simpanSesi(sesi, ingat);
          });
        });
      }, "Kata sandi diganti");
    });
  }

  /* ---------- akun pegawai (admin) ---------- */
  var PERAN_LABEL = { pengguna: "Pengguna — mencari & membuka", pengelola: "Pengelola — kategori, link tujuan, label", admin: "Admin — akun & pengaturan" };
  function dialogAkun() {
    bukaDialog(kepalaDlg("Akun pegawai", "Siapa saja yang boleh masuk ke PINTU") + '<div class="dlg-isi" id="akun-isi"><p class="gerbang-muat"><span class="putar"></span>Memuat akun…</p></div>' +
      '<div class="dlg-kaki"><div></div><div class="dlg-kaki-kanan"><button class="tombol hantu" type="button" data-aksi="tutup">Tutup</button><button class="tombol" type="button" data-aksi="akun-baru">' + ic("plus") + "Tambah akun</button></div></div>", true);
    panggil("akun").then(function (res) {
      var a = res.akun || [];
      a.sort(function (x, y) { return (y.aktif - x.aktif) || x.nama.localeCompare(y.nama); });
      $("#akun-isi").innerHTML = '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Nama</th><th>Email / ID</th><th>Peran</th><th>Terakhir masuk</th><th></th></tr></thead><tbody>' +
        a.map(function (x) {
          return "<tr" + (x.aktif ? "" : ' style="opacity:.55"') + "><td><b>" + esc(x.nama) + "</b>" + (x.aktif ? "" : " <small>(nonaktif)</small>") + "</td><td>" + esc(x.id) + '</td><td><span class="peran ' + esc(x.peran) + '">' + esc(x.peran) + "</span></td><td class=\"nomor\">" + esc(x.masuk || "–") + "</td>" +
            '<td><button class="tombol hantu kecil" type="button" data-aksi="akun-ubah" data-id="' + esc(x.id) + '">Ubah</button></td></tr>';
        }).join("") + "</tbody></table></div>" +
        '<p class="catatan-kecil" style="margin-top:12px">Kata sandi tidak disimpan di mana pun. Kalau pegawai lupa sandi, buka <b>Ubah</b> lalu isi kata sandi baru.</p>';
      dialogAkun.data = a;
    }).catch(function (err) { $("#akun-isi").innerHTML = '<p class="galat">' + esc(err.message) + "</p>"; });
  }
  function dialogAkunForm(a) {
    var baru = !a;
    a = a || { nama: "", id: "", peran: "pengguna", aktif: true };
    var diriSendiri = !baru && a.id === S.saya.id;
    bukaDialog('<form id="f-akun" novalidate>' + kepalaDlg(baru ? "Tambah akun" : "Ubah akun", baru ? "Berikan email/ID dan kata sandi awal ke pegawai yang bersangkutan" : esc(a.id)) +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p>' +
      '<div class="isian"><label for="fa-nama">Nama</label><input id="fa-nama" type="text" maxlength="80" value="' + esc(a.nama) + '"></div>' +
      (baru ? '<div class="isian"><label for="fa-id">Email / ID untuk masuk</label><input id="fa-id" type="text" autocapitalize="none" spellcheck="false" placeholder="mis. nama@bps.go.id"></div>' : "") +
      '<div class="isian"><label for="fa-peran">Peran</label><select id="fa-peran"' + (diriSendiri ? " disabled" : "") + ">" + Object.keys(PERAN_LABEL).map(function (p) { return '<option value="' + p + '"' + (a.peran === p ? " selected" : "") + ">" + PERAN_LABEL[p] + "</option>"; }).join("") + "</select>" +
      (diriSendiri ? '<span class="petunjuk">Anda tidak bisa mengubah peran akun sendiri.</span>' : "") + "</div>" +
      isianSandi("fa-sandi", baru ? "Kata sandi awal (minimal 8 karakter)" : "Kata sandi baru (kosongkan bila tidak diganti)", "new-password") +
      (!baru && !diriSendiri ? '<label class="centang"><input type="checkbox" id="fa-aktif"' + (a.aktif ? " checked" : "") + "> Akun aktif (boleh masuk)</label>" : "") +
      "</div>" + kakiDlg(!baru && !diriSendiri ? '<button class="tombol bahaya" type="button" id="fa-hapus">' + ic("trash") + "Hapus</button>" : "", baru ? "Tambah akun" : "Simpan") + "</form>");
    var f = $("#f-akun");
    pasangIntip(f);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(f, function () {
        var id = baru ? rapikanId($("#fa-id").value) : a.id, sandi = $("#fa-sandi").value, nama = $("#fa-nama").value.trim();
        if (!nama) throw new Error("Nama wajib diisi.");
        if (baru && !id) throw new Error("Email/ID wajib diisi.");
        if ((baru || sandi) && sandi.length < 8) throw new Error("Kata sandi minimal 8 karakter.");
        var data = { baru: baru, id: id, nama: nama, peran: diriSendiri ? a.peran : $("#fa-peran").value, aktif: $("#fa-aktif") ? $("#fa-aktif").checked : true };
        return (sandi ? buatToken(id, sandi) : Promise.resolve("")).then(function (t) {
          if (t) data.t = t;
          return panggil("simpanAkun", { akun: data });
        }).then(function () { return "tersimpan"; });
      }, baru ? "Akun ditambahkan" : "Akun disimpan").then(function (r) { if (r === "tersimpan") dialogAkun(); });
    });
    var h = $("#fa-hapus");
    if (h) pasangHapus(h, "Yakin hapus akun? Klik lagi", function () { return panggil("hapusAkun", { id: a.id }).then(function () { toast("Akun dihapus", "check"); dialogAkun(); }); });
  }

  /* ---------- pengaturan & daftar berkas (admin) ---------- */
  function htmlStatusIndeks(nf) {
    return '<div class="status-baris">' +
      '<div class="status-kotak"><small>Terdaftar</small><b>' + angka(nf.jumlah) + "</b><span>berkas &amp; folder</span></div>" +
      '<div class="status-kotak"><small>Terakhir diperiksa</small><b>' + esc(sejakMs(nf.dicek)) + "</b><span>otomatis tiap 15 menit</span></div>" +
      '<div class="status-kotak"><small>Daftar ulang penuh</small><b>' + esc(sejakMs(nf.penuh)) + "</b><span>otomatis tiap malam</span></div>" +
      '<div class="status-kotak"><small>Jadwal otomatis</small><b>' + (nf.otomatis ? "Aktif" : "Mati") + "</b><span>" + (nf.otomatis ? "berjalan di Apps Script" : "jalankan fungsi pasang") + "</span></div></div>" +
      (nf.bangun ? '<p class="galat" style="background:var(--accent-soft);color:var(--warn)">Pendaftaran penuh sedang berjalan: ' + angka(nf.bangun.n) + " berkas sejauh ini.</p>" : "") +
      (nf.galat ? '<p class="galat">Galat terakhir: ' + esc(nf.galat) + "</p>" : "");
  }
  function dialogPengaturan() {
    var pg = S.pengaturan;
    bukaDialog('<form id="f-atur" novalidate>' + kepalaDlg("Pengaturan & daftar berkas", "Cakupan pencarian dan status pendaftaran berkas") +
      '<div class="dlg-isi"><p class="galat" hidden role="alert"></p><div id="atur-status">' + htmlStatusIndeks(S.info || {}) + "</div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px"><button class="tombol hantu kecil" type="button" id="atur-perbarui">' + ic("cycle") + 'Perbarui sekarang</button><button class="tombol hantu kecil" type="button" id="atur-ulang">' + ic("restore") + "Daftar ulang semua berkas</button></div>" +
      '<div class="isian"><label for="fp-kantor">Nama kantor</label><input id="fp-kantor" type="text" maxlength="120" value="' + esc(pg.namaKantor || "") + '"></div>' +
      '<label class="centang"><input type="checkbox" id="fp-bagi"' + (pg.sertakanDibagikan !== false ? " checked" : "") + "> <span><b>Ikutkan berkas yang dibagikan ke akun kantor</b><br>Berkas milik akun lain yang dibagikan ke Gmail kantor ikut dicari (tampil di bawah “Dibagikan ke akun ini”).</span></label>" +
      '<div class="isian"><label for="fp-abaikan">Folder yang tidak ikut dicari</label><textarea id="fp-abaikan" placeholder="Satu link folder Google Drive per baris">' + esc((pg.folderAbaikan || []).join("\n")) + '</textarea><span class="petunjuk">Folder ini dan seluruh isinya tidak akan muncul di PINTU, termasuk di pencarian isi dokumen. Cocok untuk folder kepegawaian atau data rahasia.</span></div>' +
      "</div>" + kakiDlg("", "Simpan pengaturan") + "</form>", true);
    var f = $("#f-atur");
    function tombolTugas(b, aksi) {
      b.addEventListener("click", function () {
        var label = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="putar"></span>Berjalan…';
        panggil(aksi).then(function (res) { S.info = res.info || S.info; $("#atur-status").innerHTML = htmlStatusIndeks(S.info); toast(res.pesan, "check"); return sinkronIndeks(); })
          .catch(function (err) { toast(err.message, "alert"); })
          .then(function () { b.disabled = false; b.innerHTML = label; });
      });
    }
    tombolTugas($("#atur-perbarui"), "perbarui");
    tombolTugas($("#atur-ulang"), "bangunUlang");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(f, function () {
        var abaikan = $("#fp-abaikan").value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
        abaikan.forEach(function (x) { if (!PC.idDrive(x)) throw new Error("Baris “" + x.slice(0, 50) + "” bukan link folder Google Drive."); });
        return panggil("simpanPengaturan", { pengaturan: { namaKantor: $("#fp-kantor").value, sertakanDibagikan: $("#fp-bagi").checked, folderAbaikan: abaikan } })
          .then(function (res) { terapkanData(res); return sinkronIndeks(); });
      }, "Pengaturan disimpan");
    });
  }

  /* ---------- riwayat & sampah (pengelola) ---------- */
  var tabRiwayat = "riwayat";
  function dialogRiwayat() {
    bukaDialog(kepalaDlg("Riwayat & sampah", "Siapa mengubah apa, dan kategori yang dihapus") + '<div class="dlg-isi" id="rw-isi"><p class="gerbang-muat"><span class="putar"></span>Memuat…</p></div>' +
      '<div class="dlg-kaki"><div></div><div class="dlg-kaki-kanan"><button class="tombol hantu" type="button" data-aksi="tutup">Tutup</button></div></div>', true);
    panggil("riwayat").then(function (res) {
      function isi() {
        var tab = '<div class="tab" role="tablist"><button type="button" role="tab" data-tab="riwayat" aria-selected="' + (tabRiwayat === "riwayat") + '">Riwayat (' + res.riwayat.length + ')</button><button type="button" role="tab" data-tab="sampah" aria-selected="' + (tabRiwayat === "sampah") + '">Sampah (' + res.sampah.length + ")</button></div>";
        var badan = tabRiwayat === "riwayat"
          ? (res.riwayat.length ? res.riwayat.map(function (r) { return '<div class="riwayat-baris"><time>' + esc(r.waktu) + "</time><div><b>" + esc(r.aksi) + "</b> · " + esc(r.oleh) + (r.keterangan ? "<br><span>" + esc(r.keterangan) + "</span>" : "") + "</div></div>"; }).join("") : '<p class="catatan-kecil">Belum ada riwayat.</p>')
          : (res.sampah.length ? res.sampah.map(function (s) { return '<div class="riwayat-baris"><time>' + esc(s.waktu) + "</time><div style=\"display:flex;justify-content:space-between;gap:10px;align-items:center\"><span><b>" + esc(s.judul) + "</b> · " + esc(s.jenis) + " · dihapus " + esc(s.oleh) + '</span><button class="tombol hantu kecil" type="button" data-pulihkan="' + esc(s.sid) + '">' + ic("restore") + "Pulihkan</button></div></div>"; }).join("") : '<p class="catatan-kecil">Sampah kosong. Kategori yang dihapus bisa dipulihkan selama 30 hari.</p>');
        $("#rw-isi").innerHTML = tab + badan;
      }
      isi();
      $("#rw-isi").addEventListener("click", function (e) {
        var t = e.target.closest("[data-tab]");
        if (t) { tabRiwayat = t.getAttribute("data-tab"); isi(); return; }
        var p = e.target.closest("[data-pulihkan]");
        if (p) { p.disabled = true; panggil("pulihkan", { sid: p.getAttribute("data-pulihkan") }).then(function (r) { terapkanData(r); toast("Dipulihkan", "check"); dialogRiwayat(); }).catch(function (err) { p.disabled = false; toast(err.message, "alert"); }); }
      });
    }).catch(function (err) { $("#rw-isi").innerHTML = '<p class="galat">' + esc(err.message) + "</p>"; });
  }

  /* ---------- pasang di HP ---------- */
  function dialogPasang() {
    var ua = navigator.userAgent || "", ios = /iphone|ipad|ipod/i.test(ua), android = /android/i.test(ua), dalamApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|; wv\)/i.test(ua);
    var ev = window.pintuPasang;
    if (ev && !dalamApp) { ev.prompt(); (ev.userChoice || Promise.resolve({})).then(function (r) { if (r && r.outcome === "accepted") toast("PINTU dipasang", "check"); window.pintuPasang = null; }); return; }
    var langkah = dalamApp ? "<p>Anda membuka PINTU dari dalam aplikasi lain (misalnya WhatsApp). Buka dulu di " + (android ? "<b>Chrome</b>: ketuk menu ⋮ → Buka di Chrome" : "<b>Safari</b>: ketuk ikon ⋯ atau kompas → Buka di Safari") + ", lalu pasang dari sana.</p>"
      : ios ? "<ol><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>"
        : android ? "<ol><li>Ketuk menu <b>⋮</b> di kanan atas Chrome.</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol>"
          : "<ol><li>Di Chrome atau Edge, klik ikon <b>Instal</b> di ujung kanan kolom alamat.</li><li>Untuk HP: buka alamat PINTU di Chrome (Android) atau Safari (iPhone).</li></ol>";
    bukaDialog(kepalaDlg("Pasang PINTU di HP", "Buka lebih cepat dari layar utama, seperti aplikasi") + '<div class="dlg-isi panduan-teks">' + langkah + "</div>" +
      '<div class="dlg-kaki"><div><button class="tombol hantu" type="button" data-aksi="salin" data-url="' + esc(location.origin + location.pathname) + '">' + ic("copy") + 'Salin alamat PINTU</button></div><div class="dlg-kaki-kanan"><button class="tombol" type="button" data-aksi="tutup">Mengerti</button></div></div>');
  }

  /* =================================================================
     KANAL BPS KUKAR
     ================================================================= */
  var kanalQ = "";
  function daftarKanal() { return (window.PINTU_KANAL || []).filter(function (g) { return g && g.tautan && g.tautan.length; }); }
  function kartuKanal(t) {
    return '<a class="kanal-kartu' + (t.utama ? " utama" : "") + '" href="' + esc(t.url) + '" target="_blank" rel="noopener" data-cari="' + esc(((t.nama || "") + " " + (t.ket || "")).toLowerCase()) + '">' +
      '<span class="kanal-ikon">' + ic(t.ikon || "link") + "</span>" +
      '<span class="kanal-teks"><b>' + esc(t.nama) + "</b>" + (t.ket ? "<small>" + esc(t.ket) + "</small>" : "") + "</span>" +
      '<span class="kanal-luar">' + ic("external") + "</span></a>";
  }
  /* =================================================================
     MAIN (#/main) — game pegawai, dimuat hanya saat halamannya dibuka
     ================================================================= */
  var gameJanji = null;
  function versiSitus() { var s = document.querySelector('script[src*="assets/js/app.js"]'), m = s && s.src.match(/[?&]v=([\w.-]+)/); return m ? m[1] : "1"; }
  function muatGame() {
    if (window.PINTU_GAME) return Promise.resolve();
    if (gameJanji) return gameJanji;
    gameJanji = new Promise(function (ok, gagal) {
      var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "assets/css/game.css?v=" + versiSitus();
      var s = document.createElement("script"); s.src = "assets/js/game/inti.js?v=" + versiSitus();
      var css = new Promise(function (selesai) { l.onload = l.onerror = selesai; });
      s.onload = s.onerror = function () { if (window.PINTU_GAME) return css.then(ok); gameJanji = null; s.remove(); l.remove(); gagal(new Error("Halaman game tidak bisa dimuat.")); };
      document.head.appendChild(l); document.head.appendChild(s);
    });
    return gameJanji;
  }
  function hostGame() {
    return { versi: versiSitus(), saya: { id: S.saya.id, nama: S.saya.nama, peran: S.saya.peran }, peranMin: peranMin, esc: esc, ic: ic, angka: angka, toast: toast, PC: PC,
      item: function () { return mesin.item; }, jalur: function (n) { return mesin.jalur(n); }, label: function (id) { return S.label[id] || null; },
      kategori: function () { return S.kategori; }, memuat: function () { return !!S.muatIndeks; }, segarkan: function () { return muatData(true); },
      /* nama pegawai untuk Adu Jurus: dari rekap perjadin dan daftar pengambil barang, hanya sesudah masuk */
      pegawai: function () {
        var ambil = function (aksi, simpan) { return simpan ? Promise.resolve(simpan) : panggil(aksi).catch(function () { return {}; }); };
        return Promise.all([ambil("pencairan", PJ.data), ambil("persediaan", PS.data), ambil("duelNama")]).then(function (r) { return ((r[0].pegawai || []).map(function (p) { return p.nama; })).concat(r[1].pegawai || [], r[2].pegawai || []); });
      },
      /* nama tambahan yang diatur admin (belum ada di rekap perjadin maupun daftar pengambil barang) */
      pegawaiTambahan: function () { return panggil("duelNama").then(function (r) { return r.pegawai || []; }); },
      simpanPegawaiTambahan: function (daftar) { return panggil("simpanPengaturan", { pengaturan: { pegawaiGame: daftar } }); },
      duel: function (aksi, d) { return /^duel(Buat|Masuk|Jawab|Cek)$/.test(aksi) ? panggil(aksi, d) : Promise.reject(new Error("Aksi tidak dikenal.")); },
      /* Virtual Office: tanda pengenal supaya tamu tahu lawan bicaranya benar pegawai */
      kotaTiket: function (k) { return panggil("kotaTiket", { k: k }); }, kotaPeriksa: function (l) { return panggil("kotaPeriksa", { d: l }); },
      layananCatat: function (d) { return panggil("layananCatat", d); },
      simpanLabel: function (d) { return panggil("simpanLabel", d).then(function (res) { terapkanData(res); return res; }); } };
  }
  /* halaman yang berkasnya dimuat saat dibuka: assets/js/<berkas>.js dan assets/css/<berkas>.css */
  var modulJanji = {};
  function muatModul(global, berkas) {
    if (window[global]) return Promise.resolve();
    if (modulJanji[berkas]) return modulJanji[berkas];
    modulJanji[berkas] = new Promise(function (ok, gagal) {
      var l = document.createElement("link"), s = document.createElement("script");
      l.rel = "stylesheet"; l.href = "assets/css/" + berkas + ".css?v=" + versiSitus(); s.src = "assets/js/" + berkas + ".js?v=" + versiSitus();
      var css = new Promise(function (selesai) { l.onload = l.onerror = selesai; });
      s.onload = s.onerror = function () { if (window[global]) return css.then(ok); delete modulJanji[berkas]; s.remove(); l.remove(); gagal(new Error("Halaman ini belum bisa dimuat.")); };
      document.head.appendChild(l); document.head.appendChild(s);
    });
    return modulJanji[berkas];
  }
  function hostModul() {
    return { panggil: panggil, esc: esc, ic: ic, $: $, $$: $$, angka: angka, toast: toast, salin: salin, peranMin: peranMin, get saya() { return S.saya; },
      bukaDialog: bukaDialog, tutupDialog: tutupDialog, kepalaDlg: kepalaDlg, kakiDlg: kakiDlg, galatForm: galatForm, BULAN: BULAN, BULAN_P: BULAN_P, versi: versiSitus(),
      evaluasi: function () { return window.PINTU_EVALUASI; } };
  }
  function renderModul(nama, global, berkas) {
    var v = $("#v-" + nama);
    if (!window[global] && !v.firstChild) v.innerHTML = '<div class="bungkus isi-halaman"><p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Memuat…</p></div>';
    muatModul(global, berkas).then(function () { if (rute.nama === nama && S.saya) window[global].tampil(v, hostModul(), rute.arg); })
      .catch(function (e) { v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><h3>' + esc(e.message) + '</h3><p>Periksa internet lalu coba lagi.</p><p><button class="tombol" type="button">Coba lagi</button></p></div></div>'; $("button", v).onclick = renderRute; });
  }
  function renderMain() {
    var v = $("#v-main"), id = rute.arg;
    if (!window.PINTU_GAME) v.innerHTML = '<div class="bungkus isi-halaman"><p class="gerbang-muat"><span class="putar"></span>Menyiapkan halaman game…</p></div>';
    muatGame().then(function () { if (rute.nama === "main" && S.saya) window.PINTU_GAME.tampil(v, rute.arg, hostGame()); })
      .catch(function (e) { v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><h3>' + esc(e.message) + '</h3><p>Periksa internet lalu coba lagi.</p><p><button class="tombol" type="button">Coba lagi</button></p></div></div>'; $("button", v).onclick = renderMain; });
  }

  /* =================================================================
     DLS FILEHOUSE (#/dls) — isi dari assets/js/dls.js
     ================================================================= */
  var dlsStatus = { id: "", baris: null, galat: "", q: "" }, dlsKatQ = "";
  function dlsLuar(url) { return hashInternal(url) ? "" : ' target="_blank" rel="noopener"'; }
  function dlsHref(url) { return esc(hashInternal(url) || url); }
  function dlsIdSheet(x) { var m = String(x || "").match(/\/d\/([\w-]{20,})/); return m ? m[1] : (/^[\w-]{20,}$/.test(String(x || "").trim()) ? String(x).trim() : ""); }
  function renderDls() {
    var D = window.PINTU_DLS || {}, P = D.publikasi || {}, v = $("#v-dls"), kelola = peranMin("pengelola");
    var belum = function (teks) { return '<span class="dls-belum">' + ic("clock") + esc(teks || "Belum diatur") + "</span>"; };
    var langkah = (P.langkah || []).map(function (l) {
      return '<article class="dls-langkah"><div class="dls-no">' + esc(l.no) + '</div><div class="dls-langkah-isi"><h3>' + esc(l.nama) + "</h3>" +
        '<p class="dls-lengkap">' + esc(l.lengkap || "") + "</p>" +
        '<p class="dls-batas">' + ic("calendar") + "<span>Paling lambat <b>" + esc(l.batas) + "</b></span></p>" +
        (l.ket ? '<p class="dls-ket">' + esc(l.ket) + "</p>" : "") +
        '<div class="dls-aksi">' +
        (l.submit ? '<a class="tombol" href="' + dlsHref(l.submit) + '"' + dlsLuar(l.submit) + ">" + ic("upload") + "Kirim " + esc(l.nama) + "</a>" : belum("Form kirim belum diatur")) +
        (l.template ? '<a class="tombol hantu" href="' + dlsHref(l.template) + '"' + dlsLuar(l.template) + ">" + ic("download") + "Template</a>" : "") +
        "</div></div></article>";
    }).join("");
    var bahan = (P.bahan || []).map(function (b) {
      var isi = function (tambah) { return '<span class="kat-ikon">' + ic(b.ikon || "folder") + '</span><span class="dls-bahan-teks"><b>' + esc(b.nama) + "</b><small>" + esc(b.ket || "") + "</small>" + (tambah || "") + "</span>"; };
      return b.url ? '<a class="dls-bahan" href="' + dlsHref(b.url) + '"' + dlsLuar(b.url) + ' title="' + esc(b.nama) + '">' + isi() + ic("external") + "</a>"
        : '<div class="dls-bahan kosong-link">' + isi(belum()) + "</div>";
    }).join("");
    var lain = (D.lainnya || []).map(function (b) {
      var isi = function (tambah) { return '<span class="kat-ikon">' + ic(b.ikon || "link") + '</span><span class="dls-bahan-teks"><b>' + esc(b.nama) + "</b><small>" + esc(b.ket || "") + "</small>" + (tambah || "") + "</span>"; };
      return b.url ? '<a class="dls-bahan" href="' + dlsHref(b.url) + '"' + dlsLuar(b.url) + ">" + isi() + ic(hashInternal(b.url) ? "right" : "external") + "</a>"
        : '<div class="dls-bahan kosong-link">' + isi(belum("Segera")) + "</div>";
    }).join("");
    var kode = esc(D.kode || "6403");
    v.innerHTML =
      '<section class="kepala-halaman dls-kepala" style="--c:#C27C0E"><div class="bungkus">' +
      '<p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span><a href="#/kategori">Kategori</a><span aria-hidden="true">/</span>DLS Filehouse</p>' +
      '<div class="judul-ikon"><span class="kat-ikon" style="--c:#C27C0E">' + ic("book") + '</span><div><h1>DLS Filehouse</h1><p class="kepala-sub" style="margin-top:2px">Diseminasi &amp; Layanan Statistik · ' + esc(D.satker || "") + "</p></div></div>" +
      '<p class="kepala-sub">' + esc(P.pengantar || "") + "</p>" +
      '<div class="kepala-aksi-hal dls-loncat">' +
      [["dls-kirim", "upload", "Kirim publikasi"], ["dls-status", "table", "Status publikasi"], ["dls-bahan", "folder", "Bahan penyusunan"], ["dls-katalog", "textsearch", "Nomor katalog"]].map(function (x) {
        return '<button class="tombol hantu" type="button" data-dls-ke="' + x[0] + '">' + ic(x[1]) + x[2] + "</button>";
      }).join("") + "</div></div></section>" +
      '<div class="bungkus isi-halaman">' +
      '<section id="dls-kirim"><div class="bagian-kepala"><h2>Kirim publikasi</h2><p class="muted">Tiga tahap, berurutan. Hitung mundur dari tanggal rilis.</p></div><div class="dls-alur">' + langkah + "</div></section>" +
      '<section id="dls-status"><div class="bagian-kepala"><h2>Status publikasi ARC</h2></div><div id="dls-status-isi"></div>' +
      (P.dashboard ? '<div class="dls-dasbor"><iframe src="' + esc(P.dashboard) + '" title="Dasbor publikasi ARC" loading="lazy" allowfullscreen></iframe></div>' : "") + "</section>" +
      '<section id="dls-bahan"><div class="bagian-kepala"><h2>Bahan penyusunan publikasi</h2></div><div class="dls-grid">' + bahan + "</div></section>" +
      '<section id="dls-katalog"><div class="bagian-kepala"><h2>Nomor katalog</h2></div>' +
      '<div class="dls-format">' +
      "<div><small>Publikasi kabupaten</small><b>XXXXXXX." + kode + "</b><span>contoh 1102001." + kode + "</span></div>" +
      "<div><small>Publikasi kecamatan</small><b>XXXXXXX." + kode + "<i>kkk</i></b><span>kkk = 3 digit kode kecamatan, contoh 1102001." + kode + "010</span></div>" +
      "<div><small>Nomor publikasi</small><b>" + kode + "0.<i>TT</i><i>nnn</i></b><span>TT = tahun, nnn = urutan; diberikan setelah SPRP diinput</span></div></div>" +
      '<div class="kotak-saring">' + ic("search") + '<label class="sr" for="dls-kat-q">Saring nomor katalog</label><input id="dls-kat-q" type="search" placeholder="Saring nomor atau judul…" value="' + esc(dlsKatQ) + '"></div>' +
      '<div id="dls-kat-tabel"></div>' +
      (P.katalogLengkap ? '<p class="dls-catatan">' + ic("info") + '<span>Contoh di atas diambil dari publikasi BPS Kukar yang sudah rilis. Daftar lengkap nomor katalog BPS ada di <a href="' + esc(P.katalogLengkap) + '" target="_blank" rel="noopener">DLS Filehouse BPS Kaltim</a> (kata sandi dari tim DLS Provinsi).</span></p>' : "") +
      "</section>" +
      (lain ? '<section><div class="bagian-kepala"><h2>Halaman DLS lainnya</h2></div><div class="dls-grid">' + lain + "</div></section>" : "") +
      (kelola ? '<p class="kanal-kaki">Isi halaman ini diatur di berkas <b>assets/js/dls.js</b>. Link yang masih kosong tampil sebagai <i>Belum diatur</i>.</p>' : "") +
      "</div>";
    $$("[data-dls-ke]", v).forEach(function (b) { b.addEventListener("click", function () { var el = document.getElementById(b.getAttribute("data-dls-ke")); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }); });
    $("#dls-kat-q").addEventListener("input", function (e) { dlsKatQ = e.target.value; tabelKatalogDls(); });
    tabelKatalogDls();
    muatStatusDls();
  }
  function tabelKatalogDls() {
    var P = (window.PINTU_DLS || {}).publikasi || {}, q = dlsKatQ.trim().toLowerCase();
    var baris = (P.katalog || []).filter(function (k) { return !q || (k.no + " " + k.judul).toLowerCase().indexOf(q) >= 0; });
    $("#dls-kat-tabel").innerHTML = baris.length
      ? '<div class="tabel-gulir"><table class="tabel dls-kat"><thead><tr><th>Nomor katalog</th><th>Judul publikasi</th></tr></thead><tbody>' +
        baris.map(function (k) { return "<tr><td><code>" + esc(k.no) + "</code></td><td>" + esc(k.judul) + "</td></tr>"; }).join("") + "</tbody></table></div>"
      : '<p class="muted">Tidak ada nomor katalog yang cocok.</p>';
  }
  /* Status ARC dari Google Sheet publik, lewat gviz (JSONP) supaya tidak terbentur CORS */
  function muatStatusDls() {
    var P = (window.PINTU_DLS || {}).publikasi || {}, id = dlsIdSheet(P.statusSheet), el = $("#dls-status-isi");
    if (!el) return;
    if (!id) {
      el.innerHTML = '<div class="kosong"><p>Daftar status publikasi ARC BPS Kukar akan tampil di sini.</p>' +
        (peranMin("pengelola") ? '<p class="muted">Tempel link Google Sheet status publikasi di kolom <b>statusSheet</b> pada assets/js/dls.js. Sheet perlu dibagikan “Siapa saja yang memiliki link”.</p>' : "") + "</div>";
      return;
    }
    if (dlsStatus.id === id && dlsStatus.baris) { gambarStatusDls(); return; }
    el.innerHTML = '<p class="gerbang-muat"><span class="putar"></span>Memuat status publikasi…</p>';
    var nama = "__dlsStatus" + Date.now(), s = document.createElement("script"), selesai = false;
    window[nama] = function (r) {
      selesai = true; delete window[nama]; s.remove();
      try {
        var kol = r.table.cols.map(function (c) { return c.label || c.id; });
        var isi = r.table.rows.map(function (row) { return row.c.map(function (c) { return c ? (c.f != null ? c.f : c.v) : ""; }); });
        if (!kol.some(function (x) { return x; }) && isi.length) kol = isi.shift().map(String);
        dlsStatus = { id: id, kolom: kol, baris: isi, q: dlsStatus.q || "" };
      } catch (e) { dlsStatus = { id: id, baris: null, galat: "Format sheet tidak terbaca." }; }
      gambarStatusDls();
    };
    s.src = "https://docs.google.com/spreadsheets/d/" + id + "/gviz/tq?tqx=out:json;responseHandler:" + nama;
    s.onerror = function () { if (!selesai) { dlsStatus = { id: id, baris: null, galat: "Sheet tidak bisa dibuka. Pastikan dibagikan “Siapa saja yang memiliki link”." }; gambarStatusDls(); } };
    document.head.appendChild(s);
    setTimeout(function () { if (!selesai) s.onerror(); }, 15000);
  }
  function gambarStatusDls() {
    var el = $("#dls-status-isi"); if (!el) return;
    if (!dlsStatus.baris) { el.innerHTML = '<div class="kosong"><p>' + esc(dlsStatus.galat || "Status belum bisa dimuat.") + "</p></div>"; return; }
    var q = (dlsStatus.q || "").toLowerCase(), kol = dlsStatus.kolom;
    var iStatus = kol.findIndex(function (k) { return /^status$/i.test(String(k).trim()); });
    var semua = dlsStatus.baris.filter(function (r) { return r.join("").trim(); });
    /* kolom yang masih kosong di semua baris disembunyikan; muncul sendiri begitu diisi */
    var pakai = kol.map(function (k, i) { return i === iStatus || (String(k || "").trim() && semua.some(function (r) { return r[i] != null && String(r[i]).trim(); })); });
    var jenis = kol.map(function (k) { k = String(k || ""); return /judul/i.test(k) ? "dls-judul" : /catatan|keterangan/i.test(k) ? "dls-panjang" : /^no\.?$/i.test(k.trim()) ? "dls-no-kol" : "dls-pendek"; });
    var baris = semua.filter(function (r) { return !q || r.join(" ").toLowerCase().indexOf(q) >= 0; });
    var nKol = pakai.filter(Boolean).length;
    el.innerHTML = '<div class="kotak-saring">' + ic("search") + '<label class="sr" for="dls-st-q">Saring status publikasi</label><input id="dls-st-q" type="search" placeholder="Saring judul, tim, atau status…" value="' + esc(dlsStatus.q || "") + '"></div>' +
      '<div class="tabel-gulir"><table class="tabel dls-st"><thead><tr>' + kol.map(function (k, i) { return pakai[i] ? '<th class="' + jenis[i] + '">' + esc(k) + "</th>" : ""; }).join("") + "</tr></thead><tbody>" +
      (baris.length ? baris.map(function (r) {
        return "<tr>" + kol.map(function (k, i) {
          if (!pakai[i]) return "";
          var t = r[i] == null ? "" : String(r[i]);
          if (i === iStatus && t) return '<td class="dls-pendek"><span class="dls-st-label ' + (/rilis/i.test(t) && !/menunggu|belum|siap/i.test(t) ? "ok" : /menunggu|revisi|belum|siap|draft|sprp/i.test(t) ? "tunggu" : "") + '">' + esc(t) + "</span></td>";
          return '<td class="' + jenis[i] + '">' + esc(t) + "</td>";
        }).join("") + "</tr>";
      }).join("") : '<tr><td colspan="' + nKol + '" class="muted">Tidak ada yang cocok.</td></tr>') + "</tbody></table></div>" +
      (peranMin("pengelola") ? '<p class="dls-catatan">' + ic("info") + '<span>Tim DLS memperbarui status langsung di <a href="https://docs.google.com/spreadsheets/d/' + esc(dlsStatus.id) + '/edit" target="_blank" rel="noopener">Google Sheet status publikasi</a>. Perubahan tampil setelah halaman dimuat ulang.</span></p>' : "");
    var inp = $("#dls-st-q");
    inp.addEventListener("input", function () { dlsStatus.q = inp.value; var pos = inp.selectionStart; gambarStatusDls(); var b = $("#dls-st-q"); b.focus(); b.setSelectionRange(pos, pos); });
  }

  function renderKanal() {
    var v = $("#v-kanal"), grup = daftarKanal();
    var jumlah = grup.reduce(function (a, g) { return a + g.tautan.length; }, 0);
    v.innerHTML =
      '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>Kanal</p>' +
      "<h1>Kanal BPS Kukar</h1><p class=\"kepala-sub\">" + angka(jumlah) + " pintu ke layanan, aplikasi, dan berkas kantor. Semuanya terbuka di tab baru, jadi pencarian Anda di PINTU tidak hilang.</p></div></section>" +
      '<div class="bungkus isi-halaman">' +
      '<div class="kotak-saring kanal-saring">' + ic("search") + '<input id="kanal-q" type="search" placeholder="Saring kanal, misalnya cuti atau harga" value="' + esc(kanalQ) + '" aria-label="Saring kanal"></div>' +
      grup.map(function (g) {
        return '<section class="kanal-grup' + (g.arsip ? " arsip" : "") + '"><h2>' + esc(g.nama) + "</h2>" + (g.ket ? "<p>" + esc(g.ket) + "</p>" : "") +
          '<div class="kanal-grid">' + g.tautan.map(kartuKanal).join("") + "</div></section>";
      }).join("") +
      '<p class="kanal-kaki">Mau menambah atau mengubah kanal? Sunting berkas <b>assets/js/kanal.js</b> di repositori GitHub, lalu tunggu satu menit.</p></div>';
    saringKanal();
  }
  function saringKanal() {
    var q = kanalQ.trim().toLowerCase();
    $$("#v-kanal .kanal-grup").forEach(function (sec) {
      var ada = 0;
      $$(".kanal-kartu", sec).forEach(function (a) {
        var cocok = !q || a.getAttribute("data-cari").indexOf(q) > -1;
        a.hidden = !cocok;
        if (cocok) ada++;
      });
      sec.hidden = !ada;
    });
  }

  /* =================================================================
     SURAT TUGAS — folder bulanan
     ================================================================= */
  var ST = { data: null, muat: false, galat: "" };
  function stUrl(id) { return "https://drive.google.com/drive/folders/" + id; }
  function stIdDari(url) { var m = /\/folders\/([\w-]{15,})/.exec(String(url || "")); return m ? m[1] : ""; }
  function stTanggal(tgl) { var t = String(tgl).split("-"); return (+t[2]) + " " + BULAN[+t[1] - 1]; }
  function stGrup() {
    var peta = {};
    (window.PINTU_SURAT_LAMA || []).forEach(function (x) {
      var kunci = String(x.tgl || "").slice(0, 7), id = stIdDari(x.url), a;
      if (kunci.length !== 7 || !id) return;
      a = peta[kunci];
      if (!a) peta[kunci] = a = { id: id, tgl: x.tgl, ket: x.ket || "", jml: 0 };
      else if (x.tgl > a.tgl) { a.id = id; a.tgl = x.tgl; a.ket = x.ket || ""; }
      a.jml++;
    });
    return peta;
  }
  function stMuat(lanjut) {
    if (ST.muat) return;
    ST.muat = true; ST.galat = "";
    panggil("suratTugas", {}).then(function (res) { ST.muat = false; ST.data = res; lanjut(); },
      function (err) {
        ST.muat = false;
        ST.galat = (err && err.message) || "Gagal memuat surat tugas.";
        if (/Aksi tidak dikenal/i.test(ST.galat)) ST.galat = "Apps Script masih versi lama. Admin perlu menempel Kode.gs terbaru lalu Terapkan → Kelola deployment → Versi baru.";
        lanjut();
      });
  }
  function stJumlah(id) {
    var n = mesin.idKeNomor[id];
    if (!n) return -1;
    return mesin.isiFolder(n).length;
  }
  function stOto(th, bl) { var o = (ST.data.otomatis || {})[String(th)]; return o ? o[String(bl)] || null : null; }
  function stIsiOto(o) {
    if (o.jmlFolder == null) return "folder dari TU";
    if (o.jmlFolder) return angka(o.jmlFolder) + " kegiatan" + (o.jmlBerkas ? " · " + angka(o.jmlBerkas) + " berkas" : "");
    return o.jmlBerkas ? angka(o.jmlBerkas) + " berkas" : "masih kosong";
  }
  function stWaktu(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/.exec(String(t || ""));
    return m ? (+m[3]) + " " + BULAN[+m[2] - 1].slice(0, 3) + " " + m[4] : "";
  }
  function stKartuBulan(th, bl, id, kini, g) {
    var nama = ST.data.bulan[bl - 1], kunci = th + "-" + ("0" + bl).slice(-2);
    var ini = kunci === kini, jml = id ? stJumlah(id) : -1, oto = stOto(th, bl);
    if (oto) {
      return '<div class="st-bulan oto' + (ini ? " kini" : "") + '">' +
        '<a class="st-buka" href="' + esc(stUrl(oto.id)) + '" target="_blank" rel="noopener" title="Folder ' + esc(oto.nama) + ' di folder Surat Tugas TU"><span class="st-nama">' + esc(nama) + (ini ? ' <span class="pil baik">bulan ini</span>' : "") + "</span>" +
        '<span class="st-ket">' + esc(stIsiOto(oto)) + "</span></a>" +
        '<div class="st-aksi"><button class="ikon-kecil" type="button" data-aksi="salin" data-url="' + esc(stUrl(oto.id)) + '" title="Salin link ' + esc(nama) + '" aria-label="Salin link ' + esc(nama) + '">' + ic("copy") + "</button></div></div>";
    }
    if (!id && g) {
      return '<div class="st-bulan grup' + (ini ? " kini" : "") + '">' +
        '<a class="st-buka" href="' + esc(stUrl(g.id)) + '" target="_blank" rel="noopener" title="' + esc(g.ket) + '"><span class="st-nama">' + esc(nama) + ' <span class="pil">grup WA</span></span>' +
        '<span class="st-ket">' + (g.jml > 1 ? g.jml + " tautan, terakhir " + esc(stTanggal(g.tgl)) : "dibagikan " + esc(stTanggal(g.tgl))) + "</span></a>" +
        '<div class="st-aksi"><button class="ikon-kecil" type="button" data-aksi="salin" data-url="' + esc(stUrl(g.id)) + '" title="Salin link ' + esc(nama) + '" aria-label="Salin link ' + esc(nama) + '">' + ic("copy") + "</button>" +
        (peranMin("pengelola") ? '<button class="ikon-kecil" type="button" data-aksi="st-atur" data-th="' + th + '" data-bl="' + bl + '" title="Ganti folder" aria-label="Ganti folder ' + esc(nama) + '">' + ic("pencil") + "</button>" : "") + "</div></div>";
    }
    if (!id) {
      return '<div class="st-bulan kosong' + (ini ? " kini" : "") + '"><span class="st-nama">' + esc(nama) + "</span>" +
        '<span class="st-ket">belum ada folder</span>' +
        (peranMin("pengelola") && !ST.data.sumber ? '<button class="tombol hantu kecil" type="button" data-aksi="st-atur" data-th="' + th + '" data-bl="' + bl + '">Atur</button>' : "") + "</div>";
    }
    return '<div class="st-bulan' + (ini ? " kini" : "") + '">' +
      '<a class="st-buka" href="' + esc(stUrl(id)) + '" target="_blank" rel="noopener"><span class="st-nama">' + esc(nama) + (ini ? ' <span class="pil baik">bulan ini</span>' : "") + "</span>" +
      '<span class="st-ket">' + (jml < 0 ? "folder siap" : jml ? angka(jml) + " berkas" : "belum ada berkas") + "</span></a>" +
      '<div class="st-aksi"><button class="ikon-kecil" type="button" data-aksi="salin" data-url="' + esc(stUrl(id)) + '" title="Salin link ' + esc(nama) + '" aria-label="Salin link ' + esc(nama) + '">' + ic("copy") + "</button>" +
      (peranMin("pengelola") ? '<button class="ikon-kecil" type="button" data-aksi="st-atur" data-th="' + th + '" data-bl="' + bl + '" title="Ganti folder" aria-label="Ganti folder ' + esc(nama) + '">' + ic("pencil") + "</button>" : "") + "</div></div>";
  }
  function stKepala(tab) {
    var nBelum = PJ.data ? pjSemuaBelum().length : -1;
    return '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>' +
      (tab === "pencairan" ? '<a href="#/surat">Surat Tugas</a><span aria-hidden="true">/</span>Pencairan perjalanan' : "Surat Tugas") + "</p>" +
      "<h1>Surat Tugas</h1><p class=\"kepala-sub\">" + (tab === "pencairan"
        ? "Perjalanan dinas yang belum cair, per pegawai. Bahan untuk mengingatkan supaya SPJ segera diajukan, karena berkaitan dengan penyerapan anggaran."
        : "Sejak 2026 surat tugas dan SPD tidak dicetak Tata Usaha. Berkasnya diunggah ke folder bulan berjalan di bawah ini, lalu dicetak sendiri oleh pegawai.") + "</p>" +
      '<nav class="st-tab" aria-label="Bagian surat tugas">' +
      '<a href="#/surat"' + (tab !== "pencairan" ? ' class="aktif" aria-current="page"' : "") + ">" + ic("folder") + "Folder bulanan</a>" +
      '<a href="#/surat/pencairan"' + (tab === "pencairan" ? ' class="aktif" aria-current="page"' : "") + ">" + ic("wallet") + "Pencairan perjalanan" +
      (nBelum > 0 ? ' <span class="st-tab-jml" title="Perjalanan belum cair">' + angka(nBelum) + "</span>" : "") + "</a></nav></div></section>";
  }
  function renderSuratTugas() {
    if (rute.arg === "pencairan") { renderPencairan(); return; }
    var v = $("#v-surat");
    if (!PJ.data && !PJ.muat && !PJ.galat) pjMuat(function () { var t = $("#v-surat .st-tab"); if (t && rute.nama === "surat" && rute.arg !== "pencairan") renderSuratTugas(); });
    if (!ST.data) {
      if (ST.galat) v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><p>' + esc(ST.galat) + '</p><p><button class="tombol" type="button" data-aksi="st-ulang">Coba lagi</button></p></div></div>';
      else { v.innerHTML = '<div class="bungkus isi-halaman"><p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Memuat surat tugas…</p></div>'; stMuat(renderSuratTugas); }
      return;
    }
    var d = ST.data, kini = d.kini, thKini = kini.slice(0, 4), blKini = +kini.slice(5, 7);
    var grup = stGrup(), gKini = grup[kini], sumber = d.sumber || null, otoKini = stOto(thKini, blKini);
    var idKini = (d.tahun[thKini] || {})[String(blKini)] || "", dariGrup = false;
    if (!idKini && gKini) { idKini = gKini.id; dariGrup = true; }
    var jmlKini = idKini && !dariGrup ? stJumlah(idKini) : -1;
    var lama = (window.PINTU_SURAT_LAMA || []).slice().sort(function (a, b) { return b.tgl.localeCompare(a.tgl); });
    var belum = 0;
    d.daftarTahun.forEach(function (th) { for (var i = 1; i <= 12; i++) if (!((d.tahun[String(th)] || {})[String(i)]) && !stOto(th, i)) belum++; });
    /* folder bulan TU terakhir yang ada (untuk jeda sebelum folder bulan baru dibuat) */
    var otoAkhir = null;
    d.daftarTahun.forEach(function (th) { for (var i = 1; i <= 12; i++) { var o = stOto(th, i); if (o && (th + "-" + ("0" + i).slice(-2)) <= kini) otoAkhir = { o: o, th: th, bl: i }; } });
    var urlSumber = sumber ? stUrl(sumber.id) : "";
    var kotakKini;
    if (otoKini) {
      kotakKini = '<section class="st-kini"><div class="st-kini-teks"><span class="st-label">Bulan berjalan</span><h2>' + esc(d.bulan[blKini - 1]) + " " + esc(thKini) + "</h2>" +
        "<p>" + (otoKini.jmlFolder ? "<b>" + angka(otoKini.jmlFolder) + "</b> folder kegiatan di dalamnya." : otoKini.jmlBerkas ? "<b>" + angka(otoKini.jmlBerkas) + "</b> berkas di dalamnya." : "Folder sudah dibuat TU, isinya belum ada.") +
        " Diperbarui otomatis dari folder Surat Tugas TU.</p>" +
        (otoKini.terbaru && otoKini.terbaru.length
          ? '<ul class="st-terbaru" aria-label="Folder kegiatan terbaru">' + otoKini.terbaru.slice(0, 8).map(function (x) {
              return '<li><a href="' + esc(stUrl(x.id)) + '" target="_blank" rel="noopener">' + ic("folder") + "<span>" + esc(x.nama) + "</span></a></li>";
            }).join("") + "</ul>"
          : "") + "</div>" +
        '<div class="st-kini-aksi"><a class="tombol" href="' + esc(stUrl(otoKini.id)) + '" target="_blank" rel="noopener">' + ic("folder") + "Buka folder bulan ini</a>" +
        '<button class="tombol hantu" type="button" data-aksi="salin" data-url="' + esc(stUrl(otoKini.id)) + '">' + ic("copy") + "Salin link</button></div></section>";
    } else if (sumber && !idKini) {
      kotakKini = '<section class="st-kini"><div class="st-kini-teks"><span class="st-label">Bulan berjalan</span><h2>' + esc(d.bulan[blKini - 1]) + " " + esc(thKini) + "</h2>" +
        "<p>" + (sumber.galat
          ? "Daftar folder dari TU sedang tidak bisa dibaca. Folder Surat Tugas tetap bisa dibuka langsung."
          : "TU belum membuat folder <b>" + esc(d.bulan[blKini - 1]) + "</b> di folder Surat Tugas. Begitu dibuat, folder itu muncul di sini dengan sendirinya.") + "</p></div>" +
        '<div class="st-kini-aksi">' +
        (otoAkhir ? '<a class="tombol" href="' + esc(stUrl(otoAkhir.o.id)) + '" target="_blank" rel="noopener">' + ic("folder") + "Buka folder " + esc(d.bulan[otoAkhir.bl - 1]) + "</a>" : "") +
        '<a class="tombol hantu" href="' + esc(urlSumber) + '" target="_blank" rel="noopener">' + ic("folder") + "Buka folder Surat Tugas</a></div></section>";
    } else if (idKini) {
      kotakKini = '<section class="st-kini"><div class="st-kini-teks"><span class="st-label">Bulan berjalan</span><h2>' + esc(d.bulan[blKini - 1]) + " " + esc(thKini) + "</h2>" +
          "<p>" + (dariGrup
            ? "Tautan dari grup WhatsApp, dibagikan " + esc(stTanggal(gKini.tgl)) + "." + (peranMin("pengelola") ? " Folder bulanan PINTU untuk bulan ini belum dibuat." : "")
            : jmlKini < 0 ? "Folder siap. Daftar isinya muncul di PINTU setelah pembaruan berikutnya." : jmlKini ? "<b>" + angka(jmlKini) + "</b> berkas di dalamnya." : "Belum ada berkas bulan ini.") + "</p></div>" +
          '<div class="st-kini-aksi"><a class="tombol" href="' + esc(stUrl(idKini)) + '" target="_blank" rel="noopener">' + ic("folder") + "Buka folder bulan ini</a>" +
          '<button class="tombol hantu" type="button" data-aksi="salin" data-url="' + esc(stUrl(idKini)) + '">' + ic("copy") + "Salin link untuk TU</button></div></section>";
    } else {
      kotakKini = '<section class="kosong"><p><b>Folder bulan ini belum ada.</b></p><p>' +
          (peranMin("pengelola") ? "Klik tombol di bawah untuk membuat folder bulanan 2026 dan 2027 sekaligus, atau tempel link folder induk Surat Tugas milik TU." : "Hubungi admin untuk menyiapkan foldernya.") + "</p>" +
          (peranMin("pengelola") ? '<p class="kosong-aksi"><button class="tombol" type="button" data-aksi="st-siapkan">Siapkan folder 2026 &amp; 2027</button> <button class="tombol hantu" type="button" data-aksi="st-sumber">Pakai folder induk TU</button></p>' : "") + "</section>";
    }
    var panelSumber = sumber
      ? '<p class="st-catatan st-sumber">' + ic(sumber.galat ? "alert" : "cycle") + "<span>" +
          (sumber.galat && peranMin("pengelola")
            ? esc(sumber.galat)
            : 'Daftar bulan diperbarui otomatis dari folder <a href="' + esc(urlSumber) + '" target="_blank" rel="noopener">' + esc(sumber.nama || "Surat Tugas") + "</a> milik TU" + (sumber.diperiksa ? " · diperiksa " + esc(stWaktu(sumber.diperiksa)) : "") + ".") +
          "</span>" +
          (peranMin("pengelola")
            ? '<span class="st-sumber-aksi"><button class="tombol hantu kecil" type="button" data-aksi="st-periksa">' + ic("cycle") + "Periksa sekarang</button>" +
              '<button class="tombol hantu kecil" type="button" data-aksi="st-sumber">' + ic("pencil") + "Ganti folder induk</button></span>"
            : "") + "</p>"
      : "";

    var nPj = PJ.data ? pjSemuaBelum().length : 0;
    v.innerHTML = stKepala("folder") +
      '<div class="bungkus isi-halaman">' +
      kotakKini + panelSumber +
      (nPj ? '<a class="pj-ajak" href="#/surat/pencairan">' + ic("wallet") + "<span><b>" + angka(nPj) + " perjalanan dinas belum cair</b>" +
        "<small>Lihat per pegawai, berapa lama, nomor FP, dan folder surat tugasnya.</small></span>" + ic("arrowR") + "</a>" : "") +
      (peranMin("pengelola") && !sumber && idKini && belum
        ? '<p class="st-catatan">' + belum + " bulan belum punya folder. " +
          '<button class="tombol hantu kecil" type="button" data-aksi="st-siapkan">Lengkapi sekarang</button></p>'
        : "") +
      d.daftarTahun.map(function (th) {
        var peta = d.tahun[String(th)] || {}, isi = "";
        for (var i = 1; i <= 12; i++) isi += stKartuBulan(String(th), i, peta[String(i)] || "", kini, grup[String(th) + "-" + ("0" + i).slice(-2)]);
        return '<section class="st-tahun"><h2>' + th + "</h2><div class=\"st-grid\">" + isi + "</div></section>";
      }).join("") +
      (lama.length
        ? '<section class="st-arsip"><h2>Arsip tautan lama</h2><p class="st-arsip-ket">Semua folder yang pernah dibagikan di grup WhatsApp sepanjang 2026.' +
          (Object.keys(grup).some(function (k) { return !stOto(k.slice(0, 4), +k.slice(5, 7)) && !((d.tahun[k.slice(0, 4)] || {})[String(+k.slice(5, 7))]); })
            ? " Yang terakhir dipakai pada tiap bulan juga sudah dipasang di kartu bulan di atas, ditandai <b>grup WA</b>." : "") +
          '</p><ul class="st-arsip-daftar">' +
          lama.map(function (x) {
            var t = x.tgl.split("-");
            return "<li><a href=\"" + esc(x.url) + '" target="_blank" rel="noopener">' + ic("folder") + "<span><b>" + esc(x.ket) + "</b><small>dibagikan " + (+t[2]) + " " + BULAN[+t[1] - 1] + " " + t[0] + "</small></span></a></li>";
          }).join("") + "</ul></section>"
        : "") +
      '<p class="st-catatan">' + (sumber
        ? "Folder surat tugas milik TU di Google Drive. Siapa yang boleh membukanya diatur di Google Drive oleh pemilik folder, bukan dari PINTU."
        : "Folder ini milik Google Drive akun kantor. Pengaturan siapa yang boleh membukanya diatur di Google Drive, bukan dari PINTU.") + "</p></div>";
  }
  function stSiapkan(tombol) {
    var label = tombol.textContent;
    tombol.disabled = true; tombol.textContent = "Menyiapkan…";
    panggil("suratTugasSiapkan", {}).then(function (res) {
      ST.data = res.data; renderRute();
      toast(res.dibuat ? res.dibuat + " folder bulanan dibuat" : "Folder bulanan sudah lengkap", "check");
    }, function (err) {
      tombol.disabled = false; tombol.textContent = label;
      toast(err.message, "alert");
    });
  }
  /* =================================================================
     PENCAIRAN PERJALANAN DINAS
     Sumber: rekap perjadin dari TU (dibaca backend). Realisasi kosong/0 = belum cair.
     ================================================================= */
  var PJ = { data: null, muat: false, galat: "", q: "", urut: "banyak", semua: false, bulan: "", buka: {} };
  function pjMuat(lanjut, segar) {
    if (PJ.muat) return;
    PJ.muat = true; PJ.galat = "";
    panggil("pencairan", segar ? { segar: true } : {}).then(function (res) { PJ.muat = false; PJ.data = pjBerjalan(res); lanjut(); },
      function (err) {
        PJ.muat = false;
        PJ.galat = (err && err.message) || "Gagal memuat rekap perjalanan dinas.";
        if (/Aksi tidak dikenal/i.test(PJ.galat)) PJ.galat = "Apps Script masih versi lama. Admin perlu menempel Kode.gs terbaru lalu Terapkan → Kelola deployment → Versi baru.";
        lanjut();
      });
  }
  /* Tahun anggaran yang sudah lewat tidak bisa dicairkan lagi, jadi perjalanannya tidak ditagih. Rekapnya sendiri tetap utuh di Drive TU. */
  function pjBerjalan(d) {
    if (!d || !d.pegawai) return d;
    var s = d.sumber || {}, th = +String(d.kini || "").slice(0, 4) || new Date().getFullYear(), sisa = 0;
    var nama = /(?:^|\D)(20\d\d)(?!\d)/.exec(s.nama || ""), thBerkas = nama ? +nama[1] : +String(s.diubah || "").slice(0, 4) || th;
    d.tutup = 0;
    d.pegawai.forEach(function (p) {
      var buka = p.belum.filter(function (x) { return (+String(x.selesai || x.mulai || "").slice(0, 4) || thBerkas) >= th; }), n = p.belum.length - buka.length;
      d.tutup += n; p.total -= n; p.belum = buka; sisa += buka.length;
    });
    d.tahunTutup = !sisa && thBerkas < th ? thBerkas : 0;
    return d;
  }
  function pjSemuaBelum() { var a = []; ((PJ.data && PJ.data.pegawai) || []).forEach(function (p) { a = a.concat(p.belum); }); return a; }
  function pjTgl(ymd) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function pjHari(ymd) {
    var d = pjTgl(ymd); if (!d) return null;
    var kini = new Date(); kini.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((kini - d) / 86400000));
  }
  function pjTglTeks(ymd) { var d = pjTgl(ymd); return d ? d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear() : "—"; }
  function pjRentang(x) {
    var a = pjTgl(x.mulai), b = pjTgl(x.selesai);
    if (!a) return "—";
    if (!b || +a === +b) return pjTglTeks(x.mulai);
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return a.getDate() + "–" + pjTglTeks(x.selesai);
    return pjTglTeks(x.mulai) + " – " + pjTglTeks(x.selesai);
  }
  function pjBulanTeks(ym) { var m = /^(\d{4})-(\d{2})/.exec(ym || ""); return m ? ST_BULAN_PANJANG[+m[2] - 1] + " " + m[1] : ""; }
  var ST_BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  function pjTingkat(h) { return h == null ? "jalan" : h > 60 ? "lewat" : h > 30 ? "dekat" : "jalan"; }
  function pjNamaSaya(p) {
    if (!S.saya || !S.saya.nama) return false;
    var a = String(S.saya.nama).split(",")[0].toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    var b = String(p.nama).toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    /* nama yang sama persis, atau salah satunya lebih pendek asal minimal dua kata: "Budi" saja tidak cukup */
    var pendek = a.length < b.length ? a : b, panjang = a.length < b.length ? b : a;
    return a.length > 3 && (a === b || pendek.indexOf(" ") > 0 && panjang.indexOf(pendek + " ") === 0);
  }
  /* baris yang tampil untuk satu pegawai, sesuai saringan bulan + kata kunci */
  function pjBaris(p) {
    var q = PJ.q.toLowerCase().trim(), namaKena = q && p.nama.toLowerCase().indexOf(q) > -1;
    return p.belum.filter(function (x) {
      if (PJ.bulan && (x.mulai || "").slice(0, 7) !== PJ.bulan) return false;
      if (!q || namaKena) return true;
      return (x.ket + " " + x.fp + " " + x.status + " " + (x.folder || []).map(function (f) { return f.nama; }).join(" ")).toLowerCase().indexOf(q) > -1;
    });
  }
  function pjTertua(baris) { var t = null; baris.forEach(function (x) { var h = pjHari(x.selesai || x.mulai); if (h != null && (t == null || h > t)) t = h; }); return t; }
  function pjFolderHtml(x) {
    if (x.folder && x.folder.length) {
      return x.folder.map(function (f, i) {
        return '<a class="pj-folder" href="' + esc(stUrl(f.id)) + '" target="_blank" rel="noopener" title="Perkiraan folder surat tugas dari nama kegiatan dan bulan">' + ic("folder") + "<span>" + esc(f.nama) + "</span></a>";
      }).join("") + '<small class="pj-kira" title="Nomor surat tugas tidak ada di rekap; folder ditebak dari nama kegiatan dan bulan perjalanan">perkiraan</small>';
    }
    if (x.folderBulan) return '<a class="pj-folder" href="' + esc(stUrl(x.folderBulan)) + '" target="_blank" rel="noopener">' + ic("folder") + "<span>Folder " + esc(pjBulanTeks(x.mulai)) + "</span></a>";
    return '<span class="muted">' + esc(pjBulanTeks(x.mulai) || "—") + "</span>";
  }
  function pjTabel(baris) {
    return '<div class="tabel-gulir"><table class="tabel pj-tabel"><thead><tr><th>Tanggal perjalanan</th><th>Kegiatan</th><th>Nomor FP</th><th>Status SPJ</th><th class="ka">Belum cair</th><th>Surat tugas</th></tr></thead><tbody>' +
      baris.map(function (x) {
        var h = pjHari(x.selesai || x.mulai), tk = pjTingkat(h);
        return '<tr class="pj-' + tk + '"><td class="pj-tgl">' + esc(pjRentang(x)) + '</td><td class="pj-keg">' + esc(x.ket) + (x.tipe ? "<small>" + esc(x.tipe) + "</small>" : "") + "</td>" +
          '<td class="pj-fp"><button class="pj-fp-salin" type="button" data-aksi="pj-salin-fp" data-fp="' + esc(x.fp) + '" title="Salin nomor FP">' + esc(x.fp) + "</button></td>" +
          '<td class="pj-status"><span class="pil' + (/belum/i.test(x.status) ? " st-dekat" : "") + '">' + esc(x.status) + "</span></td>" +
          '<td class="ka pj-lama"><span class="pil st-' + tk + '">' + (h == null ? "—" : angka(h) + " hari") + "</span></td>" +
          '<td class="pj-st">' + pjFolderHtml(x) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function pjItem(p, buka) {
    var baris = pjBaris(p), tua = pjTertua(baris), tk = pjTingkat(tua), persenCair = p.total ? Math.round(p.cair / p.total * 100) : 0;
    if (!baris.length) {
      return '<div class="pj-item kosong"><span class="pj-nama"><b>' + esc(p.nama) + "</b><small>" + angka(p.total) + " perjalanan · semua sudah cair</small></span>" +
        '<span class="pil baik">' + ic("check") + "beres</span></div>";
    }
    return '<details class="pj-item pj-' + tk + (pjNamaSaya(p) ? " saya" : "") + '" data-tab="' + esc(p.tab) + '"' + (buka ? " open" : "") + ">" +
      "<summary>" +
      '<span class="pj-nama"><b>' + esc(p.nama) + (pjNamaSaya(p) ? ' <span class="pil baik">Anda</span>' : "") + "</b>" +
      "<small>" + angka(p.total) + " perjalanan · " + angka(p.cair) + " cair</small></span>" +
      '<span class="pj-jml"><b>' + angka(baris.length) + "</b><small>belum cair</small></span>" +
      '<span class="pj-tua"><span class="pil st-' + tk + '">' + (tua == null ? "—" : "paling lama " + angka(tua) + " hari") + "</span></span>" +
      '<span class="pj-bar" title="' + persenCair + '% perjalanan sudah cair"><span style="width:' + persenCair + '%"></span></span>' +
      '<span class="pj-buka" aria-hidden="true">' + ic("down") + "</span></summary>" +
      '<div class="pj-isi">' + pjTabel(baris) +
      '<div class="pj-isi-aksi"><button class="tombol hantu kecil" type="button" data-aksi="pj-salin" data-tab="' + esc(p.tab) + '">' + ic("copy") + "Salin pesan pengingat</button>" +
      "<small>Tempel ke WhatsApp yang bersangkutan.</small></div></div></details>";
  }
  function pjDaftarHtml() {
    var peg = ((PJ.data && PJ.data.pegawai) || []).slice();
    var info = peg.map(function (p) { var b = pjBaris(p); return { p: p, n: b.length, tua: pjTertua(b) }; });
    var q = PJ.q.trim().toLowerCase();
    info = info.filter(function (x) {
      if (x.n) return true;
      if (!PJ.semua || PJ.bulan) return false;
      return !q || x.p.nama.toLowerCase().indexOf(q) > -1;
    });
    info.sort(function (a, b) {
      if (PJ.urut === "nama") return a.p.nama.localeCompare(b.p.nama, "id");
      if (PJ.urut === "lama") return ((b.tua || -1) - (a.tua || -1)) || (b.n - a.n);
      return (b.n - a.n) || ((b.tua || -1) - (a.tua || -1));
    });
    if (!info.length) return '<div class="kosong"><p>' + (q || PJ.bulan ? "Tidak ada perjalanan belum cair yang cocok dengan saringan ini." : "Semua perjalanan dinas sudah cair.") + "</p></div>";
    return info.map(function (x) { return pjItem(x.p, !!PJ.buka[x.p.tab] || (!!q && x.n > 0 && info.length <= 3)); }).join("");
  }
  function pjSaring() {
    var d = $("#pj-daftar"); if (!d) return;
    d.innerHTML = pjDaftarHtml();
    var tot = 0, org = 0;
    ((PJ.data && PJ.data.pegawai) || []).forEach(function (p) { var n = pjBaris(p).length; tot += n; if (n) org++; });
    var ket = $("#pj-hasil");
    if (ket) ket.textContent = (PJ.q || PJ.bulan) ? angka(tot) + " perjalanan dari " + angka(org) + " pegawai cocok dengan saringan" : "";
    document.querySelectorAll("#v-surat [data-aksi='pj-bulan']").forEach(function (b) {
      var aktif = (b.getAttribute("data-bulan") || "") === PJ.bulan;
      b.classList.toggle("aktif", aktif); b.setAttribute("aria-pressed", aktif ? "true" : "false");
    });
  }
  function pjDiubahTeks(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(String(t || ""));
    return m ? (+m[3]) + " " + ST_BULAN_PANJANG[+m[2] - 1] + " " + m[1] + (m[4] ? " pukul " + m[4] : "") : "";
  }
  function renderPencairan() {
    var v = $("#v-surat");
    if (!PJ.data) {
      if (PJ.galat) v.innerHTML = stKepala("pencairan") + '<div class="bungkus isi-halaman"><div class="kosong"><p>' + esc(PJ.galat) + '</p><p><button class="tombol" type="button" data-aksi="pj-ulang">Coba lagi</button></p></div></div>';
      else { v.innerHTML = stKepala("pencairan") + '<div class="bungkus isi-halaman"><p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Membaca rekap perjalanan dinas dari TU…</p></div>'; pjMuat(renderPencairan); }
      return;
    }
    var d = PJ.data, s = d.sumber, peg = d.pegawai || [];
    if (s && !s.galat && d.tahunTutup) {
      var thKini = String(d.kini || new Date().getFullYear()).slice(0, 4);
      v.innerHTML = stKepala("pencairan") + '<div class="bungkus isi-halaman"><div class="kosong"><h3>Tahun anggaran ' + d.tahunTutup + " sudah ditutup</h3><p>Perjalanan dinas " + d.tahunTutup +
        " yang belum cair tidak bisa dicairkan lagi, jadi tidak ditagih di PINTU. Rekapnya tetap ada di " + '<a href="https://drive.google.com/file/d/' + esc(s.id) + '/view" target="_blank" rel="noopener">' + esc(s.nama || "file TU") + "</a>.</p>" +
        (peranMin("pengelola")
          ? "<p>Kalau rekap perjadin " + esc(thKini) + ' dari TU sudah ada, pasang di sini supaya status pencairannya terbaca lagi.</p><p><button class="tombol" type="button" data-aksi="pj-sumber">Pasang rekap ' + esc(thKini) + "</button></p>"
          : "<p>Status pencairan " + esc(thKini) + " tampil di sini setelah rekap dari TU dipasang pengelola.</p>") + "</div></div>";
      return;
    }
    var semua = pjSemuaBelum(), tot = 0, cair = 0, org = 0, lewat = 0, tua = null, tuaX = null, perBulan = {};
    peg.forEach(function (p) { tot += p.total; cair += p.cair; if (p.belum.length) org++; });
    semua.forEach(function (x) {
      var h = pjHari(x.selesai || x.mulai);
      if (h != null && h > 30) lewat++;
      if (h != null && (tua == null || h > tua)) { tua = h; tuaX = x; }
      var ym = (x.mulai || "").slice(0, 7); if (ym) perBulan[ym] = (perBulan[ym] || 0) + 1;
    });
    var bulanUrut = Object.keys(perBulan).sort(), maks = 0;
    bulanUrut.forEach(function (k) { if (perBulan[k] > maks) maks = perBulan[k]; });
    var punyaSaya = peg.filter(pjNamaSaya)[0];
    var sumberHtml = s
      ? '<p class="st-catatan st-sumber">' + ic(s.galat ? "alert" : "sheet") + "<span>" +
          (s.galat ? esc(s.galat)
            : 'Sumber: <a href="https://drive.google.com/file/d/' + esc(s.id) + '/view" target="_blank" rel="noopener">' + esc(s.nama || "rekap perjalanan dinas") + "</a> dari TU" +
              (s.diubah ? " · terakhir diperbarui TU <b>" + esc(pjDiubahTeks(s.diubah)) + "</b>. Status pencairan mengikuti tanggal itu." : ".")) + "</span>" +
          (peranMin("pengelola")
            ? '<span class="st-sumber-aksi"><button class="tombol hantu kecil" type="button" data-aksi="pj-periksa">' + ic("cycle") + "Periksa sekarang</button>" +
              '<button class="tombol hantu kecil" type="button" data-aksi="pj-sumber">' + ic("pencil") + "Ganti file rekap</button></span>" : "") + "</p>"
      : '<p class="st-catatan">' + ic("info") + "<span>Rekap perjalanan dinas belum dipasang.</span>" +
          (peranMin("pengelola") ? '<button class="tombol hantu kecil" type="button" data-aksi="pj-sumber">Pasang file rekap</button>' : "") + "</p>";

    v.innerHTML = stKepala("pencairan") +
      '<div class="bungkus isi-halaman">' +
      (s && !s.galat
        ? '<section class="monev-kpi pj-kpi">' +
            '<div class="kpi kurang"><span class="kpi-angka">' + angka(semua.length) + '</span><span class="kpi-label">perjalanan belum cair</span><small>dari ' + angka(tot) + " perjalanan, " + angka(cair) + " sudah cair</small></div>" +
            '<div class="kpi sedang"><span class="kpi-angka">' + angka(org) + '</span><span class="kpi-label">pegawai perlu diingatkan</span><small>dari ' + angka(peg.length) + " pegawai di rekap</small></div>" +
            '<div class="kpi kurang"><span class="kpi-angka">' + angka(lewat) + '</span><span class="kpi-label">lebih dari 30 hari</span><small>dihitung dari tanggal perjalanan selesai</small></div>' +
            '<div class="kpi"><span class="kpi-angka">' + (tua == null ? "—" : angka(tua) + " hari") + '</span><span class="kpi-label">paling lama belum cair</span><small>' + (tuaX ? esc(pjBulanTeks(tuaX.mulai)) + " · " + esc(tuaX.ket).slice(0, 60) : "") + "</small></div>" +
          "</section>" +
          (bulanUrut.length
            ? '<section class="pj-bulan"><h2>Belum cair menurut bulan perjalanan</h2><div class="pj-bulan-baris" role="group" aria-label="Saring menurut bulan">' +
                '<button type="button" class="pj-bln' + (PJ.bulan ? "" : " aktif") + '" data-aksi="pj-bulan" data-bulan="" aria-pressed="' + (PJ.bulan ? "false" : "true") + '"><span class="pj-bln-nama">Semua</span><span class="pj-bln-jml">' + angka(semua.length) + "</span></button>" +
                bulanUrut.map(function (k) {
                  var tinggi = Math.max(8, Math.round(perBulan[k] / maks * 100));
                  return '<button type="button" class="pj-bln' + (PJ.bulan === k ? " aktif" : "") + '" data-aksi="pj-bulan" data-bulan="' + k + '" aria-pressed="' + (PJ.bulan === k ? "true" : "false") + '" title="' + esc(pjBulanTeks(k)) + ": " + perBulan[k] + ' perjalanan belum cair">' +
                    '<span class="pj-bln-batang" aria-hidden="true"><span style="height:' + tinggi + '%"></span></span>' +
                    '<span class="pj-bln-jml">' + angka(perBulan[k]) + '</span><span class="pj-bln-nama">' + esc(BULAN[+k.slice(5, 7) - 1]) + (k.slice(0, 4) !== String(new Date().getFullYear()) ? " " + k.slice(2, 4) : "") + "</span></button>";
                }).join("") + "</div></section>"
            : "")
        : "") +
      sumberHtml +
      (s && !s.galat
        ? (punyaSaya && punyaSaya.belum.length
            ? '<section class="pj-saya"><h2>' + ic("user") + "Perjalanan Anda yang belum cair</h2>" + pjItem(punyaSaya, true) + "</section>" : "") +
          '<section class="pj-utama"><div class="pj-alat">' +
            '<div class="isian pj-cari"><label class="sr" for="pj-q">Cari</label><div class="kotak-saring">' + ic("search") + '<input id="pj-q" type="search" value="' + esc(PJ.q) + '" placeholder="Cari nama, kegiatan, nomor FP" autocomplete="off"></div></div>' +
            '<label class="pj-pilih"><span>Urutkan</span><select id="pj-urut">' +
              '<option value="banyak"' + (PJ.urut === "banyak" ? " selected" : "") + ">Terbanyak belum cair</option>" +
              '<option value="lama"' + (PJ.urut === "lama" ? " selected" : "") + ">Paling lama belum cair</option>" +
              '<option value="nama"' + (PJ.urut === "nama" ? " selected" : "") + ">Nama A–Z</option></select></label>" +
            '<label class="pj-centang"><input id="pj-semua" type="checkbox"' + (PJ.semua ? " checked" : "") + "> Tampilkan juga yang sudah cair semua</label>" +
            '<button class="tombol hantu kecil" type="button" data-aksi="pj-rekap">' + ic("copy") + "Salin rekap untuk grup</button>" +
          "</div>" +
          '<p class="pj-hasil" id="pj-hasil" aria-live="polite"></p>' +
          '<div class="pj-daftar" id="pj-daftar"></div></section>' +
          '<p class="st-catatan">' + ic("info") + "<span>Belum cair = kolom Realisasi di rekap masih kosong, 0, atau strip. Perjalanan berstatus Batal tidak dihitung. Lama dihitung dari tanggal perjalanan selesai sampai hari ini. Nomor surat tugas tidak ada di rekap, jadi folder surat tugas ditebak dari nama kegiatan dan bulan perjalanan (ditandai <b>perkiraan</b>). Nominal rupiah tidak ditampilkan.</span></p>"
        : "") +
      "</div>";
    if (s && !s.galat) {
      pjSaring();
      var q = $("#pj-q"), u = $("#pj-urut"), c = $("#pj-semua");
      q.addEventListener("input", function () { PJ.q = q.value; pjSaring(); });
      u.addEventListener("change", function () { PJ.urut = u.value; pjSaring(); });
      c.addEventListener("change", function () { PJ.semua = c.checked; pjSaring(); });
      if (!PJ.dengar) {
        PJ.dengar = true;
        v.addEventListener("toggle", function (e) {
          var el = e.target; if (!el.classList || !el.classList.contains("pj-item")) return;
          var t = el.getAttribute("data-tab"); if (t) PJ.buka[t] = el.open;
        }, true);
      }
    }
  }
  function pjCariPegawai(tab) { var x = null; ((PJ.data && PJ.data.pegawai) || []).forEach(function (p) { if (p.tab === tab) x = p; }); return x; }
  function pjPengingat(p) {
    var baris = pjBaris(p), per = PJ.data.sumber && PJ.data.sumber.diubah ? " (data TU per " + pjDiubahTeks(String(PJ.data.sumber.diubah).slice(0, 10)) + ")" : "";
    var isi = baris.slice(0, 25).map(function (x, i) {
      var h = pjHari(x.selesai || x.mulai);
      return (i + 1) + ". " + pjRentang(x) + " — " + x.ket + " (FP " + x.fp + ", " + x.status + (h != null ? ", " + h + " hari" : "") + ")" +
        (x.folder && x.folder.length ? "\n   Surat tugas: " + x.folder.map(function (f) { return f.nama; }).join(" / ") : "");
    }).join("\n");
    return "Yth. " + p.nama + ",\n\nBerdasarkan rekap perjalanan dinas dari TU" + per + ", ada " + baris.length + " perjalanan dinas yang belum cair:\n" + isi +
      (baris.length > 25 ? "\n…dan " + (baris.length - 25) + " lainnya." : "") +
      "\n\nMohon SPJ-nya segera dilengkapi dan diajukan supaya bisa dicairkan, karena berkaitan dengan penyerapan anggaran. Surat tugasnya bisa dicari di PINTU → Surat Tugas, folder bulan perjalanan.\n\nTerima kasih.";
  }
  function pjRekapGrup() {
    var peg = ((PJ.data && PJ.data.pegawai) || []).map(function (p) { var b = pjBaris(p); return { p: p, n: b.length, tua: pjTertua(b) }; })
      .filter(function (x) { return x.n; }).sort(function (a, b) { return (b.n - a.n) || ((b.tua || 0) - (a.tua || 0)); });
    var tot = peg.reduce(function (a, x) { return a + x.n; }, 0);
    var per = PJ.data.sumber && PJ.data.sumber.diubah ? " (data TU per " + pjDiubahTeks(String(PJ.data.sumber.diubah).slice(0, 10)) + ")" : "";
    return "*Rekap perjalanan dinas belum cair" + (PJ.bulan ? " — perjalanan " + pjBulanTeks(PJ.bulan) : "") + "*" + per + "\n" +
      "Total " + tot + " perjalanan dari " + peg.length + " pegawai.\n\n" +
      peg.map(function (x, i) { return (i + 1) + ". " + x.p.nama + " — " + x.n + " perjalanan" + (x.tua != null ? " (paling lama " + x.tua + " hari)" : ""); }).join("\n") +
      "\n\nDetail tanggal, nomor FP, dan folder surat tugasnya ada di PINTU → Surat Tugas → Pencairan perjalanan. Mohon SPJ segera dilengkapi supaya bisa dicairkan.";
  }
  function pjPeriksa(tombol) {
    var label = tombol.innerHTML;
    tombol.disabled = true; tombol.textContent = "Membaca ulang…";
    PJ.data = null;
    pjMuat(function () {
      if (PJ.galat) { tombol.disabled = false; tombol.innerHTML = label; toast(PJ.galat, "alert"); return; }
      renderRute(); toast("Rekap dibaca ulang", "check");
    }, true);
  }
  function dialogPjSumber() {
    var s = PJ.data && PJ.data.sumber;
    bukaDialog('<form id="f-pjs" novalidate>' + kepalaDlg("File rekap perjalanan dinas", "File rekap perjadin dari TU (xlsx atau Google Sheets): tab Rekap + satu tab per pegawai dengan kolom Nomor FP, Keterangan, Status SPJ, Realisasi, Tujuan.") +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      '<div class="isian"><label for="pjs-berkas">Link file</label><input id="pjs-berkas" type="url" value="' + esc(s && s.id ? "https://drive.google.com/file/d/" + s.id + "/view" : "") + '" placeholder="https://drive.google.com/file/d/…">' +
      '<small class="isian-ket">Supaya link tidak berubah, TU cukup mengunggah versi baru lewat <b>Kelola versi</b> di Google Drive. File harus bisa dibuka oleh akun Google kantor.</small></div></div>' +
      kakiDlg(s && s.id ? '<button class="tombol bahaya hantu" type="button" id="pjs-hapus">Berhenti memakai</button>' : "", "Simpan") + "</form>", false);
    var form = $("#f-pjs");
    if (s && s.id) {
      pasangHapus($("#pjs-hapus"), "Yakin berhenti?", function () {
        return panggil("pencairanSumber", { hapus: true }).then(function (res) { tutupDialog(); PJ.data = pjBerjalan(res.data); renderRute(); toast("Rekap tidak dipakai lagi", "check"); });
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(form, function () {
        return panggil("pencairanSumber", { berkas: $("#pjs-berkas").value }).then(function (res) { PJ.data = pjBerjalan(res.data); renderRute(); });
      }, "File rekap tersimpan");
    });
  }
  function stPeriksa(tombol) {
    var label = tombol.innerHTML;
    tombol.disabled = true; tombol.textContent = "Memeriksa…";
    panggil("suratTugas", { segar: true }).then(function (res) {
      ST.data = res; renderRute();
      var n = 0; Object.keys(res.otomatis || {}).forEach(function (th) { n += Object.keys(res.otomatis[th]).length; });
      toast(res.sumber && res.sumber.galat ? "Folder induk belum bisa dibaca" : n + " folder bulan ditemukan", res.sumber && res.sumber.galat ? "alert" : "check");
    }, function (err) {
      tombol.disabled = false; tombol.innerHTML = label;
      toast((err && err.message) || "Gagal memeriksa folder.", "alert");
    });
  }
  function dialogSuratSumber() {
    var s = ST.data.sumber;
    bukaDialog('<form id="f-sts" novalidate>' + kepalaDlg("Folder induk surat tugas", "Folder milik TU yang berisi subfolder per bulan (September, Oktober, …). Folder bulan baru yang dibuat TU otomatis tampil di PINTU.") +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      '<div class="isian"><label for="sts-folder">Link folder induk</label><input id="sts-folder" type="url" value="' + esc(s ? stUrl(s.id) : "") + '" placeholder="https://drive.google.com/drive/folders/…">' +
      '<small class="isian-ket">Nama subfolder cukup nama bulan, misalnya <b>Desember</b> atau <b>Desember 2026</b>. Folder harus bisa dibuka oleh akun Google kantor.</small></div></div>' +
      kakiDlg(s ? '<button class="tombol bahaya hantu" type="button" id="sts-hapus">Berhenti memakai</button>' : "", "Simpan") + "</form>", false);
    var form = $("#f-sts");
    if (s) {
      pasangHapus($("#sts-hapus"), "Yakin berhenti?", function () {
        return panggil("suratTugasSumber", { hapus: true }).then(function (res) {
          tutupDialog(); ST.data = res.data; renderRute(); toast("Folder induk tidak dipakai lagi", "check");
        });
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(form, function () {
        return panggil("suratTugasSumber", { folder: $("#sts-folder").value }).then(function (res) { ST.data = res.data; renderRute(); });
      }, "Folder induk tersimpan");
    });
  }
  function dialogSuratBulan(th, bl) {
    var d = ST.data, nama = d.bulan[bl - 1] + " " + th, ada = (d.tahun[String(th)] || {})[String(bl)] || "";
    bukaDialog('<form id="f-st" novalidate>' + kepalaDlg("Folder surat tugas " + nama, "Tempel link folder Google Drive untuk bulan ini.") +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      '<div class="isian"><label for="st-folder">Link folder</label><input id="st-folder" type="url" value="' + esc(ada ? stUrl(ada) : "") + '" placeholder="https://drive.google.com/drive/folders/…">' +
      '<small class="isian-ket">Folder harus bisa dibuka oleh akun Google kantor.</small></div></div>' +
      kakiDlg(ada ? '<button class="tombol bahaya hantu" type="button" id="st-hapus">Lepas folder</button>' : "", "Simpan") + "</form>", false);
    var form = $("#f-st");
    if (ada) {
      pasangHapus($("#st-hapus"), "Yakin lepas?", function () {
        return panggil("suratTugasSimpan", { tahun: th, bulan: bl, hapus: true }).then(function (res) {
          tutupDialog(); ST.data = res.data; renderRute(); toast("Folder dilepas", "check");
        });
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(form, function () {
        return panggil("suratTugasSimpan", { tahun: th, bulan: bl, folder: $("#st-folder").value })
          .then(function (res) { ST.data = res.data; renderRute(); });
      }, "Folder " + nama + " tersimpan");
    });
  }

  /* =================================================================
     MONEV MINGGUAN TIM
     ================================================================= */
  /* =================================================================
     MONEV TIM KERJA
     Sumbernya satu spreadsheet "Monev Tim Kerja" di Drive kantor,
     satu tab per tim, kolom: No | Nama Kegiatan | Target | Realisasi | Periode.
     PINTU menampilkan evaluasinya; pengisian dilakukan tim di spreadsheet.
     ================================================================= */
  var M = { data: null, muat: false, galat: "" };

  function namaBulan(b) {
    if (!/^\d{4}-\d{2}$/.test(b || "")) return "";
    return BULAN_P[+b.slice(5, 7) - 1] + " " + b.slice(0, 4);
  }
  function tglRingkas(s) { var m = String(s || "").match(/(\d{4})-(\d{2})-(\d{2})/); return m ? +m[3] + " " + BULAN[+m[2] - 1] : ""; }
  function persen(r, t) {
    if (!(t > 0)) return 0;
    var p = Math.round((r / t) * 100);
    return (p >= 100 && r < t) ? 99 : p;   /* jangan tampil 100% kalau masih ada sisa */
  }
  function nomorRapi(n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString("id-ID"); }

  function muatMonev(lanjut) {
    if (M.muat) return;
    M.muat = true; M.galat = "";
    panggil("monevTim", {}).then(function (res) { M.muat = false; M.data = res.data || res; lanjut(); },
      function (err) {
        M.muat = false;
        M.galat = (err && err.message) || "Gagal memuat monev tim.";
        if (/Aksi tidak dikenal/i.test(M.galat)) M.galat = "Apps Script masih versi lama. Admin perlu menempel Kode.gs terbaru lalu Terapkan → Kelola deployment → Versi baru.";
        lanjut();
      });
  }
  function pakaiHasilMonev(res) {
    if (res && res.data) M.data = res.data;
    tutupDialog();
    renderRute();
  }
  function monevTimAktif() { return ((M.data && M.data.tim) || []).filter(function (t) { return t.aktif !== false; }); }
  function monevUrlTab(t) {
    var d = M.data;
    if (!d || !d.url) return "";
    return d.url + (t && t.gid ? "#gid=" + t.gid : "");
  }
  var BULAN_CARI = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
  function tglIndo(teks) {
    var t = String(teks || "").toLowerCase().trim();
    var a = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);   /* 27/11/2026 (sel tanggal locale Indonesia) */
    if (a) return new Date(+a[3], +a[2] - 1, +a[1]);
    var m = t.match(/(\d{1,2})?\s*([a-z]+)\s+(\d{4})/);
    if (!m) return null;
    var bl = BULAN_CARI.indexOf(m[2]);
    if (bl < 0) return null;
    return m[1] ? new Date(+m[3], bl, +m[1]) : new Date(+m[3], bl + 1, 0);
  }
  function statusKegiatan(k) {
    if (k.target > 0 && k.realisasi >= k.target) return { k: "selesai", t: "selesai" };
    var d = tglIndo(k.deadline);
    if (d) {
      var kini = new Date(); kini.setHours(0, 0, 0, 0);
      if (d < kini) return { k: "lewat", t: "lewat tenggat" };
      var sisa = Math.round((d - kini) / 86400000);
      if (sisa <= 3) return { k: "dekat", t: sisa <= 0 ? "jatuh tempo hari ini" : sisa + " hari lagi" };
    }
    return { k: "jalan", t: "berjalan" };
  }
  function monevLewat(t) {
    var n = 0;
    (t.kegiatan || []).forEach(function (k) { if (statusKegiatan(k).k === "lewat") n++; });
    return n;
  }
  function tabelKegiatan(t) {
    var keg = t.kegiatan || [];
    var lengkap = t.format === "lengkap" || keg.some(function (k) { return k.deadline || k.approved != null; });
    var adaKet = keg.some(function (k) { return k.keterangan; });
    function capaian(k) {
      if (!(k.target > 0)) return '<span class="muted">—</span>';   /* tanpa target: persen tidak bermakna */
      var kp = persen(k.realisasi, k.target);
      return '<span class="pil' + (kp >= 100 ? " baik" : "") + '">' + kp + "%</span>";
    }
    function angka(n, ada) { return ada ? nomorRapi(n) : "—"; }
    var kepala = lengkap
      ? '<tr><th>No</th><th>Nama kegiatan</th><th>Periode</th><th>Tenggat</th><th class="ka">Target</th><th class="ka">Realisasi</th><th class="ka">Belum</th><th class="ka">Capaian</th><th class="ka">Approved</th><th>Status</th><th>Keterangan</th></tr>'
      : '<tr><th>No</th><th>Nama kegiatan</th><th class="ka">Target</th><th class="ka">Realisasi</th><th class="ka">Capaian</th><th>Periode</th>' + (adaKet ? "<th>Keterangan</th>" : "") + "</tr>";
    var isi = keg.map(function (k, i) {
      var st = statusKegiatan(k), no = esc(k.no || String(i + 1)), adaT = k.target > 0;
      if (!lengkap) {
        return "<tr><td>" + no + "</td><td>" + esc(k.nama) + '</td><td class="ka">' + angka(k.target, adaT) +
          '</td><td class="ka">' + angka(k.realisasi, adaT || k.realisasi > 0) + '</td><td class="ka">' + capaian(k) + "</td><td>" + esc(k.periode || "—") + "</td>" +
          (adaKet ? '<td class="kg-ket">' + esc(k.keterangan || "—") + "</td>" : "") + "</tr>";
      }
      var belum = Math.max(0, k.target - k.realisasi);
      var ap = k.approved == null ? "—" : nomorRapi(k.approved) + (adaT ? " (" + persen(k.approved, k.target) + "%)" : "");
      return '<tr class="kg-' + st.k + '"><td>' + no + "</td><td>" + esc(k.nama) + "</td><td>" + esc(k.periode || "—") + "</td><td>" + esc(k.deadline || "—") +
        '</td><td class="ka">' + angka(k.target, adaT) + '</td><td class="ka">' + angka(k.realisasi, adaT || k.realisasi > 0) +
        '</td><td class="ka">' + (belum ? nomorRapi(belum) : "—") + '</td><td class="ka">' + capaian(k) + "</td>" +
        '<td class="ka">' + ap + '</td><td><span class="pil st-' + st.k + '">' + esc(st.t) + '</span></td><td class="kg-ket">' + esc(k.keterangan || "—") + "</td></tr>";
    }).join("");
    return '<div class="tabel-gulir"><table class="tabel"><thead>' + kepala + "</thead><tbody>" + isi + "</tbody></table></div>";
  }
  function muatHtmlMonev(v) { v.innerHTML = '<div class="bungkus isi-halaman"><p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Memuat monev tim…</p></div>'; }
  function galatHtmlMonev(v) {
    v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><p>' + esc(M.galat) + '</p><p><button class="tombol" type="button" data-aksi="monev-ulang">Coba lagi</button></p></div></div>';
  }
  function monevKepala(sub) {
    return '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>Monev</p>' +
      '<h1>Monev Tim Kerja</h1><p class="kepala-sub">' + sub + "</p></div></section>";
  }
  function kartuTim(t) {
    var p = persen(t.realisasi, t.target), url = monevUrlTab(t);
    return '<article class="monev-kartu"><a class="mk-judul" href="#/monev/tim/' + esc(t.id) + '">' +
      '<span class="mk-titik" style="background:' + esc(t.warna || "#1C5AA3") + '"></span><span><b>' + esc(t.nama) + "</b>" +
      (t.ketua ? "<small>Ketua: " + esc(t.ketua) + "</small>" : '<small class="muted">Ketua belum diatur</small>') + "</span></a>" +
      '<div class="mk-angka"><span class="mk-persen">' + p + '%</span><span class="mk-sub">' + nomorRapi(t.realisasi) + " dari " + nomorRapi(t.target) + "</span></div>" +
      '<div class="mk-bar"><span style="width:' + Math.min(100, p) + '%' + (p >= 100 ? ";background:var(--ok)" : "") + '"></span></div>' +
      '<p class="mk-kaki">' + (t.kegiatan.length ? nomorRapi(t.kegiatan.length) + " kegiatan" : "Belum ada kegiatan diisi") +
      (monevLewat(t) ? ' · <span class="mk-lewat">' + monevLewat(t) + " lewat tenggat</span>" : "") +
      (url ? ' · <a href="' + esc(url) + '" target="_blank" rel="noopener">Buka tab spreadsheet</a>' : "") + "</p></article>";
  }
  function renderMonev() {
    var v = $("#v-monev");
    if (!M.data) { if (M.galat) galatHtmlMonev(v); else { muatHtmlMonev(v); muatMonev(renderMonev); } return; }
    var d = M.data, tim = monevTimAktif();
    var totT = 0, totR = 0, totK = 0, timIsi = 0;
    tim.forEach(function (t) { totT += t.target; totR += t.realisasi; totK += t.kegiatan.length; if (t.kegiatan.length) timIsi++; });
    if (!d.sheetId) {
      v.innerHTML = monevKepala("Rencana dan capaian tiap tim kerja, diisi di satu spreadsheet bersama dan ditampilkan di sini.") +
        '<div class="bungkus isi-halaman"><section class="kosong"><p><b>Spreadsheet monev belum dibuat.</b></p>' +
        "<p>" + (peranMin("pengelola")
          ? "Sekali klik, PINTU membuatkan berkas <b>Monev Tim Kerja</b> di Drive akun kantor dengan satu tab untuk tiap tim."
          : "Hubungi admin untuk menyiapkannya.") + "</p>" +
        (peranMin("pengelola") ? '<p class="kosong-aksi"><button class="tombol" type="button" data-aksi="monev-siapkan">Buat spreadsheet monev</button></p>' : "") +
        "</section></div>";
      return;
    }
    v.innerHTML = monevKepala("Angkanya dibaca langsung dari spreadsheet monev. Perbarui di spreadsheet, tampilan di sini ikut berubah.") +
      '<div class="bungkus isi-halaman">' +
      (d.galat ? '<p class="st-catatan">' + ic("alert") + "<span>" + esc(d.galat) + "</span></p>" : "") +
      '<section class="monev-kpi"><div class="kpi"><span class="kpi-angka">' + nomorRapi(tim.length) + '</span><span class="kpi-label">tim aktif</span></div>' +
      '<div class="kpi"><span class="kpi-angka">' + nomorRapi(totK) + '</span><span class="kpi-label">kegiatan dipantau</span></div>' +
      '<div class="kpi"><span class="kpi-angka">' + persen(totR, totT) + '%</span><span class="kpi-label">capaian keseluruhan</span></div>' +
      '<div class="kpi"><span class="kpi-angka">' + nomorRapi(tim.length - timIsi) + '</span><span class="kpi-label">tim belum mengisi</span></div></section>' +
      '<div class="monev-alat"><a class="tombol hantu kecil" href="' + esc(d.url) + '" target="_blank" rel="noopener">' + ic("sheet") + "Buka spreadsheet</a>" +
      '<button class="tombol hantu kecil" type="button" data-aksi="monev-csv">' + ic("download") + "Unduh CSV</button>" +
      (peranMin("pengelola") ? '<button class="tombol hantu kecil" type="button" data-aksi="monev-siapkan">' + ic("cycle") + "Segarkan tab tim</button>" +
        '<button class="tombol hantu kecil" type="button" data-aksi="monev-tim-kelola">' + ic("users") + "Kelola tim</button>" : "") + "</div>" +
      '<section class="monev-daftar">' + tim.map(kartuTim).join("") +
      (tim.length ? "" : '<div class="kosong"><p>Belum ada tim aktif.</p></div>') + "</section>" +
      '<p class="st-catatan">Tiap tim mengisi tabnya sendiri. Kolom ringkas: <b>No, Nama Kegiatan, Target, Realisasi, Periode</b>. ' +
      'Format lengkap (Tim Sosial dan Tim IPJKD) menambah <b>Tanggal Deadline, Belum, % Realisasi, Approved, Keterangan</b> — ubah lewat tombol di halaman tim. ' +
      'Tab baru otomatis dibuat lewat tombol “Segarkan tab tim” setiap ada tim baru.</p></div>';
  }
  function kartuPilihMonev(x) {
    return '<a class="pilih-kartu" href="' + esc(x.url) + '">' +
      '<span class="pk-ikon" style="background:' + esc(x.warnaLatar || "var(--brand-soft)") + ';color:' + esc(x.warna || "var(--brand-2)") + '">' + ic(x.ikon || "chart") + "</span>" +
      '<span class="pk-teks"><span class="pk-judul"><b>' + esc(x.nama) + "</b>" + (x.status ? '<span class="pil baik">' + esc(x.status) + "</span>" : "") + "</span>" +
      (x.ket ? "<small>" + esc(x.ket) + "</small>" : "") + "</span>" +
      '<span class="pk-panah">' + ic("arrowR") + "</span></a>";
  }
  /* =================================================================
     PERSEDIAAN — stok barang & pengambilan ATK
     Sumbernya spreadsheet Form Permintaan milik petugas gudang: tab STOK
     BARANG dan satu tab form per tim (blok per bulan). Mengambil barang
     lewat PINTU menulis baris di form tim bulan berjalan, sehingga kolom
     Keluar dan Stok di spreadsheet ikut berubah.
     ================================================================= */
  var PS = { data: null, muat: false, galat: "", q: "", kat: "", status: "semua", tampil: 80, cek: null, riwTim: "", riwBulan: 0 };
  var K_PS_TIM = "pintu-ps-tim", K_PS_CEK = "pintu-ps-cek";
  var PS_SATUAN = /^(buah|bh|pcs|pc|unit|rim|pak|pack|box|kotak|dus|botol|lusin|lembar|lbr|set|eksemplar|eks|roll|rol|gulung|tube|kaleng|biji)$/i;
  var PS_SINONIM = {
    pulpen: ["pen", "pulpen", "ballpoint", "balpoint", "bolpoin", "balliner"], pena: ["pen", "pulpen", "ballpoint"], bolpoin: ["pen", "ballpoint", "balpoint", "pulpen"],
    ballpoint: ["pen", "ballpoint", "balpoint", "pulpen"], kertas: ["kertas", "paper", "hvs"], hvs: ["hvs", "paper", "kertas"], spidol: ["spidol", "marker"],
    marker: ["spidol", "marker"], lem: ["lem", "glue", "uhu"], stapler: ["stapler", "staples", "hekter"], staples: ["staples", "stapler"], penghapus: ["penghapus", "eraser", "hapus"],
    tipex: ["tip", "tipe", "correction", "korektor"], isolasi: ["isolasi", "lakban", "selotip", "tape"], lakban: ["lakban", "isolasi", "tape"], selotip: ["selotip", "isolasi", "tape"],
    headset: ["headset", "headphone", "earphone"], headphone: ["headset", "headphone"], amplop: ["amplop", "envelope"], baterai: ["baterai", "battery", "batre"],
    hitam: ["black", "hitam"], biru: ["blue", "biru"], merah: ["red", "merah"], hijau: ["green", "hijau"], kuning: ["yellow", "kuning"], putih: ["white", "putih"], ungu: ["violet", "purple", "ungu"],
    tinta: ["tinta", "ink"], flashdisk: ["fd", "flashdisk", "flash"], fd: ["fd", "flashdisk"]
  };

  function psMuat(lanjut, segar) {
    if (PS.muat) return;
    PS.muat = true; PS.galat = "";
    panggil("persediaan", segar ? { segar: true } : {}).then(function (res) { PS.muat = false; PS.data = res; lanjut(); },
      function (err) {
        PS.muat = false;
        PS.galat = (err && err.message) || "Gagal memuat persediaan.";
        if (/Aksi tidak dikenal|tidak dikenali|Persediaan\.gs/i.test(PS.galat)) PS.galat = "Apps Script masih versi lama. Admin perlu menempel Persediaan.gs dan Kode.gs terbaru, lalu Terapkan → Kelola deployment → Versi baru.";
        lanjut();
      });
  }
  function psNorm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function psToken(s) { return psNorm(s).split(" ").filter(Boolean); }
  function psCari(nama) {
    var k = psNorm(nama), hasil = null;
    ((PS.data && PS.data.barang) || []).forEach(function (x) { if (!hasil && psNorm(x.nama) === k) hasil = x; });
    return hasil;
  }
  function psStatus(x) {
    if (x.stok <= 0) return { k: "habis", t: "Habis", c: "kurang" };
    var acuan = Math.max(x.awal + x.masuk, x.stok);
    if (x.stok <= Math.max(2, Math.ceil(acuan * 0.1))) return { k: "menipis", t: "Menipis", c: "sedang" };
    return { k: "ada", t: "Tersedia", c: "baik" };
  }
  function psDiam(x) { return x.stok > 0 && x.keluar <= 0; }
  function psBulanNama(bl) { return BULAN_P[(+bl || 1) - 1]; }
  function psTim(tab) { var h = null; ((PS.data && PS.data.tim) || []).forEach(function (t) { if (t.tab === tab) h = t; }); return h; }
  /* sumber berupa file Excel (.xlsx) di Drive: hanya bisa dibaca */
  function psExcel() { return !!(PS.data && PS.data.sumber && PS.data.sumber.excel); }
  function psUrlSheet(gid, baris) {
    var u = "https://docs.google.com/spreadsheets/d/" + PS.data.sumber.id + "/edit";
    return gid == null || gid === "" ? u : u + "#gid=" + gid + (baris ? "&range=B" + baris : "");
  }
  function psUrlPdf(t, bl) {
    var b = t.bulan[bl];
    return "https://docs.google.com/spreadsheets/d/" + PS.data.sumber.id + "/export?format=pdf&gid=" + t.gid + "&range=A" + b.mulai + ":J" + b.akhir +
      "&size=A4&portrait=true&fitw=true&gridlines=false&printtitle=false&sheetnames=false&pagenum=UNDEFINED&horizontal_alignment=CENTER&top_margin=0.4&bottom_margin=0.4&left_margin=0.4&right_margin=0.4";
  }

  /* ---- kepala & kerangka halaman ---- */
  function psKepala(tab) {
    function a(href, kunci, ikon, label) { return '<a href="' + href + '"' + (tab === kunci ? ' class="aktif" aria-current="page"' : "") + ">" + ic(ikon) + label + "</a>"; }
    return '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>Persediaan</p>' +
      "<h1>Persediaan</h1><p class=\"kepala-sub\">Stok ATK dan barang persediaan di gudang, dibaca langsung dari spreadsheet Form Permintaan. " +
      "Cek di sini dulu sebelum mengusulkan pengadaan, dan catat pengambilan supaya stok langsung berkurang.</p>" +
      '<nav class="st-tab" aria-label="Bagian persediaan">' + a("#/persediaan", "stok", "box", "Stok barang") + a("#/persediaan/cek", "cek", "clipboard", "Cek sebelum belanja") +
      a("#/persediaan/riwayat", "riwayat", "history", "Riwayat &amp; form") + "</nav></div></section>";
  }
  function renderPersediaan() {
    var v = $("#v-persediaan"), tab = rute.arg || "stok";
    if (!PS.data) {
      v.innerHTML = psKepala(tab) + '<div class="bungkus isi-halaman">' + (PS.galat
        ? '<div class="kosong"><p>' + esc(PS.galat) + '</p><p class="kosong-aksi"><button class="tombol" type="button" data-aksi="ps-ulang">Coba lagi</button></p></div>'
        : '<p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Memuat stok barang…</p>') + "</div>";
      if (!PS.galat) psMuat(function () { if (rute.nama === "persediaan") renderPersediaan(); });
      return;
    }
    var d = PS.data;
    if (!d.sumber) {
      v.innerHTML = psKepala(tab) + '<div class="bungkus isi-halaman"><section class="kosong"><p><b>Sumber data persediaan belum diatur.</b></p>' +
        "<p>" + (peranMin("pengelola")
          ? "Tempel link spreadsheet Form Permintaan (yang berisi tab STOK BARANG). Spreadsheet itu harus dibagikan ke akun Google kantor: Editor supaya pegawai bisa mencatat pengambilan, atau Pelihat bila hanya untuk melihat stok."
          : "Hubungi pengelola PINTU untuk menyambungkan spreadsheet Form Permintaan.") + "</p>" +
        (peranMin("pengelola") ? '<p class="kosong-aksi"><button class="tombol" type="button" data-aksi="ps-sumber">Atur sumber data</button></p>' : "") + "</section></div>";
      return;
    }
    var isi = tab === "cek" ? psHtmlCek() : tab === "riwayat" ? psHtmlRiwayat() : psHtmlStok();
    v.innerHTML = psKepala(tab) + '<div class="bungkus isi-halaman">' +
      (d.galat ? '<p class="st-catatan">' + ic("alert") + "<span>" + esc(d.galat) + "</span></p>" : "") +
      (psExcel() && !d.galat ? psCatatanExcel() : "") + isi + "</div>";
    if (tab === "cek") psPasangCek();
    else if (tab === "riwayat") psPasangRiwayat();
    else psPasangStok();
  }
  function psAlatUmum() {
    var d = PS.data;
    return '<a class="tombol hantu kecil" href="' + esc(psUrlSheet(d.sumber.gidStok)) + '" target="_blank" rel="noopener">' + ic("sheet") + "Buka spreadsheet</a>" +
      '<button class="tombol hantu kecil" type="button" data-aksi="ps-segar">' + ic("cycle") + "Muat ulang</button>" +
      (peranMin("pengelola") ? '<button class="tombol hantu kecil" type="button" data-aksi="ps-sumber">' + ic("gear") + "Sumber data</button>" : "");
  }
  function psCatatanSumber() {
    var d = PS.data;
    return '<p class="st-catatan">' + ic("info") + "<span>Sumber: <b>" + esc(d.sumber.nama || "Form Permintaan") + "</b>" +
      (d.diperiksa ? ", dibaca " + esc(tglRingkas(d.diperiksa)) + " pukul " + esc(String(d.diperiksa).slice(11, 16)) : "") +
      ". Ubah data barang tetap di spreadsheet; tampilan di sini menyusul paling lambat dua menit." +
      (d.sumber.excel ? " File Excel hanya dibaca." : d.sumber.bisaTulis ? "" : " Akun kantor belum terbaca sebagai Editor spreadsheet, jadi pencatatan pengambilan bisa ditolak.") + "</span></p>";
  }
  function psCatatanExcel() {
    return '<p class="st-catatan ps-excel">' + ic("alert") + "<span><b>Sumbernya file Excel (.xlsx).</b> Stok dan riwayat tetap tampil, tetapi pengambilan barang belum bisa dicatat dari PINTU. " +
      '<button class="ps-tautan" type="button" data-aksi="ps-excel-info">' + (peranMin("pengelola") ? "Cara mengaktifkan" : "Kenapa?") + "</button></span></p>";
  }

  /* ---- tab 1: stok barang ---- */
  function psHtmlStok() {
    var b = PS.data.barang, n = { ada: 0, menipis: 0, habis: 0, diam: 0 }, kat = [];
    b.forEach(function (x) { n[psStatus(x).k]++; if (psDiam(x)) n.diam++; if (x.kategori && kat.indexOf(x.kategori) < 0) kat.push(x.kategori); });
    var chip = [["semua", "Semua"], ["ada", "Tersedia"], ["menipis", "Menipis"], ["habis", "Habis"], ["diam", "Belum terpakai tahun ini"]];
    return '<section class="monev-kpi">' +
      '<div class="kpi"><span class="kpi-angka">' + angka(b.length) + '</span><span class="kpi-label">jenis barang</span></div>' +
      '<div class="kpi baik"><span class="kpi-angka">' + angka(n.ada) + '</span><span class="kpi-label">tersedia</span></div>' +
      '<div class="kpi sedang"><span class="kpi-angka">' + angka(n.menipis) + '</span><span class="kpi-label">menipis</span></div>' +
      '<div class="kpi kurang"><span class="kpi-angka">' + angka(n.habis) + '</span><span class="kpi-label">habis</span></div>' +
      '<div class="kpi"><span class="kpi-angka">' + angka(n.diam) + '</span><span class="kpi-label">belum terpakai tahun ini</span></div></section>' +
      '<div class="ps-alat"><label class="kotak-saring" for="ps-q">' + ic("search") + '<span class="sr">Cari barang</span><input id="ps-q" type="search" placeholder="Cari barang: toner, map arsip, kertas A4…" value="' + esc(PS.q) + '" autocomplete="off"></label>' +
      '<label class="sr" for="ps-kat">Kategori</label><select class="pilih" id="ps-kat"><option value="">Semua kategori</option>' +
      kat.map(function (k) { return '<option value="' + esc(k) + '"' + (PS.kat === k ? " selected" : "") + ">" + esc(k) + "</option>"; }).join("") + "</select>" +
      '<button class="tombol" type="button" data-aksi="ps-ambil">' + ic("box") + "Ambil barang</button></div>" +
      '<div class="ps-alat-2"><div class="chips terang" role="group" aria-label="Status stok">' +
      chip.map(function (c) { return '<button class="chip" type="button" data-aksi="ps-status" data-nilai="' + c[0] + '" aria-pressed="' + (PS.status === c[0]) + '">' + c[1] + "</button>"; }).join("") + "</div>" +
      '<div class="monev-alat">' + psAlatUmum() + "</div></div>" +
      '<div id="ps-tabel"></div>' + psCatatanSumber();
  }
  function psSaring() {
    var tok = psToken(PS.q);
    return PS.data.barang.filter(function (x) {
      if (PS.kat && x.kategori !== PS.kat) return false;
      if (PS.status === "diam") { if (!psDiam(x)) return false; }
      else if (PS.status !== "semua" && psStatus(x).k !== PS.status) return false;
      if (!tok.length) return true;
      var t = x._tok || (x._tok = psToken(x.nama + " " + x.kategori + " " + x.kode));
      return tok.every(function (q) { return t.some(function (w) { return w.indexOf(q) === 0; }); });
    });
  }
  function psIsiTabel() {
    var el = $("#ps-tabel");
    if (!el) return;
    var semua = psSaring(), tampil = semua.slice(0, PS.tampil);
    if (!semua.length) { el.innerHTML = '<div class="kosong"><p>Tidak ada barang yang cocok.</p><p>Belum ada di gudang? Usulkan lewat form permintaan pengadaan.</p></div>'; return; }
    el.innerHTML = '<p class="ps-jumlah">' + angka(semua.length) + " barang" + (semua.length > tampil.length ? ", tampil " + angka(tampil.length) : "") + "</p>" +
      '<div class="tabel-gulir"><table class="tabel ps-tabel"><thead><tr><th>Nama barang</th><th class="hp-sembunyi">Kategori</th>' +
      '<th class="ka hp-sembunyi">Saldo awal</th><th class="ka hp-sembunyi">Masuk</th><th class="ka hp-sembunyi">Keluar</th><th class="ka">Stok</th><th>Satuan</th><th><span class="sr">Aksi</span></th></tr></thead><tbody>' +
      tampil.map(function (x) {
        var st = psStatus(x);
        return '<tr class="ps-' + st.k + '"><td><b>' + esc(x.nama) + '</b><small class="ps-sub">' + esc(x.kode || "") + '<span class="hp-saja">' + (x.kode && x.kategori ? " · " : "") + esc(x.kategori) + "</span></small></td>" +
          '<td class="hp-sembunyi">' + esc(x.kategori || "—") + '</td><td class="ka hp-sembunyi">' + nomorRapi(x.awal) + '</td><td class="ka hp-sembunyi">' + nomorRapi(x.masuk) +
          '</td><td class="ka hp-sembunyi">' + nomorRapi(x.keluar) + '</td><td class="ka"><span class="pil ' + st.c + '" title="' + st.t + (psDiam(x) ? ", belum keluar tahun ini" : "") + '">' + nomorRapi(x.stok) + "</span></td>" +
          "<td>" + esc(x.satuan || "—") + "</td><td>" + (x.stok <= 0 ? '<span class="muted">habis</span>' : psExcel() ? "" : '<button class="tombol hantu kecil" type="button" data-aksi="ps-ambil" data-nama="' + esc(x.nama) + '">Ambil</button>') + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      (semua.length > tampil.length ? '<div class="daftar-lagi"><button class="tombol hantu" type="button" data-aksi="ps-lagi">Tampilkan lagi</button></div>' : "");
  }
  function psPasangStok() {
    var q = $("#ps-q"), k = $("#ps-kat"), tunda;
    if (q) q.addEventListener("input", function () { clearTimeout(tunda); tunda = setTimeout(function () { PS.q = q.value; PS.tampil = 80; psIsiTabel(); }, 120); });
    if (k) k.addEventListener("change", function () { PS.kat = k.value; PS.tampil = 80; psIsiTabel(); });
    psIsiTabel();
  }

  /* ---- tab 2: cek sebelum belanja ---- */
  function psHtmlCek() {
    var teks = simpanLokal(K_PS_CEK) || "";
    return '<section class="ps-kartu"><h2>Cek daftar usulan ke stok gudang</h2>' +
      "<p>Untuk ketua tim sebelum mengajukan pengadaan, dan untuk PBJ saat memeriksa usulan. Tulis satu barang per baris; jumlah ditulis setelah tanda <b>=</b>. " +
      "Barang yang masih ada di gudang cukup diambil, tidak perlu dibeli lagi.</p>" +
      '<div class="isian"><label for="ps-cek-teks" class="sr">Daftar usulan barang</label><textarea id="ps-cek-teks" rows="7" spellcheck="false" placeholder="Kertas HVS A4 = 5&#10;Toner = 2&#10;Headset = 1&#10;Map arsip = 100">' + esc(teks) + "</textarea></div>" +
      '<div class="monev-alat"><button class="tombol" type="button" data-aksi="ps-cek">' + ic("search") + "Cek stok</button>" +
      '<button class="tombol hantu kecil" type="button" data-aksi="ps-cek-hapus">Kosongkan</button></div></section>' +
      '<div id="ps-cek-hasil"></div>';
  }
  function psUraiBaris(baris) {
    var s = String(baris).replace(/^[\s\-•*·\d]+[.)]\s+/, "").trim();   /* buang penomoran "1. " / "- " */
    if (!s) return null;
    var m;
    if ((m = /^(.*?)\s*[=:]\s*(\d+)\s*([a-z]*)\s*$/i.exec(s))) return { nama: m[1].trim(), jumlah: +m[2] };
    if ((m = /^(.*\S)\s+[x×]\s*(\d+)\s*([a-z]*)$/i.exec(s))) return { nama: m[1].trim(), jumlah: +m[2] };
    if ((m = /^(.*\S)\s+(\d+)\s+([a-z]+)$/i.exec(s)) && PS_SATUAN.test(m[3])) return { nama: m[1].trim(), jumlah: +m[2] };
    if ((m = /^(\d+)\s+([a-z]+)\s+(.+)$/i.exec(s)) && PS_SATUAN.test(m[2])) return { nama: m[3].trim(), jumlah: +m[1] };
    if ((m = /^(.*\S)\s+\(?(\d+)\)?$/.exec(s))) return { nama: m[1].trim(), jumlah: +m[2], ragu: s };   /* "Toner 2" — bisa juga "Binder Clip 200" */
    return { nama: s, jumlah: null };
  }
  /* 1 = kata sama / awalan kata, 0,9 = sinonim (pulpen → pen, hitam → black). Angka harus sama persis. */
  function psSkorKata(q, tok) {
    var angkaSaja = /^\d+$/.test(q), terbaik = 0, alt = PS_SINONIM[q] || [];
    tok.forEach(function (w) {
      if (angkaSaja ? w === q : (w.indexOf(q) === 0 || (q.length >= 4 && w.length >= 4 && q.indexOf(w) === 0))) terbaik = 1;
      else if (terbaik < 0.9 && !angkaSaja && alt.some(function (a) { return w === a || w.indexOf(a) === 0; })) terbaik = 0.9;
    });
    return terbaik;
  }
  /* Skor nama (dipakai untuk memutuskan) dan skor nama+kategori (hanya untuk saran "mirip"). */
  function psSkor(qTok, x) {
    var tn = x._tokNama || (x._tokNama = psToken(x.nama)), tk = x._tokKat || (x._tokKat = psToken(x.kategori));
    if (!qTok.length) return { n: 0, s: 0 };
    var sn = 0, ss = 0, kata = 0;
    qTok.forEach(function (q) {
      var a = psSkorKata(q, tn);
      sn += a; ss += Math.max(a, psSkorKata(q, tk) * 0.8);
      if (a && !/^\d+$/.test(q)) kata++;
    });
    return { n: kata ? sn / qTok.length : 0, s: ss / qTok.length };
  }
  function psCocokkan(nama) {
    var qTok = psToken(nama), daftar = [];
    PS.data.barang.forEach(function (x) { var k = psSkor(qTok, x); if (k.s >= 0.34) daftar.push({ x: x, n: k.n, s: k.s }); });
    daftar.sort(function (a, b) { return (b.n - a.n) || (b.s - a.s) || ((b.x.stok > 0) - (a.x.stok > 0)) || (a.x.nama.length - b.x.nama.length); });
    return daftar;
  }
  /* Di antara barang yang sama cocoknya, pilih yang stoknya cukup, lalu yang masih ada stok. */
  function psPilihCalon(calon, jml) {
    if (!calon.length || calon[0].n < 0.6) return null;
    var dekat = calon.filter(function (c) { return c.n >= calon[0].n - 0.1; });
    return (dekat.filter(function (c) { return c.x.stok >= jml; })[0] || dekat.filter(function (c) { return c.x.stok > 0; })[0] || dekat[0]).x;
  }
  function psCekJalankan() {
    var ta = $("#ps-cek-teks");
    if (!ta) return;
    simpanLokal(K_PS_CEK, ta.value);
    var hasil = [];
    ta.value.split(/\n+/).forEach(function (baris) {
      var u = psUraiBaris(baris);
      if (!u) return;
      var calon = psCocokkan(u.nama);
      if (u.ragu) {                                     /* angka di ujung: nama barang atau jumlah? pilih yang lebih cocok */
        var utuh = psCocokkan(u.ragu);
        if (utuh.length && utuh[0].n === 1 && psToken(utuh[0].x.nama).indexOf(String(u.jumlah)) > -1) { u = { nama: u.ragu, jumlah: null }; calon = utuh; }
      }
      var jml = u.jumlah || 1, pas = psPilihCalon(calon, jml);
      var mirip = calon.filter(function (c) { return c.x !== pas; }).slice(0, 2).map(function (c) { return c.x; });
      var r = { minta: u.nama, jumlah: u.jumlah, barang: pas, mirip: mirip };
      if (!pas) { r.k = "kurang"; r.t = "Tidak ada di gudang: ajukan pengadaan"; r.beli = jml; r.ambil = 0; }
      else if (pas.stok >= jml) { r.k = "baik"; r.t = "Ambil dari gudang"; r.ambil = jml; r.beli = 0; }
      else if (pas.stok > 0) { r.k = "sedang"; r.ambil = pas.stok; r.beli = jml - pas.stok; r.t = "Ambil " + nomorRapi(pas.stok) + ", ajukan " + nomorRapi(r.beli); }
      else { r.k = "kurang"; r.t = "Stok habis: ajukan pengadaan"; r.ambil = 0; r.beli = jml; }
      hasil.push(r);
    });
    PS.cek = hasil;
    psIsiCek();
  }
  function psIsiCek() {
    var el = $("#ps-cek-hasil");
    if (!el) return;
    var h = PS.cek;
    if (!h) { el.innerHTML = ""; return; }
    if (!h.length) { el.innerHTML = '<div class="kosong"><p>Tulis dulu daftar barangnya, satu per baris.</p></div>'; return; }
    var ambil = h.filter(function (r) { return r.ambil > 0; }).length, beli = h.filter(function (r) { return r.beli > 0; }).length;
    el.innerHTML = '<section class="monev-kpi"><div class="kpi"><span class="kpi-angka">' + h.length + '</span><span class="kpi-label">barang diusulkan</span></div>' +
      '<div class="kpi baik"><span class="kpi-angka">' + ambil + '</span><span class="kpi-label">bisa diambil dari gudang</span></div>' +
      '<div class="kpi kurang"><span class="kpi-angka">' + beli + '</span><span class="kpi-label">perlu pengadaan</span></div></section>' +
      '<div class="tabel-gulir"><table class="tabel"><thead><tr><th>Usulan</th><th class="ka">Jumlah</th><th>Barang di gudang</th><th class="ka">Stok</th><th>Keputusan</th></tr></thead><tbody>' +
      h.map(function (r) {
        var x = r.barang;
        return "<tr><td>" + esc(r.minta) + '</td><td class="ka">' + (r.jumlah ? nomorRapi(r.jumlah) : '<span class="muted">—</span>') + "</td><td>" +
          (x ? "<b>" + esc(x.nama) + "</b>" + (x.kategori ? '<small class="ps-sub">' + esc(x.kategori) + "</small>" : "") : '<span class="muted">tidak ditemukan</span>') +
          (r.mirip.length ? '<small class="ps-sub">' + (x ? "atau: " : "mirip: ") + r.mirip.map(function (m) { return esc(m.nama) + " (" + nomorRapi(m.stok) + ")"; }).join(", ") + "</small>" : "") +
          '</td><td class="ka">' + (x ? nomorRapi(x.stok) + " " + esc(x.satuan || "") : "—") + '</td><td><span class="pil ' + r.k + '">' + esc(r.t) + "</span></td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<div class="monev-alat"><button class="tombol hantu kecil" type="button" data-aksi="ps-cek-salin">' + ic("copy") + "Salin hasil untuk PBJ</button>" +
      (ambil && !psExcel() ? '<button class="tombol kecil" type="button" data-aksi="ps-cek-ambil">' + ic("box") + "Ambil yang tersedia</button>" : "") + "</div>" +
      '<p class="st-catatan">' + ic("info") + "<span>Pencocokan memakai nama barang di tab STOK BARANG. Kalau barang yang dimaksud tertulis dengan nama lain, cek tab Stok barang sebelum memutuskan membeli.</span></p>";
  }
  function psCekTeks() {
    var h = PS.cek || [], d = new Date();
    var penuh = h.filter(function (r) { return r.ambil > 0 && !r.beli; }), sebagian = h.filter(function (r) { return r.ambil > 0 && r.beli > 0; }), beli = h.filter(function (r) { return !r.ambil; });
    function sat(r) { return r.barang && r.barang.satuan ? " " + r.barang.satuan : ""; }
    var t = "Cek stok persediaan (PINTU, " + d.getDate() + " " + BULAN_P[d.getMonth()] + " " + d.getFullYear() + ")\n";
    if (penuh.length) t += "\nCukup diambil dari gudang:\n" + penuh.map(function (r) { return "- " + r.barang.nama + ": " + nomorRapi(r.ambil) + sat(r) + " (stok " + nomorRapi(r.barang.stok) + ")"; }).join("\n") + "\n";
    if (sebagian.length) t += "\nSebagian dari gudang, sisanya diajukan:\n" + sebagian.map(function (r) { return "- " + r.barang.nama + ": minta " + nomorRapi(r.jumlah) + ", ambil " + nomorRapi(r.ambil) + ", ajukan " + nomorRapi(r.beli) + sat(r); }).join("\n") + "\n";
    if (beli.length) t += "\nPerlu pengadaan:\n" + beli.map(function (r) { return "- " + r.minta + ": " + nomorRapi(r.beli) + (r.barang ? sat(r) + " (" + r.barang.nama + " stok habis)" : " (tidak ada di gudang)"); }).join("\n") + "\n";
    return t.trim();
  }
  function psPasangCek() {
    var ta = $("#ps-cek-teks"), tunda;
    if (ta) ta.addEventListener("input", function () { clearTimeout(tunda); tunda = setTimeout(function () { simpanLokal(K_PS_CEK, ta.value); }, 400); });
    psIsiCek();
  }

  /* ---- tab 3: riwayat & form per tim ---- */
  function psHtmlRiwayat() {
    var d = PS.data;
    if (!d.tim.length) return '<div class="kosong"><p>Tab form permintaan tim tidak ditemukan di spreadsheet sumber.</p></div>';
    if (!PS.riwTim || !psTim(PS.riwTim)) PS.riwTim = (psTim(simpanLokal(K_PS_TIM) || "") || d.tim[0]).tab;
    if (!PS.riwBulan) PS.riwBulan = d.bulanKini;
    var t = psTim(PS.riwTim), blAda = Object.keys(t.bulan).map(Number).sort(function (a, b) { return a - b; });
    if (blAda.indexOf(PS.riwBulan) < 0) PS.riwBulan = blAda.indexOf(d.bulanKini) > -1 ? d.bulanKini : blAda[blAda.length - 1];
    var blok = t.bulan[PS.riwBulan];
    var rekap = d.tim.map(function (x) { var b = x.bulan[PS.riwBulan]; return { t: x, n: b ? b.baris.length : 0 }; });
    return '<div class="ps-alat"><label class="sr" for="ps-riw-tim">Tim kerja</label><select class="pilih" id="ps-riw-tim">' +
      d.tim.map(function (x) { return '<option value="' + esc(x.tab) + '"' + (x.tab === PS.riwTim ? " selected" : "") + ">" + esc(x.nama) + "</option>"; }).join("") + "</select>" +
      '<label class="sr" for="ps-riw-bulan">Bulan</label><select class="pilih" id="ps-riw-bulan">' +
      blAda.map(function (b) { return '<option value="' + b + '"' + (b === PS.riwBulan ? " selected" : "") + ">" + psBulanNama(b) + " " + d.tahun + "</option>"; }).join("") + "</select>" +
      (blok ? (t.gid != null && !psExcel() ? '<a class="tombol kecil" href="' + esc(psUrlPdf(t, PS.riwBulan)) + '" target="_blank" rel="noopener">' + ic("download") + "Unduh PDF form</a>" : "") +
        '<button class="tombol ' + (psExcel() ? "" : "hantu ") + 'kecil" type="button" data-aksi="ps-cetak">' + ic("download") + "Cetak / simpan PDF</button>" +
        '<a class="tombol hantu kecil" href="' + esc(psUrlSheet(t.gid, blok.mulai)) + '" target="_blank" rel="noopener">' + ic("sheet") + "Buka di spreadsheet</a>" : "") + "</div>" +
      '<div class="chips terang ps-rekap" role="group" aria-label="Jumlah permintaan per tim bulan ini">' +
      rekap.map(function (r) { return '<button class="chip" type="button" data-aksi="ps-riw-tim" data-nilai="' + esc(r.t.tab) + '" aria-pressed="' + (r.t.tab === PS.riwTim) + '">' + esc(r.t.nama) + " · " + r.n + "</button>"; }).join("") + "</div>" +
      (!blok ? '<div class="kosong"><p>Blok bulan ini belum ada di tab ' + esc(t.tab) + ".</p></div>"
        : !blok.baris.length ? '<div class="kosong"><p>Belum ada permintaan ' + esc(t.nama) + " di bulan " + psBulanNama(PS.riwBulan) + ".</p></div>"
        : '<div class="tabel-gulir"><table class="tabel"><thead><tr><th>No</th><th>Nama barang</th><th class="ka">Diminta</th><th class="ka">Disetujui</th><th>Satuan</th><th>Penerima</th><th>Tanggal</th><th class="hp-sembunyi">Keterangan</th></tr></thead><tbody>' +
          blok.baris.map(function (r) {
            return "<tr><td>" + r.no + "</td><td>" + esc(r.nama) + '</td><td class="ka">' + nomorRapi(r.diminta) + '</td><td class="ka">' + (r.disetujui == null ? '<span class="pil sedang">menunggu</span>' : nomorRapi(r.disetujui)) +
              "</td><td>" + esc(r.satuan || "—") + "</td><td>" + esc(r.penerima || "—") + "</td><td>" + esc(r.tanggal || "—") + '</td><td class="hp-sembunyi kg-ket">' + esc(r.ket || "—") + "</td></tr>";
          }).join("") + "</tbody></table></div>") +
      (blok ? '<p class="st-catatan">' + ic("info") + "<span>" + blok.baris.length + " baris permintaan" + (blok.kosong.length ? ", " + blok.kosong.length + " baris kosong" : "") +
        (psExcel() ? ". <b>Cetak / simpan PDF</b> menyusun form dari data di atas, lengkap dengan kolom tanda tangan."
          : ". Kalau baris habis, PINTU menambah baris di blok bulan itu. <b>Unduh PDF form</b> memakai form yang sama dengan yang dicetak petugas gudang, dan hanya bisa dibuka akun yang punya akses ke spreadsheet; <b>Cetak / simpan PDF</b> bisa dipakai semua pegawai.") + "</span></p>" : "") +
      '<div class="monev-alat">' + psAlatUmum() + "</div>";
  }
  function psPasangRiwayat() {
    var t = $("#ps-riw-tim"), b = $("#ps-riw-bulan");
    if (t) t.addEventListener("change", function () { PS.riwTim = t.value; renderPersediaan(); });
    if (b) b.addEventListener("change", function () { PS.riwBulan = +b.value; renderPersediaan(); });
  }

  /* ---- aksi ---- */
  function psSegar(tombol) {
    var label = tombol.innerHTML;
    tombol.disabled = true; tombol.textContent = "Memuat…";
    PS.muat = false;
    psMuat(function () {
      tombol.disabled = false; tombol.innerHTML = label;
      if (PS.galat) { toast(PS.galat, "alert"); PS.galat = ""; return; }
      renderPersediaan(); toast("Stok diperbarui dari spreadsheet", "check");
    }, true);
  }
  function psBarisBarang(nama, jumlah) {
    return '<div class="ps-baris-barang"><input class="ps-b-nama" list="ps-daftar-barang" placeholder="Ketik nama barang…" value="' + esc(nama || "") + '" aria-label="Nama barang" autocomplete="off">' +
      '<input class="ps-b-jml" type="number" min="1" step="1" inputmode="numeric" value="' + esc(jumlah || 1) + '" aria-label="Jumlah">' +
      '<button class="ikon-kecil" type="button" data-hapus-baris aria-label="Hapus barang ini">' + ic("x") + '</button><small class="ps-b-info"></small></div>';
  }
  function psInfoBaris(baris) {
    var x = psCari($(".ps-b-nama", baris).value), jml = +$(".ps-b-jml", baris).value, info = $(".ps-b-info", baris);
    if (!$(".ps-b-nama", baris).value.trim()) { info.textContent = ""; info.className = "ps-b-info"; return; }
    if (!x) { info.textContent = "Pilih nama barang dari daftar."; info.className = "ps-b-info galat-teks"; return; }
    info.textContent = x.stok > 0 ? "Stok " + nomorRapi(x.stok) + " " + (x.satuan || "") + (jml > x.stok ? ", jumlah melebihi stok" : "") : "Stok habis";
    info.className = "ps-b-info" + (x.stok <= 0 || jml > x.stok ? " galat-teks" : "");
  }
  function dialogExcel() {
    bukaDialog("<div>" + kepalaDlg("Pengambilan belum bisa dicatat", "Sumber persediaan saat ini file Excel (.xlsx).") +
      '<div class="dlg-isi"><p>Stok tetap bisa dilihat dan dicek, tetapi PINTU tidak bisa menulis ke file Excel, jadi pengambilan belum bisa dicatat dari sini. Sementara ini, ambil barang lewat petugas gudang seperti biasa.</p>' +
      (peranMin("pengelola")
        ? "<p><b>Supaya pencatatan jalan:</b></p><ol><li>Buka file Excel itu di Google Drive.</li><li>Pilih <b>File → Simpan sebagai Google Spreadsheet</b>. Google membuat salinan berformat Google Spreadsheet.</li>" +
          "<li>Bagikan salinan itu ke akun Google kantor sebagai <b>Editor</b>, dan minta petugas gudang mengisi salinan itu seterusnya (bukan file Excel lama).</li><li>Tempel link salinan di <b>Persediaan → Sumber data</b>.</li></ol>"
        : "<p>Pengelola PINTU perlu mengganti sumbernya ke versi Google Spreadsheet.</p>") +
      '</div><div class="dlg-kaki"><div></div><div class="dlg-kaki-kanan"><button class="tombol" type="button" data-aksi="tutup">Mengerti</button></div></div></div>', false);
  }
  /* Form permintaan siap cetak, disusun dari data di PINTU (berlaku juga untuk sumber Excel). */
  function psCetak() {
    var d = PS.data, t = psTim(PS.riwTim), blok = t && t.bulan[PS.riwBulan];
    if (!blok) return;
    var w = window.open("", "_blank");
    if (!w) { toast("Jendela cetak diblokir browser. Izinkan pop-up untuk PINTU, lalu coba lagi.", "alert"); return; }
    var bulan = psBulanNama(PS.riwBulan) + " " + d.tahun, kini = new Date(), kantor = ($("#kaki-kantor") && $("#kaki-kantor").textContent) || "BPS Kabupaten Kutai Kartanegara";
    var isi = blok.baris.map(function (r) {
      return '<tr><td class="c">' + r.no + "</td><td>" + esc(r.nama) + '</td><td class="c">' + nomorRapi(r.diminta) + '</td><td class="c">' + (r.disetujui == null ? "" : nomorRapi(r.disetujui)) +
        '</td><td class="c">' + esc(r.satuan || "") + "</td><td>" + esc(r.penerima || "") + '</td><td class="c">' + esc(r.tanggal || "") + "</td><td>" + esc(r.ket || "") + "</td></tr>";
    }).join("") || '<tr><td colspan="8" class="c">Belum ada permintaan pada bulan ini.</td></tr>';
    var css = "@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{font:11pt/1.35 Arial,Helvetica,sans-serif;color:#000;margin:0;padding:16px}" +
      "h1{font-size:14pt;text-align:center;margin:0;letter-spacing:.04em}.sub{text-align:center;margin:2px 0 14px}.meta{display:flex;justify-content:space-between;gap:12px;margin:0 0 8px}" +
      "table{width:100%;border-collapse:collapse;font-size:10pt}th,td{border:1px solid #000;padding:4px 5px;vertical-align:top}th{background:#eee;text-align:center}" +
      ".c{text-align:center}thead{display:table-header-group}tr{page-break-inside:avoid}.catatan{font-size:9pt;margin:6px 0 0}" +
      ".ttd{display:flex;justify-content:space-between;margin-top:28px;page-break-inside:avoid}.ttd div{width:42%;text-align:center}.ttd .garis{margin-top:64px}" +
      ".kaki{margin-top:24px;font-size:8.5pt;color:#444}.alat{text-align:right;margin:0 0 12px}.alat button{font:inherit;padding:6px 14px;cursor:pointer}" +
      "@media print{.alat{display:none}body{padding:0}}";
    w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>Form Permintaan ATK · " + esc(t.nama) + " · " + esc(bulan) + "</title><style>" + css + "</style></head><body>" +
      '<p class="alat"><button type="button" onclick="window.print()">Cetak / simpan PDF</button></p>' +
      "<h1>FORM PERMINTAAN ATK</h1><p class=\"sub\">" + esc(kantor) + "</p>" +
      '<div class="meta"><span>Tim kerja: <b>' + esc(t.nama) + "</b></span><span>Bulan: <b>" + esc(bulan) + "</b></span></div>" +
      '<table><thead><tr><th rowspan="2">No.</th><th rowspan="2">Nama Barang</th><th colspan="2">Banyaknya</th><th rowspan="2">Satuan</th><th rowspan="2">Penerima/ Pengguna</th><th rowspan="2">Tanggal</th><th rowspan="2">Keterangan</th></tr>' +
      "<tr><th>Diminta</th><th>Disetujui*</th></tr></thead><tbody>" + isi + "</tbody></table>" +
      '<p class="catatan">* Diisi petugas persediaan.</p>' +
      '<div class="ttd"><div>Yang meminta,<br>Tim ' + esc(t.nama) + '<p class="garis">(..............................)</p></div><div>Yang menyerahkan,<br>Petugas persediaan<p class="garis">(..............................)</p></div></div>' +
      '<p class="kaki">Disusun dari PINTU Kukar pada ' + kini.getDate() + " " + BULAN_P[kini.getMonth()] + " " + kini.getFullYear() + ", sumber: " + esc(d.sumber.nama || "Form Permintaan") + ".</p></body></html>");
    w.document.close();
    w.focus();
    setTimeout(function () { try { w.print(); } catch (e) { /* tombol Cetak tersedia di halaman */ } }, 400);
  }
  function dialogAmbil(isi) {
    var d = PS.data;
    if (!d || !d.sumber) return;
    if (psExcel()) { dialogExcel(); return; }
    if (!d.tim.length) { toast("Tab form permintaan tim tidak ditemukan di spreadsheet.", "alert"); return; }
    var timAwal = simpanLokal(K_PS_TIM) || "";
    var penerimaAwal = (S.saya && S.saya.nama) || "";
    var rows = (isi && isi.length ? isi : [{ nama: "", jumlah: 1 }]);
    bukaDialog('<form id="f-ps" novalidate>' + kepalaDlg("Ambil barang dari gudang", "Dicatat di form permintaan tim, bulan " + psBulanNama(d.bulanKini) + ". " + (d.setujuOtomatis ? "Stok langsung berkurang." : "Stok berkurang setelah petugas gudang mengisi kolom Disetujui.")) +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      '<div class="ps-dua"><div class="isian"><label for="ps-tim">Tim kerja</label><select id="ps-tim" required><option value="">Pilih tim…</option>' +
      d.tim.map(function (t) { return '<option value="' + esc(t.tab) + '"' + (t.tab === timAwal ? " selected" : "") + ">" + esc(t.nama) + "</option>"; }).join("") + "</select>" +
      '<small class="isian-ket">Dicatat atas nama tim yang meminta, supaya barang usulan satu tim tidak diambil tim lain.</small></div>' +
      '<div class="isian"><label for="ps-penerima">Penerima</label><input id="ps-penerima" list="ps-daftar-pegawai" value="' + esc(penerimaAwal) + '" maxlength="80" autocomplete="off" required>' +
      '<datalist id="ps-daftar-pegawai">' + (d.pegawai || []).map(function (n) { return '<option value="' + esc(n) + '"></option>'; }).join("") + "</datalist></div></div>" +
      '<div class="isian"><span class="label">Barang yang diambil</span><div id="ps-baris">' + rows.map(function (r) { return psBarisBarang(r.nama, r.jumlah); }).join("") + "</div>" +
      '<div><button class="tombol hantu kecil" type="button" id="ps-tambah">' + ic("plus") + "Tambah barang</button></div></div>" +
      '<datalist id="ps-daftar-barang">' + d.barang.filter(function (x) { return x.stok > 0; }).map(function (x) { return '<option value="' + esc(x.nama) + '">' + esc(nomorRapi(x.stok) + " " + (x.satuan || "")) + "</option>"; }).join("") + "</datalist>" +
      '<div class="isian"><label for="ps-catatan">Catatan (opsional)</label><input id="ps-catatan" maxlength="120" placeholder="mis. untuk pelatihan petugas SE2026"></div>' +
      "</div>" + kakiDlg("", "Catat pengambilan") + "</form>", true);
    var form = $("#f-ps"), wadah = $("#ps-baris");
    $$(".ps-baris-barang", wadah).forEach(psInfoBaris);
    wadah.addEventListener("input", function (e) { var b = e.target.closest(".ps-baris-barang"); if (b) psInfoBaris(b); });
    wadah.addEventListener("click", function (e) {
      var h = e.target.closest("[data-hapus-baris]");
      if (!h) return;
      if ($$(".ps-baris-barang", wadah).length > 1) h.closest(".ps-baris-barang").remove();
      else { var b = h.closest(".ps-baris-barang"); $(".ps-b-nama", b).value = ""; $(".ps-b-jml", b).value = 1; psInfoBaris(b); }
    });
    $("#ps-tambah").addEventListener("click", function () {
      if ($$(".ps-baris-barang", wadah).length >= 10) { toast("Paling banyak 10 barang sekali catat", "alert"); return; }
      wadah.insertAdjacentHTML("beforeend", psBarisBarang("", 1));
      var semua = $$(".ps-b-nama", wadah); semua[semua.length - 1].focus();
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(form, function () {
        var tim = $("#ps-tim").value, penerima = $("#ps-penerima").value.trim(), barang = [], jumlahPer = {};
        if (!tim) throw new Error("Pilih tim kerja.");
        if (!penerima) throw new Error("Isi nama penerima.");
        $$(".ps-baris-barang", wadah).forEach(function (b) {
          var nm = $(".ps-b-nama", b).value.trim(), j = Math.round(+$(".ps-b-jml", b).value);
          if (!nm) return;
          var x = psCari(nm);
          if (!x) throw new Error("“" + nm.slice(0, 50) + "” tidak ada di daftar stok. Pilih nama barang dari daftar.");
          if (!(j >= 1)) throw new Error("Jumlah " + x.nama + " harus 1 atau lebih.");
          jumlahPer[x.nama] = (jumlahPer[x.nama] || 0) + j;
          if (jumlahPer[x.nama] > x.stok) throw new Error("Stok " + x.nama + " tinggal " + nomorRapi(x.stok) + " " + (x.satuan || "") + ".");
          barang.push({ nama: x.nama, jumlah: j });
        });
        if (!barang.length) throw new Error("Pilih minimal satu barang.");
        return panggil("persediaanAmbil", { tim: tim, penerima: penerima, catatan: $("#ps-catatan").value, barang: barang }).then(function (res) {
          simpanLokal(K_PS_TIM, tim);
          PS.data = res.data || PS.data;
          PS.riwTim = tim; PS.riwBulan = res.bulan || PS.data.bulanKini;
          return res;
        });
      }).then(function (res) {
        if (!res) return;
        var n = (res.ditulis || []).length;
        toast(n + " barang dicatat di form " + (res.tim || "tim") + (res.setujuOtomatis ? ", stok sudah berkurang" : ""), "check");
        if (rute.nama === "persediaan") renderPersediaan();
      });
    });
  }
  function dialogPsSumber() {
    var d = PS.data || {}, s = d.sumber;
    bukaDialog('<form id="f-pss" novalidate>' + kepalaDlg("Sumber data persediaan", "Spreadsheet Form Permintaan dari petugas gudang: tab STOK BARANG, satu tab form per tim, dan tab NAMA PEGAWAI.") +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      '<div class="isian"><label for="pss-link">Link spreadsheet</label><input id="pss-link" type="url" value="' + esc(s && s.id ? "https://docs.google.com/spreadsheets/d/" + s.id + "/edit" : "") + '" placeholder="https://docs.google.com/spreadsheets/d/…">' +
      '<small class="isian-ket">Bagikan spreadsheet ke akun Google kantor sebagai <b>Editor</b> supaya pengambilan barang bisa dicatat. Dengan akses Pelihat, PINTU hanya menampilkan stok. ' +
      "File Excel (.xlsx) di Drive juga bisa dipakai, tetapi hanya dibaca: stok tampil, pengambilan tidak bisa dicatat. Link disimpan di database PINTU, tidak di GitHub.</small></div>" +
      '<label class="centang"><input type="checkbox" id="pss-setuju"' + (d.setujuOtomatis !== false ? " checked" : "") + "><span>Isi kolom <b>Disetujui</b> otomatis sama dengan jumlah diminta, sehingga stok langsung berkurang. Hilangkan centang kalau petugas gudang ingin menyetujui dulu.</span></label>" +
      "</div>" + kakiDlg("", "Simpan") + "</form>", false);
    var form = $("#f-pss");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      prosesForm(form, function () {
        var link = $("#pss-link").value.trim(), badan = { setujuOtomatis: $("#pss-setuju").checked };
        if (link && (!s || link.indexOf(s.id) < 0)) badan.sumber = link;
        if (!link && !(s && s.id)) throw new Error("Tempel link spreadsheet Form Permintaan.");
        return panggil("persediaanAtur", badan).then(function (res) { PS.data = res.data; PS.galat = ""; renderRute(); });
      }, "Sumber data persediaan tersimpan");
    });
  }

  /* =================================================================
     SATU BUKTI: bukti dukung evaluasi (ZI, PEKPPP, PPID, SAKIP)
     Instrumen: assets/js/evaluasi.js. Dokumen bersama: assets/js/bersama.js.
     Buktinya (tautan Drive) hanya ada di basis data PINTU, sheet "Bukti":
       syarat = nomor dokumen di butir itu; "" = satu berkas/folder untuk seluruh butir;
       butir "_rujukan" = berkas rujukan tingkat evaluasi.
     ================================================================= */
  var EV = { bukti: null, muat: false, galat: "", saring: "semua", q: "", tahun: 0, buka: {} };
  /* tutorial dua bagian: [judul, berkas video, gambar depan, lama putar] */
  var EV_VIDEO = [["Satu Bukti", "assets/video/satu-bukti.mp4", "assets/img/satu-bukti-video.jpg", "1:38"], ["Jalur bukti", "assets/video/jalur-bukti.mp4", "assets/img/jalur-bukti-video.jpg", "1:56"]];
  var EV_PDF = "assets/panduan/Panduan_Satu_Bukti_dan_Jalur_Bukti.pdf";
  var EV_URUT = ["zi", "pekppp", "ppid", "sakip"];
  var EV_STATUS = { belum: "Belum ada", folder: "Lewat folder", rinci: "Ada bukti" };

  function evSemua() { return window.PINTU_EVALUASI || []; }
  function evCari(id) { return evSemua().filter(function (e) { return e.id === id; })[0] || null; }
  function evAwalan(id) { return String(id || "").replace(/\d{4}$/, ""); }
  function evTahunKini() { return new Date().getFullYear(); }
  function evTahun() {
    var th = [];
    evSemua().forEach(function (e) { if (th.indexOf(e.tahun) < 0) th.push(e.tahun); });
    return th.sort(function (a, b) { return a - b; });
  }
  function evTahunPilih() {
    var semua = evTahun();
    if (!EV.tahun) EV.tahun = semua.indexOf(evTahunKini()) > -1 ? evTahunKini() : semua[semua.length - 1];
    return EV.tahun;
  }
  function evKelompok(e) {
    if (!e) return [];
    if (e.kelompok && e.kelompok.length) return e.kelompok;
    var induk = e.mengikuti ? evCari(e.mengikuti) : null;
    return induk ? (induk.kelompok || []) : [];
  }
  function evButirCari(evId, kode) {
    var e = evCari(evId), hasil = null;
    if (!e) return null;
    var asal = e.mengikuti ? evCari(e.mengikuti) || e : e;
    if (!asal._peta) {
      asal._peta = {};
      evKelompok(asal).forEach(function (k, i) { k.butir.forEach(function (b) { asal._peta[b.kode] = { b: b, k: k, i: i }; }); });
    }
    hasil = asal._peta[kode];
    return hasil || null;
  }
  /* kode yang enak dibaca: SAKIP 1b4 -> 1.b.4 */
  function evKode(evId, kode) { return evAwalan(evId) === "sakip" ? String(kode).replace(/^(\d)([abc])(\d+)$/, "$1.$2.$3") : kode; }
  function evNama(evId, kode) { var e = evCari(evId); return (e ? e.singkat : evId) + " " + evKode(evId, kode); }
  function evSlot(b) {
    return (b.syarat && b.syarat.length)
      ? b.syarat.map(function (t, i) { return { i: String(i), nama: t }; })
      : [{ i: "", nama: b.dd ? "Data dukung: " + b.dd : "Bukti dukung" }];
  }
  function evKunci(ev, butir, syarat) { return ev + "|" + butir + "|" + (syarat == null ? "" : syarat); }
  function evUrl(x) { return x.url || (x.jenis === "folder" ? "https://drive.google.com/drive/folders/" + x.berkas : "https://drive.google.com/file/d/" + x.berkas + "/view"); }
  function evBolehUbah(x) { return !x.oleh || (sesi && x.oleh === sesi.id) || peranMin("pengelola"); }

  function evMuat(lanjut) {
    if (EV.muat) return;
    EV.muat = true; EV.galat = "";
    panggil("bukti", {}).then(function (res) { EV.muat = false; EV.bukti = res.bukti || []; EV._peta = null; lanjut(); },
      function (err) {
        EV.muat = false;
        EV.galat = (err && err.message) || "Gagal memuat bukti dukung.";
        if (/Aksi tidak dikenal/i.test(EV.galat)) EV.galat = "Apps Script masih versi lama. Admin perlu menempel Kode.gs terbaru lalu Terapkan → Kelola deployment → Versi baru.";
        lanjut();
      });
  }
  function evPeta() {
    if (EV._peta && EV._peta.dari === EV.bukti) return EV._peta;
    var p = { dari: EV.bukti, slot: {}, berkas: {}, butir: {} };
    (EV.bukti || []).forEach(function (x) {
      var k = evKunci(x.evaluasi, x.butir, x.syarat), b = x.evaluasi + "|" + x.butir;
      (p.slot[k] = p.slot[k] || []).push(x);
      (p.butir[b] = p.butir[b] || []).push(x);
      if (x.butir !== "_rujukan") (p.berkas[x.berkas] = p.berkas[x.berkas] || []).push(x);
    });
    EV._peta = p;
    return p;
  }
  /* rinci = ada bukti untuk dokumen yang diminta; folder = baru ada folder untuk seluruh butir; belum = kosong */
  function evStatus(e, b, peta) {
    var baris = peta.butir[e.id + "|" + b.kode] || [], punya = b.syarat && b.syarat.length, terisi = {}, folder = 0;
    baris.forEach(function (x) { if (punya && x.syarat === "") folder++; else terisi[x.syarat] = 1; });
    var isi = Object.keys(terisi).length, situs = !!(b.situs && !e.mengikuti);
    return { isi: isi, dari: punya ? b.syarat.length : 1, folder: folder, situs: situs, st: isi || situs ? "rinci" : folder ? "folder" : "belum" };
  }
  function evHitung(e, peta) {
    var h = { butir: 0, rinci: 0, folder: 0, belum: 0, saran: 0 };
    evKelompok(e).forEach(function (k) {
      k.butir.forEach(function (b) {
        var s = evStatus(e, b, peta).st;
        h.butir++; h[s]++;
        if (s === "belum" && evSaranButir(e, b, peta).some(function (x) { return x.yakin; })) h.saran++;
      });
    });
    h.ada = h.rinci + h.folder;
    h.persen = h.butir ? Math.floor(h.ada * 100 / h.butir) : 0;
    return h;
  }
  function evBar(h, besar) {
    var w = function (n) { return h.butir ? (n * 100 / h.butir).toFixed(2) : 0; };
    return '<span class="sb-bar' + (besar ? " besar" : "") + '" role="img" aria-label="' + h.ada + " dari " + h.butir + ' butir sudah ada buktinya"><i class="rinci" style="width:' + w(h.rinci) + '%"></i><i class="folder" style="width:' + w(h.folder) + '%"></i></span>';
  }
  function evLegenda(h) {
    return '<span class="sb-legenda"><span><i class="rinci"></i>Ada bukti <b>' + angka(h.rinci) + '</b></span><span><i class="folder"></i>Lewat folder <b>' + angka(h.folder) + '</b></span><span><i></i>Belum ada <b>' + angka(h.belum) + "</b></span></span>";
  }
  function evGerbangMuat(v, lanjut) {
    if (EV.galat) {
      v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><p>' + esc(EV.galat) + '</p><p><button class="tombol" type="button" data-aksi="ev-ulang">Coba lagi</button></p></div></div>';
      return true;
    }
    v.innerHTML = '<div class="bungkus isi-halaman"><p class="gerbang-muat"><span class="putar" aria-hidden="true"></span>Memuat bukti dukung…</p></div>';
    evMuat(lanjut);
    return true;
  }

  /* ---- dokumen yang diminta di lebih dari satu butir ---- */
  function bbSemua() { return window.PINTU_BUKTI_BERSAMA || []; }
  function bbCari(id) { return bbSemua().filter(function (d) { return d.id === id; })[0] || null; }
  function bbPeta() {
    if (bbPeta._simpan) return bbPeta._simpan;
    var peta = {};
    bbSemua().forEach(function (d) {
      d.s.forEach(function (s) { var k = s[0] + "|" + s[1] + "|" + s[2]; (peta[k] = peta[k] || []).push({ d: d, tk: s[3] }); });
    });
    Object.keys(peta).forEach(function (k) { peta[k].sort(function (a, b) { return a.tk === b.tk ? b.d.s.length - a.d.s.length : a.tk < b.tk ? 1 : -1; }); });
    return (bbPeta._simpan = peta);
  }
  /* dokumen bersama untuk satu dokumen di butir; tingkat M (hanya mirip topik) tidak dipakai */
  function bbUntuk(evId, kode, syarat, tepat) {
    var p = bbPeta(), a = evAwalan(evId) + "|" + kode + "|", hasil = (p[a + syarat] || []).slice();
    if (syarat !== "" && !tepat) (p[a] || []).forEach(function (x) { hasil.push(x); });
    return hasil.filter(function (x) { return x.tk !== "M"; });
  }
  function bbTujuan(d, tahun) {
    return d.s.map(function (s) { return { evaluasi: s[0] + tahun, butir: s[1], syarat: s[2], tk: s[3], alasan: s[4] || "" }; })
      .filter(function (t) { return !!evButirCari(t.evaluasi, t.butir); });
  }
  function bbHitung(d, tahun, peta) {
    var h = { butir: 0, rinci: 0, folder: 0, belum: 0 }, lihat = {}, per = {};
    bbTujuan(d, tahun).forEach(function (t) {
      if (t.tk === "M") return;
      var k = t.evaluasi + "|" + t.butir;
      if (lihat[k]) return;
      lihat[k] = 1; h.butir++; per[evAwalan(t.evaluasi)] = (per[evAwalan(t.evaluasi)] || 0) + 1;
      h[evStatus(evCari(t.evaluasi), evButirCari(t.evaluasi, t.butir).b, peta).st]++;
    });
    h.ada = h.rinci + h.folder; h.per = per;
    return h;
  }
  /* berkas ini dokumen apa? irisan dokumen bersama dari semua butir tempat ia terpasang, supaya saran tidak salah dokumen */
  function bbDokBerkas(berkas, peta) {
    var c = peta.dok || (peta.dok = {});
    if (c[berkas]) return c[berkas];
    var iris = null, gabung = {};
    (peta.berkas[berkas] || []).forEach(function (y) {
      var b = evButirCari(y.evaluasi, y.butir), set = {};
      if (!b) return;
      (y.syarat === "" && b.b.syarat ? evSlot(b.b).map(function (s) { return s.i; }).concat("") : [y.syarat]).forEach(function (i) { bbUntuk(y.evaluasi, y.butir, i).forEach(function (x) { set[x.d.id] = 1; }); });
      Object.keys(set).forEach(function (k) { gabung[k] = (gabung[k] || 0) + 1; });
      if (!iris) iris = set; else Object.keys(iris).forEach(function (k) { if (!set[k]) delete iris[k]; });
    });
    if (iris && !Object.keys(iris).length) {
      var top = 0; Object.keys(gabung).forEach(function (k) { top = Math.max(top, gabung[k]); });
      Object.keys(gabung).forEach(function (k) { if (gabung[k] === top) iris[k] = 1; });
    }
    return (c[berkas] = iris || {});
  }
  /* berkas yang sudah terpasang di butir lain untuk dokumen yang sama; yang paling pasti didahulukan */
  function evSaranSlot(e, b, syarat, peta, tepat) {
    var hasil = [], lihat = {};
    bbUntuk(e.id, b.kode, syarat, tepat).forEach(function (x) {
      bbTujuan(x.d, e.tahun).forEach(function (t) {
        if (t.tk === "M" || t.evaluasi === e.id && t.butir === b.kode) return;
        (peta.butir[t.evaluasi + "|" + t.butir] || []).forEach(function (y) {
          var bt = evButirCari(t.evaluasi, t.butir).b, umum = y.syarat === "" && bt.syarat && bt.syarat.length;
          if (!umum && t.syarat !== "" && y.syarat !== t.syarat) return;
          if (lihat[y.berkas] || !bbDokBerkas(y.berkas, peta)[x.d.id]) return;
          lihat[y.berkas] = 1;
          hasil.push({ x: y, d: x.d, yakin: x.tk === "Y" && t.tk === "Y", nilai: (umum ? 0 : 4) + (x.tk === "Y" ? 2 : 0) + (t.tk === "Y" ? 1 : 0) });
        });
      });
    });
    return hasil.sort(function (a, c) { return c.nilai - a.nilai; });
  }
  function evSaranButir(e, b, peta) {
    var semua = [];
    evSlot(b).forEach(function (s) { if (!semua.length) semua = evSaranSlot(e, b, s.i, peta); });
    return semua;
  }

  /* ---- halaman depan ---- */
  function evKepala(tab) {
    var jalur = tab === "jalur";
    return '<section class="kepala-halaman"><div class="bungkus' + (jalur ? " jb-lebar" : "") + '"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span>' +
      (jalur ? '<a href="#/evaluasi">Satu Bukti</a><span aria-hidden="true">/</span>Jalur bukti' : "Satu Bukti") + "</p>" +
      "<h1>Satu Bukti</h1><p class=\"kepala-sub\">" + (jalur
        ? "Satu dokumen dipakai di butir mana saja? Pilih dokumennya, lalu pasang berkasnya sekaligus."
        : "Pasang satu berkas, semua butir ZI, PEKPPP, PPID, dan SAKIP yang memintanya ikut terisi.") + "</p>" +
      '<nav class="st-tab" aria-label="Bagian Satu Bukti">' +
      '<a href="#/evaluasi"' + (!jalur ? ' class="aktif" aria-current="page"' : "") + ">" + ic("clipboard") + "Kelengkapan</a>" +
      '<a href="#/evaluasi/jalur"' + (jalur ? ' class="aktif" aria-current="page"' : "") + ">" + ic("map") + "Jalur bukti</a>" +
      (EV_VIDEO ? '<button type="button" data-aksi="ev-video">' + ic("play") + "Tutorial</button>" : "") + "</nav></div></section>";
  }
  function renderJalur() {
    var v = $("#v-evaluasi"), host = $("#jb-host");
    if (!EV.bukti && !EV.galat && !EV.muat) evMuat(function () { if (rute.nama === "evaluasi" && rute.arg === "jalur") renderJalur(); });
    if (!host || !v.contains(host)) {
      v.innerHTML = evKepala("jalur") + '<div class="bungkus jb-lebar isi-halaman"><div id="jb-host"></div></div>';
      host = $("#jb-host");
    }
    if (!window.PintuJalur) { host.innerHTML = '<div class="kosong"><p>Modul peta jalur belum termuat. Muat ulang halaman.</p></div>'; return; }
    if (window.PintuJalur.sambung) window.PintuJalur.sambung({
      siap: function () { return !!EV.bukti; },
      tahun: evTahunPilih,
      status: function (awalan, kode) {
        var e = evCari(awalan + evTahunPilih()), b = e && evButirCari(e.id, kode);
        return b ? { st: evStatus(e, b.b, evPeta()).st, url: "#/evaluasi/" + e.id + "/" + kode } : null;
      },
      pasang: function (id) { dialogBukti({ bersama: id, tahun: evTahunPilih() }); }
    });
    window.PintuJalur.tampil(host, rute.sub);
  }
  function evPilihTahun(kini) {
    return '<div class="sb-tahun" role="group" aria-label="Tahun evaluasi">' + evTahun().map(function (th) {
      return '<button type="button" data-aksi="ev-tahun" data-tahun="' + th + '" aria-pressed="' + (th === kini) + '">' + th + "</button>";
    }).join("") + "</div>";
  }
  function renderEvaluasiPilih() {
    if (rute.nama === "evaluasi" && rute.arg === "jalur") { renderJalur(); return; }
    var v = $("#v-evaluasi");
    if (!EV.bukti) { evGerbangMuat(v, renderEvaluasiPilih); return; }
    var peta = evPeta(), th = evTahunPilih(), jml = { butir: 0, rinci: 0, folder: 0, belum: 0, ada: 0, saran: 0 };
    var kartu = evSemua().filter(function (e) { return e.tahun === th; }).map(function (e) {
      var h = evHitung(e, peta);
      Object.keys(jml).forEach(function (k) { jml[k] += h[k]; });
      return '<a class="sb-kartu ev-' + evAwalan(e.id) + '" href="#/evaluasi/' + esc(e.id) + '"><span class="sb-kartu-atas"><span class="sb-tag">' + esc(e.singkat) + '</span><b class="sb-persen">' + h.persen + "%</b></span>" +
        '<span class="sb-kartu-nama">' + esc(e.nama) + "</span>" + evBar(h) +
        "<small>" + angka(h.ada) + " dari " + angka(h.butir) + " butir sudah ada buktinya</small>" +
        '<span class="sb-kartu-kaki">' + (h.belum ? "<b>" + angka(h.belum) + "</b> belum ada" + (h.saran ? " · " + angka(h.saran) + " bisa otomatis" : "") : "Semua butir ada buktinya") + ic("arrowR") + "</span></a>";
    }).join("");
    var dok = bbSemua().map(function (d) { return { d: d, h: bbHitung(d, th, peta), ev: 0 }; });
    dok.forEach(function (x) { x.ev = Object.keys(x.h.per).length; });
    dok.sort(function (a, b) { return b.h.belum - a.h.belum || b.h.butir - a.h.butir; });
    v.innerHTML = evKepala("evaluasi") + '<div class="bungkus isi-halaman sb">' +
      '<button type="button" class="sb-mulai" data-aksi="ev-baru"><span class="sb-mulai-kotak">' + ic("search") + '<span>Cari berkas di Drive, atau tempel tautannya</span></span><span class="tombol">' + ic("plus") + "Pasang berkas</span></button>" +
      evOtoKartu(th, "", peta) +
      '<div class="sb-atas">' + evPilihTahun(th) + '<button class="tombol hantu kecil" type="button" data-aksi="ev-rekap" data-tahun="' + th + '">' + ic("download") + "Unduh rekap Excel</button></div>" +
      '<section class="sb-total"><p class="st-label">Kelengkapan bukti ' + th + "</p><p class=\"sb-besar\"><b>" + angka(jml.ada) + "</b> dari " + angka(jml.butir) + " butir sudah ada buktinya</p>" + evBar(jml, true) + evLegenda(jml) + "</section>" +
      '<div class="sb-grid">' + kartu + "</div>" +
      (dok.length && dok[0].h.belum ? '<section class="bb-blok"><div class="bb-kepala"><h2>' + ic("copy") + "Kerjakan ini dulu, hasilnya paling banyak</h2></div>" +
      '<p class="bb-ket">Satu dokumen di bawah ini langsung mengisi beberapa butir kosong sekaligus.</p>' +
      '<ul class="bb-daftar">' + dok.slice(0, 6).filter(function (x) { return x.h.belum; }).map(function (x) {
        return '<li class="bb-baris"><span class="bb-angka"><b>' + x.h.belum + '</b>butir</span><div class="bb-teks"><p class="bb-nama"><a href="#/evaluasi/jalur/dok/' + esc(x.d.id) + '">' + esc(x.d.nama) + "</a></p>" +
          '<p class="bb-chip">' + EV_URUT.filter(function (a) { return x.h.per[a]; }).map(function (a) { return '<span class="pil bb-lke ev-' + a + '">' + esc(evCari(a + th).singkat) + " " + x.h.per[a] + "</span>"; }).join("") + "</p></div>" +
          '<button class="tombol hantu kecil" type="button" data-aksi="bb-pasang" data-id="' + esc(x.d.id) + '" data-tahun="' + th + '">' + ic("plus") + "Pasang</button></li>";
      }).join("") + "</ul>" : '<section class="bb-blok">') + '<p class="bb-semua"><a href="#/evaluasi/jalur">Lihat semua ' + bbSemua().length + " dokumen di Jalur bukti</a></p></section>" +
      '<p class="st-catatan">Berkasnya tetap di Google Drive kantor. PINTU hanya mencatat berkas mana dipakai untuk butir apa, dan siapa yang boleh membuka tetap diatur di Drive.</p></div>';
  }

  /* ---- halaman satu evaluasi ---- */
  function evBarisBukti(x, peta) {
    var lain = (peta.berkas[x.berkas] || []).filter(function (y) { return y.evaluasi !== x.evaluasi || y.butir !== x.butir; });
    var di = lain.slice(0, 3).map(function (y) { return evNama(y.evaluasi, y.butir); }).join(", ") + (lain.length > 3 ? " +" + (lain.length - 3) : "");
    var id = esc(x.id), tb = function (aksi, ikon, teks) { return '<button class="ikon-kecil" type="button" data-aksi="' + aksi + '" data-id="' + id + '" title="' + teks + '" aria-label="' + teks + '">' + ic(ikon) + "</button>"; };
    return '<li class="ev-bukti"><a href="' + esc(evUrl(x)) + '" target="_blank" rel="noopener">' + ic(x.jenis === "folder" ? "folder" : "file") +
      "<span><b>" + esc(x.judul) + "</b>" + (x.catatan ? "<small>" + esc(x.catatan) + "</small>" : "") +
      (lain.length ? '<small class="ev-pakai">' + ic("copy") + "Dipakai juga di " + esc(di) + "</small>" : "") + "</span></a>" +
      '<span class="st-aksi">' + tb("ev-sebar", "copy", "Pasang berkas ini di butir lain") + (evBolehUbah(x) ? tb("ev-ubah", "pencil", "Ubah keterangan") + tb("ev-lepas", "trash", "Lepas berkas") : "") + "</span></li>";
  }
  function evTombolPasang(e, b, sl, teks) {
    return '<button class="tombol hantu kecil" type="button" data-aksi="ev-pasang" data-ev="' + esc(e.id) + '" data-butir="' + esc(b.kode) + '" data-syarat="' + esc(sl.i) + '" data-nama="' + esc(sl.nama) + '" aria-label="' + esc(teks + ": " + b.kode + ", " + sl.nama) + '">' + ic("plus") + teks + "</button>";
  }
  /* berapa butir kosong lain yang ikut terisi kalau dokumen ini dipasang */
  function evSekalian(e, b, syarat, peta) {
    var c = peta.kosong || (peta.kosong = {}), top = null;
    bbUntuk(e.id, b.kode, syarat).forEach(function (x) {
      var k = x.d.id + e.tahun, l = {};
      if (x.tk !== "Y") return;
      if (!c[k]) { evTujuanDok(x.d, e.tahun, "", "", peta).isi.forEach(function (t) { l[t.evaluasi + "|" + t.butir] = 1; }); c[k] = l; }
      var n = Object.keys(c[k]).length - (c[k][e.id + "|" + b.kode] ? 1 : 0);
      if (n > 0 && (!top || n > top.n)) top = { d: x.d, n: n };
    });
    return top ? [top] : [];
  }
  function evButirHtml(e, b, peta) {
    var s = evStatus(e, b, peta), punya = b.syarat && b.syarat.length, slot = evSlot(b), lalu = e.mengikuti;
    var umum = punya ? peta.slot[evKunci(e.id, b.kode, "")] || [] : [], saran = s.st === "belum" ? evSaranButir(e, b, peta) : [];
    var lama = lalu ? (peta.butir[lalu + "|" + b.kode] || []) : [];
    var cari = (b.kode + " " + evKode(e.id, b.kode) + " " + b.judul + " " + (b.induk || "") + " " + slot.map(function (x) { return x.nama; }).join(" ")).toLowerCase();
    var html = '<article class="ev-butir st-' + s.st + '" id="b-' + esc(b.kode) + '" data-st="' + s.st + '" data-saran="' + (saran.some(function (x) { return x.yakin; }) ? 1 : 0) + '" data-cari="' + esc(cari) + '">' +
      '<div class="ev-kepala"><span class="ev-kode">' + esc(evKode(e.id, b.kode)) + '</span><div><p class="ev-judul">' + esc(b.judul) + "</p>" +
      (b.induk ? '<p class="ev-induk">' + esc(b.induk) + "</p>" : "") + (b.kriteria ? '<p class="ev-induk">Kriteria: ' + esc(b.kriteria) + "</p>" : "") + "</div>" +
      '<span class="pil ev-pil-' + s.st + '">' + EV_STATUS[s.st] + (punya && s.isi ? " " + s.isi + "/" + s.dari : "") + "</span></div>";
    if (umum.length) html += '<ul class="ev-daftar ev-umum">' + umum.map(function (x) { return evBarisBukti(x, peta); }).join("") + "</ul>";
    html += '<ul class="ev-slot">' + slot.map(function (sl) {
      var isi = peta.slot[evKunci(e.id, b.kode, sl.i)] || [], dok = isi.length ? [] : evSekalian(e, b, sl.i, peta);
      return '<li class="' + (isi.length || (!punya && s.situs) ? "ev-ada" : "ev-belum") + '"><div class="ev-baris"><p class="ev-syarat"><i class="ev-titik" aria-hidden="true"></i><span>' + esc(sl.nama) +
        dok.map(function (x) { return ' <a class="pil bb-pil" href="#/evaluasi/jalur/dok/' + esc(x.d.id) + '" title="' + esc(x.d.nama) + ': lihat semua butirnya">' + ic("copy") + "sekalian mengisi " + x.n + " butir lain</a>"; }).join("") + "</span></p>" +
        evTombolPasang(e, b, sl, isi.length ? "Tambah" : "Pasang") + "</div>" +
        (!punya && s.situs ? '<ul class="ev-daftar"><li class="ev-bukti ev-situs"><a href="' + esc(b.situs) + '" target="_blank" rel="noopener">' + ic("globe") + "<span><b>" + esc(b.situs.replace(/^https?:\/\/(www\.)?/, "")) + "</b><small>Halaman publik yang diisikan di kuesioner</small></span></a></li></ul>" : "") +
        (isi.length ? '<ul class="ev-daftar">' + isi.map(function (x) { return evBarisBukti(x, peta); }).join("") + "</ul>" : "") + "</li>";
    }).join("") + "</ul>";
    if (saran.length) html += '<div class="ev-saran"><p>' + ic("copy") + "Berkasnya sudah ada, tinggal dipakai:</p><ul>" + saran.slice(0, 2).map(function (q) {
      return '<li><a href="' + esc(evUrl(q.x)) + '" target="_blank" rel="noopener"><b>' + esc(evNama(q.x.evaluasi, q.x.butir)) + "</b> " + esc(q.x.judul) + "<small>" + esc(q.d.nama) + "</small></a>" +
        '<button class="tombol kecil" type="button" data-aksi="ev-pakai" data-id="' + esc(q.x.id) + '" data-ev="' + esc(e.id) + '" data-butir="' + esc(b.kode) + '" data-dok="' + esc(q.d.id) + '">Pakai</button></li>';
    }).join("") + "</ul></div>";
    if (lama.length && s.st === "belum") html += '<div class="ev-saran ev-lama"><p>' + ic("clock") + "Bukti tahun " + evCari(lalu).tahun + " untuk butir ini:</p><ul>" + lama.slice(0, 3).map(function (x) {
      return '<li><a href="' + esc(evUrl(x)) + '" target="_blank" rel="noopener"><b>' + esc(x.judul) + "</b><small>" + esc(x.catatan || "Cek dulu tahunnya sebelum dipakai lagi") + "</small></a>" +
        '<button class="tombol hantu kecil" type="button" data-aksi="ev-pakai" data-id="' + esc(x.id) + '" data-ev="' + esc(e.id) + '" data-butir="' + esc(b.kode) + '" data-syarat="' + esc(x.syarat) + '">Pakai lagi</button></li>';
    }).join("") + "</ul></div>";
    if (punya) html += '<p class="ev-folder"><button type="button" class="tautan-kecil" data-aksi="ev-pasang" data-ev="' + esc(e.id) + '" data-butir="' + esc(b.kode) + '" data-syarat="" data-nama="Folder untuk seluruh butir">' + ic("folder") + "Pasang satu folder untuk seluruh butir ini</button></p>";
    return html + "</article>";
  }
  function renderEvaluasi(id) {
    var v = $("#v-evaluasi"), e = evCari(id);
    if (!e) { v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><p>Evaluasi tidak dikenal.</p><p><a class="tombol" href="#/evaluasi">Kembali</a></p></div></div>'; return; }
    if (!EV.bukti) { evGerbangMuat(v, function () { renderEvaluasi(id); }); return; }
    if (EV.terakhir !== id) { EV.terakhir = id; EV.q = ""; EV.saring = "semua"; EV.sorot = ""; }   /* saringan tidak terbawa antar evaluasi */
    EV.tahun = e.tahun;
    var peta = evPeta(), h = evHitung(e, peta), buka = EV.buka[id] = EV.buka[id] || {}, tuju = rute.sub && evButirCari(id, rute.sub);
    if (tuju && EV.sorot !== id + rute.sub) { buka[tuju.i] = 1; EV.saring = "semua"; EV.q = ""; }
    var kel = evKelompok(e), ruj = peta.butir[id + "|_rujukan"] || [];
    if (!Object.keys(buka).length && kel.length) {   /* pertama kali: buka kelompok pertama yang masih kosong */
      var awal = 0;
      kel.some(function (k, i) { if (k.butir.some(function (b) { return evStatus(e, b, peta).st === "belum"; })) { awal = i; return true; } return false; });
      buka[awal] = 1;
    }
    var lainTh = evTahun().filter(function (t) { return evCari(evAwalan(id) + t); });
    v.innerHTML =
      '<section class="kepala-halaman ev-' + evAwalan(id) + '"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span><a href="#/evaluasi">Satu Bukti</a><span aria-hidden="true">/</span>' + esc(e.singkat) + " " + e.tahun + "</p>" +
      "<h1>" + esc(e.nama) + " " + e.tahun + "</h1>" + (e.ket ? '<p class="kepala-sub">' + esc(e.ket) + "</p>" : "") + "</div></section>" +
      '<div class="bungkus isi-halaman sb">' +
      '<div class="sb-atas"><div class="sb-tahun" role="group" aria-label="Tahun evaluasi">' + lainTh.map(function (t) { return '<a href="#/evaluasi/' + evAwalan(id) + t + '"' + (t === e.tahun ? ' aria-current="page"' : "") + ">" + t + "</a>"; }).join("") + "</div></div>" + evOtoKartu(e.tahun, id, peta) +
      '<section class="sb-total"><p class="st-label">Kelengkapan</p><p class="sb-besar"><b>' + angka(h.ada) + "</b> dari " + angka(h.butir) + " butir sudah ada buktinya</p>" + evBar(h, true) + evLegenda(h) + '<div class="sb-aksi">' + (h.belum ? '<button class="tombol hantu kecil" type="button" data-aksi="ev-salin" data-id="' + esc(id) + '">' + ic("copy") + "Salin yang belum ada</button>" : "") +
      '<button class="tombol hantu kecil" type="button" data-aksi="ev-rekap" data-id="' + esc(id) + '">' + ic("download") + "Unduh rekap Excel</button></div></section>" +
      '<div class="sb-rujukan"><b>Rujukan</b>' + ruj.map(function (x) {
        return '<span class="sb-ruj"><a href="' + esc(evUrl(x)) + '" target="_blank" rel="noopener">' + ic(x.jenis === "folder" ? "folder" : "file") + esc(x.judul) + "</a>" +
          (evBolehUbah(x) ? '<button class="ikon-kecil" type="button" data-aksi="ev-lepas" data-id="' + esc(x.id) + '" title="Lepas rujukan" aria-label="Lepas rujukan ' + esc(x.judul) + '">' + ic("x") + "</button>" : "") + "</span>";
      }).join("") + '<button type="button" class="tautan-kecil" data-aksi="ev-pasang" data-ev="' + esc(id) + '" data-butir="_rujukan" data-syarat="" data-nama="">' + ic("plus") + (ruj.length ? "Tambah" : "Tambah LKE, kuesioner, atau folder rujukan") + "</button></div>" +
      '<div class="ev-alat"><div class="ev-saring" role="group" aria-label="Saring butir">' +
      [["semua", "Semua", h.butir], ["belum", "Belum ada", h.belum], ["saran", "Bisa otomatis", h.saran], ["folder", "Lewat folder", h.folder], ["rinci", "Ada bukti", h.rinci]].filter(function (x) { return x[0] === "semua" || x[2] || EV.saring === x[0]; }).map(function (x) {
        return '<button class="tombol hantu kecil" type="button" data-aksi="ev-saring" data-nilai="' + x[0] + '" aria-pressed="' + (EV.saring === x[0]) + '">' + x[1] + " <span>" + angka(x[2]) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="kotak-saring ev-cari">' + ic("search") + '<input id="ev-q" type="search" placeholder="Cari butir atau nama dokumen" value="' + esc(EV.q) + '" aria-label="Cari butir"></div></div>' +
      kel.map(function (k, i) {
        var n = { butir: 0, rinci: 0, folder: 0, belum: 0 };
        k.butir.forEach(function (b) { n.butir++; n[evStatus(e, b, peta).st]++; });
        n.ada = n.rinci + n.folder;
        return '<details class="ev-kelompok" data-k="' + i + '"' + (buka[i] ? " open" : "") + "><summary><span class=\"ev-kel-nama\">" + esc(k.nama) + (k.bobot ? ' <small>bobot ' + esc(k.bobot) + "%</small>" : "") + "</span>" + evBar(n) +
          '<span class="ev-kel-n">' + n.ada + "/" + n.butir + "</span>" + ic("chevron") + "</summary>" + k.butir.map(function (b) { return evButirHtml(e, b, peta); }).join("") + "</details>";
      }).join("") +
      '<div class="kosong ev-kosong" hidden><p>Tidak ada butir yang cocok dengan saringan ini.</p></div>' +
      '<p class="st-catatan">Berkasnya tetap di Google Drive kantor. Siapa yang boleh membuka diatur di Drive, bukan dari PINTU.</p></div>';
    $$("#v-evaluasi details.ev-kelompok").forEach(function (d) {
      d.addEventListener("toggle", function () { if (!EV.saringAktif) { if (d.open) buka[d.getAttribute("data-k")] = 1; else delete buka[d.getAttribute("data-k")]; } });
    });
    saringEvaluasi();
    if (tuju && EV.sorot !== id + rute.sub) {
      EV.sorot = id + rute.sub;
      setTimeout(function () { var el = document.getElementById("b-" + rute.sub); if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("sorot"); setTimeout(function () { el.classList.remove("sorot"); }, 2600); } }, 60);
    }
  }
  function saringEvaluasi() {
    var q = (EV.q || "").trim().toLowerCase(), kata = q.split(/\s+/).filter(Boolean), tampak = 0, aktif = EV.saring !== "semua" || !!q, buka = EV.buka[EV.terakhir] || {};
    EV.saringAktif = true;
    $$("#v-evaluasi details.ev-kelompok").forEach(function (sec) {
      var n = 0;
      $$(".ev-butir", sec).forEach(function (el) {
        var ok = EV.saring === "semua" || (EV.saring === "saran" ? el.getAttribute("data-saran") === "1" : el.getAttribute("data-st") === EV.saring);
        if (ok && q) { var c = el.getAttribute("data-cari") || ""; ok = kata.every(function (w) { return c.indexOf(w) > -1; }); }
        el.hidden = !ok; if (ok) n++;
      });
      sec.hidden = !n; tampak += n;
      sec.open = aktif ? n > 0 : !!buka[sec.getAttribute("data-k")];
    });
    setTimeout(function () { EV.saringAktif = aktif; }, 0);   /* peristiwa toggle datang belakangan */
    var kosong = $("#v-evaluasi .ev-kosong");
    if (kosong) kosong.hidden = tampak > 0;
    $$("#v-evaluasi [data-aksi=\"ev-saring\"]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-nilai") === EV.saring ? "true" : "false"); });
  }
  function evGambarUlang() { var y = window.scrollY; renderRute(); window.scrollTo(0, y); }

  function evLepas(tombol) {
    var id = tombol.getAttribute("data-id");
    if (!id) return;
    var ini = (EV.bukti || []).filter(function (x) { return x.id === id; })[0], sama = ini && ini.butir !== "_rujukan" ? (evPeta().berkas[ini.berkas] || []).filter(evBolehUbah) : [];
    if (sama.length > 1) { dialogLepas(ini, sama); return; }
    if (tombol.getAttribute("data-yakin") !== "1") {
      tombol.setAttribute("data-yakin", "1");
      tombol.classList.add("yakin");
      tombol.title = "Klik sekali lagi untuk melepas";
      setTimeout(function () { tombol.removeAttribute("data-yakin"); tombol.classList.remove("yakin"); tombol.title = "Lepas berkas"; }, 4000);
      toast("Klik sekali lagi untuk melepas berkas ini", "alert");
      return;
    }
    tombol.disabled = true;
    panggil("buktiHapus", { id: id }).then(function (res) {
      EV.bukti = res.data ? res.data.bukti : res.bukti;
      evGambarUlang();
      toast("Berkas dilepas. Berkas aslinya di Drive tidak dihapus.", "check");
    }, function (err) {
      tombol.disabled = false;
      toast((err && err.message) || "Gagal melepas berkas.", "alert");
    });
  }

  function dialogLepas(ini, sama) {
    bukaDialog('<form id="f-lepas">' + kepalaDlg("Lepas berkas", esc(ini.judul)) + '<div class="dlg-isi"><p class="galat" hidden></p><p class="pb-bantu">Berkas ini dipakai di ' + sama.length + " butir. Berkas aslinya di Drive tidak dihapus.</p>" +
      '<label class="pb-serentak"><input type="radio" name="lepas" value="satu" checked><span><b>Hanya dari ' + esc(evNama(ini.evaluasi, ini.butir)) + "</b><small>Butir lain tetap memakainya.</small></span></label>" +
      '<label class="pb-serentak"><input type="radio" name="lepas" value="semua"><span><b>Dari semua ' + sama.length + " butir</b><small>" + esc(sama.slice(0, 6).map(function (x) { return evNama(x.evaluasi, x.butir); }).join(", ") + (sama.length > 6 ? ", dan lainnya" : "")) + "</small></span></label></div>" + kakiDlg("", "Lepas") + "</form>");
    var form = $("#f-lepas");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var ids = form.elements.lepas.value === "semua" ? sama.map(function (x) { return x.id; }) : [ini.id];
      prosesForm(form, function () { return panggil("buktiHapus", { ids: ids }).then(function (res) { EV.bukti = (res.data && res.data.bukti ? res.data : res).bukti; evGambarUlang(); }); }, "Dilepas dari " + ids.length + " butir. Berkas aslinya di Drive tetap ada.");
    });
  }

  /* ---- rekap ---- */
  function evRekapBaris(e, peta) {
    var baris = [];
    evKelompok(e).forEach(function (k) {
      k.butir.forEach(function (b) {
        var s = evStatus(e, b, peta), punya = b.syarat && b.syarat.length;
        if (punya) (peta.slot[evKunci(e.id, b.kode, "")] || []).forEach(function (x) { baris.push([k.nama, evKode(e.id, b.kode), b.judul, "(seluruh butir)", "Lewat folder", x.judul, evUrl(x), x.catatan]); });
        evSlot(b).forEach(function (sl) {
          var isi = peta.slot[evKunci(e.id, b.kode, sl.i)] || [];
          if (!punya && s.situs) baris.push([k.nama, evKode(e.id, b.kode), b.judul, sl.nama, "Ada bukti", "Halaman publik", b.situs, ""]);
          if (isi.length) isi.forEach(function (x) { baris.push([k.nama, evKode(e.id, b.kode), b.judul, sl.nama, "Ada bukti", x.judul, evUrl(x), x.catatan]); });
          else if (!(!punya && s.situs)) baris.push([k.nama, evKode(e.id, b.kode), b.judul, sl.nama, s.folder ? "Cek di folder butir" : "Belum ada", "", "", ""]);
        });
      });
    });
    return baris;
  }
  function evUnduhRekap(id, tahun) {
    if (!window.PintuXlsx) { toast("Modul Excel belum termuat. Muat ulang halaman.", "alert"); return; }
    var peta = evPeta(), daftar = evSemua().filter(function (e) { return id ? e.id === id : e.tahun === +tahun; });
    var kolom = [["Kelompok", 30], ["Kode", 9], ["Butir", 52], ["Dokumen yang diminta", 46], ["Status", 17], ["Berkas terpasang", 36], ["Tautan", 40], ["Catatan", 28]];
    var lembar = daftar.map(function (e) { return { nama: e.singkat + " " + e.tahun, kolom: kolom, baris: evRekapBaris(e, peta), tautan: 6 }; });
    lembar.unshift({ nama: "Ringkasan", kolom: [["Evaluasi", 34], ["Tahun", 8], ["Jumlah butir", 13], ["Ada bukti", 11], ["Lewat folder", 12], ["Belum ada", 11], ["Kelengkapan (%)", 16]],
      baris: daftar.map(function (e) { var h = evHitung(e, peta); return [e.nama, e.tahun, h.butir, h.rinci, h.folder, h.belum, h.persen]; }) });
    window.PintuXlsx.unduh("Rekap Satu Bukti " + (id ? daftar[0].singkat + " " + daftar[0].tahun : tahun) + ".xlsx", lembar);
    toast("Rekap diunduh", "download");
  }
  function evSalinBelum(id) {
    var e = evCari(id), peta = evPeta(), n = 0, teks = "";
    evKelompok(e).forEach(function (k) {
      var kosong = k.butir.filter(function (b) { return evStatus(e, b, peta).st === "belum"; });
      if (!kosong.length) return;
      teks += "\n*" + k.nama + "*\n" + kosong.map(function (b) { n++; return "- " + evKode(id, b.kode) + " " + b.judul; }).join("\n") + "\n";
    });
    teks = "Bukti " + e.singkat + " " + e.tahun + " yang belum ada (" + n + " butir):\n" + teks + "\nPasang di PINTU: " + location.origin + location.pathname + "#/evaluasi/" + id;
    salin(teks, n + " butir disalin. Tinggal tempel di WhatsApp.");
  }

  /* ---- isi otomatis: butir kosong yang dokumennya sudah terpasang di butir lain ---- */
  function evPendek(nama) { var t = String(nama).replace(/\s*[(:].*$/, ""); return t.length > 6 ? t : nama; }
  function evOtoSusun(tahun, evId, peta) {
    var g = {}, urut = [], h = { n: 0, cek: 0 };
    var pilih = function (e, b, syarat) { var l = evSaranSlot(e, b, syarat, peta, true); return l.filter(function (x) { return x.yakin; })[0] || l[0]; };
    var tambah = function (e, b, syarat, s) {
      var k = s.x.berkas + (s.yakin ? "" : "?"), sl = evSlot(b).filter(function (y) { return y.i === syarat; })[0], nm = evPendek(s.d.nama);
      if (!g[k]) { g[k] = { x: s.x, yakin: s.yakin, dok: [], t: [] }; urut.push(g[k]); }
      if (g[k].dok.indexOf(nm) < 0) g[k].dok.push(nm);
      g[k].t.push({ evaluasi: e.id, butir: b.kode, syarat: syarat, nama: b.syarat && sl ? sl.nama : b.judul });
    };
    evSemua().forEach(function (e) {
      if (e.tahun !== tahun || evId && e.id !== evId) return;
      evKelompok(e).forEach(function (k) {
        k.butir.forEach(function (b) {
          if (evStatus(e, b, peta).st !== "belum") return;
          var dapat = [];
          evSlot(b).forEach(function (sl) { var s = pilih(e, b, sl.i); if (s) { tambah(e, b, sl.i, s); dapat.push(s); } });
          if (!dapat.length && b.syarat) { var u = pilih(e, b, ""); if (u) { tambah(e, b, "", u); dapat.push(u); } }
          if (dapat.some(function (x) { return x.yakin; })) h.n++; else if (dapat.length) h.cek++;
        });
      });
    });
    urut.sort(function (a, b) { return b.yakin - a.yakin || b.t.length - a.t.length; });
    h.berkas = urut;
    return h;
  }
  function evOtoKartu(tahun, evId, peta) {
    var o = evOtoSusun(tahun, evId, peta);
    if (!o.n && !o.cek) return "";
    return '<section class="sb-oto"><span class="sb-oto-ikon">' + ic("copy") + '</span><div><p class="sb-oto-judul"><b>' + angka(o.n || o.cek) + " butir kosong</b> " + (o.n ? "bisa diisi sekarang" : "punya calon berkas") + "</p><p>Berkasnya sudah ada, dipakai di butir lain. Tinggal diperiksa, lalu isi sekaligus.</p></div>" +
      '<button class="tombol" type="button" data-aksi="ev-oto" data-tahun="' + tahun + '"' + (evId ? ' data-ev="' + esc(evId) + '"' : "") + ">" + (o.n ? "Isi otomatis" : "Periksa") + "</button></section>";
  }
  function dialogOto(tahun, evId) {
    var peta = evPeta(), o = evOtoSusun(tahun, evId, peta), e = evId && evCari(evId);
    if (!o.berkas.length) { toast("Tidak ada butir kosong yang bisa diisi otomatis.", "check"); return; }
    var kartu = function (g, i) {
      return '<div class="oto-berkas" data-i="' + i + '"><div class="oto-atas"><label><input type="checkbox" class="oto-semua"><span><b>' + esc(g.dok.slice(0, 2).join(", ") + (g.dok.length > 2 ? ", dan " + (g.dok.length - 2) + " lainnya" : "")) + "</b><small>" + esc(evNama(g.x.evaluasi, g.x.butir)) + ": " + esc(g.x.judul) + "</small></span></label>" +
        '<button type="button" class="oto-buka" aria-expanded="false" aria-label="Lihat butirnya"><b class="oto-n"></b>' + ic("chevron") + "</button></div>" +
        '<div class="oto-isi" hidden><a class="tautan-kecil" href="' + esc(evUrl(g.x)) + '" target="_blank" rel="noopener">' + ic("external") + "Buka berkasnya di Drive</a>" +
        g.t.map(function (t) { return evBarisCentang(t, g.yakin); }).join("") + "</div></div>";
    }, pasti = "", cek = "";
    o.berkas.forEach(function (g, i) { if (g.yakin) pasti += kartu(g, i); else cek += kartu(g, i); });
    bukaDialog('<form id="f-oto" novalidate>' + kepalaDlg("Isi otomatis" + (e ? " " + e.singkat + " " + e.tahun : " " + tahun), o.n ? angka(o.n) + " butir kosong cocok dengan berkas yang sudah ada" : "Periksa dulu sebelum dipasang") +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      (pasti ? '<p class="pb-bantu">Yang cocok sudah dicentang. Hapus centang yang tidak sesuai, lalu tekan tombol di bawah.</p>' + pasti : "") +
      (cek ? '<h3 class="oto-judul">Perlu dicek dulu</h3><p class="pb-bantu">Bisa beda tahun, format, atau cakupan. Buka berkasnya, lalu centang kalau sesuai.</p>' + cek : "") + "</div>" + kakiDlg("", "Isi") + "</form>", true);
    var form = $("#f-oto"), kirim = $('button[type="submit"]', form);
    var hitung = function () {
      var n = 0, lihat = {};
      $$(".oto-berkas", form).forEach(function (el) {
        var c = $$(".ev-centang", el), y = c.filter(function (x) { return x.checked; }), s = $(".oto-semua", el);
        y.forEach(function (x) { var k = x.value.split("|").slice(0, 2).join("|"); if (!lihat[k]) { lihat[k] = 1; n++; } });
        s.checked = y.length > 0; s.indeterminate = y.length > 0 && y.length < c.length;
        var nl = function (l) { return evJmlButir(l.map(function (x) { return x.value; })); };
        $(".oto-n", el).textContent = y.length === c.length ? nl(c) + " butir" : nl(y) + " dari " + nl(c);
      });
      kirim.textContent = n ? "Isi " + n + " butir" : "Belum ada yang dicentang"; kirim.disabled = !n;
    };
    hitung();
    form.addEventListener("change", function (ev) {
      if (ev.target.classList.contains("oto-semua")) $$(".ev-centang", ev.target.closest(".oto-berkas")).forEach(function (c) { c.checked = ev.target.checked; });
      hitung();
    });
    form.addEventListener("click", function (ev) {
      var t = ev.target.closest(".oto-buka");
      if (!t) return;
      var isi = $(".oto-isi", t.closest(".oto-berkas")); isi.hidden = !isi.hidden; t.setAttribute("aria-expanded", String(!isi.hidden));
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var paket = [], semua = [];
      $$(".oto-berkas", form).forEach(function (el) {
        var g = o.berkas[+el.getAttribute("data-i")], t = $$(".ev-centang:checked", el).map(function (c) { return evDariNilai(c.value); });
        if (t.length) { paket.push({ url: evUrl(g.x), judul: g.x.judul, catatan: "", tujuan: t }); semua = semua.concat(t); }
      });
      evKirim(form, "buktiPaket", { paket: paket }, semua, paket.length + " berkas");
    });
  }

  /* ---- jendela pasang berkas ---- */
  function evSemuaSlot() {
    if (evSemuaSlot._simpan) return evSemuaSlot._simpan;
    var out = [];
    evSemua().forEach(function (e) {
      evKelompok(e).forEach(function (k) {
        k.butir.forEach(function (b) {
          evSlot(b).forEach(function (sl) {
            out.push({ ev: e.id, tahun: e.tahun, kode: b.kode, judul: b.judul, syarat: sl.i, nama: b.syarat ? sl.nama : b.judul,
              cari: (e.singkat + " " + e.nama + " " + e.tahun + " " + b.kode + " " + evKode(e.id, b.kode) + " " + b.judul + " " + (b.induk || "") + " " + sl.nama).toLowerCase() });
          });
        });
      });
    });
    return (evSemuaSlot._simpan = out);
  }
  function evDariNilai(v) { var b = v.split("|"); return { evaluasi: b[0], butir: b[1], syarat: b[2] }; }
  function evBarisCentang(t, centang, ket, tahun) {
    return '<label class="ev-usul-baris"><input type="checkbox" class="ev-centang" value="' + esc(t.evaluasi + "|" + t.butir + "|" + t.syarat) + '"' + (centang ? " checked" : "") + ">" +
      "<span><b>" + esc(evNama(t.evaluasi, t.butir)) + "</b> " + (tahun ? "<em>" + tahun + "</em> " : "") + esc(t.nama) + (ket ? "<small>" + esc(ket) + "</small>" : "") + "</span></label>";
  }
  /* butir yang meminta dokumen ini: kosong (langsung dicentang), sudah terisi, dan yang perlu dicek dulu */
  function evTujuanDok(d, tahun, lewati, berkas, peta) {
    var h = { isi: [], ada: [], cek: [] };
    bbTujuan(d, tahun).forEach(function (t) {
      if (t.tk === "M" || evKunci(t.evaluasi, t.butir, t.syarat) === lewati) return;
      var c = evButirCari(t.evaluasi, t.butir), baris = peta.slot[evKunci(t.evaluasi, t.butir, t.syarat)] || [];
      if (berkas && baris.some(function (y) { return y.berkas === berkas; })) return;
      t.nama = t.syarat !== "" && c.b.syarat ? c.b.syarat[+t.syarat] : c.b.judul;
      var terisi = baris.length || (t.syarat === "" && evStatus(evCari(t.evaluasi), c.b, peta).st === "rinci");
      h[t.tk === "C" ? "cek" : terisi ? "ada" : "isi"].push(t);
    });
    return h;
  }
  function evJmlButir(l) { var u = {}; l.forEach(function (t) { u[typeof t === "string" ? t.split("|").slice(0, 2).join("|") : t.evaluasi + "|" + t.butir] = 1; }); return Object.keys(u).length; }
  function evDokHtml(d, tahun, lewati, berkas, peta, adaUtama) {
    var h = evTujuanDok(d, tahun, lewati, berkas, peta), html = "";
    if (h.isi.length) {
      html += '<div class="pb-kepala"><p>' + ic("check") + "<span><b>" + evJmlButir(h.isi) + " butir" + (adaUtama ? " lain" : "") + "</b> butuh berkas ini</span></p><button type=\"button\" class=\"tautan-kecil\" data-pb=\"semua\">Hapus centang</button></div>" +
        '<div class="pb-isi">' + EV_URUT.map(function (a) {
          var t = h.isi.filter(function (x) { return evAwalan(x.evaluasi) === a; });
          return t.length ? '<div class="pb-ev ev-' + a + '"><p><span class="sb-tag">' + esc(evCari(t[0].evaluasi).singkat) + "</span>" + evJmlButir(t) + " butir</p>" + t.map(function (x) { return evBarisCentang(x, true); }).join("") + "</div>" : "";
        }).join("") + "</div>";
    } else html += '<p class="ev-usul-kosong">' + (adaUtama ? "Tidak ada butir kosong lain yang meminta dokumen ini." : "Semua butir yang meminta dokumen ini sudah ada buktinya.") + "</p>";
    if (h.cek.length) html += '<details class="pb-lagi"><summary>' + evJmlButir(h.cek) + " butir perlu dicek dulu</summary>" + h.cek.map(function (t) { return evBarisCentang(t, false, t.alasan || "Beda tahun, format, atau cakupan"); }).join("") + "</details>";
    if (h.ada.length) html += '<details class="pb-lagi"><summary>' + evJmlButir(h.ada) + " butir sudah punya bukti</summary>" + h.ada.map(function (t) { return evBarisCentang(t, false, "Centang kalau mau ditambahkan juga"); }).join("") + "</details>";
    return html;
  }
  function evUsulHtml(q, lewati, berkas, peta, tahun) {
    var kata = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
    if (!kata.length) return "";
    var hasil = evSemuaSlot().filter(function (x) {
      return evKunci(x.ev, x.kode, x.syarat) !== lewati && kata.every(function (w) { return x.cari.indexOf(w) > -1; }) &&
        !(berkas && (peta.slot[evKunci(x.ev, x.kode, x.syarat)] || []).some(function (y) { return y.berkas === berkas; }));
    });
    if (!hasil.length) return '<p class="ev-usul-kosong">Tidak ada butir yang cocok dengan kata itu.</p>';
    hasil.sort(function (a, b) { return (a.tahun === tahun ? 0 : 1) - (b.tahun === tahun ? 0 : 1); });
    return hasil.slice(0, 30).map(function (x) { return evBarisCentang({ evaluasi: x.ev, butir: x.kode, syarat: x.syarat, nama: x.nama }, false, (peta.slot[evKunci(x.ev, x.kode, x.syarat)] || []).length ? "Sudah ada bukti" : "", x.tahun); }).join("") +
      (hasil.length > 30 ? '<p class="ev-usul-kosong">+' + (hasil.length - 30) + " butir lain cocok. Persempit kata kuncinya.</p>" : "");
  }

  /* calon berkas: {berkas, jenis, judul, url, ket} */
  function evCalonBukti(x, peta) {
    var pakai = peta.berkas[x.berkas] || [];
    return { berkas: x.berkas, jenis: x.jenis, judul: x.judul, url: evUrl(x), ket: pakai.length ? "Sudah dipakai di " + evNama(pakai[0].evaluasi, pakai[0].butir) + (pakai.length > 1 ? " +" + (pakai.length - 1) : "") : "" };
  }
  function evCalonDrive(it) {
    return { berkas: it[8] || it[0], jenis: it[2] === "f" ? "folder" : "berkas", judul: String(it[1]).replace(/\.(pdf|docx?|xlsx?|pptx?|png|jpe?g)$/i, ""), url: PC.urlDrive(it), ket: mesin.jalur(it[3]).slice(-2).map(function (x) { return x[1]; }).join(" › ") };
  }
  function evBerkasAda(peta) {
    if (peta.ada) return peta.ada;
    var lihat = {}, out = [];
    (EV.bukti || []).forEach(function (x) {
      if (lihat[x.berkas] || x.butir === "_rujukan") return;
      lihat[x.berkas] = 1;
      out.push({ x: x, c: (x.judul + " " + (peta.berkas[x.berkas] || []).map(function (y) { return evNama(y.evaluasi, y.butir) + " " + y.butir; }).join(" ") + " " + ((evButirCari(x.evaluasi, x.butir) || { b: {} }).b.judul || "")).toLowerCase() });
    });
    return (peta.ada = out);
  }
  function evCariBerkas(q, peta) {
    var kata = q.toLowerCase().split(/\s+/).filter(Boolean), lihat = {}, out = [];
    var masuk = function (c) { if (!lihat[c.berkas]) { lihat[c.berkas] = 1; out.push(c); } };
    evBerkasAda(peta).filter(function (s) { return kata.every(function (w) { return s.c.indexOf(w) > -1; }); }).slice(0, 4).forEach(function (s) { masuk(evCalonBukti(s.x, peta)); });
    if (mesin.item.length) mesin.cari(q, { batas: 12 }).hasil.forEach(function (h) { masuk(evCalonDrive(h.it)); });
    return out.slice(0, 10);
  }
  /* berkas di Drive kantor yang namanya cocok dengan dokumen yang diminta */
  function evDriveDok(id, tahun) {
    var K = window.PintuKenali, out = [];
    if (!K || !mesin.item.length) return out;
    var foto = /foto|publikasi|sarana|sarpras|front-office|kampanye|sippn|menu|medsos|digital/.test(id);
    mesin.item.forEach(function (it, i) {
      if (!foto && (it[2] === "i" || it[2] === "v")) return;
      var n = K.cocok(mesin.teks[i], id);
      if (n) out.push({ it: it, n: n + (mesin.teks[i].indexOf(" " + tahun) > -1 ? 6 : mesin.teks[i].indexOf(" " + (tahun - 1)) > -1 ? 3 : 0) });
    });
    return out.sort(function (a, b) { return b.n - a.n || b.it[4] - a.it[4]; }).slice(0, 5).map(function (x) { return evCalonDrive(x.it); });
  }
  function evDariTautan(teks, peta) {
    var id = PC.idDrive(teks), c = null;
    if (!id || !/^https?:|^[\w-]{25,}$/.test(teks)) return null;
    (EV.bukti || []).some(function (x) { if (x.berkas === id) { c = evCalonBukti(x, peta); return true; } return false; });
    if (!c) mesin.item.some(function (it) { if ((it[8] || it[0]) === id) { c = evCalonDrive(it); return true; } return false; });
    if (!c) c = { berkas: id, jenis: /\/folders\//.test(teks) ? "folder" : "berkas", judul: "", url: teks, ket: "Tautan yang ditempel", asing: true };
    if (/^https?:/.test(teks)) c.url = teks;
    return c;
  }
  function evDokOpsi(utama, terpilih) {
    var isi = function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === terpilih ? " selected" : "") + ">" + esc(d.nama) + "</option>"; }, tema = {}, urut = [];
    bbSemua().forEach(function (d) { if (utama.indexOf(d) > -1) return; if (!tema[d.tema]) { tema[d.tema] = ""; urut.push(d.tema); } tema[d.tema] += isi(d); });
    return (terpilih ? "" : '<option value="">Pilih jenis dokumennya…</option>') + (utama.length ? '<optgroup label="Paling cocok">' + utama.map(isi).join("") + "</optgroup>" : "") + urut.map(function (t) { return '<optgroup label="' + esc(t) + '">' + tema[t] + "</optgroup>"; }).join("");
  }
  /* kirim ke server, gambar ulang, lalu tampilkan hasilnya */
  function evPotret(tujuan) {
    var o = {}, p = evPeta();
    tujuan.forEach(function (t) { if (!o[t.evaluasi]) o[t.evaluasi] = evHitung(evCari(t.evaluasi), p); });
    return o;
  }
  function evKirim(form, aksi, badan, tujuan, judul, singkat) {
    var sebelum = evPotret(tujuan);
    prosesForm(form, function () {
      return panggil(aksi, badan).then(function (res) { res = res.data && res.data.bukti ? res.data : res; EV.bukti = res.bukti || EV.bukti; evGambarUlang(); return res; });
    }, singkat || "").then(function (res) { if (res && !singkat) dialogHasil(judul, tujuan, sebelum, res); });
  }
  function dialogHasil(judul, tujuan, sebelum, res) {
    var kini = evPotret(tujuan), n = {}, lihat = {}, jml = 0;
    tujuan.forEach(function (t) { var k = t.evaluasi + "|" + t.butir; if (lihat[k]) return; lihat[k] = 1; jml++; n[t.evaluasi] = (n[t.evaluasi] || 0) + 1; });
    bukaDialog('<div class="pb-hasil"><button class="ikon-kecil pb-tutup" type="button" data-aksi="tutup" aria-label="Tutup">' + ic("x") + '</button><span class="pb-cek">' + ic("check") + "</span><h2>" + jml + " butir terisi</h2><p>" + esc(judul) + (jml > 1 ? ", sekali kerja." : ".") + "</p><ul>" +
      Object.keys(n).map(function (id) {
        var e = evCari(id), a = sebelum[id], b = kini[id];
        return '<li class="ev-' + evAwalan(id) + '"><a href="#/evaluasi/' + esc(id) + '"><span class="sb-tag">' + esc(e.singkat) + "</span><span><b>" + n[id] + " butir</b>" + evBar(b) + '</span><span class="pb-naik">' + (a.persen === b.persen ? "" : a.persen + "% " + ic("arrowR")) + "<b>" + b.persen + "%</b></span></a></li>";
      }).join("") + '</ul><div class="pb-hasil-kaki">' + (res.baru && res.baru.length ? '<button class="tombol hantu" type="button" id="pb-urung">Urungkan</button>' : "") +
      '<button class="tombol hantu" type="button" data-aksi="ev-baru">Pasang berkas lain</button><button class="tombol" type="button" data-aksi="tutup">Selesai</button></div></div>', true);
    $$(".pb-hasil li a").forEach(function (a) { a.addEventListener("click", tutupDialog); });
    var u = $("#pb-urung");
    if (u) u.addEventListener("click", function () {
      u.disabled = true; u.textContent = "Mengurungkan…";
      panggil("buktiHapus", { ids: res.baru }).then(function (r) { EV.bukti = (r.data && r.data.bukti ? r.data : r).bukti; tutupDialog(); evGambarUlang(); toast("Diurungkan. Butirnya kembali seperti semula.", "check"); },
        function (err) { u.disabled = false; u.textContent = "Urungkan"; toast((err && err.message) || "Gagal mengurungkan.", "alert"); });
    });
  }
  /* opsi: {baru} mulai dari berkasnya · {berkas: item Drive} · {ev,butir,syarat,nama} dari satu butir (pakai = baris bukti, dok = id dokumen)
           {id} ganti/ubah · {sebar} pasang berkas yang ada ke butir lain · {bersama,tahun} dari satu dokumen */
  function dialogBukti(opsi) {
    if (!EV.bukti) { toast("Memuat bukti dukung…", "refresh"); evMuat(function () { if (EV.bukti) dialogBukti(opsi); else toast(EV.galat || "Gagal memuat bukti dukung.", "alert"); }); return; }
    var peta = evPeta(), K = window.PintuKenali, cariBaris = function (id) { return (EV.bukti || []).filter(function (x) { return x.id === id; })[0] || null; };
    var lama = opsi.id ? cariBaris(opsi.id) : null, sebar = opsi.sebar || null, rujukan = opsi.butir === "_rujukan" || !!(lama && lama.butir === "_rujukan");
    var utama = !lama && !sebar && opsi.ev && opsi.butir ? { ev: opsi.ev, butir: opsi.butir, syarat: opsi.syarat || "", nama: opsi.nama || "" } : null;
    var acuan = utama ? { evaluasi: utama.ev, butir: utama.butir, syarat: utama.syarat } : sebar || null;
    var evId = acuan ? acuan.evaluasi : lama ? lama.evaluasi : "", tahun = opsi.tahun || (evCari(evId) || {}).tahun || evTahunPilih();
    var lewati = acuan ? evKunci(acuan.evaluasi, acuan.butir, acuan.syarat) : "", asalDok = [];
    if (opsi.bersama) asalDok = [bbCari(opsi.bersama)].filter(Boolean);
    else if (acuan && !rujukan) asalDok = bbUntuk(evId, acuan.butir, acuan.syarat).map(function (x) { return x.d; });
    var lain = lama ? (peta.berkas[lama.berkas] || []).filter(function (y) { return y.id !== lama.id && evBolehUbah(y); }).length : 0;
    var pilih = null, calon = [], pakaiAwal = lama || sebar || opsi.pakai;
    if (pakaiAwal) pilih = evCalonBukti(pakaiAwal, peta); else if (opsi.berkas) pilih = evCalonDrive(opsi.berkas);

    var judul = lama ? "Ganti atau ubah berkas" : rujukan ? "Tambah rujukan" : opsi.bersama && asalDok[0] ? asalDok[0].nama : "Pasang berkas";
    var anak = opsi.bersama ? "Diminta di " + bbHitung(asalDok[0], tahun, peta).butir + " butir, tahun " + tahun : rujukan ? (evCari(evId) || {}).nama : evId ? "Untuk " + evNama(evId, (utama || lama || sebar).butir) + ", tahun " + tahun : "Sekali pasang, semua butir yang memintanya ikut terisi";
    var langkah = function (n, t) { return "<h3>" + (lama || rujukan ? "" : "<i>" + n + "</i>") + t + "</h3>"; };
    bukaDialog('<form id="f-ev" novalidate>' + kepalaDlg(judul, esc(anak || "")) + '<div class="dlg-isi"><p class="galat" hidden></p>' +
      (utama && utama.nama ? '<p class="pb-minta">Yang diminta<b>' + esc(utama.nama) + "</b></p>" : "") +
      '<section class="pb-langkah">' + langkah(1, "Berkasnya yang mana?") +
      '<div id="pb-cari"><div class="kotak-saring">' + ic("search") + '<input id="ev-berkas" type="search" autocomplete="off" placeholder="Nama berkas atau tautan Drive" aria-label="Cari berkas atau tempel tautan Drive"></div><p class="pb-label" id="pb-label" hidden></p><div id="ev-hasil" class="ev-ada-hasil" hidden></div>' +
      '<p class="pb-bantu">Berkasnya belum ada di Drive? <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener">Unggah dulu ke Drive kantor</a>, lalu tempel tautannya di sini.</p></div>' +
      '<div id="pb-pilih" hidden><div class="pb-berkas"><span id="pb-ikon"></span><span><b id="pb-nama"></b><small id="pb-ket"></small></span><button type="button" class="tombol hantu kecil" data-pb="ganti">Ganti</button></div>' +
      '<details class="pb-lagi pb-rinci"' + (lama ? " open" : "") + '><summary>Ubah nama atau beri catatan</summary><div class="isian"><label for="ev-judul">Nama berkas</label><input id="ev-judul" type="text" maxlength="200" placeholder="' + (rujukan ? "Misal: LKE SAKIP dari Inspektorat" : "Misal: SK Tim SAKIP 2026") + '"></div>' +
      '<div class="isian"><label for="ev-catatan">Catatan <small>(opsional)</small></label><input id="ev-catatan" type="text" maxlength="300" value="' + esc(lama ? lama.catatan : "") + '" placeholder="Misal: berlaku sampai Desember 2026"></div></details></div></section>' +
      (lain ? '<label class="pb-serentak"><input type="checkbox" id="ev-serentak" checked><span><b>Ganti juga di ' + lain + " butir lain</b><small>Berkas yang sama dipakai di sana. Sekali ganti, semuanya ikut baru.</small></span></label>" : "") +
      (lama || rujukan ? "" : '<section class="pb-langkah" id="pb-tujuan" hidden>' + langkah(2, "Dipasang di mana?") +
        '<div class="pb-dok"><label for="ev-dok" id="pb-dok-label">Jenis dokumen</label><select id="ev-dok" class="pilih"></select></div><div id="ev-dok-isi"></div>' +
        '<details class="pb-lagi"><summary>Cari butir lain</summary><div class="kotak-saring">' + ic("search") + '<input id="ev-juga" type="search" placeholder="Ketik kata kunci, misalnya maklumat" autocomplete="off" aria-label="Cari butir lain"></div><div id="ev-usul" class="ev-usul" hidden></div></details></section>') +
      "</div>" + kakiDlg("", lama ? "Simpan" : "Pasang") + "</form>", true);

    var form = $("#f-ev"), kotak = $("#ev-berkas"), hasil = $("#ev-hasil"), label = $("#pb-label"), kirim = $('button[type="submit"]', form), pilihDok = $("#ev-dok"), isiJudul = $("#ev-judul");
    var hitung = function () {
      if (lama || rujukan) { kirim.disabled = !pilih; if (lama) { var s = $("#ev-serentak"); kirim.textContent = s && s.checked ? "Simpan di " + (lain + 1) + " butir" : "Simpan"; } return; }
      var u = {}, n; if (utama) u[utama.ev + "|" + utama.butir] = 1;
      $$(".ev-centang:checked", form).forEach(function (c) { u[c.value.split("|").slice(0, 2).join("|")] = 1; }); n = Object.keys(u).length;
      kirim.textContent = !pilih ? "Pilih berkasnya dulu" : n ? "Pasang di " + n + " butir" : "Centang butirnya dulu"; kirim.disabled = !pilih || !n;
      var t = $('[data-pb="semua"]', form); if (t) t.textContent = $$(".pb-isi .ev-centang:checked", form).length ? "Hapus centang" : "Centang semua";
    };
    var isiDok = function () {
      var d = pilihDok && bbCari(pilihDok.value);
      if (pilihDok) $("#ev-dok-isi").innerHTML = d ? evDokHtml(d, tahun, lewati, pilih && pilih.berkas, peta, !!acuan) : '<p class="ev-usul-kosong">Jenisnya belum dikenali dari nama berkas. Pilih di atas, atau cari butirnya di bawah.</p>';
      hitung();
    };
    /* jenis dokumen: dari tempat berkas ini sudah terpasang, lalu dari namanya, lalu dari butir yang dibuka */
    var kenali = function () {
      if (!pilihDok) return;
      var nama = isiJudul.value || pilih.judul, tebak = K ? K.dokumen(nama).slice(0, 4).map(function (x) { return bbCari(x.id); }).filter(Boolean) : [];
      var pasang = peta.berkas[pilih.berkas] ? Object.keys(bbDokBerkas(pilih.berkas, peta)).map(bbCari).filter(Boolean) : [], urut = [], dari = function (l) { l.forEach(function (d) { if (urut.indexOf(d) < 0) urut.push(d); }); };
      if (opsi.dok) dari([bbCari(opsi.dok)].filter(Boolean));
      if (opsi.bersama) dari(asalDok);
      dari(asalDok.filter(function (d) { return tebak.indexOf(d) > -1 || pasang.indexOf(d) > -1; }));
      if (tebak.length && !asalDok.some(function (d) { return tebak.indexOf(d) > -1; })) dari(tebak.slice(0, 1));   /* nama berkas menunjuk dokumen lain: jangan centang butir dokumen yang diminta */
      dari(pasang); dari(asalDok); dari(tebak);
      pilihDok.innerHTML = evDokOpsi(urut.slice(0, 6), urut[0] ? urut[0].id : "");
      $("#pb-dok-label").textContent = urut[0] && tebak[0] === urut[0] ? "Dikenali sebagai" : "Jenis dokumen";
      isiDok();
    };
    var gambarCalon = function (daftar, teksLabel) {
      calon = daftar; label.hidden = !daftar.length || !teksLabel; label.textContent = teksLabel || ""; hasil.hidden = !daftar.length;
      hasil.innerHTML = daftar.map(function (c, i) { return '<button type="button" data-pilih="' + i + '">' + ic(c.jenis === "folder" ? "folder" : "file") + "<span><b>" + esc(c.judul) + "</b><small>" + esc(c.ket) + "</small></span></button>"; }).join("");
    };
    var usulAwal = function () {
      var out = [], lihat = {}, e = evCari(evId), masuk = function (c) { if (!lihat[c.berkas]) { lihat[c.berkas] = 1; out.push(c); } };
      if (utama && !rujukan) { var c = evButirCari(evId, utama.butir); if (c) evSaranSlot(e, c.b, utama.syarat, peta).slice(0, 2).forEach(function (s) { masuk(evCalonBukti(s.x, peta)); }); }
      if (opsi.bersama) evBerkasAda(peta).forEach(function (s) { if (out.length < 2 && bbDokBerkas(s.x.berkas, peta)[opsi.bersama]) masuk(evCalonBukti(s.x, peta)); });
      asalDok.slice(0, 2).forEach(function (d) { evDriveDok(d.id, tahun).slice(0, 4).forEach(masuk); });
      gambarCalon(out.slice(0, 5), "Mungkin yang ini");
    };
    var tetapkan = function (c) {
      pilih = c;
      $("#pb-cari").hidden = !!c; $("#pb-pilih").hidden = !c; if ($("#pb-tujuan")) $("#pb-tujuan").hidden = !c;
      if (!c) { kotak.value = ""; if (!rujukan && !lama) usulAwal(); hitung(); setTimeout(function () { kotak.focus(); }, 30); return; }
      $("#pb-ikon").innerHTML = ic(c.jenis === "folder" ? "folder" : "file"); $("#pb-nama").textContent = c.judul || "Berkas dari tautan"; $("#pb-ket").textContent = c.ket || "";
      isiJudul.value = c.judul;
      if (c.asing) { $(".pb-rinci", form).open = true; setTimeout(function () { isiJudul.focus(); }, 40); }
      kenali(); hitung();
    };
    tetapkan(pilih);
    if (pilih && document.activeElement !== isiJudul) setTimeout(function () { kirim.focus(); }, 60);
    var tunda = 0;
    kotak.addEventListener("input", function () {
      clearTimeout(tunda);
      var q = kotak.value.trim(), t = evDariTautan(q, peta);
      if (t) { tetapkan(t); return; }
      if (/^https?:/.test(q)) { gambarCalon([], ""); label.hidden = false; label.textContent = "Itu bukan tautan Google Drive. Pakai tautan yang memuat /file/d/… atau /folders/…"; return; }
      if (q.length < 2) { if (!rujukan && !lama) usulAwal(); else gambarCalon([], ""); return; }
      tunda = setTimeout(function () { var h = evCariBerkas(q, peta); gambarCalon(h, ""); if (!h.length) { label.hidden = false; label.textContent = "Tidak ketemu. Coba kata lain, atau tempel tautan Drive-nya."; } }, 160);
    });
    kotak.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); if (calon[0] && kotak.value.trim()) tetapkan(calon[0]); } });
    isiJudul.addEventListener("input", function () { $("#pb-nama").textContent = isiJudul.value || "Berkas dari tautan"; clearTimeout(tunda); if (pilih && pilih.asing) tunda = setTimeout(kenali, 350); });
    if (pilihDok) pilihDok.addEventListener("change", isiDok);
    form.addEventListener("change", hitung);
    form.addEventListener("click", function (ev) {
      var t = ev.target.closest("[data-pilih]"), p = ev.target.closest("[data-pb]");
      if (t) tetapkan(calon[+t.getAttribute("data-pilih")]);
      else if (p && p.getAttribute("data-pb") === "ganti") tetapkan(null);
      else if (p) { var c = $$(".pb-isi .ev-centang", form), nyala = !c.some(function (x) { return x.checked; }); c.forEach(function (x) { x.checked = nyala; }); hitung(); }
    });
    var kotakJuga = $("#ev-juga");
    if (kotakJuga) kotakJuga.addEventListener("input", function () {
      var u = $("#ev-usul"), pegang = $$(".ev-centang:checked", u).map(function (c) { return c.closest("label").outerHTML.replace(/ checked=""/, "").replace('class="ev-centang"', 'class="ev-centang" checked'); }).join("");
      u.innerHTML = pegang + evUsulHtml(kotakJuga.value, lewati, pilih && pilih.berkas, peta, tahun); u.hidden = !u.innerHTML; hitung();
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!pilih) { galatForm(form, "Pilih berkasnya dulu."); return; }
      var tujuan = [], sudah = {}, nama = isiJudul.value.trim() || pilih.judul, badan = { url: pilih.url, judul: nama, catatan: $("#ev-catatan").value };
      if (lama) {
        var serentak = $("#ev-serentak");
        badan.id = lama.id; badan.semua = !!(serentak && serentak.checked);
        evKirim(form, "buktiSimpan", badan, [], nama, badan.semua ? "Diperbarui di " + (lain + 1) + " butir" : "Bukti dukung diperbarui");
        return;
      }
      if (utama) { tujuan.push({ evaluasi: utama.ev, butir: utama.butir, syarat: utama.syarat }); sudah[lewati] = 1; }
      $$(".ev-centang:checked", form).forEach(function (c) { if (sudah[c.value]) return; sudah[c.value] = 1; tujuan.push(evDariNilai(c.value)); });
      if (!tujuan.length) { galatForm(form, "Centang dulu butir mana yang memakai berkas ini."); return; }
      badan.tujuan = tujuan;
      evKirim(form, "buktiSimpan", badan, rujukan ? [] : tujuan, nama || "Satu berkas", rujukan ? "Rujukan ditambahkan" : tujuan.length === 1 ? "Bukti dukung terpasang" : "");
    });
  }
  function evPakai(t) {   /* tombol Pakai di saran dan bukti tahun lalu */
    var x = (EV.bukti || []).filter(function (y) { return y.id === t.getAttribute("data-id"); })[0], ev = t.getAttribute("data-ev"), kode = t.getAttribute("data-butir"), c = evButirCari(ev, kode), dok = t.getAttribute("data-dok");
    if (!x || !c) return;
    var sy = t.getAttribute("data-syarat"), slot = evSlot(c.b);
    if (sy == null) slot.some(function (s) { if (bbUntuk(ev, kode, s.i).some(function (y) { return y.d.id === dok; })) { sy = s.i; return true; } return false; });
    var sl = slot.filter(function (s) { return s.i === (sy || ""); })[0];
    dialogBukti({ ev: ev, butir: kode, syarat: sy || "", nama: sl ? (c.b.syarat ? sl.nama : c.b.judul) : "Folder untuk seluruh butir", pakai: x, dok: dok });
  }
  /* di halaman Jalur bukti, langsung mulai dari bagian kedua; bagian pertama yang selesai menyambung ke bagian kedua */
  function dialogVideoBukti() {
    var kini = rute.arg === "jalur" ? 1 : 0;
    bukaDialog(kepalaDlg("Tutorial", "Dua bagian, total 3 menit 34 detik") + '<div class="dlg-isi"><div class="sb-tahun sb-bagian" role="group" aria-label="Bagian tutorial">' + EV_VIDEO.map(function (v, i) { return '<button type="button" data-bagian="' + i + '">' + (i + 1) + ". " + v[0] + " <span>" + v[3] + "</span></button>"; }).join("") + '</div><video class="sb-video" controls playsinline></video><p class="sb-pdf"><a class="tombol hantu" href="' + EV_PDF + "?v=" + versiSitus() + '" target="_blank" rel="noopener">' + ic("file") + "Buka panduan PDF, 40 halaman</a></p></div>");
    var el = $(".sb-video", dlg);
    function putar(i) {
      kini = i; el.poster = EV_VIDEO[i][2]; el.src = EV_VIDEO[i][1] + "?v=" + versiSitus();
      $$(".sb-bagian button", dlg).forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-bagian") === i)); });
      var p = el.play(); if (p && p.catch) p.catch(function () {});
    }
    $(".sb-bagian", dlg).onclick = function (e) { var b = e.target.closest("[data-bagian]"); if (b) putar(+b.getAttribute("data-bagian")); };
    el.onended = function () { if (kini === 0 && dlg.open) putar(1); };
    putar(kini);
  }

  function renderMonevTim(id) {
    var v = $("#v-monev-tim");
    if (!M.data) { if (M.galat) galatHtmlMonev(v); else { muatHtmlMonev(v); muatMonev(function () { renderMonevTim(id); }); } return; }
    var t = null;
    (M.data.tim || []).forEach(function (x) { if (x.id === id) t = x; });
    if (!t) { v.innerHTML = '<div class="bungkus isi-halaman"><div class="kosong"><p>Tim tidak ditemukan.</p><p><a class="tombol" href="#/monev">Kembali ke daftar tim</a></p></div></div>'; return; }
    var url = monevUrlTab(t), p = persen(t.realisasi, t.target);
    v.innerHTML =
      '<section class="kepala-halaman"><div class="bungkus"><p class="jejak"><a href="#/">Cari</a><span aria-hidden="true">/</span><a href="#/monev">Monev</a><span aria-hidden="true">/</span>' + esc(t.nama) + "</p>" +
      '<div class="monev-kepala"><div><h1>' + esc(t.nama) + "</h1>" +
      '<p class="kepala-sub">' + (t.ketua ? "Ketua: " + esc(t.ketua) : "Ketua belum diatur") + (t.singkat ? " · " + esc(t.singkat) : "") + "</p></div>" +
      '<div class="monev-alat">' + (url ? '<a class="tombol" href="' + esc(url) + '" target="_blank" rel="noopener">' + ic("pencil") + "Perbarui di spreadsheet</a>" : "") +
      '<button class="tombol hantu kecil" type="button" data-aksi="monev-csv" data-id="' + esc(t.id) + '">' + ic("download") + "Unduh CSV</button>" +
      (peranMin("pengelola")
        ? '<button class="tombol hantu kecil" type="button" data-aksi="monev-format" data-id="' + esc(t.id) + '" data-format="' + (t.format === "lengkap" ? "lengkap" : "ringkas") + '"' +
          (t.format === "lengkap" ? ' title="Pasang ulang rumus kolom Belum, % Realisasi, dan % Approved di tab ini"' : "") + ">" + ic("cycle") +
          (t.format === "lengkap" ? "Perbaiki rumus" : "Ubah ke format lengkap") + "</button>"
        : "") + "</div></div></div></section>" +
      '<div class="bungkus isi-halaman">' +
      '<section class="st-kini"><div class="st-kini-teks"><span class="st-label">Capaian tim</span><h2>' + p + "%</h2>" +
      "<p>" + nomorRapi(t.realisasi) + " dari target " + nomorRapi(t.target) + " · " + nomorRapi(t.kegiatan.length) + " kegiatan</p>" +
      '<span class="ev-bar besar"><span style="width:' + Math.min(100, p) + '%' + (p >= 100 ? ";background:var(--ok)" : "") + '"></span></span></div></section>' +
      (t.kegiatan.length
        ? tabelKegiatan(t)
        : '<div class="kosong"><p><b>Tab tim ini masih kosong.</b></p><p>Isi kegiatannya di spreadsheet sesuai judul kolom yang sudah disiapkan di tab tim ini.</p>' +
          (url ? '<p class="kosong-aksi"><a class="tombol" href="' + esc(url) + '" target="_blank" rel="noopener">Buka tab ' + esc(t.nama) + "</a></p>" : "") + "</div>") +
      (peranMin("pengelola") && t.format !== "lengkap"
        ? '<p class="st-catatan">' + ic("info") + "<span>Tab ini masih memakai kolom ringkas. Tombol <b>Ubah ke format lengkap</b> menambah kolom " +
          "<b>Periode Kegiatan, Tanggal Deadline, Belum, % Realisasi, Approved, % Approved, Keterangan</b> tanpa menghapus kegiatan yang sudah diisi.</span></p>"
        : "") +
      '<p class="st-catatan">Perubahan di spreadsheet tampil di sini paling lambat satu menit kemudian.</p></div>';
  }

  function csvMonev(timId) {
    var d = M.data;
    if (!d) return;
    var tim = (d.tim || []).filter(function (t) { return (!timId || t.id === timId) && t.aktif !== false; });
    var baris = [["Tim", "Ketua", "No", "Nama kegiatan", "Target", "Realisasi", "Capaian %", "Periode"]];
    tim.forEach(function (t) {
      t.kegiatan.forEach(function (k, i) {
        baris.push([t.nama, t.ketua || "", k.no || (i + 1), k.nama, k.target, k.realisasi, persen(k.realisasi, k.target), k.periode]);
      });
    });
    if (baris.length === 1) { toast("Belum ada kegiatan untuk diunduh.", "alert"); return; }
    unduhTeks("monev-tim" + (timId ? "-" + timId : "") + ".csv", baris.map(function (r) { return r.map(selCsv).join(";"); }).join("\n"));
    toast("CSV diunduh", "download");
  }

  function monevSiapkan(tombol) {
    var label = tombol.textContent;
    tombol.disabled = true; tombol.textContent = "Menyiapkan…";
    panggil("monevTimSiapkan", {}).then(function (res) {
      var d = res.data || res;
      M.data = d.data || d;
      renderRute();
      var pesan = res.baru ? "Spreadsheet monev dibuat"
        : res.tambah ? res.tambah + " tab tim baru dibuat"
        : res.diisi ? res.diisi + " tab kosong diisi contoh kegiatan"
        : "Semua tab tim sudah ada dan terisi";
      if (!res.baru && res.tambah && res.diisi) pesan = res.tambah + " tab baru · " + res.diisi + " tab diisi contoh";
      toast(pesan, "check");
    }, function (err) {
      tombol.disabled = false; tombol.textContent = label;
      toast((err && err.message) || "Gagal menyiapkan spreadsheet.", "alert");
    });
  }

  function monevFormat(tombol) {
    var id = tombol.getAttribute("data-id");
    if (!id) return;
    if (tombol.getAttribute("data-yakin") !== "1") {
      tombol.setAttribute("data-yakin", "1");
      tombol.classList.add("yakin");
      setTimeout(function () { tombol.removeAttribute("data-yakin"); tombol.classList.remove("yakin"); }, 5000);
      toast(tombol.getAttribute("data-format") === "lengkap"
        ? "Rumus kolom Belum dan persen akan dipasang ulang. Klik sekali lagi untuk lanjut."
        : "Kolom tab ini akan ditulis ulang. Klik sekali lagi untuk lanjut.", "alert");
      return;
    }
    var label = tombol.textContent;
    tombol.disabled = true; tombol.textContent = "Memproses…";
    panggil("monevFormat", { tim: id }).then(function (res) {
      var d = res.data || res;
      M.data = d.data || d;
      renderRute();
      toast(res.diubah ? "Kolom tab diubah ke format lengkap"
        : res.dirapikan ? "Rumus kolom Belum dan persen sudah diperbaiki"
        : "Tidak ada yang perlu diubah di tab ini", "check");
    }, function (err) {
      tombol.disabled = false; tombol.textContent = label;
      toast((err && err.message) || "Gagal mengubah format tab.", "alert");
    });
  }

  function dialogKelolaTim() {
    var d = M.data;
    bukaDialog(kepalaDlg("Tim monev", "Atur nama tim dan siapa ketuanya. Ketua tim boleh mengisi monev timnya sendiri.") +
      '<div class="dlg-isi"><div class="tabel-gulir"><table class="tabel"><thead><tr><th>Tim</th><th>Ketua</th><th>Status</th><th></th></tr></thead><tbody>' +
      d.tim.map(function (t) {
        return "<tr><td><b>" + esc(t.nama) + "</b><small>" + esc(t.singkat || "") + "</small></td><td>" + esc(t.ketuaNama || t.ketua || "—") +
          '</td><td>' + (t.aktif ? '<span class="pil baik">aktif</span>' : '<span class="pil">nonaktif</span>') +
          '</td><td><button class="ikon-kecil" type="button" data-aksi="monev-tim-ubah" data-id="' + esc(t.id) + '" aria-label="Ubah ' + esc(t.nama) + '">' + ic("pencil") + "</button></td></tr>";
      }).join("") + "</tbody></table></div></div>" +
      '<div class="dlg-kaki"><div><button class="tombol hantu" type="button" data-aksi="monev-tim-baru">' + ic("plus") + "Tambah tim</button></div>" +
      '<div class="dlg-kaki-kanan"><button class="tombol" type="button" data-aksi="tutup">Selesai</button></div></div>', true);
  }
  function dialogTimForm(t) {
    var d = M.data, baru = !t;
    t = t || { id: "", nama: "", singkat: "", ketua: "", warna: "#1C5AA3", aktif: true };
    bukaDialog('<form id="f-tim" novalidate>' + kepalaDlg(baru ? "Tambah tim" : "Ubah " + t.nama, "") +
      '<div class="dlg-isi"><p class="galat" hidden></p>' +
      '<div class="isian"><label for="t-nama">Nama tim</label><input id="t-nama" type="text" value="' + esc(t.nama) + '" maxlength="100" required></div>' +
      '<div class="isian"><label for="t-singkat">Keterangan singkat</label><input id="t-singkat" type="text" value="' + esc(t.singkat || "") + '" maxlength="160" placeholder="Cakupan pekerjaan tim"></div>' +
      '<div class="isian"><label for="t-ketua">Email/ID akun ketua</label><input id="t-ketua" type="text" value="' + esc(t.ketua || "") + '" maxlength="80" placeholder="nama@bps.go.id"><small class="isian-ket">Pakai email/ID akun PINTU-nya. Ketua tim otomatis boleh mengisi monev timnya.</small></div>' +
      '<div class="isian"><label for="t-warna">Warna</label><input id="t-warna" type="color" value="' + esc(t.warna || "#1C5AA3") + '"></div>' +
      '<label class="centang"><input id="t-aktif" type="checkbox"' + (t.aktif !== false ? " checked" : "") + "> Tim aktif (tampil di dasbor)</label></div>" +
      kakiDlg(baru ? "" : '<button class="tombol bahaya hantu" type="button" id="t-hapus">Hapus</button>', "Simpan") + "</form>", false);
    var form = $("#f-tim");
    if (!baru) {
      pasangHapus($("#t-hapus"), "Yakin hapus?", function () {
        return panggil("hapusTim", { id: t.id, bulan: d.bulan }).then(function (res) { tutupDialog(); pakaiHasilMonev(res); toast("Tim dihapus", "check"); });
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var isi = {
        id: t.id, nama: $("#t-nama").value, singkat: $("#t-singkat").value,
        ketua: $("#t-ketua").value, warna: $("#t-warna").value, aktif: $("#t-aktif").checked
      };
      if (!isi.nama.trim()) { galatForm(form, "Nama tim wajib diisi."); return; }
      prosesForm(form, function () { return panggil("simpanTim", { tim: isi, bulan: d.bulan }).then(pakaiHasilMonev); }, "Tim tersimpan");
    });
  }

  /* ---------------- unduh CSV ---------------- */
  function unduhTeks(namaBerkas, teks) {
    var blob = new Blob(["﻿" + teks], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = namaBerkas;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function selCsv(v) { var s = String(v == null ? "" : v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csvMonev(timId) {
    var d = M.data;
    if (!d) return;
    var tim = d.tim.filter(function (t) { return !timId || t.id === timId; });
    var isian = {};
    d.monev.forEach(function (m) { isian[m.rencana + "|" + m.minggu] = m; });
    var baris = [["Tim", "Ketua", "Kegiatan", "Satuan", "Target"].concat(d.minggu.map(function (w) { return "M" + w.n; })).concat(["Realisasi", "Persen", "Kendala terakhir"])];
    tim.forEach(function (t) {
      d.rencana.filter(function (r) { return r.tim === t.id; }).forEach(function (r) {
        var total = 0, kendala = "";
        var sel = d.minggu.map(function (w) {
          var m = isian[r.id + "|" + w.n];
          if (m) { total += m.realisasi; if (m.kendala) kendala = "M" + w.n + ": " + m.kendala; }
          return m ? m.realisasi : "";
        });
        baris.push([t.nama, t.ketuaNama || t.ketua || "", r.kegiatan, r.satuan, r.target].concat(sel).concat([total, persen(total, r.target) + "%", kendala]));
      });
    });
    if (baris.length === 1) { toast("Belum ada rencana untuk diunduh.", "alert"); return; }
    unduhTeks("monev-" + (timId ? timId + "-" : "") + d.bulan + ".csv", baris.map(function (r) { return r.map(selCsv).join(";"); }).join("\n"));
    toast("CSV diunduh", "download");
  }

  /* =================================================================
     PERISTIWA
     ================================================================= */
  function siapkanTampilan() {
    $$("[data-ikon]").forEach(function (el) { el.innerHTML = ic(el.getAttribute("data-ikon")); });
    renderTema();
    $("#tombol-tema").addEventListener("click", function () {
      var gelap = !temaGelap();
      root.setAttribute("data-theme", gelap ? "dark" : "light");
      simpanLokal("pintu-tema", gelap ? "gelap" : "terang");
      renderTema();
    });
    if (window.matchMedia) { var mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", renderTema); }
    $("#tombol-akun").addEventListener("click", function (e) { e.stopPropagation(); menuAkun($("#menu-akun").hidden); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".akun-bungkus")) menuAkun(false); });
    $("#tombol-kelola").addEventListener("click", function () { S.kelola = !S.kelola; renderKepala(); renderRute(); toast(S.kelola ? "Mode kelola aktif" : "Mode kelola selesai", "pencil"); });
    if (K.pintar) $("#tautan-pintar").href = K.pintar;
    if (K.peta) $$("#tautan-peta").forEach(function (a) { a.href = K.peta; });
    if (K.satuKukar) $$("#tautan-satukukar, #tautan-satukukar-kaki").forEach(function (a) { a.href = K.satuKukar; });

    /* pencarian utama */
    var q = $("#q"), tunda;
    q.addEventListener("input", function () {
      clearTimeout(tunda);
      tunda = setTimeout(function () {
        S.q = q.value; S.tampil = 30; S.isi = null;
        if (rute.nama !== "beranda") location.hash = "#/";
        renderBeranda();
      }, 60);
    });
    $("#form-cari").addEventListener("submit", function (e) { e.preventDefault(); var baris = $$("#daftar-hasil .baris"); if (baris.length) bukaBaris(baris[Math.max(pilihKb, 0)]); });
    $("#hapus-q").addEventListener("click", function () { q.value = ""; S.q = ""; S.isi = null; renderBeranda(); q.focus(); });
    $("#chips-jenis").addEventListener("click", function (e) { var b = e.target.closest("[data-grup]"); if (!b) return; S.grup = b.getAttribute("data-grup"); S.tampil = 30; renderBeranda(); });
    $("#saring-waktu").addEventListener("change", function () { S.waktu = this.value; S.tampil = 30; renderBeranda(); });
    $("#saring-kat").addEventListener("change", function () { S.kat = this.value; S.tampil = 30; renderBeranda(); });
    $(".hasil-urut").addEventListener("click", function (e) { var b = e.target.closest("[data-urut]"); if (!b) return; S.urut = b.getAttribute("data-urut"); renderHasil(); });
    $("#tombol-lagi").addEventListener("click", function () { S.tampil += 30; renderHasil(); });

    /* papan ketik: "/" untuk mencari, panah untuk memilih hasil */
    document.addEventListener("keydown", function (e) {
      if (dlg.open || root.classList.contains("gm-kunci")) return; /* game terbuka: papan ketik milik game */
      var ketik = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "");
      if (e.key === "/" && !ketik && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (rute.nama !== "beranda") location.hash = "#/"; q.focus(); q.select(); return; }
      if (e.key === "Escape" && e.target === q && q.value) { q.value = ""; S.q = ""; S.isi = null; renderBeranda(); return; }
      if (rute.nama !== "beranda" || !S.q) return;
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if (ketik && e.target !== q) return;
      var baris = $$("#daftar-hasil .baris");
      if (!baris.length) return;
      e.preventDefault();
      pilihKb = Math.max(-1, Math.min(baris.length - 1, pilihKb + (e.key === "ArrowDown" ? 1 : -1)));
      baris.forEach(function (b, i) { b.classList.toggle("pilih-kb", i === pilihKb); });
      if (pilihKb >= 0) baris[pilihKb].scrollIntoView({ block: "nearest" }); else q.focus();
    });

    /* aksi umum */
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-aksi]");
      if (t) {
        var a = t.getAttribute("data-aksi");
        if (a === "tutup") { tutupDialog(); return; }
        e.preventDefault();
        if (t.closest(".akun-menu")) menuAkun(false);
        switch (a) {
          case "salin": salin(t.getAttribute("data-url")); return;
          case "perbarui": perbaruiSekarang(t); return;
          case "cari-isi": cariIsi(); return;
          case "hapus-saring": S.grup = "semua"; S.waktu = ""; S.kat = ""; $("#saring-kat").value = ""; renderBeranda(); return;
          case "label": dialogLabel(t.getAttribute("data-k")); return;
          case "tambah-kategori": dialogKategori(null); return;
          case "ubah-kategori": dialogKategori(cariKategori(t.getAttribute("data-id"))); return;
          case "kat-naik": geserKategori(t.getAttribute("data-id"), -1); return;
          case "kat-turun": geserKategori(t.getAttribute("data-id"), 1); return;
          case "ubah-pintasan": dialogPintasan(); return;
          case "ganti-sandi": dialogGantiSandi(); return;
          case "akun": dialogAkun(); return;
          case "akun-baru": dialogAkunForm(null); return;
          case "akun-ubah": dialogAkunForm((dialogAkun.data || []).filter(function (x) { return x.id === t.getAttribute("data-id"); })[0]); return;
          case "pengaturan": dialogPengaturan(); return;
          case "riwayat": tabRiwayat = "riwayat"; dialogRiwayat(); return;
          case "pasang": dialogPasang(); return;
          case "keluar": keluar(); return;
          case "baru-lagi": baruState.tampil += 150; renderTerbaru(); return;
          case "terbaru-kat": baruState.kat = t.getAttribute("data-id"); location.hash = "#/terbaru"; return;
          case "ev-pasang": dialogBukti({ ev: t.getAttribute("data-ev"), butir: t.getAttribute("data-butir"), syarat: t.getAttribute("data-syarat"), nama: t.getAttribute("data-nama") }); return;
          case "ev-ubah": dialogBukti({ id: t.getAttribute("data-id"), ev: (function () { var x = null; (EV.bukti || []).forEach(function (y) { if (y.id === t.getAttribute("data-id")) x = y; }); return x ? x.evaluasi : ""; })() }); return;
          case "ev-sebar": (function () { var x = null; (EV.bukti || []).forEach(function (y) { if (y.id === t.getAttribute("data-id")) x = y; }); if (x) dialogBukti({ sebar: x }); })(); return;
          case "ev-lepas": evLepas(t); return;
          case "ev-saring": EV.saring = t.getAttribute("data-nilai") || "semua"; saringEvaluasi(); return;
          case "bb-pasang": dialogBukti({ bersama: t.getAttribute("data-id"), tahun: +t.getAttribute("data-tahun") }); return;
          case "ev-tahun": EV.tahun = +t.getAttribute("data-tahun"); renderRute(); return;
          case "ev-pakai": evPakai(t); return;
          case "ev-rekap": evUnduhRekap(t.getAttribute("data-id"), t.getAttribute("data-tahun")); return;
          case "ev-salin": evSalinBelum(t.getAttribute("data-id")); return;
          case "ev-video": dialogVideoBukti(); return;
          case "ev-baru": dialogBukti({ baru: true, tahun: evTahunPilih() }); return;
          case "ev-oto": dialogOto(+t.getAttribute("data-tahun"), t.getAttribute("data-ev") || ""); return;
          case "ev-dari": (function () { var it = mesin.item.filter(function (x) { return x[0] === t.getAttribute("data-k"); })[0]; if (it) dialogBukti({ berkas: it, tahun: evTahunPilih() }); })(); return;
          case "ev-ulang": EV.galat = ""; EV.bukti = null; renderRute(); return;
          case "st-siapkan": stSiapkan(t); return;
          case "st-atur": dialogSuratBulan(t.getAttribute("data-th"), +t.getAttribute("data-bl")); return;
          case "st-ulang": ST.galat = ""; ST.data = null; renderRute(); return;
          case "st-periksa": stPeriksa(t); return;
          case "pj-bulan": PJ.bulan = t.getAttribute("data-bulan") || ""; pjSaring(); return;
          case "pj-salin": (function () { var p = pjCariPegawai(t.getAttribute("data-tab")); if (p) salin(pjPengingat(p), "Pesan pengingat disalin"); })(); return;
          case "pj-salin-fp": salin(t.getAttribute("data-fp"), "Nomor FP disalin"); return;
          case "pj-rekap": salin(pjRekapGrup(), "Rekap untuk grup disalin"); return;
          case "pj-periksa": pjPeriksa(t); return;
          case "pj-sumber": dialogPjSumber(); return;
          case "pj-ulang": PJ.galat = ""; PJ.data = null; renderRute(); return;
          case "st-sumber": dialogSuratSumber(); return;
          case "monev-siapkan": monevSiapkan(t); return;
          case "monev-format": monevFormat(t); return;
          case "monev-ulang": M.galat = ""; M.data = null; renderRute(); return;
          case "monev-csv": csvMonev(t.getAttribute("data-id") || ""); return;

          case "monev-tim-kelola": dialogKelolaTim(); return;
          case "monev-tim-baru": dialogTimForm(null); return;
          case "monev-tim-ubah": dialogTimForm((M.data.tim || []).filter(function (x) { return x.id === t.getAttribute("data-id"); })[0]); return;
          case "ps-ulang": PS.galat = ""; PS.data = null; renderRute(); return;
          case "ps-segar": psSegar(t); return;
          case "ps-sumber": dialogPsSumber(); return;
          case "ps-ambil": dialogAmbil(t.getAttribute("data-nama") ? [{ nama: t.getAttribute("data-nama"), jumlah: 1 }] : []); return;
          case "ps-status": PS.status = t.getAttribute("data-nilai") || "semua"; PS.tampil = 80; $$("[data-aksi='ps-status']").forEach(function (b) { b.setAttribute("aria-pressed", b === t ? "true" : "false"); }); psIsiTabel(); return;
          case "ps-lagi": PS.tampil += 80; psIsiTabel(); return;
          case "ps-cetak": psCetak(); return;
          case "ps-excel-info": dialogExcel(); return;
          case "ps-cek": psCekJalankan(); return;
          case "ps-cek-hapus": (function () { var ta = $("#ps-cek-teks"); if (ta) { ta.value = ""; ta.focus(); } simpanLokal(K_PS_CEK, null); PS.cek = null; psIsiCek(); })(); return;
          case "ps-cek-salin": salin(psCekTeks(), "Hasil cek disalin"); return;
          case "ps-cek-ambil": dialogAmbil((PS.cek || []).filter(function (r) { return r.ambil > 0; }).map(function (r) { return { nama: r.barang.nama, jumlah: r.ambil }; })); return;
          case "ps-riw-tim": PS.riwTim = t.getAttribute("data-nilai") || ""; renderPersediaan(); return;
        }
      }
      var b;
      if ((b = e.target.closest("[data-bmenurut]"))) { baruState.menurut = b.getAttribute("data-bmenurut"); baruState.tampil = 100; renderTerbaru(); }
      else if ((b = e.target.closest("[data-bhari]"))) { baruState.hari = +b.getAttribute("data-bhari"); baruState.tampil = 100; renderTerbaru(); }
      else if ((b = e.target.closest("[data-bgrup]"))) { baruState.grup = b.getAttribute("data-bgrup"); baruState.tampil = 100; renderTerbaru(); }
      else if ((b = e.target.closest("[data-furut]"))) { folderState.urut = b.getAttribute("data-furut"); renderFolder(folderState.n); }
    });
    document.addEventListener("input", function (e) {
      if (e.target.id === "kanal-q") { kanalQ = e.target.value; saringKanal(); }
      else if (e.target.id === "ev-q") { EV.q = e.target.value; saringEvaluasi(); }
    });
    document.addEventListener("change", function (e) { if (e.target.id === "baru-kat") { baruState.kat = e.target.value; baruState.tampil = 100; renderTerbaru(); } });
    window.addEventListener("hashchange", keRute);
    keRute();
  }
  function bukaBaris(li) {
    var a = li && li.querySelector(".baris-nama");
    if (!a) return;
    if (a.target === "_blank") window.open(a.href, "_blank", "noopener"); else location.hash = a.getAttribute("href");
  }

  /* =================================================================
     APLIKASI TERPASANG (PWA)
     ================================================================= */
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); window.pintuPasang = e; });
  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () { /* abaikan */ }); });
  }

  mulai();
})();
