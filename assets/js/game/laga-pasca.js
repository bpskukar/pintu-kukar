/* =====================================================================
   PINTU Kukar — game "Adu Jurus", bagian pasca: gambar panggung diolah dulu
   sebelum tampil (cahaya menyala, warna, tepi gelap, getar lensa saat kena).
   Kalau perangkat tidak sanggup, panggung digambar langsung seperti biasa.
   ===================================================================== */
(function () {
  "use strict";
  const L = window.PINTU_LAGA;
  const VS = "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }";
  function Pasca(THREE, renderer, o) {
    const ada = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float"); if (!ada) return null;
    const HF = THREE.HalfFloatType, buat = (n, s) => { const t = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: s || 0, depthBuffer: !!n, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.generateMipmaps = false; return t; };
    let utama = buat(1, o.hemat ? 2 : 4); const a1 = buat(), a2 = buat(), b1 = buat(), b2 = buat(), S = new THREE.Scene(), C = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.PlaneGeometry(2, 2), q = new THREE.Mesh(g); q.frustumCulled = false; S.add(q);
    const bahan = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: "varying vec2 u; " + f, depthTest: false, depthWrite: false, toneMapped: false });
    const terang = bahan({ p: { value: null }, d: { value: new THREE.Vector2() } }, "uniform sampler2D p; uniform vec2 d; vec3 s(vec2 o){ vec3 c=min(texture2D(p,u+o*d).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(.95,1.9,l); } void main(){ gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.); }");
    const turun = bahan({ p: { value: null }, d: { value: new THREE.Vector2() } }, "uniform sampler2D p; uniform vec2 d; void main(){ gl_FragColor=(texture2D(p,u+d*vec2(-1.,-1.))+texture2D(p,u+d*vec2(1.,-1.))+texture2D(p,u+d*vec2(-1.,1.))+texture2D(p,u+d))*.25; }");
    const kabur = bahan({ p: { value: null }, d: { value: new THREE.Vector2() } }, "uniform sampler2D p; uniform vec2 d; void main(){ vec4 c=texture2D(p,u)*.204; c+=(texture2D(p,u+d*1.407)+texture2D(p,u-d*1.407))*.304; c+=(texture2D(p,u+d*3.294)+texture2D(p,u-d*3.294))*.094; gl_FragColor=c; }");
    const gabung = bahan({ p: { value: null }, x: { value: null }, y: { value: null }, kb: { value: o.hemat ? .7 : .85 }, kr: { value: 0 }, tarik: { value: 0 }, pusat: { value: new THREE.Vector2(.5, .5) }, teduh: { value: new THREE.Color("#0b1030") }, hangat: { value: new THREE.Color("#ffffff") }, jenuh: { value: 1.1 }, pudar: { value: 0 }, t: { value: 0 }, tinta: { value: 0 }, tw: { value: new THREE.Color("#ffffff") }, garis: { value: 0 }, rs: { value: 1.7 } },
      "uniform sampler2D p,x,y; uniform float kb,kr,tarik,jenuh,pudar,t,tinta,garis,rs; uniform vec2 pusat; uniform vec3 teduh,hangat,tw; float hh(float n){return fract(sin(n*91.7)*4375.5);}" +
      "vec3 ambil(vec2 q){ vec2 k=(q-.5)*kr; return kr>.0005?vec3(texture2D(p,q+k).r,texture2D(p,q).g,texture2D(p,q-k).b):texture2D(p,q).rgb; }" +
      "void main(){ vec3 c=ambil(u); if(tarik>.002){ vec2 a=(pusat-u)*tarik; c=(c+ambil(u+a*.2)+ambil(u+a*.4)+ambil(u+a*.6)+ambil(u+a*.8)+ambil(u+a))/6.; }" +
      "c+=(texture2D(x,u).rgb*.55+texture2D(y,u).rgb*.8)*kb; c*=hangat; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,jenuh*(1.-pudar)); c=max(c,0.);" +
      "vec3 b=c/(1.+max(vec3(0.),c-.72)*.62); c=mix(c,b,step(.72,c)); c=mix(c,c*c*(3.-2.*c),.22*step(c,vec3(1.))); c+=teduh*(1.-smoothstep(0.,.35,l))*.35;" +
      "vec2 v=u-.5; c*=1.-smoothstep(.28,.92,length(v*vec2(1.05,1.25)))*.46; c=clamp(c,0.,1.);" +
      /* garis kecepatan di tepi layar, dan bingkai dampak tiga warna seperti cetakan komik */
      "if(garis>.01||tinta>.01){ vec2 q=(u-pusat)*vec2(rs,1.); float an=atan(q.y,q.x), jl=length(q), g1=floor(an*38.), g2=floor(an*17.+3.), tk=floor(t*16.); float gr=step(.70,hh(g1+tk*.37))*smoothstep(.30+.30*hh(g1*1.7+tk),.95,jl)*smoothstep(.5,.12,abs(fract(an*38.)-.5)); c=mix(c,vec3(1.),gr*garis*.75);" +
      "if(tinta>.01){ float lt=dot(c,vec3(.3,.6,.1)); if(tinta>1.) lt=1.-lt; float gi=step(.52,hh(g2))*smoothstep(.20+.22*hh(g2*2.3),.55,jl)*smoothstep(.5,.2,abs(fract(an*17.+3.)-.5)); vec3 hk=vec3(.012,.012,.03), z=mix(hk,tw,smoothstep(.16,.19,lt)); z=mix(z,vec3(1.),tinta>1.?smoothstep(.97,.99,lt):smoothstep(.42,.46,lt)); z=mix(z,hk,gi); c=mix(c,z,min(1.,tinta)); } } vec3 s=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); s+=(fract(sin(dot(u*913.7+t,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(s,1.); }");
    let cahaya = true, W = 4, H = 4; const lukis = (m, ke) => { q.material = m; renderer.setRenderTarget(ke || null); renderer.render(S, C); };
    const K = { u: gabung.uniforms,
      ukur(w, h, d) { gabung.uniforms.rs.value = w / Math.max(1, h); W = Math.max(4, Math.round(w * d)); H = Math.max(4, Math.round(h * d)); utama.setSize(W, H); a1.setSize(W >> 2, H >> 2); a2.setSize(W >> 2, H >> 2); b1.setSize(W >> 3, H >> 3); b2.setSize(W >> 3, H >> 3); },
      nada(n) { gabung.uniforms.teduh.value.set(n[0]); gabung.uniforms.hangat.value.set(n[1]); gabung.uniforms.jenuh.value = n[2]; },
      gambar(sc, cam) {
        const bayang = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(utama); renderer.clear(); renderer.render(sc, cam); renderer.shadowMap.autoUpdate = false;
        if (cahaya) { terang.uniforms.p.value = utama.texture; terang.uniforms.d.value.set(1 / W, 1 / H); lukis(terang, a1); [[a1, a2, W >> 2, H >> 2, 1.15], [b1, b2, W >> 3, H >> 3, 1.6]].forEach((z, i) => { if (i) { turun.uniforms.p.value = a1.texture; turun.uniforms.d.value.set(1 / (W >> 2), 1 / (H >> 2)); lukis(turun, b1); } for (let n = 0; n < (i ? 2 : 1); n++) { kabur.uniforms.p.value = z[0].texture; kabur.uniforms.d.value.set(z[4] * (n + 1) / z[2], 0); lukis(kabur, z[1]); kabur.uniforms.p.value = z[1].texture; kabur.uniforms.d.value.set(0, z[4] * (n + 1) / z[3]); lukis(kabur, z[0]); } }); }
        gabung.uniforms.p.value = utama.texture; gabung.uniforms.x.value = a1.texture; gabung.uniforms.y.value = b1.texture; lukis(gabung, null); renderer.shadowMap.autoUpdate = bayang;
      },
      ringankan() { cahaya = false; gabung.uniforms.kb.value = 0; const t = buat(1, 0); t.setSize(W, H); utama.dispose(); utama = t; },
      buang() { [utama, a1, a2, b1, b2].forEach(t => t.dispose()); [terang, turun, kabur, gabung].forEach(m => m.dispose()); g.dispose(); } };
    return K;
  }
  L.pasca = Pasca;
})();
