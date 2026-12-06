// S7 三個工作間 — 宜蘭・山腳村落，夜. Same bird, three workshops: what differs is what it can reach.
// b0 (dissolve-in) a night village at the foot of the mountains: three lantern-lit paper workshops behind flooded rice
//    paddies, fireflies, Angela photographing; the magpie flies along the row, each workshop brightening as it passes.
// b1 Chat — a pavilion with a round window: the bird talks with Gary through it (paper speech slips) and uses one of the
//    small tool icons hung beside the window.
// b2 Cowork — Gary hands it ONE folder; it sorts the papers into piles step by step; a permission dial Gary set.
// b3 HERO Code — a forge-like workshop with a paper terminal: lines of commands appear, project files light up; then
//    pull back to all three side by side with their reach drawn as light pools of different sizes. Hold on the village.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge, bambooStalk, broadleaf, cloudCard, backdrop, water, scatter, magpie, standee, blob, merge, V3 } from './lib/paper.js';
import { hut, pool, streak, plaque, riceTuft, keyGeo } from './lib/paper-taroko.js';
import { farmhouse, lantern } from './lib/props-taroko.js';
import { CAST } from './lib/cast.js';

const S = byId('houses');
const HX = [-6.5, 0, 6.5], HZ = -2, FL = 0.4, HW = 3.2, HD = 2.4, HH = 2.2;
export const houses = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.03, far: 700, look: { exposure: 1.0, bloom: 0.8, threshold: 0.85, knee: 0.6, contrast: 1.12, saturation: 1.02, vignette: 0.5, grain: 0.045, halation: 0.5, warm: 0.06, lift: [0.006, 0.01, 0.024] } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#9fb4ff', keyDir: [-0.4, 0.55, -0.6], keyI: 0.75, sky: '#3a4f86', ground: '#141a16', hemiI: 0.3, fog: '#111b33', density: 0.018, lamp: '#ffb060', lampI: 3.0, lampR: 2.4, lampP: [0, 2.0, -1.6] });
    scene.add(backdrop(W, { top: '#050a1a', mid: '#132050', bottom: '#26345c', horizon: 0.06, sun: true, sunDir: [-0.34, 0.16, -1], sunSize: 0.028, sunColor: '#f4ecd4', sunK: 2.4, stars: 1 }));

    // ---- mountains (雪山山脈 foothills) with night mist between the layers
    [['#1d2b4e', 150, 22, -120, 1, 0.6], ['#18243f', 110, 14, -80, 2, 0.8], ['#141d33', 80, 8, -48, 3, 1.0], ['#10182a', 60, 4.5, -26, 4, 1.2]].forEach(([c, w, h, z, sd, r]) => { const m = new THREE.Mesh(ridge({ w, h, seed: sd + 30, rough: r }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.6 })); m.position.set(0, -0.5, z); scene.add(m); });
    const mist = paperMat(W, { color: '#6f80aa', trans: 0.8, opacity: 0.22, grain: 0.3 });
    [[-14, 3, -64, 30, 3], [16, 4.5, -98, 40, 4], [2, 1.6, -38, 26, 2]].forEach(([x, y, z, w, h], i) => { const c = new THREE.Mesh(cloudCard({ w, h, seed: 70 + i }), mist); c.position.set(x, y, z); scene.add(c); });
    // distant village lights at the foot of the hills
    { const g = []; let r = 91; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const b = new THREE.BoxGeometry(0.22, 0.16, 0.05); b.translate((R() - 0.5) * 90, 0.2 + R() * 1.4, -34 - R() * 14); g.push(b); }
      scene.add(new THREE.Mesh(merge(g), new THREE.MeshBasicMaterial({ color: V3('#ffb35a', 1.4) }))); }
    // ground, paddies, dykes
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), paperMat(W, { color: '#18211a', color2: '#202a1e', trans: 0, mottle: 0.3 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.02; scene.add(gnd);
    const paddy = water(W, { size: [60, 22], color: '#18284a', color2: '#4d6aa0', depth: '#0a1226', flow: [0.02, 0.05] }); paddy.position.set(0, 0.01, 12.6); scene.add(paddy);
    const dyke = paperMat(W, { color: '#2a3a24', color2: '#34462a', trans: 0.1, mottle: 3 });
    { const g = []; for (const z of [1.55, 8.2, 15.2]) { const b = new THREE.BoxGeometry(60, 0.45, 0.14); b.translate(0, -z, 0.06); g.push(b); } for (const x of [-12.5, -3.2, 3.2, 12.5]) { const b = new THREE.BoxGeometry(0.4, 22, 0.13); b.translate(x, -12.6, 0.06); g.push(b); } const dm = new THREE.Mesh(merge(g), dyke); dm.rotation.x = -Math.PI / 2; scene.add(dm); }
    const rice = paperMat(W, { color: '#3d6a34', color2: '#5a8a44', trans: 0.5, sway: 0.5, inst: true, ic: true, mottle: 5 });
    scene.add(scatter(riceTuft({ seed: 12 }), rice, 800, (i, R) => { let x, z; do { x = -26 + R() * 52; z = 2 + R() * 21; } while ([1.55, 8.2, 15.2].some((d) => Math.abs(z - d) < 0.45) || [-12.5, -3.2, 3.2, 12.5].some((d) => Math.abs(x - d) < 0.4));
      x = Math.round(x / 0.55) * 0.55 + (R() - 0.5) * 0.08; z = Math.round(z / 0.6) * 0.6 + (R() - 0.5) * 0.08; return { p: [x, 0, z], r: [0, R() * 6, 0], s: 0.8 + R() * 0.5, c: ['#ffffff', '#d4e6b8', '#b9cf9f'][i % 3] }; }, 13));
    // village bamboo + trees behind the workshops
    const bam = paperMat(W, { color: '#2f4a30', color2: '#466a3a', trans: 0.35, sway: 0.3, inst: true, ic: true, mottle: 4 });
    scene.add(scatter(bambooStalk({ h: 8, r: 0.07, leaves: 9, seed: 14 }), bam, 55, (i, R) => ({ p: (() => { const x = -22 + R() * 44; let z = -6.5 - R() * 12; if (Math.abs(x) > 8.5 && Math.abs(x) < 17.5 && z > -13.5) z -= 7; return [x, 0, z]; })(), r: [(R() - 0.5) * 0.12, R() * 6, (R() - 0.5) * 0.12], s: [1, 0.6 + R() * 0.6, 1], c: ['#ffffff', '#c9d9b8', '#9fb08f'][i % 3] }), 15));
    scene.add(scatter(broadleaf({ h: 4.5, r: 1.9, seed: 16 }), bam, 16, (i, R) => ({ p: [(i % 2 ? 1 : -1) * (10 + R() * 12), 0, -4 - R() * 10], r: [0, R() * 6, 0], s: 0.8 + R() * 0.5, c: '#b4c6a2' }), 17));

    // red-brick 三合院 farmhouses tucked into the bamboo, a few windows still lit
    const FARMS = [[-10.8, -8.6, 0.3, 1], [11.0, -9.4, -0.28, 2], [-19, -14, 0.15, 3]].map(([x, z, ry, sd]) => { const f = farmhouse(W, { seed: sd, lit: 0.9 }); f.group.position.set(x, 0, z); f.group.rotation.y = ry; f.group.scale.setScalar(0.9); scene.add(f.group); return f; });
    // ---- the three workshops
    const H = HX.map((x, i) => { const h = hut(W, { w: HW, d: HD, h: HH, fl: FL, front: i === 0 ? 'window' : null, winR: 0.6, winY: 1.2, glow: '#ffb15a', glowK: 0.4, seed: i + 1 }); h.group.position.set(x, 0, HZ); scene.add(h.group);
      const sg = plaque(ctx, W, ['Chat', 'Cowork', 'Code'][i], { w: 1.15, h: 0.36, size: 60, scale: 0.0042, color: '#3a2618', color2: '#4a3220', ink: '#ffd98a', gain: 1.6, gold: 1, font: 'sans' }); sg.group.position.set(x, FL + HH - 0.2, HZ + h.porch + 0.08); scene.add(sg.group);
      { const fr = new THREE.Mesh(merge([new THREE.BoxGeometry(1.27, 0.05, 0.04).translate(0, 0.205, 0), new THREE.BoxGeometry(1.27, 0.05, 0.04).translate(0, -0.205, 0), new THREE.BoxGeometry(0.05, 0.46, 0.04).translate(-0.61, 0, 0), new THREE.BoxGeometry(0.05, 0.46, 0.04).translate(0.61, 0, 0)]), h.wood); fr.position.copy(sg.group.position); scene.add(fr); }
      const rf = streak(W, '#ffb35a', 0.9); rf.mesh.scale.set(2.2, 1, 9); rf.mesh.position.set(x, 0.03, 6.2); scene.add(rf.mesh);
      return h; });
    const hutC = H[0], hutW = H[1], hutK = H[2];
    const cx = (i, dx = 0) => HX[i] + dx, FZ = HZ + HD / 2;        // front z of the huts

    // Chat: tool icons hung beside the round window
    const icons = [];
    { const back = (y, col = '#efe4cc') => { const g = new THREE.Group(); g.position.set(cx(0, -1.05), FL + y, FZ + 0.04); scene.add(g); const m = paperMat(W, { color: col, trans: 0.5, gold: 0.8, emit: '#4fb8ff', emitK: 0 }); const d = new THREE.Mesh(card((() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.17, 0, Math.PI * 2, false); return s; })(), 0.012), m); g.add(d); icons.push({ g, m }); return g; };
      const inkM = paperMat(W, { color: '#3a3026', trans: 0 }), redM = paperMat(W, { color: '#b8302a', trans: 0.2 });
      { const g = back(1.75); const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 5, 14), inkM); r.position.set(-0.02, 0.02, 0.02); g.add(r); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.028, 0.02), inkM); hd.position.set(0.06, -0.06, 0.02); hd.rotation.z = -0.8; g.add(hd); }
      { const g = back(1.3); const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.01), paperMat(W, { color: '#f6efe0' })); c.position.z = 0.02; g.add(c); const tp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.012), redM); tp.position.set(0, 0.06, 0.025); g.add(tp);
        for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.012), inkM); d.position.set(-0.045 + (k % 3) * 0.045, 0.0 - Math.floor(k / 3) * 0.04, 0.027); g.add(d); } }
      { const g = back(0.85); const e = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.01), paperMat(W, { color: '#f6efe0' })); e.position.z = 0.02; g.add(e); const v = new THREE.Mesh(card([[-0.09, 0.06], [0.09, 0.06], [0, -0.01]], 0.006), paperMat(W, { color: '#d9ccb0' })); v.position.z = 0.028; g.add(v); } }
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), new THREE.MeshBasicMaterial({ color: V3('#7fe0ff', 3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(thread);
    // speech slips (warm from Gary, cyan from the bird)
    const slipGeo = card([[-0.17, -0.1], [0.17, -0.1], [0.17, 0.1], [-0.06, 0.1], [-0.12, 0.17], [-0.1, 0.1], [-0.17, 0.1]], 0.006);
    const slipW = paperMat(W, { color: '#f3ead6', color2: '#e6d7b8', trans: 0.6, emit: '#ffcf8a', emitK: 0.25 }), slipB = paperMat(W, { color: '#cfeaff', color2: '#a9d6ff', trans: 0.9, emit: '#4fb8ff', emitK: 0.9 });
    const lineGeo = (() => { const g = []; for (const [y, w] of [[0.04, 0.24], [-0.02, 0.2], [-0.06, 0.14]]) { const b = new THREE.PlaneGeometry(w, 0.014); b.translate(-0.02, y, 0.006); g.push(b); } return merge(g); })();
    const lineM = paperMat(W, { color: '#6a665e', trans: 0 });
    const SLIPS = [[0.8, 0], [2.0, 1], [4.3, 1], [5.0, 0]].map(([t0, who]) => { const g = new THREE.Group(); g.add(new THREE.Mesh(slipGeo, who ? slipB : slipW)); g.add(new THREE.Mesh(lineGeo, lineM)); scene.add(g); return { g, t0, who }; });

    // Cowork: a table, the folder, the papers, the permission dial
    const woodM = paperMat(W, { color: '#6b4a2e', color2: '#80593a', trans: 0.05, mottle: 3 });
    const TY = FL + 0.72;
    for (const i of [1, 2]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.8, 0.07), woodM); t.rotation.x = -Math.PI / 2; t.position.set(cx(i, i === 2 ? 0.1 : 0), TY - 0.035, HZ - 0.15 - (i === 2 ? 0.25 : 0)); scene.add(t);
      for (const lx of [-0.85, 0.85]) for (const lz of [-0.33, 0.33]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), woodM); l.position.set(t.position.x + lx, FL + 0.35, t.position.z + lz); scene.add(l); } }
    const manila = paperMat(W, { color: '#e0b874', color2: '#d4a860', trans: 0.35, mottle: 3 });
    const folder = new THREE.Group(); scene.add(folder);
    { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.36), manila); folder.add(b); const tb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.06), manila); tb.position.set(-0.12, 0, -0.2); folder.add(tb); }
    const cover = new THREE.Group(); cover.position.set(-0.25, 0.012, 0); folder.add(cover);
    { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.36), manila); c.position.x = 0.25; cover.add(c);
      const lb = plaque(ctx, W, '調查資料', { w: 0.3, h: 0.1, size: 48, scale: 0.0016, color: '#f3ead6', ink: '#5a3a22', gold: 0, gain: 0.9 }); lb.group.rotation.x = -Math.PI / 2; lb.group.position.set(0.25, 0.008, 0.04); cover.add(lb.group); }
    const sheetM = paperMat(W, { color: '#f4ecd8', color2: '#e9dfc6', trans: 0.4, inst: true, ic: true });
    const NSH = 12, sheets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.004, 0.26), sheetM, NSH); sheets.frustumCulled = false; scene.add(sheets);
    const PILE_COL = ['#fff6e6', '#ffc97a', '#ff9f8a'];
    for (let j = 0; j < NSH; j++) sheets.setColorAt(j, V3(PILE_COL[j % 3]));
    sheets.instanceColor.needsUpdate = true;
    const FOLD = new THREE.Vector3(cx(1, -0.5), TY + 0.02, HZ - 0.15), PILES = [0.05, 0.42, 0.78].map((dx) => new THREE.Vector3(cx(1, dx), TY + 0.005, HZ - 0.12));
    // the dial on the back wall
    const dial = new THREE.Group(); dial.position.set(cx(1, 1.05), FL + 1.35, HZ - HD / 2 + 0.05); scene.add(dial);
    { const disc = new THREE.Mesh(card((() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.3, 0, Math.PI * 2, false); return s; })(), 0.014), paperMat(W, { color: '#f1e6cc', trans: 0.3, gold: 1 })); dial.add(disc);
      ['#e9dcc0', '#e2b04a', '#c0392b'].forEach((c, i) => { const r = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.25, 12, 1, Math.PI * (5 / 6) - i * Math.PI * (2 / 9), -Math.PI * (2 / 9) + 0.04), paperMat(W, { color: c, trans: 0.2 })); r.position.z = 0.012; dial.add(r); }); }
    const needle = new THREE.Group(); needle.position.z = 0.02; dial.add(needle);
    { const n = new THREE.Mesh(card([[-0.018, 0], [0.018, 0], [0.004, 0.24], [-0.004, 0.24]], 0.008), paperMat(W, { color: '#a42626', gold: 1, trans: 0 })); needle.add(n); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), paperMat(W, { color: '#d9a441', gold: 1 })); hub.rotation.x = Math.PI / 2; needle.add(hub); }
    { const p = plaque(ctx, W, '權限', { w: 0.42, h: 0.17, size: 56, scale: 0.0026, color: '#a42626', ink: '#ffe6b0', gain: 1.4 }); p.group.position.set(0, 0.45, 0.01); dial.add(p.group); }
    // a small key on the dial's hook (the permission Gary set), red-gold
    { const k = new THREE.Mesh(keyGeo(), paperMat(W, { color: '#d9a441', gold: 1, trans: 0 })); k.scale.setScalar(0.55); k.rotation.z = -Math.PI / 2; k.position.set(0.42, 0.1, 0.02); dial.add(k); }

    // Code: the forge hearth, shelves of project files, the paper terminal
    const stone = paperMat(W, { color: '#4a4440', color2: '#5a524c', trans: 0, mottle: 3 });
    const hearth = new THREE.Group(); hearth.position.set(cx(2, -1.05), FL, HZ - 0.75); scene.add(hearth);
    { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.6), stone); b.position.y = 0.275; hearth.add(b);
      const fire = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.42), paperMat(W, { color: '#ff7a2a', trans: 1, emit: '#ff6a1a', emitK: 2.6, mottle: 6 })); fire.position.y = 0.57; hearth.add(fire);
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.42, 0.55, 4, 1, true), stone); hood.rotation.y = Math.PI / 4; hood.position.y = 1.25; hearth.add(hood);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 8), stone); pipe.position.y = 1.9; hearth.add(pipe);
      const anv = new THREE.Mesh(card([[-0.2, 0], [0.2, 0], [0.12, 0.08], [0.28, 0.2], [-0.3, 0.2], [-0.12, 0.08]], 0.14), paperMat(W, { color: '#2c2f36', color2: '#3a3e48', trans: 0 })); anv.position.set(0.55, 0, 0.55); hearth.add(anv); }
    const fireGlow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: V3('#ff7a2a', 0.35), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fireGlow.position.set(cx(2, -1.05), FL + 0.75, HZ - 0.75); fireGlow.scale.set(1, 0.5, 1); scene.add(fireGlow);
    { const g = []; for (let j = 0; j < 3; j++) { const b = new THREE.BoxGeometry(0.42, 0.03, 1.9); b.translate(cx(2, 1.38), FL + 0.6 + j * 0.55, HZ); g.push(b); } scene.add(new THREE.Mesh(merge(g), woodM)); }
    const boxM = paperMat(W, { color: '#e8d2a6', color2: '#d9bd8c', trans: 0.45, inst: true, ic: true, emit: '#2a1a08', emitK: 0.2 });
    const NB = 27, BOXC = ['#ffffff', '#ffe0b0', '#f0d6c0'];
    const files = scatter(new THREE.BoxGeometry(0.26, 0.3, 0.13), boxM, NB, (i, R) => ({ p: [cx(2, 1.38), FL + 0.6 + Math.floor(i / 9) * 0.55 + 0.165, HZ - 0.85 + (i % 9) * 0.2], r: [0, Math.PI / 2 + (R() - 0.5) * 0.1, (R() - 0.5) * 0.06], c: BOXC[i % 3] }), 18);
    scene.add(files);
    // finer interiors: shelf uprights, a keyboard and cup at the Code desk; brush pot, ink stone, books and a stool at the Cowork table;
    // a hanging scroll on the Chat wall (seen through the round window)
    { const inkM = paperMat(W, { color: '#2a2622', color2: '#3a342e', trans: 0, solid: true }), cream = paperMat(W, { color: '#f1e6cc', color2: '#e2d2b0', trans: 0.4, solid: true }), clay = paperMat(W, { color: '#8a5a3a', color2: '#a06a44', trans: 0, solid: true });
      const wd = [new THREE.BoxGeometry(0.42, 1.75, 0.035).translate(cx(2, 1.38), FL + 0.875, HZ - 0.98)]; for (const dx of [-0.19, 0.19]) wd.push(new THREE.BoxGeometry(0.035, 1.75, 0.035).translate(cx(2, 1.38) + dx, FL + 0.875, HZ + 0.98)); wd.push(new THREE.BoxGeometry(0.03, 1.75, 1.96).translate(cx(2, 1.58), FL + 0.875, HZ));
      for (const dx of [-0.85, 0.85]) wd.push(new THREE.BoxGeometry(0.04, 0.04, 0.66).translate(cx(1) + dx, FL + 0.18, HZ - 0.15));
      wd.push(new THREE.BoxGeometry(0.4, 0.05, 0.3).translate(cx(1, 0.3), FL + 0.42, HZ + 0.25)); for (const [a, b] of [[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]]) wd.push(new THREE.BoxGeometry(0.04, 0.42, 0.04).translate(cx(1, 0.3) + a, FL + 0.2, HZ + 0.25 + b));
      scene.add(new THREE.Mesh(merge(wd), woodM));
      const kb = [new THREE.BoxGeometry(0.5, 0.025, 0.18).translate(cx(2, 0.45), TY + 0.0125, HZ - 0.32)];
      const keys = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) keys.push(new THREE.BoxGeometry(0.04, 0.012, 0.04).translate(cx(2, 0.45) - 0.2 + c * 0.05, TY + 0.031, HZ - 0.38 + r * 0.055));
      scene.add(new THREE.Mesh(merge(kb), woodM)); scene.add(new THREE.Mesh(merge(keys), cream));
      const cup = new THREE.CylinderGeometry(0.04, 0.034, 0.08, 10).translate(cx(2, 0.85), TY + 0.04, HZ - 0.3);
      const pot = new THREE.CylinderGeometry(0.055, 0.05, 0.14, 10).translate(cx(1, -0.78), TY + 0.07, HZ - 0.4);
      scene.add(new THREE.Mesh(merge([cup.toNonIndexed(), pot.toNonIndexed()]), clay));
      const br = []; for (let k = 0; k < 3; k++) { const b = new THREE.CylinderGeometry(0.008, 0.006, 0.26, 5); b.rotateZ((k - 1) * 0.18); b.translate(cx(1, -0.78) + (k - 1) * 0.02, TY + 0.2, HZ - 0.4); br.push(b.toNonIndexed()); }
      br.push(new THREE.BoxGeometry(0.16, 0.03, 0.1).translate(cx(1, -0.55), TY + 0.015, HZ - 0.42));
      scene.add(new THREE.Mesh(merge(br), inkM));
      const bk = paperMat(W, { color: '#7a2e2a', color2: '#2f4a5a', trans: 0.1, solid: true, mottle: 9 });
      scene.add(new THREE.Mesh(merge([0, 1, 2].map((k) => new THREE.BoxGeometry(0.26, 0.045, 0.19).rotateY(k * 0.12 - 0.1).translate(cx(1, 0.82), TY + 0.023 + k * 0.046, HZ - 0.38))), bk));
      const sc = new THREE.Group(); sc.position.set(cx(0), FL + 0.78, HZ - HD / 2 + 0.07); scene.add(sc);
      const scP = paperMat(W, { color: '#f3ead2', color2: '#e4d6b4', trans: 0.3, mottle: 3 });
      sc.add(new THREE.Mesh(card([[-0.22, 0], [0.22, 0], [0.22, 0.95], [-0.22, 0.95]], 0.006), scP));
      const sl = [new THREE.CylinderGeometry(0.018, 0.018, 0.54, 6).rotateZ(Math.PI / 2).translate(0, 0, 0.01), new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6).rotateZ(Math.PI / 2).translate(0, 0.96, 0.01)];
      for (let k = 0; k < 4; k++) sl.push(new THREE.BoxGeometry(0.028, 0.12 + (k % 2) * 0.06, 0.004).translate(0.09 - k * 0.06, 0.72 - k * 0.09, 0.006));
      sl.push(new THREE.BoxGeometry(0.03, 0.03, 0.004).translate(-0.13, 0.25, 0.006));
      sc.add(new THREE.Mesh(merge(sl.map((g) => g.index ? g.toNonIndexed() : g)), inkM)); }
    const term = new THREE.Group(); term.position.set(cx(2, 0.1), FL + 1.62, HZ - HD / 2 + 0.12); scene.add(term);
    const cane = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4 });
    { const scr = new THREE.Mesh(card([[-0.72, -0.46], [0.72, -0.46], [0.72, 0.46], [-0.72, 0.46]], 0.01), paperMat(W, { color: '#141c30', color2: '#1a2440', trans: 0.3, emit: '#1a3050', emitK: 0.6, mottle: 2 })); term.add(scr);
      const fr = []; for (const [w, h, x, y] of [[1.56, 0.05, 0, 0.48], [1.56, 0.05, 0, -0.48], [0.05, 1.0, -0.76, 0], [0.05, 1.0, 0.76, 0]]) { const b = new THREE.BoxGeometry(w, h, 0.05); b.translate(x, y, 0.01); fr.push(b); } term.add(new THREE.Mesh(merge(fr), cane));
      const st2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), cane); st2.position.set(0, -0.72, -0.02); term.add(st2); }
    const TL = [['> cd 鳥類調查', '#9fe6ff'], ['> python 整理.py', '#9fe6ff'], ['  讀入 29 筆紀錄', '#efe6cc'], ['  測試通過 12/12', '#efe6cc'], ['> git commit -m 季報', '#9fe6ff']].map(([s, c], i) => {
      const t = ctx.text(s, { size: 44, weight: 600, font: 'sans', color: c, align: 'left', valign: 'middle', shadow: 0 }); const g = t.in3D(0.0019, { gain: 1.8 }); g.position.set(-0.62, 0.32 - i * 0.15, 0.012); term.add(g); return { t, i }; });
    const cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.07), new THREE.MeshBasicMaterial({ color: V3('#9fe6ff', 2.5) })); term.add(cursor);
    // light pools of reach
    const POOLS = [[0, 2.0], [1, 2.85], [2, 3.5]].map(([i, r]) => { const p = pool('#6fd0ff', 1.8); p.mesh.position.set(cx(i), 0.08, HZ + 0.7); p.r = r; scene.add(p.mesh); return p; });

    // ---- people
    const garyW = standee(W, 'gary_side', { h: 1.72, aspect: CAST.gary_side }); scene.add(garyW.group);
    const garyP = standee(W, 'gary_point', { h: 1.72, aspect: CAST.gary_point }); scene.add(garyP.group);
    const angela = standee(W, 'angela_camera', { h: 1.66, aspect: CAST.angela_camera }); angela.group.position.set(-11.6, 0, 3.4); angela.group.rotation.y = 0.35; scene.add(angela.group);
    const GP = [new THREE.Vector3(-4.95, 0, 0.35), new THREE.Vector3(1.95, 0, 0.3), new THREE.Vector3(4.45, 0, 0.45)];

    // ---- the magpie (and its echoes for the side-by-side)
    const BS = 0.42, BOFF = 0.36 * BS;
    const bird = magpie(W, { scale: BS }); scene.add(bird.group);
    const echo = [0, 1].map((i) => { const b = magpie(W, { scale: BS, paper: { perch: i ? 0.3 : 0.85 } }); scene.add(b.group); return b; });
    const ECHO = [[cx(0), FL + 0.6 + BOFF, FZ - 0.05, -0.9], [cx(1, 0.42), TY + BOFF, HZ - 0.2, -Math.PI / 2]];

    // ---- fireflies
    const flies = makeParticles({ count: 240, box: [44, 2.4, 20], center: [0, 1.0, 9], size: [0.05, 0.11], color: '#d9ff8f', color2: '#ffe6a0', intensity: 9, seed: 8, drift: [0.12, 0.2, 0.1], twinkle: 1 }); scene.add(flies.mesh);

    // ---- camera
    const ENDP = new THREE.Vector3(0.0, 4.4, 20.5), ENDT = new THREE.Vector3(0, 1.0, -2.6);
    const cut = rig(cam, [
      { p: [0, 2.3, 23], t: [0, 1.7, -2], fov: 30 },
      { p: [-4.3, 2.0, 7.0], t: [-6.1, 1.5, -0.9], fov: 28 },
      { p: [1.7, 2.35, 4.9], t: [0.1, 1.2, -2.0], fov: 28 },
      { p: [7.5, 1.75, 2.6], t: [6.55, 1.6, -2.6], fov: 28 },
    ], { drift: (s, P, T) => { P.z -= s.k(0, 0, 6, E.io2) * 3.2 * (1 - s.k(1, 0, 2.4, E.io3));
      const kb = s.k(3, 5.0, 8.6, E.io3); P.lerp(ENDP, kb); T.lerp(ENDT, kb);
      P.x += Math.sin(s.t * 0.13) * 0.05; P.y += Math.sin(s.t * 0.17) * 0.03; } });
    const sh = shell(ctx, st, 'houses');
    const HEAD = [1.4, 1.6, 1.6, 6.4];
    const V = new THREE.Vector3(), V2 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), SC = new THREE.Vector3(1, 1, 1);

    return {
      update(s) {
        cut(s); W.tick(s, cam); flies.U.uT.value = s.t;
        // ---------------- the bird's journey
        let bx = 14, by = 2.9, bz = 0.9, ry = Math.PI, flap = 0.9, glow = 0.85, pitch = 0;
        { const f = s.k(0, 0.6, 4.8, E.io2); bx = lerp(12, -4.6, f); by = 2.3 + Math.sin(f * Math.PI * 3) * 0.3; bz = 1.5 + Math.sin(f * Math.PI) * 4.5; }
        { const m = s.k(1, 0.0, 1.5, E.io2); bx = lerp(bx, cx(0), m); by = lerp(by, FL + 0.6 + BOFF, m) + Math.sin(m * Math.PI) * 0.4; bz = lerp(bz, FZ - 0.05, m); ry = lerp(ry, -0.9, s.k(1, 0.8, 1.5)); flap = lerp(flap, 0, s.k(1, 1.0, 1.5)); }
        const talk = s.k(1, 1.8, 2.4) * (1 - s.k(1, 2.6, 3.0)) + s.k(1, 4.1, 4.4) * (1 - s.k(1, 4.8, 5.2));
        const tool = s.k(1, 2.8, 3.2, E.io2) * (1 - s.k(1, 3.9, 4.3, E.io2));
        ry += tool * 1.3; glow += tool * 0.3 + talk * 0.2;
        // b2: fly to the Cowork table, then follow the papers pile to pile
        { const m = s.k(2, 0.0, 1.5, E.io2); bx = lerp(bx, cx(1, -0.15), m); by = lerp(by, TY + BOFF, m) + Math.sin(m * Math.PI) * 0.6; bz = lerp(bz, HZ - 0.42, m); flap = Math.max(flap * (1 - m), Math.sin(m * Math.PI) * 0.9); ry = lerp(ry, -Math.PI / 2 + 0.3, m);
          const wk = s.k(2, 2.2, 5.6, E.lin); bx += wk * 0.5 * (m >= 1 ? 1 : 0); by += Math.abs(Math.sin(wk * Math.PI * 9)) * 0.03 * (wk > 0 && wk < 1 ? 1 : 0); pitch = -0.25 * Math.abs(Math.sin(wk * Math.PI * 4.5)) * (wk > 0 && wk < 1 ? 1 : 0); glow += 0.15 * (wk > 0 && wk < 1 ? 1 : 0); }
        // b3: into the forge, onto the desk in front of the terminal
        { const m = s.k(3, 0.0, 1.5, E.io2); bx = lerp(bx, cx(2, -0.15), m); by = lerp(by, TY + BOFF, m) + Math.sin(m * Math.PI) * 0.7; bz = lerp(bz, HZ - 0.3, m); flap = Math.max(flap * (1 - m), Math.sin(m * Math.PI) * 0.9); ry = lerp(ry, Math.PI / 2 - 0.25, m); pitch *= 1 - m;
          const ty = s.k(3, 1.2, 4.6, E.lin); glow += 0.2 * (ty > 0 && ty < 1 ? 1 : 0); }
        bird.group.position.set(bx, by, bz); bird.group.rotation.y = ry; bird.body.rotation.z = pitch;
        bird.params.paper.perch = lerp(0.85, 0.3, s.k(2, 0.6, 1.4, E.io2));       // upright on the window rim, level on the work tables
        bird.pose(s.t, { flap, glow: Math.min(glow, 1.2), fold: flap > 0.05 ? 0 : 1, bob: 0.6 });
        bird.body.rotation.x = talk * Math.sin(s.t * 14) * 0.06;
        const pb = s.k(3, 5.6, 7.6, E.io2);
        echo.forEach((e, i) => { const [x, y, z, r] = ECHO[i]; e.group.position.set(x, y, z); e.group.rotation.y = r; e.skin(pb); e.group.visible = pb > 0.01; e.pose(s.t + i * 2, { glow: 0.85 * pb, fold: 1 }); });
        // ---------------- workshops light up as the bird visits
        H.forEach((h, i) => { const near = Math.exp(-((bx - HX[i]) ** 2) / 4) * (by > 2 ? 1 : 0.6); const act = [s.k(1, 0, 1.5) * (1 - s.k(2, 0, 1.5)), s.k(2, 0, 1.5) * (1 - s.k(3, 0, 1.5)), s.k(3, 0, 1.5)][i];
          h.setGlow(0.32 + 0.4 * near + 0.18 * act + 0.2 * pb); h.lans.forEach((L, j) => L.set(1.5 * (0.9 + 0.1 * Math.sin(s.t * 6.3 + i * 2 + j) * Math.sin(s.t * 2.3 + j)))); });
        const lampTo = [[0, 2.2, -1.2], [cx(0), 2.0, -1.4], [cx(1), 2.1, -1.4], [cx(2), 2.0, -1.4]];
        V.set(...lampTo[0]); for (let b = 1; b < 4; b++) V.lerp(V2.set(...lampTo[b]), s.k(b, 0, 1.5, E.io2)); V.lerp(V2.set(0, 2.6, -0.5), pb); W.U.uLampP.value.copy(V);
        W.U.uLampC.value.copy(V3('#ffb060', (3.0 + 1.5 * pb) * (0.95 + 0.05 * Math.sin(s.t * 6.1) * Math.sin(s.t * 1.7))));
        // ---------------- Gary walks house to house (side cut-out while walking)
        const w2 = s.k(2, 0.1, 1.9, E.io2), w3 = s.k(3, 0.1, 1.9, E.io2), walking = (w2 > 0 && w2 < 1) || (w3 > 0 && w3 < 1);
        V.copy(GP[0]).lerp(GP[1], w2).lerp(GP[2], w3); const wph = (w2 + w3) * 18;
        garyW.group.visible = walking; garyP.group.visible = !walking;
        garyW.group.position.copy(V); garyW.group.position.y = Math.abs(Math.sin(wph)) * 0.04; garyW.group.rotation.z = Math.sin(wph) * 0.02;
        garyP.group.position.copy(V); garyP.flip(w3 < 0.5); garyP.group.rotation.y = w3 < 0.5 ? -0.3 : 0.3; garyP.group.rotation.z = Math.sin(s.t * 0.8) * 0.006;
        // ---------------- Chat: speech slips through the window + one tool lights up
        const GM = V.set(GP[0].x - 0.45, 1.55, GP[0].z + 0.05), BM = V2.set(cx(0), FL + 0.6 + 0.35, FZ + 0.1);
        SLIPS.forEach((sl) => { const k = s.k(1, sl.t0, sl.t0 + 1.1, E.io2), fade = 1 - s.k(1, sl.t0 + 1.0, sl.t0 + 1.4); const vis = k > 0 && fade > 0 && s.beat <= 2 && s.k(2, 0, 1) < 1;
          sl.g.visible = vis; if (!vis) return; const A = sl.who ? BM : GM, B = sl.who ? GM : BM;
          sl.g.position.lerpVectors(A, B, k * 0.75); sl.g.position.y += Math.sin(k * Math.PI) * 0.25 + 0.15; sl.g.position.z += 0.25; sl.g.lookAt(cam.position); sl.g.scale.setScalar(E.outBack(clamp(k * 3)) * fade * (sl.who ? 1.05 : 1)); });
        icons.forEach((ic, i) => { const on = i === 0 ? tool : 0; ic.m.uniforms.uEmit.value.copy(V3('#4fb8ff', on * 1.6)); ic.g.scale.setScalar(1 + on * 0.25); });
        thread.visible = tool > 0.02;
        if (thread.visible) { const A = BM, B = icons[0].g.position; thread.position.lerpVectors(A, B, 0.5); const d = A.distanceTo(B); thread.scale.set(1, d * tool, 1); thread.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V.copy(B).sub(A).normalize()); }
        // ---------------- Cowork: folder handed over, papers sorted step by step, dial set
        const hand = s.k(2, 0.9, 2.0, E.io2), open = s.k(2, 2.0, 2.4, E.io2);
        folder.visible = s.beat >= 2; const fs = V.set(GP[1].x - 0.55, 1.12, GP[1].z - 0.05);
        folder.position.lerpVectors(fs, FOLD, hand); folder.position.y += Math.sin(hand * Math.PI) * 0.25; folder.rotation.set(0, (1 - hand) * 0.6, (1 - hand) * -0.9);
        cover.rotation.z = open * Math.PI * 0.97;
        for (let j = 0; j < NSH; j++) { const t0 = 2.3 + j * 0.27, k = s.k(2, t0, t0 + 0.45, E.io2), pile = j % 3, lvl = Math.floor(j / 3);
          V.copy(FOLD).add(V2.set(0, 0.012 + (NSH - j) * 0.004, 0)); V2.copy(PILES[pile]).add(new THREE.Vector3(0, 0.004 + lvl * 0.006, 0));
          V.lerp(V2, k); V.y += Math.sin(k * Math.PI) * 0.18; Q.setFromEuler(EU.set(0, (j * 0.37 % 0.3) - 0.15 + k * 0.1, Math.sin(k * Math.PI) * 0.6));
          SC.setScalar(s.beat >= 2 && open > 0.5 ? 1 : 0.0001); M4.compose(V, Q, SC); sheets.setMatrixAt(j, M4); }
        sheets.instanceMatrix.needsUpdate = true;
        needle.rotation.z = lerp(Math.PI * 0.62, Math.PI * 0.08, s.k(2, 0.5, 1.6, E.outBack));
        // ---------------- Code: the terminal types, project files light up
        TL.forEach((l) => { const a = 1.3 + l.i * 0.62; l.t.show(s.k(3, a, a + 0.25, E.lin), { style: 'type', by: 'glyph', stagger: 0.9 }); });
        const li = clamp(Math.floor((s.p[3] * 10 - 1.3) / 0.62), 0, 4); cursor.position.set(-0.6, 0.32 - (li + 1) * 0.15, 0.013); cursor.visible = s.beat >= 3 && Math.sin(s.t * 8) > 0 && s.k(3, 1.0, 5.0) < 1;
        for (let i = 0; i < NB; i++) { const t0 = 2.0 + (i * 7 % NB) * 0.1, on = s.k(3, t0, t0 + 0.3) * (1 - s.k(3, t0 + 0.9, t0 + 1.6) * 0.75) + 0.0;
          const c = V3(BOXC[i % 3]); c.lerp(V3('#bfefff', 2.2), on * 0.8); files.setColorAt(i, c); }
        files.instanceColor.needsUpdate = true;
        fireGlow.material.color.copy(V3('#ff7a2a', 0.3 + 0.08 * Math.sin(s.t * 9) * Math.sin(s.t * 3.1)));
        // ---------------- pull back: reach as pools of light, sized by what each workshop can touch
        POOLS.forEach((p, i) => { const k = s.k(3, 5.8 + i * 0.55, 7.4 + i * 0.55, E.out3); p.mesh.scale.set(p.r * k, 1, p.r * k * 1.3); p.set(k * (0.95 + 0.1 * Math.sin(s.t * 1.5 + i))); });
        sh.update(s, { headAt: HEAD });
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
