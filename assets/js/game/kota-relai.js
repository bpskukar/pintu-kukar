/* =====================================================================
   Virtual Office BPS Kukar, bagian suara cadangan.

   Suara biasanya mengalir langsung antarperangkat. Di sebagian jaringan
   (data seluler, hotel, kantor dengan tembok api) jalur langsung itu
   tertutup. Bagian ini mengirim suara lewat kanal kehadiran yang memang
   sudah tersambung: 16 kHz, dimampatkan ADPCM 4 bit, potongan 160 ms,
   hanya saat orangnya berbicara. Isinya disandikan oleh pemanggil sebelum
   dikirim, jadi server hanya meneruskan deretan acak. Lebih telat sekitar
   seperempat detik dibanding jalur langsung.

   Isi satu potongan: 2 byte nilai awal, 1 byte langkah awal, 1 byte tanda
   (1 = akhir ucapan, sesudah ini diam), lalu dua contoh suara per byte.
   Nilai awal selalu ikut, jadi potongan yang hilang tidak merusak
   potongan berikutnya.
   ===================================================================== */
(function () {
  "use strict";
  const J = window.PINTU_KOTA = window.PINTU_KOTA || {}, LAJU = 16000, POT = 2560;
  /* Benang suara. Ubah: pengubah laju contoh dengan saringan sinc. Ambil: mikrofon ke 16 kHz. Putar: penampung kedatangan.
     Putar menghitung sendiri berapa banyak suara yang perlu ditampung supaya kedatangan yang tidak rata tidak terdengar patah.
     Kalau tampungannya berlebih, satu getar suara dibuang di tempat yang mirip (nada tidak berubah) sampai tidak telat lagi. */
  const WL = `
const F=64;
class Ubah{constructor(d,k){this.r=d/k;const s=Math.min(1,k/d)*.92,H=this.H=Math.ceil(11/s);this.b=new Float32Array(1024);this.n=0;this.q=H;this.t=[];for(let f=0;f<=F;f++){const t=new Float32Array(2*H);let j=0;for(let i=0;i<2*H;i++){const x=i-H+1-f/F,w=Math.abs(x)<H?.42+.5*Math.cos(Math.PI*x/H)+.08*Math.cos(2*Math.PI*x/H):0;j+=t[i]=(Math.abs(x)<1e-6?1:Math.sin(Math.PI*x*s)/(Math.PI*x*s))*w;}for(let i=0;i<2*H;i++)t[i]/=j;this.t.push(t);}}
isi(v){this.b[this.n++&1023]=v;}
ada(){return this.q+this.H<this.n;}
beri(){const f=Math.floor(this.q),t=this.t[Math.round((this.q-f)*F)],m=2*this.H,a=f-this.H+1;let y=0;for(let i=0;i<m;i++)y+=this.b[a+i&1023]*t[i];this.q+=this.r;return y;}}
class Ambil extends AudioWorkletProcessor{constructor(){super();this.u=new Ubah(sampleRate,${LAJU});this.b=new Float32Array(${POT});this.n=0;this.port.onmessage=()=>{this.mati=true;};}
process(i){if(this.mati)return false;const x=i[0]&&i[0][0];if(x)for(let k=0;k<x.length;k++){this.u.isi(x[k]);while(this.u.ada()){this.b[this.n++]=this.u.beri();if(this.n===${POT}){this.port.postMessage(this.b.slice());this.n=0;}}}return true;}}
const N=160,M=65535;
class Putar extends AudioWorkletProcessor{constructor(){super();this.u=new Ubah(${LAJU},sampleRate);this.a=new Float32Array(M+1);this.w=this.p=0;this.y=new Float32Array(N);this.c=N;this.jalan=this.naik=false;this.t=0;this.ujung=-1;this.cad=1600;this.kering=0;this.mn=this.m1=this.m2=1e9;this.mx=0;this.k=0;this.buang=0;this.f=0;this.e=0;this.h={putus:0,buang:0,ms:0};
this.port.onmessage=e=>{const d=e.data;if(d===0){this.mati=true;return;}if(d===1){this.port.postMessage(Object.assign({cad:this.cad/16,isi:(this.w-this.p)/16},this.h));return;}this.terima(d.x,d.z);};}
terima(d,z){const sisa=this.w-this.p;if(this.jalan){this.mn=Math.min(this.mn,sisa);this.mx=Math.max(this.mx,sisa);if(++this.k>=14){this.cad=Math.min(6000,Math.max(1280,(this.mx-this.mn)*.7,this.cad*.985-24));const r=Math.min(this.mn,this.m1,this.m2);this.m2=this.m1;this.m1=this.mn;if(r>this.cad+320){this.buang=r-this.cad;this.tenang=this.buang<=1280;}this.mn=1e9;this.mx=this.k=0;}}else if(sisa<N){this.t=currentTime;if(this.kering){this.cad=Math.min(6000,this.cad+Math.min(2400,Math.max(480,(currentTime-this.kering)*16000)));this.kering=0;this.m1=this.m2=1e9;}}
for(let i=0;i<d.length;i++)this.a[this.w++&M]=d[i];if(z)this.ujung=this.w;const n=this.w-this.p;if(n>24000){this.h.buang+=n-11200;this.p=this.w-11200;this.naik=true;this.buang=7000;this.tenang=false;}else if(n>9600+2*this.cad){this.buang=Math.max(this.buang,n-4160-this.cad);this.tenang=false;}}
/* getar yang paling mirip dengan suara sekarang, untuk dibuang tanpa bunyi klik */
mirip(mk){const a=this.a,p=this.p;let b=0,L=0,e0=1e-9;for(let i=0;i<N;i+=2)e0+=a[p+i&M]**2;if(Math.sqrt(e0/80)<.003)return[1,mk];if(this.tenang)return[0,0];for(let g=36;g<=Math.min(mk,256);g++){let c=0,e=1e-9;for(let i=0;i<N;i+=2){const v=a[p+g+i&M];c+=a[p+i&M]*v;e+=v*v;}c/=Math.sqrt(e*e0);if(c>b){b=c;L=g;}}return[b,L];}
bingkai(){const a=this.a,y=this.y;let n=this.w-this.p;this.c=0;if(!this.jalan){if(n>=N&&(this.ujung>=this.w||n/${LAJU}+currentTime-this.t>=(${POT}+this.cad)/${LAJU})){this.jalan=this.naik=true;this.mn=1e9;this.mx=this.k=0;}else{y.fill(0);return;}}
let L=0;if(this.buang>=36&&n>N*3+256&&++this.f%(this.buang>3200?2:3)===0){const q=this.mirip(Math.min(this.buang,256)|0);if(q[0]>(this.buang>3200?.35:.65))L=q[1];}
for(let i=0;i<N;i++){const u=i/N;y[i]=L?a[this.p+i&M]*(1-u)+a[this.p+L+i&M]*u:a[this.p+i&M];}this.p+=N+L;if(L){this.buang-=L;this.h.buang+=L;}n=this.w-this.p;
if(this.naik){for(let i=0;i<N;i++)y[i]*=i/N;this.naik=false;}if(n<N){for(let i=0;i<N;i++)y[i]*=1-i/N;this.jalan=false;this.buang=0;if(this.ujung<this.w-N){this.h.putus++;this.kering=currentTime;}this.t=currentTime;}
let s=0;for(let i=0;i<N;i+=2)s+=y[i]*y[i];this.e=Math.max(this.e,Math.sqrt(s/80));if(++this.h.ms%8===0){if(this.e>.006)this.port.postMessage(this.e);this.e=0;}}
process(i,o){const y=o[0][0];let t=this.mati?1:0;for(let k=0;k<y.length;k++){while(!this.u.ada()){if(this.c>=N)this.bingkai();this.u.isi(this.y[this.c++]);}y[k]=this.u.beri()*(t?1-k/y.length:1);}for(let c=1;c<o[0].length;c++)o[0][c].set(y);return !t;}}
registerProcessor('vo-ambil',Ambil);registerProcessor('vo-putar',Putar);`;

  /* ---------------- pemampatan IMA ADPCM: 16 bit jadi 4 bit ---------------- */
  const LK = [-1, -1, -1, -1, 2, 4, 6, 8], TS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  const batas = (v, a, b) => v < a ? a : v > b ? b : v;
  function mampat(x, st) { const o = new Uint8Array(4 + (x.length >> 1)); o[0] = st.p & 255; o[1] = st.p >> 8 & 255; o[2] = st.i; for (let n = 0; n < x.length; n++) { const s = TS[st.i]; let d = Math.round(batas(x[n], -1, 1) * 32767) - st.p, k = 0; if (d < 0) { k = 8; d = -d; } let v = s >> 3; if (d >= s) { k |= 4; d -= s; v += s; } if (d >= s >> 1) { k |= 2; d -= s >> 1; v += s >> 1; } if (d >= s >> 2) { k |= 1; v += s >> 2; } st.p = batas(k & 8 ? st.p - v : st.p + v, -32768, 32767); st.i = batas(st.i + LK[k & 7], 0, 88); o[4 + (n >> 1)] |= n & 1 ? k << 4 : k; } return o; }
  function buka(o) { const n = (o.length - 4) * 2, y = new Float32Array(n); let p = (o[0] | o[1] << 8) << 16 >> 16, i = batas(o[2], 0, 88); for (let q = 0; q < n; q++) { const k = q & 1 ? o[4 + (q >> 1)] >> 4 : o[4 + (q >> 1)] & 15, s = TS[i]; let v = s >> 3; if (k & 4) v += s; if (k & 2) v += s >> 1; if (k & 1) v += s >> 2; p = batas(k & 8 ? p - v : p + v, -32768, 32767); i = batas(i + LK[k & 7], 0, 88); y[q] = p / 32768; } return y; }
  const keras = x => { let t = 0; for (let i = 0; i < x.length; i += 2) t += x[i] * x[i]; return Math.sqrt(t / (x.length / 2)); };
  /* paling keras dan paling pelan dari potongan kecil 40 ms: awal kata yang pendek tetap tertangkap, dan derau ruangan bisa dikenali */
  const ujung = x => { let a = 0, b = 9; for (let i = 0; i + 640 <= x.length; i += 640) { const k = keras(x.subarray(i, i + 640)); if (k > a) a = k; if (k < b) b = k; } return [a, b]; };
  J.RelaiAlat = { mampat: mampat, buka: buka, keras: keras };

  const siapK = new WeakMap(), modul = c => { let j = siapK.get(c); if (!j) { const u = URL.createObjectURL(new Blob([WL], { type: "text/javascript" })); j = c.audioWorklet.addModule(u).finally(() => URL.revokeObjectURL(u)); siapK.set(c, j); j.catch(() => siapK.delete(c)); } return j; };
  /* node yang selesai diberi tahu dulu supaya benang suara berhenti mengolahnya, baru dilepas */
  const tutupNode = (n, f) => { try { n.port.postMessage(0); } catch (e) { /* sudah tertutup */ } n.port.onmessage = null; setTimeout(() => { try { n.disconnect(); if (f) f.disconnect(); n.port.close(); } catch (e) { /* sudah lepas */ } }, 80); };

  /* o: { konteks(), kirim(Uint8Array), speaker(), bicara() } */
  J.Relai = function (o) {
    const c = o.konteks && o.konteks(), R = { c: c, kirim: 0, terima: 0 }, putar = new Map(); let ambil = null, sumber = null, senyap = null, aliran = null, siap = false, lalu = null, ekor = 0, lantai = .002, tDengar = -9, mati = false; const st = { p: 0, i: 0 };
    const bangun = () => { if (c.state !== "running") c.resume().catch(() => {}); };
    R.siap = async () => { if (!c || !c.audioWorklet || !window.AudioWorkletNode) return false; try { await modul(c); if (c.state !== "running") await Promise.race([c.resume(), new Promise(r => setTimeout(r, 500))]); } catch (e) { return false; } if (mati) return false; if (c.state !== "running") document.addEventListener("pointerdown", bangun, { once: true }); siap = true; if (aliran && !sumber) R.sumber(aliran); return true; };
    const kirim = (x, z) => { const d = mampat(x, st); d[3] = z ? 1 : 0; R.kirim++; o.kirim(d); };
    const potong = x => {
      if (mati) return; if (!o.bicara()) { if (ekor > 0) kirim(x.fill(0), 1); ekor = 0; lalu = null; return; }
      const [k, kc] = ujung(x); lantai = kc < lantai ? Math.max(kc, .0005) : Math.min(.01, lantai * (k < kc * 1.6 ? 1.15 : 1.02)); /* derau ruangan: rata; ucapan: naik turun */
      /* lewat speaker tanpa headset: bergantian bicara supaya suara lawan tidak memantul balik */
      const dengar = o.speaker() && c.currentTime - tDengar < .25, bunyi = k > (dengar ? .06 : Math.max(.006, lantai * 2.5));
      if (bunyi) { if (ekor <= 0 && lalu) { const g = new Float32Array(lalu.length + x.length); g.set(lalu); g.set(x, lalu.length); x = g; } ekor = 4; } else if (ekor > 0) ekor--;
      if (ekor > 0) { kirim(x, ekor === 1); lalu = null; } else lalu = dengar ? null : x;
    };
    const lepasSumber = () => { if (sumber) try { sumber.disconnect(); } catch (e) { /* sudah lepas */ } if (ambil) tutupNode(ambil, senyap); sumber = ambil = senyap = null; };
    /* simpul senyap ke keluaran: sebagian peramban tidak menjalankan pengolah yang tidak tersambung ke mana pun */
    R.sumber = a => { lepasSumber(); aliran = a || null; if (!a || mati || !siap) return; sumber = c.createMediaStreamSource(a); ambil = new AudioWorkletNode(c, "vo-ambil", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: "explicit" }); senyap = c.createGain(); senyap.gain.value = 0; ambil.port.onmessage = e => potong(e.data); sumber.connect(ambil); ambil.connect(senyap); senyap.connect(c.destination); };
    R.tambah = id => { if (putar.has(id) || mati || !siap) return; const n = new AudioWorkletNode(c, "vo-putar", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] }); n.port.onmessage = e => { if (typeof e.data === "number") { if (e.data > .01) tDengar = c.currentTime + .08; } else R.hitung = e.data; }; n.connect(c.destination); putar.set(id, n); };
    R.masuk = (id, d) => { const n = putar.get(id); if (!n || !(d.length > 8 && d.length < 4000)) return 0; const x = buka(d); R.terima++; const k = ujung(x)[0]; n.port.postMessage({ x: x, z: d[3] & 1 }, [x.buffer]); return k; };
    R.periksa = () => putar.forEach(n => n.port.postMessage(1));
    R.lepas = id => { const n = putar.get(id); if (!n) return; putar.delete(id); tutupNode(n); };
    R.tutup = () => { mati = true; aliran = null; if (c) document.removeEventListener("pointerdown", bangun); lepasSumber(); Array.from(putar.keys()).forEach(R.lepas); };
    return R;
  };
})();
