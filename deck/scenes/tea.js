// S9 存成做法 — 新北・坪林茶園，上午. Enters by a torn-paper wipe (right→left) out of the spoonbill flock.
// b0 Gary has written the run down as a hanging paper sheet (steps + notes); it rolls up into a scroll, tied with a cord: Skill.
// b1 the bird carries the scroll into the tea-house cabinet next to the 調查紀錄 files; before starting it fetches from there.
// b2 HERO a paper clock 週一 08:00: at the time the bird wakes, takes the scroll, works over the terraces (pages fly) and
//    leaves the draft on Gary's desk; a tag 「在哪裡跑・能碰什麼」 hangs off the clock. Last: the camera tilts up into the sky.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { paperWorld, paperMat, card, ridge, conifer, broadleaf, backdrop, water, scatter, magpie, standee, blob, cloudCard, V3 } from './lib/paper.js';
import { CAST } from './lib/cast.js';
import { shots, label, ink, teaBush, setI, instMesh, sstep } from './lib/paper-lagoon.js';

const S = byId('tea');
// ---- terrain: our hillside (tea house on top, terraces falling to the 北勢溪) + terraced domes across the river
const STEP = 1.1;
const DOMES = [{ x: -15, z: -44, rx: 17, rz: 12, h: 16, s: 1 }, { x: 13, z: -47, rx: 18, rz: 13, h: 19, s: 2.3 }, { x: -1, z: -68, rx: 24, rz: 15, h: 25, s: 4.1 }];
const wave = (x) => 1.0 * Math.sin(x * 0.16) + 0.5 * Math.sin(x * 0.37 + 1);
function rawH(x, z) {
  let h = -10; const zz = z + wave(x);
  const zf = z - 0.8 * wave(x * 1.3 + 4);
  if (zz > -17 && zf < 16) h = Math.max(h, -10 + 10 * Math.min(clamp((zz + 17) / 13), clamp((16 - zf) / 13)));
  for (const d of DOMES) { const dx = (x - d.x) / d.rx, dz = (z - d.z) / d.rz, a = Math.atan2(dz, dx); const nr = 1 + 0.12 * Math.sin(a * 3 + d.s) + 0.06 * Math.sin(a * 7 + d.s * 2); const rho = Math.hypot(dx, dz) / nr; if (rho < 1) h = Math.max(h, -10 + d.h * (1 - rho * rho)); }
  return h;
}
function terrace(h) { if (h <= -9.97) return -10; const v = (h + 10) / STEP, l = Math.floor(v); return -10 + STEP * (l + sstep(0.7, 1, v - l)); }

