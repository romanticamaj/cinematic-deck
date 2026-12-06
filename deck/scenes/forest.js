// S4 給牠一雙手 — 嘉義・阿里山檜木林，正午. Enters by MIST (the first seconds are themselves hazy), leaves by a WIPE →.
// b0 Gary reads a note 「缺志工表」; the file sits in a cabinet inside a hollow 紅檜. The bird lunges, wing out — and grabs air;
//    all it can make is words: a speech slip 「請你打開檔案」.
// b1 HERO Gary sets a paper hand-car (the TOOL) on a small oval of rail. The bird writes a cyan instruction slip, the car
//    carries it to the hollow-tree cabinet, the drawer opens, a warm result slip rides back round the loop to the bird.
// b2 The result 「讀到 29 列」 is held up between bird and Gary — it reports first; then hops on and the hand-car rolls
//    off to the RIGHT onto the long forest line (the next cut wipes left → right along that motion).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge, conifer, backdrop, scatter, magpie, standee, blob, merge } from './lib/paper.js';
import { CAST } from './lib/cast.js';
import { trunkGeo, barkStrips, fernGeo, trackGeo, handcar, tag, rays, ballastMat } from './lib/paper-alishan.js';
import { pheasant, cabinetFrame, drawerGeo, mossRockGeo, nestFernGeo, alishanMats, kit, box, cyl, splitCard } from './lib/props-alishan.js';

const S = byId('forest');
// the small loop of rail: an oval; θ=0 at the bird (left end), θ=π at the hollow tree (right end); front arc = θ∈(0,π)
const OC = [1.4, 0.5], OA = 1.7, OB = 0.6;
const oval = (th) => [OC[0] - OA * Math.cos(th), OC[1] + OB * Math.sin(th)];
const ovalD = (th) => [OA * Math.sin(th), OB * Math.cos(th)];
const SPUR_Z = OC[1] + OB;                       // the long line leaves the oval's front-most point, straight to +x
const TREE = [4.5, -0.6], HOLE = -0.45;   // hollow 紅檜, opening facing (−x,+z)
const HD = [Math.sin(HOLE), Math.cos(HOLE)];

