// Scene 4 · 貨車：context window. A flatbed truck runs a dusk highway; its bed (the context window) fills with
// crates of tokens, nears the limit, then compaction dissolves most of the load; a roadside warehouse keeps the files.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { blendSky, makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, std, glow, V } from './lib/kit.js';
import { C } from './lib/palette.js';

const S = byId('truck');
const SPEED = 16, LANE = 2.6;

export const truck = {
  id: 'truck', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: 'golden', fov: 34, look: { exposure: 1.05, bloom: 0.75, threshold: 0.95, contrast: 1.14, saturation: 0.96, vignette: 0.42, grain: 0.035, halation: 0.45, warm: 0.25, lift: [0.01, 0.012, 0.03] } });
    blendSky(st.sky.U, 'golden', 'predawn', 0.38);
    const { scene, cam } = st;
    const L = lights(scene, { sky: '#6f6fb8', ground: '#2b1d1a', sun: '#ffb27a', sunI: 2.4, hemiI: 0.22, dir: [0.35, 0.12, -0.93], fog: '#7a5a63', density: 0.011 });
    const U = L.U;

    // ---- road + fields (one big plane each); the road scrolls, the truck stays
    const roadU = { ...U, uOff: { value: 0 } };
    const road = new THREE.Mesh(new THREE.PlaneGeometry(26, 1600, 1, 1), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: roadU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform float uOff; ${NOISE} ${LIT_GLSL}
        void main(){ vec2 p=vec2(vW.x,vW.z+uOff); float n=fbm(p*vec2(1.3,.35))*.5+vnoise(p*9.)*.25;
          vec3 alb=vec3(.045,.045,.05)*(.75+n); float ax=abs(vW.x);
          float edge=smoothstep(.12,.0,abs(ax-11.2)); float dash=smoothstep(.1,.0,abs(ax-${(LANE * 2).toFixed(2)}))*step(.55,fract(p.y/9.)); float mid=smoothstep(.1,.0,abs(vW.x))*step(.5,fract(p.y/9.));
          alb=mix(alb,vec3(.75,.72,.62),max(edge,dash)*.85); alb=mix(alb,vec3(.8,.55,.12),mid*.9); alb*=1.-smoothstep(11.,13.,ax)*.6;
          vec3 N=vec3(0.,1.,0.); vec3 c=shade(alb,N,vW);
          vec3 V=normalize(uCam-vW); vec3 R=reflect(-V,N); float sp=pow(max(dot(R,uSunDir),0.),18.)*(.4+.6*n); c+=uSunC*sp*.35*smoothstep(13.,10.,ax);
          o=vec4(fogit(c,vW),1.); }` }));
    road.rotation.x = -Math.PI / 2; road.position.z = -600; scene.add(road);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: roadU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform float uOff; ${NOISE} ${LIT_GLSL}
        void main(){ vec2 p=vec2(vW.x,vW.z+uOff); float n=fbm(p*.04); float rows=.5+.5*sin(p.x*.9+n*4.);
          vec3 alb=mix(vec3(.05,.045,.025),vec3(.11,.085,.04),n)*(.8+.3*rows); o=vec4(fogit(shade(alb,vec3(0.,1.,0.),vW),vW),1.); }` }));
    field.rotation.x = -Math.PI / 2; field.position.y = -0.04; scene.add(field);

    // ---- far hills: a silhouette band on the horizon ahead and to the sides (atmospheric depth)
    const hillM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec2 vUv; out vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec2 vUv; in vec3 vW; out vec4 o; ${NOISE} ${LIT_GLSL}
        void main(){ float h=.25+.55*fbm(vec2(vUv.x*7.,1.3))+.12*vnoise(vec2(vUv.x*40.,.5)); if(vUv.y>h) discard;
          vec3 c=mix(vec3(.05,.04,.07),vec3(.12,.08,.1),vUv.y/h); float lights=step(.985,hash12(floor(vec2(vUv.x*900.,vUv.y*60.))))*step(vUv.y,h*.5);
          c+=vec3(1.,.7,.4)*lights*3.; o=vec4(mix(c,uFogC,.55),1.); }` });
    for (const [x, z, ry, w] of [[0, -1500, 0, 4200], [-1500, -300, Math.PI / 2, 3000], [1500, -300, -Math.PI / 2, 3000]]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(w, 150), hillM); h.position.set(x, 62, z); h.rotation.y = ry; h.renderOrder = -50; scene.add(h); }

    // ---- streetlights + far city glow: instanced, scrolling with the road
    const NL = 26, PER = 36, SPAN = NL * PER;
    const lampGeo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); lampGeo.index = q.index; lampGeo.setAttribute('position', q.getAttribute('position'));
    const lampA = new Float32Array(NL * 2 * 4); for (let i = 0; i < NL; i++) for (let k = 0; k < 2; k++) lampA.set([k ? 12.5 : -12.5, 9.2, -i * PER + (k ? PER / 2 : 0), k], (i * 2 + k) * 4);
    lampGeo.setAttribute('iP', new THREE.InstancedBufferAttribute(lampA, 4)); lampGeo.instanceCount = NL * 2;
    const lampU = { ...U, uOff: roadU.uOff, uSpan: { value: SPAN }, uOn: { value: 1 } };
    const lamps = new THREE.Mesh(lampGeo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: lampU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${P3} in vec3 position; in vec4 iP; uniform mat4 projectionMatrix,viewMatrix; uniform float uOff,uSpan; out vec2 vQ; out float vD;
        void main(){ vec3 p=iP.xyz; p.z=mod(p.z+uOff+60.,uSpan)-uSpan+60.; vec4 mv=viewMatrix*vec4(p,1.); vD=-mv.z; mv.xy+=position.xy*(1.6+vD*.012); vQ=position.xy*2.; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${P3} in vec2 vQ; in float vD; out vec4 o; uniform float uOn; void main(){ float r=length(vQ); float a=exp(-r*r*9.)*1.+exp(-r*r*2.2)*.18; a*=smoothstep(1.,.7,r); float far=exp(-vD*.004); o=vec4(vec3(1.,.72,.42)*a*9.*uOn*(.35+.65*far),1.); }` }));
    lamps.frustumCulled = false; lamps.renderOrder = 6; scene.add(lamps);
    const poleGeo = new THREE.InstancedBufferGeometry(); const pg = new THREE.CylinderGeometry(0.12, 0.16, 9.4, 6); pg.translate(0, 4.7, 0);
    poleGeo.index = pg.index; poleGeo.setAttribute('position', pg.getAttribute('position')); poleGeo.setAttribute('normal', pg.getAttribute('normal'));
    poleGeo.setAttribute('iP', new THREE.InstancedBufferAttribute(lampA, 4)); poleGeo.instanceCount = NL * 2;
    const poles = new THREE.Mesh(poleGeo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: lampU,
      vertexShader: `${P3} in vec3 position,normal; in vec4 iP; uniform mat4 projectionMatrix,viewMatrix; uniform float uOff,uSpan; out vec3 vW,vN;
        void main(){ vec3 b=iP.xyz; b.y=0.; b.z=mod(b.z+uOff+60.,uSpan)-uSpan+60.; vec3 p=position; if(p.y>9.){ p.x+=-sign(b.x)*1.1; } vW=b+p; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `${P3} in vec3 vW,vN; out vec4 o; ${LIT_GLSL} void main(){ o=vec4(fogit(shade(vec3(.08,.08,.09),normalize(vN),vW),vW),1.); }` }));
    poles.frustumCulled = false; scene.add(poles);

    // ---- the truck: cab, chassis, wheels, flatbed with rails (local z: front is -z)
    const T = new THREE.Group(); scene.add(T); T.position.set(-LANE, 0, 0);
    const paint = std('#c8401f', { roughness: 0.35, metalness: 0.3 }), dark = std('#141518', { roughness: 0.8 }), steel = std('#6d7178', { roughness: 0.4, metalness: 0.8 }), glass = std('#0d1420', { roughness: 0.08, metalness: 0.9 });
    const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); T.add(o); return o; };
    box(2.7, 2.5, 2.6, paint, 0, 2.35, -6.2); box(2.72, 1.0, 2.0, glass, 0, 3.05, -6.55).scale.set(1, 1, 1); box(2.74, 0.25, 2.62, paint, 0, 3.65, -6.2);
    box(2.6, 0.5, 0.15, steel, 0, 1.15, -7.55); box(1.0, 0.25, 1.4, dark, 0, 3.9, -6.0);
    box(1.2, 0.5, 14, dark, 0, 0.95, 0); box(2.8, 0.22, 11.8, steel, 0, 1.38, 0.6);
    for (const x of [-1.4, 1.4]) box(0.08, 1.15, 11.8, steel, x, 2.0, 0.6); box(2.8, 1.15, 0.08, steel, 0, 2.0, 6.5); box(2.8, 2.9, 0.1, steel, 0, 2.95, -5.3);
    const wheels = []; const wg = new THREE.CylinderGeometry(0.62, 0.62, 0.5, 20); wg.rotateZ(Math.PI / 2);
    for (const z of [-6.0, 3.2, 4.6]) for (const x of [-1.25, 1.25]) { const w = new THREE.Mesh(wg, dark); w.position.set(x, 0.62, z); T.add(w); wheels.push(w); }
    const hl = []; for (const x of [-0.95, 0.95]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), glow('#fff1d6', 30)); o.position.set(x, 1.45, -7.58); T.add(o); hl.push(o); }
    const tl = []; for (const x of [-1.25, 1.25]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.18, 0.05), glow('#ff3b2a', 14)); o.position.set(x, 1.15, 6.6); T.add(o); tl.push(o); }
    // soft contact shadow under the truck
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 17), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vUv; out vec4 o; void main(){ vec2 d=(vUv-.5)*2.; float a=smoothstep(1.,.2,length(d*vec2(1.,.92))); o=vec4(vec3(1.-.75*a),1.); }` }));
    blob.rotation.x = -Math.PI / 2; blob.position.set(0, 0.03, -0.6); T.add(blob);
    // ---- crates: the context window's load. 6 × 4 × 5 = 120 crates; rank = fill order, die = compaction order
    const NX = 3, NZ = 8, NY = 5, N = NX * NZ * NY, CS = 0.86;
    const cg = new THREE.BoxGeometry(1, 1, 1); const geo = new THREE.InstancedBufferGeometry();
    geo.index = cg.index; for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, cg.getAttribute(k));
    const R = rng(41); const ia = new Float32Array(N * 12); const order = [];
    for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) order.push([x, y, z]);
    const die = Array.from({ length: N }, (_, i) => i).sort(() => R() - 0.5); const dieRank = new Array(N); die.forEach((v, i) => { dieRank[v] = i; });
    const KEEP = 0.8; let sv = 0;
    order.forEach(([x, y, z], i) => { const dr = (dieRank[i] + 0.5) / N, keep = dr >= KEEP; let q = [0, 0, 0, 0]; if (keep) { const j = sv++; q = [((j % 3) - 1) * CS, 1.5 + CS * 0.5, -4.6 + Math.floor(j / 3) * CS * 1.02 + 0.7, 1]; }
      ia.set([(x - 1) * CS, 1.5 + CS * 0.5 + y * CS, -4.6 + z * CS * 1.02 + 0.7, CS * 0.94, (i + 0.5) / N, dr, R(), R(), ...q], i * 12); });
    const ib = new THREE.InstancedInterleavedBuffer(ia, 12, 1); geo.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 4, 0)); geo.setAttribute('iR', new THREE.InterleavedBufferAttribute(ib, 4, 4)); geo.setAttribute('iQ', new THREE.InterleavedBufferAttribute(ib, 4, 8));
    geo.instanceCount = N; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const cU = { ...U, uFill: { value: 0 }, uKill: { value: 0 }, uPack: { value: 0 }, uShake: { value: 0 }, uWarn: { value: 0 }, uModel: { value: V(C.MODEL, 6) }, uM: { value: new THREE.Matrix4() } };
    const crates = new THREE.Mesh(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: cU,
      vertexShader: `${P3} in vec3 position,normal; in vec2 uv; in vec4 iP,iR,iQ; uniform mat4 projectionMatrix,viewMatrix,uM; uniform float uFill,uKill,uShake,uT,uPack; out vec3 vW,vN,vL; out vec2 vUv; out vec4 vR; out float vDie;
        void main(){ float f=clamp((uFill-iR.x)*30.,0.,1.); float drop=(1.-f)*(1.-f)*1.4; vec3 p=position*iP.w*mix(.2,1.,smoothstep(0.,.25,f));
          float sh=uShake*(sin(uT*31.+iR.z*20.)*.04); p.x+=sh; p.y+=abs(sh)*.6;
          vec3 base=mix(iP.xyz,iQ.xyz,iQ.w*uPack); vec3 w=base+p+vec3(0.,drop,0.); if(f<=0.) w=vec3(0.,-50.,0.);
          vec4 ww=uM*vec4(w,1.); vW=ww.xyz; vN=mat3(uM)*normal; vL=position; vUv=uv; vR=iR; vDie=iR.y<.8?clamp((uKill*.95-iR.y)/.15,0.,1.):0.; if(vDie>=1.) w=vec3(0.,-50.,0.); gl_Position=projectionMatrix*viewMatrix*ww; }`,
      fragmentShader: `${P3} in vec3 vW,vN,vL; in vec2 vUv; in vec4 vR; in float vDie; out vec4 o; uniform vec3 uModel; uniform float uWarn; ${NOISE} ${LIT_GLSL}
        void main(){ float n=vnoise(vL*7.+vR.z*30.); float th=vDie*1.15; float cut=n-1.+th; if(th>0.&&cut>0.) discard;
          vec2 e=min(vUv,1.-vUv); float frame=1.-smoothstep(.04,.09,min(e.x,e.y)); float slat=smoothstep(.45,.5,abs(fract(vUv.y*3.)-.5));
          vec3 alb=mix(vec3(.42,.3,.17),vec3(.55,.4,.22),vR.w)*(.8+.35*vnoise(vUv*vec2(2.,24.)+vR.z*9.)); alb*=1.-.35*max(frame,slat*.6);
          vec3 c=shade(alb,normalize(vN),vW); c+=uModel*frame*.012*(1.+uWarn*3.);
          c+=vec3(1.,.35,.12)*uWarn*.18*frame;
          if(th>0.) c+=uModel*smoothstep(-.15,0.,cut)*3.5;
          o=vec4(fogit(c,vW),1.); }` }));
    crates.frustumCulled = false; scene.add(crates);
    // embers from the dissolve, blowing back off the bed
    const emb = makeParticles({ count: 900, box: [5, 7, 26], center: [-LANE, 5, 6], size: [0.05, 0.16], color: C.MODEL, color2: '#e8fbff', intensity: 7, seed: 9, drift: [0.4, 1.5, 16], twinkle: 1 });
    scene.add(emb.mesh);

    // ---- roadside warehouse (beat 4): files kept outside the truck
    const W = new THREE.Group(); scene.add(W);
    const wm = std('#3a3d48', { roughness: 0.85 }), roof = std('#22242c', { roughness: 0.7 });
    const wb = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 10), wm); wb.position.set(0, 3.5, 0); W.add(wb);
    const wr = new THREE.Mesh(new THREE.BoxGeometry(15, 0.5, 11), roof); wr.position.set(0, 7.2, 0); W.add(wr);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.8), glow(C.HUMAN, 2.4)); door.position.set(7.02, 2.4, 0); door.rotation.y = Math.PI / 2; W.add(door);
    const files = []; for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: V(C.HUMAN, 3), fog: false })); f.position.set(8.4, 0.46 + (i > 2 ? 0.92 : 0), -1.4 + (i % 3) * 1.0); W.add(f); files.push(f); }
    const sign = ctx.text('倉庫：檔案', { size: 84, weight: 700, color: C.HUMAN, align: 'center', valign: 'middle', shadow: 0 }); const sg = sign.in3D(0.012, { gain: 3 }); sg.position.set(7.1, 6.0, 0); sg.rotation.y = Math.PI / 2; W.add(sg);
    W.position.set(-20, 0, -400);

    // ---- camera
    const cut = rig(cam, [
      { p: [19.8, 1.9, -33.6], t: [-LANE, 2.2, -2], fov: 24 },
      { p: [14.4, 7.7, 13.1], t: [-LANE, 2.6, -1], fov: 26 },
      { p: [9.8, 17.5, 17.5], t: [-LANE, 2.4, 0.5], fov: 30 },
      { p: [24.8, 6.3, 34.2], t: [-10, 3, -14], fov: 32, ease: 3 },
    ], { drift: (s, P, Tg) => { P.x += Math.sin(s.t * 0.21) * 0.6; P.y += Math.sin(s.t * 0.17) * 0.25; P.z -= Math.min(s.t, 40) * 0.05; const sh = cU.uShake.value; P.x += Math.sin(s.t * 23) * 0.04 * sh; P.y += Math.sin(s.t * 29) * 0.04 * sh; } });

    // ---- overlay: capacity gauge (top right) + compaction readout
    const ov = st.ov, gx = 1400, gy = 150;
    const gLab = ov.add(ctx.text('車斗容量 · context window', { x: gx, y: gy, size: 24, weight: 500, color: '#d9dbe3', tracking: 0.06, order: 16 }));
    const gBack = ov.add(new ctx.Panel({ x: gx, y: gy + 44, w: 400, h: 10, r: 5, color: '#ffffff', fill: 0.14, order: 16 }));
    const gBar = ov.add(new ctx.Panel({ x: gx, y: gy + 44, w: 0, h: 10, r: 5, color: C.MODEL, glow: 0.6, glowR: 10, order: 17 }).hdr(1.4));
    const gNum = ov.add(ctx.text('0', { x: gx, y: gy + 74, size: 64, weight: 700, font: 'mono', color: '#ffffff', order: 16 }));
    const gUnit = ov.add(ctx.text('萬 token', { x: gx + 260, y: gy + 108, size: 30, weight: 500, color: '#c3c6d0', order: 16 }));
    const gNote = ov.add(ctx.text('100 萬 token ≈ 50 萬個中文字', { x: gx, y: gy + 170, size: 24, weight: 400, color: '#c3c6d0', order: 16 }));
    const lost = ov.add(ctx.text('−79 萬：你不知道丟了哪幾箱', { x: gx, y: gy + 214, size: 30, weight: 700, color: '#ff9b7a', order: 16 }));
    const sh = shell(ctx, st, 'truck');
    const cap = 1_000_000;

    return {
      update(s) {
        const t = s.t; U.uT.value = t; roadU.uOff.value = t * SPEED;
        // fill: b0 0→.45, b1 →.99 ; kill: b2 2→7.5s → .8 ; b3 holds
        const fill = lerp(lerp(0.02, 0.45, s.k(0, 0.5, 5.5, E.io2)), 1.04, s.k(1, 0.2, 4.5, E.io2));
        const kill = s.k(2, 2.2, 7.5, E.io2);
        cU.uFill.value = fill; cU.uKill.value = kill; cU.uPack.value = s.k(2, 7.6, 9.6, E.io3); cU.uT.value = t;
        const warn = s.k(1, 2.5, 4.5) * (1 - s.k(2, 2, 4)); cU.uWarn.value = warn * (0.7 + 0.3 * Math.sin(t * 6)); cU.uShake.value = warn;
        const dis = s.k(2, 2.2, 7.5, E.lin); emb.U.uT.value = t; emb.U.uA.value = Math.sin(Math.PI * Math.min(1, dis * 1.05)) * 1.2;
        for (const w of wheels) w.rotation.x = -t * SPEED / 0.62;
        T.position.y = Math.sin(t * 7.1) * 0.015 + Math.sin(t * 3.3) * 0.01;
        cU.uM.value.copy(T.matrixWorld.compose(T.position, T.quaternion, T.scale));
        // warehouse arrives in beat 4
        const wa = s.at(3); W.visible = s.p[3] > 0; W.position.z = -95 + wa * SPEED; W.position.x = -24;
        files.forEach((f, i) => { f.material.color.copy(V(C.HUMAN, 2 + 2.5 * Math.max(0, Math.sin(t * 2 + i)))); });
        sign.show(s.k(3, 1, 2.2), { style: 'fade' });
        cut(s); U.uCam.value.copy(cam.position);
        // gauge: tokens shown follow fill until compaction, then drop 99 → 20 萬
        const tok = kill > 0 ? lerp(990000, 200000, kill) : Math.min(990000, fill / 1.0 * 990000);
        const ga = s.k(0, 3.4, 4.4) * (1 - clamp(s.exit * 2));
        const frac = tok / cap;
        gBar.set(gx, gy + 44, 400 * frac, 10).alpha(ga).color(frac > 0.9 ? '#ff7a4d' : C.MODEL);
        gBack.alpha(ga); gNum.set(String(Math.round(tok / 10000))); gNum.alpha = ga; gNum.show(ga > 0 ? 1 : 0, { style: 'fade' });
        gUnit.style({ x: gx + gNum.width + 14 }); gUnit.alpha = ga; gUnit.show(ga > 0 ? 1 : 0, { style: 'fade' });
        gLab.alpha = ga; gLab.show(ga > 0 ? 1 : 0, { style: 'fade' });
        gNote.alpha = ga * (1 - s.k(1, 0, 1)); gNote.show(gNote.alpha > 0 ? 1 : 0, { style: 'fade' });
        const la = s.k(2, 6, 7.2) * (1 - s.k(3, 0, 1)) * (1 - clamp(s.exit * 2)); lost.alpha = la; lost.show(la > 0 ? 1 : 0, { style: 'fade' });
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
