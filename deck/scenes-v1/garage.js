// Scene 5 · 選大腦與成本. A night garage under fluorescent strips, wet concrete reflecting a glowing route map.
// Three vehicles = three model sizes. Easy route: all arrive, scooter first. Hard mountain route: the scooter drops
// its cargo (grey), the big hauler arrives. A 「思考強度」 dial smooths the planned route and delays departure.
// Hero: two meters — a subscription fuel card that empties, waits and refills, and an API pump counter that keeps ticking.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { C } from './lib/palette.js';
import { room, surf, mirrorOf, contact, motes, canvasTex, cfont, rrect, V } from './lib/desk-kit.js';

const S = byId('garage');
const MAP = { x: 1.4, y: 5.75, z: -5.9, w: 9.4, h: 4.4 }; // wall map board (world)
const STRIPS = [[-4.2, -2.2], [-4.2, 2.2], [0, -2.2], [0, 2.2], [4.2, -2.2], [4.2, 2.2]]; // ceiling tubes (x, z), 2.6 m long along z
const CEIL = 8.4;
const smoothPts = (pts, n = 18) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'); return c.getSpacedPoints(pts.length * n).map((v) => [v.x, v.y]); };
const polyLen = (p) => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; };
const at = (p, L, f) => { const d = clamp(f) * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]; };