export const forest = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 600, look: { exposure: 1.02, bloom: 0.62, threshold: 0.95, knee: 0.6, contrast: 1.08, saturation: 1.04, vignette: 0.42, grain: 0.04, halation: 0.45, warm: 0.05, lift: [0.012, 0.016, 0.01] } });
    const { scene, cam } = st;
    const FOG = 0.042;
    const W = paperWorld(scene, { key: '#fff0cf', keyDir: [-0.3, 0.92, 0.22], keyI: 2.0, sky: '#cfe0c0', ground: '#3d4a2a', hemiI: 0.62, fog: '#c6d0b6', density: FOG,
      lamp: '#ffb256', lampI: 2.4, lampR: 0.9, lampP: [TREE[0] + HD[0] * 0.3, 1.25, TREE[1] + HD[1] * 0.3] });
    scene.add(backdrop(W, { top: '#e8efd6', mid: '#d3dcc0', bottom: '#b9c6a6', horizon: 0.05, grain: 0.7 }));

    // ---- ground: moss paper, a darker forest floor further back
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), paperMat(W, { color: '#4d6631', color2: '#6f8a40', trans: 0, mottle: 0.45 })); gnd.rotation.x = -Math.PI / 2; scene.add(gnd);
    // far: tall trunk silhouettes cut from paper, two layers lost in the noon mist
    [['#7d8a6c', -48, 3.2, 31], ['#69785a', -34, 2.4, 32]].forEach(([c, z, wd, sd]) => { const R = (() => { let r = sd; return () => (r = (r * 16807) % 2147483647) / 2147483647; })(); const parts = [];
      for (let i = 0; i < 16; i++) { const x = -60 + i * 8 + (R() - 0.5) * 5, w = wd * (0.6 + R() * 0.7); const g = card([[-w / 2, 0], [w / 2, 0], [w * 0.36, 40], [-w * 0.36, 40]], 0.05); g.translate(x, 0, z); parts.push(g); }
      scene.add(new THREE.Mesh(merge(parts), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.5 }))); });
    { const m = new THREE.Mesh(ridge({ w: 140, h: 3, seed: 8, rough: 0.6 }), paperMat(W, { color: '#5c6e48', trans: 0 })); m.position.set(0, -0.3, -26); scene.add(m); }

    // ---- giant 紅檜 trunks: faceted, fluted, buttressed, with peeling layered bark strips
    const bark = paperMat(W, { color: '#7c4330', color2: '#9c5c42', trans: 0.05, mottle: 2.2, grain: 1.3 });
    const barkL = paperMat(W, { color: '#c27a50', color2: '#d8946a', trans: 0.2, mottle: 3, solid: true });
    const barkD = paperMat(W, { color: '#4a2418', color2: '#5e2f20', trans: 0.1, mottle: 3, solid: true });
    const barkE = paperMat(W, { color: '#f0d2aa', color2: '#e2bb90', trans: 0.3, mottle: 2, solid: true });
    const strips = (list, mat) => { scene.add(new THREE.Mesh(merge(list.map((x) => x.caps)), mat), new THREE.Mesh(merge(list.map((x) => x.sides)), barkE)); };
    const mv = (o, x, z) => { o.caps.translate(x, 0, z); o.sides.translate(x, 0, z); return o; };
    const mossM = paperMat(W, { color: '#5f8a34', color2: '#87a845', trans: 0.3, mottle: 5, solid: true });
    const TR = [[-4.7, 3.3, 1.0, 1], [8.2, 4.2, 1.15, 2], [-3.5, -2.8, 1.3, 3], [1.0, -5.0, 1.55, 4], [-7.6, -6.2, 1.7, 5], [8.0, -5.8, 1.4, 6], [-2.0, -11, 2.0, 7], [4.6, -13, 2.1, 8], [-9.5, -14, 2.2, 9], [11.5, -12, 2.0, 10], [1.4, -20, 2.5, 11], [-6.5, -22, 2.5, 12], [9.5, -24, 2.6, 13]];
    const tGeos = [], sGeos = [], dGeos = [];
    for (const [x, z, r, sd] of TR) { const g = trunkGeo({ r, h: 46, seed: sd, flutes: 8 + (sd % 4), lean: (sd % 3 - 1) * 0.012 }); g.translate(x, 0, z); tGeos.push(g); const near = z > -8, b1 = barkStrips({ r, h: near ? 9 : 6, n: near ? 44 : 14, seed: sd + 40, y0: 0.7, split: true }), b2 = barkStrips({ r, h: near ? 9 : 6, n: near ? 30 : 10, seed: sd + 90, y0: 0.9, out: 1.14, split: true }); sGeos.push(mv(b1, x, z)); dGeos.push(mv(b2, x, z)); }
    scene.add(new THREE.Mesh(merge(tGeos), bark)); strips(sGeos, barkL); strips(dGeos, barkD);
    // the hollow tree (opening toward the loop) with a dark cavity, a little lantern and the file cabinet inside
    { const g = trunkGeo({ r: 0.95, h: 46, seed: 21, flutes: 10, flare: 0.5, hole: { at: HOLE, half: 0.6, top: 1.55 } }); g.translate(TREE[0], 0, TREE[1]); scene.add(new THREE.Mesh(g, bark));
      strips([mv(barkStrips({ r: 0.95, h: 9, n: 30, seed: 66, y0: 1.7, split: true }), TREE[0], TREE[1]), mv(barkStrips({ r: 0.95, h: 1.6, n: 14, seed: 67, y0: 1.25, arc: [HOLE, 0.75], out: 1.16, split: true }), TREE[0], TREE[1])], barkL);
      strips([mv(barkStrips({ r: 0.95, h: 9, n: 18, seed: 68, y0: 1.8, out: 1.15, split: true }), TREE[0], TREE[1])], barkD);
      const cav = trunkGeo({ r: 0.72, h: 2.0, seed: 22, flutes: 6, flare: 0.1, taper: 0.2, rows: 12, hole: { at: HOLE, half: 0.75, top: 1.6 } }); cav.translate(TREE[0], 0, TREE[1]); scene.add(new THREE.Mesh(cav, paperMat(W, { color: '#3a2116', color2: '#4c2c1c', trans: 0 })));}
    const cab = new THREE.Group(); cab.position.set(TREE[0] + HD[0] * 0.28, 0, TREE[1] + HD[1] * 0.28); cab.rotation.y = HOLE; scene.add(cab);
    cab.add(cabinetFrame(W));
    const drawers = [0.2, 0.48, 0.76].map((y) => { const d = new THREE.Group(); d.position.set(0, y, 0.0); cab.add(d); d.add(drawerGeo(W)); return d; });
    const fileTag = tag(ctx, W, '志工表', { size: 52, scale: 0.0016, h: 0.085, color: '#f6ecd4', ink: '#6a3b1c' }); fileTag.group.position.set(0, 0.045, 0.244); drawers[1].add(fileTag.group);
    { const AM = alishanMats(W), K = kit(), lx = TREE[0] + HD[0] * 0.25, lz = TREE[1] + HD[1] * 0.25;
      K.add(paperMat(W, { color: '#f4c27a', color2: '#ffd896', trans: 1, emit: '#ff9a40', emitK: 1.5, solid: true }), box(0.1, 0.14, 0.1, lx, 1.42, lz));
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) K.add(AM.iron, box(0.012, 0.16, 0.012, lx + dx * 0.052, 1.42, lz + dz * 0.052));
      K.add(AM.iron, cyl(0.02, 0.085, 0.04, lx, 1.52, lz, 4, 0, Math.PI / 4), box(0.006, 0.12, 0.006, lx, 1.6, lz), box(0.006, 0.006, 0.36, lx, 1.66, lz - 0.1));
      K.build(scene); }

    // ---- undergrowth: ferns, moss mounds, young 扁柏 saplings (instanced)
    const clear = (x, z) => (x > -2.6 && x < 3.8 && z > -0.6) || (x > -4 && x < 6 && z > 1.4) || (x > 1 && z > SPUR_Z - 0.45 && z < SPUR_Z + 0.45) || (x > -2.5 && x < -1.2 && z > 0.4 && z < 1.8) || Math.hypot(x - TREE[0], z - TREE[1]) < 1.5;
    const fernM = paperMat(W, { color: '#4f8a2c', color2: '#7fae3e', trans: 0.6, sway: 0.6, inst: true, ic: true, mottle: 4, solid: true });
    const ferns = scatter(fernGeo({ n: 11, L: 0.6, seed: 9 }), fernM, 280, (i, R) => { let x, z, k = 0; do { x = -9 + R() * 20; z = -10 + Math.pow(R(), 0.8) * 15; k++; } while (clear(x, z) && k < 40);
      return { p: [x, 0, z], r: [0, R() * 6.28, 0], s: 0.45 + R() * 0.55, c: ['#ffffff', '#d6e8b8', '#b8cf98', '#eaf5cf'][i % 4] }; }, 31);
    scene.add(ferns);
    const moundM = paperMat(W, { color: '#4f7a2a', color2: '#7a9e40', trans: 0.2, inst: true, ic: true, mottle: 6, solid: true });
    const mounds = scatter(new THREE.IcosahedronGeometry(0.3, 0), moundM, 110, (i, R) => { let x, z, k = 0; do { x = -8 + R() * 17; z = -7 + R() * 10; k++; } while (clear(x, z) && k < 20); return { p: [x, 0.02, z], r: [0, R() * 6, 0], s: [0.6 + R(), 0.25 + R() * 0.3, 0.6 + R()], c: R() > 0.5 ? '#ffffff' : '#c9dca8' }; }, 33);
    scene.add(mounds);
    const sapM = paperMat(W, { color: '#2f5a30', color2: '#4a7a3a', trans: 0.3, sway: 0.25, inst: true, ic: true, mottle: 3 });
    scene.add(scatter(conifer({ h: 2.2, r: 0.7, tiers: 5, seed: 5 }), sapM, 40, (i, R) => { const x = -12 + R() * 26, z = -16 + R() * 11; return { p: [x, 0, z], r: R() * 6, s: 0.4 + R() * 0.7, c: R() > 0.5 ? '#ffffff' : '#bcd0a6' }; }, 35));
    // moss cushions on the buttress roots of every near trunk, 山蘇 (bird's-nest ferns) up the trunks, mossy rocks
    const mossI = paperMat(W, { color: '#4f7a2a', color2: '#86a844', trans: 0.3, inst: true, ic: true, mottle: 7, solid: true });
    const nearT = TR.filter((t) => t[1] > -8).concat([[TREE[0], TREE[1], 0.95, 21]]);
    scene.add(scatter(new THREE.IcosahedronGeometry(1, 1), mossI, nearT.length * 9, (i, R) => { const [x, z, r] = nearT[Math.floor(i / 9)]; let th = R() * 6.28; if (nearT[Math.floor(i / 9)][3] === 21 && Math.abs(((th - HOLE + 9.42) % 6.28) - 3.14) < 0.8) th += 1.6; const d = r * (1.25 + R() * 0.35), y = R() * 0.35;
      return { p: [x + Math.sin(th) * d, y, z + Math.cos(th) * d], r: [0, th, 0], s: [r * (0.28 + R() * 0.2), 0.08 + R() * 0.08, r * (0.2 + R() * 0.15)], c: ['#ffffff', '#d8e8b0', '#c4d89a'][i % 3] }; }, 61));
    const nestM = paperMat(W, { color: '#4f8a2c', color2: '#8fbf48', trans: 0.6, sway: 0.15, inst: true, ic: true, mottle: 3, solid: true });
    const nests = [[-4.7, 3.3, 1.0, 2.6, 2.2], [-3.5, -2.8, 1.3, 3.1, 0.6], [8.2, 4.2, 1.15, 2.4, 3.6], [1.0, -5.0, 1.55, 3.4, 0.2], [TREE[0], TREE[1], 0.95, 2.6, -1.4], [-7.6, -6.2, 1.7, 2.8, 0.9]];
    scene.add(scatter(nestFernGeo({ n: 12, L: 0.75, seed: 4 }), nestM, nests.length, (i, R) => { const [x, z, r, y, th] = nests[i], d = r * (1 - 0.45 * Math.min(1, y / 46)) * 0.98;
      return { p: [x + Math.cos(th) * d, y, z - Math.sin(th) * d], r: [0, th, -0.55], s: 0.8 + R() * 0.4, c: i % 2 ? '#ffffff' : '#d6e8b8' }; }, 63));
    { const AM = alishanMats(W); [[-3.3, -1.0, 0.32], [6.3, 0.7, 0.36], [-5.6, 0.6, 0.42], [2.4, -2.5, 0.3], [6.6, -2.4, 0.45], [-2.6, -3.6, 0.3]].forEach(([x, z, r], i) => {
      const g = mossRockGeo({ r, seed: 20 + i }); const m = new THREE.Group(); m.add(new THREE.Mesh(g.rock, AM.grey), new THREE.Mesh(g.moss, AM.moss)); m.position.set(x, 0, z); m.rotation.y = i * 1.7; scene.add(m); }); }
    // foreground framing: big fern fronds right at the lens (bottom-right, out of the headline area)
    const fgF = new THREE.Mesh(fernGeo({ n: 9, L: 1.3, seed: 41 }), paperMat(W, { color: '#3f7a26', color2: '#5f9a34', trans: 0.7, sway: 0.5, mottle: 3, solid: true })); fgF.position.set(-3.6, 0, 2.6); scene.add(fgF);

    // ---- the set: a mossy stump (the bird's perch), the oval of rail, the long line to the right
    const stump = new THREE.Mesh(trunkGeo({ r: 0.27, h: 0.6, seed: 51, rows: 4, flare: 0.5, taper: 0.05, flutes: 7 }), bark); stump.position.set(-0.78, 0, 0.5); scene.add(stump);
    { const top = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), paperMat(W, { color: '#d9a878', color2: '#c48e5e', trans: 0, mottle: 9 })); top.rotation.x = -Math.PI / 2; top.position.set(-0.78, 0.6, 0.5); scene.add(top);
      const ms = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), mossM); ms.scale.set(1.4, 0.5, 1.2); ms.position.set(-0.92, 0.07, 0.72); scene.add(ms);
      const ringM = paperMat(W, { color: '#b07a4e', color2: '#a06c44', trans: 0, mottle: 6, solid: true });
      for (const [r0, r1] of [[0.07, 0.085], [0.14, 0.152], [0.2, 0.21]]) { const rg = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 18), ringM); rg.rotation.x = -Math.PI / 2; rg.position.set(-0.78, 0.603, 0.5); scene.add(rg); }
      const ms2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), mossM); ms2.scale.set(1.3, 0.35, 0.8); ms2.position.set(-0.6, 0.56, 0.28); ms2.rotation.y = 0.8; scene.add(ms2);
      const sf = new THREE.Mesh(fernGeo({ n: 6, L: 0.32, seed: 77 }), paperMat(W, { color: '#4f8a2c', color2: '#7fae3e', trans: 0.6, sway: 0.4, mottle: 4, solid: true })); sf.position.set(-1.02, 0, 0.32); scene.add(sf); }
    const railM = paperMat(W, { color: '#3a3330', color2: '#4a403a', trans: 0.05, solid: true });
    const slpM = paperMat(W, { color: '#7e5a3a', color2: '#9a7048', trans: 0.08, mottle: 5, grain: 1.6, solid: true }), balM = ballastMat(W);
    const opts = [], N = 72; for (let i = 0; i <= N; i++) opts.push(oval((i / N) * Math.PI * 2));
    const tk = trackGeo(opts, { gauge: 0.32, ballast: 0.07 }); scene.add(new THREE.Mesh(tk.rails, railM), new THREE.Mesh(tk.sleepers, slpM), new THREE.Mesh(tk.ballast, balM));
    const sp = trackGeo([[OC[0] + 0.3, SPUR_Z], [12, SPUR_Z], [26, SPUR_Z - 1.2], [40, SPUR_Z - 4]], { gauge: 0.32, ballast: 0.07 }); scene.add(new THREE.Mesh(sp.rails, railM), new THREE.Mesh(sp.sleepers, slpM), new THREE.Mesh(sp.ballast, balM));
    // three stakes with tiny tags marking the loop: 寫 → 做 → 帶回
    const stakeM = paperMat(W, { color: '#d1ad72', color2: '#b08a50', trans: 0.15 });
    const loopTags = [['模型：寫指令', [-0.55, 1.42], 0.62], ['工具：去做', [3.55, 1.05], 0.62], ['結果：帶回來', [1.4, -0.42], 0.72]].map(([s, [x, z], h]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const stk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, h, 5), stakeM); stk.position.y = h / 2; g.add(stk);
      const t = tag(ctx, W, s, { size: 48, scale: 0.0017, h: 0.1, color: '#f4ead2', ink: s.startsWith('模型') ? '#1f5a8a' : '#5a3a1c' }); t.group.position.y = h + 0.05; g.add(t.group); return { g, t }; });

    // ---- people
    const garyF = standee(W, 'gary_front', { h: 1.7, aspect: CAST.gary_front }); garyF.group.position.set(-1.85, 0, 1.05); scene.add(garyF.group);
    const garyP = standee(W, 'gary_point', { h: 1.7, aspect: CAST.gary_point }); garyP.group.position.set(-1.8, 0, 1.0); scene.add(garyP.group);
    const note = tag(ctx, W, '缺志工表', { size: 56, scale: 0.0019, h: 0.17, color: '#f7f0de', ink: '#5a2e1a', trans: 0.7 }); scene.add(note.group);

    // ---- the magpie on the stump
    const bird = magpie(W, { scale: 0.5 }); const BP = new THREE.Vector3(-0.78, 0.8, 0.5); bird.group.position.copy(BP); scene.add(bird.group);
    // ---- the hand-car
    const car = handcar(W, { gauge: 0.32 }); scene.add(car.group); const carSh = blob(0.42, 0.35); scene.add(carSh);
    // ---- slips: the bird's words (b0), the cyan instruction (b1), the warm result (b1→b2)
    const say = tag(ctx, W, '請你打開檔案', { size: 60, scale: 0.0021, h: 0.19, color: '#eef4f6', ink: '#1d4f86', glow: '#5fc8ff', glowK: 0.18 }); scene.add(say.group);
    const ins = tag(ctx, W, '開啟 志工表', { size: 60, scale: 0.002, h: 0.18, color: '#bfeeff', ink: '#06304e', glow: '#3fd0ff', glowK: 1.1, gold: 0 }); scene.add(ins.group);
    const res = tag(ctx, W, '讀到 29 列', { size: 60, scale: 0.002, h: 0.18, color: '#fbefd2', ink: '#6a3414', glow: '#ffb060', glowK: 0.35, gold: 1 }); scene.add(res.group);

    // ---- a 帝雉 (Mikado pheasant) picking its way across the forest floor
    const PH = pheasant(W), phe = PH.group; scene.add(phe); phe.add(blob(0.28, 0.35)); phe.userData.head = PH.head;
    phe.scale.setScalar(1.25);

    // ---- noon god-rays through the canopy + dust motes floating in them
    const shafts = rays(W, [{ p: [-3.6, 15, -2.8], w: 1.6, rz: 0.32 }, { p: [-1.2, 15, -3.2], w: 2.4, rz: 0.3 }, { p: [1.6, 15, -1.6], w: 1.2, rz: 0.33 }, { p: [3.5, 15, -4.0], w: 2.8, rz: 0.31 }, { p: [-6.5, 15, -6], w: 2.2, rz: 0.3 }, { p: [6.6, 15, -7], w: 2.0, rz: 0.3 }, { p: [0.2, 15, 0.8], w: 0.9, rz: 0.34, k: 0.8 }], { color: '#fff1c6', k: 0.42 });
    scene.add(shafts);
    const motes = makeParticles({ count: 220, box: [14, 6, 9], center: [0.5, 2.6, -1.5], size: [0.012, 0.035], color: '#fff3cf', color2: '#e8ffd0', intensity: 2.2, seed: 9, drift: [0.04, -0.03, 0.02], twinkle: 0.8 }); scene.add(motes.mesh);

    const PF = new THREE.Vector3(2.0, 1.25, 4.7), TF = new THREE.Vector3(6.3, 0.45, 0.9);
    const cut = rig(cam, [
      { p: [0.15, 1.9, 8.9], t: [0.7, 1.15, -0.1], fov: 30 },
      { p: [0.8, 3.0, 7.7], t: [1.25, 0.5, 0.1], fov: 31, ease: 2.6 },
      { p: [-0.25, 1.5, 5.6], t: [-0.9, 0.8, 0.5], fov: 28 },
    ], { drift: (s, P, T) => {
      const open = 1 - E.io2(clamp(s.t / 8)); P.z += 2.2 * open * (1 - s.k(1, 0, 2.6)); P.y += 0.35 * open * (1 - s.k(1, 0, 2.6));
      const fol = s.k(2, 3.9, 6.3, E.io2); P.lerp(PF, fol); T.lerp(TF, fol);
      P.x += Math.sin(s.t * 0.11) * 0.08; P.y += Math.sin(s.t * 0.15) * 0.03; } });
    const sh = shell(ctx, st, 'forest');

    const V = new THREE.Vector3(), V2 = new THREE.Vector3(), DW = new THREE.Vector3(), SL = new THREE.Vector3(), RP = new THREE.Vector3();
    const carAt = (th) => { const [x, z] = oval(th), [dx, dz] = ovalD(th); return { x, z, yaw: -Math.atan2(dz, dx), d: th * 1.25 }; };
    const slotW = (out) => out.copy(car.slot).applyMatrix4(car.group.matrixWorld);
    const bill = (g) => g.quaternion.copy(cam.quaternion);
    const arc = (a, b, k, hgt, out) => out.lerpVectors(a, b, k).setY(lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * hgt);

    return {
      update(s) {
        cut(s); W.tick(s, cam); motes.U.uT.value = s.t;
        // MIST entrance: the forest starts drowned in white noon mist and clears over ~2.5 s
        const mist = 1 - E.io2(clamp((s.t - 0.2) / 2.6)); W.U.uFogD.value = lerp(FOG, 0.19, mist); shafts.userData.mat.uniforms.uA.value = 0.55 + 0.45 * (1 - mist);

        // ---- the hand-car's path: Gary sets it down (b1 0.2–1.8) → front arc out (3.6–5.8) → back arc home (7.9–9.9) → b2: off right
        const put = s.k(1, 0.3, 1.9, E.io2), out = s.k(1, 3.6, 5.8, E.io2), back = s.k(1, 7.9, 9.9, E.io2), go = s.k(2, 3.5, 6.2, E.io2);
        let C;
        if (go > 0) { const th = Math.min(go * 2.2, 1) * Math.PI / 2; C = carAt(th); if (go * 2.2 > 1) { const ex = (go * 2.2 - 1) / 1.2; C = { x: OC[0] + ex * 6.2, z: SPUR_Z, yaw: 0, d: Math.PI / 2 * 1.25 + ex * 6.2 }; } }
        else if (back > 0) C = carAt(Math.PI + back * Math.PI);
        else C = carAt(out * Math.PI);
        car.group.position.set(C.x, 0, C.z); car.group.rotation.set(0, C.yaw, 0);
        const moving = (out > 0 && out < 1) || (back > 0 && back < 1) || (go > 0) ? 1 : 0.15; car.roll(C.d * 1.3, moving);
        if (put < 1) { const from = V.set(-1.45, 1.05, 1.15); car.group.position.lerpVectors(from, V2.set(C.x, 0, C.z), put); car.group.position.y = lerp(1.05, 0, E.io2(put)) + Math.sin(Math.PI * put) * 0.2; car.group.rotation.set(0, lerp(-0.6, C.yaw, put), (1 - put) * 0.25); }
        car.group.visible = s.p[1] > 0;
        carSh.visible = car.group.visible; carSh.position.set(car.group.position.x, 0.06, car.group.position.z); carSh.scale.setScalar(1 - clamp(car.group.position.y) * 0.6);
        car.group.updateMatrixWorld(true);

        // ---- the bird
        const lungeIn = s.k(0, 1.5, 2.3, E.out3), lungeOut = s.k(0, 2.6, 3.3, E.io2), lunge = lungeIn * (1 - lungeOut);
        const turnCab = s.k(0, 0.6, 1.5, E.io2) * (1 - s.k(0, 3.6, 4.4, E.io2));
        let yaw = lerp(-2.25, 0.15, turnCab);
        yaw = lerp(yaw, -0.25, s.k(1, 0, 1.5, E.io2));                                      // b1: looks at the car beside it
        const follow = s.k(1, 3.6, 4.5) * (1 - s.k(1, 9.8, 10.4)); yaw = lerp(yaw, 0.35 - (back > 0 ? 0.25 : 0), follow * 0.6);
        yaw = lerp(yaw, -2.55, s.k(2, 0.1, 0.9, E.io2));                                    // b2: turns to report to Gary
        yaw = lerp(yaw, -0.1, s.k(2, 3.0, 3.5, E.io2));
        const hop = s.k(2, 3.0, 3.55, E.io2);
        bird.group.rotation.set(0, yaw, 0);
        bird.group.position.copy(BP); bird.group.position.x += lunge * 0.14 * Math.cos(yaw); bird.group.position.z -= lunge * 0.14 * Math.sin(yaw); bird.group.position.y += lunge * 0.06;
        if (hop > 0) { const onCar = V.copy(car.perch).setY(car.perch.y + 0.345 * 0.5).applyMatrix4(car.group.matrixWorld); arc(BP, onCar, hop, 0.35, bird.group.position); }
        bird.body.rotation.z = -lunge * 0.35 + s.k(1, 2.0, 2.4) * (1 - s.k(1, 2.8, 3.2)) * -0.35 + s.k(1, 10.0, 10.5) * (1 - s.k(2, 0.4, 1.0)) * 0.15;
        const writing = s.k(1, 2.0, 2.3) * (1 - s.k(1, 2.9, 3.2));
        const glow = lerp(0.55, 1, Math.max(writing, s.k(2, 0.4, 1.2) * (1 - s.k(2, 3.0, 4)))) + 0.25 * s.k(0, 3.4, 3.8) * (1 - s.k(0, 4.8, 5.4));
        bird.pose(s.t, { flap: Math.max(lunge * 0.9, hop * (1 - hop) * 3, s.k(2, 0.0, 0.4) * (1 - s.k(2, 0.6, 1.0)) * 0.5), fold: 1 - Math.max(lungeIn * (1 - s.k(0, 2.35, 2.6)), hop > 0 && hop < 1 ? 1 : 0), glow, bob: 1 });

        // ---- b0: Gary reads the note; the bird's word-slip
        const g1 = s.p[1] > 0 && s.k(1, 0, 0.35) >= 1 ? 1 : 0;
        garyP.group.visible = !!g1 && s.k(2, 0, 0.6) < 1; garyF.group.visible = !garyP.group.visible;
        garyF.group.position.y = Math.sin(s.t * 1.1) * 0.004; garyF.group.rotation.z = Math.sin(s.t * 0.8) * 0.005 - s.k(2, 1.5, 2.1, E.io2) * (1 - s.k(2, 2.4, 3.0, E.io2)) * 0.05;
        garyP.group.rotation.z = -0.05 * s.k(1, 0.2, 1.2, E.io2) * (1 - s.k(1, 1.8, 2.6, E.io2));
        const noteUp = 1 - s.k(0, 3.4, 4.2, E.io2) * 0.0; const noteA = (1 - s.k(1, 0, 0.4)) * noteUp;
        note.group.position.set(-1.55, 1.24 - s.k(0, 3.6, 4.4, E.io2) * 0.12, 1.32); note.group.rotation.set(-0.25, 0.35, 0.05); note.group.scale.setScalar(1); note.show(noteA * (1 - mist));
        const sayA = s.k(0, 3.3, 3.8, E.outBack) * (1 - s.k(1, 0, 0.5));
        say.group.position.set(BP.x + 0.15, BP.y + 0.62 + (1 - clamp(sayA)) * -0.1, BP.z + 0.1); say.group.scale.setScalar(Math.max(sayA, 0.001)); bill(say.group); say.show(clamp(sayA));
        fileTag.show(1 - mist);

        // ---- b1: instruction slip (cyan) — written at the beak, dropped in the car, carried, filed in the drawer
        const beak = V.set(BP.x + 0.35, BP.y + 0.45, BP.z + 0.05);
        const iw = s.k(1, 2.0, 2.8, E.outBack), idrop = s.k(1, 3.0, 3.5, E.io2), iin = s.k(1, 5.95, 6.6, E.io2);
        const drawerOpen = s.k(1, 5.6, 6.1, E.out3) * (1 - s.k(1, 7.6, 8.2, E.io2));
        drawers[1].position.z = drawerOpen * 0.36;
        cab.updateMatrixWorld(true); const drawerW = DW.set(0, 0.2, 0.25).applyMatrix4(drawers[1].matrixWorld);
        const slot = slotW(SL);
        if (iin > 0) { arc(slot, drawerW, iin, 0.25, ins.group.position); ins.group.scale.setScalar(lerp(1, 0.35, iin)); }
        else if (idrop > 0) { arc(beak, slot, idrop, 0.2, ins.group.position); ins.group.scale.setScalar(1); }
        else { ins.group.position.copy(beak); ins.group.scale.setScalar(Math.max(iw, 0.001)); }
        const insA = clamp(iw) * (1 - s.k(1, 6.45, 6.65));
        bill(ins.group); ins.show(insA);

        // ---- result slip (warm): rises from the drawer, rides home, held up for the bird (b1 end) and reported to Gary (b2)
        const rup = s.k(1, 6.6, 7.2, E.outBack), rin = s.k(1, 7.2, 7.75, E.io2), rlift = s.k(1, 9.95, 10.6, E.io2);
        const rrep = s.k(2, 0.2, 1.2, E.io2), rback = s.k(2, 2.9, 3.4, E.io2);
        const mid = V.set(-1.3, 1.5, 0.9), readP = RP.set(BP.x + 0.42, BP.y + 0.5, BP.z + 0.12);
        if (rback > 0) { arc(mid, slot, rback, 0.15, res.group.position); res.group.scale.setScalar(lerp(1.25, 1, rback)); }
        else if (rrep > 0) { arc(readP, mid, rrep, 0.12, res.group.position); res.group.scale.setScalar(lerp(1, 1.25, rrep)); }
        else if (rlift > 0) { arc(slot, readP, rlift, 0.15, res.group.position); res.group.scale.setScalar(1); }
        else if (rin > 0) { arc(V2.copy(drawerW).setY(drawerW.y + 0.35), slot, rin, 0.2, res.group.position); res.group.scale.setScalar(1); }
        else { res.group.position.copy(drawerW).setY(drawerW.y + rup * 0.35); res.group.scale.setScalar(lerp(0.35, 1, clamp(rup))); }
        bill(res.group); res.show(clamp(rup * 1.5));

        // loop stakes: each appears as its step happens, gone by b2
        const tagIn = [s.k(1, 2.2, 2.7, E.outBack), s.k(1, 5.6, 6.1, E.outBack), s.k(1, 8.0, 8.5, E.outBack)];
        loopTags.forEach((L, i) => { const a = clamp(tagIn[i]) * (1 - s.k(2, 0, 0.6)); L.g.scale.setScalar(Math.max(0.001, tagIn[i] * (1 - s.k(2, 0, 0.6)))); L.g.visible = a > 0.01; bill(L.t.group); L.t.show(a); });

        // 帝雉 strolls and pecks
        const px = -4.8 + s.t * 0.2; phe.position.set(Math.min(px, 3.0), 0, -3.3 + Math.sin(s.t * 0.2) * 0.2); phe.rotation.y = 0.1;
        const peck = Math.max(0, Math.sin(s.t * 1.7)); PH.head.position.y = 0.52 - peck * 0.1; PH.head.position.x = 0.28 + peck * 0.04; PH.head.rotation.z = -peck * 0.5; PH.tail.rotation.z = 0.12 + Math.sin(s.t * 1.3) * 0.03 + peck * 0.05;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
