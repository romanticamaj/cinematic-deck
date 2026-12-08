// S-ridge 一群鳥 — 南投・合歡山，午後. Multi-agent: split only what separates; someone merges and checks; more birds, more cost.
// b0 (enters by TILT UP: we start in the sky among paper cumulus, then settle onto the 箭竹 ridge above a sea of clouds)
//    Gary and Angela on the ridge; Angela's photos in three stacks tagged 北/中/南, three far peaks tagged the same.
// b1 HERO the lead magpie splits the job; three smaller magpies carry one stack each along three separate lanes to three
//    peaks at the same time, work there, and fly back with pages (different counts, different paper); the lead merges.
// b2 a fourth bird (the checker) lands on the merged stack, inspects, and sends one section back with a red-gold tab.
// b3 every bird spends: a column of glowing token coins grows above each one; dusk comes and the birds' inner glows
//    rise and gather into one light at screen (.5,.45) — the next scene graphic-matches it to a sky lantern.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge as ridgeGeo, conifer, cloudCard, backdrop, scatter, magpie, standee, blob, V3 } from './lib/paper.js';
import { CAST } from './lib/cast.js';
import { glow, smallBird, grassTuft, deadFir, rockGeo, sheetStack } from './lib/paper-ridge.js';

const S = byId('ridge');
// ground height of the 箭竹 knoll (drops away to the cloud sea beyond z≈-4)
const H = (x, z) => 0.18 * Math.sin(0.45 * x + 0.6) * Math.cos(0.33 * z) + 0.12 * Math.sin(0.9 * x - 0.4 * z) - 0.09 * Math.max(0, -z - 3.5) ** 2 - 0.03 * Math.max(0, Math.abs(x) - 8) ** 2;
const C3 = (a, b, k) => new THREE.Color().lerpColors(a, b, k);

