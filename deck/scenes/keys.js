// Scene 7 · 四把鑰匙：權限. A many-roomed building, first drawn as a blueprint (cyan lines on dark blue), that turns real
// over the scene. Four keys hang in front of it, each larger than the last: Connector, CLI, MCP, API key. Each key turns
// and more rooms light; with the last key nearly every room is open and the whole grade slides into amber warning.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, V } from './lib/kit.js';
import { C } from './lib/palette.js';

const S = byId('keys');
const NC = 9, NR = 5, CW = 3, CH = 3, X0 = -NC * CW / 2, NROOM = NC * NR;
const f2 = (x) => x.toFixed(2);

// room lit test shared by facade and ground reflection
const ROOMS = `
uniform sampler2D tRank; uniform float uLit,uFlick;
float roomOn(vec2 id){ if(id.x<0.||id.y<0.||id.x>${f2(NC - 1)}||id.y>${f2(NR - 1)}) return 0.; float r=texelFetch(tRank,ivec2(int(id.x),int(id.y)),0).r;
  float on=smoothstep(r,r+.012,uLit); float fl=step(.5,fract(sin((r*91.7+floor(uT*14.))*12.9898)*43758.5)); float young=smoothstep(r+.05,r+.012,uLit)*on; return on*(1.-young*fl*.85); }
`;

