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
import { bucket, bx, cy, rod as prod, bamboo, lashing, tileSlope, lanternGeo, stoneGeo } from './lib/props-coast.js';
import { rng } from '@engine/engine/util.js';

const S = byId('workshop');
const place2 = (g, x, y, z) => { g.rotateY(Math.PI / 2); g.translate(x, y, z); return g; };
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
    const wood = paperMat(W, { color: '#6b4a2e', color2: '#80593a', trans: 0.05, mottle: 3, solid: true });
    const cane = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4, solid: true });
    const shoji = paperMat(W, { color: '#cdbb98', color2: '#bca883', trans: 0.6, mottle: 2 });
    { const B = bucket(), R = rng(13), plank = paperMat(W, { color: '#7a5636', color2: '#8c6440', trans: 0.05, mottle: 4, solid: true }), seam = paperMat(W, { color: '#2e2016', solid: true });
      const stone = paperMat(W, { color: '#6a6a66', color2: '#7e7c74', trans: 0, solid: true, mottle: 5 }), green = paperMat(W, { color: '#7d8f4a', color2: '#9aa458', trans: 0.1, grain: 1.4, solid: true }), rope = paperMat(W, { color: '#d8c49a', color2: '#bfa878', solid: true });
      // raised plank floor on sleepers and stone footings
      for (let x = -2.3; x < 2.3; x += 0.22) B.add(R() > 0.5 ? wood : plank, bx(0.205, 0.08, 3.2, x + 0.11, 0.21, -0.4 + (R() - 0.5) * 0.02));
      B.add(seam, bx(4.62, 0.17, 3.18, 0, 0.085, -0.4));
      for (const z of [1.0, -0.4, -1.8]) B.add(wood, bx(4.7, 0.12, 0.12, 0, 0.11, z));
      for (const [x, z] of [[-2.2, 1.1], [2.2, 1.1], [-2.2, -1.9], [2.2, -1.9], [0, 1.1], [0, -1.9]]) B.add(stone, cy(0.15, 0.2, 0.16, x, 0.03, z, 7));
      // bamboo posts with nodes, rope lashings at the plate and the floor
      for (const [x, z] of [[-2.2, 1.1], [2.2, 1.1], [-2.2, -1.9], [2.2, -1.9]]) { B.add(green, bamboo([x, 0.1, z], [x, 3.25, z], 0.085, { seed: x * 7 + z * 3 + 20, seg: 0.62 })); B.add(rope, lashing(x, 3.06, z, 0.085, { n: 4, w: 0.02 }), lashing(x, 0.36, z, 0.085, { n: 3, w: 0.02 })); }
      // plates, tie beams, the lantern beam, ridge pole (all bamboo)
      for (const z of [1.1, -1.9]) B.add(cane, bamboo([-2.6, 3.12, z], [2.6, 3.12, z], 0.06, { seed: z * 9 + 30, seg: 0.7 }));
      for (const x of [-2.2, 2.2]) B.add(cane, bamboo([x, 3.2, 1.35], [x, 3.2, -2.15], 0.05, { seed: x * 5 + 40, seg: 0.7 }));
      B.add(cane, bamboo([-2.3, 3.2, 0.2], [2.3, 3.2, 0.2], 0.045, { seed: 44, seg: 0.7 }));
      for (const x of [-2.2, 2.2]) B.add(cane, prod([x, 3.2, -0.4], [x, 3.82, -0.4], 0.045, 6), prod([x, 3.2, 1.1], [x, 3.82, -0.4], 0.03, 5), prod([x, 3.2, -1.9], [x, 3.82, -0.4], 0.03, 5));
      // rafters seen from below
      const th = Math.atan2(0.68, 1.75), L = Math.hypot(0.68, 1.75);
      for (const zs of [-1, 1]) for (let i = -6; i <= 6; i++) { const g = prod([0, 0, 0], [0, 0, zs * L], 0.022, 5); g.rotateX(zs * th); g.translate(i * 0.42, 3.82, -0.4); B.add(cane, g); }
      B.add(green, bamboo([-2.95, 3.9, -0.4], [2.95, 3.9, -0.4], 0.11, { seed: 50, seg: 0.6 }));
      for (let i = -5; i <= 5; i++) B.add(rope, lashing(i * 0.55, 3.9, -0.4, 0.11, { axis: 'x', n: 2, w: 0.02 }));
      B.build(scene); }
    // the roof: overlapping rows of split-bamboo shingles (scalloped cut strips), slight upturn at the corners
    { const TS = tileSlope({ w: 5.8, run: 1.75, drop: 0.68, rows: 7, tile: 0.16, upturn: 0.06, seed: 6 });
      const sA = paperMat(W, { color: '#8a6a3c', color2: '#a07a44', trans: 0.25, mottle: 6, solid: true, gold: 0.3 }), sB = paperMat(W, { color: '#9d7b48', color2: '#b08a52', trans: 0.25, mottle: 6, solid: true });
      for (const zs of [1, -1]) { const g = new THREE.Group(); g.position.set(0, 3.86, -0.4); g.rotation.y = zs > 0 ? 0 : Math.PI; scene.add(g); g.add(new THREE.Mesh(TS.a, sA), new THREE.Mesh(TS.b, sB), new THREE.Mesh(TS.ribs, sA)); } }
    // shoji back wall: three framed panels with a fine kumiko lattice
    const back = new THREE.Mesh(card([[-2.1, 0], [2.1, 0], [2.1, 2.8], [-2.1, 2.8]], 0.02), shoji); back.position.set(0, 0.25, -1.85); scene.add(back);
    { const B = bucket(), frame = paperMat(W, { color: '#4a3220', color2: '#5a3e28', solid: true, mottle: 3 });
      for (const x of [-2.1, -0.7, 0.7, 2.1]) B.add(frame, bx(0.07, 2.8, 0.05, x, 1.65, -1.82));
      for (const y of [0.29, 3.02]) B.add(frame, bx(4.27, 0.08, 0.05, 0, y, -1.82));
      B.add(frame, bx(4.2, 0.05, 0.04, 0, 0.85, -1.82));
      for (let p = 0; p < 3; p++) { const x0 = -2.1 + p * 1.4; for (let k = 1; k < 4; k++) B.add(cane, bx(0.022, 2.17, 0.025, x0 + k * 0.35, 1.94, -1.825)); for (let k = 1; k < 6; k++) B.add(cane, bx(1.36, 0.022, 0.025, x0 + 0.7, 0.85 + k * 0.36, -1.825)); for (let k = 1; k < 4; k++) B.add(cane, bx(0.022, 0.52, 0.025, x0 + k * 0.35, 0.57, -1.825)); }
      B.build(scene); }
    // desk with apron, drawer and stretchers; paper piles, a tied bundle of scrolls, a brush pot, an ink stone
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.9), wood); desk.position.set(0.55, 0.95, -0.2); scene.add(desk);
    { const B = bucket(), dark = paperMat(W, { color: '#4a3220', color2: '#5a3e28', solid: true }), pot = paperMat(W, { color: '#5d6e58', color2: '#6e8068', solid: true, mottle: 4 }), brush = paperMat(W, { color: '#c9a46a', solid: true }), tip = paperMat(W, { color: '#1c1a18', solid: true }), scrl = paperMat(W, { color: '#efe6d0', color2: '#e0d4b6', solid: true }), red = paperMat(W, { color: '#a8301f', solid: true });
      for (const x of [-0.5, 1.6]) for (const z of [-0.6, 0.2]) B.add(wood, bx(0.07, 0.86, 0.07, x, 0.5, z));
      B.add(wood, bx(2.06, 0.1, 0.03, 0.55, 0.87, 0.22), bx(2.06, 0.1, 0.03, 0.55, 0.87, -0.62), bx(0.03, 0.1, 0.8, -0.5, 0.87, -0.2), bx(0.03, 0.1, 0.8, 1.6, 0.87, -0.2));
      for (const x of [-0.5, 1.6]) B.add(wood, bx(0.05, 0.05, 0.8, x, 0.32, -0.2)); B.add(wood, bx(2.1, 0.05, 0.05, 0.55, 0.32, -0.2));
      B.add(dark, bx(0.6, 0.08, 0.01, 1.05, 0.865, 0.24)); B.add(paperMat(W, { color: '#c8a24a', gold: 1, solid: true }), cy(0.015, 0.015, 0.03, 1.05, 0.865, 0.255, 8, Math.PI / 2));
      B.add(pot, cy(0.06, 0.055, 0.16, 1.42, 1.06, -0.52, 12)); for (let k = 0; k < 5; k++) { const a = k * 1.3, x = 1.42 + Math.cos(a) * 0.025, z = -0.52 + Math.sin(a) * 0.025; B.add(brush, prod([x, 1.02, z], [x + Math.cos(a) * 0.05, 1.3, z + Math.sin(a) * 0.05], 0.007, 5)); B.add(tip, prod([x + Math.cos(a) * 0.05, 1.3, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.056, 1.36, z + Math.sin(a) * 0.056], 0.009, 5, 0.002)); }
      B.add(tip, bx(0.16, 0.025, 0.24, -0.32, 0.995, 0.08)); B.add(dark, bx(0.12, 0.012, 0.08, -0.32, 1.012, 0.03));
      for (let k = 0; k < 4; k++) B.add(scrl, cy(0.035, 0.035, 0.42, -0.3 + (k % 2) * 0.07, 1.02 + Math.floor(k / 2) * 0.06, -0.52, 10, 0, 0.3, Math.PI / 2)); B.add(red, place2(new THREE.TorusGeometry(0.075, 0.008, 4, 12), -0.27, 1.05, -0.52));
      B.build(scene); }
    const sheet = paperMat(W, { color: '#f1ead9', color2: '#e3d6b8', trans: 0.3, inst: true, ic: true });
    const piles = scatter(new THREE.BoxGeometry(0.3, 0.004, 0.4), sheet, 90, (i, R) => { const pile = i % 3, k = Math.floor(i / 3); const base = [[-0.2, -0.35], [0.05, -0.1], [1.35, -0.4]][pile]; return { p: [base[0] + (R() - 0.5) * 0.04, 0.985 + k * 0.006, base[1] + (R() - 0.5) * 0.04], r: [0, (R() - 0.5) * 0.4, 0], c: R() > 0.8 ? '#d8e4f0' : null }; }, 4);
    scene.add(piles);
    // the forest floor: fallen bamboo leaves and low cut-paper undergrowth around the clearing
    { const leaf = card([[0, 0], [0.09, 0.025], [0.26, 0], [0.09, -0.025]], 0.003); leaf.rotateX(-Math.PI / 2);
      scene.add(scatter(leaf, paperMat(W, { color: '#6a6a3a', color2: '#8a7a48', trans: 0.2, inst: true, ic: true, solid: true }), 1400, (i, R) => { const a = R() * 6.28, r = 2.6 + Math.pow(R(), 0.8) * 16; return { p: [Math.cos(a) * r, 0.005 + R() * 0.01, Math.sin(a) * r - 3], r: [0, R() * 6.28, 0], s: 0.8 + R() * 0.6, c: ['#ffffff', '#c9b88a', '#8a9a6a', '#b0a070'][i % 4] }; }, 61));
      const fern = []; for (let k = 0; k < 7; k++) { const f = card([[-0.04, 0], [0.04, 0], [0.12, 0.35], [0, 0.62], [-0.12, 0.35]], 0.004); f.rotateZ((k - 3) * 0.32); f.rotateY(k * 0.9); fern.push(f); }
      scene.add(scatter(merge(fern), paperMat(W, { color: '#2e4a3a', color2: '#3f5e48', trans: 0.4, inst: true, ic: true, solid: true, sway: 0.4 }), 160, (i, R) => { const a = R() * 6.28, r = 3.6 + Math.pow(R(), 0.7) * 14; let x = Math.cos(a) * r, z = Math.sin(a) * r - 3; if (z > 2.5 && Math.abs(x) < 5) z -= 7; if (Math.abs(x) < 3.0 && z > -2.6 && z < 1.9) x += x < 0 ? -3.2 : 3.2; return { p: [x, 0, z], r: [0, R() * 6.28, 0], s: 0.7 + R() * 0.8, c: ['#ffffff', '#c9d9b8', '#9fb08f'][i % 3] }; }, 62)); }
    // hanging lantern (red-gold, emissive tissue)
    const lantern = new THREE.Group(); lantern.position.set(0.2, 2.25, 0.2); scene.add(lantern);
    const lanMat = paperMat(W, { color: '#a8201a', color2: '#c8322a', trans: 1, emit: '#ff4a20', emitK: 1.15, mottle: 2, solid: true });
    { const LG = lanternGeo({ r: 0.21, h: 0.48, ribs: 8 }); lantern.add(new THREE.Mesh(LG.body, lanMat), new THREE.Mesh(LG.hoops, paperMat(W, { color: '#3a1a10', solid: true })), new THREE.Mesh(LG.tassel, paperMat(W, { color: '#b8221c', color2: '#d8a040', solid: true, gold: 0.4 }))); }
    for (const y of [-0.25, 0.25]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.05, 14), paperMat(W, { color: '#2a1d14', gold: 1, solid: true })); cap.position.y = y; lantern.add(cap); }
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.7, 4), cane); cord.position.y = 0.62; lantern.add(cord);

    // ---- Gary (paper standee, sitting, faces right toward the bird)
    const gary = standee(W, 'gary_sit', { h: 1.5, aspect: CAST.gary_sit || 0.62 }); gary.group.position.set(-0.75, 0.25, 0.05); scene.add(gary.group);

    // ---- the magpie on the desk, facing Gary (−x)
    const bird = magpie(W, { scale: 0.62 }); const BP = new THREE.Vector3(0.95, 0.98 + 0.27 * 0.62 + 0.004, 0.17); /* feet on the desk top (0.98) */ bird.group.position.copy(BP); bird.group.rotation.y = Math.PI; scene.add(bird.group);
    { const bb = blob(0.35, 0.5); bb.position.set(BP.x, 0.985, BP.z); scene.add(bb); }
    // the eye we end on (world) — a first guess; refined every frame from bird.eyeWorld() after posing
    const EYE = new THREE.Vector3(BP.x - 0.41 * 0.62, BP.y + (0.16 + 0.07) * 0.62, BP.z + 0.125 * 0.62);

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
    const title = st.ov.add(ctx.text('一隻台灣藍鵲', { x: 960, y: 250, size: 84, weight: 600, font: 'serif', color: PAPER, align: 'center', valign: 'middle', tracking: 0.3, order: 22, shadow: 0.2 }));
    const sub = st.ov.add(ctx.text('從 文 字 接 龍 ， 到 會 做 事 的 AI 代 理 人', { x: 960, y: 336, size: 24, weight: 400, font: 'serif', color: PAPER, align: 'center', valign: 'middle', tracking: 0.2, order: 22, shadow: 0 }));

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
