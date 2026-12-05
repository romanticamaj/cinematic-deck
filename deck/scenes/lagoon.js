// S8 交給牠一個目標 — 台南・七股潟湖，第二天清晨. Act break: dips up out of night into dawn.
// b0 Gary hoists a destination banner across the lagoon: 「季報草稿・每個數字對得到來源」 (a goal, not steps).
// b1 HERO the agent loop is the bird's flight path circling the lagoon past four stations 規劃→用工具→檢查→調整;
//    every lap a new page (and a new line of the draft) lands on the clipboard on the shore.
// b2 one figure has no source: the bird clips a paper 「待確認」 tag on it; the paper sun-dial runs out → a progress note.
// b3 the bird lifts the red-gold envelope 寄：國家公園, stops, and brings the draft back; Gary and Angela tick it line by line.
//    Last frame: the spoonbill flock takes off and crosses the frame right→left, filling it (next cut: wipe R→L).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { paperWorld, paperMat, card, ridge, broadleaf, backdrop, water, scatter, magpie, standee, blob, merge, cloudCard, V3 } from './lib/paper.js';
import { CAST } from './lib/cast.js';
import { shots, label, ink, islandShape, flatCard, spoonbill, spoonbillFly, setI, instMesh, sstep } from './lib/paper-lagoon.js';

