// Scene 3 · 它沒有記憶. A wooden desk at night under a warm lamp. The conversation is a stack of paper:
// every round the whole stack is lifted and re-laid sheet by sheet from page one while a cyan reading light sweeps
// each page; the stack grows; in the hero beat it is swept away and only the project-notes pages stay on the desk.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { C } from './lib/palette.js';
import { room, surf, contact, beam, motes, V } from './lib/desk-kit.js';

const S = byId('stateless');
const TH = 0.003, PW = 0.21, PL = 0.297, DY = 0.75, SX = 0.06, SZ = 0.05, N = 26;
const kindOf = (i) => (i < 2 ? 0 : (i - 2) % 4 === 0 ? 1 : 2); // 0 project notes, 1 your question, 2 its answer
// one round: a question sheet arrives, the whole stack lifts and is re-laid from page one (each page scanned), 3 answer pages land
const ROUNDS = [
  { b: 0, t0: 2.2, n0: 10, qD: 0.4, lD: 0.3, stag: 0.11, dd: 0.35, aStag: 0.15, aD: 0.35, no: 3 },
  { b: 1, t0: 0.2, n0: 14, qD: 0.3, lD: 0.2, stag: 0.045, dd: 0.3, aStag: 0.12, aD: 0.3, no: 4 },
  { b: 1, t0: 2.2, n0: 18, qD: 0.25, lD: 0.15, stag: 0.04, dd: 0.3, aStag: 0.1, aD: 0.28, no: 5 },
  { b: 1, t0: 4.15, n0: 22, qD: 0.25, lD: 0.15, stag: 0.03, dd: 0.28, aStag: 0.08, aD: 0.25, no: 6 },
];

