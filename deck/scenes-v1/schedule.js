// Scene · 記憶與排程. A dim machine hall: a glass core on a pedestal, a tall bookshelf outside it, a split-flap board.
// b0: memory lives outside — a few books glow warm and fly onto a little flatbed that rolls up to the core (context).
// b1: the core sits dark; a torch searches it — there is no switch (「沒有開關」).
// b2 (hero): the split-flap board 「排程」 flips to 08:00; a warm pulse runs down the cable; the core lights cyan and works.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles, makeThread } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, std, V } from './lib/kit.js';
import { C } from './lib/palette.js';
import { canvasTex, font, contact, label, sprite } from './lib/paper-kit.js';

const S = byId('schedule');
const CORE = new THREE.Vector3(0.7, 1.75, 0);
const CH = ' 0123456789:整理報表檔案週會議郵件';
const ci = (c) => Math.max(0, CH.indexOf(c));

export const schedule = {
  id: 'schedule', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 36, near: 0.05, far: 400, clear: 0x040406,
      look: { exposure: 1.0, bloom: 0.75, threshold: 0.95, contrast: 1.1, saturation: 0.98, vignette: 0.45, grain: 0.045, halation: 0.5, warm: 0.05, lift: [0.01, 0.011, 0.018] } });
    const { scene, cam } = st;
    const L = lights(scene, { sky: '#4a5470', ground: '#141214', sun: '#ffcf9a', sunI: 1.5, hemiI: 0.3, dir: [-0.45, 0.75, 0.48], fog: '#06070a', density: 0.06 });
    const U = L.U;
    const cU = { uOn: { value: 0 }, uIdle: { value: 0.1 }, uTorch: { value: new THREE.Vector3(3, 2, 3) }, uTorchI: { value: 0 } };

    // ---------- floor (polished concrete catching the core's light) + back wall
    const fU = { ...U, ...cU, uCore: { value: CORE } };
    const VS = `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: fU, vertexShader: VS,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform float uOn,uIdle; uniform vec3 uCore; ${NOISE} ${LIT_GLSL}
        void main(){ vec2 p=vW.xz; float n=fbm(p*.35), n2=vnoise(p*14.); vec2 g=abs(fract(p/3.)-.5); float seam=smoothstep(.006,.0,min(g.x,g.y)*3.-.0);
          vec3 alb=vec3(.05,.048,.047)*(.7+.5*n)*(.92+.16*n2)*(1.-seam*.5); vec3 N=vec3(0.,1.,0.); vec3 V=normalize(uCam-vW);
          vec3 c=alb*(uGndC*.6+uSkyC*.35+uSunC*max(dot(N,uSunDir),0.)*.45*exp(-dot(p-vec2(-3.,0.),p-vec2(-3.,0.))*.03));
          vec2 d=p-uCore.xz; float r2=dot(d,d); float on=uOn+uIdle; c+=vec3(.06,.42,.52)*on*(exp(-r2*.5)*.35+exp(-r2*.06)*.08)*(.7+.3*n);
          vec3 R=reflect(-V,N); vec3 tc=normalize(uCore-vW); c+=vec3(.2,.85,1.)*on*pow(max(dot(R,tc),0.),60.)*.8*(.5+.5*n2);
          o=vec4(fogit(c,vW),1.); }` }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: fU, vertexShader: VS,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform float uOn,uIdle; uniform vec3 uCore; ${NOISE} ${LIT_GLSL}
        void main(){ vec2 p=vW.xy; float n=fbm(p*.4); float rib=smoothstep(.0,.08,abs(fract(p.x/2.4)-.5)-.42); vec3 alb=vec3(.035,.035,.04)*(.7+.5*n)*(1.-rib*.4);
          vec3 c=alb*(uSkyC*.5+uSunC*.25*exp(-dot(p-vec2(-4.,4.),p-vec2(-4.,4.))*.02)); vec2 d=p-uCore.xy; c+=vec3(.05,.3,.38)*(uOn+uIdle*.5)*exp(-dot(d,d)*.04)*.25;
          o=vec4(fogit(c,vW),1.); }` }));
    back.position.set(0, 6, -6); scene.add(back);

    // ---------- the core: pedestal, glass sphere, gyro rings
    const steel = std('#3a3f47', { roughness: 0.35, metalness: 0.85 }), dsteel = std('#16181c', { roughness: 0.5, metalness: 0.6 });
    const brass = std('#a58a5a', { roughness: 0.32, metalness: 1 });
    const ped = new THREE.Group(); ped.position.set(CORE.x, 0, CORE.z); scene.add(ped);
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.9, 48), dsteel); p1.position.y = 0.45; ped.add(p1);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 48), steel); p2.position.y = 0.92; ped.add(p2);
    const p3 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.3, 32), steel); p3.position.y = 1.08; ped.add(p3);
    const pedSh = contact(2.6, 2.6, 0.75, 0.5); pedSh.mesh.position.y = 0.003; ped.add(pedSh.mesh);
    const coreU = { ...U, ...cU };
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 64, 32), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: coreU,
      vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW,vN,vL; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vL=position; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW,vN,vL; out vec4 o; uniform float uOn,uIdle,uTorchI; uniform vec3 uTorch; ${NOISE} ${LIT_GLSL}
        void main(){ vec3 N=normalize(vN); vec3 V=normalize(uCam-vW); float fr=pow(1.-max(dot(N,V),0.),3.);
          vec3 q=vL*2.2; float t=uT*.6; float f=fbm(q+vec3(0.,t,t*.5)+fbm(q*1.7-t)*1.2); float veins=smoothstep(.5,.56,f)*smoothstep(.62,.56,f);
          float depth=max(dot(N,V),0.); float on=uOn;
          vec3 inner=vec3(.25,.95,1.2)*(.35+1.6*pow(depth,2.))*(.6+.8*f)+vec3(.8,1.,1.)*veins*3.;
          vec3 c=vec3(.012,.014,.018)+inner*on*1.6+vec3(.1,.45,.55)*uIdle*(.3+depth*.6)*(.7+.6*f);
          vec3 R=reflect(-V,N); float env=smoothstep(-.1,.6,R.y)*(.5+.5*sin(R.x*6.)*sin(R.z*5.)); c+=uSunC*pow(max(dot(R,uSunDir),0.),120.)*.5+vec3(.05,.055,.065)*fr*(.4+env);
          vec3 tl=normalize(uTorch-vW); c+=vec3(1.,.95,.85)*uTorchI*(pow(max(dot(R,tl),0.),300.)*3.+pow(max(dot(R,tl),0.),20.)*.08);
          c+=vec3(.3,.9,1.)*fr*on*1.4;
          o=vec4(fogit(c,vW),1.); }` }));
    core.position.copy(CORE); scene.add(core);
    const halo = sprite(C.MODEL, 3.6, 0); halo.mesh.position.copy(CORE); scene.add(halo.mesh);
    const rings = [0.82, 0.93, 1.04].map((r, i) => { const g = new THREE.Group(); g.position.copy(CORE); scene.add(g); const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022 + i * 0.004, 12, 96), i === 1 ? steel : brass); g.add(m);
      for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), steel); const a = k / 6 * Math.PI * 2; b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.add(b); }
      g.rotation.set([1.2, 0.3, -0.5][i], [0.2, 1.1, -0.7][i], [0, 0.4, 0.9][i]); return { g, m }; });
    const coreLight = new THREE.PointLight(V(C.MODEL), 0, 9, 1.6); coreLight.position.copy(CORE); scene.add(coreLight);
    const torch = new THREE.SpotLight(V('#fff1dc'), 0, 9, 0.2, 0.6, 1.2); scene.add(torch); scene.add(torch.target); torch.target.position.copy(CORE);
    // where a switch would be: an empty dashed outline + label
    const dash = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.34, 0.5)), new THREE.LineDashedMaterial({ color: V('#d9dde6', 1.4), dashSize: 0.045, gapSize: 0.03, transparent: true, opacity: 0 }));
    dash.computeLineDistances(); scene.add(dash);
    const sdir = new THREE.Vector3(0.42, 0, 0.91).normalize(); dash.position.set(CORE.x + sdir.x * 0.75, 0.5, CORE.z + sdir.z * 0.75); dash.lookAt(dash.position.clone().add(sdir));
    const noSw = label(ctx, '沒有開關', { size: 58, weight: 700, color: '#e8ebf1' }, 0.0042, 1.6); scene.add(noSw.g); noSw.g.position.set(CORE.x + 1.55, 0.62, CORE.z + 1.1); noSw.g.rotation.y = 0.42;
    const noLine = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.006, 0.006), new THREE.MeshBasicMaterial({ color: V('#d9dde6', 1.2), transparent: true, opacity: 0 })); scene.add(noLine);
    noLine.position.set(CORE.x + 1.0, 0.56, CORE.z + 0.92); noLine.rotation.y = 0.42;

    // ---------- bookshelf (memory, outside the core)
    const SH = new THREE.Group(); SH.position.set(-4.0, 0, -1.6); SH.rotation.y = 0.55; scene.add(SH);
    const wood = std('#3a2618', { roughness: 0.7 }), woodD = std('#24170f', { roughness: 0.8 });
    const sw = 2.6, sd = 0.5, shh = 5.4;
    const wb = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); SH.add(o); };
    wb(0.08, shh, sd, -sw / 2, shh / 2, 0, wood); wb(0.08, shh, sd, sw / 2, shh / 2, 0, wood); wb(sw, shh, 0.04, 0, shh / 2, -sd / 2, woodD);
    const LV = [0.1, 0.98, 1.86, 2.74, 3.62, 4.5, 5.38]; LV.forEach((y) => wb(sw + 0.08, 0.06, sd, 0, y, 0, wood));
    const R = rng(33); const books = []; const PICK = [[1, 7], [2, 4], [3, 9], [4, 5]];
    const pal = ['#6b2a24', '#24344f', '#4a4a2c', '#c9bda0', '#5a3a24', '#2e4a44', '#7a6a4a', '#3a2c3e', '#8a3a2a'];
    const picked = [];
    for (let s2 = 0; s2 < 6; s2++) { let x = -sw / 2 + 0.08; let k = 0;
      while (x < sw / 2 - 0.16) { const w = 0.06 + R() * 0.07, h = 0.52 + R() * 0.26, d = 0.3 + R() * 0.1; const col = pal[Math.floor(R() * pal.length)];
        const lean = x > sw / 2 - 0.5 && R() < 0.3 ? 0.18 : 0; const isPick = PICK.some(([a, b]) => a === s2 && b === k);
        const b = { x: x + w / 2, y: LV[s2] + 0.03 + h / 2, z: 0.02, w, h, d, col, lean, s: s2 };
        if (isPick) picked.push(b); else books.push(b); x += w + 0.004; k++; } }
    const bi = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', { roughness: 0.75 }), books.length);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler();
    books.forEach((b, i) => { mm.compose(new THREE.Vector3(b.x, b.y, b.z), qq.setFromEuler(ee.set(0, 0, -b.lean)), new THREE.Vector3(b.w, b.h, b.d)); bi.setMatrixAt(i, mm); bi.setColorAt(i, V(b.col).multiplyScalar(0.8 + R() * 0.3)); });
    SH.add(bi); SH.updateMatrixWorld(true);
    const shelfLamp = new THREE.SpotLight(V('#ffd2a0'), 26, 14, 0.5, 0.8, 1.4); shelfLamp.position.set(-2.0, 6.5, 3.0); shelfLamp.target.position.set(-4.0, 2.4, -1.4); scene.add(shelfLamp, shelfLamp.target);
    // the picked books: separate meshes that glow and fly
    const fly = picked.map((b, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), new THREE.MeshStandardMaterial({ color: V(b.col), roughness: 0.6, emissive: V(C.HUMAN), emissiveIntensity: 0 }));
      const w0 = SH.localToWorld(new THREE.Vector3(b.x, b.y, b.z)); scene.add(m); return { m, b, w0, i }; });
    const glowB = fly.map(() => { const g = sprite(C.HUMAN, 0.5, 0); scene.add(g.mesh); return g; });

    // ---------- the little flatbed (callback to the truck scene)
    const CART = new THREE.Group(); scene.add(CART);
    const paint = std('#b8401f', { roughness: 0.4, metalness: 0.3 });
    const cb = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); CART.add(o); return o; };
    cb(0.5, 0.42, 0.62, -0.62, 0.43, 0, paint); cb(0.46, 0.18, 0.6, -0.6, 0.55, 0, std('#0c1218', { roughness: 0.1, metalness: 0.8 })).position.x = -0.68;
    cb(1.05, 0.06, 0.66, 0.2, 0.3, 0, steel); cb(1.05, 0.12, 0.04, 0.2, 0.38, 0.31, steel); cb(1.05, 0.12, 0.04, 0.2, 0.38, -0.31, steel); cb(0.04, 0.12, 0.66, 0.72, 0.38, 0, steel);
    const wg = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16); wg.rotateX(Math.PI / 2); const wheels = [];
    for (const x of [-0.6, 0.45]) for (const z of [-0.32, 0.32]) { const w = new THREE.Mesh(wg, dsteel); w.position.set(x, 0.12, z); CART.add(w); wheels.push(w); }
    const hl = sprite('#fff2d8', 0.35, 0); hl.mesh.position.set(-0.88, 0.42, 0.18); CART.add(hl.mesh);
    const cartSh = contact(2.0, 1.0, 0.7, 0.45); cartSh.mesh.position.y = 0.003; CART.add(cartSh.mesh);
    const SLOT = [[0.0, 0.0], [0.3, 0.05], [0.0, 0.11], [0.35, 0.16]]; // [x, stack height] on the bed

    // ---------- split-flap board 「排程」
    const BRD = new THREE.Group(); BRD.position.set(3.7, 3.25, -1.0); BRD.rotation.y = -0.38; scene.add(BRD);
    const bb = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.9, 0.22), std('#121417', { roughness: 0.55, metalness: 0.4 })); BRD.add(bb);
    const bf = new THREE.Mesh(new THREE.BoxGeometry(3.62, 2.02, 0.16), std('#2a2d33', { roughness: 0.4, metalness: 0.8 })); bf.position.z = -0.05; BRD.add(bf);
    for (const x of [-1.3, 1.3]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 8), steel); rod.position.set(x, 2.95, 0); BRD.add(rod); }
    const brdT = label(ctx, '排程', { size: 90, weight: 700, color: C.HUMAN, align: 'left' }, 0.0036, 2.4); brdT.g.position.set(-1.55, 0.66, 0.115); BRD.add(brdT.g);
    const lampStrip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 0.05), new THREE.MeshBasicMaterial({ color: V('#ffe6c4', 4), fog: false })); lampStrip.position.set(0, 0.92, 0.14); BRD.add(lampStrip);
    const atlas = canvasTex(2048, 320, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      [...CH].forEach((c, i) => { const col = i % 16, row = Math.floor(i / 16); const isD = /[0-9:]/.test(c); g.font = isD ? font(600, 150, 'mono') : font(700, 112); g.fillText(c, col * 128 + 64, row * 160 + 84); }); });
    // modules: [x, y, w, h, seq, start]
    const MODS = [];
    const T0 = 2.4;
    const row1 = [['0'], ['7', '8'], [':'], ['5', '6', '7', '8', '9', '0'], ['9', '0']];
    row1.forEach((sq, i) => MODS.push({ x: -1.15 + i * 0.58, y: 0.0, w: 0.5, h: 0.74, seq: sq, t0: T0 + (i === 1 ? 0.18 : 0), dt: 0.1 }));
    const tgt = '整理報表'; const Rf = rng(8);
    [...tgt].forEach((c, i) => { const sq = [' ']; for (let k = 0; k < 4 + i; k++) sq.push('檔案週會議郵件報表整理'[Math.floor(Rf() * 11)]); sq.push(c); MODS.push({ x: -0.96 + i * 0.5, y: -0.66, w: 0.44, h: 0.44, seq: sq, t0: T0 + 0.5 + i * 0.12, dt: 0.11 }); });
    const NI = MODS.length * 3;
    const fA = new Float32Array(NI * 4), fB = new Float32Array(NI * 4);
    MODS.forEach((m, i) => { for (let k = 0; k < 3; k++) fA.set([m.x, m.y, m.w, m.h], (i * 3 + k) * 4); });
    const fg = new THREE.InstancedBufferGeometry(); const fq = new THREE.PlaneGeometry(1, 1); fq.translate(0, 0.5, 0); fg.index = fq.index; fg.setAttribute('position', fq.getAttribute('position')); fg.setAttribute('uv', fq.getAttribute('uv'));
    const aA = new THREE.InstancedBufferAttribute(fA, 4), aB = new THREE.InstancedBufferAttribute(fB, 4); aB.setUsage(THREE.DynamicDrawUsage);
    fg.setAttribute('iA', aA); fg.setAttribute('iB', aB); fg.instanceCount = NI; fg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    const flU = { ...U, tA: { value: atlas }, uLit: { value: 0.3 } };
    const flaps = new THREE.Mesh(fg, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: flU, side: THREE.DoubleSide,
      vertexShader: `${P3} in vec3 position; in vec2 uv; in vec4 iA,iB; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec2 vUv; out vec4 vB; out vec3 vW;
        void main(){ float hh=iA.w*.5-.006; vec3 p=vec3(position.x*(iA.z-.03),position.y*hh,0.); float kind=iB.y;
          if(kind<.5){ } else if(kind<1.5){ p.y=-p.y; } else { float a=iB.z; p=vec3(p.x,p.y*cos(a),p.y*sin(a)+.012); }
          p.xy+=iA.xy; p.z+=.115+(kind>1.5?.004:0.); vUv=vec2(uv.x,position.y); vB=iB; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec2 vUv; in vec4 vB; in vec3 vW; out vec4 o; uniform sampler2D tA; uniform float uLit; ${LIT_GLSL}
        void main(){ float kind=vB.y; float yy=vUv.y; bool front=gl_FrontFacing; float c0=vB.x; float tv;
          if(kind<.5) tv=.5+.5*yy; else if(kind<1.5) tv=.5-.5*yy; else { if(front) tv=.5+.5*yy; else { c0=vB.w; tv=.5-.5*yy; } }
          if(kind>1.5&&vB.z<=0.) discard;
          float col=mod(c0,16.), row=floor(c0/16.); vec2 uv=vec2((col+vUv.x)/16., 1.-(row+1.-tv)/2.);
          float g=texture(tA,uv).a; vec3 bg=vec3(.028,.03,.034)*(1.+.25*yy); float hinge=smoothstep(.0,.035,yy);
          float sh=kind>1.5?mix(1.,.45,sin(clamp(vB.z,0.,3.1416))):1.; sh*=kind>.5&&kind<1.5?.82:1.;
          vec3 c=mix(bg,vec3(.93,.9,.82)*1.15,g)*hinge*sh*(.35+uLit);
          o=vec4(fogit(c,vW),1.); }` }));
    flaps.frustumCulled = false; BRD.add(flaps);
    // cable from the board down to the pedestal, and the pulse that runs along it
    const cpts = [[3.2, 2.3, -0.75], [2.9, 1.2, -0.55], [2.5, 0.04, -0.2], [1.6, 0.04, 0.35], [1.25, 0.25, 0.42]];
    const ccurve = new THREE.CatmullRomCurve3(cpts.map((p) => new THREE.Vector3(...p)));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(ccurve, 80, 0.028, 8), std('#3a3d44', { roughness: 0.35, metalness: 0.5 })); scene.add(cable);
    const pulse = makeThread(cpts, { radius: 0.03, color: C.HUMAN, intensity: 14, seg: 300, halo: 5 }); pulse.U.uPulse.value = 0; scene.add(pulse.group);
    // the work: a cyan thread spiralling up out of the core + particles
    const sp = []; for (let i = 0; i <= 80; i++) { const u = i / 80, a = u * Math.PI * 2 * 2.6; sp.push([CORE.x + Math.cos(a) * (1.15 + u * 0.15), CORE.y - 0.35 + u * 1.75, CORE.z + Math.sin(a) * (1.15 + u * 0.15)]); }
    const work = makeThread(sp, { radius: 0.018, color: C.MODEL, intensity: 10, seg: 500, halo: 5 }); scene.add(work.group);
    const parts = makeParticles({ count: 380, box: [3.2, 4, 3.2], center: [CORE.x, CORE.y + 1.0, CORE.z], size: [0.015, 0.05], color: C.MODEL, color2: '#e8fbff', intensity: 6, seed: 12, drift: [0, 0.6, 0], twinkle: 1 });
    scene.add(parts.mesh);
    const dust = makeParticles({ count: 300, box: [14, 7, 8], center: [0, 3, 1], size: [0.01, 0.03], color: '#e8dccb', intensity: 0.8, seed: 3, drift: [0.04, 0.03, 0], twinkle: 0.5 });
    scene.add(dust.mesh);

    // ---------- camera
    const orbit = new THREE.Vector3();
    const cut = rig(cam, [
      { p: [-0.4, 2.2, 8.8], t: [-1.0, 1.15, -0.4], fov: 38 },
      { p: [2.9, 1.7, 4.4], t: [0.95, 1.05, 0.2], fov: 34, ease: 2.6 },
      { p: [1.2, 1.9, 9.6], t: [1.7, 1.4, -0.4], fov: 38, ease: 3.0 },
    ], { drift: (s, P, T) => {
      P.x += Math.sin(s.t * 0.17) * 0.12; P.y += Math.sin(s.t * 0.21) * 0.05;
      // b1: the camera circles the core, searching
      const a = (s.k(1, 0.2, 6, E.io2) - 0.5) * 0.9 * (1 - s.k(2, 0, 3, E.io3));
      orbit.set(P.x - CORE.x, 0, P.z - CORE.z); const ca = Math.cos(a), sa = Math.sin(a); P.x = CORE.x + orbit.x * ca - orbit.z * sa; P.z = CORE.z + orbit.x * sa + orbit.z * ca;
      P.z -= s.k(2, 3, 11, E.io2) * 0.9;
    } });

    const sh = shell(ctx, st, 'schedule');
    const tmp = new THREE.Vector3();

    return {
      update(s) {
        const t = s.t; U.uT.value = t; parts.U.uT.value = t; dust.U.uT.value = t; work.U.uT.value = t; pulse.U.uT.value = t;
        // ---- b0: books glow, fly to the flatbed; the flatbed rolls to the core
        const roll = s.k(0, 4.4, 5.9, E.io2);
        const cx = lerp(-1.75, -0.7, roll); CART.position.set(cx, 0, 1.45); CART.rotation.y = 0.12;
        wheels.forEach((w) => { w.rotation.z = -(cx + 1.75) / 0.12; });
        BRD.visible = cable.visible = s.p[2] > 0;
        hl.U.uI.value = 1.5 * s.k(0, 0, 1);
        fly.forEach((f, i) => {
          const gl = s.k(0, 0.9 + i * 0.2, 1.7 + i * 0.2, E.out2), go = s.k(0, 2.2 + i * 0.35, 3.4 + i * 0.35, E.io2);
          const [sx2, sy2] = SLOT[i]; tmp.set(sx2 + 0.05, 0.36 + sy2 + f.b.d * 0 + 0.03, 0).applyEuler(CART.rotation).add(CART.position);
          const p = new THREE.Vector3().lerpVectors(f.w0, tmp, go); p.y += Math.sin(Math.PI * go) * 1.3;
          f.m.position.copy(p);
          // upright on the shelf → lying flat on the bed
          f.m.rotation.set(0, lerp(SH.rotation.y, CART.rotation.y + 0.3 * (i - 1.5), go), lerp(0, Math.PI / 2, go)); f.m.rotation.x = lerp(0, Math.PI / 2, go) * 0;
          f.m.scale.setScalar(1);
          const pull = s.k(0, 1.7 + i * 0.2, 2.2 + i * 0.35, E.io2) * (1 - go); f.m.position.addScaledVector(new THREE.Vector3(Math.sin(SH.rotation.y), 0, Math.cos(SH.rotation.y)), pull * 0.28);
          f.m.material.emissiveIntensity = gl * (1.6 + 0.4 * Math.sin(t * 3 + i)) * (1 - s.k(1, 0, 1.5));
          glowB[i].mesh.position.copy(f.m.position); glowB[i].U.uI.value = gl * (1 - go * 0.5) * 1.6 * (1 - s.k(1, 0, 1.5));
        });
        // ---- core state
        const ignite = s.k(2, 5.4, 6.6, E.io2);
        cU.uIdle.value = 0.14 * (1 - s.k(1, 0.2, 1.6, E.io2)) * (1 - ignite) + 0.0;
        cU.uOn.value = ignite;
        halo.U.uI.value = ignite * 1.6 + cU.uIdle.value * 0.6;
        coreLight.intensity = ignite * 14 + cU.uIdle.value * 8;
        const ws = Math.max(0, s.at(2) - 5.6); const spin = ws - 0.9 * (1 - Math.exp(-ws / 0.9));
        rings.forEach((r, i) => { r.m.rotation.z = spin * [0.9, -1.3, 0.7][i]; r.m.rotation.x = spin * [0.2, 0.1, -0.3][i]; });
        // ---- b1: torch searches, finds no switch
        const tk = s.k(1, 0.4, 1.2, E.out2) * (1 - s.k(2, 0.5, 1.8));
        tmp.copy(cam.position); torch.position.copy(cam.position); torch.intensity = tk * 30; cU.uTorchI.value = tk;
        const sw = Math.sin(t * 0.9) * 0.35; torch.target.position.set(CORE.x + sw, lerp(1.6, 0.55, s.k(1, 2.2, 3.4, E.io2)), CORE.z);
        const na = s.k(1, 3.0, 3.8, E.lin) * (1 - s.k(2, 0, 0.8, E.lin));
        dash.material.opacity = na * 0.9; dash.visible = na > 0.01; noLine.material.opacity = na * 0.8; noLine.visible = na > 0.01;
        noSw.t.show(na, { style: 'fade' });
        // ---- b2: the board flips to 08:00, pulse, ignition
        const bt = s.p[2] > 0 ? s.at(2) : -1;
        flU.uLit.value = 0.25 + 0.75 * s.k(2, 0.4, 1.4, E.out2) + 0.2 * s.k(0, 0, 1);
        lampStrip.material.color.copy(V('#ffe6c4', 0.4 + 4 * s.k(2, 0.4, 1.4)));
        MODS.forEach((m, i) => {
          const n = m.seq.length; const tau = (bt - m.t0) / m.dt; let cur = m.seq[0], old = cur, nw = cur, a = 0;
          if (tau >= 0) { const k = Math.floor(tau); if (k >= n - 1) { cur = m.seq[n - 1]; old = nw = cur; } else { old = m.seq[k]; nw = m.seq[k + 1]; const ph = tau - k; a = Math.PI * E.in2(ph); } }
          const flipping = a > 0;
          fB.set([ci(flipping ? nw : cur), 0, 0, 0], (i * 3) * 4);          // top static
          fB.set([ci(flipping ? old : cur), 1, 0, 0], (i * 3 + 1) * 4);     // bottom static
          fB.set([ci(old), 2, flipping ? a : 0, ci(nw)], (i * 3 + 2) * 4); // the falling flap
        });
        aB.needsUpdate = true;
        const pd = s.k(2, 4.2, 5.5, E.in2); pulse.U.uA.value = pd > 0 && pd < 1 ? 1 : 0; pulse.set(Math.min(1, pd * 1.25), Math.max(0, pd * 1.25 - 0.28));
        work.set(s.k(2, 6.2, 10, E.io2)); work.U.uA.value = ignite;
        parts.U.uA.value = ignite;
        cut(s); U.uCam.value.copy(cam.position);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
