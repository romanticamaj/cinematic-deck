// Scene 14 · 收束：四個問題. Four questions orbit a glowing core as four labelled rings (memory, hands, keys, time).
// Hero: the rings collapse, the camera flies through the core and back to the cold open's white slide — this time every
// character shows its grey candidates, permanently. Close: the light turns warm.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { orb, makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { lin } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig, P3, std } from './lib/kit.js';
import { C } from './lib/palette.js';
import { makeSlide, voidSky } from './lib/bookends-slide.js';

const S = byId('return');
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SZ = -60; // where the slide hangs, behind the core
const RINGS = [
  { label: '它知道什麼', color: C.HUMAN, r: 2.1, tilt: 0.32, roll: 0.6, sp: 0.05, obj: 'page' },
  { label: '碰得到什麼', color: C.MODEL, r: 2.9, tilt: 0.22, roll: 0.15, sp: -0.035, obj: 'tile' },
  { label: '被允許做什麼', color: C.PERMISSION, r: 3.7, tilt: 0.28, roll: -0.12, sp: 0.027, obj: 'key' },
  { label: '能做多久', color: '#f2f4ff', r: 4.5, tilt: 0.18, roll: -0.28, sp: -0.02, obj: 'clock' },
];

export const ret = {
  id: 'return', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 38, look: { exposure: 1.0, bloom: 0.8, threshold: 1.0, knee: 0.6, contrast: 1.1, saturation: 1.04, vignette: 0.36, grain: 0.03, halation: 0.45, warm: 0.04, lift: [0.004, 0.006, 0.016] } });
    const { scene, cam } = st;
    const sky = voidSky({ top: '#020307', mid: '#05070f', glow: '#0c1220' }); scene.add(sky.mesh);
    scene.fog = new THREE.FogExp2(new THREE.Color(0.004, 0.005, 0.01), 0.01);

    // ---- the core: the same model at the centre of everything
    const coreU = { uT: { value: 0 }, uI: { value: 1 } };
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 6), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: coreU,
      vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,modelViewMatrix; uniform mat3 normalMatrix; out vec3 vP,vN,vV; void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${P3} in vec3 vP,vN,vV; out vec4 o; uniform float uT,uI; ${NOISE}
        void main(){ float n=fbm(vP*2.6+vec3(0.,uT*.25,uT*.1)); float f=pow(1.-max(dot(normalize(vN),normalize(vV)),0.),2.);
          vec3 cy=vec3(.11,.66,.79); vec3 c=mix(cy*1.5,vec3(1.,1.,1.)*3.,smoothstep(.45,.8,n))+cy*f*4.; o=vec4(c*uI,1.); }` }));
    scene.add(core);
    const halo = orb({ color: C.MODEL, size: 3.4, intensity: 1.2 }); scene.add(halo.mesh);
    const pl = new THREE.PointLight(new THREE.Color(...lin(C.MODEL)), 60, 30, 2); scene.add(pl);
    scene.add(new THREE.HemisphereLight(new THREE.Color(0.06, 0.07, 0.1), new THREE.Color(0.01, 0.01, 0.015), 1));
    const dust = makeParticles({ count: 700, box: [36, 18, 30], center: [0, 0, 0], size: [0.02, 0.07], color: '#bfeaff', color2: C.HUMAN, intensity: 2.2, seed: 21, drift: [0.05, 0.12, 0], twinkle: 1 });
    scene.add(dust.mesh);

    // ---- four rings with comets and orbiting objects, plus a 3D label each
    const ringG = (r) => { const g = new THREE.TorusGeometry(r, 0.022, 8, 220); g.rotateX(Math.PI / 2); return g; };
    const rings = RINGS.map((R, i) => {
      const g = new THREE.Group(); g.rotation.set(R.tilt, 0, R.roll, 'ZYX'); scene.add(g);
      const U = { uC: { value: new THREE.Vector3(...lin(R.color)) }, uH: { value: 0 }, uA: { value: 0 } };
      const m = new THREE.Mesh(ringG(R.r), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `${P3} in vec2 vUv; out vec4 o; uniform vec3 uC; uniform float uH,uA; void main(){ float x=fract((uH-vUv.x)*3.); float k=.35+exp(-x*9.)*3.5; o=vec4(uC*k*uA,1.); }` }));
      g.add(m);
      const col = lin(R.color), emis = new THREE.Color(...col);
      const objs = [0, 1, 2].map(() => {
        let o;
        if (R.obj === 'page') o = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.02), std('#f1ece2', { roughness: 0.8, emissive: emis, emissiveIntensity: 0.5 }));
        else if (R.obj === 'tile') o = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), std('#bfefff', { roughness: 0.2, metalness: 0.1, emissive: emis, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }));
        else if (R.obj === 'key') { o = new THREE.Group(); const km = std('#d8a24a', { roughness: 0.3, metalness: 0.9, emissive: emis, emissiveIntensity: 0.6 }); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 20), km); bow.position.x = -0.18; const sh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.05), km); sh.position.x = 0.06; const bit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.05), km); bit.position.set(0.19, -0.06, 0); o.add(bow, sh, bit); }
        else { o = new THREE.Group(); const face = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28), std('#e9ecf5', { roughness: 0.5, emissive: emis, emissiveIntensity: 0.6 })); face.rotation.x = Math.PI / 2; const hm = std('#15171d'); const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.01), hm); h1.position.set(0, 0.06, 0.025); const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.01), hm); h2.position.set(0.045, 0, 0.026); o.add(face, h1, h2); }
        g.add(o); return o;
      });
      const txt = ctx.text(R.label, { size: 64, weight: 700, color: R.color, align: 'left', valign: 'middle', shadow: 0 });
      const lab = txt.in3D(0.0082, { gain: R.color === C.MODEL ? 2.0 : 1.7 }); scene.add(lab);
      const anchor = new THREE.Vector3(R.r + 0.35, 0, 0).applyEuler(g.rotation);
      return { R, g, U, objs, txt, lab, anchor, i };
    });

    // ---- the cold-open slide, hung behind the core
    const SL = makeSlide(ctx); SL.group.position.set(0, 0, SZ); scene.add(SL.group);
    const warm = lin(C.HUMAN);
    const CPOS = [[0.95, 0], [-0.95, 0], [1.8, 0.2], [-1.8, 0.2]];

    const cut = rig(cam, [
      { p: [0.4, 1.6, 13.0], t: [1.0, -1.25, 0], fov: 38 },
      { p: [-9.5, -4.0, SZ + 22.5], t: [-3.3, -2.2, SZ + 0.6], fov: 36, ease: 3.4 },
      { p: [-6.5, -3.2, SZ + 27], t: [-2.6, -2.7, SZ + 0.2], fov: 36, ease: 5.5 },
    ], { drift: (s, P) => { P.x += Math.sin(s.t * 0.14) * 0.3; P.y += Math.sin(s.t * 0.11) * 0.15; } });

    const sh = shell(ctx, st, 'return');

    return {
      update(s) {
        const t = s.t; coreU.uT.value = t; dust.U.uT.value = t; SL.setTime(t);
        const a1 = s.at(1);
        // ---- orbit system: rings appear one by one, collapse into the core at the start of beat 1
        const col = s.k(1, 0, 1.1, E.in3), gone = s.k(1, 0.9, 2.0, E.io2);
        const coreS = (1 - gone) * (1 + 0.6 * Math.sin(Math.PI * clamp(col * 1.3)));
        core.scale.setScalar(Math.max(1e-3, coreS)); core.visible = coreS > 0.002;
        coreU.uI.value = 1 + col * 2.5; halo.U.uI.value = (1.2 + col * 4) * (1 - gone); halo.mesh.visible = gone < 1;
        pl.intensity = 60 * (1 - gone);
        rings.forEach((rg) => {
          const ap = s.k(0, 0.9 + rg.i * 0.55, 2.3 + rg.i * 0.55, E.out3) * (1 - col);
          rg.g.visible = ap > 0.002; rg.g.scale.setScalar(lerp(0.4, 1, ap) * lerp(1, 0.05, col));
          const h = t * rg.R.sp; rg.U.uH.value = h; rg.U.uA.value = ap;
          rg.objs.forEach((o, k) => { const a = (h + k / 3 - 0.004) * Math.PI * 2; o.position.set(Math.cos(a) * rg.R.r, 0, Math.sin(a) * rg.R.r); o.rotation.set(t * 0.4 + k, t * 0.6 + k * 2, 0); o.scale.setScalar(ap); });
          const la = s.k(0, 3.4 + rg.i * 0.45, 4.3 + rg.i * 0.45, E.lin) * (1 - s.k(1, 0, 0.6, E.lin));
          rg.lab.position.copy(rg.anchor).multiplyScalar(lerp(1, 0.05, col)); rg.txt.show(la, { style: 'blur' }); rg.lab.visible = la > 0;
        });
        // ---- the slide again: every character with its grey candidates beside it
        SL.group.visible = s.p[1] > 0;
        const lit = s.k(1, 0.6, 3.2, E.io2), wk = s.k(2, 0.3, 5.0, E.io2);
        const kk = lerp(0, 1.5, lit) * lerp(1, 0.85, wk);
        SL.light({ key: [lerp(kk, kk * warm[0] * 1.15, wk), lerp(kk * 0.98, kk * warm[1] * 1.15, wk), lerp(kk * 0.94, kk * warm[2] * 1.2, wk)], amb: [lerp(0.05, 0.07, wk), lerp(0.055, 0.05, wk), lerp(0.07, 0.035, wk)], flat: 0, shaft: lit, dust: lit, pool: lit });
        st.look.warm = lerp(0.04, 0.3, wk); st.look.exposure = lerp(1.0, 0.9, s.k(2, 2, 6, E.io2));
        if (SL.group.visible) SL.frame((c, o) => {
          const m = o.main; if (c.page) { m.a = 0.55; return; }
          if (c.dot) return;
          const ts = 1.6 + c.k * 0.13, e = E.out3(clamp((a1 - ts) / 1.0)) * (s.p[1] >= 1 ? 1 : 1);
          const ee = s.p[2] > 0 ? 1 : e;
          c.cands.forEach((_, j) => {
            if (j > 1) return; const q = o.cands[j], [dy, dz] = CPOS[j];
            Object.assign(q, { a: ee * (j < 2 ? 0.62 : 0.32), r: SL.grey[0] * 0.8, g: SL.grey[1] * 0.8, b: SL.grey[2] * 0.82, dy: dy * c.size * lerp(0.6, 1, ee), dz: dz * ee, dx: j > 1 ? 0.35 * c.size : 0, scale: j < 2 ? 0.72 : 0.6 });
          });
          m.dz = 0.08 * ee;
        });
        cut(s);
        for (const rg of rings) rg.lab.quaternion.copy(cam.quaternion);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
