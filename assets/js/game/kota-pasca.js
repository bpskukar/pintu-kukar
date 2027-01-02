/* =====================================================================
   PINTU Kukar — Virtual Office BPS Kukar, bagian pasca: bayangan celah (AO), pendar
   lampu (bloom), dan rona akhir. Dipakai di laptop; HP memakai jalur ringan.
   ===================================================================== */
(function () {
  "use strict";
  const J = window.PINTU_KOTA = window.PINTU_KOTA || {};
  J.Pasca = function (T, R) {
    const PS = { tingkat: 2, rona: 1 }, kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const layar = new T.Mesh(geo); layar.frustumCulled = false; const sc = new T.Scene(); sc.add(layar);
    const VS = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", bahan = (f, un, x) => new T.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false }, x || {}));
    const V2 = () => ({ value: new T.Vector2() }), T_ = () => ({ value: null });
    /* AO: dari kedalaman, delapan contoh berputar, setengah ukuran */
    const bAO = bahan(`varying vec2 u;uniform sampler2D tD;uniform vec2 uP;uniform mat4 uPi;uniform vec4 uJ;uniform float uR;
      vec3 pos(vec2 q){float d=texture2D(tD,q).r;vec4 p=uPi*vec4(q*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
      void main(){float d0=texture2D(tD,u).r;if(d0>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=pos(u);float dz=-p.z;if(dz>130.){gl_FragColor=vec4(1.,dz,0.,1.);return;}
        vec3 px=pos(u+vec2(uP.x,0.))-p,pX=p-pos(u-vec2(uP.x,0.)),py=pos(u+vec2(0.,uP.y))-p,pY=p-pos(u-vec2(0.,uP.y));vec3 dx=abs(px.z)<abs(pX.z)?px:pX,dy=abs(py.z)<abs(pY.z)?py:pY;vec3 n=normalize(cross(dx,dy));
        float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.,w=0.;float rs=clamp(uJ.x*uR/dz,3.*uP.x,.16);float bias=.02+dz*.0012;
        for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,a=a0+float(i)*2.39996;vec2 q=u+vec2(cos(a),sin(a)*uJ.y)*rs*sqrt(f);vec3 v=pos(q)-p;float l2=dot(v,v),vn=dot(v,n);float k=max(0.,vn-bias)/(l2+.012);k*=max(0.,1.-l2/(uR*uR*2.2));o+=k;}
        float ao=max(0.,1.-o*uJ.z/12.);ao=mix(ao,1.,smoothstep(70.,130.,dz));gl_FragColor=vec4(ao,dz,0.,1.);}`, { tD: T_(), uP: V2(), uPi: { value: new T.Matrix4() }, uJ: { value: new T.Vector4() }, uR: { value: 1.15 } });
    const bKabur = bahan("varying vec2 u;uniform sampler2D tA;uniform vec2 uP;void main(){vec2 c=texture2D(tA,u).rg;float s=c.r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(tA,u+uP*float(i)).rg;float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q.g-c.g)/(.06+c.g*.03));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}", { tA: T_(), uP: V2() });
    /* bloom: turun 13 titik, naik tenda 9 titik */
    const bTurun = bahan("varying vec2 u;uniform sampler2D tA;uniform vec2 uP;uniform float uK;vec3 s(vec2 o){vec3 c=texture2D(tA,u+o*uP).rgb;if(any(isnan(c)))return vec3(0.);return clamp(c,vec3(0.),vec3(24.));}void main(){vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));vec3 o=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;if(uK>0.){float t=max(o.r,max(o.g,o.b));o*=max(0.,t-uK)/max(t,1e-4);}gl_FragColor=vec4(o,1.);}", { tA: T_(), uP: V2(), uK: { value: 0 } });
    const bNaik = bahan("varying vec2 u;uniform sampler2D tA,tB;uniform vec2 uP;uniform float uK;vec3 s(float x,float y){return texture2D(tA,u+vec2(x,y)*uP).rgb;}void main(){vec3 o=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.);gl_FragColor=vec4(texture2D(tB,u).rgb+o/16.*uK,1.);}", { tA: T_(), tB: T_(), uP: V2(), uK: { value: 1 } });
    const bAkhir = bahan(`varying vec2 u;uniform sampler2D tA,tO,tB;uniform vec2 uP;uniform float uA,uB,uM,uRo;
      void main(){vec3 c=texture2D(tA,u).rgb;
        #ifdef AO
        float a=texture2D(tO,u).r;float l=dot(c,vec3(.3,.59,.11));a=mix(a,1.,smoothstep(.9,3.,l)*.7);c*=mix(vec3(1.),mix(vec3(.16,.15,.19),vec3(1.),a),uA);
        #endif
        c+=texture2D(tB,u).rgb*uB;gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        vec3 g=gl_FragColor.rgb;float y=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(y),g,1.+.13*uRo);g=mix(g,g*g*(3.-2.*g),.17*uRo);g=mix(g,g*vec3(1.035,1.005,.955),(1.-uM)*.6*uRo);vec2 q=u-.5;g*=1.-dot(q,q)*.34*uRo;gl_FragColor.rgb=g;
        #include <colorspace_fragment>
      }`, { tA: T_(), tO: T_(), tB: T_(), uP: V2(), uA: { value: 1 }, uB: { value: .05 }, uM: { value: 0 }, uRo: { value: 1 } }, { toneMapped: true, defines: { AO: "" } });
    let utama = null, ao1 = null, ao2 = null, tingkatan = [], W = 0, H = 0;
    const rt = (w, h, x) => { const t = new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }, x || {})); return t; }, lepas = () => { if (!utama) return; if (utama.depthTexture) utama.depthTexture.dispose(); utama.dispose(); ao1.dispose(); ao2.dispose(); tingkatan.forEach(a => { a[0].dispose(); if (a[1]) a[1].dispose(); }); utama = null; };
    PS.ukur = (w, h) => { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === W && h === H && utama) return; W = w; H = h; lepas(); utama = rt(w, h, { depthBuffer: true, samples: 4 }); utama.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); ao1 = rt(w / 2, h / 2, { magFilter: T.LinearFilter }); ao2 = rt(w / 2, h / 2); tingkatan = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { tingkatan.push([rt(a, b), rt(a, b)]); a /= 2; b /= 2; } };
    const jalan = (m, t) => { layar.material = m; R.setRenderTarget(t); R.render(sc, kam); };
    PS.gambar = (adegan, K, malam, bayangSaja) => { if (!utama || !PS.tingkat) { R.setRenderTarget(null); R.render(adegan, K); return; } void bayangSaja; const ak = R.autoClear; R.setRenderTarget(utama); R.render(adegan, K); R.shadowMap.autoUpdate = R.shadowMap.autoUpdate; const sb = R.shadowMap.enabled; R.shadowMap.enabled = sb; R.autoClear = false; const pakaiAO = PS.tingkat > 1;
      if (pakaiAO) { const q = bAO.uniforms; q.tD.value = utama.depthTexture; q.uP.value.set(1 / W, 1 / H); q.uPi.value.copy(K.projectionMatrixInverse); q.uJ.value.set(.5 * K.projectionMatrix.elements[0], K.projectionMatrix.elements[5] / K.projectionMatrix.elements[0], 1.55, 0); jalan(bAO, ao1); bKabur.uniforms.tA.value = ao1.texture; bKabur.uniforms.uP.value.set(2 / W, 0); jalan(bKabur, ao2); bKabur.uniforms.tA.value = ao2.texture; bKabur.uniforms.uP.value.set(0, 2 / H); jalan(bKabur, ao1); }
      let sb2 = utama; tingkatan.forEach((a, i) => { bTurun.uniforms.tA.value = sb2.texture; bTurun.uniforms.uP.value.set(1 / sb2.width, 1 / sb2.height); bTurun.uniforms.uK.value = i ? 0 : .95 - .35 * malam; jalan(bTurun, a[0]); sb2 = a[0]; }); let n = tingkatan[tingkatan.length - 1][0]; for (let i = tingkatan.length - 2; i >= 0; i--) { bNaik.uniforms.tA.value = n.texture; bNaik.uniforms.tB.value = tingkatan[i][0].texture; bNaik.uniforms.uP.value.set(1 / n.width, 1 / n.height); bNaik.uniforms.uK.value = .82; jalan(bNaik, tingkatan[i][1]); n = tingkatan[i][1]; }
      const u = bAkhir.uniforms; if (("AO" in bAkhir.defines) !== pakaiAO) { if (pakaiAO) bAkhir.defines.AO = ""; else delete bAkhir.defines.AO; bAkhir.needsUpdate = true; } u.tA.value = utama.texture; u.tO.value = ao1.texture; u.tB.value = n.texture; u.uB.value = .07 + .1 * malam; u.uM.value = malam; u.uRo.value = PS.rona; u.uA.value = .92 - .2 * malam; jalan(bAkhir, null); R.autoClear = ak; };
    PS.buang = () => { lepas(); geo.dispose(); [bAO, bKabur, bTurun, bNaik, bAkhir].forEach(b => b.dispose()); };
    return PS;
  };
})();
