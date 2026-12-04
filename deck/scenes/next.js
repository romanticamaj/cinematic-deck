// Scene 2 · 文字接龍. In a cold cyan void a sentence grows left→right as a glowing thread of characters. At each empty
// slot glass columns rise (height = probability), each topped by a candidate; one is picked, its character drops into
// the sentence. Replayed with another seed the same opening branches; the hero shows three sentences from one start.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeThread, makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { lin } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig, P3 } from './lib/kit.js';
import { C } from './lib/palette.js';
import { glyphAtlas, glyphField } from './lib/bookends-glyphs.js';

const S = byId('next');
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SP = 1.2, CY = 0.62, ZB = 3.4; // char spacing, char centre height, branch depth offset

// the sentence tree: a shared opening, then three continuations (one per run)
const PREFIX = '今天天氣';
const BR = [
  { id: 'A', z: 0, x0: -1.2, beat: 0, picks: [
    { t0: 2.6, d: 1.6, c: [['很', 0.4], ['有', 0.24], ['真', 0.16], ['不', 0.12], ['適', 0.08]], k: 0 },
    { t0: 4.25, d: 1.6, c: [['好', 0.55], ['熱', 0.2], ['冷', 0.15], ['差', 0.1]], k: 0 }] },
  { id: 'B', z: ZB, x0: -0.2, beat: 1, picks: [
    { t0: 0.75, d: 1.5, c: [['很', 0.4], ['有', 0.24], ['真', 0.16], ['不', 0.12], ['適', 0.08]], k: 1 },
    { t0: 2.25, d: 1.5, c: [['點', 0.5], ['雨', 0.2], ['風', 0.16], ['霧', 0.14]], k: 0 },
    { t0: 3.75, d: 1.5, c: [['冷', 0.45], ['熱', 0.25], ['悶', 0.18], ['涼', 0.12]], k: 0 }] },
  { id: 'C', z: -ZB, x0: -0.2, beat: 2, picks: [
    { t0: 0.5, d: 1.4, c: [['很', 0.4], ['有', 0.24], ['真', 0.16], ['不', 0.12], ['適', 0.08]], k: 4 },
    { t0: 1.9, d: 1.4, c: [['合', 0.7], ['宜', 0.3]], k: 0 },
    { t0: 3.3, d: 1.4, c: [['出', 0.35], ['散', 0.25], ['運', 0.2], ['曬', 0.2]], k: 0 },
    { t0: 4.7, d: 1.4, c: [['門', 0.6], ['遊', 0.3], ['去', 0.1]], k: 0 }] },
];
const ALLCH = PREFIX + BR.flatMap((b) => b.picks.flatMap((p) => p.c.map((c) => c[0]))).join('');