export const stateless = {
  id: 'stateless', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 32, near: 0.02, far: 60, look: { exposure: 1.05, bloom: 0.55, threshold: 0.85, knee: 0.5, contrast: 1.1, saturation: 0.95, vignette: 0.5, grain: 0.045, halation: 0.55, warm: 0.35, lift: [0.012, 0.012, 0.022] } });
    const { scene, cam } = st;
    const R = room({ sky: '#2a3550', gnd: '#120b08', ambI: 0.05, fog: '#05060a', density: 0.16 });
    const U = R.U;
    const HUM = V(C.HUMAN), MOD = V(C.MODEL);

    // ---- lamp geometry (architect lamp, head aimed at the reading spot)
    const BULB = new THREE.Vector3(-0.26, 1.2, -0.1), AIM = new THREE.Vector3(SX + 0.02, DY, SZ + 0.02);
    const LDIR = AIM.clone().sub(BULB).normalize();
    R.light(0, { p: BULB.toArray(), d: LDIR.toArray(), color: '#ffc58a', I: 0.62, outer: 46, inner: 18, soft: 0.004 });
    R.light(2, { p: [-1.15, 1.55, -0.55], d: [0.75, -0.45, 0.45], color: '#5f7fd0', I: 0.12, outer: 70, inner: 20, soft: 0.2 });
    R.light(3, { p: [-0.32, 1.32, -0.2], color: '#ffb070', I: 0.012, soft: 0.002 }); // spill on the shade's back
    R.light(5, { p: [SX, DY + 0.3, SZ + 0.15], color: '#ff9a55', I: 0.05, soft: 0.25 }); // warm bounce off the lit desk

    // ---- room: floor, back wall with a night window, side wall
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), surf(R, { rough: 0.55, frag: `vec2 q=P.xz*vec2(1.,7.); float pl=floor(q.y); float g=fbm(vec2(P.x*4.+pl*7.3,q.y*2.)); alb=vec3(.05,.03,.02)*(.7+.6*g); alb*=1.-.5*smoothstep(.06,.0,abs(fract(q.y)-.5)-.47);` }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), surf(R, { rough: 0.92, frag: `float g=fbm(P.xy*5.)*.6+fbm(P.xy*31.)*.4; alb=vec3(.16,.14,.12)*(.75+.4*g);` }));
    wall.position.set(0, 2, -0.62); scene.add(wall);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), surf(R, { color: '#000000', rough: 0.1, frag: `vec2 u=vUv; vec3 sky=mix(vec3(.004,.007,.02),vec3(.02,.035,.09),u.y);
        vec2 g=floor(u*vec2(70.,60.)); float h=hash12(g); vec2 f=fract(u*vec2(70.,60.))-.5; float dot1=smoothstep(.5,.1,length(f*vec2(1.,1.4))); float city=step(.988,h)*step(u.y,.3+.12*hash12(vec2(floor(u.x*9.),0.)))*(.3+h)*dot1; vec3 lights=mix(vec3(1.,.7,.4),vec3(.7,.8,1.),hash12(g+3.))*city*.45; lights+=vec3(.25,.12,.06)*smoothstep(.45,0.,u.y)*.15;
        float frame=step(abs(u.x-.5),.012)+step(abs(u.y-.55),.01); em=(sky+lights)*(1.-clamp(frame,0.,1.))*1.6; alb=vec3(.02)*frame;` }));
    win.position.set(-1.3, 1.42, -0.615); scene.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.06), surf(R, { color: '#2a2622', rough: 0.7 })); sill.position.set(-1.3, 0.93, -0.6); scene.add(sill);
    // bookshelf silhouette at right back
    const shelf = new THREE.Group(); scene.add(shelf); shelf.position.set(1.15, 0, -0.5);
    const wood2 = surf(R, { color: '#2a1a10', rough: 0.6 });
    for (const y of [0.9, 1.3, 1.7]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.025, 0.25), wood2); b.position.set(0, y, 0); shelf.add(b); }
    const bookM = surf(R, { rough: 0.7, frag: `float h=hash12(floor(vec2(P.x*55.,P.y*3.))); alb=mix(vec3(.12,.05,.04),vec3(.05,.08,.1),h)*(.6+.8*hash12(floor(vec2(P.x*55.,1.))));` });
    const Rb = rng(7);
    for (const y of [0.9, 1.3]) { let x = -0.32; while (x < 0.3) { const w = 0.02 + Rb() * 0.025, h = 0.2 + Rb() * 0.12; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), bookM); b.position.set(x + w / 2, y + 0.0125 + h / 2, 0); b.rotation.z = Rb() < 0.08 ? 0.15 : 0; shelf.add(b); x += w + 0.002; } }

    // ---- desk: walnut top + legs
    const woodM = surf(R, { rough: 0.4, frag: `float g=fbm(vec2(P.x*2.5,P.z*38.)); float ring=sin(P.z*120.+g*9.+P.x*3.)*.5+.5; alb=mix(vec3(.11,.05,.022),vec3(.25,.12,.05),ring*.55+g*.45);
        rough=.32+.25*fbm(P.xz*vec2(3.,50.)); alb*=.85+.3*vnoise(P.xz*vec2(1.,80.));` });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.85), woodM); top.position.set(0, DY - 0.02, -0.03); scene.add(top);
    for (const x of [-0.8, 0.8]) for (const z of [-0.42, 0.35]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, DY - 0.04, 0.05), woodM); l.position.set(x, (DY - 0.04) / 2, z); scene.add(l); }

    // ---- lamp: weighted base, two-segment arm, conical shade with a hot bulb
    const lampM = surf(R, { color: '#1c2a24', rough: 0.35, metal: 0.6 }), brass = surf(R, { color: '#b08a4a', rough: 0.3, metal: 1 });
    const L = new THREE.Group(); scene.add(L);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.025, 40), lampM); base.position.set(-0.5, DY + 0.0125, -0.3); L.add(base);
    const seg = (a, b, r, m) => { const d = b.clone().sub(a); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); L.add(c); return c; };
    const j0 = new THREE.Vector3(-0.5, DY + 0.025, -0.3), j1 = new THREE.Vector3(-0.47, 1.12, -0.33), j2 = BULB.clone().addScaledVector(LDIR, -0.12);
    seg(j0, j1, 0.007, brass); seg(j1, j2, 0.007, brass);
    for (const j of [j1, j2]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 8), lampM); k.position.copy(j); L.add(k); }
    const shadeG = new THREE.CylinderGeometry(0.03, 0.085, 0.13, 40, 1, true); shadeG.translate(0, -0.065, 0);
    const shade = new THREE.Mesh(shadeG, surf(R, { color: '#1f3a2e', rough: 0.3, metal: 0.5, side: THREE.DoubleSide, frag: `if(!gl_FrontFacing){ alb=vec3(.9,.85,.75); metal=0.; em=vec3(1.,.72,.42)*1.4*(1.-smoothstep(-.13,0.,vL.y)*.6); }` }));
    shade.position.copy(BULB).addScaledVector(LDIR, -0.09); shade.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), LDIR); L.add(shade);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), shade.material); cap.position.copy(shade.position); cap.quaternion.copy(shade.quaternion); L.add(cap);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 12), new THREE.MeshBasicMaterial({ color: V('#ffd9a8', 40), fog: false })); bulb.position.copy(BULB).addScaledVector(LDIR, -0.02); L.add(bulb);
    const vol = beam(R, 0, { len: 1.1, angle: 40, density: 0.035, floorY: DY }); vol.position.copy(BULB); vol.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), LDIR); scene.add(vol);
    const bs = contact(0.26, 0.26, { k: 0.6 }); bs.position.set(-0.5, DY + 0.0015, -0.3); scene.add(bs);

    // ---- props: mug, pen, closed notebooks
    const mugM = surf(R, { color: '#d8d2c6', rough: 0.25 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.037, 0.095, 32, 1, true), mugM); mug.material.side = THREE.DoubleSide; mug.position.set(-0.52, DY + 0.0475, 0.12); scene.add(mug);
    const mugB = new THREE.Mesh(new THREE.CircleGeometry(0.037, 24), mugM); mugB.rotation.x = -Math.PI / 2; mugB.position.set(-0.52, DY + 0.006, 0.12); scene.add(mugB);
    const cof = new THREE.Mesh(new THREE.CircleGeometry(0.038, 24), surf(R, { color: '#1a0c05', rough: 0.05 })); cof.rotation.x = -Math.PI / 2; cof.position.set(-0.52, DY + 0.08, 0.12); scene.add(cof);
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 10, 24, Math.PI), mugM); hdl.position.set(-0.48 + 0.0, DY + 0.05, 0.12); hdl.rotation.z = -Math.PI / 2; hdl.position.x = -0.479; scene.add(hdl);
    const mugS = contact(0.13, 0.13, { k: 0.7, round: 0.9 }); mugS.position.set(-0.52, DY + 0.0015, 0.12); scene.add(mugS);
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 12), surf(R, { color: '#0f0f12', rough: 0.2, metal: 0.4 })); pen.rotation.set(Math.PI / 2, 0, 0.6); pen.rotation.order = 'YXZ'; pen.rotation.y = 0.9; pen.position.set(0.33, DY + 0.005, 0.2); scene.add(pen);
    const nb = new THREE.Group(); scene.add(nb); nb.position.set(0.5, DY, -0.25); nb.rotation.y = -0.18;
    [['#3b2a20', 0.016], ['#22303a', 0.012]].forEach(([c, h], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, h, 0.32), surf(R, { color: c, rough: 0.8 })); b.position.y = (i ? 0.016 : 0) + h / 2; b.rotation.y = i * 0.12; nb.add(b); });
    const nbS = contact(0.36, 0.42, { k: 0.55 }); nbS.position.set(0.5, DY + 0.0012, -0.25); nbS.rotation.z = -0.18; scene.add(nbS);

    // ---- paper sheets: one instanced box per page; per-instance kind/seed + dynamic scan/glow
    const pg = new THREE.BoxGeometry(PW, TH * 0.9, PL);
    const ia = new Float32Array(N * 4), id = new Float32Array(N * 4); const Rs = rng(31);
    const jit = []; for (let i = 0; i < N; i++) { ia.set([kindOf(i), Rs(), 0, 0], i * 4); jit.push([(Rs() - 0.5) * 0.008, (Rs() - 0.5) * 0.008, (Rs() - 0.5) * 0.05, Rs()]); }
    pg.setAttribute('iA', new THREE.InstancedBufferAttribute(ia, 4)); const dA = new THREE.InstancedBufferAttribute(id, 4); dA.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('iD', dA);
    const paperM = surf(R, { inst: true, rough: 0.85, uniforms: { uHum: { value: HUM }, uMod: { value: MOD } },
      vdecl: 'in vec4 iA,iD; out vec4 vA,vD;', vbody: 'vA=iA; vD=iD;',
      decl: 'in vec4 vA,vD; uniform vec3 uHum,uMod;',
      frag: `vec2 uv=vec2(vL.x/${PW.toFixed(3)}+.5, vL.z/${PL.toFixed(3)}+.5); float topF=step(${(TH * 0.3).toFixed(5)},vL.y);
        float fib=vnoise(uv*vec2(300.,420.))*.5+vnoise(uv*40.)*.5; alb=vec3(.80,.78,.73)*(.93+.08*fib);
        float kind=vA.x, seed=vA.y*97.;
        float row=floor((uv.y-.1)/.032), rf=fract((uv.y-.1)/.032); float inText=step(.1,uv.y)*step(uv.y,.9);
        float rh=hash12(vec2(row,seed)); float len=row<0.?0.:(rh<.16?.0:(rh<.32?.35+.3*rh:.8)); if(kind<.5&&row<1.) len=.42;
        float word=step(.33,vnoise(vec2(uv.x*60.,row*3.1+seed)))*(.35+.65*step(.28,vnoise(vec2(uv.x*430.,row*9.+seed))));
        float thick=(kind<.5&&row<1.)?.6:.3; float line=smoothstep(.5-thick*.5,.5-thick*.5+.06,rf)*smoothstep(.5+thick*.5,.5+thick*.5-.06,rf);
        float ink=inText*step(.1,uv.x)*step(uv.x,.1+len)*word*line*topF;
        vec3 inkC=vec3(.07,.07,.08); if(kind<.5&&row<1.) inkC=vec3(.25,.12,.04);
        float tab=topF*step(.035,uv.x)*step(uv.x,.055)*step(.08,uv.y)*step(uv.y,kind<.5?.9:.24);
        vec3 tabC=kind<1.5?uHum:uMod;
        alb=mix(alb,inkC,ink*.88); alb=mix(alb,tabC*.9,tab);
        float side=1.-topF*step(.5,N.y); if(side>.5) alb=vec3(.62,.6,.56)*(.85+.15*vnoise(vec2(vL.x+vL.z,vL.y*4000.)*vec2(80.,1.)));
        em+=tabC*tab*(.25+vD.z*1.5);
        float sc=vD.x; if(sc>0.&&sc<1.){ float band=exp(-pow((uv.y-sc)*26.,2.))*topF; em+=uMod*band*3.2; em+=uMod*ink*step(uv.y,sc)*1.2*(1.-sc*.6); }
        em+=uMod*vD.z*(.08+ink*1.2)*topF;
        em+=uHum*vD.y*(.1*topF+ink*.7+side*.9+tab*2.);` });
    const sheets = new THREE.InstancedMesh(pg, paperM, N); sheets.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sheets.frustumCulled = false; scene.add(sheets);
    const stackS = contact(0.3, 0.38, { k: 0.7 }); stackS.position.set(SX, DY + 0.0011, SZ); scene.add(stackS);
    const notesS = [contact(0.27, 0.35, { k: 0.5 }), contact(0.27, 0.35, { k: 0.5 })]; notesS.forEach((m) => scene.add(m));
    const haloU = { uA: { value: 0 }, uC: { value: HUM } };
    const haloM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: haloU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'precision highp float; in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o; uniform float uA; uniform vec3 uC; void main(){ vec2 d=max(abs(vUv-.5)*2.-vec2(.55,.62),0.)/vec2(.45,.38); float a=exp(-dot(d,d)*4.)*(1.-smoothstep(.0,1.,length(d))); o=vec4(uC*a*uA,1.); }' });
    const halos = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), haloM); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; scene.add(m); return m; });

    // ---- dust in the lamp beam
    const dust = motes(R, { only: 0, count: 520, box: [0.9, 0.6, 0.7], center: [-0.05, 1.0, 0.0], size: [0.0012, 0.0035], gain: 0.22, seed: 12, drift: [0.004, 0.007, 0.003] });
    scene.add(dust);

    // ---- poses
    const dummy = new THREE.Object3D(); const pose = { x: 0, y: 0, z: 0, ry: 0, rz: 0, rx: 0, vis: 1 };
    const desk = (i, o = pose) => { const j = jit[i]; o.x = SX + j[0]; o.y = DY + TH * 0.5 + i * TH; o.z = SZ + j[1]; o.ry = j[2]; o.rz = 0; o.rx = 0; o.vis = 1; return o; };
    const hover = (i, o) => { desk(i, o); o.x -= 0.17; o.y += 0.085 + i * TH * 0.6; o.z -= 0.03; o.ry += 0.18; o.rz = 0.05; return o; };
    const tmp = { x: 0, y: 0, z: 0, ry: 0, rz: 0, rx: 0, vis: 1 };
    const mixP = (a, b, k, arc = 0) => { a.x = lerp(a.x, b.x, k); a.y = lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * arc; a.z = lerp(a.z, b.z, k); a.ry = lerp(a.ry, b.ry, k); a.rz = lerp(a.rz, b.rz, k); a.rx = lerp(a.rx, b.rx, k); return a; };
    // which round is in effect at (b, t)
    const current = (b, t) => { let r = null; for (const R0 of ROUNDS) if (R0.b < b || (R0.b === b && R0.t0 <= t)) r = R0; return r; };
    // pose of sheet i inside round R0 at local time u; returns {scan, cyan} too
    const fx = { scan: -1, cyan: 0 };
    const roundPose = (i, R0, u) => {
      const { n0, qD, lD, stag, dd, aStag, aD } = R0; fx.scan = -1; fx.cyan = 0;
      const tDeal = qD + lD, tAns = tDeal + n0 * stag + dd;
      if (i < n0 || i === n0) {
        if (i === n0) { // the new question slides in from the front
          if (u < 0) { pose.vis = 0; return pose; }
          desk(i); const k = E.out3(clamp(u / qD)); tmp.x = pose.x + 0.02; tmp.y = pose.y + 0.06; tmp.z = pose.z + 0.55; tmp.ry = pose.ry - 0.3; tmp.rz = 0; tmp.rx = -0.25; tmp.vis = 1;
          if (k < 1) { const p = { ...pose }; Object.assign(pose, tmp); mixP(pose, p, k, 0.02); return pose; }
        }
        desk(i);
        const kl = E.io2(clamp((u - qD) / lD)); if (kl <= 0) return pose;
        const h = hover(i, { ...pose }); const d0 = { ...pose };
        const td = tDeal + i * stag, kd = clamp((u - td) / dd);
        if (kd <= 0) { mixP(pose, h, kl); return pose; }
        Object.assign(pose, h); mixP(pose, d0, E.io2(kd), 0.03);
        const land = td + dd; const sd = Math.max(0.22, stag * 2.2); if (u >= land) { fx.scan = (u - land) / sd; if (fx.scan > 1) fx.scan = -1; }
        return pose;
      }
      const j = i - n0 - 1; if (j >= 3) { pose.vis = 0; return pose; }
      const ta = tAns + j * aStag, k = clamp((u - ta) / aD); if (k <= 0) { pose.vis = 0; return pose; }
      desk(i); const d0 = { ...pose }; Object.assign(pose, d0); pose.x += 0.42; pose.y += 0.22; pose.z -= 0.3; pose.ry -= 0.6; pose.rz = -0.3; pose.rx = 0.2;
      mixP(pose, d0, E.out3(k), 0.04); fx.cyan = Math.max(0, 1 - (u - ta - aD) / 0.9) * (k > 0 ? 1 : 0); return pose;
    };

    // ---- camera
    const cut = rig(cam, [
      { p: [1.3, 1.24, 1.42], t: [-0.3, 0.92, -0.08], fov: 30 },
      { p: [0.78, 0.9, 0.78], t: [-0.24, 0.88, -0.06], fov: 30 },
      { p: [0.8, 1.5, 1.12], t: [-0.3, 0.8, -0.04], fov: 32, ease: 3.2 },
    ], { drift: (s, P, T) => { P.x += Math.sin(s.t * 0.13) * 0.02; P.y += Math.sin(s.t * 0.11) * 0.01; const push = s.k(2, 0, 10, E.lin); P.lerp(T, push * 0.16); } });

    // ---- overlay: round counter (right column)
    const ov = st.ov, gx = 1430, gy = 160;
    const cLab = ov.add(ctx.text('對話輪數', { x: gx, y: gy, size: 24, weight: 500, color: '#d9dbe3', tracking: 0.12, order: 16 }));
    const cNum = ov.add(ctx.text('第 3 輪', { x: gx, y: gy + 42, size: 72, weight: 700, font: 'serif', color: C.INK, order: 16 }));
    const cRule = ov.add(new ctx.Panel({ x: gx, y: gy + 148, w: 300, h: 2, r: 1, color: '#ffffff', fill: 0.25, order: 16 }));
    const cNote = ov.add(ctx.text('每一輪：整疊重讀一次', { x: gx, y: gy + 168, size: 24, weight: 400, color: '#c3c6d0', order: 16 }));
    const cNew = ov.add(ctx.text('新對話', { x: gx, y: gy + 168, size: 26, weight: 700, color: C.HUMAN, order: 16 }));
    const sh = shell(ctx, st, 'stateless');
    const RD = [0, 0, 0];

    return {
      update(s) {
        const t = s.t; U.uT.value = t; dust.U.uT.value = t;
        let b = 0; for (let i = s.n - 1; i >= 0; i--) if (s.p[i] > 0) { b = i; break; }
        const tb = s.at(b);
        const R0 = current(b, tb); const u = R0 ? (R0.b === b ? tb - R0.t0 : 99) : -1;
        const nNow = R0 ? R0.n0 + 4 : 10;
        const sweepOn = b >= 2;
        let reading = 0; RD[0] = SX; RD[1] = DY + 0.1; RD[2] = SZ; let readK = 0;
        for (let i = 0; i < N; i++) {
          let scan = -1, cyan = 0, glow = 0;
          if (!R0) { if (i < 10) desk(i); else pose.vis = 0; }
          else { roundPose(i, R0, u); scan = fx.scan; cyan = fx.cyan; if (i >= nNow) pose.vis = 0; }
          if (sweepOn) {
            scan = -1; cyan = 0;
            if (i >= 2) { // swept off the desk, top page first
              const ts = 0.9 + (N - 1 - i) * 0.05, k = clamp((tb - ts) / 1.1);
              if (k > 0) { const j = jit[i]; const e = E.out2(k); pose.x += e * 1.15; pose.z += (j[3] - 0.5) * 0.35 * e; pose.ry += e * (0.8 + j[3]); const off = Math.max(0, k - 0.45); pose.y -= off * off * 3.2; pose.rz = -clamp((k - 0.45) * 2.2) * 1.3; }
              if (k >= 1) pose.vis = 0;
            } else { // the two project-notes pages slide apart and glow; then one calm read
              const k = E.io3(s.k(2, 2.6, 4.4)); const d0 = desk(i, pose); d0.x += (i ? 0.13 : -0.13) * k; d0.z += (i ? 0.02 : -0.03) * k; d0.ry += (i ? -0.12 : 0.1) * k; d0.y = lerp(d0.y, DY + TH * 0.5, k);
              glow = s.k(2, 3.4, 5.2, E.io2);
              const sk = (tb - (6.0 + i * 0.5)) / 1.2; if (sk > 0 && sk < 1) { scan = sk; readK = Math.max(readK, Math.sin(Math.PI * sk)); RD[0] = pose.x; RD[1] = DY + 0.07; RD[2] = pose.z - PL / 2 + sk * PL; }
            }
          }
          if (scan > 0 && scan < 1 && !sweepOn) { reading = Math.max(reading, Math.sin(Math.PI * scan)); RD[0] = pose.x; RD[1] = pose.y + 0.07; RD[2] = pose.z - PL / 2 + scan * PL; }
          dummy.position.set(pose.x, pose.vis ? pose.y : -50, pose.z); dummy.rotation.set(pose.rx, pose.ry, pose.rz, 'YXZ'); dummy.updateMatrix(); sheets.setMatrixAt(i, dummy.matrix);
          id[i * 4] = scan; id[i * 4 + 1] = glow; id[i * 4 + 2] = cyan; id[i * 4 + 3] = 0;
          if (sweepOn && i < 2) { notesS[i].position.set(pose.x, DY + 0.0011, pose.z); notesS[i].rotation.z = pose.ry; halos[i].position.set(pose.x, DY + 0.0013, pose.z); halos[i].rotation.z = pose.ry; }
        }
        sheets.instanceMatrix.needsUpdate = true; dA.needsUpdate = true;
        const stackVis = sweepOn ? 1 - s.k(2, 1.2, 2.6) : 1; stackS.material.uniforms.uK.value = 0.7 * stackVis; notesS.forEach((m) => { m.visible = sweepOn; m.material.uniforms.uK.value = 0.55 * s.k(2, 2.2, 3.2); });
        // cyan reading light + warm glow light from the notes
        const rk = Math.max(reading, readK);
        R.light(1, { p: RD, color: C.MODEL, I: 0.012 * rk, soft: 0.02 });
        const g = sweepOn ? s.k(2, 3.4, 5.2, E.io2) : 0;
        R.light(4, { p: [SX, DY + 0.06, SZ], color: C.HUMAN, I: 0.05 * g, soft: 0.03 });
        R.light(0, { color: '#ffc58a', I: 0.62 * (1 - 0.15 * g) }); haloU.uA.value = 0.35 * g * (0.9 + 0.1 * Math.sin(t * 1.3)); halos.forEach((h) => { h.visible = g > 0; });
        cut(s); R.setCam(cam);
        // counter
        const ca = s.k(0, 3.6, 4.4) * (1 - clamp(s.exit * 2));
        let rnd = 3; for (const R1 of ROUNDS) if (R1.b < b || (R1.b === b && R1.t0 + 0.2 <= tb)) rnd = R1.no;
        const fresh = sweepOn ? s.k(2, 3.0, 3.8) : 0;
        if (fresh > 0.5) rnd = 1;
        cNum.set('第 ' + rnd + ' 輪');
        cLab.alpha = ca; cLab.show(ca > 0 ? 1 : 0, { style: 'fade' }); cNum.alpha = ca; cNum.show(ca > 0 ? 1 : 0, { style: 'fade' }); cRule.alpha(ca * 0.6);
        cNote.alpha = ca * (1 - fresh); cNote.show(cNote.alpha > 0 ? 1 : 0, { style: 'fade' });
        cNew.alpha = ca * fresh; cNew.show(cNew.alpha > 0 ? 1 : 0, { style: 'fade' });
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
