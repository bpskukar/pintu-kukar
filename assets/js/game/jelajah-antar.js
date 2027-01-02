/* =====================================================================
   PINTU Kukar — Jelajah Kukar bagian C: antarmuka (HUD, kendali, peta lipat,
   kartu tempat, paspor, kartu pos, musik). Pakai: U = PINTU_JELAJAH.antar(api, data, L)

   Arah dunia (arah) = rotation.y: maju = (sin a, cos a) pada (x, z), jadi 0 = selatan.
   Boleh juga kirim `kompas` (0 = utara, searah jarum jam). Semua radian.
   U.hud.segarkan({laju km/j, jam, kecamatan, jalan, arah|kompas, lon, lat, moda:"motor"|"klotok"|"feri",
     tujuan:{nama, jarak m, km? (jarak asli), sampai?, sudut (0 lurus, + ke kanan)}|null, dekat:{id, teks}|null, otomatis?})
   Id kecamatan memakai awalan "kec:", mis. "kec:Tabang". Set terkunjungi berisi keduanya.
   Tambahan: U.terkunjungi(Set | {tempat, kecamatan}), U.tujuan(id|null), U.rute([{lon, lat}]), U.otomatis(bool),
     U.kartuKecamatan(nama), U.terbuka(), U.tutup(), U.hud.tampil(bool). U.musik(false) hanya membungkam sementara.
     U.foto(kanvas, {id, tempat, kecamatan}): panggil tepat setelah render, kanvas disalin saat itu juga.
   Peristiwa U.pada: tujuan(id|null) loncat(id) foto aksi(id) otomatis(bool) jam(angka) kamera
     klakson lihat({dx,dy}) panel(nama|null)
   ===================================================================== */