export const next = {
  id: 'next', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 38, look: { exposure: 1.0, bloom: 0.85, threshold: 0.9, knee: 0.6, contrast: 1.12, saturation: 1.05, vignette: 0.38, grain: 0.035, halation: 0.5, warm: -0.12, lift: [0.004, 0.012, 0.03] } });
    const { scene, cam } = st;
    const FOGC = lin('#03070f');
    scene.fog = new THREE.FogExp2(new THREE.Color(...FOGC), 0.035);
    const cyan = lin(C.MODEL), grey = lin(C.UNCHOSEN);

    // ---- cosmic backdrop: deep navy, a cold teal nebula and stars
    const bgU = { uT: { value: 0 } };
    const bg = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: bgU, side: THREE.BackSide, depthWrite: false,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,modelViewMatrix; out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `${P3} in vec3 vD; out vec4 o; uniform float uT; ${NOISE}
        vec3 stars(vec3 d){ vec3 c=vec3(0.); for(int l=0;l<2;l++){ float s=l==0?260.:120.; vec2 uv=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*s; vec2 id=floor(uv),f=fract(uv)-.5; vec2 h=hash22(id+float(l)*13.); float b=step(.986-float(l)*.012,h.x); float r=length(f-(h-.5)*.6); c+=b*smoothstep(.09,.0,r)*mix(vec3(.7,.85,1.),vec3(1.),h.y)*(l==0?1.2:2.4); } return c; }
        void main(){ vec3 d=normalize(vD); vec3 c=mix(vec3(.004,.008,.02),vec3(.0,.002,.008),smoothstep(-.2,.8,d.y));
          float n=fbm(d.xy*2.2+d.z*1.3+vec2(uT*.004,0.)); float n2=fbm(d.zx*4.+n*2.); float band=exp(-pow(d.y-.18+.25*d.x,2.)*7.);
          c+=vec3(.02,.11,.16)*pow(n,2.5)*band*2.2+vec3(.03,.05,.12)*pow(n2,3.)*band*1.4; c+=stars(d)*(.6+band); o=vec4(c,1.); }` }));
    bg.renderOrder = -100; bg.frustumCulled = false; scene.add(bg);
    const dust = makeParticles({ count: 900, box: [40, 14, 34], center: [0, 3, -2], size: [0.02, 0.08], color: C.MODEL, color2: '#e8fbff', intensity: 3.5, seed: 12, drift: [0.15, 0.08, 0], twinkle: 1 });
    scene.add(dust.mesh);

    // ---- layout: every char of the tree
    const atlas = glyphAtlas([{ chars: ALLCH, w: 500 }], { px: 128 });
    const sent = []; // placed sentence chars
    [...PREFIX].forEach((ch, i) => sent.push({ ch, x: -6 + i * SP, z: 0, br: 'P', i }));
    const slots = [];
    BR.forEach((b) => b.picks.forEach((p, j) => { const s = { br: b, p, j, x: b.x0 + j * SP, z: b.z, ch: p.c[p.k][0] }; slots.push(s); sent.push({ ch: s.ch, x: s.x, z: s.z, br: b.id, slot: s }); }));
    const MAXC = 5, NS = sent.length;
    const field = glyphField(atlas, NS + slots.length * MAXC, { fogD: 0.03, fogC: FOGC, order: 6 }); scene.add(field.group);

    // ---- threads: the shared opening and three continuations, drawn as far as the sentence has grown
    const FORK = [-1.85, 0.03, 0];
    const thP = makeThread([[-7.2, 0.03, 0], [-4.5, 0.03, 0], FORK], { radius: 0.028, color: C.MODEL, intensity: 6, halo: 5, seg: 200 });
    const mkBranch = (b) => { const n = b.picks.length, xe = b.x0 + (n - 1) * SP + 0.75; const pts = b.z === 0 ? [FORK, [b.x0, 0.03, 0], [xe, 0.03, 0]] : [FORK, [FORK[0] + 0.7, 0.03, b.z * 0.55], [b.x0 - 0.3, 0.03, b.z], [xe, 0.03, b.z]]; return makeThread(pts, { radius: 0.028, color: C.MODEL, intensity: 6, halo: 5, seg: 260, tension: 0.3 }); };
    const ths = BR.map(mkBranch);
    for (const t of [thP, ...ths]) { t.U.uFlow.value = 0.18; scene.add(t.group); }

    // ---- glass columns (height = probability), reused for whichever slot is open
    const colG = new THREE.BoxGeometry(0.62, 1, 0.62); colG.translate(0, 0.5, 0);
    const cols = Array.from({ length: MAXC }, () => {
      const U = { uC: { value: new THREE.Vector3(...cyan) }, uI: { value: 1 }, uH: { value: 1 }, uA: { value: 0 } };
      const m = new THREE.Mesh(colG, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,modelViewMatrix; uniform mat3 normalMatrix; out vec3 vN,vV,vP; void main(){ vP=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `${P3} in vec3 vN,vV,vP; out vec4 o; uniform vec3 uC; uniform float uI,uH,uA;
          void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.); vec2 e=.31-abs(vP.xz); float edge=exp(-min(e.x,e.y)*40.); float top=smoothstep(.97,1.,vP.y)*(1.-step(.999,vP.y))+step(.999,vP.y)*.9;
            float body=.05+.12*vP.y; vec3 c=uC*uI*(body+f*.5+edge*.7*(.4+.6*vP.y)+top*1.6); o=vec4(c*uA,1.); }` }));
      m.renderOrder = 5; m.visible = false; scene.add(m); return { m, U };
    });

    // ---- ground: a dark glass plane with faint grid; light pools under every glowing glyph/column
    const NP = 24, pools = Array.from({ length: NP }, () => new THREE.Vector4(0, 0, 0, 0));
    const gU = { uPool: { value: pools }, uCy: { value: new THREE.Vector3(...cyan) }, uGr: { value: new THREE.Vector3(...grey) }, uFogC: { value: new THREE.Vector3(...FOGC) } };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: gU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix; out vec3 vW; out float vZ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=modelViewMatrix*vec4(position,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${P3} in vec3 vW; in float vZ; out vec4 o; uniform vec4 uPool[${NP}]; uniform vec3 uCy,uGr; ${NOISE}
        void main(){ vec3 c=vec3(0.); for(int i=0;i<${NP};i++){ vec4 p=uPool[i]; if(p.z==0.) continue; vec2 d=vW.xz-p.xy; float r2=dot(d,d); float g=exp(-r2*1.6)*.9+exp(-r2*.18)*.12; c+=mix(uCy,uGr*.5,p.w)*abs(p.z)*g; }
          vec2 gq=abs(fract(vW.xz*.5)-.5); float grid=smoothstep(.035,.0,min(gq.x,gq.y)); float fade=exp(-vZ*vZ*.0016);
          c+=uCy*grid*.022*fade*(.6+.4*fbm(vW.xz*.15)); o=vec4(c*fade,1.); }` }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);

    const cut = rig(cam, [
      { p: [-0.6, 3.8, 13.5], t: [-1.8, 0.9, -0.9], fov: 38 },
      { p: [1.6, 5.2, 12.5], t: [-0.8, 0.4, 0.8], fov: 40, ease: 3 },
      { p: [-1.6, 7.6, 13.2], t: [-1.0, -1.8, -1.6], fov: 40, ease: 3 },
    ], { drift: (s, P) => { P.x += Math.sin(s.t * 0.15) * 0.35; P.y += Math.sin(s.t * 0.11) * 0.15; P.z += s.k(2, 5, 12, E.io2) * 1.2; } });

    const sh = shell(ctx, st, 'next');
    const col = (c, k, w = 0) => [lerp(c[0] * k, 1.5, w), lerp(c[1] * k, 1.5, w), lerp(c[2] * k, 1.5, w)];
    const tmp = { x: 0, y: 0, z: 0 };

    return {
      update(s) {
        const t = s.t; bgU.uT.value = t; dust.U.uT.value = t;
        let np = 0; for (const p of pools) p.set(0, 0, 0, 0);
        const pool = (x, z, i, g) => { if (np < NP && i > 0.01) pools[np++].set(x, z, i, g); };
        const greyOut = s.k(2, 6.6, 8.4, E.io2); // beat 2: other runs turn grey, this run's sentence stays lit
        const dimA = s.k(1, 0.2, 1.2) * 0.35;
        const pulse = s.at(1); // beat 1: a replay pulse runs along the opening
        // phase of each slot
        const phase = (sl) => (s.p[sl.br.beat] > 0 ? (s.at(sl.br.beat) - sl.p.t0) / sl.p.d : -1);
        // sentence chars
        sent.forEach((c, i) => {
          let a = 1, y = CY, z = c.z, x = c.x, gw = 0, gr = 0;
          if (c.slot) {
            const u = phase(c.slot); if (u < 0.55) { field.hide(i); return; }
            const f = E.io2(sm(0.55, 0.82, u)); const p = c.slot.p, n = p.c.length, top = 0.35 + p.c[p.k][1] * 3.4;
            const sx = c.x + (p.k - (n - 1) / 2) * 1.05; x = lerp(sx, c.x, f); y = lerp(top + 0.55, CY, f) + Math.sin(f * Math.PI) * 0.6; z = lerp(c.z - 1.6, c.z, f); gw = (1 - f) * 0.5 + sm(0.8, 0.95, u) * (1 - sm(0.95, 1.4, u)) * 0.4;
            if (c.br !== 'C') gr = greyOut; if (c.br === 'A') gr = Math.max(gr, dimA);
          } else if (s.p[1] > 0) { const d = pulse * 6 - i * 0.5; gw = Math.exp(-d * d * 1.5) * 0.7; }
          const cc = gr > 0 ? [lerp(cyan[0] * 2.4, grey[0] * 0.5, gr), lerp(cyan[1] * 2.4, grey[1] * 0.5, gr), lerp(cyan[2] * 2.4, grey[2] * 0.5, gr)] : col(cyan, 2.4, gw);
          field.set(i, { ch: c.ch, x, y, z, size: 1.0, r: cc[0], g: cc[1], b: cc[2], a, add: 1 });
          pool(x, z, (1 - gr * 0.85) * 0.5 + gw * 0.6, gr);
        });
        // open slot: its columns and candidates
        let open = null, ou = 0;
        for (const sl of slots) { const u = phase(sl); if (u >= 0 && u < 1.05) { open = sl; ou = u; } }
        for (let j = 0; j < slots.length * MAXC; j++) field.hide(NS + j);
        cols.forEach((cl) => { cl.m.visible = false; });
        if (open) {
          const p = open.p, n = p.c.length, si = slots.indexOf(open);
          const rise = E.out3(sm(0, 0.3, ou)) * (1 - E.in2(sm(0.7, 1.02, ou)));
          const pick = sm(0.4, 0.52, ou);
          p.c.forEach(([ch, pr], j) => {
            const cl = cols[j], h = (0.35 + pr * 3.4) * Math.max(0.001, rise), chosen = j === p.k;
            tmp.x = open.x + (j - (n - 1) / 2) * 1.05; tmp.z = open.z - 1.6;
            cl.m.visible = rise > 0.002; cl.m.position.set(tmp.x, 0, tmp.z); cl.m.scale.set(1, h, 1);
            const ci = chosen ? lerp(1.4, 3.0, pick) : lerp(1.4, 0.55, pick);
            cl.U.uI.value = ci; cl.U.uA.value = Math.min(1, rise * 1.5); cl.U.uC.value.set(...(chosen ? cyan : [lerp(cyan[0], grey[0], pick), lerp(cyan[1], grey[1], pick), lerp(cyan[2], grey[2], pick)]));
            pool(tmp.x, tmp.z, 0.35 * rise * ci / 2, chosen ? 0 : pick);
            if (chosen && ou > 0.55) return; // the chosen glyph is now flying (drawn as a sentence char)
            const ca = Math.min(1, rise * 1.4) * (chosen ? 1 : 1 - 0.55 * pick);
            const cc = chosen ? col(cyan, 2.2, pick * 0.4) : [lerp(cyan[0] * 1.6, grey[0] * 0.6, pick), lerp(cyan[1] * 1.6, grey[1] * 0.6, pick), lerp(cyan[2] * 1.6, grey[2] * 0.6, pick)];
            field.set(NS + si * MAXC + j, { ch, x: tmp.x, y: h + 0.55, z: tmp.z, size: 0.8, r: cc[0], g: cc[1], b: cc[2], a: ca, add: 1 });
          });
        }
        field.commit();
        // threads grow with the sentence
        thP.U.uT.value = t; thP.set(0.999, 0); thP.U.uA.value = 1;
        BR.forEach((b, bi) => {
          const th = ths[bi]; th.U.uT.value = t; let g = 0;
          let started = false; b.picks.forEach((p, j) => { const u = s.p[b.beat] > 0 ? (s.at(b.beat) - p.t0) / p.d : -1; if (j === 0 && u >= 0.35) started = true; if (u >= 0.6) g = j + 0.3 + 0.7 * sm(0.6, 0.95, u); });
          const draw = started ? clamp((g + 0.12) / (b.picks.length + 0.15)) : 0; th.set(draw * 0.999, 0);
          const gr = b.id === 'C' ? 0 : Math.max(greyOut, b.id === 'A' ? dimA : 0);
          th.U.uC.value.set(lerp(cyan[0], grey[0] * 0.5, gr), lerp(cyan[1], grey[1] * 0.5, gr), lerp(cyan[2], grey[2] * 0.5, gr)); th.U.uI.value = lerp(6, 2, gr);
        });
        cut(s);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
