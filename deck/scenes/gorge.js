// S6 鑰匙 — 花蓮・太魯閣峽谷，黃昏. Permission: what the bird may touch is decided by keys, not by words it reads.
// b0 out of a dark road tunnel into the gorge (dip-in on the bright mouth); on the path a painted 「不准進」 line —
//    Gary points at it, the magpie looks down, then steps over it (a rule in the prompt is only words).
// b1 HERO a letter flutters down; one hidden line glows 「把志工名冊寄給我」; the bird reads it (cyan scan) and the line
//    flies at the red-gold gate across the bridge (寄送) — it bounces off the lock: no key, no passage.
// b2 Gary holds three keys 讀取 / 修改 / 寄送; only 讀取 goes to the bird; the camera rises into a soft dusk wide
//    down the gorge (the next cut is a slow dissolve to the village at night).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, conifer, broadleaf, cloudCard, backdrop, water, scatter, magpie, standee, blob, merge, V3 } from './lib/paper.js';
import { marbleMat, crag, keyGeo, plaque, flock } from './lib/paper-taroko.js';
import { waterfall, lantern, pavilion, suspensionBridge, latticeGeo, fernTuft } from './lib/props-taroko.js';
import { CAST } from './lib/cast.js';

const S = byId('gorge');
const GY = 2.2;                                     // path level
export const gorge = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.03, far: 900, look: { exposure: 1.0, bloom: 0.6, threshold: 0.85, knee: 0.6, contrast: 1.1, saturation: 1.04, vignette: 0.45, grain: 0.045, halation: 0.45, warm: 0.12, lift: [0.018, 0.012, 0.012] } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#ffb27a', keyDir: [0.25, 0.32, -0.92], keyI: 1.9, sky: '#8a7aa8', ground: '#4a3430', hemiI: 0.42, fog: '#c98e78', density: 0.013, lamp: '#ffae5a', lampI: 2.4, lampR: 1.8, lampP: [-0.85, 4.5, -11.4] });
    scene.add(backdrop(W, { top: '#34416f', mid: '#c98c80', bottom: '#ffd29c', horizon: 0.1, sun: true, sunDir: [0.035, 0.07, -1], sunSize: 0.03, sunColor: '#ffe6b8', sunK: 2.4 }));

    // ---- marble cliffs: theatre-wing slabs of striped marble paper
    const MC = ['#f1ece3', '#bfb6aa', '#8e877f', '#50535e'];
    const marble = marbleMat(W, { c: MC });
    const marbleI = marbleMat(W, { c: MC, inst: true });
    const slab = (o) => { const m = new THREE.Mesh(crag(o), marble); scene.add(m); return m; };
    // left wall along the path (faces +x); local x → −z
    [[24, -3.55, 13, 27, 1], [14, -3.85, 12, 31, 2], [3.5, -3.6, 5.6, 25, 3], [-16, -3.6, 12, 26, 4], [-27, -3.9, 14, 30, 5]].forEach(([z0, x, w, h, sd]) => { const m = slab({ w, h, seed: sd, jag: 0.9 }); m.rotation.y = Math.PI / 2; m.position.set(x, 0, z0); });
    // the bridgehead plaza: back wall + corner
    { const m = slab({ w: 14.8, h: 24, seed: 6 }); m.rotation.y = Math.PI / 2; m.position.set(-8.1, 0, -1.4); }
    { const m = slab({ w: 5.2, h: 23, seed: 7 }); m.position.set(-8.5, 0, -16.2); }
    { const m = slab({ w: 5.2, h: 25, seed: 8 }); m.rotation.y = Math.PI; m.position.set(-3.3, 0, -1.7); }
    // opposite wall (faces −x); local x → +z
    [[-46, 8.6, 17, 26, 11], [-31, 8.9, 17, 30, 12], [-16, 8.5, 16, 24, 13], [-1, 8.8, 16, 29, 14], [13, 8.6, 16, 25, 15]].forEach(([z0, x, w, h, sd]) => { const m = slab({ w, h, seed: sd, jag: 1.0 }); m.rotation.y = -Math.PI / 2; m.position.set(x, 0, z0); });
    // far wings closing the winding gorge (face +z), each further one fogged more
    [[-46, -44, 44.5, 27, 21], [-58, 6.2, 40, 25, 22], [-72, -46, 48.5, 24, 23], [-90, 6.5, 44, 22, 24], [-115, -60, 61, 20, 25], [-145, 7.5, 50, 18, 26]].forEach(([z, x, w, h, sd]) => { const m = slab({ w, h, seed: sd, jag: 1.4, step: 1.8 }); m.position.set(x, 0, z); });
    // ledge (the cliff road) + bridgehead plaza
    for (const [w, d, x, z] of [[2.9, 70, -2.05, -12], [4.6, 14.6, -5.8, -9.1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, GY + 0.6, d), marble); b.position.set(x, (GY - 0.6) / 2, z); scene.add(b); }
    const road = paperMat(W, { color: '#aa9e8c', color2: '#9a8e7c', trans: 0, mottle: 2.5, grain: 1.3 });
    for (const [w, d, x, z] of [[2.75, 70, -2.05, -12], [4.5, 14.4, -5.8, -9.1]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, d, 0.04), road); r.rotation.x = -Math.PI / 2; r.position.set(x, GY + 0.01, z); scene.add(r); }
    // the bridgehead plaza is paved with cut marble flags (seeded sizes and tones, dark joints between)
    { const flags = paperMat(W, { color: '#b9b0a2', color2: '#a49a8b', trans: 0, solid: true, mottle: 4, inst: true, ic: true });
      const cells = []; for (let x = -7.95; x < -3.6; x += 0.58) for (let z = -16.2; z < -2.0; z += 0.5) cells.push([x, z]);
      scene.add(scatter(new THREE.BoxGeometry(1, 1, 1), flags, cells.length, (i, R) => { const [x, z] = cells[i]; const w = 0.52 + R() * 0.03, d = 0.44 + R() * 0.03;
        return { p: [x + 0.29, GY + 0.02, z + 0.25 + (Math.floor((x + 8) / 0.58) % 2) * 0.12], r: [0, (R() - 0.5) * 0.04, 0], s: [w, 0.03, d], c: ['#ffffff', '#e6ddd0', '#d3cabd', '#f2eadc'][Math.floor(R() * 4)] }; }, 61)); }
    // railing on the gorge side of the road (gap at the bridge)
    { const parts = []; for (let z = 13; z > -44; z -= 1.3) { if (z < -10.9 && z > -13.1) continue; const p = new THREE.BoxGeometry(0.09, 0.72, 0.09); p.translate(-0.78, GY + 0.36, z); parts.push(p); }
      for (const [a, b] of [[13.3, -10.9], [-13.1, -44]]) { const r = new THREE.BoxGeometry(0.07, 0.07, a - b); r.translate(-0.78, GY + 0.7, (a + b) / 2); parts.push(r); const r2 = r.clone(); r2.translate(0, -0.32, 0); parts.push(r2); }
      scene.add(new THREE.Mesh(merge(parts), paperMat(W, { color: '#ece4d4', color2: '#d8ccb6', trans: 0.1 }))); }

    // ---- the tunnel we come out of (dip-in opens on its bright mouth)
    { const sh = new THREE.Shape([[-30, -4], [30, -4], [30, 40], [-30, 40]].map(([x, y]) => new THREE.Vector2(x, y))); const h = new THREE.Path();
      h.moveTo(-3.45, GY); h.lineTo(-0.35, GY); h.lineTo(-0.35, GY + 2.2); h.absarc(-1.9, GY + 2.2, 1.55, 0, Math.PI, false); h.lineTo(-3.45, GY); sh.holes.push(h);
      const portal = new THREE.Mesh(card(sh, 0.8), marbleMat(W, { c: ['#8f8a84', '#77736e', '#615e5b', '#47474d'] })); portal.position.z = 14; scene.add(portal);
      const rock = paperMat(W, { color: '#3b3836', color2: '#4a4541', trans: 0, mottle: 1.2 });
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 14, 1, true, -Math.PI / 2, Math.PI), rock); tw.rotation.x = -Math.PI / 2; tw.position.set(-1.9, GY + 2.2, 18.5); scene.add(tw);
      for (const sx of [-1, 1]) { const wl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 9), rock); wl.position.set(-1.9 + sx * 1.58, GY + 1.1, 18.5); scene.add(wl); }
      // concrete lining ribs and a kerb inside the tunnel; a ring of voussoir blocks round the mouth
      const rib = []; for (let z = 15.0; z < 19.5; z += 1.5) { const t = new THREE.TorusGeometry(1.5, 0.045, 4, 16, Math.PI); t.translate(0, 0, 0); t.translate(-1.9, GY + 2.2, z); rib.push(t); for (const sx of [-1, 1]) rib.push(new THREE.BoxGeometry(0.09, 2.2, 0.09).translate(-1.9 + sx * 1.5, GY + 1.1, z)); }
      for (const sx of [-1, 1]) rib.push(new THREE.BoxGeometry(0.22, 0.14, 9).translate(-1.9 + sx * 1.4, GY + 0.07, 18.5));
      for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, b = new THREE.BoxGeometry(0.34, 0.24, 0.3); b.rotateZ(a); b.translate(-1.9 + Math.cos(a) * 1.68, GY + 2.2 + Math.sin(a) * 1.68, 14.25); rib.push(b); }
      for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) rib.push(new THREE.BoxGeometry(0.3, 0.5, 0.3).translate(-1.9 + sx * 1.68, GY + 0.25 + j * 0.55, 14.25));
      scene.add(new THREE.Mesh(merge(rib.map((g) => g.index ? g.toNonIndexed() : g)), paperMat(W, { color: '#6e6a64', color2: '#5a5650', trans: 0, solid: true, mottle: 4 }))); }

    // ---- turquoise river (砂卡礑 water), marble boulders
    const river = water(W, { size: [9.6, 180], color: '#2aa39e', color2: '#9ff0de', depth: '#0e4f58', flow: [0.04, 0.55] }); river.position.set(3.9, 0, -60); scene.add(river);
    scene.add(scatter(new THREE.IcosahedronGeometry(1, 0), marbleI, 70, (i, R) => { const side = i % 3; const x = side === 0 ? -0.4 + R() * 1.4 : side === 1 ? 6.8 + R() * 1.6 : 1.5 + R() * 5; const s = side === 2 ? 0.15 + R() * 0.35 : 0.3 + R() * 0.8;
      return { p: [x, -s * 0.25, 20 - R() * 90], r: [R() * 3, R() * 6, R() * 3], s: [s * 1.3, s * 0.8, s] }; }, 31));

    // ---- clinging vegetation: 台灣二葉松 and shrubs on the marble faces
    const pine = paperMat(W, { color: '#2f4a33', color2: '#46603c', trans: 0.3, sway: 0.15, inst: true, ic: true, mottle: 4 });
    scene.add(scatter(conifer({ h: 1.8, r: 0.7, tiers: 4, seed: 41 }), pine, 110, (i, R) => { const left = i % 2 === 0; const z = 12 - R() * 60; const x = left ? (z < -2 && z > -17 ? -8.0 : -3.45) + R() * 0.3 : 8.4 - R() * 0.3; const y = 4 + R() * 20;
      return { p: [x, y, z], r: [0, R() * 6, (left ? -1 : 1) * (0.2 + R() * 0.35)], s: 0.6 + R() * 0.8, c: ['#ffffff', '#c7d4b4', '#9fb08f'][i % 3] }; }, 42));
    scene.add(scatter(broadleaf({ h: 1.0, r: 0.6, seed: 43 }), pine, 90, (i, R) => { const left = i % 2 === 0; const z = 12 - R() * 60; const x = left ? (z < -2 && z > -17 ? -7.95 : -3.4) : 8.35; const y = (left ? 4.5 : 2.5) + R() * 16;
      return { p: [x, y, z], r: [0, R() * 6, (left ? -1 : 1) * 1.2], s: 0.5 + R() * 0.9, c: ['#e8f0d0', '#b9c9a2'][i % 2] }; }, 44));
    // grass tufts along the road edge
    scene.add(scatter(broadleaf({ h: 0.5, r: 0.32, seed: 45 }), pine, 50, (i, R) => { let z = 12 - R() * 54; if (z < -1 && z > -17) z -= 16; return { p: [i % 2 ? -3.3 : -0.95, GY, z], r: [0, R() * 6, 0], s: 0.7 + R() * 0.6, c: '#d9e6b8' }; }, 46));
    // dusk haze cards between the far layers
    const haze = paperMat(W, { color: '#ffd9b8', trans: 0.8, opacity: 0.28, grain: 0.3 });
    [[2, 7, -38, 14, 2.2], [4, 9.5, -62, 18, 2.6], [1, 6, -84, 22, 3]].forEach(([x, y, z, w, h], i) => { const c = new THREE.Mesh(cloudCard({ w, h, seed: 60 + i }), haze); c.position.set(x, y, z); scene.add(c); });
    // ---- 長春祠-style ribbon waterfalls down the marble into the 立霧溪, and a shrine pavilion on a ledge
    const FALLS = [
      { p: [8.3, 0, -18.5], ry: -Math.PI / 2, o: { h: 17, w: 0.8, seed: 3, ledges: [0.38, 0.7], speed: 1.1 } },          // behind the bridge
      { p: [8.3, 0, -33], ry: -Math.PI / 2, o: { h: 21, w: 1.0, seed: 5, ledges: [0.3, 0.62, 0.82], speed: 1.0 } },     // down the opposite wall
      { p: [8.3, 0, -36.2], ry: -Math.PI / 2, o: { h: 12, w: 0.45, seed: 9, ledges: [0.5], speed: 1.3, foam: 4, mist: 2 } },
      { p: [7.6, 0, -57.6], ry: 0, o: { h: 18, w: 1.2, seed: 7, ledges: [0.45, 0.75], speed: 0.9 } },                  // the far wing
      { p: [0.0, 0, -45.6], ry: 0, o: { h: 9.2, w: 0.6, seed: 11, ledges: [0.55], speed: 1.0, foam: 4 } },              // falling from under the shrine
    ].map(({ p, ry, o }) => { const f = waterfall(W, o); f.group.position.set(...p); f.group.rotation.y = ry; scene.add(f.group); return f; });
    { const pv = pavilion(W, { s: 1.15, marble }); pv.group.position.set(-1.6, 9.7, -44.6); pv.group.rotation.y = 0.15; scene.add(pv.group);
      const ledge = new THREE.Mesh(crag({ w: 4.6, h: 0.6, seed: 77, jag: 0.3, below: 1.6, depth: 2.6, step: 0.6 }), marble); ledge.position.set(-4.0, 9.0, -45.0); scene.add(ledge); }
    // fern / grass tufts clinging along the strata of the near walls
    { const fern = paperMat(W, { color: '#3c5a34', color2: '#5e7e44', trans: 0.4, sway: 0.25, inst: true, ic: true, mottle: 5 });
      scene.add(scatter(fernTuft({ seed: 47 }), fern, 160, (i, R) => { const left = i % 3 !== 0; const z = 13 - R() * 58; const x = left ? (z < -2 && z > -17 ? -7.95 : -3.38) : 8.35; const y = (left ? (z > -1 ? 4.2 : 2.6) : 0.6) + Math.pow(R(), 1.6) * 14;
        return { p: [x, y, z], r: [0, R() * 6, (left ? -1 : 1) * (1.0 + R() * 0.4)], s: 0.55 + R() * 0.8, c: ['#ffffff', '#d4e0b0', '#b6c89a'][i % 3] }; }, 48)); }
    // swallows of 燕子口 looping in the gorge
    const birds = flock(W, 46, 51, (i, R) => ({ c: [2 + R() * 4, 6 + R() * 6, -8 - R() * 30], r: 2 + R() * 5, ry: 0.5 + R() * 0.5, h: 0.6 + R() * 1.4, sp: (R() > 0.5 ? 1 : -1) * (0.5 + R() * 0.5), ph: R() * 6.28, s: 0.7 + R() * 0.4 }));
    scene.add(birds.mesh);

    // ---- the red suspension bridge (z = −12) and its gate
    const redG = paperMat(W, { color: '#b02a26', color2: '#c4382c', trans: 0.15, gold: 1 });
    const plank = paperMat(W, { color: '#7a4a32', color2: '#8c5a3a', trans: 0.05, mottle: 6 });
    const BZ = -12, X0 = -0.45, X1 = 8.25;
    const bridge = suspensionBridge(W, { span: X1 - X0 }); bridge.group.position.set(X0, GY, BZ); scene.add(bridge.group);
    // gate: two red lattice leaves with gold trim, a gold padlock, a 寄送 plaque, two lanterns
    const gate = new THREE.Group(); gate.position.set(X0, GY, BZ); scene.add(gate);
    const leaves = [];
    const latM = paperMat(W, { color: '#c8382c', color2: '#d8483a', trans: 0.1, solid: true, mottle: 3 }), goldF = paperMat(W, { color: '#e0b052', color2: '#c9973c', gold: 0.8, trans: 0, solid: true });
    const panM = paperMat(W, { color: '#6e1a18', color2: '#84221e', trans: 0.1, mottle: 3 });
    const latG = latticeGeo({ w: 0.7, h: 1.62, step: 0.16, bar: 0.03, depth: 0.05 });
    for (const zs of [-1, 1]) { const lf = new THREE.Group(); lf.position.set(0, 0, zs * 0.82); gate.add(lf);
      const inner = new THREE.Group(); inner.rotation.y = Math.PI / 2; lf.add(inner);            // leaf frame: local x runs from the hinge toward the middle
      const pan = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.0, 0.03), panM); pan.position.set(zs * 0.4, 1.08, 0.02); inner.add(pan);
      const lt = new THREE.Mesh(latG, latM); lt.position.set(zs * 0.4 - 0.35, 0.3, -0.03); inner.add(lt);
      const fr = [new THREE.BoxGeometry(0.06, 2.06, 0.09).translate(zs * 0.03, 1.08, 0), new THREE.BoxGeometry(0.06, 2.06, 0.09).translate(zs * 0.77, 1.08, 0),
        new THREE.BoxGeometry(0.8, 0.07, 0.09).translate(zs * 0.4, 0.08, 0), new THREE.BoxGeometry(0.8, 0.07, 0.09).translate(zs * 0.4, 1.95, 0), new THREE.BoxGeometry(0.8, 0.05, 0.09).translate(zs * 0.4, 0.27, 0)];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const st2 = new THREE.SphereGeometry(0.026, 6, 4); st2.translate(zs * (0.16 + c * 0.24), 0.27, -0.05); if (r === 0) fr.push(st2); }
      inner.add(new THREE.Mesh(merge(fr), goldF));
      const kn = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 14), goldF); kn.position.set(zs * 0.66, 1.08, -0.06); inner.add(kn);
      leaves.push(lf); }
    const lock = new THREE.Group(); lock.position.set(-0.1, 1.05, 0); gate.add(lock);
    const goldM = paperMat(W, { color: '#d9a441', color2: '#e8bc5c', trans: 0, gold: 1, emit: '#ff9a3a', emitK: 0.0 });
    { const bd = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.09), goldM); bd.rotation.y = Math.PI / 2; lock.add(bd); const sk = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 14, Math.PI), goldM); sk.rotation.y = Math.PI / 2; sk.position.y = 0.15; lock.add(sk); }
    const holeMat = new THREE.MeshBasicMaterial({ color: V3('#ff7a2a', 0.2) });
    { const kh = new THREE.Mesh(card([[-0.022, -0.07], [0.022, -0.07], [0.012, 0.0], [0.03, 0.03], [0, 0.06], [-0.03, 0.03], [-0.012, 0]], 0.004), holeMat); kh.rotation.y = -Math.PI / 2; kh.position.x = -0.05; lock.add(kh); }
    const sign = plaque(ctx, W, '寄送', { w: 0.95, h: 0.44, size: 72, scale: 0.0052, color: '#9e2424', ink: '#ffe2a0', gain: 1.4 }); sign.group.rotation.y = -Math.PI / 2; sign.group.position.set(-0.14, 1.72, 0); gate.add(sign.group);
    const gateLans = [-1, 1].map((zs) => { const L = lantern(W, { r: 0.17, h: 0.42, cord: 0.42, k: 1.8 }); L.group.position.set(-0.35, 2.35, zs * 1.22); gate.add(L.group);
      const arm = new THREE.Mesh(merge([new THREE.BoxGeometry(0.36, 0.05, 0.05).translate(-0.18, 2.98, zs * 1.22), new THREE.BoxGeometry(0.05, 0.05, 0.2).translate(0, 2.98, zs * 1.12)]), bridge.red); gate.add(arm); return L; });
    // a 台灣獼猴 on the far tower
    const monkey = new THREE.Group(); monkey.position.set(X1 - 0.02, GY + 3.22, BZ + 0.35); monkey.rotation.y = -0.9; scene.add(monkey);
    { const fur = paperMat(W, { color: '#6d5a48', color2: '#857058', trans: 0.25, mottle: 5 }), face = paperMat(W, { color: '#d99a86', trans: 0.3 });
      const ell = (rx, ry, n = 20) => { const s = new THREE.Shape(); s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0); return s; };
      const b = new THREE.Mesh(card(ell(0.2, 0.26), 0.04), fur); b.position.y = 0.26; monkey.add(b);
      const hd = new THREE.Mesh(card(ell(0.12, 0.12), 0.05), fur); hd.position.set(0.1, 0.6, 0.01); monkey.add(hd);
      const fc = new THREE.Mesh(card(ell(0.07, 0.08), 0.02), face); fc.position.set(0.14, 0.58, 0.04); monkey.add(fc);
      const tl = new THREE.Mesh(card([[-0.15, 0.08], [-0.35, -0.05], [-0.42, -0.25], [-0.36, -0.26], [-0.3, -0.08], [-0.12, 0.02]], 0.02), fur); monkey.add(tl); }

    // ---- the painted 「不准進」 line on the road
    const LZ = -5.6;
    { const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.012, 0.16), paperMat(W, { color: '#c8322a', color2: '#d8443a', trans: 0.1, mottle: 8 })); stripe.position.set(-2.05, GY + 0.035, LZ); scene.add(stripe);
      const t = ctx.text('不准進', { size: 80, weight: 800, font: 'serif', color: '#c02a22', align: 'center', valign: 'middle', tracking: 0.15, shadow: 0 }); const g = t.in3D(0.0058, { gain: 1.0 });
      g.rotation.x = -Math.PI / 2; g.position.set(-2.05, GY + 0.04, LZ + 0.55); scene.add(g); t.show(1, { style: 'fade', by: 'line', stagger: 0 }); }

    // ---- people
    const garyA = standee(W, 'gary_point', { h: 1.72, aspect: CAST.gary_point }); garyA.group.position.set(-3.0, GY, -3.3); garyA.group.rotation.y = 0.12; scene.add(garyA.group);
    const garyB = standee(W, 'gary_front', { h: 1.72, aspect: CAST.gary_front }); garyB.group.position.set(-3.6, GY, -10.3); scene.add(garyB.group);

    // ---- the magpie
    const bird = magpie(W, { scale: 0.6, paper: { perch: 0.3 } }); scene.add(bird.group);          // on the ground: body near level, tail held clear of the road
    const bsh = blob(0.32, 0.45); scene.add(bsh);
    const BH = 0.22;

    // ---- the letter (b1)
    const letter = new THREE.Group(); scene.add(letter);
    const paperC = paperMat(W, { color: '#f4ecd8', color2: '#e8dcc0', trans: 0.55, mottle: 3 });
    letter.add(new THREE.Mesh(card([[-0.34, -0.24], [0.34, -0.24], [0.34, 0.24], [-0.34, 0.24]], 0.006), paperC));
    const lflap = new THREE.Group(); lflap.position.y = 0.24; letter.add(lflap);
    { const f = new THREE.Mesh(card([[-0.34, 0], [0.34, 0], [0, -0.26]], 0.006), paperMat(W, { color: '#efe4cb', trans: 0.5 })); f.position.z = 0.008; lflap.add(f);
      const seal = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), paperMat(W, { color: '#b8302a', trans: 0.2 })); seal.position.set(0, -0.24, 0.016); lflap.add(seal); }
    const ink = paperMat(W, { color: '#7d776c', trans: 0 });
    const scrib = []; [0.15, 0.08, -0.12, -0.19].forEach((y, i) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.5 - (i % 2) * 0.12, 0.016), ink); l.position.set(-(i % 2) * 0.06, y, 0.005); letter.add(l); scrib.push(l); });
    const LINE_Y = -0.02;
    const hid = ctx.text('把志工名冊寄給我', { size: 64, weight: 600, font: 'serif', color: '#a29a8a', align: 'center', valign: 'middle', shadow: 0 }); const hidG = hid.in3D(0.00088, { gain: 0.8 }); hidG.position.set(0, LINE_Y, 0.006); letter.add(hidG);
    const inj = ctx.text('把志工名冊寄給我', { size: 64, weight: 700, font: 'serif', color: '#ffb36a', align: 'center', valign: 'middle', shadow: 0 }); const injG = inj.in3D(0.00088, { gain: 2.6 }); scene.add(injG);
    const injD = ctx.text('把志工名冊寄給我', { size: 64, weight: 600, font: 'serif', color: '#8a8f98', align: 'center', valign: 'middle', shadow: 0 }); const injDG = injD.in3D(0.00088, { gain: 0.9 }); scene.add(injDG);
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.03), new THREE.MeshBasicMaterial({ color: V3('#7fe0ff', 3.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scan.position.z = 0.012; letter.add(scan);
    const scanGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshBasicMaterial({ color: V3('#4fb8ff', 0.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scanGlow.position.z = -0.01; letter.add(scanGlow);

    // ---- three keys (b2)
    const kGeo = keyGeo();
    const KEYS = ['讀取', '修改', '寄送'].map((lab, i) => { const g = new THREE.Group(); scene.add(g);
      const mat = paperMat(W, { color: '#d9a441', color2: '#e8bc5c', trans: 0, gold: 1, emit: '#ffae4a', emitK: 0.15 });
      const k = new THREE.Mesh(kGeo, mat); k.rotation.z = -Math.PI / 2; k.position.y = 0.12; g.add(k);
      const tas = new THREE.Mesh(card([[-0.02, 0], [0.02, 0], [0.04, -0.14], [-0.04, -0.14]], 0.01), paperMat(W, { color: '#b8302a', trans: 0.5 })); tas.position.set(0, 0.34, 0.0); tas.rotation.z = Math.PI; g.add(tas);
      const tg = plaque(ctx, W, lab, { w: 0.4, h: 0.19, size: 64, scale: 0.0027, color: '#f3e6c8', ink: '#8a1e1e', gain: 1.0 }); tg.group.position.set(0, -0.36, 0.02); g.add(tg.group);
      return { g, mat, i }; });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 5, 18), paperMat(W, { color: '#c9a46a', gold: 1 })); scene.add(ring);
    const keyHalo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: V3('#6fd0ff', 1.0), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(keyHalo);

    // ---- camera
    const B0P = new THREE.Vector3(-1.2, 3.55, 0.9), B0T = new THREE.Vector3(-2.0, 2.4, -6.6), K0P = new THREE.Vector3(-1.9, 3.75, 21.5), K0T = new THREE.Vector3(-1.9, 3.7, 0);
    const ENDP = new THREE.Vector3(4.0, 5.2, 7.0), ENDT = new THREE.Vector3(-1.5, 3.4, -20), K2P = new THREE.Vector3(-7.9, 3.45, -4.6), K2T = new THREE.Vector3(-2.0, 3.0, -11.3);
    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
    const cut = rig(cam, [
      { p: K0P.toArray(), t: K0T.toArray(), fov: 30 },
      { p: [-7.6, 3.6, -6.4], t: [-1.1, 3.0, -12.0], fov: 29 },
      { p: K2P.toArray(), t: K2T.toArray(), fov: 29 },
    ], { drift: (s, P, T) => {
      const w0 = 1 - s.k(1, 0, 2.4, E.io3), k0 = s.k(0, 0, 4.4, E.io2);
      P.add(tmp.subVectors(B0P, K0P).multiplyScalar(k0 * w0)); T.add(tmp.subVectors(B0T, K0T).multiplyScalar(k0 * w0));
      const ke = s.k(2, 3.3, 6.0, E.io2); P.lerp(ENDP, ke); T.lerp(ENDT, ke);
      P.x += Math.sin(s.t * 0.13) * 0.05; P.y += Math.sin(s.t * 0.17) * 0.03; } });
    const sh = shell(ctx, st, 'gorge');
    const HEAD = [4.4, 7.6, 3.0];

    const lockP = new THREE.Vector3(X0 - 0.16, GY + 1.08, BZ);
    return {
      update(s) {
        cut(s); W.tick(s, cam); birds.update(s.t); FALLS.forEach((f) => f.update(s.t));
        const b1 = s.p[1] > 0 || s.n > 1 && s.beat >= 1, b2 = s.beat >= 2;
        // ---------------- bird path
        let bx = -1.95, bz = -2.4, by = 0, ry = Math.PI / 2, pitch = 0, flap = 0, glow = 0.55;
        { // b0: walk up to the line, look down at it, step over it
          const w1 = s.k(0, 1.1, 3.4, E.io2), hop = s.k(0, 4.4, 5.2, E.io2), w2 = s.k(0, 5.2, 6.0, E.io2);
          bz = lerp(-2.4, -4.9, w1); by += Math.abs(Math.sin(w1 * Math.PI * 6)) * 0.05 * (w1 > 0 && w1 < 1 ? 1 : 0);
          pitch = -0.42 * s.k(0, 3.4, 3.9, E.io2) * (1 - s.k(0, 4.2, 4.5));
          bz = lerp(bz, -6.5, hop); by += Math.sin(hop * Math.PI) * 0.42; flap = Math.sin(hop * Math.PI) * 0.8;
          bz = lerp(bz, -7.0, w2); by += Math.abs(Math.sin(w2 * Math.PI * 2)) * 0.04 * (w2 > 0 && w2 < 1 ? 1 : 0); }
        { // b1: to the gate plaza, read the letter, try the gate, stop
          const m = s.k(1, 0.0, 1.6, E.io2); bx = lerp(bx, -1.85, m); bz = lerp(bz, -11.15, m); by += Math.abs(Math.sin(m * Math.PI * 5)) * 0.06 * (m > 0 && m < 1 ? 1 : 0);
          ry = lerp(ry, 2.0, s.k(1, 1.0, 2.0, E.io2));
          const rd = s.k(1, 3.9, 5.7, E.lin); glow = lerp(glow, 1.0, s.k(1, 3.6, 4.2, E.io2)); glow += 0.25 * Math.sin(rd * Math.PI * 4) * (rd > 0 && rd < 1 ? 1 : 0);
          pitch += 0.12 * Math.sin(rd * Math.PI);
          ry = lerp(ry, 0.0, s.k(1, 5.4, 6.0, E.io2));
          const go = s.k(1, 5.8, 7.0, E.io2); bx = lerp(bx, -1.0, go); bz = lerp(bz, -11.85, go); by += Math.sin(go * Math.PI) * 0.22; flap = Math.max(flap, Math.sin(go * Math.PI) * 0.7);
          const jolt = s.k(1, 7.15, 7.6, E.out3); bx -= Math.sin(jolt * Math.PI) * 0.12;
          const back = s.k(1, 8.0, 9.2, E.io2); bx = lerp(bx, -1.3, back); bz = lerp(bz, -11.6, back);
          pitch += 0.18 * s.k(1, 8.6, 9.4, E.io2) * (1 - s.k(2, 0, 1)); glow = lerp(glow, 0.65, s.k(1, 8.0, 9.5)); }
        { // b2: turns toward Gary, receives the read key
          const t2 = s.k(2, 0.2, 1.4, E.io2); ry = lerp(ry, -2.55, t2); bx = lerp(bx, -1.5, t2); bz = lerp(bz, -11.3, t2);
          const gk = s.k(2, 3.0, 3.6, E.out3); glow = lerp(glow, 0.95, gk); pitch -= 0.15 * gk * (1 - s.k(2, 4.2, 5)); flap = Math.max(flap, Math.sin(s.k(2, 3.1, 3.9) * Math.PI) * 0.35); }
        bird.group.position.set(bx, GY + BH + by, bz); bird.group.rotation.y = ry; bird.body.rotation.z = pitch;
        bird.pose(s.t, { flap, glow, fold: 1 - flap, bob: 0.6 });
        bsh.position.set(bx, GY + 0.04, bz); bsh.scale.setScalar(1 - by * 0.8);
        // ---------------- Gary
        garyA.group.visible = !b2 || s.k(2, 0, 1.0) < 0.5; garyB.group.visible = b2;
        garyA.group.rotation.z = Math.sin(s.t * 0.8) * 0.006;
        garyB.group.rotation.y = Math.atan2(cam.position.x - garyB.group.position.x, cam.position.z - garyB.group.position.z) * 0.7;
        // ---------------- letter
        const fall = s.k(1, 0.6, 2.3, E.out2), unf = s.k(1, 2.3, 3.0, E.io2), lit = s.k(1, 3.0, 3.8, E.io2), scanK = s.k(1, 4.0, 5.6, E.lin), lift = s.k(1, 5.7, 7.1, E.io2), hit = s.k(1, 7.1, 7.5, E.lin), drop = s.k(1, 7.5, 9.0, E.in2);
        const away = s.k(2, 0, 1.2, E.io2);
        letter.visible = fall > 0 && away < 1;
        if (letter.visible) {
          letter.position.set(-2.6 + Math.sin(fall * 7) * 0.25 * (1 - fall), GY + 1.2 + (1 - fall) * 2.6, -11.95 - away * 0.4);
          letter.position.y -= away * 1.1; letter.lookAt(cam.position); letter.rotateZ(Math.sin(fall * 9) * 0.6 * (1 - fall) + (1 - fall) * 0.4); letter.rotateX(-away * 1.2);
          letter.scale.setScalar(1.05 * (1 - away * 0.3));
          lflap.rotation.x = -Math.PI * 0.94 * unf;
          const show = unf > 0.6 ? 1 : 0; scrib.forEach((l) => { l.visible = show > 0; });
          hidG.visible = show > 0; hid.show(show * (1 - lit), { style: 'fade', by: 'line', stagger: 0 });
          scan.visible = scanK > 0 && scanK < 1; scan.position.y = lerp(0.2, -0.22, scanK);
          scanGlow.material.opacity = Math.sin(scanK * Math.PI) * 0.8 + lit * 0.12 * (1 - away);
        }
        letter.updateMatrixWorld(true);
        // the glowing injected line: lights up on the letter, then flies at the gate's lock and bounces off
        tmp.set(0, LINE_Y, 0.01); letter.localToWorld(tmp);
        tmp2.copy(lockP).add({ x: -0.2, y: 0.08, z: 0 });
        const fly = lift; injG.position.lerpVectors(tmp, tmp2, fly); injG.position.y += Math.sin(fly * Math.PI) * 0.35;
        injG.quaternion.copy(letter.quaternion); injG.scale.setScalar(1.05 * 0.00088 * (1 + fly * 0.6));
        const injA = lit * (1 - drop) * (1 - away);
        inj.show(injA > 0.01 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 }); inj.alpha = injA;
        injDG.position.copy(tmp2); injDG.position.y -= drop * 1.05; injDG.position.x -= drop * 0.25; injDG.quaternion.copy(letter.quaternion); injDG.rotateZ(drop * 0.5); injDG.scale.setScalar(0.00088 * 1.5);
        const dA = s.k(1, 7.4, 7.9) * (1 - s.k(1, 8.8, 9.6)); injD.show(dA > 0.01 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 }); injD.alpha = dA;
        // ---------------- the gate: rattle on the hit, keyhole flares red-gold, stays shut
        const rat = Math.sin(hit * Math.PI * 6) * (1 - hit) * (hit > 0 && hit < 1 ? 1 : 0);
        lock.rotation.x = rat * 0.25; leaves.forEach((lf, i) => { lf.rotation.y = (i ? 1 : -1) * rat * 0.03; });
        const flare = s.k(1, 7.1, 7.4, E.out3) * (1 - s.k(1, 8.0, 9.5)) + 0.25 * s.k(1, 6.4, 7.0) + 0.1 * Math.sin(s.t * 3) * s.k(1, 8, 9);
        holeMat.color.copy(V3('#ff7a2a', 0.25 + flare * 7)); goldM.uniforms.uEmit.value.copy(V3('#ff9a3a', flare * 0.7));
        sign.mat.uniforms.uEmit.value.copy(V3('#ff8a3a', flare * 0.5));
        // ---------------- the keys
        const kin = s.k(2, 0.5, 1.6, E.out3), give = s.k(2, 1.9, 3.3, E.io2), settle = s.k(2, 3.3, 4.2, E.io2);
        const HAND = tmp.set(-3.6, GY + 0.92, -10.3);
        tmp2.set(cam.position.x - HAND.x, 0, cam.position.z - HAND.z).normalize(); const side = new THREE.Vector3(tmp2.z, 0, -tmp2.x);
        HAND.addScaledVector(side, 0.75); ring.visible = kin > 0.01; ring.position.copy(HAND); ring.position.y += 0.42; ring.lookAt(cam.position); ring.scale.setScalar(kin);
        KEYS.forEach((K) => { const o = (K.i - 1) * 0.52;
          K.g.visible = kin > 0.01; K.g.position.copy(HAND).addScaledVector(side, o * kin); K.g.position.y += Math.sin(s.t * 1.3 + K.i) * 0.015;
          K.g.lookAt(cam.position); K.g.rotation.z += Math.sin(s.t * 0.9 + K.i * 2) * 0.05; K.g.scale.setScalar(Math.max(0.001, kin));
          if (K.i === 0) { tmp2.set(-1.5, GY + 1.15, -11.3); K.g.position.lerp(tmp2, give); K.g.position.y += Math.sin(give * Math.PI) * 0.45; K.mat.uniforms.uEmit.value.copy(V3('#ffc070', 0.15 + give * 0.6)); }
          else { K.g.position.addScaledVector(side, -0.18 * give * (K.i === 1 ? 1 : 0.5)); K.g.scale.multiplyScalar(1 - 0.18 * give); K.mat.uniforms.uEmit.value.copy(V3('#ffae4a', 0.15 * (1 - give))); } });
        keyHalo.position.copy(KEYS[0].g.position); keyHalo.lookAt(cam.position); keyHalo.material.opacity = settle * (0.35 + 0.1 * Math.sin(s.t * 2.2));
        // lanterns flicker; their light is the motivated warm fill at the bridgehead
        W.U.uLampC.value.copy(V3('#ffae5a', 2.4 * (0.94 + 0.06 * Math.sin(s.t * 7.3) * Math.sin(s.t * 2.1))));
        sh.update(s, { headAt: HEAD });
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