const S = byId('lagoon');
export const lagoon = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 700, look: { exposure: 1.0, bloom: 0.6, threshold: 0.95, knee: 0.6, contrast: 1.14, saturation: 1.12, vignette: 0.42, grain: 0.04, halation: 0.45, warm: 0.05, lift: [0.008, 0.008, 0.02] } });
    const { scene, cam } = st;
    // dawn: low sun behind the camera (east, inland) lights the lagoon; the western sky ahead is pink with a setting moon
    const W = paperWorld(scene, { key: '#ffcf9e', keyDir: [-0.55, 0.3, 0.75], keyI: 1.5, sky: '#9aa8d4', ground: '#5a4c40', hemiI: 0.45, fog: '#d3b6b6', density: 0.013 });
    const sky = backdrop(W, { top: '#33467c', mid: '#9aa5c8', bottom: '#f0c2a8', horizon: 0.06, sun: true, sunDir: [-0.42, 0.13, -1], sunSize: 0.022, sunColor: '#f6eedd', sunK: 1.3 });
    scene.add(sky);
    const NIGHT = { top: V3('#04071a'), mid: V3('#0c1434'), bot: V3('#18204a'), key: V3('#6f86c8', 0.1), sky: V3('#22305a', 0.3), gnd: V3('#14141c', 0.3), fog: V3('#0e1530') };
    const DAY = { top: V3('#33467c'), mid: V3('#8e96c4'), bot: V3('#f2b49c'), key: V3('#ffc48e', 1.5), sky: V3('#9aa8d4', 0.45), gnd: V3('#5a4c40', 0.45), fog: V3('#d3b6b6') };

    // ---- far: low coast (七股 is flat) — layered cut-paper shorelines, mangroves, the white 鹽山, a stilt hut
    [['#6f7aa0', 220, 2.2, -95, 4], ['#5d6a8f', 180, 1.4, -70, 5], ['#4f5a78', 150, 1.0, -52, 6]].forEach(([c, w, h, z, sd]) => { const m = new THREE.Mesh(ridge({ w, h, seed: sd, rough: 0.5, peaks: 3, flat: 0.6, below: 2 }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.6 })); m.position.set(0, -0.3, z); scene.add(m); });
    { const salt = new THREE.Mesh(ridge({ w: 10, h: 3.2, seed: 9, rough: 0.3, peaks: 0.6, below: 1 }), paperMat(W, { color: '#f4efe6', color2: '#e6ddd0', trans: 0.2 })); salt.position.set(-30, -0.2, -66); scene.add(salt); }
    const mang = paperMat(W, { color: '#3f5a48', color2: '#56714f', trans: 0.3, inst: true, ic: true, mottle: 3 });
    scene.add(scatter(broadleaf({ h: 1.6, r: 0.9, seed: 4 }), mang, 140, (i, R) => ({ p: [-70 + R() * 140, -0.1, -38 - R() * 8], r: [0, R() * 6, 0], s: [1 + R() * 0.8, 0.6 + R() * 0.7, 1], c: ['#ffffff', '#c7d4bb', '#9fb09a'][i % 3] }), 31));
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(cloudCard({ w: 22 + i * 6, h: 1.1, seed: 40 + i }), paperMat(W, { color: '#efd9d4', color2: '#d8c3cc', trans: 0.7, opacity: 0.85 })); c.position.set(-40 + i * 27, 6 + i * 2.5, -120 - i * 10); scene.add(c); }
    // ---- water + mudflats
    const wat = water(W, { size: [400, 400], color: '#6c78a8', color2: '#f4c0a6', depth: '#353f68', flow: [0.06, 0.02], y: 0 }); scene.add(wat);
    const WN = { a: V3('#1a2340'), b: V3('#3a4670'), d: V3('#0b1026') }, WD = { a: V3('#6c78a8'), b: V3('#f4c0a6'), d: V3('#353f68') };
    const mud = paperMat(W, { color: '#7a6853', color2: '#8c765e', trans: 0, mottle: 2 });
    [[-7, -10, 6, 1.4, 1], [6, -11, 6.5, 1.3, 2], [-15, -20, 9, 2, 3], [14, -22, 10, 2, 4], [-3, -26, 12, 1.6, 5], [11, -3.5, 3, 0.8, 6]].forEach(([x, z, rx, rz, sd]) => {
      const m = flatCard(islandShape(rx, rz, sd), mud, 0.05); m.position.set(x, 0.0, z); scene.add(m);
      const w2 = flatCard(islandShape(rx * 1.12, rz * 1.25, sd + 9), paperMat(W, { color: '#8f93a8', color2: '#a9a2ac', trans: 0 }), 0.03); w2.position.set(x, -0.012, z); scene.add(w2); });

    // ---- oyster racks: rows of bamboo poles with rails and hanging oyster strings
    const bam = paperMat(W, { color: '#c9a46a', color2: '#a07c48', trans: 0.1, grain: 1.4, inst: true, ic: true });
    const rows = []; for (const [x0, x1, z] of [[-17, -4, -6.2], [-18, -5, -7.6], [-16, -3, -9], [8, 20, -16], [9, 22, -17.6]]) rows.push({ x0, x1, z });
    const poleD = [], railD = [], strD = [];
    { const R0 = (() => { let r = 5; return () => (r = (r * 16807) % 2147483647) / 2147483647; })();
      rows.forEach(({ x0, x1, z }) => { for (let x = x0; x <= x1; x += 1.1) poleD.push([x + (R0() - 0.5) * 0.2, z + (R0() - 0.5) * 0.15, 1.1 + R0() * 0.5]);
        railD.push([(x0 + x1) / 2, z, x1 - x0]); for (let x = x0; x <= x1; x += 0.3) strD.push([x + 0.05, z, 0.45 + R0() * 0.3]); }); }
    scene.add(scatter(new THREE.CylinderGeometry(0.035, 0.04, 1, 5).translate(0, 0.5, 0), bam, poleD.length, (i) => ({ p: [poleD[i][0], -0.1, poleD[i][1]], r: [(i % 5 - 2) * 0.03, 0, (i % 3 - 1) * 0.04], s: [1, poleD[i][2], 1], c: i % 3 ? '#ffffff' : '#d8c8a8' }), 8));
    scene.add(scatter(new THREE.BoxGeometry(1, 0.035, 0.035), bam, railD.length, (i) => ({ p: [railD[i][0], 0.95, railD[i][1]], r: 0, s: [railD[i][2], 1, 1] }), 9));
    scene.add(scatter(new THREE.CylinderGeometry(0.03, 0.022, 1, 5).translate(0, -0.5, 0), paperMat(W, { color: '#5b5048', color2: '#7a6b5c', trans: 0, inst: true }), strD.length, (i) => ({ p: [strD[i][0], 0.94, strD[i][1]], r: 0, s: [1, strD[i][2], 1] }), 10));
    // stilt hut (蚵寮) + a 膠筏 raft with an oyster farmer
    { const hut = new THREE.Group(); hut.position.set(-12.5, 0, -12.5); scene.add(hut);
      const wd = paperMat(W, { color: '#7b5a3a', color2: '#94704a', trans: 0.05 });
      for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 5), wd); p.position.set(x, 0.5, z); hut.add(p); }
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 1.7), paperMat(W, { color: '#b9a789', color2: '#a2906f', trans: 0.2 })); box.position.y = 1.7; hut.add(box);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.8, 0.8, 4, 1), paperMat(W, { color: '#5d4a3a', color2: '#7a604a', trans: 0.1 })); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75); roof.position.y = 2.7; hut.add(roof);
      const raft = new THREE.Group(); raft.position.set(-6.5, 0.02, -4.6); raft.rotation.y = 0.3; scene.add(raft);
      raft.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.8), paperMat(W, { color: '#2f6f9a', color2: '#3e83ac', trans: 0.1 })));
      const dk = paperMat(W, { color: '#2b2a30', trans: 0.1 }); const bodyP = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.55, 6), dk); bodyP.position.set(0.5, 0.33, 0); raft.add(bodyP);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 10), paperMat(W, { color: '#d8c49a', trans: 0.3 })); hat.position.set(0.5, 0.72, 0); raft.add(hat);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), dk); hd.position.set(0.5, 0.65, 0); raft.add(hd);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 4), wd); pole.position.set(0.2, 0.9, 0); pole.rotation.z = 0.6; raft.add(pole); }

    // ---- the shore (foreground bank) + reeds framing the lens
    const sand = paperMat(W, { color: '#94785a', color2: '#7f6549', trans: 0, mottle: 1.2 });
    { const pts = [[-40, 60]]; for (let i = 0; i <= 60; i++) { const x = -40 + i * (80 / 60); pts.push([x, 2.6 + Math.sin(x * 0.7) * 0.35 + Math.sin(x * 2.3) * 0.12 + (Math.abs(x) > 6 ? (Math.abs(x) - 6) * 0.12 : 0)]); } pts.push([40, 60]);
      const m = flatCard(pts.map(([x, z]) => [x, -z]), sand, 0.08); m.position.y = 0.02; scene.add(m); }
    const reedMat = paperMat(W, { color: '#8a8a52', color2: '#b4a46a', trans: 0.55, sway: 0.5, inst: true, ic: true, mottle: 3 });
    const blade = merge([card([[-0.03, 0], [0.03, 0], [0.006, 1]], 0.004), card([[-0.025, 0], [0.025, 0], [0.12, 0.8]], 0.004), card([[-0.025, 0], [0.025, 0], [-0.1, 0.7]], 0.004)]);
    const reeds = scatter(blade, reedMat, 520, (i, R) => { let x, z, s;
      if (i < 360) { x = -26 + R() * 52; z = 2.7 + R() * 1.2 + (Math.abs(x) > 6 ? (Math.abs(x) - 6) * 0.12 : 0); if (Math.abs(x - 0.8) < 3.2) z += 1.3; s = 0.5 + R() * 0.7; }
      else { const side = i % 2 ? 1 : -1; x = side * (2.6 + R() * 3.5) + 0.8; z = 7.5 + R() * 2.5; s = 0.9 + R() * 0.9; }
      return { p: [x, 0.05, z], r: [(R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3], s: [1, s, 1], c: ['#ffffff', '#d8cfa0', '#a7b07a', '#c9b98a'][i % 4] }; }, 12);
    scene.add(reeds);

    // ---- the goal banner across the lagoon (b0): a destination flag between two bamboo poles on the far sandbar
    const GOAL = new THREE.Vector3(6, 0, -10.5);
    const flagPoles = new THREE.Group(); flagPoles.position.copy(GOAL); scene.add(flagPoles);
    const cane = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4 });
    for (const x of [-2.75, 2.75]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 4.4, 6), cane); p.position.set(x, 2.2, 0); flagPoles.add(p);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 6), paperMat(W, { color: '#d9a64a', gold: 1 })); tip.position.set(x, 4.5, 0); flagPoles.add(tip); }
    const banner = new THREE.Group(); flagPoles.add(banner);
    const bn = label(ctx, W, '季報草稿', { w: 5.2, h: 1.7, paper: '#f3ead6', paper2: '#e6d8b8', ink: '#2a211b', gold: 1, trans: 0.55, pad: 0.36, size: 90, weight: 700 });
    bn.tg.position.y = 0.3; banner.add(bn.group);
    const bn2 = ink(ctx, '每個數字對得到來源', { size: 64, weight: 600, color: '#8a2a1e', h: 0.36 }); bn2.g.position.set(0, -0.42, 0.02); banner.add(bn2.g);
    const goalRefl = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.7), new THREE.MeshBasicMaterial({ color: V3('#f3ead6', 0.25), transparent: true, opacity: 0.35, depthWrite: false })); goalRefl.rotation.x = -Math.PI / 2; goalRefl.position.set(GOAL.x, 0.01, GOAL.z + 1.2); scene.add(goalRefl);

    // ---- spoonbills: a feeding flock (standing, bills sweeping) that takes off in b3 and crosses right→left
    const white = paperMat(W, { color: '#f6f1e6', color2: '#e8e0cf', trans: 0.55, inst: true });
    const blackM = paperMat(W, { color: '#17171b', color2: '#2a2a30', trans: 0.15, inst: true, edge: '#3a3a40' });
    const SF = spoonbill('feed'), SU = spoonbill('up'), FL = spoonbillFly();
    const NB = 34, feedW = instMesh(SF.white, white, NB), feedB = instMesh(SF.black, blackM, NB), upW = instMesh(SU.white, white, NB), upB = instMesh(SU.black, blackM, NB);
    scene.add(feedW, feedB, upW, upB);
    const NF = 120, flyW = instMesh(FL.white, white, NF), flyB = instMesh(FL.black, blackM, NF), wingM = paperMat(W, { color: '#f6f1e6', color2: '#e8e0cf', trans: 0.7, inst: true, emit: '#fff4e4', emitK: 0.3 }), wL = instMesh(FL.wingL, wingM, NF), wR = instMesh(FL.wingR, wingM, NF);
    scene.add(flyW, flyB, wL, wR);
    const BD = []; { let r = 91; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const clusters = [[-1.5, -2.6, 2.2], [3.5, -2.2, 1.8], [7.5, -4.2, 2.4], [-4.5, -4.4, 1.6], [10.5, -3.2, 1.2]];
      for (let i = 0; i < NB; i++) { const c = clusters[i % clusters.length]; BD.push({ x: c[0] + (R() - 0.5) * c[2] * 2, z: c[1] + (R() - 0.5) * 1.4, ry: (R() - 0.5) * 2.4 + (R() > 0.5 ? Math.PI : 0), ph: R() * 6.28, up: R() > 0.72, sc: 0.85 + R() * 0.25, tf: 2.6 + R() * 2.2 }); } }
    // fly-by stream: near (in front of the people, big) and mid/far over the water
    const FD = []; { let r = 17; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < NF - NB; i++) { const near = i < 8; const z = near ? 4.6 + R() * 0.8 : -9 + R() * 12.5; const dist = 8.2 - z;
        const hw = dist * Math.tan(15 * Math.PI / 180) * 1.78 + 1.0;
        FD.push({ z, y: near ? 2.15 + R() * 0.7 : 0.9 + R() * (3 + (4.9 - z) * 0.25), hw, v: (near ? 2.3 : 2.6) + R() * 1.0, ti: near ? 3.3 + R() * 2.2 : 2.6 + R() * 3.0, ph: R() * 6.28, sc: near ? 0.5 + R() * 0.08 : 0.95 + R() * 0.25, gap: 0.6 + R() * 2.5 }); } }

    // ---- people on the shore
    const gPoint = standee(W, 'gary_point', { h: 1.72, aspect: CAST.gary_point }); scene.add(gPoint.group);
    const gFront = standee(W, 'gary_front', { h: 1.72, aspect: CAST.gary_front }); scene.add(gFront.group);
    const aCam = standee(W, 'angela_camera', { h: 1.64, aspect: CAST.angela_camera }); scene.add(aCam.group);
    const aFront = standee(W, 'angela_front', { h: 1.64, aspect: CAST.angela_front }); scene.add(aFront.group);

    // ---- the folding table with the draft clipboard (pages pile up on it), the sun-dial timer, the envelope
    const TB = new THREE.Vector3(0.8, 0, 4.45);
    const wood = paperMat(W, { color: '#7a5636', color2: '#93693f', trans: 0.05, mottle: 3 });
    { const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.62), paperMat(W, { color: '#d9c7a4', color2: '#c8b38c', trans: 0.1 })); top.position.set(TB.x, 0.74, TB.z); scene.add(top);
      for (const [dx, dz] of [[-0.52, -0.26], [0.52, -0.26], [-0.52, 0.26], [0.52, 0.26]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 5), wood); l.position.set(TB.x + dx, 0.37, TB.z + dz); l.rotation.z = dx > 0 ? 0.08 : -0.08; scene.add(l); }
      const bb = blob(0.8, 0.35); bb.position.set(TB.x, 0.08, TB.z); scene.add(bb); }
    const board = new THREE.Group(); board.position.set(TB.x - 0.05, 0.76, TB.z - 0.12); board.rotation.x = -0.62; scene.add(board);
    { const b = new THREE.Mesh(card([[-0.27, 0], [0.27, 0], [0.27, 0.72], [-0.27, 0.72]], 0.02), wood); board.add(b);
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.03), paperMat(W, { color: '#c8a24a', gold: 1 })); clip.position.set(0, 0.69, 0.03); board.add(clip);
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.3), wood); kick.position.set(0, 0.0, -0.15); board.add(kick); }
    const pageMat = paperMat(W, { color: '#f5efe0', color2: '#e8dcc2', trans: 0.35, mottle: 4 });
    const pages = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(card([[-0.24, 0], [0.24, 0], [0.24, 0.64], [-0.24, 0.64]], 0.004), pageMat); m.position.set((i % 2 - 0.5) * 0.012, 0.02, 0.014 + i * 0.006); m.rotation.z = (i - 1.5) * 0.012; board.add(m); pages.push(m); }
    // flying pages (one per lap) — shared geometry
    const flyPage = new THREE.Mesh(card([[-0.24, 0], [0.24, 0], [0.24, 0.64], [-0.24, 0.64]], 0.004), pageMat); scene.add(flyPage);
    // the draft's lines (one per lap); the third figure has no source
    const PG = new THREE.Group(); PG.position.set(0, 0.02, 0.04); board.add(PG);
    const title = ink(ctx, '季報草稿', { size: 64, weight: 700, color: '#2a211b', h: 0.055 }); title.g.position.set(0, 0.57, 0); PG.add(title.g);
    const LINES = [['黑面琵鷺總數', '3,412', '〔來源 1〕'], ['七股潟湖', '1,268', '〔來源 2〕'], ['今年幼鳥', '—', '']];
    const lines = LINES.map(([a, b, c], j) => { const y = 0.44 - j * 0.12; const A = ink(ctx, a, { size: 56, weight: 600, h: 0.036, color: '#2a211b', align: 'left' }); A.g.position.set(-0.2, y, 0); PG.add(A.g);
      const B = ink(ctx, b, { size: 56, weight: 700, h: 0.04, color: '#1d3f78', align: 'right' }); B.g.position.set(0.09, y, 0); PG.add(B.g);
      const C = c ? ink(ctx, c, { size: 48, weight: 500, h: 0.026, color: '#6a6258', align: 'left' }) : null; if (C) { C.g.position.set(0.105, y, 0); PG.add(C.g); }
      const tick = ink(ctx, '✓', { size: 64, weight: 700, h: 0.06, color: '#c0392b' }); tick.g.position.set(-0.235, y + 0.004, 0.004); PG.add(tick.g);
      const rule = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.003), new THREE.MeshBasicMaterial({ color: V3('#8c7f6c', 0.6) })); rule.position.set(0, y - 0.04, 0); PG.add(rule);
      return { A, B, C, tick, rule }; });
    // 待確認 tag (amber paper with a string), clipped to line 3
    const pend = label(ctx, W, '待確認', { w: 0.2, h: 0.085, paper: '#f2b84b', paper2: '#e5a23a', ink: '#5a1a10', trans: 0.45, size: 64, weight: 700, pad: 0.62, gold: 0.6 });
    scene.add(pend.group);
    const PEND_ON = new THREE.Vector3(0.17, 0.44 - 2 * 0.12, 0.03);
    // sun-dial timer: a paper half-ring with a little sun sliding toward a red-gold mark
    const dial = new THREE.Group(); dial.position.set(TB.x + 0.42, 0.76, TB.z + 0.12); dial.rotation.y = -0.25; scene.add(dial);
    { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.17, 0, Math.PI, false); sh.lineTo(-0.12, 0); sh.absarc(0, 0, 0.12, Math.PI, 0, true); sh.lineTo(0.17, 0);
      dial.add(new THREE.Mesh(card(sh, 0.012), paperMat(W, { color: '#efe3c8', color2: '#dccba5', trans: 0.3 })));
      const end = new THREE.Mesh(card([[0.115, -0.005], [0.18, -0.005], [0.18, 0.03], [0.115, 0.03]], 0.016), paperMat(W, { color: '#c0392b', gold: 1 })); end.position.z = 0.002; dial.add(end); }
    const sunMk = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: V3('#ffb84a', 3) })); dial.add(sunMk);
    const dialStop = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: V3('#ff7a3a', 2), transparent: true, opacity: 0, depthWrite: false })); dialStop.position.set(0.145, 0.02, 0.012); dial.add(dialStop);
    // progress note the bird hands to Gary
    const note = label(ctx, W, '進度回報　2 / 3', { w: 0.34, h: 0.12, paper: '#eaf3ff', paper2: '#d6e6fb', ink: '#1d3f78', trans: 0.5, size: 56, weight: 700, emit: '#4fb8ff', emitK: 0.15 }); scene.add(note.group);
    // red-gold envelope (permission): 寄：國家公園
    const env = new THREE.Group(); scene.add(env);
    const envL = label(ctx, W, '寄：國家公園', { w: 0.42, h: 0.26, paper: '#b8432c', paper2: '#a3372a', ink: '#ffe3a8', trans: 0.35, gold: 1, size: 56, weight: 700, pad: 0.3, gain: 1.4 }); env.add(envL.group);
    const seal = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), paperMat(W, { color: '#e0a83a', gold: 1, emit: '#ffb040', emitK: 0 })); seal.position.set(0, -0.08, 0.01); env.add(seal);
    const envGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uA; varying vec2 vU; void main(){ vec2 d=(vU-.5)*vec2(1.4,1.); float r=length(d); gl_FragColor=vec4(vec3(1.,.55,.2)*uA*exp(-r*r*9.),1.); }' }));
    envGlow.position.z = -0.02; env.add(envGlow);

    // ---- the magpie and its loop
    const bird = magpie(W, { scale: 0.42 }); scene.add(bird.group);
    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.55, 6), cane); perch.position.set(-1.15, 0.78, 4.0); scene.add(perch);
    const PERCH = new THREE.Vector3(-1.15, 1.66, 4.0);
    const LC = new THREE.Vector3(3, 2.4, -5.8), LA = 7, LB = 4.2;
    const loopAt = (th, out) => out.set(LC.x + Math.cos(th) * LA, LC.y + Math.sin(th * 2) * 0.35, LC.z + Math.sin(th) * LB);
    // stations: flight order left → far → right → near (θ = π + i·π/2)
    const ST = ['規劃', '用工具', '檢查', '調整'].map((name, i) => { const th = Math.PI + i * Math.PI / 2; const p = loopAt(th, new THREE.Vector3()); const o = new THREE.Vector3(Math.cos(th) * 0.9, 0, Math.sin(th) * 0.6);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.0, 6).translate(0, 2, 0), cane); post.position.set(p.x + o.x, -0.6, p.z + o.z); scene.add(post);
      const L = label(ctx, W, name, { w: 1.5, h: 0.62, paper: '#f3ead6', paper2: '#e2d3b2', ink: '#1d3f78', trans: 0.6, gold: 0.8, size: 80, weight: 700, emit: '#4fb8ff', emitK: 0 });
      L.group.position.set(p.x + o.x, 3.5, p.z + o.z); L.group.rotation.x = -0.35; scene.add(L.group);
      const num = ink(ctx, String(i + 1), { size: 64, weight: 700, color: '#c8a24a', h: 0.2 }); num.g.position.set(p.x + o.x - 0.62, 3.72, p.z + o.z + 0.05); num.g.rotation.x = -0.35; scene.add(num.g);
      return { L, th, num, post }; });
    // the drawn flight path: glowing blue paper dashes (chevrons) revealed as the bird flies the first lap
    const ND = 96, dashMat = paperMat(W, { color: '#bfe6ff', color2: '#8fd0ff', trans: 0.8, emit: '#4fb8ff', emitK: 1.4, inst: true });
    const chev = card([[-0.18, -0.07], [0.0, 0.0], [-0.18, 0.07], [-0.12, 0.0]], 0.01); chev.rotateX(-Math.PI / 2);
    const dashes = instMesh(chev, dashMat, ND); scene.add(dashes);
    const DP = []; for (let i = 0; i < ND; i++) { const th = Math.PI + (i / ND) * Math.PI * 2; const a = loopAt(th, new THREE.Vector3()), b = loopAt(th + 0.01, new THREE.Vector3()); DP.push({ th, p: a, yaw: Math.atan2(-(b.z - a.z), b.x - a.x) }); }

    // ---- living details: a few distant birds over the water + morning haze motes
    const motes = makeParticles({ count: 160, box: [40, 5, 30], center: [2, 2.5, -8], size: [0.02, 0.05], color: '#fff0d8', color2: '#ffd6c0', intensity: 1.2, seed: 3, drift: [0.1, 0.05, 0.05], twinkle: 0.5 }); scene.add(motes.mesh);

    const cutCam = shots(cam, [
      { p: [1.6, 2.1, 17], t: [2.2, 1.3, -6], fov: 30 },
      { b: 0, a: 0, z: 6, p: [0.9, 1.85, 11.2], t: [2.4, 1.5, -4], ease: E.io2 },
      { b: 1, a: 0, z: 3.2, p: [-2.0, 10.5, 17.5], t: [3, 0.2, -5.5], fov: 32 },
      { b: 1, a: 7, z: 12, p: [-0.4, 9.2, 16.5], t: [2.8, 0.4, -4.5], ease: E.io2 },
      { b: 2, a: 0, z: 2.4, p: [1.05, 1.28, 6.75], t: [0.62, 1.02, 4.35], fov: 28 },
      { b: 3, a: 0, z: 2.2, p: [0.75, 1.5, 7.9], t: [0.75, 1.1, 4.4], fov: 30 },
      { b: 3, a: 3.2, z: 6, p: [0.6, 1.7, 8.25], t: [0.4, 1.55, 3.0], ease: E.io2 },
    ], (s, P) => { P.x += Math.sin(s.t * 0.11) * 0.05; P.y += Math.sin(s.t * 0.17) * 0.02; });
    const sh = shell(ctx, st, 'lagoon');

    const V = new THREE.Vector3(), V2 = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), RX = new THREE.Matrix4(), BPOS = new THREE.Vector3();
    const tmpC = new THREE.Color();
    return {
      update(s) {
        cutCam(s); W.tick(s, cam); motes.U.uT.value = s.t;
        // ---- dawn comes up over the first 3 s (we dip in from night blue)
        const dawn = Math.max(E.io2(clamp((s.t - 0.15) / 3.2)), s.p[1] > 0 ? 1 : 0);
        const su = sky.material.uniforms; su.uTop.value.copy(NIGHT.top).lerp(DAY.top, dawn); su.uMid.value.copy(NIGHT.mid).lerp(DAY.mid, dawn); su.uBot.value.copy(NIGHT.bot).lerp(DAY.bot, dawn);
        W.U.uKeyC.value.copy(NIGHT.key).lerp(DAY.key, dawn); W.U.uSkyC.value.copy(NIGHT.sky).lerp(DAY.sky, dawn); W.U.uGndC.value.copy(NIGHT.gnd).lerp(DAY.gnd, dawn); W.U.uFogC.value.copy(NIGHT.fog).lerp(DAY.fog, dawn);
        const wu = wat.material.uniforms; wu.uA.value.copy(WN.a).lerp(WD.a, dawn); wu.uB.value.copy(WN.b).lerp(WD.b, dawn); wu.uD.value.copy(WN.d).lerp(WD.d, dawn);
        motes.U.uA.value = dawn;

        // ---- b0: the goal banner is hoisted between the poles
        const hoist = Math.max(s.k(0, 0.3, 2.4, E.out3), s.p[1] > 0 ? 1 : 0);
        banner.position.y = lerp(0.55, 3.05, hoist); banner.rotation.z = Math.sin(s.t * 1.3) * 0.015 * hoist; banner.scale.y = lerp(0.2, 1, E.out2(hoist));
        bn.text.show(s.k(0, 1.6, 2.6, E.lin) + (s.p[1] > 0 ? 1 : 0), { style: 'fade', by: 'line', stagger: 0 }); bn2.t.show(s.k(0, 2.2, 3.2, E.lin) + (s.p[1] > 0 ? 1 : 0), { style: 'fade', by: 'line', stagger: 0 });
        goalRefl.material.opacity = 0.3 * hoist; goalRefl.position.y = 0.01; goalRefl.scale.set(1, hoist, 1);

        // ---- people: b0–b1 Gary points at the goal, Angela photographs the flock; b2–b3 they come to the table
        const toTable = s.k(2, 0, 1.6, E.io2);
        const front = s.p[2] > 0.0 && s.k(2, 0.4, 0.8, E.lin) > 0.5 || s.n > 3 && s.p[3] > 0;
        gPoint.group.visible = !front; gFront.group.visible = front; aCam.group.visible = !front; aFront.group.visible = front;
        const gx = lerp(-0.75, -0.2, toTable), ax = lerp(2.15, 1.75, toTable);
        const lean = s.k(3, 2.0, 3.0, E.io2) * (1 - s.k(3, 4.6, 5.6, E.io2));
        gPoint.group.position.set(gx, 0.06, 4.75); gFront.group.position.set(gx, 0.06, 4.7); gFront.group.rotation.z = -0.07 * lean;
        aCam.group.position.set(ax, 0.06, 4.35); aFront.group.position.set(ax, 0.06, 4.35); aFront.group.rotation.z = 0.08 * lean;
        const bobG = Math.abs(Math.sin(s.t * 6)) * 0.03 * (toTable > 0 && toTable < 1 ? 1 : 0);
        gFront.group.position.y = 0.06 + bobG; aFront.group.position.y = 0.06 + bobG;
        gPoint.group.rotation.z = Math.sin(s.t * 0.9) * 0.006; aCam.group.rotation.z = Math.sin(s.t * 0.7 + 1) * 0.008;

        // ---- spoonbills: feeding (bills sweep side to side) → take off in b3
        const T3 = s.n > 3 && s.p[3] > 0 ? (s.since?.[3] ?? s.at(3)) : 0;
        for (let i = 0; i < NB; i++) { const d = BD[i]; const sweep = Math.sin(s.t * 1.6 + d.ph) * 0.35; const walk = Math.sin(s.t * 0.21 + d.ph) * 0.25;
          const gone = T3 > d.tf; const x = d.x + walk, z = d.z;
          if (d.up) { setI(upW, i, x, -0.08, z, 0, d.ry + sweep * 0.3, 0, gone ? 0 : d.sc); setI(upB, i, x, -0.08, z, 0, d.ry + sweep * 0.3, 0, gone ? 0 : d.sc); setI(feedW, i, 0, -99, 0, 0, 0, 0, 0); setI(feedB, i, 0, -99, 0, 0, 0, 0, 0); }
          else { const bob = Math.sin(s.t * 3.2 + d.ph) * 0.015; setI(feedW, i, x, -0.1 + bob, z, 0, d.ry + sweep, 0, gone ? 0 : d.sc); setI(feedB, i, x, -0.1 + bob, z, 0, d.ry + sweep, 0, gone ? 0 : d.sc); setI(upW, i, 0, -99, 0, 0, 0, 0, 0); setI(upB, i, 0, -99, 0, 0, 0, 0, 0); }
          // its flying twin
          const tt = T3 - d.tf; if (tt > 0) { const rise = Math.min(tt, 1.6); const fx = x - tt * 2.6 - tt * tt * 0.3, fy = 0.35 + rise * 1.1 + tt * 0.25, fz = z + tt * 0.3; flyAt(i, fx, fy, fz, 0.35 * Math.max(0, 1 - tt), d.ph, d.sc, s.t); }
          else hideFly(i); }
        feedW.instanceMatrix.needsUpdate = feedB.instanceMatrix.needsUpdate = upW.instanceMatrix.needsUpdate = upB.instanceMatrix.needsUpdate = true;
        for (let j = 0; j < FD.length; j++) { const d = FD[j], i = NB + j, tt = T3 - d.ti; if (tt <= 0 || T3 <= 0) { hideFly(i); continue; }
          const span = d.hw * 2 + d.gap; const u = (tt * d.v) % span; const x = 0.6 + d.hw - u; flyAt(i, x, d.y + Math.sin(tt * 1.3 + d.ph) * 0.08, d.z, 0, d.ph, d.sc, s.t); }
        flyW.instanceMatrix.needsUpdate = flyB.instanceMatrix.needsUpdate = wL.instanceMatrix.needsUpdate = wR.instanceMatrix.needsUpdate = true;
        function hideFly(i) { setI(flyW, i, 0, -99, 0, 0, 0, 0, 0); setI(flyB, i, 0, -99, 0, 0, 0, 0, 0); setI(wL, i, 0, -99, 0, 0, 0, 0, 0); setI(wR, i, 0, -99, 0, 0, 0, 0, 0); }
        function flyAt(i, x, y, z, pitch, ph, sc, t) {
          const m = setI(flyW, i, x, y, z, Math.sin(t * 0.7 + ph) * 0.08, Math.PI, pitch, sc); flyB.setMatrixAt(i, m); M.copy(m);
          const a = Math.sin(t * 7.5 + ph) * 0.75 + 0.15; RX.makeRotationX(-a); M2.copy(M).multiply(RX); wR.setMatrixAt(i, M2); RX.makeRotationX(a); M2.copy(M).multiply(RX); wL.setMatrixAt(i, M2); }

        // ---- the bird
        let glow = 0.7, flap = 0, fold = 1, heading = 0, carry = null;
        const lap = s.k(1, 1.0, 11.0, E.ioSine);
        const inLoop = s.p[1] > 0 && s.k(1, 0.4, 1.0, E.lin) > 0 && (s.n <= 2 || s.p[2] <= 0);
        // b0: on the perch, looks at the goal
        BPOS.copy(PERCH); heading = 0.25;
        if (s.p[1] > 0) {
          const th = Math.PI + lap * Math.PI * 6; loopAt(th, V); const take = s.k(1, 0.0, 1.0, E.io2), land = s.k(1, 11.0, 12, E.io2);
          // take off from the perch into the loop (start at θ=π, left station)
          BPOS.lerpVectors(PERCH, V, take); if (land > 0) BPOS.lerp(V2.set(TB.x + 0.45, 0.98, TB.z + 0.05), land);
          loopAt(th + 0.05, V2); heading = take < 1 ? Math.atan2(-(V.z - PERCH.z), V.x - PERCH.x) : Math.atan2(-(V2.z - V.z), V2.x - V.x);
          if (land > 0.5) heading = Math.PI; flap = Math.max(take > 0 ? 1 : 0, 0) * (1 - land); fold = land; glow = 1;
          bird.group.rotation.z = 0; bird.body.rotation.x = take >= 1 && land <= 0 ? -0.35 : 0;
        }
        // b2: on the table beside the clipboard
        if (s.n > 2 && s.p[2] > 0) { BPOS.set(TB.x + 0.42, 0.97, TB.z + 0.08); heading = Math.PI - 0.3; flap = 0; fold = 1; glow = 1; bird.body.rotation.x = 0;
          const hop = s.k(2, 0.6, 1.3, E.io2) * (1 - s.k(2, 1.5, 2.1, E.io2)); BPOS.x -= 0.16 * hop; BPOS.y += Math.sin(hop * Math.PI) * 0.04; }
        // b3: lifts the envelope, flies out over the water, stops, brings it back
        let envP = null;
        if (s.n > 3 && s.p[3] > 0) { const go = s.k(3, 0.2, 1.4, E.io2), back = s.k(3, 1.9, 3.0, E.io2);
          const OUT = V2.set(1.95, 1.7, 4.9); BPOS.set(TB.x + 0.3, 0.97, TB.z + 0.08).lerp(OUT, go).lerp(V.set(TB.x + 0.38, 0.97, TB.z + 0.12), back);
          flap = (go > 0 && go < 1) || (back > 0 && back < 1) ? 1 : (go >= 1 && back <= 0 ? 0.55 : 0); fold = flap > 0 ? 0 : 1;
          heading = back > 0 ? Math.PI : go > 0 ? 0.15 : Math.PI; bird.body.rotation.x = 0; glow = 1;
          envP = V.copy(BPOS).add(V2.set(0.05, -0.2, 0.05)); }
        bird.group.position.copy(BPOS); bird.group.rotation.y = heading; bird.group.scale.setScalar(0.42 * (1 + 0.7 * (s.p[1] > 0 ? s.k(1, 0.3, 1.5) * (1 - s.k(1, 10.6, 11.6)) : 0)));
        bird.pose(s.t, { flap, glow: glow * Math.max(0.3, dawn), fold, bob: 1 });

        // ---- loop path dashes + stations light as the bird passes
        const thB = Math.PI + lap * Math.PI * 6, revealed = s.p[1] > 0 ? thB : 0;
        const pathOn = s.p[1] > 0 ? 1 - (s.n > 2 ? s.k(2, 0, 1, E.lin) : 0) : 0;
        for (let i = 0; i < ND; i++) { const d = DP[i]; const on = pathOn * clamp((revealed - d.th) / 0.3); const pulse = 1 + 0.25 * Math.sin(s.t * 4 - d.th * 3); setI(dashes, i, d.p.x, d.p.y - 0.15, d.p.z, 0, d.yaw, 0, on * pulse * 1.3); }
        dashes.instanceMatrix.needsUpdate = true;
        ST.forEach((st2, i) => { let near = 0; if (s.p[1] > 0) for (let L = 0; L < 3; L++) { const d = thB - (st2.th + L * Math.PI * 2); near = Math.max(near, Math.exp(-d * d * 3)); }
          st2.L.mat.uniforms.uEmit.value.copy(V3('#4fb8ff', 0.9 * near)); const up = s.k(1, 0.2 + i * 0.35, 1.2 + i * 0.35, E.outBack) * (1 - (s.n > 2 ? s.k(2, 0, 0.8) : 0)); st2.L.group.scale.setScalar((1 + 0.12 * near) * Math.max(up, 0.001)); st2.L.group.visible = st2.post.visible = st2.num.g.visible = up > 0.01; st2.post.scale.y = Math.max(up, 0.01); st2.num.g.scale.setScalar(Math.max(up, 0.001) * 0.2 / 64); });

        // ---- pages: each lap (passing 調整 = θ π+3π/2+2πL) one page flies from the bird to the clipboard
        let nP = 0, fly = -1, fk = 0;
        for (let L = 0; L < 3; L++) { const th0 = Math.PI + 1.5 * Math.PI + L * Math.PI * 2; const dk = (thB - th0) / 1.4; if (s.p[1] > 0 && dk >= 1) nP = L + 1; else if (s.p[1] > 0 && dk > 0) { fly = L; fk = dk; } }
        if (s.n > 2 && s.p[2] > 0) { nP = 3; fly = -1; }
        pages.forEach((p, i) => { p.visible = i < Math.max(1, nP) && (i > 0 || nP > 0 || s.p[1] > 0); });
        pages[0].visible = nP > 0;
        if (fly >= 0) { const th0 = Math.PI + 1.5 * Math.PI + fly * Math.PI * 2; loopAt(th0, V); const e = E.io2(fk);
          board.updateMatrixWorld(); V2.set(0, 0.02, 0.02 + fly * 0.006).applyMatrix4(board.matrixWorld);
          flyPage.position.lerpVectors(V, V2, e); flyPage.position.y += Math.sin(e * Math.PI) * 1.2; flyPage.visible = true;
          flyPage.rotation.set(lerp(-1.4, board.rotation.x, e) + Math.sin(e * 9) * 0.3 * (1 - e), Math.sin(e * 7) * (1 - e), (1 - e) * 1.2); }
        else flyPage.visible = false;
        lines.forEach((l, j) => { const on = j < nP ? 1 : 0; l.A.t.show(on, { style: 'fade', by: 'line', stagger: 0 }); l.B.t.show(on, { style: 'fade', by: 'line', stagger: 0 }); if (l.C) l.C.t.show(on, { style: 'fade', by: 'line', stagger: 0 }); l.rule.visible = on > 0;
          const tk = s.n > 3 ? s.k(3, 2.2 + j * 0.55, 2.6 + j * 0.55, E.out3) : 0; l.tick.t.show(j < 2 ? tk : 0, { style: 'fade', by: 'line', stagger: 0 }); l.tick.g.scale.setScalar((0.6 + 0.4 * tk) * 0.06 / 64); });
        title.t.show(nP > 0 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 });
        // ---- b2: 待確認 tag flies from the bird onto line 3; the sun runs out; a progress note goes to Gary
        board.updateMatrixWorld();
        const tagK = s.n > 2 ? s.k(2, 1.1, 2.0, E.io2) : 0, tagOn = s.n > 2 && s.p[2] > 0.0 && s.k(2, 0.6, 0.7, E.lin) > 0 || s.n > 3 && s.p[3] > 0;
        pend.group.visible = !!tagOn;
        V2.copy(PEND_ON).applyMatrix4(board.matrixWorld); V.copy(BPOS).add(new THREE.Vector3(-0.15, 0.05, 0.05));
        pend.group.position.lerpVectors(V, V2, tagK); pend.group.rotation.set(board.rotation.x * tagK, 0, (1 - tagK) * 0.6 + Math.sin(s.t * 2) * 0.04 * tagK);
        const sun = s.n > 2 ? s.k(2, 1.6, 4.0, E.lin) : 0; const sa = Math.PI * (1 - sun) * 0.98 + 0.03;
        sunMk.position.set(Math.cos(sa) * 0.145, Math.sin(sa) * 0.145, 0.012); const stop = s.n > 2 ? s.k(2, 3.9, 4.3, E.out2) : 0;
        dialStop.material.opacity = stop * (0.6 + 0.4 * Math.sin(s.t * 8)) * (1 - (s.n > 3 ? s.k(3, 0, 1) : 0));
        dial.visible = s.p[2] > 0 || s.p[1] > 0;
        const nk = s.n > 2 ? s.k(2, 4.3, 5.4, E.io2) : 0; note.group.visible = nk > 0 && !(s.n > 3 && s.k(3, 0, 0.6) >= 1);
        note.group.position.set(lerp(BPOS.x - 0.1, 0.2, nk), lerp(1.08, 1.26, nk) + Math.sin(nk * Math.PI) * 0.18, lerp(BPOS.z + 0.1, 4.95, nk)); note.group.rotation.set(0, 0, (1 - nk) * 0.5 - 0.05);
        // ---- envelope: rests on the table; in b3 it goes out with the bird, stops (red-gold glows), comes back
        const permit = s.n > 3 ? s.k(3, 1.1, 1.5, E.out2) * (1 - s.k(3, 3.2, 4.2, E.lin)) : 0;
        if (envP) { env.position.copy(envP); env.rotation.set(0, 0, Math.sin(s.t * 3) * 0.05 + (s.k(3, 3.0, 3.6) > 0 ? 0 : 0)); const down = s.k(3, 2.9, 3.4, E.io2); env.position.lerp(V2.set(TB.x + 0.42, 0.79, TB.z + 0.22), down); env.rotation.x = -1.4 * down; }
        else { env.position.set(TB.x + 0.42, 0.79, TB.z + 0.22); env.rotation.set(-1.4, 0, 0.2); }
        env.visible = s.n > 2 && s.p[2] > 0 || s.n > 3 && s.p[3] > 0;
        envGlow.material.uniforms.uA.value = permit * (0.8 + 0.2 * Math.sin(s.t * 6)); seal.material.uniforms.uEmit.value.copy(V3('#ffb040', 1.5 * permit));
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