(function () {
  "use strict";
  var J = window.PINTU_JELAJAH = window.PINTU_JELAJAH || {};
  var PI = Math.PI, RAMBU = '"Barlow Semi Condensed","Arial Narrow",sans-serif', PX = 116.99, PY = -.42;
  /* kategori: [nama, tinta tema terang, tinta tema gelap] */
  var KAT = { alam: ["Alam", "#1E7F4F", "#6FCB98"], kota: ["Kota", "#A84E0B", "#F0A15C"], sejarah: ["Sejarah", "#A0392B", "#F0968A"], budaya: ["Budaya", "#8A3463", "#E29ABF"], kerja: ["Kantor", "#1C5AA3", "#8DB8F0"] };
  var TINTA = [["#1C5AA3", "#8DB8F0"], ["#A0392B", "#F0968A"], ["#1E7F4F", "#6FCB98"], ["#7A4A12", "#E3B778"]];
  var PANGKAT = [[0, "Tamu"], [5, "Pelancong"], [15, "Anak Sungai"], [30, "Penjelajah Kukar"]];
  var WAKTU = [["Pagi", 6.8], ["Siang", 12], ["Sore", 16.6], ["Senja", 17.9], ["Malam", 20.5]];
  var IKON = {
    peta: "M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5zM9 4v13M15 6.5v13", paspor: "M4.5 3H18a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 18 21H4.5zM12 6.8a3.8 3.8 0 1 0 .01 0M8.2 10.6h7.6M8.5 17.3h7",
    foto: "M3.5 8h4L9 5.5h6L16.5 8h4v11h-17zM12 10a3.3 3.3 0 1 0 .01 0", kamera: "M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12zM12 9.3a2.7 2.7 0 1 0 .01 0",
    oto: "M6 15.5a2.3 2.3 0 1 0 .01 0M8.3 17.8H15a3.4 3.4 0 0 0 0-6.8H9.5a3.3 3.3 0 0 1 0-6.6H18M15.5 1.8l2.7 2.6-2.7 2.7", musik: "M9 18V5.5l10-2V16M6.5 15.5a2.5 2.5 0 1 0 .01 0M16.5 13.5a2.5 2.5 0 1 0 .01 0",
    klakson: "M4 9.5v5h3.5L16 19V5L7.5 9.5zM19 9a4 4 0 0 1 0 6", pin: "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 .01 0", x: "M6 6l12 12M18 6 6 18",
    kiri: "M15 5l-7 7 7 7", kanan: "M9 5l7 7-7 7", plus: "M12 5v14M5 12h14", min: "M5 12h14", bidik: "M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M12 6.5a5.5 5.5 0 1 0 .01 0",
    perahu: "M3 15h18l-2.5 4.5h-13zM6 15V9h9l3 6M9 9V5.5", unduh: "M12 4v11M7 10.5l5 5 5-5M5 20h14", bagi: "M12 15V4M8 7.5 12 3.5l4 4M6 11H4.5v9h15v-9H18", gembok: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
    terang: "M12 8a4 4 0 1 0 .01 0M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4", malam: "M19.5 14.5a8 8 0 0 1-10-10 8 8 0 1 0 10 10z", semua: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
    /* lambang kategori untuk peta */
    alam: "M12 21v-7M12 14c-5 0-7-3-7-6 3 0 7 1 7 6zM12 14c0-6 3-9 7-10 0 5-2 10-7 10z", kota: "M4 20V10l5-3v13M9 20V4l6 3v13M15 20v-9l5 2v7M3 20h18", sejarah: "M4 9l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16", budaya: "M3 11 12 4l9 7M5.5 10v10h13V10M12 20v-5M8.5 12.5h7", kerja: "M5 20V11M10 20V5M15 20v-7M20 20V8" };
  var WARNA = {
    terang: { meja: "#CDBB94", laut: "#BFDAD9", luar: "#E7DABB", kab: "#FAF1D8", kota: "#DCCDA8", pulau: "#E6E6BE", tepi: "#A9793A", air: "#5C9FB6", airTepi: "#3E7F97", jalan: { trunk: "#BF4F2B", primary: "#D8783A", secondary: "#DDA548", tertiary: "#BDA77C", kecil: "#CDBB94" }, garis: "#8A5A30", perahu: "#2C6780", kota2: "#7B6A48", teks: "#3D2C18", redup: "#7A6547", halo: "#FAF1D8", ikon: "#FFFDF6", siluet: "#A4946F", rute: "#0A6844", bayang: "80,52,14" },
    gelap: { meja: "#0B1117", laut: "#10283A", luar: "#1A2326", kab: "#28332F", kota: "#1F2A2B", pulau: "#2D3B30", tepi: "#A98650", air: "#3F88A6", airTepi: "#1B4A60", jalan: { trunk: "#D9744E", primary: "#C98247", secondary: "#A8874A", tertiary: "#6C6A55", kecil: "#4C5148" }, garis: "#C79A62", perahu: "#7DBBD3", kota2: "#97A099", teks: "#F2E8D2", redup: "#B5B39F", halo: "#1D2726", ikon: "#141C1E", siluet: "#7C8579", rute: "#7FE0AE", bayang: "0,0,0" } };
  /* tulisan perairan dan kota tetangga di peta: [teks, lon, lat, jenis, zoom minimum] */
  var TULISAN = [["Samarinda", 117.165, -.49, "kota", 0], ["Balikpapan", 116.87, -1.2, "kota", 0], ["Bontang", 117.45, .13, "kota", 0], ["Selat Makassar", 117.7, -.2, "air", 0], ["Sungai Mahakam", 116.89, -.325, "air", 0], ["Danau Semayang", 116.46, -.225, "air", 260], ["Danau Melintang", 116.34, -.3, "air", 260], ["Sungai Belayan", 116.33, .27, "air", 260], ["Delta Mahakam", 117.47, -.66, "air", 260], ["Sungai Mahakam", 117.0065, -.4335, "air", 2500], ["Sungai Mahakam", 116.9965, -.4015, "air", 2500], ["Kutai Barat", 115.98, -.5, "kota", 0], ["Kutai Timur", 117.05, .62, "kota", 0]];

  var CSS = `
.jl-akar{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;font-family:var(--f-body);--rambu:#0a6844;--kunyit:#F2A33A;--kaca:rgba(13,27,28,.62);--kertas:#FBF5E7;--lipat:rgba(120,80,20,.16);--al:max(10px,env(safe-area-inset-left,0px));--ar:max(10px,env(safe-area-inset-right,0px));--ab:calc(16px + env(safe-area-inset-bottom,0px))}
.jl-akar.jl-gelap{--kertas:#18222E;--lipat:rgba(0,0,0,.35)}
.jl-akar *{box-sizing:border-box}:where(.jl-akar) :where(p,h2,h3,ul,dl){margin:0;padding:0;list-style:none}
:where(.jl-akar) :where(button){font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.jl-akar :focus-visible{outline:3px solid var(--kunyit);outline-offset:2px}.jl-panel:focus{outline:none}
.jl-ik{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}
.jl-hud{position:absolute;inset:0;color:#fff;transition:opacity .25s,visibility .25s}.jl-hud.jl-tepi{opacity:0;visibility:hidden}
.jl-hud button{pointer-events:auto}
.jl-pudar{transition:opacity .6s}.jl-santai .jl-pudar{opacity:.34}.jl-santai .jl-pudar:hover,.jl-santai .jl-pudar:focus-within{opacity:1;transition-duration:.15s}
.jl-nonton .jl-injak,.jl-nonton .jl-pudar{opacity:.22}.jl-nonton .jl-stir.jl-contoh{opacity:0}
.jl-kiri{position:absolute;left:var(--al);top:10px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;max-width:min(330px,calc(100% - 128px))}
.jl-rambu{max-width:100%;padding:8px 14px 9px;border-radius:9px;background:var(--rambu);box-shadow:inset 0 0 0 2.5px var(--rambu),inset 0 0 0 4px rgba(255,255,255,.94),0 4px 14px rgba(0,20,10,.28);font-family:${RAMBU};transition:background .5s}
.jl-rambu.jl-air{--rambu:#17608a}.jl-rambu b{display:block;font-weight:700;font-size:20px;line-height:1.08;text-wrap:balance}.jl-rambu span{display:block;font-weight:600;font-size:14.5px;line-height:1.2;margin-top:2px;opacity:.92}
.jl-ganti{animation:jl-ganti .35s ease-out}@keyframes jl-ganti{from{opacity:0;transform:translateY(-5px)}}
.jl-tuju{display:flex;align-items:center;max-width:100%;border-radius:24px;background:var(--kaca);padding:4px}
.jl-tuju i{width:36px;height:36px;border-radius:50%;background:var(--kunyit);color:#231300;display:grid;place-items:center;flex:none}.jl-tuju i{transition:transform .14s linear}.jl-tuju i svg{width:22px;height:22px;fill:currentColor}
.jl-tuju span{min-width:0;padding:0 4px 0 9px;font:600 13px/1.25 var(--f-body)}.jl-tuju b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jl-tuju button{width:44px;height:44px;margin:-4px -4px -4px 0;display:grid;place-items:center;border-radius:50%;opacity:.8}.jl-tuju button .jl-ik{width:16px;height:16px;stroke-width:2.6}
.jl-laju{font:600 13px/1 var(--f-body);text-shadow:0 1px 3px rgba(0,16,16,.8),0 0 10px rgba(0,16,16,.5);padding-left:4px}.jl-laju b{font:700 26px/1 ${RAMBU};font-variant-numeric:tabular-nums;margin-right:3px}
.jl-kanan{position:absolute;right:var(--ar);top:10px;display:flex;flex-direction:column;align-items:center;gap:7px}
.jl-mini{width:96px;height:96px;border-radius:50%;overflow:hidden;border:3px solid rgba(255,255,255,.94);box-shadow:0 4px 14px rgba(0,20,20,.3);display:block;background:#EFE5C8}.jl-mini .jl-kv{width:100%;height:100%;display:block}
.jl-jam{display:flex;align-items:center;gap:5px;height:32px;padding:0 11px 0 8px;border-radius:16px;background:var(--kaca);font:600 13px/1 var(--f-body);font-variant-numeric:tabular-nums;position:relative}.jl-jam::after{content:"";position:absolute;inset:-6px 0}.jl-jam .jl-ik{width:17px;height:17px}
.jl-alat{display:flex;flex-direction:column;gap:7px}
.jl-bulat{position:relative;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--kaca);transition:background .15s,transform .1s}.jl-bulat:active,.jl-bulat.jl-tekan{transform:scale(.93);background:rgba(13,27,28,.85)}.jl-bulat[aria-pressed=true]{background:var(--kunyit);color:#231300}
.jl-bulat em{position:absolute;right:-3px;top:-3px;min-width:21px;height:21px;padding:0 5px;border-radius:11px;background:#fff;color:#14352a;font:700 13px/21px ${RAMBU};font-variant-numeric:tabular-nums}
.jl-suasana{position:absolute;right:calc(var(--ar) + 106px);top:10px;width:214px;padding:12px;border-radius:16px;background:rgba(13,27,28,.92);pointer-events:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font:600 13px/1.2 var(--f-body)}
.jl-suasana p{grid-column:1/-1;opacity:.8}.jl-suasana button{min-height:44px;border-radius:10px;background:rgba(255,255,255,.12)}.jl-suasana button[aria-pressed=true]{background:var(--kunyit);color:#231300}.jl-suasana .jl-nada{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px}
.jl-pedal{position:absolute;right:max(16px,var(--ar));bottom:var(--ab);display:grid;grid-template-columns:auto auto;gap:10px 12px;align-items:end;justify-items:end}.jl-akar:not(.jl-sentuh) [data-tahan]{display:none}
.jl-injak{pointer-events:auto;touch-action:none;border-radius:50%;width:88px;height:88px;font:700 16px/1.1 var(--f-display);background:rgba(10,92,60,.78);border:3px solid rgba(255,255,255,.75);display:grid;place-content:center;justify-items:center;transition:transform .08s,background .12s,opacity .6s}.jl-injak.jl-rem{width:68px;height:68px;background:rgba(120,38,26,.74);font-size:14.5px}.jl-injak small{font:600 11px/1 var(--f-body);opacity:0;height:0;transition:opacity .2s}
.jl-injak.jl-tekan{transform:scale(.92);background:#0c8a59}.jl-injak.jl-rem.jl-tekan{background:#a83a26}.jl-injak.jl-lari{background:var(--kunyit);color:#231300}.jl-injak.jl-tekan small{opacity:1;height:12px}
.jl-pedal .jl-bulat{touch-action:none;width:50px;height:50px}.jl-pedal .jl-oto{display:flex;align-items:center;gap:7px;width:auto;padding:0 15px 0 11px;border-radius:25px;font:600 14.5px/1 var(--f-body);justify-self:end}
.jl-stir{position:absolute;left:0;top:0;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;border:2.5px solid rgba(255,255,255,.5);background:rgba(13,27,28,.22);opacity:0;transition:opacity .2s;display:none}.jl-sentuh .jl-stir{display:block}.jl-stir.jl-ada{opacity:1}.jl-stir.jl-contoh{opacity:.75}
.jl-stir::before,.jl-stir::after{content:"";position:absolute;top:50%;width:9px;height:9px;margin-top:-5px;border:solid rgba(255,255,255,.85);border-width:2.5px 0 0 2.5px}.jl-stir::before{left:12px;transform:rotate(-45deg)}.jl-stir::after{right:12px;transform:rotate(135deg)}
.jl-stir i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(255,255,255,.9);box-shadow:0 2px 8px rgba(0,0,0,.3)}.jl-stir span{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);white-space:nowrap;font:600 13px var(--f-body);text-shadow:0 1px 3px #000}.jl-ada span{display:none}
.jl-aksi{position:absolute;left:50%;transform:translateX(-50%);bottom:var(--ab);min-height:60px;max-width:min(270px,calc(100% - 32px));padding:7px 22px 7px 14px;border-radius:30px;background:var(--kunyit);color:#231300;display:flex;align-items:center;gap:10px;text-align:left;box-shadow:0 6px 20px rgba(40,20,0,.35);animation:jl-muncul .35s cubic-bezier(.2,1.5,.4,1)}.jl-sentuh .jl-aksi{left:auto;transform:none;right:max(16px,var(--ar));bottom:calc(var(--ab) + 172px)}
.jl-aksi .jl-ik{width:28px;height:28px}.jl-aksi b{display:block;font:800 18px/1.1 var(--f-display)}.jl-aksi small{display:block;font:600 13px/1.2 var(--f-body);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}.jl-aksi kbd{background:rgba(35,19,0,.14);border:0;color:inherit;font-size:14px;padding:3px 8px}.jl-sentuh .jl-aksi kbd{display:none}
@keyframes jl-muncul{from{opacity:0;scale:.7;translate:0 14px}}
.jl-tuts{position:absolute;left:var(--al);bottom:14px;display:flex;flex-wrap:wrap;gap:6px 14px;max-width:min(420px,34%);padding:9px 13px;border-radius:12px;background:var(--kaca);font:500 13px/1.3 var(--f-body);transition:opacity .8s}.jl-tuts kbd{background:rgba(255,255,255,.16);border:0;color:#fff;margin-right:4px}.jl-sentuh .jl-tuts{display:none}.jl-tuts.jl-usai{opacity:0}
.jl-pesan{position:absolute;left:50%;top:16px;transform:translateX(-50%);width:max-content;max-width:min(420px,calc(100% - 560px));padding:11px 16px;border-radius:14px;background:rgba(13,27,28,.88);color:#fff;font:600 14.5px/1.35 var(--f-body);text-align:center;opacity:0;transition:opacity .25s;z-index:5}.jl-pesan.jl-ada{opacity:1}@media (max-width:699px){.jl-pesan{left:10px;top:192px;transform:none;max-width:calc(100% - 102px);text-align:left}}
.jl-kiri,.jl-kanan>*{transition:opacity .25s}.jl-gpr .jl-kiri{opacity:0}.jl-gapura{position:absolute;left:50%;top:0;width:min(470px,calc(100% - 20px));margin-left:calc(min(470px,100% - 20px)/-2);padding-top:14px;color:#fff;z-index:3;animation:jl-turun .7s cubic-bezier(.25,1.3,.5,1);transform-origin:50% 0;transition:transform .45s ease-in,opacity .45s}.jl-gapura.jl-naik{transform:translateY(-110%);opacity:0}
.jl-gapura::before,.jl-gapura::after{content:"";position:absolute;top:0;width:5px;height:20px;background:#d9dfdc;left:18%}.jl-gapura::after{left:auto;right:18%}
.jl-gapura button{pointer-events:auto;position:relative;z-index:1;display:block;width:100%;text-align:center;padding:12px 20px 13px;border-radius:12px;background:var(--rambu);box-shadow:inset 0 0 0 3px var(--rambu),inset 0 0 0 5px rgba(255,255,255,.95),0 10px 26px rgba(0,20,10,.35);font-family:${RAMBU}}
.jl-gapura small{display:block;font-size:15px;font-weight:600;line-height:1.2}.jl-gapura b{display:block;font-size:31px;font-weight:700;line-height:1.05;margin:1px 0 4px;text-wrap:balance}.jl-gapura span{display:block;font:500 13px/1.35 var(--f-body);opacity:.95}
@keyframes jl-turun{from{transform:translateY(-115%) rotate(-1.5deg)}}
.jl-panel{position:absolute;inset:0;pointer-events:auto;touch-action:none;color:var(--ink);display:flex}
.jl-tutup{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;flex:none;color:var(--ink-2)}.jl-tutup:hover{background:var(--surface-2)}
.jl-gulir{overflow:auto;overscroll-behavior:contain;touch-action:pan-y;min-height:0;scrollbar-width:thin}
.jl-lembar{align-items:flex-end;justify-content:center}
.jl-kartu{position:relative;width:100%;max-width:520px;max-height:min(64%,600px);display:flex;flex-direction:column;background:var(--surface);border-radius:22px 22px 0 0;box-shadow:0 -10px 40px rgba(0,14,20,.35);animation:jl-naik .32s cubic-bezier(.2,.9,.3,1)}@keyframes jl-naik{from{transform:translateY(60%);opacity:0}}
.jl-kartu header{position:relative;padding:18px 128px 10px 20px;min-height:104px;flex:none}.jl-jenis{font-weight:600;font-size:13px;line-height:1.35;color:var(--t)}.jl-kartu h2{font:700 24px/1.14 var(--f-display);margin-top:3px;text-wrap:balance}
.jl-kartu .jl-cap{position:absolute;right:12px;top:-26px;width:122px;height:122px;transform:rotate(-9deg);color:var(--t)}.jl-cap>svg{position:relative;display:block;width:100%;height:100%;overflow:visible}.jl-kartu .jl-cap.jl-kotak{top:12px;height:88px}.jl-kartu .jl-cap:not(.jl-kotak)::before{content:"";position:absolute;inset:0;border-radius:50%;background:var(--surface)}
.jl-baru .jl-cap>svg{animation:jl-cap .5s .42s cubic-bezier(.3,0,.2,1) both}@keyframes jl-cap{0%{opacity:0;transform:scale(2.6) rotate(16deg)}55%{opacity:1;transform:scale(.93)}75%{transform:scale(1.04)}100%{transform:none}}.jl-hormat.jl-baru .jl-cap>svg{animation:jl-tenang 1.2s .3s ease both}@keyframes jl-tenang{from{opacity:0}}
.jl-baru:not(.jl-hormat).jl-kartu{animation:jl-naik .32s cubic-bezier(.2,.9,.3,1),jl-hentak .22s .68s}@keyframes jl-hentak{40%{transform:translateY(4px)}}
.jl-kartu>.jl-gulir{padding:2px 20px 14px;font-size:15px;line-height:1.55}
.jl-ringkas{font-size:16px;line-height:1.5;color:var(--ink)}.jl-fakta{margin:12px 0 0;display:grid;gap:9px}.jl-fakta li{position:relative;padding-left:20px;color:var(--ink-2)}.jl-fakta li::before{content:"";position:absolute;left:2px;top:.55em;width:9px;height:9px;border-radius:50%;border:2.5px solid var(--t)}
.jl-tahu{margin-top:16px;padding:13px 16px 14px;border-radius:12px;background:var(--accent-soft);color:var(--ink)}.jl-tahu h3,.jl-sub{font:700 15px/1.3 var(--f-display)}.jl-hormat .jl-tahu{background:var(--surface-2)}
.jl-catat{margin-top:14px;font-size:13px;line-height:1.45;color:var(--muted)}.jl-sumber{margin-top:14px;font-size:13px;line-height:1.4;color:var(--muted)}.jl-sumber li{margin-top:2px}.jl-sumber a{display:inline-block;padding:5px 0;color:var(--brand-2);text-underline-offset:2px}
.jl-kaki{display:flex;gap:10px;padding:12px 20px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);flex:none}.jl-kaki .tombol{flex:1;min-height:48px;padding:0 12px}.jl-akar .tombol{border:1px solid transparent;padding:0 14px;background:var(--brand);color:#fff;min-height:46px;font-weight:600;gap:8px}.jl-akar .tombol.hantu{background:transparent;color:var(--ink);border-color:var(--line-strong)}.jl-akar.jl-gelap .tombol:not(.hantu){background:#2A5C9A}.jl-akar .tombol .jl-ik{width:19px;height:19px}.jl-akar .tombol:disabled{opacity:.55}
.jl-angka{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;margin:4px 0 0}.jl-angka div{padding:9px 0;border-bottom:1px solid var(--line)}.jl-angka dt{font-size:13px;color:var(--muted)}.jl-angka dd{margin:0;font:700 18px/1.25 var(--f-display)}.jl-angka small{font:500 13px var(--f-body);color:var(--ink-2)}
.jl-tautan{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.jl-tautan button{min-height:44px;padding:0 13px;border-radius:22px;border:1px solid var(--line-strong);font-size:14px;font-weight:600}.jl-tautan button.jl-sdh{border-color:var(--ok);color:var(--ok)}
.jl-penuh{background:var(--bg);flex-direction:column}
.jl-kepala{display:flex;align-items:center;gap:8px;padding:5px 6px 5px max(14px,env(safe-area-inset-left,0px));flex:none;min-height:54px}.jl-kepala h2{font:700 19px/1.15 var(--f-display);flex:1;min-width:0}.jl-kepala h2 small{display:block;font:500 13px/1.3 var(--f-body);color:var(--ink-2)}
.jl-pilih{display:flex;border-radius:12px;background:var(--surface-3);padding:3px}.jl-pilih button{min-height:44px;margin:-3px 0;padding:0 13px;font-weight:600;font-size:14px;position:relative;z-index:0;color:var(--ink-2)}.jl-pilih button[aria-pressed=true]{color:var(--ink)}.jl-pilih button[aria-pressed=true]::before{content:"";position:absolute;z-index:-1;inset:4px 2px;border-radius:9px;background:var(--surface);box-shadow:0 1px 3px rgba(0,0,0,.18)}
.jl-saring{display:flex;gap:7px;overflow-x:auto;touch-action:pan-x;padding:2px 14px 9px;scrollbar-width:none;flex:none}.jl-saring::-webkit-scrollbar{display:none}.jl-saring button{min-height:44px;margin:-3px 0;flex:none;position:relative;z-index:0;padding:0 14px;font-weight:600;font-size:14px;color:var(--ink-2)}.jl-saring button::before{content:"";position:absolute;z-index:-1;inset:4px 0;border-radius:20px;border:1px solid var(--line-strong);background:var(--surface)}.jl-saring button[aria-pressed=true]{color:#fff}.jl-saring button[aria-pressed=true]::before{background:var(--brand-2);border-color:transparent}.jl-gelap .jl-saring button[aria-pressed=true]{color:#0A111C}
.jl-badan{flex:1;display:flex;min-height:0;position:relative}.jl-daftar{display:none;width:100%;background:var(--surface);padding:4px 0 20px}.jl-peta.jl-lihat-daftar .jl-daftar{display:block}.jl-peta.jl-lihat-daftar .jl-bidang{display:none}
.jl-bidang{position:relative;flex:1;min-width:0;overflow:hidden}.jl-bidang .jl-kv{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}.jl-buka .jl-bidang .jl-kv{animation:jl-buka .55s cubic-bezier(.2,.8,.2,1)}@keyframes jl-buka{from{transform:perspective(900px) rotateX(38deg) scale(.86);opacity:.2}}
.jl-baris{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:7px 16px;text-align:left}.jl-baris:hover,.jl-baris.jl-dipilih{background:var(--surface-2)}.jl-baris .jl-cap{width:46px;height:46px;flex:none;color:var(--t)}.jl-baris span{flex:1;min-width:0;font-size:13px;line-height:1.35;color:var(--muted)}.jl-baris b{display:block;font-weight:600;font-size:15px;color:var(--ink)}
.jl-belum>svg{filter:grayscale(1);opacity:.32}
.jl-atur{position:absolute;right:10px;top:10px;display:grid;gap:8px}.jl-atur button{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;background:var(--surface);color:var(--ink);box-shadow:0 2px 10px rgba(20,14,0,.22)}
.jl-hak{position:absolute;right:0;bottom:0;padding:5px 9px;font-size:12px;line-height:1.3;border-radius:9px 0 0 0;background:color-mix(in srgb,var(--surface) 86%,transparent);color:var(--ink-2);text-decoration:none}
.jl-detil{position:absolute;left:10px;right:10px;bottom:34px;max-width:430px;margin:auto;padding:13px 14px 14px;border-radius:18px;background:var(--surface);box-shadow:0 8px 30px rgba(20,14,0,.32);animation:jl-naik .25s ease-out}.jl-detil .jl-atas{display:flex;gap:12px;align-items:center}.jl-detil .jl-cap{width:62px;height:62px;flex:none;color:var(--t)}.jl-detil h3{font:700 18px/1.2 var(--f-display)}.jl-detil .jl-atas div{flex:1;min-width:0}.jl-detil .jl-atas p{font-size:13.5px;line-height:1.4;color:var(--ink-2)}.jl-detil .jl-tutup{align-self:flex-start;margin:-8px -8px 0 -6px}.jl-detil .jl-kaki{padding:12px 0 0;border:0}.jl-detil .jl-kaki .tombol{font-size:14px;white-space:normal;line-height:1.2}.jl-detil .jl-catat{margin-top:9px}
.jl-buku{flex:1;min-height:0;display:flex;justify-content:center;padding:2px 12px calc(12px + env(safe-area-inset-bottom,0px));perspective:1800px;touch-action:pan-y}
.jl-hal{position:relative;flex:1;max-width:520px;background:var(--kertas);border-radius:14px;box-shadow:0 6px 24px rgba(20,14,0,.18);display:flex;flex-direction:column;padding:14px 16px 12px;min-width:0;overflow:hidden}.jl-dua .jl-hal:first-child{border-radius:14px 3px 3px 14px;background:linear-gradient(270deg,var(--lipat),transparent 34px) var(--kertas)}.jl-dua .jl-hal:last-child{border-radius:3px 14px 14px 3px;background:linear-gradient(90deg,var(--lipat),transparent 34px) var(--kertas)}
.jl-hal>h3{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font:700 16px/1.2 var(--f-display);margin-bottom:8px;flex:none}.jl-hal>h3 small{font:600 13px var(--f-body);color:var(--muted);font-variant-numeric:tabular-nums}
.jl-kisi{flex:1;min-height:0;display:grid;gap:4px;align-items:start;justify-items:center}.jl-kisi button{width:100%;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;border-radius:10px;height:100%;padding:2px 0}.jl-kisi button:hover{background:var(--lipat)}.jl-kisi .jl-cap{width:var(--uk);height:var(--uk);color:var(--t);transform:rotate(var(--m))}.jl-kisi .jl-kosong{border:1.5px dashed var(--line-strong);border-radius:50%}.jl-kisi .jl-persegi{height:calc(var(--uk)*.72);margin:calc(var(--uk)*.14) 0;border-radius:9px}.jl-kisi span{font:600 13px/1.15 ${RAMBU};text-align:center;color:var(--ink-2);text-wrap:balance;max-width:100%}.jl-kisi .jl-blm span{color:var(--muted)}
.jl-diri{flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;min-height:0}.jl-diri .jl-nama{font:700 15px/1.3 var(--f-body);color:var(--ink-2)}.jl-diri .jl-pangkat{font:800 clamp(30px,8.5vw,42px)/1.02 var(--f-display);color:var(--ok);text-wrap:balance}.jl-kolase{position:relative;flex:1;max-height:300px;min-height:120px;border-bottom:1.5px dashed var(--line-strong)}.jl-kolase .jl-cap{position:absolute;width:29%;color:var(--t);opacity:.92;mix-blend-mode:multiply}.jl-gelap .jl-kolase .jl-cap{mix-blend-mode:normal}.jl-kolase p{position:absolute;inset:0;margin:auto;width:168px;height:168px;border-radius:50%;border:2px dashed var(--line-strong);display:grid;place-items:center;text-align:center;padding:0 22px;font-size:14px;color:var(--ink-2)}.jl-mrz{font:500 clamp(10px,3.1vw,13px)/1.6 var(--f-mono);letter-spacing:.08em;color:var(--muted);white-space:nowrap;overflow:hidden}.jl-diri .jl-laj{display:grid;gap:12px}.jl-laj p{display:flex;justify-content:space-between;font-weight:600;font-size:14.5px}.jl-laj i{display:block;height:10px;border-radius:5px;background:var(--surface-3);overflow:hidden;margin-top:5px}.jl-laj i::before{content:"";display:block;height:100%;width:calc(var(--n)*100%);min-width:calc(min(var(--n)*999,1)*10px);background:var(--c);border-radius:5px}.jl-emas{background:linear-gradient(135deg,rgba(242,163,58,.42),transparent 55%),var(--kertas)}
.jl-stat li{padding:10px 0;border-bottom:1px solid var(--line);font-size:14.5px;line-height:1.45;color:var(--ink-2)}.jl-stat b{display:block;color:var(--ink)}.jl-stat small{display:block;font-size:13px;color:var(--muted)}.jl-stat a{display:inline-block;padding:5px 0;font-size:13px;color:var(--brand-2)}
.jl-kunci{flex:1;display:grid;place-content:center;justify-items:center;gap:12px;text-align:center;color:var(--ink-2);font-size:15px;line-height:1.5;padding:0 14px}.jl-kunci .jl-ik{width:44px;height:44px;color:var(--muted);stroke-width:1.5}
.jl-foto{background:#101A1C;color:#F4EEDF;flex-direction:column}.jl-foto .jl-kepala .jl-tutup{color:#F4EEDF}.jl-foto .jl-tutup:hover{background:rgba(255,255,255,.12)}.jl-foto .jl-kepala small{color:#BFC9C0}.jl-cetak{flex:1;min-height:0;position:relative;margin:4px 16px}.jl-cetak .jl-kv{position:absolute;inset:0;margin:auto;width:auto;height:auto;max-width:100%;max-height:100%;border-radius:4px;box-shadow:0 14px 44px rgba(0,0,0,.55);animation:jl-cetak .5s cubic-bezier(.2,.8,.3,1)}@keyframes jl-cetak{from{transform:translateY(-30px) rotate(-2deg);opacity:0}}
.jl-foto .jl-gaya{display:flex;gap:8px;justify-content:center;padding:8px 12px 0;flex-wrap:wrap}.jl-gaya button{min-height:44px;padding:0 14px;border-radius:22px;background:rgba(255,255,255,.1);font-weight:600;font-size:14px;display:flex;align-items:center;gap:7px}.jl-gaya button[aria-pressed=true]{background:#F4EEDF;color:#1A2322}.jl-gaya .jl-ik{width:16px;height:16px}.jl-foto .jl-kaki{border:0;width:min(460px,100%);margin:auto}.jl-foto .tombol.hantu{color:#F4EEDF;border-color:rgba(255,255,255,.35)}.jl-foto .jl-catat{text-align:center;color:#BFC9C0;margin:0;padding:0 16px 10px}
.jl-pesta{align-items:center;justify-content:center;background:rgba(6,22,26,.72);overflow:hidden}.jl-pesta>div{position:relative;z-index:1;width:min(400px,calc(100% - 32px));padding:24px 22px;border-radius:22px;background:var(--surface);text-align:center;animation:jl-muncul .5s .2s cubic-bezier(.2,1.3,.4,1) both}.jl-pesta h2{font:800 26px/1.12 var(--f-display);text-wrap:balance}.jl-pesta p{margin:8px 0 0;color:var(--ink-2);font-size:15px;line-height:1.5}.jl-pesta .jl-kaki{padding:18px 0 0;border:0}.jl-pesta>svg{position:absolute;left:50%;top:50%;width:190px;margin:-60px 0 0 -95px;color:#9FC4CC}.jl-pesta>i{position:absolute;width:var(--uk);height:var(--uk);border-radius:50%;border:3px solid var(--w);left:var(--x);top:-60px}
@media (min-width:700px),(max-height:440px){.jl-lembar{align-items:stretch;justify-content:flex-end;padding:12px max(12px,var(--ar)) 12px 12px}.jl-lembar .jl-kartu{width:min(384px,56%);max-height:100%;align-self:center;border-radius:20px;animation-name:jl-samping}.jl-lembar .jl-kartu .jl-cap:not(.jl-kotak){top:12px;width:104px;height:104px}.jl-kartu header{min-height:122px}@keyframes jl-samping{from{transform:translateX(40%);opacity:0}}}
@media (min-width:760px) and (min-height:441px){.jl-pilih{display:none}.jl-daftar{display:block;width:320px;flex:none;border-right:1px solid var(--line)}.jl-peta .jl-bidang{display:block}.jl-kiri{top:14px}.jl-kanan{top:14px}.jl-mini{width:116px;height:116px}.jl-suasana{top:14px;right:calc(var(--ar) + 128px)}.jl-kepala{padding-left:18px;padding-right:12px}.jl-rambu b{font-size:23px}}
@media (max-height:440px){.jl-alat{position:absolute;right:calc(100% + 8px);top:0;flex-direction:row}.jl-kiri{max-width:calc(100% - 300px)}.jl-mini{width:88px;height:88px}.jl-suasana{top:62px;right:calc(var(--ar) + 98px)}.jl-injak{width:80px;height:80px}.jl-injak.jl-rem{width:64px;height:64px}.jl-kepala{min-height:48px;padding-top:2px;padding-bottom:2px}.jl-saring{position:absolute;left:146px;right:194px;top:2px;padding:4px 0}.jl-detil{left:auto;right:66px;bottom:32px;width:min(400px,calc(100% - 80px))}.jl-lembar .jl-kartu .jl-cap:not(.jl-kotak){top:9px;width:90px;height:90px}.jl-kartu header{min-height:102px;padding:12px 108px 6px 20px}.jl-foto{display:grid;grid-template:auto 1fr auto auto/1fr 270px}.jl-foto .jl-kepala{grid-area:1/2}.jl-cetak{grid-area:1/1/5/2;margin:10px}.jl-foto .jl-gaya{grid-area:2/2;align-content:center}.jl-foto .jl-kaki{flex-wrap:wrap}.jl-diri{gap:8px}.jl-diri .jl-pangkat{font-size:28px}}
@media (min-width:700px) and (min-height:441px){.jl-gpr .jl-pesan{top:144px}}
/* HP: spanduk kecamatan cukup menggantikan rambu jalan sebentar, pemandangan tetap terbuka */
@media (max-width:640px),(max-height:440px){.jl-gpr .jl-kiri{opacity:1}.jl-rambu{transition:background .5s,opacity .25s .25s}.jl-gpr .jl-rambu{opacity:0;transition-delay:0s}.jl-gapura{left:var(--al);top:10px;width:max-content;max-width:calc(100% - 128px);margin:0;padding:0}.jl-gapura::before,.jl-gapura::after,.jl-gapura span{display:none}.jl-gapura button{text-align:left;padding:8px 14px 9px;border-radius:9px;box-shadow:inset 0 0 0 2.5px var(--rambu),inset 0 0 0 4px rgba(255,255,255,.94),0 4px 14px rgba(0,20,10,.28)}.jl-gapura small{font-size:14.5px}.jl-gapura b{font-size:20px;line-height:1.08;margin:1px 0 0}}
/* layar pendek: tombol singgah sebaris dengan Otomatis supaya pengendaranya tidak tertutup */
@media (max-height:720px){.jl-sentuh .jl-adaaksi [data-tahan=klakson]{visibility:hidden}.jl-sentuh .jl-adaaksi .jl-oto{width:50px;padding:0;gap:0;justify-content:center;font-size:0}.jl-sentuh .jl-aksi{right:calc(max(16px,var(--ar)) + 62px);bottom:calc(var(--ab) + 98px);min-height:50px;max-width:min(250px,calc(100% - 94px));padding:4px 18px 5px 12px}}
@media (max-height:440px){.jl-sentuh .jl-aksi{bottom:calc(var(--ab) + 90px)}}
@media (max-width:430px) and (max-height:720px){.jl-sentuh .jl-aksi{max-width:164px;padding:4px 15px 5px}.jl-sentuh .jl-aksi>span:first-child{display:none}.jl-sentuh .jl-aksi>span{min-width:0}.jl-sentuh .jl-aksi small{max-width:134px}}
.jl-diam *,.jl-diam *::before{animation:none!important;transition:none!important}@media print{.jl-akar{display:none}}`;

  /* ---------- alat kecil ---------- */
  var ID = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }), ID1 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
  function jepit(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ik(n) { return '<svg class="jl-ik" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IKON[n] + '"/></svg>'; }
  function buat(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }
  function jarakTeks(m) { return m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + " m" : ID1.format(m / 1000) + " km"; }
  function kmTeks(k) { return k < .95 ? Math.max(50, Math.round(k * 20) * 50) + " m" : k < 10 ? ID1.format(k) + " km" : Math.round(k) + " km"; }
  function km(a, b) { return Math.hypot((a.lon - b.lon) * 111.32, (a.lat - b.lat) * 110.57); }
  function bungkus(a) { return a - 2 * PI * Math.round(a / (2 * PI)); }
  function suasana(j) { return j < 4.5 || j >= 18.7 ? "Malam" : j < 10.5 ? "Pagi" : j < 14.8 ? "Siang" : j < 17.4 ? "Sore" : "Senja"; }
  function tanggal(t, panjang) { return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: panjang ? "long" : "short", year: "numeric" }); }
  function acak(b) { return function () { b = b * 16807 % 2147483647; return b / 2147483647; }; }
  function belah(s) { var k = s.split(" "), t = "", i = 0; if (k.length < 2) return [s]; while (i < k.length - 1 && (t + k[i]).length <= s.length / 2) t += (t ? " " : "") + k[i++]; if (!i) t = k[i++]; return [t, k.slice(i).join(" ")]; }

  J.antar = function (api, data, L) {
    var H = api.host, G = data.geo, esc = H.esc, diam = api.kurangiGerak, wadah = api.wadah, mati = false, dengar = {};
    var T = {}, K = {}, S = Object.assign({ tgl: {}, musik: true }, api.ambil("antar", null) || {}), terkunjungi = new Set(), tujuanId = null, pos = null, rutePath = null, nRute = 0, gelap = false;
    if (!S.tgl || typeof S.tgl !== "object") S.tgl = {}; Object.keys(S.tgl).forEach(function (k) { if (!isFinite(new Date(S.tgl[k]))) delete S.tgl[k]; }); /* simpanan rusak */
    data.tempat.forEach(function (t) { T[t.id] = t; }); data.kecamatan.forEach(function (k) { K[k.nama] = { d: k }; }); G.kecamatan.forEach(function (k) { if (K[k.nama]) { K[k.nama].lon = k.lon; K[k.nama].lat = k.lat; } });
    var KEC = data.kecamatan.map(function (k) { return k.nama; }), NT = data.tempat.length, SEPARUH = Math.ceil(NT / 2);
    function simpan() { api.simpan("antar", S); }
    function pada(n, f) { (dengar[n] = dengar[n] || []).push(f); return U; }
    function picu(n, v) { (dengar[n] || []).forEach(function (f) { f(v); }); }
    function klik() { api.bunyi.main("klik"); }
    function ada(id) { return terkunjungi.has(id) || (id.slice(0, 4) === "kec:" && terkunjungi.has(id.slice(4))); }
    function pakaiSet(s) { if (!s) return; if (s instanceof Set) terkunjungi = s; else if (Array.isArray(s)) terkunjungi = new Set(s); else { terkunjungi = new Set(Array.from(s.tempat || [])); Array.from(s.kecamatan || []).forEach(function (k) { terkunjungi.add("kec:" + String(k).replace("kec:", "")); }); } nCap = -1; }
    function jmlT() { return data.tempat.filter(function (t) { return ada(t.id); }).length; }
    function jmlK() { return KEC.filter(function (k) { return ada("kec:" + k); }).length; }
    function pangkat(n) { var p = PANGKAT[0]; PANGKAT.forEach(function (x) { if (n >= x[0]) p = x; }); return p[1]; }
    function letak(id) { return id.slice(0, 4) === "kec:" ? K[id.slice(4)] : T[id]; }
    function namaId(id) { return id.slice(0, 4) === "kec:" ? id.slice(4) : (T[id] || {}).judulPendek || ""; }
    function tinta(t) { return KAT[t.kategori][gelap ? 2 : 1]; }

    /* ---------- wadah dan tema ---------- */
    var gaya = document.createElement("style"); gaya.textContent = CSS; document.head.appendChild(gaya);
    var akar = buat('<div class="jl-akar' + (diam ? " jl-diam" : "") + (api.sentuh ? " jl-sentuh" : "") + '"><div class="jl-hud"></div><div class="jl-lapis"></div></div>'), hud = akar.firstChild, lapis = akar.lastChild;
    wadah.appendChild(akar);
    function tema() { var m = (getComputedStyle(akar).getPropertyValue("--surface") || "").trim().match(/^#(..)(..)(..)/); gelap = !!m && parseInt(m[1], 16) + parseInt(m[2], 16) + parseInt(m[3], 16) < 380; akar.classList.toggle("jl-gelap", gelap); }
    tema(); if (window.matchMedia) api.pada(matchMedia("(prefers-color-scheme: dark)"), "change", tema);

    /* ---------- cap ---------- */
    var nCapId = 0;
    /* isi cap dari bagian landmark; atribut ukurannya diseragamkan supaya bisa disisipkan */
    function isiCap(id) {
      var s = ""; try { s = L && L.cap ? L.cap(id) || "" : ""; } catch (e) {}
      if (!/<svg/.test(s)) s = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(4.8 4.8) scale(.6)" d="' + IKON[(T[id] || {}).kategori || "kota"] + '"/><circle cx="12" cy="12" r="10.5"/></svg>';
      return s.slice(s.indexOf("<svg")).replace(/<svg[^>]*>/, function (a) { a = a.replace(/\s(width|height|x|y|class|style)="[^"]*"/g, ""); return a.indexOf("viewBox") < 0 ? a.replace("<svg", '<svg viewBox="0 0 120 120"') : a; });
    }
    /* cap besar di kartu: isi + tulisan melingkar (nama dan tanggal) */
    function capBesar(t) {
      var n = "jl-lk" + (++nCapId), w = S.tgl[t.id], b = t.kecamatan.toUpperCase() + (w ? " \u00b7 " + tanggal(w).toUpperCase() : ""), a = t.judulPendek.toUpperCase();
      return '<svg viewBox="0 0 132 132" aria-hidden="true"><defs><path id="' + n + 'a" d="M13 66a53 53 0 0 1 106 0"/><path id="' + n + 'b" d="M6 66a60 60 0 0 0 120 0"/></defs><g fill="none" stroke="currentColor"><circle cx="66" cy="66" r="64" stroke-width="2.2"/><circle cx="66" cy="66" r="48.5" stroke-width="1"/></g>' +
        '<g fill="currentColor" font-family="Barlow Semi Condensed,Arial Narrow,sans-serif" font-weight="700" text-anchor="middle"><text font-size="' + (a.length > 20 ? 10 : 11.5) + '" letter-spacing=".5"><textPath href="#' + n + 'a" startOffset="50%">' + esc(a) + '</textPath></text><text font-size="' + (b.length > 26 ? 9 : 10) + '" letter-spacing=".4"><textPath href="#' + n + 'b" startOffset="50%">' + esc(b) + "</textPath></text></g>" +
        isiCap(t.id).replace("<svg", '<svg x="22" y="22" width="88" height="88"') + "</svg>";
    }
    /* cap kecamatan: persegi, lonjong, atau segi delapan, dengan motif sesuai jalurnya */
    function capKec(nama) {
      var i = KEC.indexOf(nama), b = nama.length > 11 ? belah(nama) : [nama], bk = Math.max.apply(null, b.map(function (x) { return x.length; })), uk = Math.min(b.length > 1 ? 21 : 27, 160 / bk), k = ["Muara Wis", "Muara Muntai", "Kota Bangun", "Kenohan"].indexOf(nama) >= 0, laut = ["Samboja", "Marang Kayu", "Muara Badak", "Anggana", "Muara Jawa"].indexOf(nama) >= 0;
      var bingkai = [function (d) { return '<rect x="' + (3 + d) + '" y="' + (3 + d) + '" width="' + (114 - 2 * d) + '" height="' + (80 - 2 * d) + '" rx="' + (9 - d) + '"/>'; }, function (d) { return '<ellipse cx="60" cy="43" rx="' + (57 - d) + '" ry="' + (40 - d) + '"/>'; },
        function (d) { return '<path d="M' + (20 + d * .4) + " " + (3 + d) + "H" + (100 - d * .4) + "L" + (117 - d) + " 20V66L" + (100 - d * .4) + " " + (83 - d) + "H" + (20 + d * .4) + "L" + (3 + d) + ' 66V20z"/>'; }][i % 3];
      var gambar = k ? "M46 22h28l-4 6H50zM54 22v-6h9l5 6" : laut ? "M42 20q4.5-5 9 0t9 0 9 0 9 0M46 27q4.5-5 9 0t9 0 9 0" : "M44 27l9-12 6 7 5-6 12 11z", y = 34 + (b.length > 1 ? 17 : 21);
      return '<svg viewBox="0 0 120 86" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><g stroke-width="2.4">' + bingkai(0) + '</g><g stroke-width="1">' + bingkai(4.5) + '</g><path stroke-width="1.7" d="' + gambar + '"/><path stroke-width="1.2" d="M38 ' + (b.length > 1 ? 75 : 68) + 'h44"/></g><g fill="currentColor" text-anchor="middle" font-family="Barlow Semi Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="' + uk.toFixed(1) + '">' +
        b.map(function (x, j) { return '<text x="60" y="' + (y + j * uk * .92) + '">' + esc(x) + "</text>"; }).join("") + "</g></svg>";
    }
    /* svg ke gambar satu warna, untuk dipakai di kanvas */
    function svgGambar(svg, warna, w, h, jadi) {
      var g = new Image(), s = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" color="' + warna + '" width="' + w + '" height="' + h + '"').replace(/currentColor/g, warna).replace(/(xmlns="[^"]*")(.*?)\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/, "$1$2");
      g.onload = function () { if (!mati) jadi(g); }; g.onerror = function () { jadi(null); }; g.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    }

    /* ---------- HUD ---------- */
    hud.innerHTML = '<div class="jl-kiri"><div class="jl-rambu"><b></b><span></span></div><div class="jl-tuju" hidden><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 19.5 20 12 16 4.5 20z"/></svg></i><span><b></b><em style="font-style:normal"></em></span><button type="button" data-a="batal" aria-label="Berhenti dituntun">' + ik("x") + '</button></div><div class="jl-laju"><b>0</b>km/j</div></div>' +
      '<div class="jl-kanan"><button type="button" class="jl-mini" data-a="peta" aria-label="Buka peta" title="Peta (M)"><canvas class="jl-kv"></canvas></button><button type="button" class="jl-jam jl-pudar" data-a="jam" aria-expanded="false" title="Waktu dan musik"></button><div class="jl-alat jl-pudar">' +
      [["paspor", "Buka paspor", "Paspor (B)", '<em aria-hidden="true">0</em>'], ["foto", "Ambil foto", "Foto (F)", ""], ["kamera", "Ganti pandangan", "Pandangan (C)", ""]].map(function (b) { return '<button type="button" class="jl-bulat" data-a="' + b[0] + '" aria-label="' + b[1] + '" title="' + b[2] + '">' + ik(b[0]) + b[3] + "</button>"; }).join("") + "</div></div>" +
      '<div class="jl-suasana" role="group" aria-label="Waktu dan musik" hidden><p>Mau jalan kapan?</p>' + WAKTU.map(function (w) { return '<button type="button" data-w="' + w[1] + '">' + w[0] + "</button>"; }).join("") + '<button type="button" class="jl-nada" data-a="musik">' + ik("musik") + "<span></span></button></div>" +
      '<div class="jl-stir"><i></i><span>Geser untuk belok</span></div>' +
      '<div class="jl-pedal"><button type="button" class="jl-bulat jl-pudar" data-tahan="klakson" aria-label="Klakson">' + ik("klakson") + '</button><button type="button" class="jl-bulat jl-oto" data-a="oto" aria-pressed="false" title="Motor jalan sendiri (O)">' + ik("oto") + 'Otomatis</button><button type="button" class="jl-injak jl-rem" data-tahan="rem">Rem</button><button type="button" class="jl-injak jl-gas" data-tahan="gas">Gas<small>\u2191 kencang</small></button></div>' +
      '<button type="button" class="jl-aksi" data-a="aksi" hidden><span></span><span><b></b><small></small></span><kbd>E</kbd></button>' +
      '<div class="jl-tuts" aria-hidden="true">' + [["W A S D", "jalan"], ["Spasi", "rem"], ["Shift", "kencang"], ["E", "singgah"], ["O", "otomatis"], ["M", "peta"], ["B", "paspor"], ["F", "foto"], ["C", "pandangan"], ["H", "klakson"], ["P", "jeda"]].map(function (k) { return "<span><kbd>" + k[0] + "</kbd>" + k[1] + "</span>"; }).join("") + "</div>";
    var pesanEl = buat('<p class="jl-pesan" role="status" aria-live="polite"></p>'); akar.appendChild(pesanEl);
    var q = function (s) { return hud.querySelector(s); }, E = { rambu: q(".jl-rambu"), jalan: q(".jl-rambu b"), kec: q(".jl-rambu span"), tuju: q(".jl-tuju"), tPanah: q(".jl-tuju i"), tNama: q(".jl-tuju b"), tJarak: q(".jl-tuju em"), laju: q(".jl-laju b"), mini: q(".jl-mini .jl-kv"), jam: q(".jl-jam"), cap: q(".jl-alat em"), sua: q(".jl-suasana"), aksi: q(".jl-aksi"), stir: q(".jl-stir"), nub: q(".jl-stir i"), gas: q(".jl-gas"), oto: q('[data-a="oto"]'), tuts: q(".jl-tuts"), nada: q(".jl-nada span") };
    var lalu = {}, nCap = -1, otomatis = false, dekat = null, jamKini = 12, tSadar = 0, tTuts = 0, jamPesan = 0, moda = "motor", kompas = 0;
    function tulis(el, k, v) { if (lalu[k] !== v) { lalu[k] = v; el.textContent = v; return true; } }
    function sadar() { tSadar = 0; hud.classList.remove("jl-santai"); }
    function catatPos(s) { if (s.lon == null) return; pos = { lon: s.lon, lat: s.lat }; kompas = s.kompas != null ? s.kompas : s.arah != null ? PI - s.arah : kompas; }
    function segarkan(s) {
      catatPos(s.posisi || s); if (s.lon == null && (s.kompas != null || s.arah != null)) kompas = s.kompas != null ? s.kompas : PI - s.arah;
      moda = s.moda || "motor"; var air = moda !== "motor" && moda !== "jalan", jl = air ? (moda === "feri" ? "Naik feri" : "Naik klotok") : (s.jalan || "").replace(/^Jalan /, "Jl. ").replace(/Poros /, "").replace("Jembatan Kartanegara", "Jembatan Kutai Kartanegara").replace("Jembatan Mahkota II", "Jembatan Achmad Amins"), kc = s.kecamatan || "";
      if (tulis(E.jalan, "jalan", jl || kc)) { E.rambu.classList.remove("jl-ganti"); void E.rambu.offsetWidth; E.rambu.classList.add("jl-ganti"); }
      tulis(E.kec, "kec", jl ? (kc ? "Kec. " + kc : "") : s.luar === false ? "Kutai Kartanegara" : "Di luar jalan"); if (lalu.air !== air) { lalu.air = air; E.rambu.classList.toggle("jl-air", air); }
      tulis(E.laju, "laju", String(Math.round(Math.abs(s.laju || 0))));
      var t = s.tujuan; if (lalu.adaT !== !!t) { lalu.adaT = !!t; E.tuju.hidden = !t; if (!t) tujuanId = null; }
      if (t) { tulis(E.tNama, "tn", namaId(t.id || tujuanId || "") || t.nama); tulis(E.tJarak, "tj", t.sampai ? "Sudah sampai" : t.jarak < 40 ? "Sudah dekat" : t.km != null ? kmTeks(t.km) : jarakTeks(t.jarak)); var sd = lalu.sd || 0; sd += bungkus((t.sudut || 0) - sd); if (Math.abs(sd - (lalu.sd || 0)) > .02) { lalu.sd = sd; E.tPanah.style.transform = "rotate(" + sd.toFixed(2) + "rad)"; } }
      if (s.jam != null) { jamKini = s.jam; var m = Math.floor((s.jam % 24) * 6) * 10, j = String(Math.floor(m / 60)).padStart(2, "0") + "." + String(m % 60).padStart(2, "0"); if (lalu.jam !== j) { lalu.jam = j; var n = suasana(s.jam); E.jam.innerHTML = ik(n === "Malam" ? "malam" : "terang") + "<span>" + j + "</span>"; E.jam.setAttribute("aria-label", "Jam " + j + ", " + n + ". Atur waktu dan musik"); } }
      var d = s.dekat && (s.dekat.id || s.dekat.teks) ? s.dekat : null, dk = d ? (d.id || "") + "|" + (d.teks || "") : "";
      if (lalu.dk !== dk) { lalu.dk = dk; dekat = d; E.aksi.hidden = !d; hud.classList.toggle("jl-adaaksi", !!d); if (d) { var tk = d.teks || "Singgah", nm = (T[d.id] || {}).judulPendek || d.nama || ""; E.aksi.children[0].innerHTML = ik(/klotok|perahu|feri/i.test(tk) ? "perahu" : "pin"); E.aksi.children[1].firstChild.textContent = tk; E.aksi.children[1].lastChild.textContent = tk.indexOf(nm) < 0 ? nm : ""; E.aksi.style.animation = "none"; void E.aksi.offsetWidth; E.aksi.style.animation = ""; } }
      if (s.otomatis != null && !!s.otomatis !== otomatis) aturOto(!!s.otomatis, true);
      if (s.terkunjungi) pakaiSet(s.terkunjungi); if (nCap !== terkunjungi.size) { nCap = terkunjungi.size; tulis(E.cap, "cap", String(jmlT())); E.cap.parentNode.setAttribute("aria-label", "Buka paspor, " + lalu.cap + " dari " + NT + " cap"); }
      hud.classList.toggle("jl-nonton", otomatis && tSadar > 5 && E.sua.hidden);
      hud.classList.toggle("jl-santai", tSadar > 4 && Math.abs(s.laju || 0) > 6 && E.sua.hidden);
    }
    function pesan(t, detik) { pesanEl.textContent = t; pesanEl.classList.add("jl-ada"); clearTimeout(jamPesan); jamPesan = setTimeout(hapusPesan, (detik || Math.max(2.6, t.length * .06)) * 1000); }
    function hapusPesan() { pesanEl.classList.remove("jl-ada"); }
    function aturOto(v, senyap) { otomatis = v; E.oto.setAttribute("aria-pressed", v); if (!senyap) picu("otomatis", v); }
    function bukaSuasana(v) { E.sua.hidden = !v; E.jam.setAttribute("aria-expanded", v); if (v) Array.prototype.forEach.call(E.sua.querySelectorAll("[data-w]"), function (b) { b.setAttribute("aria-pressed", b.textContent === suasana(jamKini)); }); }
    function tandaMusik() { E.nada.textContent = S.musik ? "Musik menyala" : "Musik mati"; E.nada.parentNode.setAttribute("aria-pressed", S.musik); }
    var AKSI = {
      peta: function () { bukaPeta(); }, paspor: function () { bukaPaspor(); }, foto: function () { picu("foto"); }, kamera: function () { picu("kamera"); }, oto: function () { aturOto(!otomatis); }, aksi: function () { if (dekat) picu("aksi", dekat.id); },
      jam: function () { bukaSuasana(E.sua.hidden); }, musik: function () { tekanMusik(); }, batal: function () { tujuanId = null; picu("tujuan", null); }
    };
    api.pada(hud, "click", function (e) {
      var b = e.target.closest("button"); if (!b) return; sadar(); var a = b.getAttribute("data-a"), w = b.getAttribute("data-w");
      if (w) { klik(); picu("jam", +w); bukaSuasana(false); } else if (a) { klik(); AKSI[a](); }
      if (e.detail && !tumpuk.length) panggung.focus({ preventScroll: true }); /* supaya Spasi tidak menekan tombol yang sama */
    });

    /* ---------- kendali ---------- */
    var panggung = wadah.parentNode, tirai = panggung.querySelector("[data-tutup]"), jari = new Map(), tuts = {}, M = { gas: 0, belok: 0, rem: 0, lari: false, aksi: false, klakson: false }, sudahStir = false;
    function lepas(id) { var f = jari.get(id); if (!f) return; jari.delete(id); if (f.j === "stir") E.stir.classList.remove("jl-ada"); tampilInjak(); }
    function lepasSentuh() { Array.from(jari.keys()).forEach(function (id) { if (jari.get(id).s) lepas(id); }); }
    function lepasSemua() { Array.from(jari.keys()).forEach(lepas); tuts = {}; M.gas = M.belok = M.rem = 0; M.lari = M.aksi = M.klakson = false; }
    function tampilInjak() { var ada = {}, lari = false; jari.forEach(function (f) { ada[f.j] = 1; lari = lari || !!f.lari; }); Array.prototype.forEach.call(hud.querySelectorAll("[data-tahan]"), function (b) { b.classList.toggle("jl-tekan", !!ada[b.getAttribute("data-tahan")]); }); E.gas.classList.toggle("jl-lari", lari); }
    api.pada(wadah, "pointerdown", function (e) {
      sadar(); mulaiMusik(); if (tumpuk.length || e.button || !e.target.closest) return;
      var s = e.pointerType === "touch"; if (s) { akar.classList.add("jl-sentuh"); if (e.isPrimary) lepasSentuh(); /* jari pertama: sisa jari lama pasti sudah hilang */ }
      var b = e.target.closest("[data-tahan]"), r = wadah.getBoundingClientRect();
      if (!E.sua.hidden && !e.target.closest(".jl-suasana,.jl-jam")) bukaSuasana(false);
      if (b) { var j = b.getAttribute("data-tahan"); jari.set(e.pointerId, { j: j, s: s, y0: e.clientY }); if (j === "klakson") picu("klakson"); tampilInjak(); if (e.cancelable) e.preventDefault(); return; }
      if (e.target.closest("button,a,input,.jl-lapis,.jl-suasana")) return;
      var ada = false; jari.forEach(function (f) { ada = ada || f.j === "stir"; });
      if (s && !ada && e.clientX - r.left < r.width * .55) { jari.set(e.pointerId, { j: "stir", s: s, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }); sudahStir = true; E.stir.classList.remove("jl-contoh"); E.stir.classList.add("jl-ada"); E.stir.style.transform = "translate(" + (e.clientX - r.left) + "px," + (e.clientY - r.top) + "px)"; E.nub.style.transform = ""; }
      else jari.set(e.pointerId, { j: "lihat", s: s, x: e.clientX, y: e.clientY });
    });
    api.pada(window, "pointermove", function (e) {
      if (e.pointerType === "mouse" && (e.movementX || e.movementY)) sadar();
      var f = jari.get(e.pointerId); if (!f) return;
      if (f.j === "stir") { var dx = e.clientX - f.x0, dy = e.clientY - f.y0, p = Math.hypot(dx, dy) || 1, k = Math.min(1, 50 / p); f.x = e.clientX; f.y = e.clientY; if (p > 84) { f.x0 += dx * (1 - 84 / p); f.y0 += dy * (1 - 84 / p); } E.nub.style.transform = "translate(" + dx * k + "px," + dy * k + "px)"; }
      else if (f.j === "lihat") { picu("lihat", { dx: e.clientX - f.x, dy: e.clientY - f.y }); f.x = e.clientX; f.y = e.clientY; }
      else if (f.j === "gas" || f.j === "rem") { /* jempol boleh bergeser dari gas ke rem tanpa diangkat */
        var b = ["gas", "rem"].filter(function (n) { var r = q(".jl-" + n).getBoundingClientRect(); return e.clientX > r.left - 6 && e.clientX < r.right + 6 && e.clientY > r.top - 6 && e.clientY < r.bottom + 6; })[0], l = f.j === "gas" && f.y0 - e.clientY > 26;
        if ((b && b !== f.j && !l) || !!f.lari !== l) { if (b && !l && b !== f.j) { f.j = b; f.y0 = e.clientY; } f.lari = f.j === "gas" && l; tampilInjak(); } }
    });
    ["pointerup", "pointercancel"].forEach(function (n) { api.pada(window, n, function (e) { lepas(e.pointerId); }); });
    ["touchend", "touchcancel"].forEach(function (n) { api.pada(window, n, function (e) { if (!e.touches.length) lepasSentuh(); }); }); /* jari lepas di luar layar */
    api.pada(window, "blur", lepasSemua); api.pada(hud, "contextmenu", function (e) { e.preventDefault(); }); api.onJeda(lepasSemua);
    var CEPAT = { KeyE: "aksi", Enter: "aksi", KeyC: "kamera", KeyF: "foto", KeyM: "peta", KeyO: "oto", KeyB: "paspor" };
    api.pada(window, "keydown", function (e) {
      if ((tirai && !tirai.hidden) || api.dijeda() || e.ctrlKey || e.metaKey || e.altKey) return;
      var teks = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || ""), P = tumpuk[tumpuk.length - 1];
      if (P) { /* panel terbuka: papan ketik milik panel, bukan milik jeda atau motor */
        if (panggung.querySelector(".gm-bar").contains(e.target) && e.key !== "Escape") return;
        e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); P.tutup(); return; }
        if (e.key === "Tab") { var f = Array.prototype.filter.call(P.el.querySelectorAll("a[href],button,input,[tabindex='0']"), function (x) { return !x.disabled && x.getClientRects().length; }), n = f.indexOf(document.activeElement); e.preventDefault(); if (f.length) f[n < 0 ? (e.shiftKey ? f.length - 1 : 0) : (n + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return; }
        if (P.kunci && !teks) P.kunci(e); return;
      }
      if (teks) return; mulaiMusik();
      if (e.key === "Escape" && !E.sua.hidden) { e.stopPropagation(); bukaSuasana(false); return; }
      if ((e.code === "Space" || e.code === "Enter") && /^(A|BUTTON)$/.test((e.target || {}).tagName || "")) return;
      if (!e.repeat) { if (e.code === "KeyH") picu("klakson"); if (CEPAT[e.code]) { if (e.code === "KeyM") e.preventDefault(); AKSI[CEPAT[e.code]](); if (tumpuk.length) return; } }
      tuts[e.code] = 1;
    }, true);
    api.pada(window, "keyup", function (e) { delete tuts[e.code]; });
    function masukan(dt) {
      var k = tuts, belok = 0, gas = 0, rem = 0, lari = false, klak = !!k.KeyH, halus = true;
      if (tumpuk.length) return;
      if (k.KeyA || k.ArrowLeft) belok--; if (k.KeyD || k.ArrowRight) belok++; if (k.KeyW || k.ArrowUp) gas = 1; if (k.KeyS || k.ArrowDown || k.Space) rem = 1; lari = !!(k.ShiftLeft || k.ShiftRight);
      jari.forEach(function (f) {
        if (f.j === "gas") { gas = 1; lari = lari || !!f.lari; } else if (f.j === "rem") rem = 1; else if (f.j === "klakson") klak = true;
        else if (f.j === "stir") { var x = jepit((f.x - f.x0) / 50, -1, 1), y = (f.y - f.y0) / 50, a = Math.max(0, Math.abs(x) - .1) / .9; belok = Math.sign(x) * Math.pow(a, 1.35); halus = false; if (y < -.62) gas = Math.max(gas, Math.min(1, (-y - .4) / .5)); else if (y > .85) rem = Math.max(rem, .8); } /* satu jempol: dorong ke atas = gas */
      });
      var v = (halus ? (belok ? 4.5 : 7) : 16) * dt; M.belok += jepit(belok - M.belok, -v, v); M.gas += jepit(gas - M.gas, -8 * dt, 5 * dt); M.rem = rem; M.lari = lari; M.klakson = klak; M.aksi = !!(k.KeyE || k.Enter);
    }

    /* ---------- lapisan peta dari data asli ---------- */
    var LAP = null;
    function garis(t, p, tutup) { p = p || new Path2D(); t.forEach(function (a, i) { if (i) p.lineTo(a[0] - PX, PY - a[1]); else p.moveTo(a[0] - PX, PY - a[1]); }); if (tutup) p.closePath(); return p; }
    function lapisan() {
      if (LAP) return LAP; var ember = {}, l = LAP = { air: [], jalan: {}, kota: {}, nama: [] };
      var c = G.pantai.filter(function (p) { return p.id === "pesisir"; })[0].titik;
      l.darat = garis([[114, -2], [116.7, -2]].concat(c, [[118.1, 1], [118.2, 3], [114, 3]]), null, true);
      l.pulau = new Path2D(); G.pantai.forEach(function (p) { if (p.id !== "pesisir") garis(p.titik, l.pulau, true); });
      l.kab = new Path2D(); l.tetangga = new Path2D(); G.batas.forEach(function (b, i) { garis(b.titik, i ? l.tetangga : l.kab, true); });
      l.danau = new Path2D(); G.danau.forEach(function (d) { garis(d.titik, l.danau, true); });
      G.sungai.forEach(function (s) { var m = s.id === "mahakam" ? 4.4 : /Delta/.test(s.nama) ? 2.2 : s.lebar >= 120 ? 1.7 : 1.1;
        for (var i = 1; i < s.titik.length; i++) { var w = Array.isArray(s.lebar) ? (s.lebar[i] + s.lebar[i - 1]) / 2 : s.lebar, k = m + "|" + Math.round(w / 80), e = ember[k]; if (!e) { e = ember[k] = { p: new Path2D(), l: w / 111320, m: m }; l.air.push(e); } garis([s.titik[i - 1], s.titik[i]], e.p); } });
      l.air.sort(function (a, b) { return a.m - b.m; });
      [[G.jalan, l.jalan], [G.jalanKota, l.kota]].forEach(function (x) { x[0].forEach(function (j) { var k = /^(trunk|primary|secondary|tertiary|feri|perahu)$/.test(j.kelas) ? j.kelas : "kecil"; x[1][k] = garis(j.titik, x[1][k]); }); });
      var sdh = {}; G.jalanKota.concat(G.jalan).forEach(function (j) { if (!/^Jalan/.test(j.nama || "") || sdh[j.nama] || j.titik.length < 2) return; sdh[j.nama] = 1; var m = j.titik[j.titik.length >> 1]; l.nama.push([j.nama.replace("Jalan ", "Jl. "), m[0], m[1], "jalan", 11000]); });
      return l;
    }
    /* menggambar peta dasar; c sudah bertransformasi ke derajat, s = piksel per derajat */
    function dasar(c, s, W, kota) {
      var l = lapisan(), z = Math.pow(s / 140, .22), px = 1 / s; c.lineJoin = c.lineCap = "round";
      c.fillStyle = W.luar; c.fill(l.darat); c.fillStyle = W.kab; c.fill(l.kab); c.fillStyle = W.kota; c.fill(l.tetangga);
      c.strokeStyle = W.airTepi; c.lineWidth = 1.2 * px; c.globalAlpha = .55; c.stroke(l.darat); c.globalAlpha = 1;
      c.fillStyle = c.strokeStyle = W.airTepi; c.lineWidth = 2 * px; c.stroke(l.danau); l.air.forEach(function (a) { c.lineWidth = Math.max(a.l, a.m * z * px) + 1.8 * px; c.stroke(a.p); });
      c.fillStyle = c.strokeStyle = W.air; c.fill(l.danau); l.air.forEach(function (a) { c.lineWidth = Math.max(a.l, a.m * z * px); c.stroke(a.p); });
      c.fillStyle = W.pulau; c.fill(l.pulau); c.strokeStyle = W.airTepi; c.lineWidth = .7 * px; c.stroke(l.pulau);
      if (!kota) { c.setLineDash([5 * px, 3.5 * px]); c.strokeStyle = W.kota2; c.globalAlpha = .5; c.lineWidth = px; c.stroke(l.tetangga); c.globalAlpha = 1; c.strokeStyle = W.tepi; c.lineWidth = 1.7 * px; c.setLineDash([8 * px, 3.5 * px, 1.5 * px, 3.5 * px]); c.stroke(l.kab); c.setLineDash([]); }
      var lb = { kecil: 1.1, tertiary: 1.3, secondary: 1.6, primary: 2, trunk: 2.3 }, zj = Math.pow(s / 140, kota ? .3 : .26);
      ["kecil", "tertiary", "secondary", "primary", "trunk"].forEach(function (k) { [l.kota, l.jalan].forEach(function (g, i) { if (!g[k] || (!i && s < 1100)) return; c.strokeStyle = W.halo; c.lineWidth = (lb[k] * zj + 1.6) * px; c.stroke(g[k]); c.strokeStyle = W.jalan[k]; c.lineWidth = lb[k] * zj * px; c.stroke(g[k]); }); });
      c.strokeStyle = W.perahu; c.lineWidth = 1.7 * px; c.setLineDash([.1 * px, 4.5 * px]); if (l.jalan.perahu) c.stroke(l.jalan.perahu); if (l.jalan.feri) c.stroke(l.jalan.feri); c.setLineDash([]);
      if (rutePath) { c.strokeStyle = W.halo; c.lineWidth = 6.5 * px; c.stroke(rutePath); c.strokeStyle = W.rute; c.lineWidth = 3.4 * px; c.setLineDash([7 * px, 6 * px]); c.stroke(rutePath); c.setLineDash([]); }
    }
    /* peta mini: alas utara-di-atas digambar sekali-sekali, tiap bingkai tinggal diputar */
    var mini = { k: document.createElement("canvas"), s: 0, x: 0, y: 0, kunci: "" }, halusP = null;
    function gambarMini(dt) {
      if (!pos || tumpuk.length || hud.style.display === "none") return; var kv = E.mini, u = kv.clientWidth, d = Math.min(2, window.devicePixelRatio || 1); if (!u) return; if (kv.width !== Math.round(u * d)) kv.width = kv.height = Math.round(u * d);
      var x = pos.lon - PX, y = PY - pos.lat, h = halusP; if (!h || Math.hypot(h.x - x, h.y - y) > .03) h = halusP = { x: x, y: y, k: kompas }; var e = 1 - Math.exp(-9 * dt); h.x += (x - h.x) * e; h.y += (y - h.y) * e; h.k += bungkus(kompas - h.k) * e; x = h.x; y = h.y;
      var c = kv.getContext("2d"), r = u / 2, malam = jamKini < 5 || jamKini > 18.6, W = WARNA[malam ? "gelap" : "terang"], jr = Math.hypot(x * 111.32, y * 110.57), s = (moda === "motor" ? 32 : 24) * (15 + 125 * Math.exp(-Math.pow(jr / 7, 1.6))) * u / 90, cs = Math.cos(-h.k), sn = Math.sin(-h.k), m = mini, o = Math.ceil(u * 1.42) + 60, kn = u + "|" + d + malam + nRute;
      if (m.kunci !== kn || Math.abs(s / m.s - 1) > .05 || Math.hypot(x - m.x, y - m.y) * m.s > 28) { m.kunci = kn; m.s = s; m.x = x; m.y = y; m.k.width = m.k.height = o * d; var g = m.k.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = W.laut; g.fillRect(0, 0, o, o); g.translate(o / 2, o / 2); g.scale(s, s); g.translate(-x, -y); dasar(g, s, W, true); }
      c.setTransform(d, 0, 0, d, r * d, r * d); c.save(); c.rotate(-h.k); c.scale(s / m.s, s / m.s); c.drawImage(m.k, (m.x - x) * m.s - o / 2, (m.y - y) * m.s - o / 2, o, o); c.restore();
      function ke(p) { var a = (p.lon - PX - x) * s, b = (PY - p.lat - y) * s; return [a * cs - b * sn, a * sn + b * cs]; }
      data.tempat.forEach(function (t) { var a = ke(t), sd; if (Math.hypot(a[0], a[1]) > r + 4) return; sd = ada(t.id); c.beginPath(); c.arc(a[0], a[1], 5, 0, 7); c.fillStyle = sd ? KAT[t.kategori][malam ? 2 : 1] : W.ikon; c.fill(); c.lineWidth = 2; c.strokeStyle = sd ? W.ikon : W.teks; c.stroke(); });
      if (tujuanId && letak(tujuanId)) { var a = ke(letak(tujuanId)), p = Math.hypot(a[0], a[1]), k = Math.min(1, (r - 11) / (p || 1)); c.beginPath(); c.arc(a[0] * k, a[1] * k, 6.5, 0, 7); c.fillStyle = "#F2A33A"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#231300"; c.stroke(); }
      c.font = "700 12px " + RAMBU; c.textAlign = "center"; c.textBaseline = "middle"; var ux = Math.sin(-h.k) * (r - 10), uy = -Math.cos(-h.k) * (r - 10); c.fillStyle = "#A0392B"; c.beginPath(); c.arc(ux, uy, 7.5, 0, 7); c.fill(); c.fillStyle = "#fff"; c.fillText("U", ux, uy + .5);
      panah(c, 9);
    }
    function panah(c, u) { c.beginPath(); c.moveTo(0, -u); c.lineTo(u * .72, u * .78); c.lineTo(0, u * .4); c.lineTo(-u * .72, u * .78); c.closePath(); c.lineJoin = "round"; c.lineWidth = 3.4; c.strokeStyle = "#fff"; c.stroke(); c.fillStyle = "#0a6844"; c.fill(); }

    /* ---------- panel ---------- */
    var tumpuk = [];
    function panel(o) {
      var el = buat('<div class="jl-panel ' + o.kelas + '" role="dialog" aria-modal="true" aria-label="' + esc(o.label) + '" tabindex="-1">' + o.html + "</div>"), beres, asal = document.activeElement, lahir = performance.now(), bawah = tumpuk[tumpuk.length - 1], P;
      P = { el: el, kunci: o.kunci, janji: new Promise(function (ok) { beres = ok; }), tutup: function (v) {
        if (P.mati) return; P.mati = true; tumpuk.splice(tumpuk.indexOf(P), 1); if (o.saatTutup) o.saatTutup(); el.remove(); var b = tumpuk[tumpuk.length - 1]; if (b) { b.el.inert = false; if (b.segar) b.segar(); } else { hud.classList.remove("jl-tepi"); hud.inert = false; sadar(); picu("panel", null); }
        if (!mati) (asal && asal.isConnected && asal !== document.body && (b || asal !== el) ? asal : panggung).focus({ preventScroll: true }); beres(v); } };
      tema(); lepasSemua(); bukaSuasana(false); if (bawah) bawah.el.inert = true; hud.classList.add("jl-tepi"); hud.inert = true; hilangGapura(); hapusPesan();
      if (o.luar) el.addEventListener("click", function (e) { if (e.target === el && performance.now() - lahir > 500) P.tutup(); });
      lapis.appendChild(el); tumpuk.push(P); picu("panel", o.nama); (el.querySelector("[data-awal]") || el).focus({ preventScroll: true }); return P;
    }
    function sumberHtml(s) { return '<section class="jl-sumber"><h3 class="jl-sub">Sumber</h3><ul>' + s.map(function (x) { return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.judul) + "</a></li>"; }).join("") + "</ul></section>"; }

    /* ---------- kartu tempat dan kecamatan ---------- */
    function kartu(id, o) {
      var t = T[id], baru = !!(o && o.baru); if (!t) return Promise.resolve(); if (baru) { terkunjungi.add(id); if (!S.tgl[id]) { S.tgl[id] = Date.now(); simpan(); } nCap = -1; }
      tema(); var hm = t.nada === "hormat", P = panel({ nama: "kartu", luar: true, kelas: "jl-lembar", label: t.nama, html:
        '<article class="jl-kartu' + (hm ? " jl-hormat" : "") + (baru ? " jl-baru" : "") + '" style="--t:' + tinta(t) + '"><header><p class="jl-jenis">' + KAT[t.kategori][0] + " \u00b7 " + esc(t.cakupan && t.cakupan.length === 2 ? t.cakupan.join(" dan ") : t.kecamatan) + "</p><h2>" + esc(t.nama) + '</h2><div class="jl-cap' + (ada(id) ? "" : " jl-belum") + '">' + capBesar(t) + "</div></header>" +
        '<div class="jl-gulir"><p class="jl-ringkas">' + esc(t.ringkas) + '</p><ul class="jl-fakta">' + t.fakta.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" + (t.tahukah ? '<section class="jl-tahu"><h3>Tahukah kamu</h3><p>' + esc(t.tahukah) + "</p></section>" : "") +
        (t.letak === "sekitar" ? '<p class="jl-catat">Letaknya di game ini mendekati, belum titik persisnya.</p>' : "") + sumberHtml(t.sumber) + '</div><div class="jl-kaki"><button type="button" class="tombol" data-awal data-k="tutup">' + (tumpuk.length ? "Tutup" : "Lanjut jalan") + "</button>" + (hm || tumpuk.length ? "" : '<button type="button" class="tombol hantu" data-k="foto">' + ik("foto") + "Foto di sini</button>") + "</div></article>" });
      P.el.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (!b) return; klik(); P.tutup(b.getAttribute("data-k") === "foto" ? "foto" : undefined); });
      if (baru && !hm) { var bt = api.bunyi; setTimeout(function () { if (P.mati) return; bt.derau(.09, .5, 420); bt.nada(120, .16, "sine", .4, 0, 60); api.getar(18); }, diam ? 0 : 680); }
      return P.janji.then(function (v) { if (mati) return v; if (v === "foto") picu("foto"); else if (!hm && !tumpuk.length) return kejutan().then(function () { return v; }); return v; });
    }
    var gapura = null, jamGapura = 0;
    function hilangGapura() { if (!gapura) return; clearTimeout(jamGapura); var g = gapura; gapura = null; akar.classList.remove("jl-gpr"); g.classList.add("jl-naik"); setTimeout(function () { g.remove(); }, diam ? 0 : 460); }
    function spanduk(nama) {
      var k = (K[nama] || {}).d; if (!k || tumpuk.length) { if (k) catatKec(nama); return; } hilangGapura(); var baru = catatKec(nama);
      var hp = window.matchMedia && matchMedia("(max-width:640px),(max-height:440px)").matches;
      gapura = buat('<div class="jl-gapura"><button type="button" title="Lihat keterangan kecamatan"><small>Selamat datang' + (hp && baru ? ", cap baru!" : " di") + "</small><b>" + (hp ? "Kec. " : "Kecamatan ") + esc(nama) + "</b><span>Ibu kota " + esc(k.ibuKota) + (baru ? " \u00b7 cap baru di paspormu" : "") + "</span></button></div>");
      gapura.firstChild.addEventListener("click", function () { klik(); kartuKec(nama); }); akar.appendChild(gapura); akar.classList.add("jl-gpr"); jamGapura = setTimeout(hilangGapura, hp ? 3200 : 4500);
    }
    function catatKec(nama) { var id = "kec:" + nama, baru = !S.tgl[id]; terkunjungi.add(id); nCap = -1; if (baru) { S.tgl[id] = Date.now(); simpan(); } return baru; }
    function kartuKec(nama) {
      var k = (K[nama] || {}).d; if (!k) return Promise.resolve(); var i = KEC.indexOf(nama), isi = data.tempat.filter(function (t) { return t.kecamatan === nama; }), sk = data.sumberKecamatan; tema();
      var P = panel({ nama: "kecamatan", luar: true, kelas: "jl-lembar", label: "Kecamatan " + nama, html: '<article class="jl-kartu" style="--t:' + TINTA[i % 4][gelap ? 1 : 0] + '"><header><p class="jl-jenis">Kecamatan' + (S.tgl["kec:" + nama] ? " \u00b7 dicap " + tanggal(S.tgl["kec:" + nama]) : "") + "</p><h2>" + esc(nama) + '</h2><div class="jl-cap jl-kotak' + (ada("kec:" + nama) ? "" : " jl-belum") + '">' + capKec(nama) + "</div></header>" +
        '<div class="jl-gulir"><dl class="jl-angka"><div><dt>Ibu kota</dt><dd>' + esc(k.ibuKota) + "</dd></div><div><dt>Luas</dt><dd>" + ID.format(k.luasKm2) + " <small>km\u00b2</small></dd></div><div><dt>Penduduk (" + k.tahunPenduduk + ")</dt><dd>" + ID.format(k.penduduk) + " <small>jiwa</small></dd></div><div><dt>Desa/kelurahan</dt><dd>" + k.desaKelurahan + '</dd></div></dl><p class="jl-catat">Statistik: <a href="' + esc(sk.url) + '" target="_blank" rel="noopener">Kabupaten Kutai Kartanegara Dalam Angka 2026, BPS</a></p>' +
        '<section style="margin-top:14px"><h3 class="jl-sub">Ciri khas</h3><p>' + esc(k.khas) + "</p></section>" + (isi.length ? '<section style="margin-top:16px"><h3 class="jl-sub">Bisa disinggahi di sini</h3><div class="jl-tautan">' + isi.map(function (t) { return '<button type="button" data-id="' + t.id + '"' + (ada(t.id) ? ' class="jl-sdh"' : "") + ">" + esc(t.judulPendek) + "</button>"; }).join("") + "</div></section>" : "") +
        '</div><div class="jl-kaki"><button type="button" class="tombol" data-awal data-k>Tutup</button></div></article>' });
      P.el.addEventListener("click", function (e) { var b = e.target.closest("[data-k],[data-id]"); if (!b) return; klik(); var id = b.getAttribute("data-id"); if (!id) P.tutup(); else if (ada(id)) kartu(id); else bukaPeta(null, null, id); }); return P.janji;
    }

    /* ---------- peta lipat ---------- */
    var KERTAS = [114.95, -1.98, 118.05, 2.08], WILAYAH = [115.2, -1.18, 117.93, .98], PADAT = [116.2, -1.15, 117.75, .02], titikTempat = null, sprit = {};
    function bukaPeta(posisi, set, awal) {
      if (posisi) catatPos(posisi); pakaiSet(set); var saring = "semua", pilih = null, lepasBingkai, W, V = { x: 0, y: 0, s: 150 }, ke = null, w = 0, h = 0, d = 1, kotor = true, sTata = 0, simpul = [], label = [], buka = diam ? 0 : 1, kv, c, laju = [0, 0];
      if (!titikTempat) { titikTempat = {}; data.tempat.forEach(function (t, i) { var x = t.lon - PX, y = PY - t.lat; data.tempat.slice(0, i).forEach(function (o) { var a = titikTempat[o.id]; if (Math.hypot(a.x - x, a.y - y) < .0004) x += t.letak === "sekitar" ? .03 : .0009; }); titikTempat[t.id] = { x: x, y: y }; }); KEC.forEach(function (k) { titikTempat["kec:" + k] = { x: K[k].lon - PX, y: PY - K[k].lat }; }); }
      tema(); W = WARNA[gelap ? "gelap" : "terang"];
      var P = panel({ nama: "peta", kelas: "jl-penuh jl-peta jl-buka", label: "Peta Kutai Kartanegara", saatTutup: function () { lepasBingkai(); if (ro) ro.disconnect(); }, html:
        '<div class="jl-kepala"><h2>Peta Kukar<small></small></h2><div class="jl-pilih"><button type="button" data-l="peta" aria-pressed="true">Peta</button><button type="button" data-l="daftar" aria-pressed="false">Daftar</button></div><button type="button" class="jl-tutup" data-l="tutup" aria-label="Tutup peta">' + ik("x") + "</button></div>" +
        '<div class="jl-saring" role="group" aria-label="Saring">' + [["semua", "Semua"]].concat(["alam", "kota", "sejarah", "budaya"].map(function (k) { return [k, KAT[k][0]]; }), [["kec", "Kecamatan"]]).map(function (x) { return '<button type="button" data-s="' + x[0] + '" aria-pressed="' + (x[0] === "semua") + '">' + x[1] + "</button>"; }).join("") + "</div>" +
        '<div class="jl-badan"><div class="jl-daftar jl-gulir"></div><div class="jl-bidang"><canvas class="jl-kv" tabindex="0" role="img" aria-label="Peta Kutai Kartanegara. Panah untuk menggeser, tambah dan kurang untuk memperbesar. Semua tempat juga ada di daftar."></canvas><div class="jl-atur">' + [["plus", "Perbesar"], ["min", "Perkecil"], ["bidik", "Posisiku"], ["semua", "Seluruh Kukar"]].map(function (b) { return '<button type="button" data-z="' + b[0] + '" aria-label="' + b[1] + '" title="' + b[1] + '">' + ik(b[0]) + "</button>"; }).join("") + '</div><a class="jl-hak" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">\u00a9 Kontributor OpenStreetMap</a><div class="jl-taruh"></div></div></div>',
        kunci: function (e) {
          var g = { ArrowLeft: [-70, 0], ArrowRight: [70, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[e.key];
          if (e.code === "KeyM") P.tutup(); else if (e.key === "+" || e.key === "=") besar(1.7); else if (e.key === "-") besar(1 / 1.7); else if (g && document.activeElement === kv) { e.preventDefault(); tuju(V.x + g[0] / V.s, V.y + g[1] / V.s, V.s); }
        } });
      var el = P.el, dft = el.querySelector(".jl-daftar"), taruh = el.querySelector(".jl-taruh"); kv = el.querySelector(".jl-kv"); c = kv.getContext("2d");
      el.querySelector("h2 small").textContent = jmlT() + " dari " + NT + " tempat";
      function pas(b, tepi, cx, cy) { return [(b[0] + b[2]) / 2 - PX + (cx || 0), PY - (b[1] + b[3]) / 2 + (cy || 0), Math.min((w - tepi) / (b[2] - b[0]), (h - tepi) / (b[3] - b[1]))]; }
      function batas(v) { var mn = pas(WILAYAH, -10)[2] * .92; v.s = jepit(v.s, mn, 46000); v.x = jepit(v.x, KERTAS[0] - PX, KERTAS[2] - PX); v.y = jepit(v.y, PY - KERTAS[3], PY - KERTAS[1]); return v; }
      function tuju(x, y, s, segera) { var t = batas({ x: x, y: y, s: s }); laju = [0, 0]; if (segera || diam) { V = t; ke = null; } else ke = { a: V, b: t, t: 0 }; kotor = true; }
      function besar(f, sx, sy) { var v = ke ? ke.b : V, s = batas({ x: 0, y: 0, s: v.s * f }).s; sx = sx == null ? 0 : sx - w / 2; sy = sy == null ? 0 : sy - h / 2; tuju(v.x + sx / v.s - sx / s, v.y + sy / v.s - sy / s, s); }
      function ukur() { var a = kv.clientWidth, b = kv.clientHeight; if (!a || !b) return; var awalan = !w; w = a; h = b; d = Math.min(2, window.devicePixelRatio || 1); kv.width = w * d; kv.height = h * d; sTata = 0; if (awalan) { var v = pas(h < 330 ? PADAT : WILAYAH, 4, 0, h > w ? -.14 : 0); tuju(v[0], v[1], v[2], true); if (awal) pilihId(awal, true); } batas(V); kotor = true; }
      var ro = window.ResizeObserver ? new ResizeObserver(ukur) : null; if (ro) ro.observe(kv); ukur();

      /* ikon tempat, dibuat sekali per ukuran */
      function ikon(t, r) {
        var sd = ada(t.id), k = t.id + sd + gelap + r + d, e = sprit[k]; if (e) return e; var u = r * 2 + 8, o = document.createElement("canvas"), g = o.getContext("2d"), wr = sd ? tinta(t) : W.siluet; o.width = o.height = u * d; e = sprit[k] = o;
        function alas() { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, u, u); g.beginPath(); g.arc(u / 2, u / 2 + 1.5, r, 0, 7); g.fillStyle = "rgba(" + W.bayang + ",.3)"; g.fill(); g.beginPath(); g.arc(u / 2, u / 2, r, 0, 7); g.fillStyle = sd ? wr : W.ikon; g.fill(); g.lineWidth = sd ? 2 : 1.5; g.strokeStyle = sd ? W.ikon : wr; if (!sd) g.setLineDash([3, 2]); g.stroke(); g.setLineDash([]); }
        alas(); var z = r / 14; g.translate(u / 2 - 12 * z, u / 2 - 12 * z); g.scale(z, z); g.strokeStyle = sd ? W.ikon : wr; g.lineWidth = 2; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(IKON[t.kategori]));
        if (r > 15) svgGambar(isiCap(t.id), sd ? W.ikon : wr, r * 4, r * 4, function (im) { if (!im) return; alas(); g.drawImage(im, u / 2 - r + 1, u / 2 - r + 1, r * 2 - 2, r * 2 - 2); kotor = true; });
        return e;
      }
      function tata() { /* letak ikon dan nama; hanya bergantung pada zoom, jadi tidak berkedip saat digeser */
        sTata = V.s; simpul = []; label = []; var kotak = [], s = V.s, r = s < 420 ? 11 : s < 5000 ? 14 : 18, kecSaja = saring === "kec", tepiK = [(KERTAS[0] - PX + .05) * s, (KERTAS[2] - PX - .05) * s];
        function bentur(a) { for (var i = 0; i < kotak.length; i++) { var b = kotak[i]; if (a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) return true; } return false; }
        function coba(teks, x, y, jr, font, tinggi, o) {
          c.font = font; var bentuk = teks.length > 13 && o.jenis !== "jalan" ? [belah(teks), [teks]] : [[teks]];
          for (var b = 0; b < bentuk.length; b++) { var br = bentuk[b], lb = Math.max.apply(null, br.map(function (z) { return c.measureText(z).width; })), tg = br.length * tinggi;
            var cb = jr ? [[x + jr + 4, y - tg / 2, "left"], [x - jr - 4 - lb, y - tg / 2, "right"], [x - lb / 2, y + jr + 2, "center"], [x - lb / 2, y - jr - 3 - tg, "center"], [x + jr, y + jr * .4, "left"], [x + jr, y - jr * .4 - tg, "left"], [x - jr - lb, y + jr * .4, "right"], [x - jr - lb, y - jr * .4 - tg, "right"]] : [[x - lb / 2, y - tg / 2, "center"]]; if (o.atas) [36, 41, 47, 54].forEach(function (j) { [0, -16, 16].forEach(function (g) { cb.push([x - lb / 2 + g, y - jr - j - tg, "left", !berpenunjuk]); }); });
            for (var i = 0; i < cb.length; i++) { var k = [cb[i][0] - 2, cb[i][1] - 1, cb[i][0] + lb + 2, cb[i][1] + tg + 1]; if (k[0] > tepiK[0] && k[2] < tepiK[1] && !bentur(k)) { kotak.push(k); label.push(Object.assign({ k: k, br: br, font: font, tg: tinggi, rata: cb[i][2], tali: cb[i][3] && [x, y - jr, cb[i][1] + tg], x: cb[i][2] === "left" ? cb[i][0] : cb[i][2] === "right" ? cb[i][0] + lb : x, y: cb[i][1] }, o)); return true; } } }
          return false;
        }
        var urut = data.tempat.filter(function (t) { return !kecSaja && (saring === "semua" || t.kategori === saring || t.id === pilih); }).sort(function (a, b) { return (b.id === pilih) - (a.id === pilih) || (b.id === tujuanId) - (a.id === tujuanId); });
        urut.forEach(function (t) { var a = titikTempat[t.id], x = a.x * s, y = a.y * s, n = simpul.filter(function (n) { return Math.hypot(n.x - x, n.y - y) < r * 1.95; })[0]; if (n) n.isi.push(t); else simpul.push({ x: x, y: y, r: r, isi: [t] }); });
        simpul.forEach(function (n) { if (n.isi.length > 1) n.r = Math.min(r + 3, 17); kotak.push([n.x - n.r - 1, n.y - n.r - 1, n.x + n.r + 1, n.y + n.r + 1]); });
        var berpenunjuk = false; if (pos && s < 5000) { var mx = (pos.lon - PX) * s, my = (PY - pos.lat) * s, md = simpul.filter(function (n) { return Math.hypot(n.x - mx, n.y - my) < n.r + 7; })[0]; if (md) berpenunjuk = kotak.push([md.x - 14, md.y - md.r - 33, md.x + 14, md.y - md.r]) > 0; }
        ["Tenggarong"].concat(KEC.filter(function (k) { return k !== "Tenggarong"; })).forEach(function (k) { var a = titikTempat["kec:" + k], x = a.x * s, y = a.y * s, tutup = simpul.some(function (n) { return n.isi && Math.hypot(n.x - x, n.y - y) < n.r + 3; }), jr = kecSaja ? s < 420 ? 5.5 : 8 : 4; simpul.push({ x: x, y: y, r: jr, kec: k, tutup: tutup }); if (!tutup) kotak.push([x - jr, y - jr, x + jr, y + jr]); });
        if (pilih && T[pilih]) { var p0 = simpul.filter(function (n) { return n.isi && n.isi.indexOf(T[pilih]) >= 0; })[0]; if (p0) { coba(T[pilih].judulPendek, p0.x, p0.y, p0.r, "700 14px " + RAMBU, 15, { id: pilih, jenis: "tempat", w: W.teks }); } }
        simpul.forEach(function (n) { if (n.kec) { var dk = simpul.filter(function (m) { return m.isi && Math.hypot(m.x - n.x, m.y - n.y) < m.r + 3; })[0]; coba(n.kec, n.x, n.y, dk ? dk.r + 2 : n.r, "700 " + (s < 420 ? 13.5 : 16) + "px " + RAMBU, s < 420 ? 13.5 : 16, { id: "kec:" + n.kec, jenis: "kec", w: W.teks, atas: n.kec === "Tenggarong" }); } });
        simpul.forEach(function (n) { if (n.isi && n.isi.length === 1 && n.isi[0].id !== pilih) { var t = n.isi[0], sd = ada(t.id); coba(t.judulPendek, n.x, n.y, n.r, "600 " + (s < 420 ? 12.5 : 14) + "px " + RAMBU, s < 420 ? 13 : 14.5, { id: t.id, jenis: "tempat", w: sd ? tinta(t) : W.redup }); } });
        TULISAN.concat(s > 9000 ? lapisan().nama : []).forEach(function (a) { if (s < a[4] || (a[4] === 0 && s > 5000 && a[3] === "air")) return; coba(a[0], (a[1] - PX) * s, (PY - a[2]) * s, 0, (a[3] === "air" ? "italic 600 13px " : a[3] === "jalan" ? "600 12px " : "600 13px ") + RAMBU, 14, { jenis: a[3], w: a[3] === "air" ? W.perahu : W.kota2 }); });
      }
      function gambar() {
        if (!w) return; if (Math.abs(V.s / sTata - 1) > .004 || !sTata) tata();
        var s = V.s, ox = w / 2 - V.x * s, oy = h / 2 - V.y * s, K0 = [(KERTAS[0] - PX) * s + ox, (PY - KERTAS[3]) * s + oy, (KERTAS[2] - KERTAS[0]) * s, (KERTAS[3] - KERTAS[1]) * s];
        c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = W.meja; c.fillRect(0, 0, w, h); c.save(); c.shadowColor = "rgba(" + W.bayang + ",.5)"; c.shadowBlur = 22 * d; c.shadowOffsetY = 5 * d; c.fillStyle = W.laut; c.fillRect(K0[0], K0[1], K0[2], K0[3]); c.restore();
        c.save(); c.beginPath(); c.rect(K0[0], K0[1], K0[2], K0[3]); c.clip();
        c.translate(ox, oy); c.scale(s, s); dasar(c, s, W, false); c.setTransform(d, 0, 0, d, 0, 0);
        /* hiasan cetak: bingkai dan mawar angin */
        c.strokeStyle = W.garis; c.globalAlpha = .7; c.lineWidth = 1.5; c.strokeRect(K0[0] + .035 * s, K0[1] + .035 * s, K0[2] - .07 * s, K0[3] - .07 * s); c.globalAlpha = 1; mawar((117.6 - PX) * s + ox, (PY + 1.5) * s + oy, .17 * s); judul((116.42 - PX) * s + ox, (PY - 1.72) * s + oy, s);
        /* bekas lipatan */
        function lipat(a, l, z, tegak) { /* sisi kiri lipatan teduh, sisi kanannya kena cahaya */
          [[-l, 0, W.bayang, z], [0, l, "255,255,255", gelap ? .035 + z * .08 : .3 + z * .3]].forEach(function (q) { var g = tegak ? c.createLinearGradient(a + q[0], 0, a + q[1], 0) : c.createLinearGradient(0, a + q[0], 0, a + q[1]), i = q[0] ? 1 : 0; g.addColorStop(i, "rgba(" + q[2] + "," + q[3] + ")"); g.addColorStop(1 - i, "rgba(" + q[2] + ",0)"); g.addColorStop(i ? .55 : .45, "rgba(" + q[2] + "," + q[3] * .22 + ")"); c.fillStyle = g; if (tegak) c.fillRect(a + q[0], K0[1], l, K0[3]); else c.fillRect(K0[0], a + q[0], K0[2], l); });
        }
        for (var i = 1; i < 4; i++) lipat(K0[0] + K0[2] * i / 4, K0[2] / 10, .13 + .35 * buka, true); lipat(K0[1] + K0[3] / 2, K0[3] / 12, .12 + .35 * buka, false); c.restore();
        simpul.forEach(function (n) { if (!n.kec || n.tutup) return; var x = n.x + ox, y = n.y + oy, sd = ada("kec:" + n.kec); c.beginPath(); c.arc(x, y, n.r, 0, 7); c.fillStyle = sd ? W.teks : W.ikon; c.fill(); c.lineWidth = 2; c.strokeStyle = sd ? W.ikon : W.teks; c.stroke(); });
        c.textBaseline = "top"; c.lineJoin = "round"; label.forEach(function (l) { var y = l.y + oy; if (l.x + ox < -200 || l.x + ox > w + 200 || y < -40 || y > h + 40) return; if (l.tali) { c.beginPath(); c.moveTo(l.tali[0] + ox, l.tali[1] + oy); c.lineTo(l.tali[0] + ox, l.tali[2] + oy); c.lineWidth = 1.4; c.strokeStyle = W.teks; c.stroke(); } c.font = l.font; c.textAlign = l.rata; c.lineWidth = 3.5; c.strokeStyle = l.jenis === "air" ? "transparent" : W.halo; c.fillStyle = l.w; l.br.forEach(function (b, i) { if (l.jenis !== "air") c.strokeText(b, l.x + ox, y + i * l.tg); c.fillText(b, l.x + ox, y + i * l.tg); }); });
        c.textAlign = "center"; c.textBaseline = "middle"; simpul.forEach(function (n) { if (n.kec) return; var x = n.x + ox, y = n.y + oy; if (x < -30 || x > w + 30 || y < -30 || y > h + 30) return;
          if (n.isi.length > 1) { var m = n.isi.filter(function (t) { return ada(t.id); }).length, f = m / n.isi.length; c.beginPath(); c.arc(x, y, n.r, 0, 7); c.fillStyle = W.ikon; c.fill(); c.lineWidth = 3.5; c.strokeStyle = W.siluet; c.stroke(); if (f) { c.beginPath(); c.arc(x, y, n.r, -PI / 2, -PI / 2 + 2 * PI * f); c.strokeStyle = W.rute; c.stroke(); } c.fillStyle = W.teks; c.font = "700 15px " + RAMBU; c.fillText(n.isi.length, x, y + 1); }
          else { var o = ikon(n.isi[0], n.r), u = o.width / d; c.drawImage(o, x - u / 2, y - u / 2, u, u); }
          if (pilih && n.isi.indexOf(T[pilih]) >= 0) { c.beginPath(); c.arc(x, y, n.r + 5, 0, 7); c.lineWidth = 3; c.strokeStyle = "#F2A33A"; c.stroke(); } });
        if (pilih && pilih.slice(0, 4) === "kec:") { var pk = titikTempat[pilih]; c.beginPath(); c.arc(pk.x * s + ox, pk.y * s + oy, 14, 0, 7); c.lineWidth = 3; c.strokeStyle = "#F2A33A"; c.stroke(); }
        if (tujuanId && titikTempat[tujuanId]) { var b = titikTempat[tujuanId], bx = b.x * s + ox, by = b.y * s + oy - 12; c.fillStyle = "#F2A33A"; c.strokeStyle = "#231300"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - 22); c.lineTo(bx + 17, by - 16); c.lineTo(bx, by - 10); c.fill(); c.stroke(); }
        if (pos) { var ax = (pos.lon - PX) * s, ay = (PY - pos.lat) * s, dkt = simpul.filter(function (n) { return n.isi && Math.hypot(n.x - ax, n.y - ay) < n.r + 7; })[0]; ax += ox; ay += oy; c.save(); if (dkt && s < 5000) { /* di atas ikon: gelembung penunjuk */ var ny = dkt.y + oy - dkt.r - 19; c.translate(dkt.x + ox, ny); c.beginPath(); c.moveTo(-6, 11); c.lineTo(0, 19); c.lineTo(6, 11); c.arc(0, 0, 13, 1, PI - 1, true); c.fillStyle = "#0a6844"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#fff"; c.stroke(); c.rotate(kompas); c.scale(.62, .62); } else c.translate(ax, ay), c.rotate(kompas); panah(c, 12); c.restore(); }
        /* skala jarak sebenarnya */
        c.fillStyle = W.halo; c.globalAlpha = .82; c.fillRect(0, h - 34, 128, 34); c.globalAlpha = 1; var kmPx = s / 111.32, n = [100, 50, 20, 10, 5, 2, 1, .5, .2, .1].filter(function (n) { return n * kmPx < 110; })[0] || .1, lb = n * kmPx; c.font = "600 12.5px " + RAMBU; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.lineWidth = 3.5; c.strokeStyle = W.halo; c.strokeText(n < 1 ? n * 1000 + " m" : n + " km", 12, h - 17); c.fillStyle = W.teks; c.fillText(n < 1 ? n * 1000 + " m" : n + " km", 12, h - 17); c.beginPath(); c.moveTo(12, h - 14); c.lineTo(12, h - 9); c.lineTo(12 + lb, h - 9); c.lineTo(12 + lb, h - 14); c.strokeStyle = W.halo; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = W.teks; c.lineWidth = 1.8; c.stroke();
      }
      function judul(x, y, s) { /* judul dan keterangan garis, ikut tercetak di kertas */
        c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = W.garis; c.font = "700 " + .17 * s + "px " + RAMBU; if ("letterSpacing" in c) c.letterSpacing = .018 * s + "px"; c.fillText("KUTAI KARTANEGARA", x, y); if ("letterSpacing" in c) c.letterSpacing = "0px"; c.font = "italic 600 " + .1 * s + "px " + RAMBU; c.fillText("peta jalan-jalan, dari hulu Belayan sampai muara", x, y + .135 * s);
        if (s < 110 || s > 1500) return; var a = (115.32 - PX) * s + w / 2 - V.x * s, b = (PY + 1.36) * s + h / 2 - V.y * s, u = .098 * s; c.textAlign = "left"; c.font = "600 " + u + "px " + RAMBU; c.lineCap = "round";
        [["Jalan utama", W.jalan.trunk, 2.4], ["Jalan lain", W.jalan.secondary, 1.8], ["Jalur perahu", W.perahu, 1.8, 1], ["Batas Kukar", W.tepi, 1.7, 2]].forEach(function (r, i) { var X = a + (i % 2) * .78 * s, Y = b + (i >> 1) * u * 1.6; c.strokeStyle = r[1]; c.lineWidth = r[2]; c.setLineDash(r[3] === 1 ? [.1, 4.5] : r[3] ? [7, 3, 1, 3] : []); c.beginPath(); c.moveTo(X, Y - u * .32); c.lineTo(X + .15 * s, Y - u * .32); c.stroke(); c.setLineDash([]); c.fillStyle = W.teks; c.fillText(r[0], X + .2 * s, Y); });
      }
      function mawar(x, y, r) { for (var i = 0; i < 8; i++) { var a = i * PI / 4, p = i % 2 ? r * .55 : r; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -p); c.lineTo(r * .13, -r * .13); c.lineTo(0, 0); c.closePath(); c.fillStyle = W.garis; c.fill(); c.beginPath(); c.moveTo(0, -p); c.lineTo(-r * .13, -r * .13); c.lineTo(0, 0); c.closePath(); c.fillStyle = W.halo; c.fill(); c.lineWidth = .8; c.strokeStyle = W.garis; c.stroke(); c.restore(); } c.beginPath(); c.arc(x, y, r * .72, 0, 7); c.lineWidth = 1; c.strokeStyle = W.garis; c.stroke(); c.font = "700 " + Math.max(11, r * .3) + "px " + RAMBU; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = W.garis; c.fillText("U", x, y - r - 3); }
      lepasBingkai = api.bingkai(function (dt) {
        if (buka > 0) { buka = Math.max(0, buka - dt * 1.6); kotor = true; }
        if (ke) { ke.t = Math.min(1, ke.t + dt / .42); var e = 1 - Math.pow(1 - ke.t, 3), a = ke.a, b = ke.b, s = a.s * Math.pow(b.s / a.s, e), f = Math.abs(b.s - a.s) < 1e-6 ? e : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s); V = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, s: s }; if (ke.t >= 1) ke = null; kotor = true; }
        else if (!ptr.size && Math.hypot(laju[0], laju[1]) > 12) { V.x -= laju[0] * dt / V.s; V.y -= laju[1] * dt / V.s; laju[0] *= Math.exp(-4.5 * dt); laju[1] *= Math.exp(-4.5 * dt); batas(V); kotor = true; }
        if (kotor) { kotor = false; gambar(); }
      });
      if (document.fonts && document.fonts.load) document.fonts.load("700 14px " + RAMBU).then(function () { sTata = 0; kotor = true; }, function () {});

      /* geser, cubit, ketuk */
      var ptr = new Map(), gerak = 0, tKetuk = 0, tGerak = 0;
      function titik(e) { var r = kv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      kv.addEventListener("pointerdown", function (e) { if (e.isPrimary && e.pointerType === "touch") ptr.clear(); ptr.set(e.pointerId, titik(e)); try { kv.setPointerCapture(e.pointerId); } catch (x) {} if (ptr.size === 1) gerak = 0; ke = null; laju = [0, 0]; });
      kv.addEventListener("pointermove", function (e) {
        var a = ptr.get(e.pointerId); if (!a) return; var b = titik(e), l; ptr.forEach(function (v, k) { if (k !== e.pointerId) l = v; });
        if (l) { var p0 = Math.hypot(a[0] - l[0], a[1] - l[1]) || 1, p1 = Math.hypot(b[0] - l[0], b[1] - l[1]) || 1, m0 = [(a[0] + l[0]) / 2 - w / 2, (a[1] + l[1]) / 2 - h / 2], m1 = [(b[0] + l[0]) / 2 - w / 2, (b[1] + l[1]) / 2 - h / 2], gx = V.x + m0[0] / V.s, gy = V.y + m0[1] / V.s, s = batas({ x: 0, y: 0, s: V.s * p1 / p0 }).s; V = batas({ x: gx - m1[0] / s, y: gy - m1[1] / s, s: s }); gerak = 99; }
        else { var dx = b[0] - a[0], dy = b[1] - a[1], t = performance.now(), dt = Math.max(8, t - tGerak); tGerak = t; gerak += Math.hypot(dx, dy); if (gerak > 5) { V.x -= dx / V.s; V.y -= dy / V.s; batas(V); laju = [laju[0] * .6 + dx / dt * 400, laju[1] * .6 + dy / dt * 400]; } }
        ptr.set(e.pointerId, b); kotor = true;
      });
      ["pointerup", "pointercancel"].forEach(function (n) { kv.addEventListener(n, function (e) {
        var a = ptr.get(e.pointerId), t = performance.now(); if (!ptr.delete(e.pointerId)) return; if (t - tGerak > 70 || diam) laju = [0, 0]; if (n !== "pointerup" || gerak > 8 || ptr.size) return;
        var x = a[0] - w / 2 + V.x * V.s, y = a[1] - h / 2 + V.y * V.s, bg = null, bj = 26; simpul.forEach(function (n) { if (n.tutup) return; var j = Math.hypot(n.x - x, n.y - y) - (n.kec ? 0 : 6); if (j < bj) { bj = j; bg = n; } });
        if (bj > 14) label.forEach(function (l) { if (l.id && x > l.k[0] && x < l.k[2] && y > l.k[1] && y < l.k[3]) bg = l; });
        if (bg) { klik(); if (bg.isi && bg.isi.length > 1) { var k = [9e9, 9e9, -9e9, -9e9]; bg.isi.forEach(function (t) { var p = titikTempat[t.id]; k = [Math.min(k[0], p.x), Math.min(k[1], p.y), Math.max(k[2], p.x), Math.max(k[3], p.y)]; }); tuju((k[0] + k[2]) / 2, (k[1] + k[3]) / 2, Math.min((w - 90) / Math.max(k[2] - k[0], .0006), (h - 90) / Math.max(k[3] - k[1], .0006), Math.max(V.s * 40, 12000))); } else pilihId(bg.id || (bg.kec ? "kec:" + bg.kec : bg.isi[0].id)); }
        else if (t - tKetuk < 320) besar(2.2, a[0], a[1]); else if (pilih) pilihId(null); tKetuk = t;
      }); });
      kv.addEventListener("wheel", function (e) { e.preventDefault(); var a = titik(e); besar(Math.exp(-jepit(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * .0032), a[0], a[1]); }, { passive: false });

      /* pilihan dan daftar */
      function capKecil(id) { return id.slice(0, 4) === "kec:" ? capKec(id.slice(4)) : isiCap(id); }
      function pilihId(id, dekati) {
        pilih = id; sTata = 0; kotor = true; Array.prototype.forEach.call(dft.children, function (b) { b.classList.toggle("jl-dipilih", b.getAttribute("data-id") === id); });
        if (!id) { taruh.innerHTML = ""; return; } var kc = id.slice(0, 4) === "kec:", l = letak(id), sd = ada(id), t = T[id], i = kc ? KEC.indexOf(id.slice(4)) : 0, a = titikTempat[id];
        lihat("peta"); if (dekati) { var dk = 9; if (!kc) data.tempat.forEach(function (o) { if (o !== t) dk = Math.min(dk, Math.hypot(titikTempat[o.id].x - a.x, titikTempat[o.id].y - a.y)); }); var sb = Math.max(V.s, kc ? 900 : jepit(44 / dk, 2600, 46000)); tuju(a.x + (h > 330 ? 0 : w * .26) / sb, a.y + (h > 330 ? 95 : 0) / sb, sb); }
        else { var sy = (a.y - V.y) * V.s + h / 2; if (sy > h - 230) tuju(V.x, V.y + (sy - h + 230) / V.s, V.s); }
        taruh.innerHTML = '<div class="jl-detil" style="--t:' + (kc ? TINTA[i % 4][gelap ? 1 : 0] : tinta(t)) + '"><div class="jl-atas"><div class="jl-cap' + (sd ? "" : " jl-belum") + '" style="flex:none">' + capKecil(id) + "</div><div><h3>" + (kc ? "Kecamatan " : "") + esc(namaId(id)) + "</h3><p>" + (kc ? "Ibu kota " + esc(l.d.ibuKota) : KAT[t.kategori][0] + ", " + esc(t.kecamatan)) + (pos ? "<br>\u00b1 " + ID1.format(km(pos, l)) + " km garis lurus dari sini" : "") + '</p></div><button type="button" class="jl-tutup" data-d="x" aria-label="Tutup keterangan">' + ik("x") + "</button></div>" +
          '<div class="jl-kaki"><button type="button" class="tombol" data-d="tuntun">' + (tujuanId === id ? "Berhenti menuntun" : "Tuntun aku ke sini") + '</button><button type="button" class="tombol hantu" data-d="loncat"' + (sd ? "" : " disabled") + ">" + (sd ? "" : ik("gembok")) + "Loncat ke sini</button></div>" + (sd || kc ? '<div class="jl-kaki" style="padding-top:8px"><button type="button" class="tombol hantu" data-d="kartu">' + (kc ? "Lihat keterangan kecamatan" : "Baca lagi kartunya") + "</button></div>" : "") + (sd ? "" : '<p class="jl-catat">Loncat terbuka setelah kamu pernah ke sana.</p>') + "</div>";
      }
      function daftar() {
        var id = saring === "kec" ? KEC.map(function (k) { return "kec:" + k; }) : data.tempat.filter(function (t) { return saring === "semua" || t.kategori === saring; }).map(function (t) { return t.id; });
        if (pos) id.sort(function (a, b) { return km(pos, letak(a)) - km(pos, letak(b)); });
        dft.innerHTML = id.map(function (i) { var t = T[i], l = letak(i), kc = !t; return '<button type="button" class="jl-baris" data-id="' + esc(i) + '" style="--t:' + (kc ? TINTA[KEC.indexOf(i.slice(4)) % 4][gelap ? 1 : 0] : tinta(t)) + '"><span class="jl-cap' + (ada(i) ? "" : " jl-belum") + '" style="flex:none">' + capKecil(i) + "</span><span><b>" + esc(namaId(i)) + "</b>" + esc(kc ? "Ibu kota " + l.d.ibuKota : t.kecamatan) + (pos ? ", \u00b1 " + ID1.format(km(pos, l)) + " km" : "") + (ada(i) ? '<span class="sr">, sudah dikunjungi</span>' : "") + "</span></button>"; }).join(""); dft.scrollTop = 0;
      }
      function lihat(l) { el.classList.toggle("jl-lihat-daftar", l === "daftar"); Array.prototype.forEach.call(el.querySelectorAll("[data-l][aria-pressed]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-l") === l); }); if (l === "peta") ukur(); }
      el.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return; klik(); var a = function (n) { return b.getAttribute("data-" + n); };
        if (a("l") === "tutup") P.tutup(); else if (a("l")) lihat(a("l"));
        else if (a("s")) { saring = a("s"); Array.prototype.forEach.call(el.querySelectorAll("[data-s]"), function (x) { x.setAttribute("aria-pressed", x === b); }); if (pilih && T[pilih] && saring !== "semua" && T[pilih].kategori !== saring) pilihId(null); sTata = 0; kotor = true; daftar(); }
        else if (a("z")) { if (a("z") === "plus") besar(2); else if (a("z") === "min") besar(.5); else if (a("z") === "semua") { var v = pas(WILAYAH, 4, 0, h > w ? -.14 : 0); tuju(v[0], v[1], v[2]); } else if (pos) tuju(pos.lon - PX, PY - pos.lat, Math.max(V.s, 7000)); }
        else if (a("id")) pilihId(a("id"), true);
        else if (a("d") === "x") pilihId(null); else if (a("d") === "kartu") { if (T[pilih]) kartu(pilih); else kartuKec(pilih.slice(4)); }
        else if (a("d") === "tuntun") { var id = pilih; if (tujuanId === id) { tujuanId = null; picu("tujuan", null); pilihId(id); } else { tujuanId = id; tutupSemua(); picu("tujuan", id); } }
        else if (a("d") === "loncat") { var i2 = pilih; tutupSemua(); picu("loncat", i2); }
      });
      P.segar = function () { daftar(); if (pilih) pilihId(pilih); kotor = true; }; daftar(); setTimeout(function () { el.classList.remove("jl-buka"); }, 700); return P.janji;
    }
    function tutupSemua() { while (tumpuk.length) tumpuk[tumpuk.length - 1].tutup(); }

    /* ---------- paspor ---------- */
    function bukaPaspor(set) {
      pakaiSet(set); if (adaKejutan()) return kejutan(); /* tertunda, mis. karena tempat terakhir bernada hormat */
      tema(); var hal = [], i = 0, dua = false, uk, P, sesuai = "", isi = data.tempat.map(function (t) { return t.id; }), kc = KEC.map(function (k) { return "kec:" + k; });
      P = panel({ nama: "paspor", kelas: "jl-penuh jl-paspor", label: "Paspor Kukar", saatTutup: function () { if (ro) ro.disconnect(); }, html: '<div class="jl-kepala"><h2>Paspor Kukar</h2><button type="button" class="jl-tutup" data-h="-1" aria-label="Halaman sebelumnya">' + ik("kiri") + '</button><span class="jl-no" style="font-weight:600;font-size:14px;font-variant-numeric:tabular-nums" aria-live="polite"></span><button type="button" class="jl-tutup" data-h="1" aria-label="Halaman berikutnya">' + ik("kanan") + '</button><button type="button" class="jl-tutup" data-h="0" aria-label="Tutup paspor">' + ik("x") + '</button></div><div class="jl-buku"></div>',
        kunci: function (e) { if (e.key === "ArrowRight" || e.key === "PageDown") balik(1); else if (e.key === "ArrowLeft" || e.key === "PageUp") balik(-1); else if (e.code === "KeyB") P.tutup(); } });
      var bk = P.el.querySelector(".jl-buku"), no = P.el.querySelector(".jl-no");
      function kisi(judul, id, n, kol, dari) {
        for (var a = 0; a < id.length; a += n) hal.push({ html: "<h3>" + judul + "<small>" + dari() + "</small></h3>" + '<div class="jl-kisi" style="--uk:' + uk + "px;grid-template-columns:repeat(" + kol + ',1fr);grid-template-rows:repeat(' + Math.round(n / kol) + ',1fr)">' + id.slice(a, a + n).map(function (x) {
          var t = T[x], sd = ada(x), k = !t, no = k ? KEC.indexOf(x.slice(4)) : data.tempat.indexOf(t), m = [-7, 4, -3, 8, -5, 2, 6][no % 7]; return '<button type="button" data-id="' + esc(x) + '" class="' + (sd ? "" : "jl-blm") + '" style="--m:' + (sd ? m : 0) + "deg;--t:" + (k ? TINTA[no % 4][gelap ? 1 : 0] : tinta(t)) + '"><span aria-hidden="true" class="jl-cap' + (k ? " jl-persegi" : "") + (sd ? "" : " jl-kosong jl-belum") + '">' + (k ? capKec(x.slice(4)) : isiCap(x)) + "</span>" + (k && sd && S.tgl[x] ? '<span class="sr">' + esc(namaId(x)) + ", dicap </span><span>" + tanggal(S.tgl[x]).replace(/ \d{4}$/, "") : "<span>" + esc(namaId(x)) + '</span><span class="sr">' + (sd ? ", sudah dicap" : ", belum dikunjungi")) + "</span></button>"; }).join("") + "</div>" });
      }
      function susun() {
        var w = bk.clientWidth - 24, h = bk.clientHeight - 14; if (w < 50 || h < 50) return; var kunci = w + "x" + h; if (sesuai === kunci) return; sesuai = kunci; hal = []; dua = w >= 700; var lb = Math.min(520, dua ? w / 2 : w) - 32, tg = h - 56, sempit = h < 330;
        var kol = Math.max(3, Math.floor(lb / (sempit ? 88 : 112))), brs = Math.max(1, Math.floor(tg / (sempit ? 96 : 122))); uk = Math.floor(Math.min(lb / kol - 8, tg / brs - 34, 112));
        var nT = jmlT(), nK = jmlK(), pk = pangkat(nT), lj = PANGKAT.filter(function (p) { return p[0] > nT; })[0];
        var akhir = isi.concat(kc).filter(ada).sort(function (a, b) { return (S.tgl[b] || 0) - (S.tgl[a] || 0); }).slice(0, 6), nm = (H.saya || {}).nama || "Penjelajah", TL = [[4, 6, -12], [36, 0, 7], [67, 9, -5], [16, 50, 9], [49, 46, -8], [72, 54, 13]];
        hal.push({ emas: nT === NT, html: '<div class="jl-diri">' + (h > 400 ? '<div class="jl-kolase" aria-hidden="true">' + (akhir.length ? akhir.map(function (x, j) { var k = x.slice(0, 4) === "kec:", l = TL[akhir.length === 1 ? 1 : j]; return '<span class="jl-cap" style="left:' + l[0] + "%;top:" + l[1] + "%;transform:rotate(" + l[2] + "deg);--t:" + (k ? TINTA[KEC.indexOf(x.slice(4)) % 4][gelap ? 1 : 0] : tinta(T[x])) + '">' + (k ? capKec(x.slice(4)) : isiCap(x)) + "</span>"; }).join("") : "<p>Cap pertamamu akan menempel di sini.</p>") + "</div>" : "") +
          '<div><p class="jl-nama">' + esc(nm) + '</p><p class="jl-pangkat">' + pk + '</p><p class="jl-catat" style="margin-top:6px">' + (lj ? lj[0] - nT + " tempat lagi menjadi " + lj[1] : nT === NT ? "Semua tempat sudah kamu singgahi." : NT - nT + " tempat lagi, paspormu penuh.") + '</p></div><div class="jl-laj"><div><p><span>Tempat</span><span>' + nT + " dari " + NT + '</span></p><i style="--c:var(--ok);--n:' + nT / NT + '"></i></div><div><p><span>Kecamatan</span><span>' + nK + ' dari 20</span></p><i style="--c:var(--accent);--n:' + nK / 20 + '"></i></div></div><button type="button" class="tombol hantu" data-salin>Salin hasil</button>' +
          (h > 520 ? '<p class="jl-mrz" aria-hidden="true">' + [("P<KUKAR<<" + nm.toUpperCase().replace(/[^A-Z]+/g, "<")), "T" + nT + "<<K" + nK + "<<" + pk.toUpperCase().replace(/ /g, "<")].map(function (x) { return esc((x + "<".repeat(30)).slice(0, 30)); }).join("<br>") + "</p>" : "") + "</div>" });
        kisi("Tempat", isi, kol * brs, kol, function () { return nT + "/" + NT; }); kisi("Kecamatan", kc, kol * brs, kol, function () { return nK + "/20"; });
        hal.push({ html: "<h3>Kukar dalam angka</h3>" + (nT >= SEPARUH ? '<div class="jl-gulir" tabindex="0"><ul class="jl-stat">' + data.faktaStatistik.map(function (f) { return "<li><b>" + esc(f.judul) + "</b>" + esc(f.teks) + (f.catatan ? "<small>" + esc(f.catatan) + "</small>" : "") + '<a href="' + esc(f.url) + '" target="_blank" rel="noopener">Sumber: BPS Kutai Kartanegara</a></li>'; }).join("") + "</ul></div>" : '<div class="jl-kunci">' + ik("gembok") + "<p>Halaman bonus. Terbuka setelah " + SEPARUH + " tempat dicap.</p></div>") });
        if (dua && hal.length % 2) hal.push({ html: '<div class="jl-kunci"><p>Simpan halaman ini untuk cerita di kantor hari Senin.</p></div>' }); i = Math.min(i, hal.length - 1); if (dua) i -= i % 2; tampil();
      }
      function satu(n) { return '<section class="jl-hal' + (hal[n].emas ? " jl-emas" : "") + '">' + hal[n].html + "</section>"; }
      function tampil() { bk.classList.toggle("jl-dua", dua); bk.innerHTML = satu(i) + (dua && hal[i + 1] ? satu(i + 1) : ""); no.textContent = (dua ? i / 2 + 1 : i + 1) + "/" + (dua ? Math.ceil(hal.length / 2) : hal.length); P.el.querySelector('[data-h="-1"]').disabled = !i; P.el.querySelector('[data-h="1"]').disabled = i + (dua ? 2 : 1) >= hal.length; }
      function balik(a) {
        var n = i + a * (dua ? 2 : 1); if (n < 0 || n >= hal.length) return; api.bunyi.derau(.12, .12, 2600); var lama = bk.querySelector(a > 0 ? ".jl-hal:last-child" : ".jl-hal"), r = lama.getBoundingClientRect(), rb = bk.getBoundingClientRect(), k = lama.cloneNode(true); i = n; tampil(); if (diam || !k.animate) return;
        /* lembar lama terbalik di atas halaman baru */
        k.setAttribute("aria-hidden", "true"); k.inert = true; Object.assign(k.style, { position: "absolute", left: r.left - rb.left + "px", top: r.top - rb.top + "px", width: r.width + "px", height: r.height + "px", maxWidth: "none", transformOrigin: a > 0 ? "0 50%" : "100% 50%", zIndex: 2 }); bk.style.position = "relative"; bk.appendChild(k);
        k.animate([{ transform: "none", filter: "none" }, { transform: "rotateY(" + (a > 0 ? -88 : 88) + "deg)", filter: "brightness(.75)" }], { duration: 300, easing: "ease-in" }).onfinish = function () { k.remove(); };
      }
      var x0 = null; bk.addEventListener("pointerdown", function (e) { x0 = [e.clientX, e.clientY]; }); bk.addEventListener("pointerup", function (e) { if (x0 && Math.abs(e.clientX - x0[0]) > 46 && Math.abs(e.clientX - x0[0]) > 1.6 * Math.abs(e.clientY - x0[1])) { balik(e.clientX < x0[0] ? 1 : -1); geser = true; setTimeout(function () { geser = false; }, 60); } x0 = null; }); var geser = false;
      P.el.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b || geser) return; klik(); var h = b.getAttribute("data-h"), id = b.getAttribute("data-id"); if (h === "0") P.tutup(); else if (h) balik(+h);
        else if (id) { if (id.slice(0, 4) === "kec:") kartuKec(id.slice(4)); else if (ada(id)) kartu(id); else bukaPeta(null, null, id); }
        else if (b.hasAttribute("data-salin")) api.bagikan("Paspor Kukar-ku: " + jmlT() + " dari " + NT + " tempat dan " + jmlK() + " dari 20 kecamatan. Pangkat: " + pangkat(jmlT()) + ". Main Keliling Kabupaten di PINTU.");
      });
      var ro = window.ResizeObserver ? new ResizeObserver(susun) : null; if (ro) ro.observe(bk); susun(); return P.janji;
    }

    /* ---------- kejutan saat separuh dan lengkap ---------- */
    function adaKejutan() { var n = jmlT(); return n >= NT && !S.penuh ? 2 : n >= SEPARUH && !S.separuh && !S.penuh ? 1 : 0; }
    function kejutan() {
      var penuh = adaKejutan() === 2; if (!adaKejutan()) return Promise.resolve(); if (penuh) S.penuh = 1; S.separuh = 1; simpan(); var r = acak(7), P;
      P = panel({ nama: "kejutan", kelas: "jl-pesta", label: penuh ? "Paspor penuh" : "Separuh perjalanan", html: "<div><h2>" + (penuh ? "Paspormu penuh, " + NT + " tempat!" : "Separuh Kukar sudah kamu singgahi") + "</h2><p>" + (penuh ? "Dari Tabang sampai pesisir Samboja. Sampulnya kini emas, dan bingkai foto Emas sudah terbuka." : "Halaman bonus \u201cKukar dalam angka\u201d di paspormu sudah terbuka.") + '</p><div class="jl-kaki"><button type="button" class="tombol" data-awal data-k="paspor">Lihat paspor</button><button type="button" class="tombol hantu" data-k>Lanjut jalan</button></div></div>' +
        (penuh ? "" : '<svg viewBox="0 0 190 96" aria-hidden="true"><path fill="currentColor" d="M183 45c0-17-14-28-35-28-10 0-20 1-29 4-4-5-10-7-17-7 3 4 4 8 4 12-24 7-46 21-64 30-9 2-17 0-26-8 2 12 7 17 14 21-6 5-9 11-8 20 8-7 15-11 25-11 30 0 52-8 70-11 1 9-3 17-10 24 14-1 25-9 30-23 13 0 25-2 33-7 9-5 13-9 13-16z"/><path d="M182 51c-6 5-13 6-20 4" fill="none" stroke="#12313a" stroke-width="2" stroke-linecap="round"/><circle cx="163" cy="41" r="2.8" fill="#12313a"/></svg>') });
      P.el.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (b) { klik(); P.tutup(b.getAttribute("data-k")); } }); api.bunyi.main("menang");
      if (!diam && P.el.animate) { var s = P.el.querySelector(":scope>svg"), g = [[-70, 60, 40], [-46, -6, 8], [-22, -58, -14], [4, -76, 0], [30, -58, 22], [54, -6, 44], [80, 70, 62]];
        if (s) s.animate(g.map(function (k) { return { transform: "translate(" + k[0] + "vw," + k[1] * .55 + "vh) rotate(" + (k[2] - 20) + "deg)" }; }), { duration: 2100, easing: "linear", fill: "both" });
        for (var i = 0; i < (penuh ? 44 : 14); i++) { var o = document.createElement("i"), t = TINTA[i % 4]; o.style.cssText = "--uk:" + (penuh ? 22 + r() * 34 : 8 + r() * 12) + "px;--w:" + (penuh ? ["#F2A33A", t[1]][i % 2] : "#9FD3E0") + ";--x:" + r() * 100 + "%"; P.el.insertBefore(o, P.el.firstChild); o.animate([{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(115vh) rotate(" + (r() * 400 - 200) + "deg)" }], { duration: 2200 + r() * 2200, delay: r() * 1300, easing: "cubic-bezier(.4,0,.8,1)", fill: "both" }); } }
      return P.janji.then(function (v) { if (v === "paspor") return bukaPaspor(); });
    }

    /* ---------- kartu pos ---------- */
    var BINGKAI = { klasik: ["Klasik", "#FBF3DF", "#3B2A18", "#0a6844", "#B4472E"], tenun: ["Tenun", "#6E1F1C", "#FBEFD6", "#E8B34A", "#E8B34A"], sungai: ["Sungai", "#DCEBEA", "#123A48", "#17608a", "#C2542D"], emas: ["Emas", "#F3D58B", "#3B2508", "#8A5A10", "#8A2F1E"] };
    function foto(kanvas, ket) {
      if (typeof ket === "string") ket = { tempat: ket }; ket = ket || {}; var sw = kanvas ? kanvas.width : 0, sh = kanvas ? kanvas.height : 0; if (!sw || !sh) { pesan("Fotonya belum bisa diambil. Coba lagi."); return Promise.resolve(); }
      var tegak = sh > sw, CW = tegak ? 1080 : 1440, CH = tegak ? 1440 : 1080, tp = 46, bw = tegak ? 208 : 172, fw = CW - tp * 2, fh = CH - tp - bw, sm = document.createElement("canvas"), k = Math.max(fw / sw, fh / sh), aw = fw / k, ah = fh / k; sm.width = fw; sm.height = fh;
      sm.getContext("2d").drawImage(kanvas, (sw - aw) / 2, (sh - ah) * (tegak ? .62 : .5), aw, ah, 0, 0, fw, fh); /* disalin saat itu juga, sebelum kanvas WebGL dikosongkan */
      if (!diam) { var kl = buat('<div style="position:absolute;inset:0;background:#fff;z-index:9"></div>'); akar.appendChild(kl); if (kl.animate) kl.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 420 }).onfinish = function () { kl.remove(); }; else kl.remove(); } api.bunyi.derau(.05, .4, 3200); setTimeout(function () { api.bunyi.derau(.04, .3, 1800); }, 90);
      var t = T[ket.id] || null, nama = (t ? t.judulPendek : ket.tempat) || (ket.kecamatan ? "Kecamatan " + ket.kecamatan : "Kutai Kartanegara"), g = BINGKAI[S.bingkai] && (S.bingkai !== "emas" || S.penuh) ? S.bingkai : "klasik", berkas = null, cap = {}, capSvg = t ? isiCap(t.id) : ket.kecamatan && K[ket.kecamatan] ? capKec(ket.kecamatan) : null, bisaBagi = false;
      if (!t && ket.tempat) data.tempat.forEach(function (x) { if (x.judulPendek === ket.tempat || x.nama === ket.tempat) { t = x; capSvg = isiCap(x.id); } });
      try { bisaBagi = !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"])], "a.jpg", { type: "image/jpeg" })] })); } catch (e) {}
      var P = panel({ nama: "foto", kelas: "jl-foto", label: "Kartu pos", html: '<div class="jl-kepala"><h2>Kartu pos<small>' + esc(nama) + '</small></h2><button type="button" class="jl-tutup" data-k="x" aria-label="Tutup foto">' + ik("x") + '</button></div><div class="jl-cetak"><canvas class="jl-kv" role="img" aria-label="Kartu pos Salam dari ' + esc(nama) + '"></canvas></div><div class="jl-gaya" role="group" aria-label="Bingkai">' + Object.keys(BINGKAI).map(function (b) { var kn = b === "emas" && !S.penuh; return '<button type="button" data-b="' + b + '" aria-pressed="' + (b === g) + '"' + (kn ? ' disabled style="opacity:.6" aria-label="Emas, terbuka saat paspor penuh"' : "") + ">" + (kn ? ik("gembok") : "") + BINGKAI[b][0] + "</button>"; }).join("") + '</div><div class="jl-kaki"><button type="button" class="tombol" data-k="simpan">' + ik("unduh") + "Simpan</button>" + (bisaBagi ? '<button type="button" class="tombol hantu" data-k="bagi">' + ik("bagi") + "Bagikan</button>" : "") + '</div><p class="jl-catat">Foto hanya ada di perangkatmu, tidak dikirim ke mana pun.</p>' });
      var kv = P.el.querySelector(".jl-kv"), c = kv.getContext("2d"), nomor = 0; kv.width = CW; kv.height = CH;
      function motif(B) { /* pinggiran belah ketupat untuk bingkai Tenun dan Emas */
        c.fillStyle = B[3]; var u = 30, n, i; [[0, 8, CW, 0], [0, CH - 8 - u, CW, 0], [8, 0, 0, CH], [CW - 8 - u, 0, 0, CH]].forEach(function (s) { n = Math.round((s[2] || s[3]) / u); for (i = 0; i < n; i++) { var x = s[2] ? i * s[2] / n + u / 2 : s[0] + u / 2, y = s[2] ? s[1] + u / 2 : i * s[3] / n + u / 2, r = i % 2 ? 13 : 7; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); if (i % 2) { c.fillStyle = B[1]; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = B[3]; } } }); }
      function lukis(im) {
        var B = BINGKAI[g], x, y; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = B[1]; c.fillRect(0, 0, CW, CH); if (g === "tenun" || g === "emas") motif(B); c.drawImage(sm, tp, tp); c.strokeStyle = B[2]; c.globalAlpha = .35; c.lineWidth = 2; c.strokeRect(tp, tp, fw, fh); c.globalAlpha = 1;
        /* huruf besar ala kartu pos lama */
        var bawah = tp + fh, gr = c.createLinearGradient(0, bawah - 420, 0, bawah); gr.addColorStop(0, "rgba(10,24,24,0)"); gr.addColorStop(1, "rgba(10,24,24,.5)"); c.fillStyle = gr; c.fillRect(tp, bawah - 420, fw, 420);
        var br = nama.length > (tegak ? 13 : 20) ? belah(nama) : [nama], uk = tegak ? 168 : 150; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; do { uk -= 4; c.font = "700 " + uk + "px " + RAMBU; } while (Math.max.apply(null, br.map(function (b) { return c.measureText(b).width; })) > fw - 80 && uk > 40);
        x = tp + 40; y = bawah - 44; for (var i = br.length - 1; i >= 0; i--) { var yy = y - (br.length - 1 - i) * uk * .92; c.fillStyle = c.strokeStyle = "#10312a"; c.lineWidth = uk * .13; c.strokeText(br[i], x + uk * .035, yy + uk * .045); c.fillText(br[i], x + uk * .035, yy + uk * .045); c.lineWidth = uk * .07; c.strokeStyle = B[3] === "#E8B34A" ? "#6E1F1C" : B[3]; c.strokeText(br[i], x, yy); c.fillStyle = "#FFF8E6"; c.fillText(br[i], x, yy); }
        c.font = "italic 700 " + (tegak ? 58 : 52) + "px " + RAMBU; y -= (br.length - 1) * uk * .92 + uk * .84; c.lineWidth = 9; c.strokeStyle = "#10312a"; c.strokeText("Salam dari", x + 4, y); c.fillStyle = "#FFD98A"; c.fillText("Salam dari", x + 4, y);
        /* baris bawah: tanggal, prangko, cap pos */
        var ty = bawah + (bw - tp * .4) / 2, kcm = t ? t.kecamatan : ket.kecamatan || ""; c.fillStyle = B[2]; c.font = "700 40px " + RAMBU; c.fillText(tanggal(ket.tanggal || Date.now(), true), tp + 6, ty - 2); c.font = "600 31px " + RAMBU; c.globalAlpha = .85; c.fillText((kcm && !/^Lintas/.test(kcm) && nama !== "Kecamatan " + kcm ? "Kec. " + kcm + ", " : "") + "Kutai Kartanegara", tp + 6, ty + 38); c.globalAlpha = .62; c.font = "600 22px " + RAMBU; c.fillText("Keliling Kabupaten, PINTU. Peta \u00a9 Kontributor OpenStreetMap", tp + 6, ty + 72); c.globalAlpha = 1;
        var pr = tegak ? 176 : 150, px = CW - tp - pr - 8, py = bawah - pr * .1; c.save(); c.translate(px + pr / 2, py + pr / 2); c.rotate(.045); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 14; c.shadowOffsetY = 5; var h2 = pr / 2, pk = document.createElement("canvas"), pc = pk.getContext("2d"); pk.width = pk.height = pr; pc.fillStyle = "#FFFBF0"; pc.fillRect(0, 0, pr, pr); pc.globalCompositeOperation = "destination-out"; for (i = 0; i <= 9; i++) [[i, 0], [i, 9], [0, i], [9, i]].forEach(function (p) { pc.beginPath(); pc.arc(p[0] * pr / 9, p[1] * pr / 9, pr / 30, 0, 7); pc.fill(); }); c.drawImage(pk, -h2, -h2); c.shadowColor = "transparent"; c.fillStyle = t ? KAT[t.kategori][1] : "#0a6844"; c.fillRect(-h2 + 15, -h2 + 15, pr - 30, pr - 30); if (im) { var ih = im.height / im.width * (pr - 40); c.drawImage(im, -h2 + 20, -ih / 2, pr - 40, ih); } c.restore();
        c.save(); c.strokeStyle = c.fillStyle = B[2]; c.globalAlpha = .62; c.lineWidth = 3.5; x = px - pr * .42; y = bawah + bw * .42; var r = pr * .36; c.translate(x, y); c.rotate(-.2); [r, r * .68].forEach(function (z) { c.beginPath(); c.arc(0, 0, z, 0, 7); c.stroke(); }); for (i = 0; i < 4; i++) { c.beginPath(); for (var a = 0; a <= 12; a++) { var wx = r + 6 + a * pr * .062, wy = (i - 1.5) * r * .42 + Math.sin(a * 1.1) * 5; if (a) c.lineTo(wx, wy); else c.moveTo(wx, wy); } c.stroke(); } c.textAlign = "center"; c.font = "700 " + r * .36 + "px " + RAMBU; var tg = new Date(ket.tanggal || Date.now()); c.fillText(tg.getDate() + "." + (tg.getMonth() + 1), 0, -r * .03); c.fillText(String(tg.getFullYear()), 0, r * .34); c.restore();
      }
      function cetak() {
        var n = ++nomor; berkas = null; function jadi(im) { if (n !== nomor || P.mati) return; cap.im = im; lukis(im); kv.toBlob(function (b) { if (b && n === nomor) berkas = new File([b], "salam-dari-" + nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".jpg", { type: "image/jpeg" }); }, "image/jpeg", .92); }
        if (cap.im || !capSvg) jadi(cap.im); else svgGambar(capSvg, "#FFF8E6", 320, /viewBox="0 0 120 86"/.test(capSvg) ? 229 : 320, jadi);
      }
      cetak(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("700 40px " + RAMBU), document.fonts.load("600 40px " + RAMBU)]).then(cetak, function () {});
      P.el.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return; klik(); var a = b.getAttribute("data-k"); if (b.hasAttribute("data-b")) { g = S.bingkai = b.getAttribute("data-b"); simpan(); Array.prototype.forEach.call(P.el.querySelectorAll("[data-b]"), function (x) { x.setAttribute("aria-pressed", x === b); }); cetak(); return; }
        if (a === "x") P.tutup(); else if (!berkas) pesan("Sebentar, kartunya masih dicetak."); else if (a === "bagi") navigator.share({ files: [berkas], title: "Salam dari " + nama }).catch(function (x) { if (x && x.name !== "AbortError") pesan("Belum bisa dibagikan. Simpan dulu, lalu kirim dari galeri."); });
        else { var u = URL.createObjectURL(berkas), l = document.createElement("a"); l.href = u; l.download = berkas.name; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 20000); pesan("Kartu pos tersimpan di unduhan."); }
      }); return P.janji;
    }

    /* ---------- musik: petikan dawai sintetis, melodinya disusun sendiri tiap putaran ---------- */
    var N = null, sudahMulai = false;
    function dawai(c, f) { /* Karplus-Strong: derau pendek yang berputar dan meredup, seperti dawai dipetik */
      var sr = c.sampleRate, p = Math.round(sr / f), n = Math.floor(sr * 2.6), b = c.createBuffer(1, n, sr), x = b.getChannelData(0), i, y = 0, rata = 0, rd = .9962 - Math.min(.004, f / 200000), puncak = 0;
      for (i = 0; i < p; i++) { y += ((Math.random() * 2 - 1) - y) * .42; x[i] = y; rata += y; } rata /= p; for (i = 0; i < p; i++) x[i] -= rata; for (i = p - 1; i > p * .16; i--) x[i] -= x[i - Math.floor(p * .16)] * .7; /* dipetik dekat jembatan dawai */
      for (i = p; i < n; i++) x[i] = rd * (.5 * x[i - p] + .5 * x[i - p + 1 < i ? i - p + 1 : i - p]); for (i = 0; i < n; i++) puncak = Math.max(puncak, Math.abs(x[i])); for (i = 0; i < n; i++) x[i] = x[i] / puncak * Math.min(1, (n - i) / (sr * .4)); return { b: b, r: f * (p - .5) / sr };
    }
    function bangunMusik() {
      var c = api.bunyi.konteks(), k = api.bunyi.keluar(); if (!c || !k) return null; var m = { c: c, dw: {}, t: 0, l: 0, lagu: null, g: c.createGain() }, bd = c.createBiquadFilter(), at = c.createBiquadFilter(), ge = c.createDelay(1), um = c.createGain(), ba = c.createGain();
      m.g.gain.value = 0; bd.type = "peaking"; bd.frequency.value = 290; bd.Q.value = .9; bd.gain.value = 5; at.type = "lowpass"; at.frequency.value = 3400; ge.delayTime.value = .31; um.gain.value = .26; ba.gain.value = .3; m.masuk = bd; bd.connect(at); at.connect(m.g); at.connect(ge); ge.connect(um); um.connect(ge); ge.connect(ba); ba.connect(m.g); m.g.connect(k); m.buang = function () { [m.g, bd, at, ge, um, ba].forEach(function (x) { x.disconnect(); }); }; return m;
    }
    function petik(m, d, t, vol, hias) {
      var tn = [0, 2, 4, 7, 9], mi = 50 + 12 * Math.floor(d / 5) + tn[(d % 5 + 5) % 5], w = m.dw[mi] || (m.dw[mi] = dawai(m.c, 440 * Math.pow(2, (mi - 69) / 12))), s, g; if (!(w.r > 0) || !isFinite(t)) return; s = m.c.createBufferSource(); g = m.c.createGain(); s.buffer = w.b; s.playbackRate.setValueAtTime(w.r * (hias ? .944 : 1), t); if (hias) s.playbackRate.linearRampToValueAtTime(w.r, t + .07); g.gain.value = vol; s.connect(g); g.connect(m.masuk); s.start(t); s.onended = function () { g.disconnect(); };
    }
    /* satu putaran: motif acak, diulang dengan akhir berbeda, lalu jawaban yang lebih tinggi (A A' B A') */
    function karang() {
      var R = Math.random, irama = [[1, 0, 1, 1, 0, 1, 0, 0], [1, 0, 0, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 0, 0, 0]];
      function motif(a) { var o = [], d = a, b; for (b = 0; b < 2; b++) irama[Math.floor(R() * 4)].forEach(function (k) { if (!k) return o.push(null); d = jepit(d + [-2, -1, -1, 1, 1, 2, 0][Math.floor(R() * 7)], 5, 13); o.push(d); }); return o; }
      function akhir(m, d) { var o = m.slice(); for (var i = 12; i < 16; i++) o[i] = null; o[11] = d + 1; o[12] = d; return o; } var a = motif(7 + Math.floor(R() * 2)), b = motif(11);
      return [].concat(a, akhir(a, 8), a, akhir(a, 5), b, akhir(b, 10), a, akhir(a, 5), new Array(16).fill(null));
    }
    function majuMusik() {
      if (!N || !S.musik || bungkam) return; var c = N.c, t = c.currentTime, mlm = jamKini < 5 || jamKini > 18.7, dt = mlm ? .4 : .345; if (c.state !== "running") return; if (N.t < t - .3) N.t = t + .12;
      while (N.t < t + .45) { if (!N.lagu || N.l >= N.lagu.length) { N.lagu = karang(); N.l = 0; } var l = N.l, k = l % 8, br = Math.floor(l / 8) % 4, ak = [0, 3, 4, 0][br], w = N.t + (l % 2 ? dt * .1 : 0) + Math.random() * .012, n = N.lagu[l];
        if (k === 0) petik(N, ak, w, .4); else if (k !== 7 && (k % 2 === 0 || Math.random() < .35)) petik(N, ak + [0, 3, 5, 3, 6, 5, 3, 0][k], w, .13 + Math.random() * .05); if (n != null) petik(N, mlm ? Math.max(3, n - 2) : n, w, .36 + (k ? 0 : .08), Math.random() < .16); N.l++; N.t += dt; }
    }
    function redam(v, d) { if (!N) return; var g = N.g.gain, t = N.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + d); }
    function mulaiMusik() { if (sudahMulai || mati) return; sudahMulai = true; if (S.musik && !bungkam) nyalakan(); }
    function nyalakan() { if (!N) N = bangunMusik(); if (N) { N.t = 0; redam(.7, 1.6); } }
    var bungkam = false; /* U.musik(false) hanya membungkam sementara; pilihan pemain diatur tombolnya */
    function musik(v) { if (v == null) return S.musik && !bungkam; bungkam = !v; if (v && !S.musik) { S.musik = true; simpan(); } tandaMusik(); if (!v) redam(0, .7); else if (sudahMulai) nyalakan(); return !!v; }
    function tekanMusik() { S.musik = !S.musik; bungkam = false; simpan(); tandaMusik(); if (S.musik) nyalakan(); else redam(0, .4); }
    api.onJeda(function () { redam(0, .15); }); api.onLanjut(function () { if (S.musik && !bungkam && N) { N.t = 0; redam(.7, .8); } }); tandaMusik();

    /* ---------- bingkai ---------- */
    api.bingkai(function (dt) {
      masukan(dt); majuMusik(); tSadar += dt; if (!tumpuk.length && hud.style.display !== "none") tTuts += dt;
      if (tTuts > 22 && !lalu.tuts) { lalu.tuts = 1; E.tuts.classList.add("jl-usai"); }
      gambarMini(dt);
    });
    api.onUkur(function (w, h) { lepasSemua(); if (!sudahStir) { E.stir.classList.add("jl-contoh"); E.stir.style.transform = "translate(" + (h < 440 ? 110 : w < 380 ? 78 : 92) + "px," + (h - (h < 440 ? 104 : 118)) + "px)"; } });

    var U = {
      hud: { segarkan: segarkan, tampil: function (v) { hud.style.display = v === false ? "none" : ""; } },
      peta: bukaPeta, kartu: kartu, kecamatan: spanduk, kartuKecamatan: kartuKec, paspor: bukaPaspor, foto: foto, pesan: pesan, musik: musik, masukan: M, pada: pada,
      terkunjungi: pakaiSet, terbuka: function () { return tumpuk.length > 0; }, tutup: tutupSemua, otomatis: function (v) { aturOto(!!v, true); },
      tujuan: function (id) { tujuanId = id || null; if (!id && rutePath) { rutePath = null; nRute++; } }, rute: function (t) { nRute++; rutePath = t && t.length > 1 ? garis(t.map(function (p) { return Array.isArray(p) ? p : [p.lon, p.lat]; })) : null; },
      hancurkan: function () { if (mati) return; mati = true; clearTimeout(jamPesan); clearTimeout(jamGapura); tutupSemua(); dengar = {}; if (N) { try { N.buang(); } catch (e) {} N = null; } sprit = {}; akar.remove(); gaya.remove(); }
    };
    return U;
  };
})();