export const keys = {
  id: 'keys', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const look = { exposure: 1.0, bloom: 0.7, threshold: 0.95, contrast: 1.08, saturation: 1.0, vignette: 0.36, grain: 0.03, halation: 0.35, warm: 0, lift: [0.005, 0.012, 0.03] };
    const st = stage(ctx, { sky: 'night', fov: 34, look: { ...look } });
    const { scene, cam } = st;
    const L = lights(scene, { sky: '#5068b0', ground: '#0b0c12', sun: '#9db4ff', sunI: 0.75, hemiI: 0.26, dir: [0.85, 0.3, 0.42], fog: '#0b1a33', density: 0.012 });
    const U = L.U;
    const SK = st.sky.U; const skyNight = { z: SK.uZen.value.clone(), m: SK.uMid.value.clone(), h: SK.uHor.value.clone() };
    const BP = V('#0c2549'), BP2 = V('#081a36');

    // ---- room ranks: room 0 (near the first key) opens first, then a deterministic shuffle
    const R = rng(77); const ids = Array.from({ length: NROOM }, (_, i) => i);
    const first = 3 * NC + 1; const sk = ids.map((i) => (i % NC) + (i / NC | 0) * 0.6 + R() * 3.5);
    const rest = ids.filter((i) => i !== first).sort((a, b) => sk[a] - sk[b]); // spreads from the left
    const rank = new Array(NROOM); [first, ...rest].forEach((id, k) => { rank[id] = (k + 0.5) / NROOM * 0.96; });
    const rt = new THREE.DataTexture(new Float32Array(rank), NC, NR, THREE.RedFormat, THREE.FloatType); rt.needsUpdate = true;
    const bU = { ...U, uDrawY: { value: 0 }, tRank: { value: rt }, uLit: { value: 0 }, uFlick: { value: 0 }, uReal: { value: 0 }, uWarn: { value: 0 }, uLitC: { value: V('#ffd9a8', 1) }, uAmb: { value: V(C.PERMISSION, 1) } };

    // ---- the building: facade with interior-mapped rooms; blueprint ⇄ real
    const bw = NC * CW, bh = NR * CH + 0.6, bd = 12;
    const bgeo = new THREE.BoxGeometry(bw + 0.6, bh, bd); bgeo.translate(0, bh / 2, -bd / 2);
    const building = new THREE.Mesh(bgeo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: bU,
      vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW,vN,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW,vN,vO; out vec4 o; uniform float uReal,uWarn,uDrawY; uniform vec3 uLitC,uAmb; ${NOISE} ${LIT_GLSL} ${ROOMS}
        float ln(float d,float w){ float px=fwidth(d); return smoothstep(w+px,w,abs(d)); }
        void main(){ vec3 N=normalize(vN); vec3 Vd=normalize(vW-uCam); vec3 c; vec3 bp; float lineA=0.; float win=0., lit=0.;
          vec3 lc=mix(uLitC,uAmb*1.15,uWarn);
          float n=fbm(vW.xy*.6+vW.z*.3); vec3 conc=vec3(.32,.31,.3)*(.75+.45*n);
          if(N.z>.5){
            vec2 q=vec2((vW.x+${f2(-X0)})/${f2(CW)},(vW.y-.3)/${f2(CH)}); vec2 id=floor(q), f=fract(q);
            vec2 wa=vec2(.1,.2), wb=vec2(.9,.86); float inW=step(wa.x,f.x)*step(f.x,wb.x)*step(wa.y,f.y)*step(f.y,wb.y)*step(0.,q.y)*step(q.y,${f2(NR)})*step(0.,q.x)*step(q.x,${f2(NC)});
            win=inW; lit=roomOn(id);
            // interior mapping: a room box behind every window
            vec3 rc=vec3(0.);
            if(inW>.5){ vec3 r0=vec3(f.x,f.y,0.); vec3 d=normalize(vec3(Vd.x/${f2(CW)},Vd.y/${f2(CH)},Vd.z/1.4));
              float tx=d.x>0.?(1.-r0.x)/d.x:-r0.x/d.x; float ty=d.y>0.?(1.-r0.y)/d.y:-r0.y/d.y; float tz=-1./d.z; float t=min(tx,min(ty,tz)); vec3 h=r0+d*t;
              float h1=hash12(id*1.7+3.); vec3 wallC=mix(vec3(.75,.7,.62),vec3(.6,.66,.72),h1);
              float surf= t==tz?1.: t==ty? (d.y<0.?.45:.8) : .7;
              float lamp=exp(-pow(length(h.xz-vec2(.5,.5))*2.,2.))*step(.99,h.y);
              float fall=.55+.45*(1.-abs(h.x-.5)*1.4)*(1.-abs(h.z-.5))*smoothstep(0.,.9,h.y+.3);
              float desk= t==tz ? step(.2,h.x)*step(h.x,.62)*step(h.y,.32)*step(.24,h.y) : 0.;
              vec3 room=wallC*surf*fall*(1.-desk*.75); room+=vec3(1.)*lamp*3.;
              float h2=hash12(id*3.1+1.); float bl=step(.45,h2)*(.25+.45*hash12(id+7.)); float blind=step(1.-bl,f.y/(wb.y-wa.y)-wa.y/(wb.y-wa.y)+0.)*inW;
              vec3 tint=mix(vec3(1.),vec3(.8,.9,1.15),step(.7,hash12(id*5.3))*(1.-uWarn)); float var=.7+.6*hash12(id*2.3);
              rc=room*lc*tint*var*lit*2.2 + vec3(.005,.007,.012)*(1.-lit);
              float slat=.6+.4*smoothstep(.3,.5,abs(fract(f.y*40.)-.5)); rc=mix(rc,lc*tint*var*lit*vec3(.9,.85,.75)*slat*1.3+vec3(.02,.022,.03)*(1.-lit),blind);
              float fr=.04+.5*pow(1.-max(-Vd.z,0.),4.); rc+=mix(uSkyC*.08,vec3(.03,.04,.07),.5)*fr*(1.-lit*.6);
              float mull=ln(f.x-.5,.012); rc*=1.-mull*.85; }
            float sill=step(wb.y,f.y)*step(f.y,wb.y+.04)*step(wa.x,f.x)*step(f.x,wb.x);
            float spand=step(f.y,wa.y-.02)+step(wb.y+.06,f.y); float pil=smoothstep(.04,.03,min(f.x,1.-f.x));
            vec3 cr=shade(conc*(1.-sill*.2)*(1.-spand*.18)*(1.+pil*.25),N,vW);
            vec2 fd=max(wa-f,f-wb); float frame=(1.-inW)*step(max(fd.x,fd.y),.025);
            cr=mix(cr,shade(vec3(.035,.037,.04),N,vW)+uSkyC*.05,frame);
            // spill light on the concrete around a lit window
            vec2 dd=max(max(wa-f,f-wb),0.); float spill=exp(-length(dd)*9.)*(1.-inW); cr+=lc*conc*spill*lit*.9;
            cr+=lc*conc*.25*roomOn(id-vec2(0.,1.))*exp(-f.y*6.)*(1.-inW);
            c=mix(cr,rc,inW);
            // blueprint lines: cells, windows, mullions, slabs
            float L1=0.; if(q.y>=0.&&q.y<=${f2(NR)}&&q.x>=0.&&q.x<=${f2(NC)}){ L1=max(L1,ln(f.y,.006)*.7); vec2 e=min(abs(f-wa),abs(f-wb)); float inX=step(wa.x-.004,f.x)*step(f.x,wb.x+.004), inY=step(wa.y-.004,f.y)*step(f.y,wb.y+.004);
              L1=max(L1,ln(e.x,.006)*inY); L1=max(L1,ln(e.y,.006)*inX); L1=max(L1,ln(f.x-.5,.004)*inW*.6); L1=max(L1,ln(f.x,.003)*.25); }
            lineA=L1;
          } else {
            c=shade(conc*.8,N,vW);
          }
          // building silhouette edges
          vec3 hb=vec3(${f2((bw + 0.6) / 2)},${f2(bh / 2)},${f2(bd / 2)}); vec3 oo=vO-vec3(0.,${f2(bh / 2)},${f2(-bd / 2)}); vec3 ed=hb-abs(oo); float mn=min(ed.x,min(ed.y,ed.z)),mx=max(ed.x,max(ed.y,ed.z)); float mid=ed.x+ed.y+ed.z-mn-mx;
          lineA=max(lineA,ln(mid,.035));
          float hatch=ln(fract((vW.x+vW.y)*2.2)-.5,.04)*.18*(N.z>.5?step(.0,(vW.y-.3)/${f2(CH)})*(1.-win):1.)*step(fract((vW.y-.3)/${f2(CH)}),.2);
          lineA=max(lineA,hatch); lineA*=smoothstep(uDrawY,uDrawY-1.2,vW.y);
          bp=mix(${'vec3'}(.012,.04,.09),${'vec3'}(.016,.05,.11),n)+vec3(.12,.55,.75)*lineA*1.6;
          // lit rooms are real light even inside the blueprint
          float real=max(uReal,win*lit);
          c=mix(bp,c,real); c+=vec3(.12,.55,.75)*lineA*(1.-uReal)*.25*win*lit;
          o=vec4(fogit(c,vW),1.); }` }));
    scene.add(building);
    // neighbours for depth: plain dark blocks, blueprint outlines that fade with uReal
    const nU = { ...U, uReal: bU.uReal, uDrawY: bU.uDrawY, uSeed: { value: 0 } };
    const mkBlock = (w, h, d, x, z, seed) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); const u = { ...nU, uSeed: { value: seed }, uH: { value: new THREE.Vector3(w / 2, h / 2, d / 2) } };
      const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u,
        vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW,vN,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `${P3} in vec3 vW,vN,vO; out vec4 o; uniform float uReal,uSeed,uDrawY; uniform vec3 uH; ${NOISE} ${LIT_GLSL}
          void main(){ vec3 N=normalize(vN); vec3 oo=vO-vec3(0.,uH.y,0.); vec3 ed=uH-abs(oo); float mn=min(ed.x,min(ed.y,ed.z)),mx=max(ed.x,max(ed.y,ed.z)); float mid=ed.x+ed.y+ed.z-mn-mx; float px=fwidth(mid); float e=smoothstep(.05+px,.05,mid)*smoothstep(uDrawY*1.6,uDrawY*1.6-1.5,vW.y);
            vec2 q=vec2(N.z>.5||N.z<-.5?vW.x:vW.z,vW.y)/vec2(2.2,2.6); vec2 id=floor(q),f=fract(q); float w=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8)*step(.5,abs(N.x)+abs(N.z));
            float on=step(.93,hash12(id+uSeed)); vec3 al=vec3(.07,.075,.085)*(.7+.5*fbm(vW.xy*.4));
            vec3 c=shade(al,N,vW); c=mix(c,vec3(.006,.008,.014)+vec3(1.,.82,.6)*on*.6*smoothstep(.6,1.,uReal),w);
            vec3 bp=vec3(.012,.035,.08)+vec3(.12,.55,.75)*e*.8; o=vec4(fogit(mix(bp,c,uReal),vW),1.); }` }));
      m.position.set(x, 0, z); scene.add(m); return m; };
    mkBlock(14, 26, 12, -28, -16, 3); mkBlock(12, 20, 10, 26, -12, 7); mkBlock(18, 34, 14, 8, -40, 11); mkBlock(16, 22, 12, -14, -46, 13); mkBlock(10, 14, 10, 40, -30, 17);

    // ---- ground: blueprint grid ⇄ wet plaza that reflects the lit rooms
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: bU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform float uReal,uWarn,uDrawY; uniform vec3 uLitC,uAmb; ${NOISE} ${LIT_GLSL} ${ROOMS}
        float ln(float d,float w){ float px=fwidth(d); return smoothstep(w+px,w,abs(d)); }
        void main(){ vec2 p=vW.xz; float n=fbm(p*.25); float puddle=smoothstep(.45,.62,fbm(p*.12+3.));
          vec3 alb=vec3(.05,.05,.055)*(.7+.6*vnoise(p*6.))*(.8+.4*n);
          vec2 tl=abs(fract(p/1.5)-.5); alb*=1.-.3*smoothstep(.47,.5,max(tl.x,tl.y))*(1.-puddle);
          vec3 Nn=normalize(vec3((vnoise(p*4.)-.5)*.12*(1.-puddle),1.,(vnoise(p*4.+9.)-.5)*.12*(1.-puddle)+ (vnoise(vec2(p.x*.6,p.y*9.))-.5)*.05));
          vec3 c=shade(alb,Nn,vW)*.7; vec3 Vv=normalize(uCam-vW); vec3 Rr=reflect(-Vv,Nn);
          float fr=.04+.96*pow(1.-max(Vv.y,0.),5.); float gloss=mix(.35,1.,puddle);
          vec3 refl=mix(uFogC*1.4,uSkyC*.12,clamp(Rr.y*2.,0.,1.));
          if(Rr.z<0.&&vW.z>0.){ float t=-vW.z/Rr.z; vec3 H=vW+Rr*t; vec2 q=vec2((H.x+${f2(-X0)})/${f2(CW)},(H.y-.3)/${f2(CH)}); vec2 id=floor(q),f=fract(q);
            float inW=smoothstep(.0,.15,f.x)*smoothstep(1.,.85,f.x)*smoothstep(.1,.3,f.y)*smoothstep(1.,.8,f.y);
            float l=roomOn(id)*inW; refl=mix(refl,vec3(.03,.032,.04),step(0.,H.y)*step(H.y,${f2(bh)})*step(abs(H.x),${f2(bw / 2 + 0.3)}));
            refl+=mix(uLitC,uAmb*1.15,uWarn)*l*1.6; }
          c+=refl*fr*gloss*1.4;
          vec3 real=c;
          vec2 g1=abs(fract(p)-.5), g5=abs(fract(p/5.)-.5); float grid=max(smoothstep(.48,.5,max(g1.x,g1.y))*.25,smoothstep(.485,.5,max(g5.x,g5.y))*.7);
          float foot=max(ln(abs(vW.x)-${f2(bw / 2 + 0.3)},.04)*step(vW.z,.0)*step(-12.,vW.z),ln(vW.z,.04)*step(abs(vW.x),${f2(bw / 2 + 0.3)}));
          float dim=ln(vW.z-2.,.02)*step(abs(vW.x),${f2(bw / 2 + 0.3)})+ln(abs(vW.x)-${f2(bw / 2 + 0.3)},.02)*step(abs(vW.z-2.),.5);
          vec3 bp=mix(vec3(.012,.04,.09),vec3(.016,.05,.11),n)+vec3(.12,.55,.75)*(grid*.5+foot*1.4+dim*.6);
          c=mix(bp,real,uReal);
          o=vec4(fogit(c,vW),1.); }` }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);

    // ---- four keys hanging in front: brass, increasing size
    // brass: analytic studio reflections (no env map), amber glow when the key is in use
    const brass = () => { const u = { uGlow: { value: 0 }, uWarm: { value: 0 }, uAmb: { value: V(C.PERMISSION, 1) }, uFogC: U.uFogC, uFogD: U.uFogD };
      const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u,
        vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `${P3} in vec3 vW,vN; out vec4 o; uniform vec3 cameraPosition,uAmb,uFogC; uniform float uGlow,uWarm,uFogD;
          vec3 env(vec3 r){ float y=r.y; vec3 c=mix(vec3(.05,.05,.07),vec3(.25,.3,.45),smoothstep(-.2,.8,y)); c+=vec3(1.3,1.2,1.05)*exp(-pow((y-.25)*7.,2.))*.6;
            c+=vec3(3.,2.7,2.3)*smoothstep(.75,.95,dot(r,normalize(vec3(.4,.7,.6)))); c+=vec3(1.4,1.6,2.)*smoothstep(.8,.97,dot(r,normalize(vec3(-.7,.2,.6))));
            c+=uAmb*uWarm*1.5*exp(-pow((y+.05)*5.,2.))*step(r.z,0.); return c; }
          void main(){ vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N);
            vec3 F0=vec3(.95,.72,.38); float fr=pow(1.-max(dot(N,V),0.),5.); vec3 F=F0+(1.-F0)*fr;
            vec3 c=env(R)*F*.9; c+=uAmb*uGlow*(.5+1.5*fr)*1.6;
            float z=length(vW-cameraPosition); float f=1.-exp(-uFogD*uFogD*z*z); o=vec4(mix(c,uFogC,f),1.); }` });
      m.userData.u = u; return m; };
    const KEYS = [{ n: 'Connector', x: -7.0, s: 0.55 }, { n: 'CLI', x: -3.2, s: 0.75 }, { n: 'MCP', x: 1.3, s: 1.0 }, { n: 'API key', x: 6.6, s: 1.35 }];
    const KZ = 15, KY = 10.6;
    const keyObjs = KEYS.map((k, i) => {
      const g = new THREE.Group(); g.position.set(k.x, KY, KZ); scene.add(g);
      const m = brass();
      const body = new THREE.Group(); body.scale.setScalar(k.s); g.add(body);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.13, 16, 48), m); bow.position.y = -0.55; body.add(bow);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 20), m); collar.position.y = -1.2; body.add(collar);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 16), m); shaft.position.y = -2.3; body.add(shaft);
      const R2 = rng(11 + i); for (let j = 0; j < 3 + i; j++) { const h = 0.18 + R2() * 0.28; const tb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.34 + h), m); tb.position.set(0, -3.25 + j * 0.2 * (3 / (3 + i)) * 1.4, 0.17 + h / 2); body.add(tb); }
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), m); tip.position.y = -3.4; body.add(tip);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 14, 4), new THREE.MeshStandardMaterial({ color: V('#8c8f96'), roughness: 0.6 })); str.scale.y = 1 / k.s; str.position.y = 7 / k.s; body.add(str);
      const t = ctx.text(k.n, { size: 52, weight: 700, color: '#f4e2c4', align: 'left', valign: 'middle', shadow: 0, tracking: 0.02 }); const tg = t.in3D(0.01, { gain: 1.6 }); tg.position.set(0.85 * k.s + 0.25, -0.55 * k.s, 0.2); g.add(tg); const wp = new THREE.Vector3();
      const pl = new THREE.PointLight(V(C.PERMISSION), 0, 0, 2); pl.position.set(0, -1.8 * k.s, 1.2); g.add(pl);
      return { g, body, m, t, tg, wp, pl, k };
    });
    // a soft amber key light from the front so the brass reads even before it glows
    const keyLight = new THREE.PointLight(V('#ffe2c0'), 30, 0, 2); keyLight.position.set(-1, 9, 17); scene.add(keyLight);

    const dust = makeParticles({ count: 600, box: [40, 16, 20], center: [0, 7, 8], size: [0.02, 0.07], color: '#bcd4ff', color2: '#ffd7a0', intensity: 1.4, seed: 21, drift: [0.15, 0.05, 0], twinkle: 0.6 });
    scene.add(dust.mesh);

    // ---- camera
    const cut = rig(cam, [
      { p: [-5.4, 9.9, 21.5], t: [-8.6, 9.6, 9], fov: 30 },
      { p: [-3.4, 9.8, 25.5], t: [-5.6, 9.4, 7], fov: 34 },
      { p: [1.6, 5.6, 35], t: [0.4, 8.6, 0], fov: 44, ease: 3.2 },
    ], { drift: (s, P, T) => { P.x += Math.sin(s.t * 0.17) * 0.35; P.y += Math.sin(s.t * 0.13) * 0.15; const push = s.k(2, 4.5, 11, E.io2); P.z -= push * 2.2; P.y += push * 0.4; } });

    const sh = shell(ctx, st, 'keys');
    // key timings: [beat, start] of each turn
    const TURN = [[0, 3.4], [1, 1.6], [2, 1.0], [2, 4.8]];
    const litAt = (s) => {
      let v = 0.0; v = lerp(v, rank[first] + 0.02, s.k(0, 3.9, 4.5, E.io2));
      v = lerp(v, 6.5 / NROOM * 0.96, s.k(1, 2.0, 4.6, E.io2));
      v = lerp(v, 17.5 / NROOM * 0.96, s.k(2, 1.4, 3.6, E.io2));
      v = lerp(v, 0.94, s.k(2, 5.2, 8.6, E.io2));
      return v;
    };
    const cA = V(C.PERMISSION);

    return {
      update(s) {
        const t = s.t; U.uT.value = t; dust.U.uT.value = t;
        bU.uLit.value = litAt(s);
        const real = lerp(lerp(lerp(0.0, 0.22, s.k(0, 1, 6, E.io2)), 0.55, s.k(1, 0, 6, E.io2)), 1.0, s.k(2, 0, 7, E.io2));
        bU.uReal.value = real; bU.uDrawY.value = lerp(-1, 40, s.k(0, 0.0, 3.6, E.io2));
        const warn = s.k(2, 5.0, 9.5, E.io2); bU.uWarn.value = warn;
        // sky: blueprint navy → real night → amber-tinged night
        SK.uZen.value.copy(skyNight.z).lerp(BP2, 1 - real); SK.uMid.value.copy(skyNight.m).lerp(BP, 1 - real); SK.uHor.value.copy(skyNight.h).lerp(BP, 1 - real);
        SK.uHor.value.lerp(V('#4a2a10'), warn * 0.7); SK.uMid.value.lerp(V('#1e120c'), warn * 0.5); SK.uStars.value = real * (1 - warn * 0.7);
        L.fog.color.copy(V('#0b1a33')).lerp(V('#2a1606'), warn); L.U.uFogD.value = L.fog.density = lerp(0.012, 0.016, warn);
        // grade: warm, bloom, slightly ominous
        st.look.bloom = lerp(0.7, 1.25, warn); st.look.threshold = lerp(0.95, 0.75, warn); st.look.warm = lerp(0, 0.75, warn); st.look.vignette = lerp(0.36, 0.52, warn);
        st.look.contrast = lerp(1.08, 1.16, warn); st.look.saturation = lerp(1.0, 1.12, warn); st.look.halation = lerp(0.35, 0.8, warn); st.look.exposure = lerp(1.0, 1.06, warn);
        st.look.lift = [lerp(0.005, 0.02, warn), lerp(0.012, 0.01, warn), lerp(0.03, 0.0, warn)];
        // keys: sway, turn, glow
        keyObjs.forEach((K, i) => {
          const [b, a] = TURN[i]; const turn = s.k(b, a, a + 1.3, E.io3); const on = s.k(b, a + 0.5, a + 1.4, E.out2);
          K.g.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.025; K.body.rotation.y = 0.35 + turn * Math.PI * 0.5 + Math.sin(t * 0.4 + i) * 0.05;
          const glowK = on * (i === 3 ? 1.6 : 1.0) * (0.85 + 0.15 * Math.sin(t * 3 + i));
          K.m.userData.u.uGlow.value = glowK * 0.5; K.m.userData.u.uWarm.value = bU.uLit.value; K.pl.intensity = glowK * 6 * K.k.s;
          K.t.show(Math.max(s.k(0, 3.0 + i * 0.25, 4.0 + i * 0.25) , 0), { style: 'fade' });
          K.t.alpha = 0.55 + 0.45 * on;
        });
        cut(s); U.uCam.value.copy(cam.position);
        keyObjs.forEach((K) => { const d = K.g.position.distanceTo(cam.position); K.tg.scale.setScalar(d * 0.00042); K.tg.position.x = 0.85 * K.k.s + 0.12 + d * 0.006; });
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