export const ridge = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 900, look: { exposure: 1.0, bloom: 0.6, threshold: 0.95, knee: 0.6, contrast: 1.1, saturation: 1.04, vignette: 0.42, grain: 0.04, halation: 0.35, warm: 0.04, lift: [0.01, 0.012, 0.02] } });
    const { scene, cam } = st; scene.add(cam);
    const KEY0 = { key: '#fff0d8', keyI: 1.25, keyDir: [0.7, 0.6, 0.35], sky: '#9ec3ee', ground: '#6a7a44', fog: '#cfdff0' };
    const W = paperWorld(scene, { ...KEY0, hemiI: 0.3, density: 0.006, lamp: '#7cc8ff', lampI: 0, lampR: 1.2, lampP: [0.4, 1.2, -0.4] });
    const sky = backdrop(W, { top: '#2c5fae', mid: '#83b2e4', bottom: '#eef0ea', horizon: 0.04, sun: true, sunDir: [0.7, 0.42, 0.3], sunSize: 0.03, sunColor: '#fff6e0', sunK: 3 });
    scene.add(sky); const SU = sky.material.uniforms;
    const SKY0 = { top: SU.uTop.value.clone(), mid: SU.uMid.value.clone(), bot: SU.uBot.value.clone() };
    const SKY1 = { top: V3('#2b3566'), mid: V3('#c77a6a'), bot: V3('#ffc489') };

    // ---- far: the three survey regions — three separate peaks rising out of the sea of clouds — plus far ranges
    const REG = [{ x: -15, z: -56, h: 11, seed: 31, c: '#4f7a8e', label: '北' }, { x: 2, z: -74, h: 14, seed: 32, c: '#5d849c', label: '中' }, { x: 18, z: -58, h: 10, seed: 33, c: '#4a7488', label: '南' }];
    [['#a9c0d8', 260, 12, -150, 7, -30], ['#93afcc', 200, 9, -115, 8, 40], ['#86a3c0', 140, 6, -95, 9, -10]].forEach(([c, w, h, z, sd, x]) => { const m = new THREE.Mesh(ridgeGeo({ w, h, seed: sd, rough: 0.35, peaks: 2.2 }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.5 })); m.position.set(x, -5, z); scene.add(m); });
    REG.forEach((r) => {
      const g = ridgeGeo({ w: 26, h: r.h, seed: r.seed, rough: 0.3, peaks: 0.4, below: 4 }); const p = g.getAttribute('position'); let mx = 0, my = -1e9;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > my) { my = p.getY(i); mx = p.getX(i); }
      const m = new THREE.Mesh(g, paperMat(W, { color: r.c, color2: '#7a9ab8', trans: 0, grain: 0.7, mottle: 0.4 })); m.position.set(r.x, -4.5, r.z); scene.add(m);
      r.top = new THREE.Vector3(r.x + mx, -4.5 + my, r.z); r.D = r.top.clone().add(new THREE.Vector3(0, 3.2, 1.5));
    });
    // mid: dark-green fir ridges framing left and right, with 冷杉 silhouettes
    const midMat = paperMat(W, { color: '#4d6a44', color2: '#5e7d4c', trans: 0, mottle: 0.5 });
    [[-17, -20, 22, 6, 41], [16, -22, 20, 5, 42], [-9, -30, 30, 3.5, 43]].forEach(([x, z, w, h, sd]) => { const m = new THREE.Mesh(ridgeGeo({ w, h, seed: sd, rough: 1.1, peaks: 1 }), midMat); m.position.set(x, -4.5, z); scene.add(m); });
    const fir = paperMat(W, { color: '#2f4a34', color2: '#3d5a3c', edge: '#4a6448', trans: 0.1, inst: true, ic: true, mottle: 3 });
    scene.add(scatter(conifer({ h: 2.4, r: 0.6, tiers: 6, seed: 4 }), fir, 90, (i, R) => { const side = i % 2 ? 1 : -1; const x = side * (7 + R() * 12), z = -6 - R() * 8; return { p: [x, H(x, z) - 0.1, z], r: R() * 6, s: 0.7 + R() * 0.8, c: R() > 0.5 ? '#ffffff' : '#c9d6c0' }; }, 44));
    // white dead firs (白木林)
    const bone = paperMat(W, { color: '#e9e4d6', color2: '#cfc8b4', edge: '#f2eee2', trans: 0.1, inst: true, mottle: 4 });
    scene.add(scatter(deadFir({ h: 3.4, seed: 6 }), bone, 9, (i, R) => { const side = i % 2 ? 1 : -1; const x = side * (5.5 + R() * 6), z = -3.5 - R() * 5; return { p: [x, H(x, z) - 0.05, z], r: [(R() - 0.5) * 0.2, R() * 6, (R() - 0.5) * 0.2], s: 0.7 + R() * 0.6 }; }, 45));

    // ---- the sea of clouds: rows of cut-paper cumulus over a white paper floor, drifting in depth layers
    const cloudFloor = new THREE.Mesh(new THREE.PlaneGeometry(500, 300), paperMat(W, { color: '#f4f2ec', color2: '#dfe6ee', trans: 0.3, mottle: 0.08 })); cloudFloor.rotation.x = -Math.PI / 2; cloudFloor.position.set(0, -3.3, -160); scene.add(cloudFloor);
    const cMat = paperMat(W, { color: '#ffffff', color2: '#e8edf4', edge: '#ffffff', emit: '#e8f0ff', emitK: 0.18, trans: 0.75, inst: true, ic: true, mottle: 2 });
    const cloudRows = [0, 1, 2].map((L) => { const g = scatter(cloudCard({ w: 4, h: 1.2, seed: 50 + L }), cMat, 70, (i, R) => { const z = -10 - L * 26 - R() * 30; return { p: [(R() - 0.5) * 140, -3.4 + R() * 0.9 + L * 0.15, z], r: [0, (R() - 0.5) * 0.3, 0], s: [1.2 + R() * 2.4, 0.8 + R() * 1.2, 1], c: ['#ffffff', '#f3f0ea', '#e6edf6'][i % 3] }; }, 60 + L); scene.add(g); return g; });
    // overhead cumulus (where the tilt-up enters)
    const hiMat = paperMat(W, { color: '#ffffff', color2: '#eef2f8', edge: '#ffffff', trans: 0.8, mottle: 1.5, emit: '#eef4ff', emitK: 0.35 });
    const hi = new THREE.Group(); scene.add(hi);
    { const R = rng(71); for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(cloudCard({ w: 5 + R() * 7, h: 2.2 + R() * 2, seed: 80 + i }), hiMat); m.position.set((R() - 0.5) * 56, 14 + R() * 16, -16 - R() * 22); m.rotation.set(0.5, (R() - 0.5) * 0.5, (R() - 0.5) * 0.12); hi.add(m); } }

    // ---- the 箭竹 knoll: displaced paper ground + instanced grass tufts (bigger close to the lens)
    const gg = new THREE.PlaneGeometry(64, 44, 128, 88); gg.translate(0, 8, 0);   // local (x, -z); height goes to local z
    { const p = gg.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, H(p.getX(i), -p.getY(i))); gg.computeVertexNormals(); }
    { const gm = new THREE.Mesh(gg, paperMat(W, { color: '#7f9a44', color2: '#9cb256', trans: 0, mottle: 0.6 })); gm.rotation.x = -Math.PI / 2; scene.add(gm); }
    const grass = paperMat(W, { color: '#a9c05a', color2: '#c3cf70', edge: '#d6dc8e', trans: 0.55, sway: 0.5, inst: true, ic: true, mottle: 4 });
    scene.add(scatter(grassTuft({ h: 0.55, n: 11, seed: 3 }), grass, 1500, (i, R) => {
      let x, z; do { x = (R() - 0.5) * 30; z = 9 - Math.pow(R(), 0.8) * 19; } while ((Math.abs(x - 0.4) < 1.6 && Math.abs(z + 0.5) < 0.95) || (Math.abs(x + 1.55) < 0.55 && Math.abs(z + 1.1) < 0.55) || (Math.abs(x + 1.05) < 0.4 && Math.abs(z - 1.6) < 0.4) || (z > 0.4 && Math.abs(x - lerp(0.4, -1.2, (z + 0.5) / 11)) < 0.9 + z * 0.08));
      const near = clamp((z - 4) / 4); return { p: [x, H(x, z) - 0.03, z], r: [0, R() * 6.28, 0], s: (0.75 + R() * 0.6) * (1 + near * 0.7), c: ['#ffffff', '#d9e3a8', '#b9c98a', '#f0e8b0', '#9fb878'][i % 5] }; }, 90));
    // foreground framing: tall tufts right at the lens edges
    scene.add(scatter(grassTuft({ h: 1.1, n: 16, seed: 9 }), grass, 22, (i, R) => { const side = i % 2 ? 1 : -1; const x = side * (2.6 + R() * 2.2), z = 4.5 + R() * 2.2; return { p: [x, H(x, z) - 0.05, z], r: [0, R() * 6, 0], s: 1 + R() * 0.6, c: '#c8d890' }; }, 91));

    // ---- set pieces: the flat survey rock, a stone cairn for the lead bird, a small front rock
    const rockMat = paperMat(W, { color: '#8f8a80', color2: '#a9a396', edge: '#b5ae9f', trans: 0, mottle: 3, grain: 1.2 });
    const BC = new THREE.Vector3(0.4, H(0.4, -0.5) - 0.08, -0.5);
    const boulder = new THREE.Mesh(rockGeo({ w: 3.0, h: 0.5, d: 1.5, seed: 9, flat: 0.96 }), rockMat); boulder.position.copy(BC); scene.add(boulder);
    const TOP = BC.y + 0.5 + 0.01;
    { const b = blob(1.9, 0.35); b.position.set(BC.x, BC.y + 0.09, BC.z); scene.add(b); }
    const cairn = new THREE.Group(); cairn.position.set(-1.55, H(-1.55, -1.1) - 0.05, -1.1); scene.add(cairn);
    [[0.9, 0.42, 0.8, 0], [0.7, 0.36, 0.6, 0.36], [0.46, 0.3, 0.42, 0.66]].forEach(([w, h, d, y], i) => { const m = new THREE.Mesh(rockGeo({ w, h, d, seed: 20 + i, flat: 0.9 }), rockMat); m.position.y = y; m.rotation.y = i * 0.7; cairn.add(m); });
    cairn.updateMatrixWorld(true);
    const LP = (() => { const r = new THREE.Raycaster(new THREE.Vector3(-1.55, cairn.position.y + 3, -1.1), new THREE.Vector3(0, -1, 0)); const h = r.intersectObject(cairn, true)[0];
      return new THREE.Vector3(-1.55, (h ? h.point.y : cairn.position.y + 0.97) + 0.27 * 0.46, -1.1); })();   // feet on the top stone
    const frontRock = new THREE.Mesh(rockGeo({ w: 0.7, h: 0.28, d: 0.5, seed: 27 }), rockMat); frontRock.position.set(-1.05, H(-1.05, 1.6) - 0.05, 1.6); scene.add(frontRock);

    // ---- Angela's photos: three stacks, one per region, each with a small paper tag
    const photoMat = paperMat(W, { color: '#f4efe4', color2: '#e8e0cc', trans: 0.15, inst: true, ic: true, mottle: 6 });
    const SX = [-0.45, 0.4, 1.25];
    const PHOTO_C = [['#7fa36a', '#ffffff', '#5f86a8', '#d8c59a', '#9db46a'], ['#ffffff', '#6f93b6', '#a6b86a', '#c9b48a', '#88a8c8'], ['#d0b27a', '#ffffff', '#7a9b5a', '#5a80a0', '#e2cfa2']];
    const stacks = SX.map((x, i) => { const s = sheetStack(W, { n: 22, w: 0.3, d: 0.22, th: 0.008, cols: PHOTO_C[i], seed: 100 + i, mat: photoMat }); s.home = new THREE.Vector3(x, TOP, -0.3); s.group.position.copy(s.home); scene.add(s.group); return s; });
    const inkTag = (str, px, sc, color = '#2b2118') => { const t = ctx.text(str, { size: px, weight: 700, font: 'serif', color, align: 'center', valign: 'middle', shadow: 0 }); const g = t.in3D(sc, { gain: 1 }); return { t, g }; };
    const tagMat = paperMat(W, { color: '#f3ecdc', color2: '#e8dcc0', trans: 0.3, gold: 1 });
    const stackTags = SX.map((x, i) => { const g = new THREE.Group(); g.position.set(x, TOP - 0.2, 0.36); g.rotation.x = -0.3; const c = new THREE.Mesh(card([[-0.1, 0], [0.1, 0], [0.1, 0.2], [-0.1, 0.2]], 0.006), tagMat); g.add(c);
      const tx = inkTag(REG[i].label, 96, 0.0016); tx.g.position.set(0, 0.1, 0.012); g.add(tx.g); scene.add(g); return { g, t: tx.t }; });
    // survey flags on the three summits
    const pole = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1 });
    const peakTags = REG.map((r) => { const g = new THREE.Group(); g.position.copy(r.top); g.lookAt(0, r.top.y, 9); scene.add(g);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), pole); p.position.y = 1.3; g.add(p);
      const flag = new THREE.Group(); flag.position.y = 2.6; g.add(flag);
      const c = new THREE.Mesh(card([[-1.0, -0.9], [1.0, -0.9], [1.0, 0.9], [-1.0, 0.9]], 0.04), tagMat); flag.add(c);
      const tx = inkTag(r.label, 120, 0.0115); tx.g.position.set(0, 0, 0.04); flag.add(tx.g); return { g, flag, t: tx.t }; });

    // ---- people: Gary pointing at the stacks, Angela with her camera
    const gary = standee(W, 'gary_point', { h: 1.7, aspect: CAST.gary_point }); gary.flip(true); gary.group.position.set(2.45, H(2.45, 0.85), 0.85); gary.group.rotation.y = -0.3; scene.add(gary.group);
    const angela = standee(W, 'angela_camera', { h: 1.64, aspect: CAST.angela_camera }); angela.flip(true); angela.group.position.set(3.2, H(3.2, 0.15), 0.15); angela.group.rotation.y = -0.35; scene.add(angela.group);

    // ---- the birds: lead (on the cairn), three workers (on the rock), one checker (flies in at b2)
    const lead = magpie(W, { scale: 0.46 }); lead.group.position.copy(LP); scene.add(lead.group);
    // perch on the real rock surface (the boulder top isn't flat): raycast down, then lift by the leg length so feet touch stone
    boulder.updateMatrixWorld(true);
    const rc = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
    const topAt = (x, z) => { rc.set(new THREE.Vector3(x, TOP + 2, z), DOWN); const h = rc.intersectObject(boulder)[0]; return h ? h.point.y : TOP; };
    const HP = SX.map((x) => new THREE.Vector3(x + 0.3, topAt(x + 0.3, -0.75) + 0.27 * 0.36, -0.75));
    const workers = SX.map((x, i) => { const b = magpie(W, { scale: 0.36 }); b.group.position.copy(HP[i]); scene.add(b.group); return b; });
    const checker = magpie(W, { scale: 0.34 }); scene.add(checker.group);
    const birds = [lead, ...workers, checker];
    const glows = birds.map((b, i) => { const g = glow('#8fd8ff', i === 0 ? 0.45 : 0.36, 0); scene.add(g.mesh); return g; });
    const GH = [0.46, 0.36, 0.36, 0.36, 0.34];   // scale per bird (core offset)
    const FOOT = (sc) => 0.27 * sc;              // magpie legs reach ~0.27 below the group origin (scaled)

    // flight lanes: out (perch → region) and back (region → perch); dotted glow trails show the three separate lanes
    const lanes = REG.map((r, i) => {
      const a = HP[i].clone();
      const out = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(0, 1.4, -1.4)), a.clone().lerp(r.D, 0.35).add(new THREE.Vector3(0, 3.0, 0)), a.clone().lerp(r.D, 0.75).add(new THREE.Vector3(0, 2.0, 0)), r.D]);
      const back = new THREE.CatmullRomCurve3([r.D, a.clone().lerp(r.D, 0.7).add(new THREE.Vector3(0, 1.2, 0)), a.clone().lerp(r.D, 0.3).add(new THREE.Vector3(0, 2.6, 0)), a.clone().add(new THREE.Vector3(0, 1.0, -0.8)), a]);
      return { out, back, a };
    });
    const ND = 46, dotMat = new THREE.MeshBasicMaterial({ color: V3('#9fe0ff', 2.4), fog: false, transparent: true, opacity: 0.9, depthWrite: false });
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), dotMat, ND * 3); dots.frustumCulled = false; scene.add(dots);
    const DP = lanes.map((L) => Array.from({ length: ND }, (_, j) => L.out.getPointAt(0.04 + 0.96 * j / (ND - 1))));

    // returned pages: three bundles — different page counts, different paper — merged into one stack, then a cover
    const PG = [{ n: 5, c: '#f3ecdc' }, { n: 8, c: '#dfeaf4' }, { n: 4, c: '#f6e8b8' }];
    const pageMat = paperMat(W, { color: '#ffffff', trans: 0.25, inst: true, ic: true, mottle: 6 });
    const bundles = PG.map((p, i) => { const s = sheetStack(W, { n: p.n, w: 0.3, d: 0.22, th: 0.014, cols: [p.c], seed: 120 + i, mat: pageMat, jitter: 0.03 }); s.group.visible = false; scene.add(s.group); return s; });
    const M = new THREE.Vector3(0.4, TOP, -0.35);
    const slotY = []; { let y = 0; PG.forEach((p, i) => { slotY.push(y); y += bundles[i].height; }); }
    const cover = new THREE.Mesh(card([[-0.17, -0.13], [0.17, -0.13], [0.17, 0.13], [-0.17, 0.13]], 0.008), paperMat(W, { color: '#2f5f9a', color2: '#3c6fae', trans: 0.15, gold: 1 })); cover.rotation.x = -Math.PI / 2; scene.add(cover);
    // red-gold "send back" tab + tag
    const tab = new THREE.Mesh(card([[0, -0.05], [0.14, -0.05], [0.18, 0], [0.14, 0.05], [0, 0.05]], 0.006), paperMat(W, { color: '#c8322a', color2: '#d84a30', trans: 0.3, gold: 1, emit: '#ff5a2a', emitK: 0.25 })); scene.add(tab);
    const back = inkTag('退回', 72, 0.0022, '#e8b04a'); scene.add(back.g);

    // token coins: a growing column above each bird (gold paper with a blue-glowing face)
    const NCOIN = [5, 6, 7, 5, 3], CMAX = 7, GLOWC0 = V3('#8fd8ff'), GLOWC1 = V3('#ffe0b0');
    const COINB = [LP.clone().add(new THREE.Vector3(0.24, -0.16, 0.12)), ...HP.map((h) => h.clone().add(new THREE.Vector3(0.24, 0, 0.2))), M.clone().add(new THREE.Vector3(-0.3, 0, 0.16))];
    const coinMat = paperMat(W, { color: '#e2b04a', color2: '#f0c860', trans: 0.1, gold: 0.0, emit: '#ffb84a', emitK: 0.35, inst: true, mottle: 3 });
    const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.026, 14), coinMat, 5 * CMAX); coins.frustumCulled = false; scene.add(coins);
    const use = inkTag('用量', 64, 0.0026, '#f3ecdc'); scene.add(use.g);

    // living details: an Alpine accentor (岩鷚) on the front rock, two White-whiskered laughingthrushes (金翼白眉) in the grass
    const acc = smallBird(W, { kind: 'accentor', scale: 0.11 }); acc.group.position.set(-1.0, frontRock.position.y + 0.27, 1.6); acc.group.rotation.y = 0.6; scene.add(acc.group);
    const wb = [[-3.2, 0.9, -0.5], [-3.8, 0.2, -0.2]].map(([x, z, ry]) => { const b = smallBird(W, { kind: 'whitebrow', scale: 0.13 }); b.group.position.set(x, H(x, z), z); b.group.rotation.y = ry; scene.add(b.group); return b; });

    // shared temporaries
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PP = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), CP = new THREE.Vector3();
    const KEYC0 = V3('#fff0d8', 1.25), KEYC1 = V3('#ff9a5a', 1.1), SKYC0 = V3('#9ec3ee', 0.3), SKYC1 = V3('#9a8ab8', 0.28), FOG0 = V3('#cfdff0'), FOG1 = V3('#e6b49a');
    const face = (b, dir, pitch = 0) => { b.group.rotation.set(0, Math.atan2(-dir.z, dir.x), 0); b.body.rotation.z = pitch; };

    const cut = rig(cam, [
      { p: [1.0, 1.95, 8.4], t: [0.75, 1.05, -3], fov: 30 },
      { p: [-1.2, 2.0, 10.5], t: [-3.0, 2.2, -20], fov: 30, ease: 3 },
      { p: [1.5, 1.5, 2.15], t: [0.4, 0.86, -0.45], fov: 28 },
      { p: [0.75, 1.55, 4.3], t: [0.45, 0.95, -0.6], fov: 30, ease: 3 },
    ], { drift: (s, P, T) => {
      const e = s.k(0, 0, 4.6, E.io3); T.y += (1 - e) * 11; T.z -= (1 - e) * 4; P.y += (1 - e) * 0.6;          // tilt down from the sky
      P.x += Math.sin(s.t * 0.11) * 0.08 + s.k(1, 3, 11, E.io2) * 0.4 * (1 - s.k(2, 0, 2)); P.y += Math.sin(s.t * 0.15) * 0.04;
      P.z -= s.k(3, 0, 3.5, E.io2) * 0.3; const up = s.k(3, 3.0, 6, E.io2); T.y += up * 0.9; P.z += up * 0.6; } });
    const sh = shell(ctx, st, 'ridge');

    return {
      update(s) {
        cut(s); W.tick(s, cam);
        const t = s.t;
        // ---- light: crisp afternoon → dusk in b3
        const dusk = s.k(3, 1.8, 6, E.io2);
        W.U.uKeyC.value.copy(KEYC0).lerp(KEYC1, dusk); W.U.uKeyDir.value.set(lerp(0.7, 0.6, dusk), lerp(0.6, 0.22, dusk), lerp(0.35, -0.2, dusk)).normalize();
        W.U.uSkyC.value.copy(SKYC0).lerp(SKYC1, dusk); W.U.uFogC.value.copy(FOG0).lerp(FOG1, dusk);
        SU.uTop.value.copy(SKY0.top).lerp(SKY1.top, dusk); SU.uMid.value.copy(SKY0.mid).lerp(SKY1.mid, dusk); SU.uBot.value.copy(SKY0.bot).lerp(SKY1.bot, dusk);
        SU.uSunD.value.set(lerp(0.7, 0.55, dusk), lerp(0.42, 0.06, dusk), lerp(0.3, -0.8, dusk)).normalize(); SU.uSunC.value.copy(V3('#fff6e0', 3)).lerp(V3('#ff9a50', 3.4), dusk);
        // clouds drift
        cloudRows.forEach((g, L) => { g.position.x = t * (0.22 - L * 0.06); }); hi.position.x = t * 0.12;
        // ---- tags: stacks (b0) and summit flags (b0)
        const tg = s.k(0, 1.6, 2.6, E.out3);
        const tgo = 1 - s.k(1, 1.0, 1.6, E.in2); stackTags.forEach((k, i) => { k.g.scale.setScalar(Math.max(1e-3, E.outBack(clamp((tg - i * 0.1) / 0.8), 1.6) * tgo)); k.t.show(1, { style: 'fade', by: 'line', stagger: 0 }); });
        peakTags.forEach((k, i) => { const a = s.k(0, 2.6 + i * 0.35, 3.6 + i * 0.35, E.out3); k.flag.scale.set(Math.max(1e-3, a), Math.max(1e-3, a), 1); k.g.scale.y = 1; k.t.show(1, { style: 'fade', by: 'line', stagger: 0 }); });
        // ---- people
        gary.group.rotation.z = Math.sin(t * 0.8) * 0.006; angela.group.position.y = H(3.2, 0.15) + Math.sin(t * 1.1) * 0.004;
        angela.group.rotation.y = -0.35 - s.k(1, 1.2, 3, E.io2) * 0.25;
        // ---- living details
        const hop = Math.max(0, Math.sin(t * 0.9)) ** 8; acc.pose(t, { hop, peck: Math.max(0, Math.sin(t * 1.3 + 1)) ** 6 }); acc.group.position.x = -1.0 + Math.sin(Math.floor(t * 0.9 / 6.283) * 2.1) * 0.12;
        wb.forEach((b, i) => b.pose(t + i * 1.7, { hop: Math.max(0, Math.sin(t * 0.7 + i * 2)) ** 10, peck: Math.max(0, Math.sin(t * 1.1 + i)) ** 4 }));

        // ---- b1: split → three parallel flights → work → return → merge
        const split = s.k(1, 0.2, 1.4, E.lin);
        lead.group.position.copy(LP); lead.group.rotation.set(0, -0.45, 0);
        const merging = s.k(1, 9.4, 10.6, E.lin);
        let lf = Math.sin(Math.PI * split) * 0.9 + Math.sin(Math.PI * merging) * 0.7;
        // b2: checker flight + inspection
        const chIn = s.k(2, 0.2, 1.5, E.io2), insp = s.k(2, 1.5, 2.8, E.lin), pull = s.k(2, 2.6, 3.2, E.io2), tabK = s.k(2, 3.0, 3.4, E.out3), send = s.k(2, 3.6, 4.8, E.io2), settle = s.k(2, 3.2, 3.7, E.io2);
        // b3: spending + gather
        const gather = s.k(3, 3.3, 5.7, E.io2);
        // screen point (.5,.45) at ~3.4 units in front of the camera — where the glows gather
        CP.set(0, 0.1, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(3.4).add(cam.position);
        const lit = 0.55 + 0.45 * s.k(1, 0.2, 1.2) ;
        lead.pose(t, { flap: lf, fold: 1 - Math.min(1, lf * 1.4), glow: lit, bob: 0.6 });

        let di = 0;
        workers.forEach((b, i) => {
          const L = lanes[i], ko = s.k(1, 1.4 + i * 0.12, 4.6 + i * 0.12, E.io2), kw = s.k(1, 4.6, 6.4, E.lin), kb = s.k(1, 6.4 + i * 0.1, 9.0 + i * 0.1, E.io2);
          let flying = false, pitch = 0;
          if (kb > 0) { flying = kb < 1; L.back.getPointAt(kb, PP); L.back.getTangentAt(Math.min(kb, 0.999), T1); }
          else if (kw > 0) { flying = true; const a = kw * Math.PI * 2 * 1.2 + i; PP.copy(REG[i].D).add(T2.set(Math.cos(a) * 1.6, Math.sin(a * 2) * 0.3, Math.sin(a) * 1.6)); T1.set(-Math.sin(a), 0, Math.cos(a)); }
          else if (ko > 0) { flying = ko < 1; L.out.getPointAt(ko, PP); L.out.getTangentAt(Math.min(ko, 0.999), T1); }
          else { PP.copy(L.a); T1.set(1, 0, 0.4); }
          if (flying) pitch = Math.atan2(T1.y, Math.hypot(T1.x, T1.z)) * 0.6;
          b.group.position.copy(PP);
          face(b, flying ? T1 : T2.set(0.6, 0, 0.8), pitch);
          // b2: the 中 worker receives the returned section; b3: everyone rises to the gather point
          let rec = i === 1 ? Math.sin(Math.PI * s.k(2, 4.5, 5.4, E.lin)) : 0;
          if (gather > 0) { b.group.position.lerp(T2.copy(CP).add(new THREE.Vector3((i - 1) * 0.25 * (1 - gather), 0, 0)), gather); flying = true; face(b, T1.set(CP.x - HP[i].x, 0, CP.z - HP[i].z + 0.01), 0.2); }
          b.group.scale.setScalar(0.36 * (1 - E.in3(clamp((gather - 0.75) / 0.25))));
          const pulse = kw > 0 && kb <= 0 ? 0.5 + 0.5 * Math.sin(t * 12) : 0;
          b.pose(t + i, { flap: flying ? 1 : rec * 0.8, fold: flying ? 0 : 1 - rec, glow: 0.5 + 0.5 * s.k(1, 1.2, 1.6) + pulse * 0.6 });
          // carried photo stack (out) → becomes pages at the region (work) → pages carried back → dropped onto the merge point
          const stk = stacks[i], bun = bundles[i];
          const carryPhotos = ko > 0 && kw < 0.6;
          if (ko <= 0) { stk.group.position.copy(stk.home); stk.group.scale.setScalar(1); stk.group.rotation.y = 0; }
          else { stk.group.position.copy(PP).y -= 0.16; stk.group.scale.setScalar(0.7 * (1 - E.in2(clamp((kw - 0.2) / 0.4)))); stk.group.rotation.y = b.group.rotation.y; }
          stk.group.visible = carryPhotos || ko <= 0;
          const drop = s.k(1, 9.0 + i * 0.22, 9.7 + i * 0.22, E.io2);
          const pull_i = i === 1 ? pull : 0, send_i = i === 1 ? send : 0;
          bun.group.visible = kw > 0.35 && send_i < 1;
          if (bun.group.visible) {
            if (drop <= 0) { bun.group.position.copy(PP).y -= 0.18; bun.group.scale.setScalar(0.7 * E.out3(clamp((kw - 0.35) / 0.4))); bun.group.rotation.y = b.group.rotation.y; }
            else {
              T2.copy(M); T2.y += slotY[i] - (i === 2 ? settle * bundles[1].height : 0);
              bun.group.position.copy(b.group.position).y -= 0.18; bun.group.position.lerp(T2, drop); bun.group.position.y += Math.sin(Math.PI * drop) * 0.25; bun.group.scale.setScalar(lerp(0.7, 1, drop)); bun.group.rotation.y = lerp(b.group.rotation.y, 0, drop);
              if (i === 1 && pull_i > 0) { bun.group.position.x += pull_i * 0.42; bun.group.position.z += pull_i * 0.2; bun.group.position.y += Math.sin(Math.PI * pull_i) * 0.08; }
              if (send_i > 0) { T1.copy(b.group.position); T1.y -= 0.05; bun.group.position.lerp(T1, send_i); bun.group.position.y += Math.sin(Math.PI * send_i) * 0.35; bun.group.scale.setScalar(lerp(1, 0.5, send_i)); }
              if (gather > 0) bun.group.scale.multiplyScalar(1);
            }
          }
          // trails
          const fade = 1 - s.k(1, 9.2, 10.4, E.lin);
          for (let j = 0; j < ND; j++) { const on = ko > 0 && ko * (ND - 1) >= j ? 1 : 0; const sc = on * fade * (0.035 + 0.0022 * DP[i][j].distanceTo(L.a)); SC.setScalar(Math.max(sc, 1e-5)); M4.compose(DP[i][j], Q.identity(), SC); dots.setMatrixAt(di++, M4); }
        });
        dots.instanceMatrix.needsUpdate = true;
        // cover sheet: lead lays the merged report's cover on top
        const cv = s.k(1, 9.9, 10.6, E.io2), stackTop = M.y + slotY[2] + bundles[2].height - settle * bundles[1].height;
        cover.visible = cv > 0; cover.position.copy(LP).lerp(T1.set(M.x, stackTop + 0.01, M.z), cv); cover.position.y += Math.sin(Math.PI * cv) * 0.3; cover.rotation.z = (1 - cv) * 1.2;
        // checker
        const CK = T2.set(M.x - 0.02, stackTop + 0.012 + FOOT(0.34), M.z - 0.02);
        checker.group.visible = chIn > 0;
        if (chIn > 0) {
          PP.set(lerp(6.5, CK.x, chIn), lerp(3.2, CK.y, chIn) + Math.sin(Math.PI * chIn) * 0.5, lerp(0.8, CK.z, chIn));
          checker.group.position.copy(PP); T1.set(CK.x - 6.5, 0, CK.z - 0.8);
          if (chIn >= 1) T1.set(Math.cos(insp * 9) * 0.5 + 0.2, 0, 0.9);
          face(checker, T1, chIn < 1 ? -0.1 : -0.35 * Math.sin(Math.PI * insp) - 0.15 * Math.max(0, Math.sin(insp * 18)));
          if (gather > 0) { checker.group.position.lerp(CP, gather); face(checker, T1.set(0, 0, 1), 0.2); }
          checker.group.scale.setScalar(0.34 * (1 - E.in3(clamp((gather - 0.75) / 0.25))));
          checker.pose(t + 7, { flap: chIn < 1 ? 1 : gather > 0 ? 1 : 0, fold: chIn < 1 || gather > 0 ? 0 : 1, glow: 0.8 + 0.2 * Math.sin(Math.PI * insp) });
        }
        // red-gold tab on the pulled section; 退回 tag
        tab.visible = tabK > 0 && send < 1; if (tab.visible) { tab.position.copy(bundles[1].group.position); tab.position.x += 0.14; tab.position.y += bundles[1].height * 0.5; tab.position.z += 0.05; tab.scale.setScalar(Math.max(1e-3, tabK) * bundles[1].group.scale.x / 1); tab.rotation.set(0, -0.3, 0); }
        back.g.position.copy(bundles[1].group.position); back.g.position.y += 0.32; back.g.position.x += 0.12; back.g.lookAt(cam.position);
        back.t.show(tabK * (1 - s.k(2, 4.8, 5.4, E.lin)), { style: 'fade', by: 'glyph', stagger: 0.3 });
        // lead: gather too
        if (gather > 0) { lead.group.position.lerp(CP, gather); lead.group.scale.setScalar(0.46 * (1 - E.in3(clamp((gather - 0.75) / 0.25)))); lead.pose(t, { flap: 1, fold: 0, glow: 1 }); lead.group.rotation.set(0, -Math.PI / 2, 0); } else lead.group.scale.setScalar(0.46);
        // ---- b3: coins — each bird spends; columns grow above every bird
        let ci = 0; const spend = s.k(3, 0.3, 3.0, E.lin), cfade = 1 - s.k(3, 3.2, 4.2, E.in2);
        birds.forEach((b, bi) => {
          const n = NCOIN[bi], base = T1.copy(COINB[bi]);
          for (let j = 0; j < CMAX; j++) { const appear = j < n ? clamp((spend * (n + 1) - j - bi * 0.25) / 0.6) : 0; const e = E.outBack ? E.outBack(appear, 2) : appear;
            PP.copy(base); PP.y += 0.014 + j * 0.03 + (1 - e) * 0.35; Q.setFromAxisAngle(T2.set(0, 1, 0), j * 0.7); SC.setScalar(Math.max(1e-5, e * cfade * (bi === 4 && !checker.group.visible ? 0 : 1))); M4.compose(PP, Q, SC); coins.setMatrixAt(ci++, M4); } Q.identity();
          const ga = 0.5 + 0.5 * Math.max(0, Math.sin(spend * (n + 1) * Math.PI * 2 - bi));
          const gl = glows[bi]; gl.mesh.position.copy(b.group.position).y += GH[bi] * 0.05;
          const vis = bi === 4 ? (checker.group.visible ? 1 : 0) : 1;
          const base0 = 0.9 * s.k(1, 0.2, 1.4) + (bi > 0 && bi < 4 ? 0.8 : 0) * clamp(s.k(1, 1.4, 2.4) - s.k(1, 9.0, 10)) * 0;
          gl.U.uC.value.copy(GLOWC0).lerp(GLOWC1, gather); gl.set(null, vis * (base0 * (1 - gather * 0.55) + spend * (1 - gather) * ga * 1.4), (bi === 0 ? 0.5 : 0.38) * (1 + gather * 0.25));
        });
        coins.instanceMatrix.needsUpdate = true;
        use.g.position.set(0.4, TOP + 0.66, -0.95); use.g.lookAt(cam.position); use.t.show(s.k(3, 0.6, 1.4, E.lin) * cfade, { style: 'fade', by: 'glyph', stagger: 0.3 });
        // the gathered light (warms toward dusk)
        W.U.uLampC.value.copy(V3('#9fd8ff', 1.4 * s.k(1, 0.2, 1.2) + 2.5 * gather)); W.U.uLampP.value.copy(gather > 0 ? CP : M).y += gather > 0 ? 0 : 0.6;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