export const garage = {
  id: 'garage', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 40, near: 0.05, far: 200, look: { exposure: 1.0, bloom: 0.6, threshold: 0.9, knee: 0.6, contrast: 1.12, saturation: 0.9, vignette: 0.42, grain: 0.04, halation: 0.35, warm: 0.0, lift: [0.008, 0.014, 0.024] } });
    const { scene, cam } = st;
    const R = room({ sky: '#46526a', gnd: '#1a1b1f', ambI: 0.22, fog: '#0a0e15', density: 0.03 });
    const U = R.U;
    R.light(0, { p: [-4.2, CEIL - 0.6, 0.5], d: [0, -1, 0], color: '#e4ecff', I: 46, outer: 72, inner: 30, soft: 1.5 });
    R.light(1, { p: [0, CEIL - 0.6, 0.5], d: [0, -1, 0], color: '#e4ecff', I: 52, outer: 72, inner: 30, soft: 1.5 });
    R.light(2, { p: [4.2, CEIL - 0.6, 0.5], d: [0, -1, 0], color: '#e4ecff', I: 46, outer: 72, inner: 30, soft: 1.5 });
    R.light(3, { p: [1.4, 5.6, -4.6], color: '#6fb7d8', I: 3.5, soft: 2.5 }); // map spill
    R.light(6, { p: [2.0, 2.6, 11], d: [0, -0.15, -1], color: '#ffe6cc', I: 70, outer: 50, inner: 20, soft: 6 }); // soft front fill (open door / work light)

    // ---------------- canvases: route map, departure clock, dial plate, two meter faces
    const mapT = canvasTex(1280, 640);
    const base = document.createElement('canvas'); base.width = 1280; base.height = 640;
    {
      const c = base.getContext('2d'); const Rn = rng(5);
      const g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#0c1624'); g.addColorStop(1, '#08101b'); c.fillStyle = g; c.fillRect(0, 0, 1280, 640);
      c.strokeStyle = 'rgba(120,170,210,0.07)'; c.lineWidth = 1; for (let x = 0; x <= 1280; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 640); c.stroke(); } for (let y = 0; y <= 640; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(1280, y); c.stroke(); }
      for (const [cx, cy, n, s] of [[620, 470, 9, 1], [880, 520, 8, 0.9], [1010, 400, 5, 0.6]]) for (let k = 1; k <= n; k++) {
        c.beginPath(); const r0 = k * 17 * s; for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2; const r = r0 * (1 + 0.22 * Math.sin(t * 3 + k * 0.7 + cx) + 0.1 * Math.sin(t * 7 + k)); const x = cx + Math.cos(t) * r * 1.5, y = cy + Math.sin(t) * r * 0.8; a ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.closePath(); c.strokeStyle = `rgba(150,190,220,${0.05 + k * 0.012})`; c.lineWidth = k === n ? 1.5 : 1; c.stroke();
      }
      c.strokeStyle = 'rgba(80,140,200,0.22)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 120); c.bezierCurveTo(300, 160, 500, 90, 760, 130); c.bezierCurveTo(980, 160, 1100, 90, 1280, 110); c.stroke();
      c.strokeStyle = 'rgba(200,210,225,0.08)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { c.beginPath(); let x = Rn() * 1280, y = Rn() * 640; c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Rn() - 0.5) * 260; y += (Rn() - 0.5) * 160; c.lineTo(x, y); } c.stroke(); }
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(200,215,235,${0.08 + Rn() * 0.15})`; c.beginPath(); c.arc(Rn() * 1280, Rn() * 300, 1.5 + Rn() * 2, 0, 7); c.fill(); }
    }
    const SP = [150, 330], DA = [1120, 175], DB = [1150, 545];
    const easy = smoothPts([SP, [360, 300], [560, 255], [760, 225], [960, 190], DA]); const easyL = polyLen(easy);
    const hard = smoothPts([SP, [300, 380], [380, 520], [470, 410], [560, 575], [650, 420], [740, 590], [830, 440], [920, 600], [1030, 470], DB], 14); const hardL = polyLen(hard);
    const optK = [SP, [330, 360], [520, 380], [720, 370], [900, 400], [1060, 470], DB];
    const offs = [[0, 0], [40, 150], [-30, -120], [60, 170], [-50, -140], [40, 120], [0, 0]];
    const drawRoute = (c, pts, L, f, { color = '#ffffff', w = 6, glow = 18, dash = null, alpha = 1 } = {}) => {
      if (f <= 0) return; const d = f * L[L.length - 1]; c.save(); c.globalAlpha = alpha; c.lineCap = 'round'; c.lineJoin = 'round'; if (dash) c.setLineDash(dash);
      c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length && L[i] <= d; i++) c.lineTo(...pts[i]); c.lineTo(...at(pts, L, f));
      c.shadowColor = color; c.shadowBlur = glow; c.strokeStyle = color; c.lineWidth = w; c.stroke(); c.shadowBlur = 0; c.restore();
    };
    const pin = (c, [x, y], label, col) => { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 16; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 20, 0, 7); c.stroke();
      c.font = cfont(700, 30); c.fillStyle = '#e8eef6'; c.textAlign = 'center'; c.fillText(label, x, y - 34); };
    const SIZES = [11, 16, 22];
    const marker = (c, [x, y], k, col, ring = 0) => { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 20; c.beginPath(); c.arc(x, y, SIZES[k], 0, 7); c.fill(); c.shadowBlur = 0; c.fillStyle = '#0b1320'; c.beginPath(); c.arc(x, y, SIZES[k] * 0.42, 0, 7); c.fill();
      if (ring > 0 && ring < 1) { c.strokeStyle = col; c.globalAlpha = 1 - ring; c.lineWidth = 3; c.beginPath(); c.arc(x, y, SIZES[k] + ring * 40, 0, 7); c.stroke(); c.globalAlpha = 1; } };

    const clockT = canvasTex(256, 256);
    const dialT = canvasTex(512, 320);
    const subT = canvasTex(512, 640), apiT = canvasTex(512, 640);

    // ---------------- architecture: wet concrete floor (analytic reflections of strips + map, mirrored vehicles beneath), block walls, ceiling
    const floorM = surf(R, { transparent: true, rough: 0.6, uniforms: { uMap: { value: mapT.tex }, uMapG: { value: 1 } },
      decl: `uniform sampler2D uMap; uniform float uMapG; float sdB(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }`,
      frag: `vec2 q=P.xz; float n=fbm(q*.7)*.6+fbm(q*5.)*.4; alb=vec3(.17,.17,.18)*(.62+.55*n);
        float jt=smoothstep(.035,.0,min(abs(fract(q.x/4.+.5)-.5),abs(fract(q.y/4.+.5)-.5))*4.); alb*=1.-.45*jt;
        float stain=fbm(q*.25+7.); alb*=.8+.35*stain;
        float wet=smoothstep(.47,.58,fbm(q*.32+vec2(3.,1.))+.08*vnoise(q*3.)); wet=max(wet,.25*smoothstep(.3,.7,stain));
        vec2 rip=vec2(vnoise(q*9.+uT*.4),vnoise(q*9.-uT*.37+5.))-.5; N=normalize(vec3(rip.x*.05*wet+(1.-wet)*(n-.5)*.12,1.,rip.y*.05*wet));
        rough=mix(.78,.04,wet); alb*=mix(1.,.5,wet);
        vec3 Vv=normalize(uCam-P); vec3 Rr=reflect(-Vv,N); float fr=.04+.96*pow(1.-max(dot(N,Vv),0.),5.); float rk=mix(.05,.6,wet)*mix(.35,1.,fr)+fr*.1*(1.-wet);
        vec3 refl=vec3(0.); float blur=mix(.03,.9,rough);
        if(Rr.y>.01){ float t=(${(CEIL - 0.55).toFixed(2)}-P.y)/Rr.y; vec2 H=P.xz+Rr.xz*t; float bw=blur*(.3+t*.25)+.015;
          ${STRIPS.map(([x, z]) => `refl+=vec3(1.,1.04,1.1)*6.*exp(-max(sdB(H-vec2(${x.toFixed(2)},${z.toFixed(2)}),vec2(.05,1.3)),0.)/bw);`).join(' ')} }
        if(Rr.z<-.01){ float t=(${MAP.z.toFixed(2)}-P.z)/Rr.z; vec3 H=P+Rr*t; vec2 mu=vec2((H.x-(${(MAP.x - MAP.w / 2).toFixed(2)}))/${MAP.w.toFixed(2)},(H.y-(${(MAP.y - MAP.h / 2).toFixed(2)}))/${MAP.h.toFixed(2)});
          if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.) refl+=textureLod(uMap,mu,rough*7.).rgb*uMapG*2.2; }
        em=refl*rk; ao=1.-rk*.6;`,
      post: `alpha=1.-clamp(rk*1.3,0.,.85)*smoothstep(.3,.8,wet); c=(c-em)*alpha+em;`,
    });
    floorM.blending = THREE.CustomBlending; floorM.blendSrc = THREE.OneFactor; floorM.blendDst = THREE.OneMinusSrcAlphaFactor; floorM.depthWrite = true;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 30), floorM); floor.position.z = 8; floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1; scene.add(floor);
    const blockM = surf(R, { rough: 0.85, frag: `vec2 b=vec2(P.x+P.z,P.y); float row=floor(b.y/.2); vec2 c2=vec2(fract((b.x+mod(row,2.)*.2)/.4),fract(b.y/.2));
        float mort=smoothstep(.0,.04,min(min(c2.x,1.-c2.x)*2.,min(c2.y,1.-c2.y))); float n=fbm(b*6.); alb=mix(vec3(.025),vec3(.075,.075,.08)*(.7+.5*n),mort);
        alb=mix(alb*vec3(.55,.62,.68),alb,step(1.3,P.y)); alb*=1.-.4*smoothstep(1.32,1.28,P.y)*step(1.24,P.y);` });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, CEIL), blockM); back.position.set(0, CEIL / 2, -6); scene.add(back);
    const left = new THREE.Mesh(new THREE.PlaneGeometry(30, CEIL), blockM); left.position.set(-8, CEIL / 2, 8); left.rotation.y = Math.PI / 2; scene.add(left);
    const right = new THREE.Mesh(new THREE.PlaneGeometry(30, CEIL), blockM); right.position.set(8, CEIL / 2, 8); right.rotation.y = -Math.PI / 2; scene.add(right);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 30), surf(R, { color: '#15171b', rough: 0.9 })); ceil.position.set(0, CEIL, 8); ceil.rotation.x = Math.PI / 2; scene.add(ceil);
    const steel = surf(R, { color: '#6b7078', rough: 0.45, metal: 0.8 }), dark = surf(R, { color: '#16181c', rough: 0.7 });
    for (const x of [-6, -2, 2, 6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.45, 30), dark); b.position.set(x, CEIL - 0.22, 8); scene.add(b); }
    const tubeM = new THREE.MeshBasicMaterial({ color: V('#eef3ff', 14), fog: false });
    for (const [x, z] of STRIPS) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 2.75), steel); h.position.set(x, CEIL - 0.48, z); scene.add(h); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 10), tubeM); tb.rotation.x = Math.PI / 2; tb.position.set(x, CEIL - 0.55, z); scene.add(tb);
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.44, 4), dark); w.position.set(x, CEIL - 0.24, z + s * 1.2); scene.add(w); } }
    // map board on the back wall
    const mapM = surf(R, { color: '#05070b', rough: 0.25, uniforms: { uTex: { value: mapT.tex }, uG: { value: 2.0 } }, decl: 'uniform sampler2D uTex; uniform float uG;', frag: `vec3 tx=texture(uTex,vUv).rgb; em=tx*uG; alb=vec3(.02);` });
    const mapB = new THREE.Mesh(new THREE.PlaneGeometry(MAP.w, MAP.h), mapM); mapB.position.set(MAP.x, MAP.y, MAP.z); scene.add(mapB);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(MAP.w + 0.2, MAP.h + 0.2, 0.08), steel); frame.position.set(MAP.x, MAP.y, MAP.z - 0.05); scene.add(frame);
    // departure clock
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48), surf(R, { color: '#d8dbe0', rough: 0.4, uniforms: { uTex: { value: clockT.tex } }, decl: 'uniform sampler2D uTex;', frag: `vec4 tx=texture(uTex,vUv); alb=mix(vec3(.75,.76,.78),vec3(.02),tx.a); em=tx.rgb*tx.a*1.6;` }));
    clock.position.set(7.0, 6.3, -5.9); scene.add(clock);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 12, 48), steel); clockRim.position.copy(clock.position); scene.add(clockRim);
    const clockLab = ctx.text('出發時間', { size: 72, weight: 700, color: '#dfe6ee', align: 'center', valign: 'middle', shadow: 0 }); const cl3 = clockLab.in3D(0.0042, { gain: 1.6 }); cl3.position.set(7.0, 5.35, -5.88); scene.add(cl3);

    // ---------------- workshop dressing: pegboard + tools (left wall), shelves, tyres, workbench (right)
    const peg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), surf(R, { color: '#5a4a38', rough: 0.85, frag: `vec2 g=fract(vec2(P.z,P.y)*12.5)-.5; alb*=1.-.75*smoothstep(.16,.1,length(g));` }));
    peg.position.set(-7.95, 2.6, -2.2); peg.rotation.y = Math.PI / 2; scene.add(peg);
    const toolM = surf(R, { color: '#9aa0a8', rough: 0.3, metal: 0.9 }), redM = surf(R, { color: '#7a2a22', rough: 0.5 });
    const Rt = rng(3);
    for (let i = 0; i < 9; i++) { const l = 0.25 + Rt() * 0.35; const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, l, 0.06), i % 3 === 0 ? redM : toolM); t.position.set(-7.9, 2.9 - l / 2 + (i % 2) * 0.1, -3.9 + i * 0.36); scene.add(t); }
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 32), dark); hose.position.set(-7.85, 2.3, -0.6); hose.rotation.y = Math.PI / 2; scene.add(hose);
    const shelfM = surf(R, { color: '#3d4148', rough: 0.6, metal: 0.4 }), boxM = surf(R, { color: '#7d6448', rough: 0.9 });
    for (const y of [0.6, 1.4]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 2.4), shelfM); s.position.set(-7.65, y, 2.6); scene.add(s); for (let k = 0; k < 3; k++) { const w = 0.4 + Rt() * 0.2; const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, w * 0.7, w), boxM); b.position.set(-7.65, y + 0.02 + w * 0.35, 1.8 + k * 0.75); scene.add(b); } }
    const tyreM = surf(R, { color: '#141416', rough: 0.85 });
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 12, 32), tyreM); t.rotation.x = Math.PI / 2; t.position.set(-6.9, 0.14 + k * 0.27, -4.9); scene.add(t); }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 3), surf(R, { color: '#2a3a4a', rough: 0.5, metal: 0.3 })); bench.position.set(7.5, 0.45, -3.5); scene.add(bench);
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 3.1), surf(R, { color: '#5a4630', rough: 0.6 })); benchTop.position.set(7.5, 0.93, -3.5); scene.add(benchTop);

    // ---------------- vehicles (face +z)
    const crateM = surf(R, { rough: 0.7, uniforms: { uMod: { value: V(C.MODEL) } }, decl: 'uniform vec3 uMod;', frag: `vec2 e=min(vUv,1.-vUv); float fr=1.-smoothstep(.05,.1,min(e.x,e.y)); alb=vec3(.46,.33,.19)*(.8+.3*vnoise(vUv*vec2(3.,30.))); alb*=1.-.35*fr; em=uMod*fr*.18;` });
    const dropU = { uK: { value: 0 } };
    const dropM = surf(R, { rough: 0.8, uniforms: { uMod: { value: V(C.MODEL) }, uGrey: { value: V(C.UNCHOSEN) }, ...dropU }, decl: 'uniform vec3 uMod,uGrey; uniform float uK;', frag: `vec2 e=min(vUv,1.-vUv); float fr=1.-smoothstep(.05,.1,min(e.x,e.y)); vec3 w=vec3(.46,.33,.19)*(.8+.3*vnoise(vUv*vec2(3.,30.))); alb=mix(w,uGrey*.35,uK); alb*=1.-.35*fr; em=mix(uMod*.18,uGrey*.05,uK)*fr;` });
    const tyre = surf(R, { color: '#111214', rough: 0.8 }), rim = surf(R, { color: '#8d939c', rough: 0.3, metal: 0.9 }), glass = surf(R, { color: '#0b1118', rough: 0.05, metal: 0.9 });
    const head = new THREE.MeshBasicMaterial({ color: V('#f2f6ff', 2), fog: false }), tail = new THREE.MeshBasicMaterial({ color: V('#ff3a2a', 6), fog: false });
    const runM = new THREE.MeshBasicMaterial({ color: V(C.MODEL, 6), fog: false });
    const add = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const wheel = (g, r, w, x, y, z) => { add(g, new THREE.CylinderGeometry(r, r, w, 24), tyre, x, y, z, 0, 0, Math.PI / 2); add(g, new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.01, 16), rim, x, y, z, 0, 0, Math.PI / 2); };
    const crate = (g, s, x, y, z, m = crateM) => add(g, new THREE.BoxGeometry(s, s, s), m, x, y, z);
    const VEH = [];
    const scooter = new THREE.Group(); scooter.position.set(-2.1, 0, 0.6); scene.add(scooter); VEH.push(scooter);
    { const paint = surf(R, { color: '#86b3b0', rough: 0.25, metal: 0.2 }), g = scooter;
      wheel(g, 0.26, 0.13, 0, 0.26, 0.66); wheel(g, 0.26, 0.13, 0, 0.26, -0.62);
      add(g, new THREE.BoxGeometry(0.38, 0.08, 0.72), dark, 0, 0.36, 0.02);
      add(g, new THREE.CapsuleGeometry(0.21, 0.5, 6, 16), paint, 0, 0.6, -0.45, Math.PI / 2);
      add(g, new THREE.CapsuleGeometry(0.11, 0.42, 6, 12), surf(R, { color: '#2a2420', rough: 0.6 }), 0, 0.86, -0.38, Math.PI / 2);
      add(g, new THREE.BoxGeometry(0.42, 0.8, 0.12), paint, 0, 0.72, 0.56, -0.22);
      add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), steel, 0, 1.0, 0.64, -0.22);
      add(g, new THREE.CylinderGeometry(0.024, 0.024, 0.7, 8), dark, 0, 1.24, 0.6, 0, 0, Math.PI / 2);
      add(g, new THREE.SphereGeometry(0.07, 12, 8), head, 0, 1.12, 0.72);
      add(g, new THREE.BoxGeometry(0.12, 0.05, 0.03), tail, 0, 0.72, -1.02);
      add(g, new THREE.BoxGeometry(0.38, 0.03, 0.42), steel, 0, 0.98, -0.78); }
    const sCrate = crate(scooter, 0.42, 0, 1.2, -0.78, dropM);
    const truck = new THREE.Group(); truck.position.set(1.2, 0, 0); scene.add(truck); VEH.push(truck);
    { const paint = surf(R, { color: '#d6dbe2', rough: 0.3, metal: 0.15 }), g = truck;
      add(g, new THREE.BoxGeometry(2.1, 1.75, 1.45), paint, 0, 1.5, 1.45); add(g, new THREE.BoxGeometry(2.0, 0.72, 0.04), glass, 0, 1.95, 2.18, -0.08);
      for (const x of [-1.055, 1.055]) add(g, new THREE.BoxGeometry(0.03, 0.55, 0.9), glass, x, 1.95, 1.5);
      add(g, new THREE.BoxGeometry(2.15, 0.28, 0.16), dark, 0, 0.62, 2.2); add(g, new THREE.BoxGeometry(1.5, 0.35, 0.04), dark, 0, 1.0, 2.19);
      for (const x of [-0.78, 0.78]) add(g, new THREE.BoxGeometry(0.32, 0.16, 0.04), head, x, 1.0, 2.2);
      add(g, new THREE.BoxGeometry(1.0, 0.35, 4.3), dark, 0, 0.62, 0.05); add(g, new THREE.BoxGeometry(2.2, 0.12, 2.75), steel, 0, 0.88, -0.85);
      for (const x of [-1.07, 1.07]) add(g, new THREE.BoxGeometry(0.06, 0.4, 2.75), steel, x, 1.12, -0.85);
      for (const z of [1.4, -1.25, -1.95]) for (const x of [-0.95, 0.95]) wheel(g, 0.44, 0.3, x, 0.44, z);
      for (const x of [-0.95, 0.95]) add(g, new THREE.BoxGeometry(0.25, 0.12, 0.04), tail, x, 0.75, -2.17);
      for (let i = 0; i < 4; i++) crate(g, 0.78, (i % 2 - 0.5) * 0.9, 1.34, -0.35 - Math.floor(i / 2) * 1.0); }
    const haul = new THREE.Group(); haul.position.set(4.9, 0, -0.4); scene.add(haul); VEH.push(haul);
    { const paint = surf(R, { color: '#6f7a88', rough: 0.3, metal: 0.4 }), g = haul;
      add(g, new THREE.BoxGeometry(2.7, 0.45, 6.6), dark, 0, 0.78, 0);
      add(g, new THREE.BoxGeometry(2.5, 2.2, 3.0), paint, 0, 2.1, 1.5);
      add(g, new THREE.BoxGeometry(2.5, 1.2, 0.9), paint, 0, 1.6, 3.3);
      add(g, new THREE.BoxGeometry(2.5, 0.9, 0.9), paint, 0, 2.45, 3.05, -0.55);
      add(g, new THREE.BoxGeometry(2.3, 0.55, 0.04), glass, 0, 2.6, 3.33, -0.55);
      for (const x of [-1.26, 1.26]) { add(g, new THREE.BoxGeometry(0.03, 0.06, 6.4), runM, x, 1.06, 0); add(g, new THREE.BoxGeometry(0.03, 0.5, 1.2), glass, x, 2.55, 2.3); }
      for (const x of [-0.85, 0.85]) add(g, new THREE.BoxGeometry(0.34, 0.18, 0.04), head, x, 1.4, 3.76);
      add(g, new THREE.BoxGeometry(1.6, 0.3, 2.2), dark, 0, 3.35, 1.2);
      add(g, new THREE.BoxGeometry(2.7, 0.12, 3.2), steel, 0, 1.06, -1.6);
      for (const z of [2.8, 2.0, 1.2, -1.0, -1.8, -2.6]) for (const x of [-1.15, 1.15]) wheel(g, 0.42, 0.2, x, 0.42, z);
      for (let i = 0; i < 6; i++) crate(g, 0.82, (i % 2 - 0.5) * 1.0, 1.54, -0.55 - Math.floor(i / 2) * 1.0);
      for (const x of [-1.0, 1.0]) add(g, new THREE.BoxGeometry(0.3, 0.12, 0.04), tail, x, 0.95, -3.31); }
    [[scooter, 0.9, 2.2], [truck, 2.6, 5.0], [haul, 3.0, 7.2]].forEach(([g, w, d]) => { const b = contact(w, d, { k: 0.82 }); b.position.set(g.position.x, 0.004, g.position.z); scene.add(b); });
    const mirrors = VEH.map((g) => { const m = mirrorOf(g); const w = new THREE.Group(); w.scale.y = -1; w.add(m); scene.add(w); return m; });
    const sCrateM = mirrors[0].children[scooter.children.indexOf(sCrate)];
    // bay signs hanging from the ceiling
    const signM = surf(R, { color: '#0c0f14', rough: 0.4 });
    const signs = [['小模型', scooter, 0], ['中模型', truck, 1], ['大模型', haul, 2]].map(([txt, g, k]) => {
      const grp = new THREE.Group(); grp.position.set(g.position.x, 3.85, 4.2); scene.add(grp);
      add(grp, new THREE.BoxGeometry(1.45, 0.52, 0.05), signM, 0, 0, 0);
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.03), new THREE.MeshBasicMaterial({ color: V(C.MODEL, 3), fog: false, transparent: true, opacity: 0.4 })); edge.position.set(0, -0.27, 0.03); grp.add(edge);
      const wl = CEIL - 3.85 - 0.26; for (const s of [-1, 1]) add(grp, new THREE.CylinderGeometry(0.008, 0.008, wl, 4), dark, s * 0.6, 0.26 + wl / 2, 0);
      const tx = ctx.text(txt, { size: 96, weight: 700, color: '#f2f4f8', align: 'center', valign: 'middle', shadow: 0 }); const t3 = tx.in3D(0.0038, { gain: 2.2 }); t3.position.set(0, 0.02, 0.035); grp.add(t3);
      return { edge, k, grp };
    });

    const powU = { value: 0 }, dialOn = { value: 0 };
    // ---------------- thinking-effort dial (console, rises from a floor hatch in beat 2)
    const con = new THREE.Group(); con.position.set(3.1, 0, 5.4); con.rotation.y = -0.4; scene.add(con);
    add(con, new THREE.BoxGeometry(1.1, 1.0, 0.7), surf(R, { color: '#22262d', rough: 0.45, metal: 0.5 }), 0, 0.5, 0);
    add(con, new THREE.BoxGeometry(1.2, 0.06, 0.8), surf(R, { color: '#14171c', rough: 0.35, uniforms: { uTex: { value: dialT.tex }, uOn: dialOn }, decl: 'uniform sampler2D uTex; uniform float uOn;', frag: `if(vL.y>.02){ vec2 uv=vec2(vL.x/1.2+.5,.5-vL.z/.8); vec4 tx=texture(uTex,uv); em=tx.rgb*2.2*uOn; alb=mix(alb,vec3(.02),tx.a); }` }), 0, 1.04, 0, 0.42);
    const knobG = new THREE.Group(); knobG.position.set(0, 1.1, 0.02); knobG.rotation.x = 0.42; con.add(knobG);
    const knob = add(knobG, new THREE.CylinderGeometry(0.24, 0.26, 0.16, 48), surf(R, { color: '#b9bec6', rough: 0.22, metal: 1, frag: `float a=atan(vL.z,vL.x); alb*=.85+.15*step(.5,fract(a*24./6.2832));` }), 0, 0.07, 0);
    const knobTip = add(knob, new THREE.BoxGeometry(0.03, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: V(C.MODEL, 8), fog: false }), 0, 0.08, -0.09);
    const dialLab = ctx.text('思考強度', { size: 64, weight: 700, color: '#eef2f6', align: 'center', valign: 'middle', shadow: 0 }); const dl3 = dialLab.in3D(0.0034, { gain: 2.4 }); dl3.position.set(0, 0.62, 0.36); con.add(dl3);
    const conS = contact(1.6, 1.2, { k: 0.75 }); conS.position.set(3.1, 0.004, 5.4); conS.rotation.z = -0.4; scene.add(conS);

    // ---------------- two meters (left foreground): subscription fuel card + API pump counter
    const meters = new THREE.Group(); meters.position.set(-3.2, 0, 7.2); meters.rotation.y = 0.3; scene.add(meters);
    const cab = surf(R, { color: '#1d2128', rough: 0.4, metal: 0.4 });
    const face = (tex) => surf(R, { color: '#0a0c10', rough: 0.2, uniforms: { uTex: { value: tex }, uOn: powU }, decl: 'uniform sampler2D uTex; uniform float uOn;', frag: `vec4 tx=texture(uTex,vUv); em=tx.rgb*2.8*uOn; alb=vec3(.02);` });
    const mk = (x, tex) => { const g = new THREE.Group(); g.position.x = x; meters.add(g);
      add(g, new THREE.BoxGeometry(1.15, 1.95, 0.62), cab, 0, 0.975, 0); add(g, new THREE.BoxGeometry(1.25, 0.1, 0.72), steel, 0, 2.0, 0); add(g, new THREE.BoxGeometry(1.2, 0.08, 0.68), dark, 0, 0.04, 0);
      add(g, new THREE.PlaneGeometry(0.98, 1.22), face(tex), 0, 1.25, 0.322); add(g, new THREE.BoxGeometry(1.05, 1.3, 0.02), steel, 0, 1.25, 0.31); return g; };
    const mSub = mk(-0.72, subT.tex), mApi = mk(0.72, apiT.tex);
    const card = add(mSub, new THREE.BoxGeometry(0.42, 0.26, 0.012), surf(R, { color: C.HUMAN, rough: 0.35, emissive: [C.HUMAN, 0.25] }), 0.0, 0.42, 0.33); card.rotation.x = -0.05;
    add(mSub, new THREE.BoxGeometry(0.5, 0.03, 0.04), dark, 0, 0.5, 0.315);
    add(mApi, new THREE.BoxGeometry(0.12, 0.34, 0.14), dark, 0.62, 1.0, 0.1);
    add(mApi, new THREE.TorusGeometry(0.42, 0.03, 8, 24, Math.PI), dark, 0.6, 0.6, 0.1, 0, Math.PI / 2, 0);
    const mS = contact(3.2, 1.3, { k: 0.8 }); mS.position.set(-3.2, 0.004, 7.2); mS.rotation.z = 0.3; scene.add(mS);
    R.light(4, { p: [-2.6, 3.6, 10.2], d: [-0.15, -1, -0.9], color: '#fff4e6', I: 0, outer: 40, inner: 18, soft: 0.2 });
    R.light(5, { p: [2.4, 3.6, 8.8], d: [0.1, -1, -0.6], color: '#fff4e6', I: 0, outer: 40, inner: 18, soft: 0.2 });

    const dust = motes(R, { count: 500, box: [16, 6, 12], center: [0, 3, 0], size: [0.006, 0.016], gain: 0.25, seed: 21, drift: [0.03, 0.05, 0.02] }); scene.add(dust);

    // ---------------- camera
    const cut = rig(cam, [
      { p: [3.4, 1.0, 13.5], t: [0.2, 1.6, -3], fov: 50 },
      { p: [-3.6, 1.5, 6.5], t: [-3.0, 2.5, -3.0], fov: 42 },
      { p: [1.4, 1.75, 10.2], t: [1.5, 2.3, -5.0], fov: 44 },
      { p: [-1.6, 0.95, 15.0], t: [-6.2, 1.05, 4.4], fov: 30, ease: 3 },
    ], { drift: (s, P) => { P.x += Math.sin(s.t * 0.15) * 0.25; P.y += Math.sin(s.t * 0.12) * 0.08; const k3 = s.k(3, 0, 11, E.lin); P.x -= k3 * 0.2; P.z -= k3 * 0.7; } });

    const sh = shell(ctx, st, 'garage');

    return {
      update(s) {
        const t = s.t; U.uT.value = t; dust.U.uT.value = t;
        let b = 0; for (let i = s.n - 1; i >= 0; i--) if (s.p[i] > 0) { b = i; break; }
        const tb = s.at(b);
        const ARR = [1.6, 2.4, 3.2];
        const easyF = ARR.map((d) => s.k(0, 2.0, 2.0 + d, E.io2));
        const hardF = [Math.min(0.42, s.k(1, 0.5, 2.7, E.out2)), s.k(1, 0.6, 5.3, E.io2), s.k(1, 0.5, 4.4, E.io2)];
        const drop = s.k(1, 2.0, 3.0, E.in2);
        const q = s.k(2, 0.6, 5.2, E.io2);
        // ---- map
        const mapDim = 1 - 0.55 * s.k(3, 0, 1.5);
        mapM.uniforms.uG.value = 2.0 * mapDim; floorM.uniforms.uMapG.value = mapDim;
        mapT.draw(b + ':' + tb.toFixed(2), (c) => {
          c.drawImage(base, 0, 0);
          if (b === 0) {
            drawRoute(c, easy, easyL, 1, { color: 'rgba(220,230,240,0.35)', w: 4, glow: 0, dash: [10, 10] });
            drawRoute(c, easy, easyL, Math.max(...easyF), { color: C.MODEL, w: 9, glow: 24 });
            pin(c, SP, '車庫', C.HUMAN); pin(c, DA, '目的地', '#e8eef6');
            [2, 1, 0].forEach((k) => { const f = easyF[k]; if (f > 0) marker(c, at(easy, easyL, f), k, k ? '#bfeff6' : '#ffffff', f >= 1 ? clamp((tb - 2 - ARR[k]) / 0.8) : 0); });
          } else if (b === 1) {
            drawRoute(c, hard, hardL, 1, { color: 'rgba(220,230,240,0.3)', w: 4, glow: 0, dash: [10, 10] });
            drawRoute(c, hard, hardL, Math.max(hardF[1], hardF[2]), { color: C.MODEL, w: 9, glow: 24 });
            pin(c, SP, '車庫', C.HUMAN); pin(c, DB, '目的地', '#e8eef6');
            c.font = cfont(500, 26); c.fillStyle = 'rgba(200,215,230,0.6)'; c.textAlign = 'center'; c.fillText('山路', 700, 330);
            const sp = at(hard, hardL, hardF[0]);
            c.globalAlpha = drop; c.fillStyle = C.UNCHOSEN; for (let i = 0; i < 6; i++) { const a = drop * (0.4 + i * 0.12); c.fillRect(sp[0] - 14 + (i % 3) * 12 * a, sp[1] + 14 + Math.floor(i / 3) * 12 * a + i * 3 * a, 9, 9); } c.globalAlpha = 1;
            marker(c, sp, 0, drop > 0.5 ? C.UNCHOSEN : '#ffffff');
            marker(c, at(hard, hardL, hardF[1]), 1, '#bfeff6', hardF[1] >= 1 ? clamp((tb - 5.3) / 0.6) : 0);
            marker(c, at(hard, hardL, hardF[2]), 2, '#bfeff6', hardF[2] >= 1 ? clamp((tb - 4.4) / 0.8) : 0);
          } else {
            pin(c, SP, '車庫', C.HUMAN); pin(c, DB, '目的地', '#e8eef6');
            const scan = b === 2 ? clamp((tb - 0.3) / 1.2) : 1;
            for (let k = 0; k < 3; k++) { const alt = smoothPts(optK.map((p, i) => [p[0] + offs[i][0] * (1 - q) * (k % 2 ? -0.7 : 1.3), p[1] + offs[i][1] * (1 - q) * (0.7 + k * 0.45)]), 10); drawRoute(c, alt, polyLen(alt), scan, { color: C.UNCHOSEN, w: 2, glow: 0, alpha: 0.45 * q }); }
            const pts = smoothPts(optK.map((p, i) => [p[0] + offs[i][0] * (1 - q), p[1] + offs[i][1] * (1 - q)]), 20); const L = polyLen(pts);
            drawRoute(c, pts, L, scan, { color: q < 0.5 ? '#c6ccd4' : C.MODEL, w: lerp(4, 7, q), glow: lerp(4, 22, q), dash: q < 0.35 ? [14, 10] : null });
          }
        });
        // ---- departure clock: the minute hand moves later as thinking time grows
        const mins = q * 0.34;
        clockT.draw(mins.toFixed(3), (c) => {
          c.save(); c.translate(128, 128); c.strokeStyle = 'rgba(20,24,30,1)'; c.fillStyle = 'rgba(20,24,30,1)';
          for (let i = 0; i < 60; i++) { c.save(); c.rotate(i / 60 * Math.PI * 2); c.lineWidth = i % 5 ? 2 : 6; c.beginPath(); c.moveTo(0, -112); c.lineTo(0, i % 5 ? -104 : -92); c.stroke(); c.restore(); }
          if (mins > 0.003) { c.strokeStyle = C.MODEL; c.globalAlpha = 0.9; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 80, -Math.PI / 2, -Math.PI / 2 + mins * Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
          c.strokeStyle = 'rgba(20,24,30,1)'; c.lineCap = 'round';
          c.save(); c.rotate(Math.PI * 2 * (10 / 12 + mins / 12)); c.lineWidth = 10; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -58); c.stroke(); c.restore();
          c.save(); c.rotate(Math.PI * 2 * mins); c.lineWidth = 6; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -92); c.stroke(); c.restore();
          c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.restore();
        });
        // ---- dial
        knob.rotation.y = lerp(1.9, -1.9, q);
        dialT.draw(q.toFixed(3), (c, W, Hh) => {
          const cx = W / 2, cy = Hh * 0.5, r = 112; c.lineCap = 'round'; const a0 = Math.PI * 0.5 + 0.45, span = Math.PI * 2 - 0.9;
          c.strokeStyle = 'rgba(200,210,220,0.25)'; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, r, a0, a0 + span); c.stroke();
          for (let i = 0; i <= 10; i++) { const a = a0 + i / 10 * span; c.strokeStyle = i / 10 <= q + 1e-3 ? C.MODEL : 'rgba(200,210,220,0.5)'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18)); c.lineTo(cx + Math.cos(a) * (r + 34), cy + Math.sin(a) * (r + 34)); c.stroke(); }
          if (q > 0.002) { c.strokeStyle = C.MODEL; c.shadowColor = C.MODEL; c.shadowBlur = 20; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, r, a0, a0 + q * span); c.stroke(); c.shadowBlur = 0; }
          c.font = cfont(700, 30); c.fillStyle = '#dfe6ee'; c.textAlign = 'center'; c.fillText('低', cx - 170, cy + 120); c.fillText('高', cx + 170, cy + 120);
        });
        // ---- meters (hero beat)
        const on3 = b === 3;
        let fuel = 1, wait = 0;
        if (on3) { fuel = 1 - s.k(3, 1.0, 4.2, E.io2); wait = clamp((tb - 4.2) / 3.0); if (tb > 7.2) fuel = s.k(3, 7.2, 8.6, E.io2); if (tb > 8.6) fuel = 1 - 0.35 * s.k(3, 8.6, 11, E.lin); }
        const pump = on3 ? Math.max(0, tb - 1.0) * 37.3 + Math.max(0, tb - 1.0) ** 1.6 * 9 : 0;
        subT.draw([fuel.toFixed(3), wait.toFixed(2), on3 | 0].join(), (c, W, Hh) => {
          c.fillStyle = '#0b0f15'; c.fillRect(0, 0, W, Hh);
          c.font = cfont(700, 64); c.fillStyle = '#f2f4f8'; c.textAlign = 'center'; c.fillText('訂閱', W / 2, 92);
          c.font = cfont(400, 26); c.fillStyle = 'rgba(210,216,226,0.75)'; c.fillText('月費・有上限', W / 2, 134);
          const cx = W / 2, cy = 360, r = 160, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2; c.lineCap = 'round';
          c.strokeStyle = 'rgba(220,226,236,0.18)'; c.lineWidth = 26; c.beginPath(); c.arc(cx, cy, r, a0, a1); c.stroke();
          const empty = fuel < 0.04;
          c.strokeStyle = C.HUMAN; c.shadowColor = C.HUMAN; c.shadowBlur = 24; c.lineWidth = 26; if (fuel > 0.005) { c.beginPath(); c.arc(cx, cy, r, a0, a0 + (a1 - a0) * fuel); c.stroke(); } c.shadowBlur = 0;
          c.font = cfont(700, 34); c.fillStyle = 'rgba(230,235,242,0.85)'; c.fillText('空', cx - r * 0.95, cy + r * 0.78); c.fillText('滿', cx + r * 0.95, cy + r * 0.78);
          const na = a0 + (a1 - a0) * fuel; c.strokeStyle = '#f4f1ea'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(na) * (r - 34), cy + Math.sin(na) * (r - 34)); c.stroke(); c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(cx, cy, 12, 0, 7); c.fill();
          const wa = on3 && empty ? Math.min(1, wait * 6) : 0;
          if (wa > 0) { const wy = 560; c.globalAlpha = wa; c.strokeStyle = 'rgba(230,235,242,0.9)'; c.lineWidth = 5; c.beginPath(); c.arc(cx - 86, wy, 30, 0, 7); c.stroke();
            c.strokeStyle = C.HUMAN; c.lineWidth = 7; c.beginPath(); c.arc(cx - 86, wy, 30, -Math.PI / 2, -Math.PI / 2 + wait * Math.PI * 2); c.stroke();
            c.strokeStyle = 'rgba(230,235,242,0.9)'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 86, wy); c.lineTo(cx - 86 + Math.sin(wait * 12) * 18, wy - Math.cos(wait * 12) * 18); c.stroke();
            c.font = cfont(700, 36); c.fillStyle = '#f2f4f8'; c.textAlign = 'left'; c.fillText('等重置', cx - 40, wy + 13); c.globalAlpha = 1; }
        });
        apiT.draw(pump.toFixed(2) + ':' + (on3 | 0), (c, W, Hh) => {
          c.fillStyle = '#0b0f15'; c.fillRect(0, 0, W, Hh);
          c.font = cfont(700, 64); c.fillStyle = '#f2f4f8'; c.textAlign = 'center'; c.fillText('API', W / 2, 92);
          c.font = cfont(400, 26); c.fillStyle = 'rgba(210,216,226,0.75)'; c.fillText('用多少・扣多少', W / 2, 134);
          const n = 6, dw = 66, dh = 120, x0 = W / 2 - n * dw / 2, y0 = 250;
          c.fillStyle = '#05070a'; rrect(c, x0 - 14, y0 - 14, n * dw + 28, dh + 28, 14); c.fill();
          c.save(); c.beginPath(); c.rect(x0, y0, n * dw, dh); c.clip();
          for (let i = 0; i < n; i++) { const place = 10 ** (n - 1 - i); const v = pump / place; const d = Math.floor(v) % 10; let f = v - Math.floor(v); f = f > 0.75 ? (f - 0.75) / 0.25 : 0; if (i < n - 1) { const lower = (pump / (place / 10)) % 10; f = lower > 9 ? lower - 9 : 0; }
            const x = x0 + i * dw; c.fillStyle = i % 2 ? '#10151d' : '#0d1219'; c.fillRect(x + 2, y0, dw - 4, dh);
            c.font = cfont(600, 92, 'mono'); c.textAlign = 'center'; c.fillStyle = C.MODEL; c.shadowColor = C.MODEL; c.shadowBlur = 14;
            c.fillText(String(d), x + dw / 2, y0 + dh * 0.8 - f * dh); c.fillText(String((d + 1) % 10), x + dw / 2, y0 + dh * 1.8 - f * dh); c.shadowBlur = 0; }
          const g = c.createLinearGradient(0, y0, 0, y0 + dh); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.75)'); c.fillStyle = g; c.fillRect(x0, y0, n * dw, dh); c.restore();
          const fy = 500; c.strokeStyle = 'rgba(230,235,242,0.85)'; c.lineWidth = 4; c.beginPath(); c.arc(W / 2, fy, 52, 0, 7); c.stroke();
          for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + pump * 0.05; c.strokeStyle = C.MODEL; c.lineWidth = 8; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * 14, fy + Math.sin(a) * 14); c.lineTo(W / 2 + Math.cos(a) * 44, fy + Math.sin(a) * 44); c.stroke(); }
        });
        R.light(5, { color: '#fff4e6', I: 12 * s.k(2, 0, 1.2) * (1 - s.k(3, 0, 1)) });
        const rise = b >= 2 ? E.out3(s.k(2, 0, 1.1, E.lin)) : 0; con.visible = rise > 0; con.position.y = -1.15 * (1 - rise); conS.visible = rise > 0.9;
        dialOn.value = s.k(2, 0.6, 1.0); dialLab.alpha = dialOn.value; dialLab.show(dialOn.value > 0 ? 1 : 0, { style: 'fade' });
        powU.value = Math.max(s.k(3, 0.2, 0.5) * (0.85 + 0.15 * Math.sin(Math.PI * s.k(3, 0.2, 0.9, E.lin) * 5)), 0);
        R.light(4, { color: '#fff4e6', I: 14 * s.k(3, 0, 1.4) });
        head.color.copy(V('#f2f6ff', b === 0 ? 2 + 16 * s.k(0, 1.6, 2.2) : 18));
        card.position.y = 0.42 + (on3 ? 0.05 * Math.sin(Math.PI * clamp((tb - 7.0) / 0.6)) : 0);
        // ---- scooter cargo falls in beat 1 and turns grey
        const fall = s.k(1, 2.0, 3.0, E.in2), land = s.k(1, 3.0, 3.5, E.out2);
        sCrate.position.set(-0.75 * fall - 0.2 * land, Math.max(0.21, 1.2 - 1.0 * fall), -0.78 - 0.25 * fall); sCrate.rotation.set(-0.3 * fall, 0.5 * fall, 1.2 * fall + 0.37 * land);
        dropU.uK.value = s.k(1, 2.3, 3.4);
        sCrateM.position.copy(sCrate.position); sCrateM.rotation.copy(sCrate.rotation);
        signs.forEach(({ edge, k, grp }) => { grp.position.y = 3.85 + 1.7 * E.io2(s.k(2, 0, 1.4, E.lin)); const arr = b === 0 ? (easyF[k] >= 1 ? 1 : 0) : b === 1 ? (k === 0 ? 0 : (k === 2 ? hardF[2] : hardF[1]) >= 1 ? 1 : 0) : 0; edge.material.opacity = 0.25 + 0.75 * arr; edge.material.color.copy(V(b === 1 && k === 0 && drop > 0.5 ? C.UNCHOSEN : C.MODEL, 3 + 5 * arr)); });
        cut(s); R.setCam(cam);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