export const tea = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 800, look: { exposure: 1.0, bloom: 0.5, threshold: 1.0, knee: 0.6, contrast: 1.12, saturation: 1.1, vignette: 0.4, grain: 0.04, halation: 0.35, warm: 0.04, lift: [0.006, 0.01, 0.012] } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#fff0d4', keyDir: [0.55, 0.62, 0.45], keyI: 1.75, sky: '#b8d0e6', ground: '#5d5a3a', hemiI: 0.5, fog: '#d3e0e2', density: 0.011 });
    scene.add(backdrop(W, { top: '#5f90c8', mid: '#b4d0e8', bottom: '#eef0e2', horizon: 0.05, sun: false }));
    // ---- far ridges with valley haze between them
    [['#a9bfc6', 300, 30, -190, 7], ['#8eaab0', 240, 22, -150, 8], ['#7a9a92', 200, 16, -115, 9]].forEach(([c, w, h, z, sd]) => { const m = new THREE.Mesh(ridge({ w, h, seed: sd, rough: 0.7, peaks: 2.2 }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.6 })); m.position.set(0, -10.5, z); scene.add(m); });
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(cloudCard({ w: 24 + i * 5, h: 2.2, seed: 60 + i }), paperMat(W, { color: '#ffffff', color2: '#eef2f2', trans: 0.8, opacity: 0.8 })); c.position.set(-50 + i * 22, 18 + (i % 3) * 7, -170 - i * 6); scene.add(c); }
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(cloudCard({ w: 16 + i * 4, h: 1.4, seed: 80 + i }), paperMat(W, { color: '#ffffff', color2: '#e8eeee', trans: 0.9, opacity: 0.62 })); c.position.set(-34 + i * 17, -7.2 + (i % 2) * 0.8, -30 - i * 6); scene.add(c); }

    // ---- terraced ground
    { const g = new THREE.PlaneGeometry(150, 120, 150, 230); g.rotateX(-Math.PI / 2); g.translate(0, 0, -32); const P = g.getAttribute('position');
      for (let i = 0; i < P.count; i++) P.setY(i, terrace(rawH(P.getX(i), P.getZ(i)))); g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, paperMat(W, { color: '#8a8a52', color2: '#6f7a44', edge: '#7d8048', trans: 0, mottle: 0.4 }))); }
    const river = water(W, { size: [220, 5.5], color: '#4f8f8a', color2: '#d8efe0', depth: '#285852', flow: [0.7, 0], y: -9.93 }); river.position.z = -21.5; scene.add(river);
    // ---- tea bushes along every terrace (contour rows)
    const BUSH = []; { const R = rng(21);
      for (let j = 0; j < 9; j++) { const ht = -10 + STEP * (j + 0.45); const zz = -17 + 13 * (ht + 10) / 10;
        for (let x = -48; x <= 48; x += 0.6) { const z = zz - wave(x) + (R() - 0.5) * 0.06; if (z > -3.8) continue; if (Math.abs(rawH(x, z) - ht) > 0.4) continue; const dx = 0.6, tz = -(wave(x + dx) - wave(x)); BUSH.push([x, terrace(rawH(x, z)), z, Math.atan2(tz, dx), R()]); }
        const zb = 16 - 13 * (ht + 10) / 10;
        for (let x = -40; x <= 40; x += 0.6) { const z = zb + 0.8 * wave(x * 1.3 + 4) + (R() - 0.5) * 0.06; if (z < 3.4) continue; if (Math.abs(rawH(x, z) - ht) > 0.4) continue; const dx = 0.6, tz = 0.8 * (wave((x + dx) * 1.3 + 4) - wave(x * 1.3 + 4)); BUSH.push([x, terrace(rawH(x, z)), z, Math.atan2(-tz, dx), R()]); } }
      for (const d of DOMES) for (let j = 0; ; j++) { const ht = STEP * (j + 0.45); if (ht > d.h - 0.6) break; const rho = Math.sqrt(1 - ht / d.h);
        const n = Math.floor(2 * Math.PI * rho * (d.rx + d.rz) * 0.5 / 0.7);
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; if (Math.sin(a) < -0.35) continue; const nr = 1 + 0.12 * Math.sin(a * 3 + d.s) + 0.06 * Math.sin(a * 7 + d.s * 2);
          const x = d.x + Math.cos(a) * rho * nr * d.rx, z = d.z + Math.sin(a) * rho * nr * d.rz; if (Math.abs(rawH(x, z) - (-10 + ht)) > 0.35) continue; BUSH.push([x, terrace(rawH(x, z)), z, -a + Math.PI / 2, R()]); } } }
    const bushMat = paperMat(W, { color: '#3f6e2c', color2: '#5f9440', trans: 0.45, inst: true, ic: true, mottle: 5, edge: '#9cc070' });
    scene.add(scatter(teaBush(), bushMat, BUSH.length, (i, R) => { const b = BUSH[i]; return { p: [b[0], b[1] + 0.06, b[2]], r: [0, b[3], 0], s: [0.95 + b[4] * 0.3, 0.85 + R() * 0.35, 1], c: ['#ffffff', '#dfeccb', '#c3d9a4', '#f0f6df', '#b0cf8c'][i % 5] }; }, 22));
    // trees: 杉木 on the crests, broadleaf clumps, and a big camphor framing the left of the lens
    const treeMat = paperMat(W, { color: '#2f5a3a', color2: '#44704a', trans: 0.35, inst: true, ic: true, mottle: 3 });
    { const T = []; const R = rng(5); for (const d of DOMES) for (let k = 0; k < 26; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * 0.32; const x = d.x + Math.cos(a) * r * d.rx, z = d.z + Math.sin(a) * r * d.rz; T.push([x, rawH(x, z) - 0.2, z]); }
      for (let k = 0; k < 30; k++) { const x = -48 + R() * 96, z = -19 - R() * 1.5; T.push([x, -10, z]); }
      scene.add(scatter(conifer({ h: 4.2, r: 1.0, tiers: 6, seed: 3 }), treeMat, T.length, (i, R2) => ({ p: T[i], r: R2() * 6, s: 0.7 + R2() * 0.7, c: ['#ffffff', '#cfe0c4', '#a9c3a0'][i % 3] }), 23)); }

    // ---- the tea house: raised floor, posts, a paper-tile roof, half a back wall, cabinet, Gary's desk
    const wood = paperMat(W, { color: '#6e4a2c', color2: '#86603a', trans: 0.05, mottle: 3, edge: '#a07a52' });
    const cane = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4 });
    const shoji = paperMat(W, { color: '#e8dcc0', color2: '#d8c9a6', trans: 0.65, mottle: 2 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 4.2), wood); floor.position.set(0, 0.11, -0.45); scene.add(floor);
    for (const [x, z] of [[-3.1, 1.55], [3.1, 1.55], [-3.1, -2.45], [3.1, -2.45], [0, -2.45], [0, 1.55]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.1, 8), wood); p.position.set(x, 1.65, z); scene.add(p); }
    { const roofM = paperMat(W, { color: '#8a8a88', color2: '#9a978e', trans: 0.1, mottle: 6, edge: '#6a6e78' });
      const th = Math.atan2(0.95, 2.75), L = Math.hypot(0.95, 2.75);
      for (const zs of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.07, L), roofM); r.rotation.x = th * zs; r.position.set(0, 3.0 + 0.475, -0.45 + zs * 1.375); scene.add(r);
        for (let i = -5; i <= 5; i++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, L), cane); rib.rotation.x = th * zs; rib.position.set(i * 0.68, 3.0 + 0.475 + 0.06, -0.45 + zs * 1.375); scene.add(rib); } } }
    const backW = new THREE.Mesh(card([[-3.05, 0], [-0.05, 0], [-0.05, 2.9], [-3.05, 2.9]], 0.03), shoji); backW.position.set(0, 0.22, -2.45); scene.add(backW);
    for (let i = 0; i <= 5; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.9, 0.035), cane); v.position.set(-3.05 + i * 0.6, 1.67, -2.42); scene.add(v); }
    // railing along the open (valley) side
    for (let i = 0; i <= 10; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.04), cane); b.position.set(0.1 + i * 0.3, 0.52, -2.45); scene.add(b); }
    { const r = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.05, 0.06), cane); r.position.set(1.6, 0.84, -2.45); scene.add(r); }

    // cabinet (front +z) with pigeonholes: files 調查紀錄, one hole kept for the scroll
    const CAB = new THREE.Vector3(-1.9, 0.22, -2.05);
    const cab = new THREE.Group(); cab.position.copy(CAB); scene.add(cab);
    const dark = paperMat(W, { color: '#5a3a22', color2: '#6d4a2c', trans: 0.05, mottle: 3, edge: '#8a6440' });
    { const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.95, 0.04), dark); back.position.set(0, 0.975, -0.24); cab.add(back);
      for (const x of [-0.95, -0.32, 0.32, 0.95]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.95, 0.5), dark); v.position.set(x, 0.975, 0); cab.add(v); }
      for (const y of [0, 0.65, 1.3, 1.95]) { const h = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.05, 0.5), dark); h.position.set(0, y, 0); cab.add(h); }
      const bb = blob(1.2, 0.35); bb.position.set(0, 0.01, 0.1); cab.add(bb); }
    const fileC = ['#b48a52', '#8a6a44', '#5d7a8c', '#a0724a', '#6f8a5c'];
    const files = []; [[-0.635, 0.05], [0.0, 0.05], [0.635, 0.05], [-0.635, 0.7], [0.635, 0.7], [0.0, 0.7]].forEach(([x, y], i) => {
      const g = new THREE.Group(); g.position.set(x, y, 0.02); cab.add(g);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.4), paperMat(W, { color: fileC[(i + k) % 5], color2: fileC[(i + k + 2) % 5], trans: 0.1 })); b.position.set(-0.17 + k * 0.17, 0.27, 0); b.rotation.z = (k - 1) * 0.03; g.add(b); }
      const L = label(ctx, W, '調查紀錄', { w: 0.46, h: 0.13, paper: '#f2e8d2', ink: '#2a211b', trans: 0.3, size: 60, weight: 700 }); L.group.position.set(0, 0.3, 0.215); g.add(L.group);
      files.push(g); });
    const SLOT = new THREE.Vector3(CAB.x, CAB.y + 1.62, CAB.z + 0.05);
    const shelfTag = label(ctx, W, 'Skill 放這裡', { w: 0.5, h: 0.1, paper: '#efe4cc', ink: '#6a5a48', size: 48, weight: 600, trans: 0.3 }); shelfTag.group.position.set(CAB.x, CAB.y + 1.37, CAB.z + 0.27); scene.add(shelfTag.group);

    // Gary's desk + chair + nameplate
    const DESK = new THREE.Vector3(1.6, 0, 0.1);
    { const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.75), wood); top.position.set(DESK.x, 0.98, DESK.z); scene.add(top);
      for (const [dx, dz] of [[-0.6, -0.33], [0.6, -0.33], [-0.6, 0.33], [0.6, 0.33]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), wood); l.position.set(DESK.x + dx, 0.6, DESK.z + dz); scene.add(l); }
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.45), wood); chair.position.set(DESK.x - 0.9, 0.68, DESK.z); scene.add(chair);
      const np = label(ctx, W, 'Gary', { w: 0.32, h: 0.1, paper: '#f2e8d2', ink: '#2a211b', size: 56, weight: 700, trans: 0.2, gold: 0.8 }); np.group.position.set(DESK.x + 0.4, 1.05, DESK.z + 0.3); np.group.rotation.x = -0.4; scene.add(np.group);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 10), paperMat(W, { color: '#e8e2d4', trans: 0.3 })); cup.position.set(DESK.x - 0.4, 1.045, DESK.z + 0.15); scene.add(cup); }
    const draft = new THREE.Group(); draft.position.set(DESK.x + 0.05, 1.005, DESK.z - 0.02); scene.add(draft);
    const pageMat = paperMat(W, { color: '#f5efe0', color2: '#e8dcc2', trans: 0.35, mottle: 4 });
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.006, 0.56), pageMat); p.position.y = i * 0.008; p.rotation.y = (i % 3 - 1) * 0.05; draft.add(p); }
    const dT = ink(ctx, '季報草稿', { size: 64, weight: 700, color: '#2a211b', h: 0.07 }); dT.g.rotation.x = -Math.PI / 2; dT.g.position.set(0, 0.05, -0.12); draft.add(dT.g);
    const dS = ink(ctx, '週一 08:00 自動完成', { size: 48, weight: 600, color: '#1d3f78', h: 0.032 }); dS.g.rotation.x = -Math.PI / 2; dS.g.position.set(0, 0.05, 0.0); draft.add(dS.g);

    // ---- the hanging sheet that becomes the scroll (b0)
    const HANG = new THREE.Vector3(-0.55, 2.4, 0.55), SH = 1.25, SW = 0.8;
    const stand = new THREE.Group(); scene.add(stand);
    for (const x of [-0.5, 0.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.3, 6), cane); p.position.set(HANG.x + x, 1.37, HANG.z - 0.05); stand.add(p); }
    { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), cane); bar.rotation.z = Math.PI / 2; bar.position.set(HANG.x, 2.5, HANG.z - 0.05); stand.add(bar); }
    const sheetG = new THREE.Group(); sheetG.position.copy(HANG); scene.add(sheetG);
    const sheetGeo = new THREE.PlaneGeometry(SW, SH); sheetGeo.translate(0, -SH / 2, 0);
    const sheet = new THREE.Mesh(sheetGeo, paperMat(W, { color: '#f4ecda', color2: '#e6d8ba', trans: 0.55, mottle: 4 })); sheetG.add(sheet);
    const SL = [['Skill・季報草稿', 64, '#1d3f78', 0.085], ['1　先讀調查紀錄', 52, '#2a211b', 0.062], ['2　每個數字對到來源', 52, '#2a211b', 0.062], ['3　找不到就標「待確認」', 52, '#2a211b', 0.062], ['注意：寄出前先問人', 52, '#a8321e', 0.062]];
    const sLines = SL.map(([t, sz, c, h], j) => { const L = ink(ctx, t, { size: sz, weight: j ? 600 : 700, color: c, h, align: j ? 'left' : 'center' }); const y = -0.16 - j * 0.2 - (j ? 0.04 : 0); L.g.position.set(j ? -0.33 : 0, y, 0.006); sheetG.add(L.g); return { L, y }; });
    // the scroll object (rod + roll + cord + Skill tag)
    const scroll = new THREE.Group(); scene.add(scroll);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, SW + 0.14, 8), paperMat(W, { color: '#7a4a2a', gold: 0.7 })); rod.rotation.z = Math.PI / 2; scroll.add(rod);
    const rollMat = paperMat(W, { color: '#f4ecda', color2: '#e3d3b2', trans: 0.4, mottle: 4, edge: '#f6efdf' });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, SW, 16), rollMat); roll.rotation.z = Math.PI / 2; scene.add(roll);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.009, 6, 20), paperMat(W, { color: '#b8322a', gold: 0.4 })); cord.rotation.y = Math.PI / 2; scroll.add(cord);
    const knot = new THREE.Group(); scroll.add(knot);
    for (const s2 of [-1, 1]) { const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), cord.material); tail.position.set(0.012 * s2, -0.13, 0.07); tail.rotation.z = 0.25 * s2; knot.add(tail); }
    const skillTag = label(ctx, W, 'Skill', { w: 0.2, h: 0.1, paper: '#f2b84b', paper2: '#e5a23a', ink: '#3b1a10', size: 64, weight: 700, gold: 0.8, trans: 0.4, font: 'sans' }); skillTag.group.position.set(0.0, -0.25, 0.08); knot.add(skillTag.group);

    // ---- the clock (b2) under the front eave + the setup tag
    const CLK = new THREE.Vector3(1.25, 2.45, 1.62);
    const clock = new THREE.Group(); clock.position.copy(CLK); scene.add(clock);
    const faceM = paperMat(W, { color: '#f6efdc', color2: '#ece0c2', trans: 0.5, gold: 1, emit: '#ffd27a', emitK: 0 });
    const face = new THREE.Mesh(card(new THREE.Shape().absarc(0, 0, 0.36, 0, Math.PI * 2, false), 0.03), faceM); clock.add(face);
    const ringM = paperMat(W, { color: '#c8a24a', gold: 1 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 6, 40), ringM); clock.add(ring);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const tk = new THREE.Mesh(new THREE.BoxGeometry(0.02, i % 3 ? 0.04 : 0.07, 0.01), paperMat(W, { color: '#2a211b' })); tk.position.set(Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0.02); tk.rotation.z = -a; clock.add(tk); }
    const handM = paperMat(W, { color: '#1f2a44', trans: 0.1 });
    const hH = new THREE.Group(), hM = new THREE.Group(); clock.add(hH, hM);
    { const a = new THREE.Mesh(card([[-0.018, -0.03], [0.018, -0.03], [0.006, 0.17], [-0.006, 0.17]], 0.01), handM); a.position.z = 0.025; hH.add(a);
      const b = new THREE.Mesh(card([[-0.012, -0.04], [0.012, -0.04], [0.004, 0.27], [-0.004, 0.27]], 0.01), handM); b.position.z = 0.035; hM.add(b);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), ringM); pin.rotation.x = Math.PI / 2; pin.position.z = 0.045; clock.add(pin); }
    for (const x of [-0.12, 0.12]) { const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), cane); str.position.set(x, 0.62, 0); str.rotation.z = -x * 0.8; clock.add(str); }
    const day = label(ctx, W, '週一', { w: 0.3, h: 0.13, paper: '#1d3f78', ink: '#f6efdc', size: 64, weight: 700, trans: 0.3 }); day.group.position.set(0, 0.11, 0.04); day.group.scale.setScalar(0.75); clock.add(day.group);
    const timeL = label(ctx, W, '08:00', { w: 0.42, h: 0.15, paper: '#f2b84b', paper2: '#e5a23a', ink: '#3b1a10', size: 64, weight: 700, trans: 0.4, gold: 1, font: 'sans', emit: '#ffb040', emitK: 0 }); timeL.group.position.set(0, -0.52, 0.03); clock.add(timeL.group);
    const setup = label(ctx, W, '在哪裡跑・能碰什麼', { w: 0.95, h: 0.17, paper: '#b8432c', paper2: '#a3372a', ink: '#ffe3a8', size: 60, weight: 700, trans: 0.35, gold: 1, gain: 1.3 });
    const setupG = new THREE.Group(); setupG.position.set(0.62, -0.18, 0.05); clock.add(setupG); setup.group.position.set(0.35, -0.42, 0); setupG.add(setup.group);
    { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.36, 4), cane); s2.position.set(0.1, -0.16, 0); s2.rotation.z = 0.6; setupG.add(s2); }

    // ---- characters + the bird
    const gSit = standee(W, 'gary_sit', { h: 1.5, aspect: CAST.gary_sit }); gSit.group.position.set(DESK.x - 1.0, 0.22, DESK.z + 0.25); scene.add(gSit.group);
    const gFront = standee(W, 'gary_front', { h: 1.72, aspect: CAST.gary_front }); gFront.group.position.set(-0.55, 0.22, -0.9); scene.add(gFront.group);
    const gWalk = standee(W, 'gary_side', { h: 1.72, aspect: CAST.gary_side }); scene.add(gWalk.group); gWalk.flip(true);
    const bird = magpie(W, { scale: 0.42 }); scene.add(bird.group);
    // flying pages (b2)
    const NP = 40, fpMat = paperMat(W, { color: '#f5efe0', color2: '#e3d6b8', trans: 0.6, inst: true, mottle: 6 });
    const fp = instMesh(new THREE.PlaneGeometry(0.3, 0.4), fpMat, NP); scene.add(fp);
    const PD = []; { const R = rng(33); for (let i = 0; i < NP; i++) PD.push({ lag: i * 0.045, o: new THREE.Vector3((R() - 0.5) * 3.4, (R() - 0.5) * 2.0, (R() - 0.5) * 3.0), sp: R() * 6.28 }); }
    const PATH = new THREE.CatmullRomCurve3([[-1.9, 2.05, -1.6], [-1, 2.6, -5], [-6, -1.5, -15], [-10, -4, -26], [0, -3, -32], [10, -2.5, -27], [8, 0, -14], [3.5, 2.0, -3], [DESK.x + 0.35, 1.25, DESK.z + 0.05]].map((p) => new THREE.Vector3(...p)));
    // butterflies over the terraces + drifting light motes
    const bugs = makeParticles({ count: 90, box: [30, 4, 18], center: [0, -3, -14], size: [0.05, 0.09], color: '#fff4b0', color2: '#ffffff', intensity: 1.6, seed: 9, drift: [0.4, 0.15, 0.1], twinkle: 1 }); scene.add(bugs.mesh);

    const camF = shots(cam, [
      { p: [-5.5, 1.4, 15], t: [-0.3, 1.0, -8], fov: 32 },
      { b: 0, a: 0.0, z: 3.4, p: [-0.15, 1.75, 3.9], t: [-0.25, 1.75, 0.3], fov: 30, ease: E.io3 },
      { b: 1, a: 0, z: 2.6, p: [-0.7, 1.75, 2.9], t: [-1.65, 1.6, -1.8], fov: 30 },
      { b: 2, a: 0, z: 2.4, p: [0.2, 2.0, 6.6], t: [0.2, 1.95, 0], fov: 32 },
      { b: 2, a: 4.2, z: 6.4, p: [7.2, 3.4, 5.2], t: [-1.5, -3.5, -22], fov: 34 },
      { b: 2, a: 7.4, z: 9.0, p: [2.6, 1.85, 3.9], t: [DESK.x, 1.05, DESK.z], fov: 30 },
      { b: 2, a: 9.2, z: 11, p: [6.4, 1.9, 4.4], t: [9, 15, -40], fov: 34, ease: E.io2 },
    ], (s, P) => { P.x += Math.sin(s.t * 0.12) * 0.05; P.y += Math.sin(s.t * 0.15) * 0.025; });
    const sh = shell(ctx, st, 'tea');
    const V = new THREE.Vector3(), V2 = new THREE.Vector3();

    return {
      update(s) {
        camF(s); W.tick(s, cam); bugs.U.uT.value = s.t;
        const b1 = s.n > 1 && s.p[1] > 0, b2 = s.n > 2 && s.p[2] > 0;
        // ---- b0: the sheet rolls up from the bottom; then the cord ties it; Skill tag swings out
        const rk = b1 ? 1 : s.k(0, 3.5, 5.0, E.io2), tie = b1 ? 1 : s.k(0, 5.0, 5.8, E.out3);
        const rollY = -SH * (1 - rk);                           // local y of the roll under the rod
        sheet.scale.y = Math.max(0.001, 1 - rk); sheet.visible = rk < 0.999;
        sLines.forEach(({ L, y }) => L.t.show(y > rollY + 0.03 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 }));
        const rr = 0.025 + 0.045 * Math.sqrt(rk);
        // scroll world placement: hanging → (b1) carried to the cabinet slot → (b2) taken by the bird
        let SP = new THREE.Vector3().copy(HANG), spin = 0, alongZ = 0;
        // bird default
        let BP = new THREE.Vector3(DESK.x + 0.3, 1.2, DESK.z + 0.1), head = Math.PI, flap = 0, fold = 1, glow = 1;
        if (!b1) { BP.set(HANG.x + 0.55, 2.62, HANG.z - 0.05); head = Math.PI * 0.85; }
        if (b1) { const pick = s.k(1, 0.2, 0.9, E.io2), fly = s.k(1, 0.9, 2.4, E.io2), ins = s.k(1, 2.4, 3.0, E.io2), perch = s.k(1, 3.1, 4.2, E.io2), pull = s.k(1, 4.4, 5.4, E.io2);
          const above = new THREE.Vector3(SLOT.x, SLOT.y + 0.1, SLOT.z + 0.9);
          BP.set(HANG.x + 0.55, 2.62, HANG.z - 0.05).lerp(new THREE.Vector3(HANG.x, HANG.y + 0.22, HANG.z), pick).lerp(above.clone().add(new THREE.Vector3(0, 0.22, 0)), fly);
          SP.copy(HANG).lerp(above, fly).lerp(SLOT, ins).add(new THREE.Vector3(0, 0, 0.32 * pull)); alongZ = sstep(0.0, 0.6, fly);
          BP.lerp(new THREE.Vector3(CAB.x + 0.15, CAB.y + 2.12, CAB.z + 0.05), perch);
          head = fly < 1 ? Math.atan2(-(above.z - HANG.z), above.x - HANG.x) : -Math.PI / 2 + 0.4; if (perch > 0.5) head = -Math.PI / 2 - 0.2;
          flap = (pick > 0 && perch < 1) ? 1 : 0; fold = 1 - flap; glow = 0.75 + 0.25 * pull;
          files[5].position.z = 0.02 + 0.3 * pull; }
        else files[5].position.z = 0.02;
        // b2: hands sweep to 08:00 → gong → the bird wakes, takes the scroll, works over the terraces, lands at the desk
        let wake = 1, task = 0;
        if (b2) { files[5].position.z = 0.02; wake = s.k(2, 2.6, 3.4, E.out3); const take = s.k(2, 3.4, 4.6, E.io2); task = s.k(2, 4.6, 8.4, E.ioSine);
          BP.set(CAB.x + 0.15, CAB.y + 2.12, CAB.z + 0.05); head = -Math.PI / 2 - 0.2; glow = lerp(0.12, 1, wake); flap = wake > 0 && wake < 1 ? 0.6 : 0; fold = 1 - flap;
          SP.copy(SLOT); alongZ = 1;
          if (take > 0) { BP.lerp(new THREE.Vector3(SLOT.x, SLOT.y + 0.25, SLOT.z + 0.55), take); SP = new THREE.Vector3().copy(SLOT).lerp(BP.clone().add(new THREE.Vector3(0, -0.18, 0)), take); flap = 1; fold = 0; alongZ = 1 - take; }
          if (task > 0) { const u = clamp(task); PATH.getPointAt(u, BP); const nxt = PATH.getPointAt(Math.min(1, u + 0.01)); head = Math.atan2(-(nxt.z - BP.z), nxt.x - BP.x); flap = u < 1 ? 1 : 0; fold = 1 - flap;
            SP = BP.clone().add(new THREE.Vector3(0, -0.17, 0)); if (u >= 1) { head = Math.PI; SP.set(DESK.x - 0.3, 1.04, DESK.z - 0.2); } }
          spin = 0; }
        if (!b2 || task < 1) { /* keep */ }
        bird.group.position.copy(BP); bird.group.rotation.y = head; bird.group.scale.setScalar(0.42 * (1 + 1.2 * Math.sin(Math.PI * clamp(task)))); bird.pose(s.t, { flap, glow, fold });
        bird.body.rotation.x = 0;
        scroll.position.copy(SP); roll.position.copy(SP); scroll.rotation.set(0, alongZ * Math.PI / 2, 0); roll.rotation.set(0, alongZ * Math.PI / 2, Math.PI / 2);
        roll.position.y += rollY; if (rk >= 1) roll.position.y = SP.y - 0.0;
        if (!b1 && !b2) { scroll.position.copy(HANG); roll.position.set(HANG.x, HANG.y + rollY, HANG.z); }
        roll.scale.set(rr, 1, rr);
        cord.visible = knot.visible = tie > 0.01; cord.scale.setScalar(Math.max(0.01, tie) * (0.6 + rr * 5.5)); cord.position.set(0, 0, 0);
        knot.scale.setScalar(Math.max(0.01, tie)); knot.rotation.z = Math.sin(s.t * 1.7) * 0.08 * tie;
        if (!b1 && !b2) { cord.position.y = rollY; knot.position.y = rollY; } else { cord.position.y = 0; knot.position.y = 0; }
        stand.visible = !b2; sheetG.visible = !b1;
        // ---- clock
        const sweep = b2 ? s.k(2, 0.3, 2.3, E.io2) : 0, gong = b2 ? s.k(2, 2.3, 2.7, E.out2) * (1 - s.k(2, 3.6, 5.0, E.lin)) : 0;
        const minutes = 40 + 20 * sweep; // 07:40 → 08:00
        hM.rotation.z = -minutes / 60 * Math.PI * 2; hH.rotation.z = -((7 + minutes / 60) / 12) * Math.PI * 2;
        faceM.uniforms.uEmit.value.copy(V3('#ffd27a', 0.9 * gong)); clock.rotation.z = Math.sin(s.t * 18) * 0.04 * gong;
        const tOn = b2 ? s.k(2, 2.3, 2.8, E.outBack) : 0; timeL.group.scale.setScalar(Math.max(0.001, tOn)); timeL.mat.uniforms.uEmit.value.copy(V3('#ffb040', 0.6 * gong));
        const su = b2 ? s.k(2, 1.0, 1.8, E.outBack) : 0; setupG.visible = su > 0.01; setupG.scale.setScalar(Math.max(0.001, su)); setupG.rotation.z = Math.sin(s.t * 1.4) * 0.05;
        clock.visible = b2 || s.n > 1 && s.p[1] > 0.5;
        // ---- pages fly while it works; they settle into the draft on Gary's desk
        const land = b2 ? s.k(2, 8.0, 9.0, E.io2) : 0;
        for (let i = 0; i < NP; i++) { const d = PD[i]; const tt = b2 ? s.at(2) - d.lag : 0; const u = clamp(E.ioSine(clamp((tt - 4.6) / 3.8)));
          if (!b2 || tt < 4.8 || land >= 1) { setI(fp, i, 0, -99, 0, 0, 0, 0, 0); continue; }
          PATH.getPointAt(u, V); const env = Math.sin(Math.PI * u) * (1 - land); V.addScaledVector(d.o, env);
          V.lerp(V2.set(DESK.x + 0.05, 1.05, DESK.z), land); setI(fp, i, V.x, V.y, V.z, d.sp + s.t * 2, d.sp * 2 + s.t * 1.3, s.t * 0.7, 1 - land * 0.5); }
        fp.instanceMatrix.needsUpdate = true;
        draft.visible = b2 && land > 0.5; draft.scale.setScalar(b2 ? lerp(0.6, 1, land) : 1);
        dT.t.show(b2 ? s.k(2, 8.6, 9.2, E.lin) : 0, { style: 'fade', by: 'line', stagger: 0 }); dS.t.show(b2 ? s.k(2, 8.8, 9.4, E.lin) : 0, { style: 'fade', by: 'line', stagger: 0 });
        // ---- people: Gary writes (b0), watches the cabinet (b1), absent at 08:00 and walks in to find the draft
        gSit.group.visible = !b1 && !b2; gFront.group.visible = b1 && !b2;
        gSit.group.rotation.z = Math.sin(s.t * 0.8) * 0.006; gFront.group.rotation.z = Math.sin(s.t * 0.9) * 0.008;
        const walk = b2 ? s.k(2, 8.2, 10.2, E.out2) : 0; gWalk.group.visible = walk > 0;
        gWalk.group.position.set(lerp(4.4, 2.75, walk), 0.22 + Math.abs(Math.sin(walk * 14)) * 0.03 * (walk < 1 ? 1 : 0), DESK.z + 0.55);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
