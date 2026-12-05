// S1 紙做的鳥 — 南投・竹山竹林，深夜. The exemplar paper-craft scene.
// b0 establishing: a paper-diorama bamboo forest at night, fireflies, one lantern-lit open workshop; the film title.
// b1 Gary at his desk; hundreds of written paper slips swirl in and become the magpie's feathers (learned from text).
// b2 HERO the bird's inner lantern lights; it speaks one short chunk at a time, each chosen from grey candidates.
// b3 close on the bird's gold-ringed eye (centred — the next scene match-cuts the eye into the rising sun).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { byId } from '../script.js';
import { shell, PAPER } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge, bambooStalk, backdrop, scatter, magpie, standee, blob, merge } from './lib/paper.js';
import { CAST } from './lib/cast.js';

const S = byId('workshop');
export const workshop = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.02, far: 600, look: { exposure: 0.98, bloom: 0.75, threshold: 0.9, knee: 0.6, contrast: 1.12, saturation: 1.0, vignette: 0.5, grain: 0.045, halation: 0.5, warm: 0.08, lift: [0.006, 0.01, 0.022] } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#9fb4ff', keyDir: [-0.35, 0.55, -0.6], keyI: 0.9, sky: '#3a4f86', ground: '#141812', hemiI: 0.22, fog: '#101a2e', density: 0.035, lamp: '#ffae55', lampI: 3.6, lampR: 1.5, lampP: [0.2, 2.25, 0.2] });
    scene.add(backdrop(W, { top: '#060a18', mid: '#14204a', bottom: '#1d2a4e', horizon: 0.08, sun: true, sunDir: [0.35, 0.32, -1], sunSize: 0.035, sunColor: '#f4ecd4', sunK: 2.2, stars: 1 }));

    // ---- far: three layers of cut-paper ridges fading into night fog
    [['#1a2747', 60, 9, -90, 1], ['#16223c', 48, 6.5, -60, 2], ['#121b2e', 40, 4, -38, 3]].forEach(([c, w, h, z, sd]) => { const m = new THREE.Mesh(ridge({ w, h, seed: sd, rough: 0.8 }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.6 })); m.position.set(0, -0.5, z); scene.add(m); });
    // ground
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), paperMat(W, { color: '#1b2418', color2: '#232c1d', trans: 0, mottle: 0.25 })); gnd.rotation.x = -Math.PI / 2; scene.add(gnd);
    // ---- bamboo forest: instanced stalks in depth bands around the clearing
    const bam = paperMat(W, { color: '#41613a', color2: '#5c7d44', trans: 0.35, sway: 0.35, inst: true, ic: true, mottle: 4 });
    const stalks = scatter(bambooStalk({ h: 9, r: 0.075, leaves: 9, seed: 11 }), bam, 170, (i, R) => {
      const a = R() * Math.PI * 2, rad = 4.2 + Math.pow(R(), 0.7) * 26; let x = Math.cos(a) * rad, z = Math.sin(a) * rad - 4; if (z > 3 && Math.abs(x) < 7) z -= 9; if (Math.abs(x) < 3.4 && z > -3.2) x += x < 0 ? -3.6 : 3.6;
      return { p: [x, 0, z], r: [(R() - 0.5) * 0.12, R() * 6.28, (R() - 0.5) * 0.12], s: [1, 0.7 + R() * 0.6, 1], c: ['#ffffff', '#c9d9b8', '#9fb08f', '#e4efcf'][i % 4] }; }, 21);
    scene.add(stalks);

    // ---- the open workshop: raised floor, bamboo posts, a paper roof, a translucent back wall glowing from the lantern
    const wood = paperMat(W, { color: '#6b4a2e', color2: '#80593a', trans: 0.05, mottle: 3 });
    const cane = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4 });
    const shoji = paperMat(W, { color: '#cdbb98', color2: '#bca883', trans: 0.6, mottle: 2 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 3.2), wood); floor.position.set(0, 0.12, -0.4); scene.add(floor);
    for (const [x, z] of [[-2.2, 1.1], [2.2, 1.1], [-2.2, -1.9], [2.2, -1.9]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.2, 8), cane); p.position.set(x, 1.6, z); scene.add(p); }
    const roofShape = [[-2.7, 0], [2.7, 0], [2.4, 0.9], [-2.4, 0.9]];
    for (const zs of [-1, 1]) { const r = new THREE.Mesh(card(roofShape, 0.05), paperMat(W, { color: '#8a6a3c', color2: '#a07a44', trans: 0.25, gold: 0.6, mottle: 5 })); r.rotation.x = -Math.PI / 2 + zs * 0.0; r.position.set(0, 3.15, -0.4); r.rotation.set(-Math.PI / 2 + 0.38 * zs, 0, 0); r.position.z = -0.4 + zs * 0.95; r.position.y = 3.15 + 0.12; scene.add(r); }
    const back = new THREE.Mesh(card([[-2.1, 0], [2.1, 0], [2.1, 2.8], [-2.1, 2.8]], 0.02), shoji); back.position.set(0, 0.25, -1.85); scene.add(back);
    for (let i = -3; i <= 3; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.8, 0.03), cane); v.position.set(i * 0.6, 1.65, -1.82); scene.add(v); }
    for (let j = 1; j <= 4; j++) { const h = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 0.03), cane); h.position.set(0, 0.25 + j * 0.56, -1.82); scene.add(h); }
    // desk + paper piles + notebook
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.9), wood); desk.position.set(0.55, 0.95, -0.2); scene.add(desk);
    for (const x of [-0.45, 1.55]) for (const z of [-0.55, 0.15]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), wood); l.position.set(x, 0.6, z); scene.add(l); }
    const sheet = paperMat(W, { color: '#f1ead9', color2: '#e3d6b8', trans: 0.3, inst: true, ic: true });
    const piles = scatter(new THREE.BoxGeometry(0.3, 0.004, 0.4), sheet, 90, (i, R) => { const pile = i % 3, k = Math.floor(i / 3); const base = [[-0.2, -0.35], [0.05, -0.1], [1.35, -0.4]][pile]; return { p: [base[0] + (R() - 0.5) * 0.04, 0.985 + k * 0.006, base[1] + (R() - 0.5) * 0.04], r: [0, (R() - 0.5) * 0.4, 0], c: R() > 0.8 ? '#d8e4f0' : null }; }, 4);
    scene.add(piles);
    // hanging lantern (red-gold, emissive tissue)
    const lantern = new THREE.Group(); lantern.position.set(0.2, 2.25, 0.2); scene.add(lantern);
    const lanMat = paperMat(W, { color: '#c8322a', color2: '#e0533a', trans: 1, emit: '#ff7a3a', emitK: 1.6, mottle: 2 });
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), lanMat); lb.scale.y = 1.25; lantern.add(lb);
    for (const y of [-0.24, 0.24]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), paperMat(W, { color: '#2a1d14', gold: 1 })); cap.position.y = y; lantern.add(cap); }
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.7, 4), cane); cord.position.y = 0.6; lantern.add(cord);

    // ---- Gary (paper standee, sitting, faces right toward the bird)
    const gary = standee(W, 'gary_sit', { h: 1.5, aspect: CAST.gary_sit || 0.62 }); gary.group.position.set(-0.75, 0.25, 0.05); scene.add(gary.group);

    // ---- the magpie on the desk, facing Gary (−x)
    const bird = magpie(W, { scale: 0.62 }); const BP = new THREE.Vector3(0.95, 1.13, -0.05); bird.group.position.copy(BP); bird.group.rotation.y = Math.PI; scene.add(bird.group);
    { const bb = blob(0.35, 0.5); bb.position.set(BP.x, 0.985, BP.z); scene.add(bb); }
    // the eye we end on (world) — a first guess; refined every frame from bird.eyeWorld() after posing
    const EYE = new THREE.Vector3(BP.x - 0.41 * 0.62, BP.y + 0.16 * 0.62, BP.z + 0.125 * 0.62);

    // ---- written slips that become feathers (b1): fly from all around into the bird
    const slipMat = paperMat(W, { color: '#efe6d2', color2: '#d9cba8', trans: 0.6, inst: true, mottle: 6 });
    const NS = 260, slipGeo = new THREE.PlaneGeometry(0.09, 0.05);
    const slips = new THREE.InstancedMesh(slipGeo, slipMat, NS); slips.frustumCulled = false; scene.add(slips);
    const SD = []; { let r = 77; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < NS; i++) { const a = R() * 6.28, el = (R() - 0.3) * 1.6, rad = 2 + R() * 4; SD.push({ from: new THREE.Vector3(BP.x + Math.cos(a) * rad, BP.y + el + 0.6, BP.z - Math.abs(Math.sin(a)) * rad - 0.3), to: new THREE.Vector3(BP.x + (R() - 0.5) * 0.4, BP.y + (R() - 0.3) * 0.25, BP.z + (R() - 0.5) * 0.22), d: R() * 0.55, spin: R() * 6 }); } }
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), SC = new THREE.Vector3(), PP = new THREE.Vector3();

    // ---- fireflies
    const flies = makeParticles({ count: 220, box: [26, 4, 22], center: [0, 2, -4], size: [0.03, 0.07], color: '#d9ff8f', color2: '#ffe6a0', intensity: 6, seed: 5, drift: [0.15, 0.3, 0.15], twinkle: 1 }); scene.add(flies.mesh || flies);

    // ---- speech: chunks picked from candidates, written in the air above the bird
    const CH = [['你好，', ['早安，', '嗨，']], ['Gary', ['朋友', '老師']], ['。', ['！', '…']], ['我可以', ['我會', '我想']], ['幫你', ['陪你', '替你']], ['寫', ['讀', '想']], ['季報', ['日記', '故事']], ['。', ['！', '嗎']]];
    const words = []; let cx = 0;
    CH.forEach(([w, alts], i) => { const t = ctx.text(w, { size: 64, weight: 600, font: 'serif', color: '#e9f6ff', align: 'left', valign: 'middle', shadow: 0 }); const g = t.in3D(0.0013, { gain: 2.2 }); const width = (w.length * 0.083 + (/^[A-Za-z]/.test(w) ? -0.11 : 0));
      g.position.set(0.15 + cx, 1.62, -0.05); scene.add(g); const alt = alts.map((a, j) => { const ta = ctx.text(a, { size: 52, weight: 500, font: 'serif', color: '#8a8f98', align: 'left', valign: 'middle', shadow: 0 }); const ga = ta.in3D(0.0012, { gain: 0.9 }); ga.position.set(0.15 + cx, 1.62 + 0.09 * (j + 1), -0.05); scene.add(ga); return { t: ta, g: ga }; });
      words.push({ t, g, alt, i }); cx += Math.max(0.09, width); });

    // ---- film title (b0)
    const title = st.ov.add(ctx.text('一隻紙做的鳥', { x: 960, y: 250, size: 84, weight: 600, font: 'serif', color: PAPER, align: 'center', valign: 'middle', tracking: 0.3, order: 22, shadow: 0.2 }));
    const sub = st.ov.add(ctx.text('從 文 字 接 龍 ， 到 會 做 事 的 代 理', { x: 960, y: 336, size: 24, weight: 400, font: 'serif', color: PAPER, align: 'center', valign: 'middle', tracking: 0.2, order: 22, shadow: 0 }));

    const KEYS = [
      { p: [0.4, 3.0, 19], t: [0.2, 1.8, -1], fov: 30 },
      { p: [1.9, 1.95, 4.6], t: [0.2, 1.25, -0.4], fov: 30 },
      { p: [0.55, 1.6, 2.9], t: [0.55, 1.45, -0.2], fov: 30 },
      { p: [EYE.x + 0.05, EYE.y + 0.03, EYE.z + 0.95], t: [EYE.x, EYE.y, EYE.z], fov: 22, ease: 3.5 },
    ];
    const EV = new THREE.Vector3();
    const cut = rig(cam, KEYS, { drift: (s, P) => { P.z -= s.k(0, 0, 9, E.io2) * 5.5 * (1 - s.k(1, 0, 2.4)); P.x += Math.sin(s.t * 0.13) * 0.06; P.y += Math.sin(s.t * 0.17) * 0.03; } });
    const sh = shell(ctx, st, 'workshop', { headAt: null });

    return {
      update(s) {
        cut(s); W.tick(s, cam); flies.U && (flies.U.uT.value = s.t);
        // title over the establishing shot
        const ti = s.k(0, 0.2, 1.6, E.lin) * (1 - s.k(0, 4.4, 5.6, E.lin)); title.show(ti, { style: 'fade', by: 'glyph', stagger: 0.4 }); sub.alpha = 0.6; sub.show(ti, { style: 'fade', by: 'line', stagger: 0 });
        // slips → feathers
        const fk = s.k(1, 0.2, 5.2, E.lin);
        for (let i = 0; i < NS; i++) { const d = SD[i], k = clamp((fk - d.d) / 0.45); const e = k * k * (3 - 2 * k);
          PP.lerpVectors(d.from, d.to, e); PP.y += Math.sin(e * Math.PI) * 0.5; const sc = k >= 1 ? 0 : (fk > 0 ? 1 : 0) * (1 - e * 0.7); SC.setScalar(sc);
          Q.setFromEuler(EU.set(d.spin + s.t * (1 - e) * 2, d.spin * 0.7 + s.t * (1 - e), 0)); M4.compose(PP, Q, SC); slips.setMatrixAt(i, M4); }
        slips.instanceMatrix.needsUpdate = true;
        // the bird: skeleton dim → feathers fill → lantern lights on b2; looks up and speaks
        const body = s.k(1, 1.0, 5.4, E.io2), lit = s.k(2, 0.2, 1.8, E.out3);
        bird.skin(body);
        bird.group.scale.setScalar(0.62 * lerp(0.9, 1, body)); bird.group.visible = s.p[1] > 0 || s.n === 1;
        bird.pose(s.t, { flap: s.k(2, 0.3, 1.0) * (1 - s.k(2, 1.4, 2.6)) * 0.6, glow: lerp(0.08, 1, lit), fold: 1 - s.k(2, 0.3, 1.0) * (1 - s.k(2, 1.6, 2.6)) });
        bird.body.rotation.z = 0.12 * s.k(3, 0, 1.5, E.io2);
        // the closing shot frames the bird's actual eye (it moves with posture and the idle head turn) → centred for the match cut
        bird.eyeWorld(0, EV); KEYS[3].p = [EV.x + 0.05, EV.y + 0.03, EV.z + 0.95]; KEYS[3].t = [EV.x, EV.y, EV.z]; cut(s); W.tick(s, cam);
        // speech chunks (b2 HERO): each chunk's candidates flicker, then the pick lands and the others fall away
        words.forEach((w) => { const a = 1.8 + w.i * 0.95; const pick = s.k(2, a + 0.45, a + 0.75, E.out3), cand = s.k(2, a, a + 0.25, E.lin) * (1 - pick);
          const out = 1 - s.k(3, 0, 1.0, E.lin);
          w.t.show(pick * out, { style: 'fade', by: 'line', stagger: 0 });
          w.alt.forEach((al, j) => { al.t.show(cand * out, { style: 'fade', by: 'line', stagger: 0 }); al.g.position.y = 1.62 + 0.09 * (j + 1) - s.k(2, a + 0.45, a + 1.4, E.in2) * 0.3; al.t.alpha = 1 - s.k(2, a + 0.45, a + 1.3, E.lin); }); });
        // lantern sway and its light follows; Gary breathes
        const sw = Math.sin(s.t * 0.9) * 0.04; lantern.rotation.z = sw; W.U.uLampP.value.set(0.2 + sw * 0.3, 2.2, 0.2);
        gary.group.rotation.z = Math.sin(s.t * 0.8) * 0.006; gary.group.position.y = 0.25 + Math.sin(s.t * 1.1) * 0.004;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
