// S2 下一段字 — 台東・池上稻田，清晨.
// b0 graphic match: the round dawn sun (gold-ringed, dead centre) over the 海岸山脈; the camera eases back and down to
//    reveal flooded paper paddies, 伯朗大道 and its lone 茄苳 tree, 小白鷺 lifting off; Gary points, Angela photographs.
// b1 the bird's answer flies out one chunk at a time: each chunk is a paper slip on a paper-strip bar, with 2 grey
//    ghost candidates on shorter bars; the tallest is picked and rises into the sentence line.
// b2 HERO 「黑面琵鷺住在阿里山。」 assembles fluently (七股 was a shorter ghost); Angela turns with a paper map —
//    七股 on the coast, not 阿里山; the wrong slip tints red-grey and peels; all slips flutter down into the paddy
//    water and the camera tilts down after them (next cut: TILT DOWN into the river).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { P3 } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge, broadleaf, backdrop, scatter, magpie, standee, blob, water, cloudCard, V3 } from './lib/paper.js';
import { flock, riceTuft, taiwanPts, twXY } from './lib/paper-water.js';
import { CAST } from './lib/cast.js';
import { paddyWater, farmShed, poleLine } from './lib/props-water.js';

const S = byId('paddy');
const DUR = S.beats.map((b) => b.dur);
const sceneT = (s) => { let t = 0; for (let b = 0; b < s.n; b++) t += s.p[b] * DUR[b]; return t; };

export const paddy = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 16, near: 0.05, far: 700, look: { exposure: 1.0, bloom: 0.8, threshold: 0.95, knee: 0.6, contrast: 1.08, saturation: 1.04, vignette: 0.42, grain: 0.04, halation: 0.55, warm: 0.12, lift: [0.02, 0.014, 0.02] } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#ffd2a0', keyDir: [-0.45, 0.32, -0.85], keyI: 2.6, sky: '#a3b6dc', ground: '#5d4a38', hemiI: 0.5, fog: '#e7b991', density: 0.0085 });
    scene.add(backdrop(W, { top: '#4d70ab', mid: '#e8a982', bottom: '#f7cf98', horizon: 0.07 }));

    // ---- the low dawn sun: a cream disc in a gold-foil ring (it IS the bird's eye of the previous shot), with a soft halo
    const SUN = new THREE.Vector3(-3, 12.6, -175), SR = 4.2;
    const sunG = new THREE.Group(); sunG.position.copy(SUN); scene.add(sunG);
    sunG.add(new THREE.Mesh(new THREE.CircleGeometry(SR, 64), new THREE.MeshBasicMaterial({ color: V3('#ffe9c4', 3.2) })));
    { const r = new THREE.Mesh(new THREE.TorusGeometry(SR * 1.08, SR * 0.075, 8, 72), new THREE.MeshBasicMaterial({ color: V3('#f2a640', 1.9) })); r.position.z = 0.05; sunG.add(r); }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(SR * 14, SR * 14), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uC: { value: V3('#ffb27a', 1) } },
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix,projectionMatrix; out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vU; out vec4 o; uniform vec3 uC; void main(){ float d=length(vU-.5)*14.; float a=exp(-d*d*.06)*.55+exp(-d*.55)*.25; a*=smoothstep(.8,1.3,d); o=vec4(uC*a,1.); }` }));
    halo.position.z = -0.5; sunG.add(halo);

    // ---- far: 海岸山脈 in four cut-paper layers, dawn haze between them
    [['#8a82ac', 160, 6.0, -112, 1, 0.9], ['#6c6f9a', 120, 4.6, -74, 2, 0.8], ['#4c5d82', 96, 3.2, -48, 3, 0.7], ['#3c5a4c', 80, 1.6, -30, 4, 1.2]].forEach(([c, w, h, z, sd, ro]) => {
      const m = new THREE.Mesh(ridge({ w, h, seed: sd + 20, rough: ro, peaks: 2.2, flat: 0.6 }), paperMat(W, { color: c, color2: c, trans: 0.1, grain: 0.6 })); m.position.set(0, -0.5, z); scene.add(m); });
    // low mist bands lying on the plain
    const mistM = paperMat(W, { color: '#f4dcc6', trans: 0.9, opacity: 0.55, grain: 0.4 });
    [[-18, 0.0, -36, 26], [14, 0.1, -26, 20], [-2, 0.3, -58, 40]].forEach(([x, y, z, w], i) => { const c = new THREE.Mesh(cloudCard({ w, h: 1.2, seed: 40 + i }), mistM); c.position.set(x, y, z); c.scale.y = 0.7; scene.add(c); });
    // distant tree lines (茄苳/樟 windbreaks) along the plain
    const treeM = paperMat(W, { color: '#3e5a3c', color2: '#4d6b44', trans: 0.3, sway: 0.15, inst: true, ic: true, mottle: 3 });
    scene.add(scatter(broadleaf({ h: 2.2, r: 1.0, seed: 6 }), treeM, 90, (i, R) => { const band = i % 3; const z = [-24, -36, -44][band] + (R() - 0.5) * 3; return { p: [(R() - 0.5) * 120, 0, z], r: R() * 6.28, s: 0.7 + R() * 0.8, c: ['#ffffff', '#d8e0c8', '#b9c6a8'][band] }; }, 31));

    // ---- the plain: one flooded sheet of water, earth levees (田埂) in a grid, green plots, rice tufts in rows
    // semi-clear water over dark mud, so the mirrored rice below reads as its reflection
    const wat = paddyWater(W, { size: [420, 420], color: '#8ea6c2', color2: '#ffd09a', depth: '#566e88', sky: '#f0c4a0', flow: [0.06, 0.02], y: 0.02, alpha: 0.74 }); scene.add(wat);
    { const mud = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), paperMat(W, { color: '#4d5f78', color2: '#5a6a80', trans: 0, mottle: 0.4, grain: 0.5 })); mud.rotation.x = -Math.PI / 2; mud.position.y = -0.5; scene.add(mud); }
    const leveeM = paperMat(W, { color: '#7d8b4c', color2: '#93975e', trans: 0.1, inst: true, ic: true, mottle: 2 });
    const LZ = [-7, -14, -22, -31, -42], LX = [-16, -9, -1.2, 5, 12, 19];
    const lev = [];
    LZ.forEach((z) => lev.push({ p: [0, 0.08, z], s: [80, 0.16, 0.32] }));
    LX.forEach((x) => lev.push({ p: [x, 0.08, -26], s: [0.3, 0.16, 56] }));
    lev.push({ p: [0, 0.1, 0], s: [80, 0.2, 0.9], c: '#b8a37a' });                       // the ridge path the two walk on
    LX.forEach((x) => lev.push({ p: [x, 0.08, 6], s: [0.3, 0.16, 12] }));
    scene.add(scatter(new THREE.BoxGeometry(1, 1, 1), leveeM, lev.length, (i) => ({ p: lev[i].p, r: [-Math.PI / 2, 0, 0], s: [lev[i].s[0], lev[i].s[2], lev[i].s[1]], c: lev[i].c || (i % 2 ? '#ffffff' : '#e7ecd5') }), 2));
    // green plots further out (some fields already closed up)
    const plotM = paperMat(W, { color: '#7f9e4c', color2: '#97b25a', trans: 0.2, inst: true, ic: true, mottle: 2.5 });
    const plots = []; { const R = rng(77); for (let a = 0; a < LZ.length - 1; a++) for (let b = 0; b < LX.length - 1; b++) if (R() > 0.45 && !(LX[b] < -4.5 && LX[b + 1] > -5.5)) plots.push({ x: (LX[b] + LX[b + 1]) / 2, z: (LZ[a] + LZ[a + 1]) / 2, w: LX[b + 1] - LX[b] - 0.4, d: LZ[a] - LZ[a + 1] - 0.4 }); }
    scene.add(scatter(new THREE.BoxGeometry(1, 1, 0.06), plotM, plots.length, (i, R) => ({ p: [plots[i].x, 0.05, plots[i].z], r: [-Math.PI / 2, 0, 0], s: [plots[i].w, plots[i].d, 1], c: ['#ffffff', '#e2ecc8', '#c9d8a8'][i % 3] }), 5));
    // 伯朗大道: a straight cream road with no poles, and the lone 茄苳 tree beside it
    const road = new THREE.Mesh(new THREE.BoxGeometry(2.0, 200, 0.18), paperMat(W, { color: '#cdb98f', color2: '#bea97f', trans: 0, mottle: 1.2 })); road.rotation.x = -Math.PI / 2; road.position.set(-5, 0.09, -90); scene.add(road);
    const lone = new THREE.Mesh(broadleaf({ h: 4.4, r: 2.1, seed: 13, trunk: 0.18 }), paperMat(W, { color: '#466a37', color2: '#5d7f40', trans: 0.45, sway: 0.12, mottle: 3 })); lone.position.set(-7.0, 0.1, -17); lone.rotation.y = 0.4; scene.add(lone);
    { const b = blob(2.2, 0.35); b.position.set(-7.0, 0.04, -17); scene.add(b); }
    // young rice: hundreds of tufts in rows standing in the water
    const rice = paperMat(W, { color: '#6f9a3e', color2: '#8fb44c', trans: 0.6, sway: 1.1, inst: true, ic: true, mottle: 4 });
    const tufts = []; for (let x = -11; x <= 12; x += 0.42) for (let z = -13; z <= 10; z += 0.4) { if (Math.abs(z) < 0.6) continue; if (Math.abs(x + 5) < 1.3) continue; if (LZ.some((l) => Math.abs(z - l) < 0.3)) continue; if (LX.some((l) => Math.abs(x - l) < 0.3)) continue; tufts.push([x, z]); }
    const tuftAt = (i, R) => ({ p: [tufts[i][0] + (R() - 0.5) * 0.06, 0.02, tufts[i][1] + (R() - 0.5) * 0.06], r: R() * 6.28, s: 0.8 + R() * 0.5, c: ['#ffffff', '#e4f0c8', '#c8dca8', '#f2f6d8'][i % 4] });
    const riceGeo = riceTuft({ h: 0.3, seed: 12 });
    scene.add(scatter(riceGeo, rice, tufts.length, tuftAt, 19));
    // their reflections: the same tufts mirrored under the surface, darker and cooler
    const riceR = paperMat(W, { color: '#4c6a52', color2: '#5d7a58', trans: 0, sway: 1.1, inst: true, ic: true, mottle: 4 });
    scene.add(scatter(riceGeo, riceR, tufts.length, (i, R) => { const d = tuftAt(i, R); return { ...d, s: [d.s, -d.s * 0.85, d.s] }; }, 19));
    // the farm shed (工寮) on its earth pad off the left levees, and a line of power poles along the farm road on the right
    // (both placed outside the opening sun frame, so the S1→S2 match cut is untouched)
    { const shed = farmShed(W, {}, 7); shed.position.set(-10, 0.0, -16); shed.rotation.y = 0.4; scene.add(shed); const b = blob(2.2, 0.3); b.position.set(-10, 0.17, -15.8); scene.add(b); }
    scene.add(poleLine(W, [[11.2, 7], [11.0, -1], [10.8, -9], [10.6, -17]], { h: 6.0, sag: 0.4 }));
    // foreground framing: tall grass on the near levee end, close to the lens
    const grassM = paperMat(W, { color: '#4f6e36', color2: '#6b8a40', trans: 0.7, sway: 0.8, inst: true, ic: true });
    scene.add(scatter(riceTuft({ h: 1.0, seed: 3 }), grassM, 26, (i, R) => ({ p: [5.2 + R() * 2.2, 0.1, 8.6 + R() * 1.4], r: R() * 6.28, s: 0.9 + R() * 0.6, c: '#ffffff' }), 8));

    // ---- 小白鷺: some feeding in the paddies, many lift off at dawn
    const NE = 64, eg = flock(W, NE); scene.add(eg.group);
    const ED = []; { const R = rng(311); for (let i = 0; i < NE; i++) { const fly = i < 40; let x = (R() - 0.5) * 30, z = -3 - R() * 24; if (!fly && R() > 0.4) { x = -2 + R() * 9; z = -2.5 - R() * 5; }
      ED.push({ fly, x, z, yaw: R() * 6.28, lift: 0.5 + R() * 4.6, dir: -2.2 - R() * 0.9, sp: 3.5 + R() * 2.5, climb: 0.35 + R() * 0.25, ph: R() * 6.28, peck: R() * 6.28, s: 0.9 + R() * 0.25 }); } }

    // ---- set: the ridge path, a bamboo stake for the bird, Gary + Angela
    const cane = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4 });
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.6, 7), cane); stake.position.set(-0.1, 0.8, 0.1); scene.add(stake);
    { const b = blob(0.25, 0.4); b.position.set(-0.1, 0.205, 0.1); scene.add(b); }
    const garyP = standee(W, 'gary_point', { h: 1.74, aspect: CAST.gary_point }), garyF = standee(W, 'gary_front', { h: 1.74, aspect: CAST.gary_front });
    garyP.flip(true); [garyP, garyF].forEach((g) => { g.group.position.set(1.2, 0.2, 0.05); scene.add(g.group); });
    const angC = standee(W, 'angela_camera', { h: 1.64, aspect: CAST.angela_camera }), angF = standee(W, 'angela_front', { h: 1.64, aspect: CAST.angela_front });
    angC.flip(true); [angC, angF].forEach((g) => { g.group.position.set(2.1, 0.2, -0.05); scene.add(g.group); });
    // the magpie on the stake, facing Gary
    const bird = magpie(W, { scale: 0.55 }); const BP = new THREE.Vector3(-0.1, 1.8, 0.1); bird.group.position.copy(BP); scene.add(bird.group);
    const BEAK = new THREE.Vector3(BP.x + 0.3, BP.y + 0.06, BP.z);

    // ---- the answer: chunks, each picked from candidates on paper-strip probability bars
    const CHUNKS = [
      { pick: '黑面琵鷺', cands: [['白鷺鷥', 0.22], ['黑面琵鷺', 0.56], ['藍鵲', 0.16]], b: 1, a: 0.5 },
      { pick: '住在', cands: [['喜歡', 0.2], ['飛到', 0.14], ['住在', 0.5]], b: 1, a: 3.0 },
      { pick: '阿里山', cands: [['阿里山', 0.48], ['七股', 0.26], ['山上', 0.18]], b: 2, a: 0.3 },
      { pick: '。', cands: [['，', 0.24], ['。', 0.5], ['嗎', 0.12]], b: 2, a: 2.4 },
    ];
    const CH = 0.155, SLY = 3.05, BASE = 2.12, BARK = 0.95;         // char size, sentence line y, bar baseline y, bar height per prob
    const slipW = (str) => Math.max(0.24, str.length * CH + 0.12);
    let sx = 0.0; CHUNKS.forEach((c) => { const w = slipW(c.pick); c.slot = sx + w / 2; c.w = w; sx += w + 0.025; });
    const SZ = 0.38;
    const mkSlip = (str, picked) => {
      const w = slipW(str), h = 0.25, pts = [[-w / 2, -h / 2], [w / 2, -h / 2 + 0.01], [w / 2 - 0.01, h / 2], [-w / 2 + 0.012, h / 2 - 0.008]];
      const mat = paperMat(W, { color: picked ? '#f6eedb' : '#c9cacd', color2: picked ? '#efe2c4' : '#babbc0', trans: 0.55, emit: '#5fb8ff', emitK: 0, mottle: 5, opacity: 0.999 });
      const pivot = new THREE.Group(), inner = new THREE.Group(); inner.position.y = -h / 2; pivot.add(inner);   // pivot = top edge (for the peel)
      inner.add(new THREE.Mesh(card(pts, 0.01), mat));
      const t = ctx.text(str, { size: 64, weight: 600, font: 'serif', color: picked ? '#1c3366' : '#6c7079', align: 'center', valign: 'middle', shadow: 0 });
      const tg = t.in3D(CH / 64 * 0.96, { gain: 1 }); tg.position.set(0, 0.0, 0.012); inner.add(tg);
      scene.add(pivot); return { g: pivot, mat, t, w };
    };
    const barM = (c) => paperMat(W, { color: c, color2: c, trans: 0.5, opacity: 0.999 });
    CHUNKS.forEach((c) => {
      const n = c.cands.length; c.items = c.cands.map(([str, pr], j) => { const picked = str === c.pick; const it = mkSlip(str, picked); const bm = barM(picked ? '#4fa6e6' : '#8f9299');
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1, 0.012), bm); scene.add(bar);
        const x = c.slot + (j - (n - 1) / 2) * Math.max(0.62, Math.max(...c.cands.map((q) => slipW(q[0]))) + 0.06);
        return { ...it, picked, pr, x, bar, bm, fall: (j * 0.37 + c.a) % 1 }; });
    });
    // the base rule the bars stand on
    const baseLine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.012), paperMat(W, { color: '#efe6d2', trans: 0.3, opacity: 0.999 })); scene.add(baseLine);

    // ---- Angela's paper map: Taiwan, 七股 (gold pin, on the SW coast) vs 阿里山 (grey, in the mountains)
    const map = new THREE.Group(); scene.add(map);
    const mapIn = new THREE.Group(); mapIn.position.y = 0.55; map.add(mapIn);
    mapIn.add(new THREE.Mesh(card([[-0.42, -0.55], [0.42, -0.54], [0.43, 0.55], [-0.41, 0.54]], 0.012), paperMat(W, { color: '#f3ead6', color2: '#e6d8b8', trans: 0.4, gold: 0.8, mottle: 3 })));
    { const isl = new THREE.Mesh(card(taiwanPts(1.05), 0.014), paperMat(W, { color: '#8fb07a', color2: '#a3bf86', trans: 0.3 })); isl.position.set(0.05, -0.02, 0.012); mapIn.add(isl);
      const mtn = new THREE.Mesh(card([[-0.05, -0.2], [0.0, 0.08], [0.06, -0.2]].map(([x, y]) => [x + twXY(120.8, 23.5, 1.05)[0] + 0.05, y * 0.6 + twXY(120.8, 23.5, 1.05)[1] + 0.06]), 0.016), paperMat(W, { color: '#6c8a62' })); mtn.position.z = 0.014; mapIn.add(mtn); }
    const pinAt = (lon, lat) => { const [x, y] = twXY(lon, lat, 1.05); return [x + 0.05, y - 0.02]; };
    const [qx, qy] = pinAt(120.08, 23.13), [ax, ay] = pinAt(120.8, 23.5);
    const pin = new THREE.Mesh(new THREE.CircleGeometry(0.028, 16), paperMat(W, { color: '#e2b04a', gold: 1, emit: '#ffb347', emitK: 0.6 })); pin.position.set(qx, qy, 0.03); mapIn.add(pin);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 4, 20), paperMat(W, { color: '#d2302a', trans: 0.2 })); ring.position.set(qx, qy, 0.03); mapIn.add(ring);
    const grey = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), paperMat(W, { color: '#7a7d84' })); grey.position.set(ax, ay, 0.03); mapIn.add(grey);
    const lab = (str, x, y, c, al = 'left') => { const t = ctx.text(str, { size: 52, weight: 700, font: 'serif', color: c, align: al, valign: 'middle', shadow: 0 }); const g = t.in3D(0.0019, { gain: 1 }); g.position.set(x, y, 0.035); mapIn.add(g); return t; };
    const labQ = lab('七股', qx - 0.06, qy, '#8a3a12', 'right'), labA = lab('阿里山', ax + 0.07, ay + 0.02, '#5d6068');
    const mapStick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.8, 5), cane); mapStick.position.set(0, -0.25, -0.02); map.add(mapStick);

    // ---- camera: sun (centre) → ease back & down → per-beat medium shots → tilt down into the water at the end
    const K = {
      sun: { p: [1.5, 3.6, 16] }, est: { p: [2.2, 2.2, 11.8], t: [-0.7, 1.5, -6], fov: 30 },
      b1: { p: [0.6, 1.5, 6.6], t: [0.75, 2.0, 0], fov: 32 }, b2: { p: [-0.5, 1.6, 6.2], t: [0.55, 2.15, 0], fov: 30 },
      map: { p: [0.9, 1.5, 6.7], t: [0.75, 2.0, 0], fov: 30 }, down: { p: [1.2, 1.95, 4.7], t: [1.0, 0.0, 1.35], fov: 32 },
    };
    const P = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), B2 = new THREE.Vector3();
    const go = (key, k) => { if (k <= 0) return; P.lerp(A.set(...key.p), k); T.lerp(B2.set(...key.t), k); };
    let fov = 16;
    const camera = (s) => {
      P.set(...K.sun.p); T.copy(SUN); fov = 16;
      const k0 = s.k(0, 0.1, 5.8, E.io3); go(K.est, k0); fov = lerp(16, 30, s.k(0, 0.0, 5.0, E.io2));
      const k1 = s.k(1, 0, 2.6, E.io3); go(K.b1, k1); fov = lerp(fov, 32, k1);
      const k2 = s.k(2, 0, 2.4, E.io3); go(K.b2, k2); fov = lerp(fov, 30, k2);
      go(K.map, s.k(2, 4.4, 6.6, E.io3));
      const kd = s.k(2, 8.4, 11, E.io2); go(K.down, kd); fov = lerp(fov, 32, kd);
      P.x += Math.sin(s.t * 0.21) * 0.04; P.y += Math.sin(s.t * 0.17) * 0.025;
      cam.position.copy(P); cam.lookAt(T); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    };
    const sh = shell(ctx, st, 'paddy');

    return {
      update(s) {
        camera(s); W.tick(s, cam);
        const TT = sceneT(s);
        sunG.lookAt(cam.position);
        // egrets: feeding (slow pecking bob) → lift off, climb and fly away up-valley
        for (let i = 0; i < NE; i++) { const d = ED[i]; let k = d.fly ? clamp((TT - d.lift) / 7) : 0;
          if (k <= 0) { const pk = Math.max(0, Math.sin(s.t * 0.9 + d.peck)) ** 6; eg.set(i, [d.x, 0.32 * d.s, d.z], { yaw: d.yaw, pitch: -0.5 * pk, s: d.s }); continue; }
          if (k >= 1) { eg.set(i, [0, 0, 0], { s: 0 }); continue; }
          const dist = d.sp * 7 * k * (0.4 + 0.6 * k), dx = Math.cos(d.dir) * dist, dz = Math.sin(d.dir) * dist, y = 0.32 * d.s + Math.pow(k, 0.7) * d.climb * 20;
          const fly = clamp(k * 12); eg.set(i, [d.x + dx, y, d.z + dz], { yaw: -d.dir, pitch: 0.25 * (1 - k), s: d.s, flap: (0.55 + 0.45 * Math.sin(s.t * 7 + d.ph)) * 1.1, fly }); }
        eg.commit();
        // people
        const b2 = s.n > 2 ? s.p[2] : 0, turn = s.k(2, 4.6, 5.0, E.lin) > 0.5;
        garyP.group.visible = s.p[1] <= 0; garyF.group.visible = !garyP.group.visible;
        angC.group.visible = !turn; angF.group.visible = turn;
        const hop = Math.sin(Math.PI * s.k(2, 4.6, 5.2, E.lin)) * 0.06;
        angF.group.position.y = 0.2 + hop; garyF.group.rotation.z = -0.02 * s.k(2, 6.2, 7.2, E.io2);
        [garyP, garyF, angC, angF].forEach((g, i) => { g.group.rotation.z += 0; g.group.position.y = (i === 3 ? 0.2 + hop : 0.2) + Math.sin(s.t * 1.1 + i) * 0.004; });
        // the bird: wakes, sings each chunk (little flap), glows; slumps its head at the end
        const talking = s.p[1] > 0 && TT < DUR[0] + DUR[1] + 4.2;
        const flapK = CHUNKS.reduce((m, c) => Math.max(m, c.b < s.n ? Math.sin(Math.PI * s.k(c.b, c.a, c.a + 0.5, E.lin)) : 0), 0);
        bird.pose(s.t, { flap: flapK * 0.5, glow: lerp(0.5, 1, s.k(1, 0, 0.6)) * (1 - 0.45 * s.k(2, 6.2, 7.4)), fold: 1 - flapK * 0.8, bob: talking ? 1.2 : 0.6 });
        bird.body.rotation.z = 0.08 * flapK - 0.18 * s.k(2, 6.4, 7.4, E.io2);
        // chunks
        const fallK = s.k(2, 8.0, 10.6, E.lin);
        let barW = 0;
        CHUNKS.forEach((c, ci) => {
          const on = c.b < s.n ? 1 : 0;
          const fly = on * s.k(c.b, c.a, c.a + 0.55, E.out3), grow = on * s.k(c.b, c.a + 0.3, c.a + 0.85, E.out3), pick = on * s.k(c.b, c.a + 1.0, c.a + 1.6, E.io3), gone = on * s.k(c.b, c.a + 1.2, c.a + 2.0, E.in2);
          if (grow > 0 && gone < 1) barW = Math.max(barW, 1);
          c.items.forEach((it, j) => {
            const barH = it.pr * BARK * grow, cx = it.x, cy = BASE + barH + 0.14;
            // flight from the beak to the bar top
            let x = lerp(BEAK.x, cx, fly), y = lerp(BEAK.y, cy, fly) + Math.sin(Math.PI * fly) * 0.25, z = lerp(BEAK.z, 0.35, fly), rx = 0, rz = (1 - fly) * (j - 1) * 0.6, sc = fly > 0 ? lerp(0.3, 1, fly) : 0;
            it.bar.visible = grow > 0 && (it.picked ? pick < 1 : gone < 1);
            it.bar.scale.y = Math.max(barH - 0.02, 0.001) * (it.picked ? 1 - pick : 1); it.bar.position.set(cx, BASE + it.bar.scale.y / 2, 0.33);
            if (it.picked) {
              x = lerp(x, c.slot, pick); y = lerp(y, SLY, pick) + Math.sin(Math.PI * pick) * 0.12; rz *= 1 - pick;
              it.mat.uniforms.uEmit.value.copy(V3('#5fb8ff', 0.1 + 0.25 * pick + 0.25 * s.k(2, 3.0, 3.8) * (1 - s.k(2, 5.6, 6.4))));
            } else {
              y -= gone * 0.5; x += gone * (j - 1) * 0.1; rz += gone * (it.fall - 0.5) * 1.2;
              it.mat.uniforms.uOp.value = 1 - gone; it.bm.uniforms.uOp.value = 1 - gone; if (gone >= 1) sc = 0;
              it.t.show(sc > 0 ? 1 - gone : 0, { style: 'fade', by: 'line', stagger: 0 });
            }
            // HERO: the wrong chunk 阿里山 tints red-grey and peels from its top edge
            if (it.picked && c.pick === '阿里山') { const tint = s.k(2, 6.3, 7.1, E.io2), peel = s.k(2, 7.0, 8.2, E.in2);
              it.mat.uniforms.uC.value.copy(V3('#f6eedb').lerp(V3('#b98a82'), tint)); it.mat.uniforms.uC2.value.copy(V3('#efe2c4').lerp(V3('#a88079'), tint));
              if (tint > 0) it.mat.uniforms.uEmit.value.multiplyScalar(1 - tint);
              rx = peel * 1.15; rz += peel * 0.25; y -= peel * 0.12; z += peel * 0.1; }
            // the end: every slip flutters down into the paddy water in front of the levee and floats there
            if (it.picked && fallK > 0) { const f = clamp(fallK * 1.25 - ci * 0.08 - (it.picked ? 0 : 1)); const e = E.in2(f), land = f >= 1 ? 1 : 0;
              const tx = c.slot * 0.7 + 0.45 + ci * 0.12, tz = 1.15 + (ci % 2) * 0.45 + ci * 0.12;
              x = lerp(x, tx, E.io2(f)) + Math.sin(f * 9 + ci) * 0.12 * (1 - land); y = lerp(y, 0.05, e); z = lerp(z, tz, E.io2(f));
              rx = lerp(rx, -Math.PI / 2, E.io2(f)) + Math.sin(f * 11 + ci * 2) * 0.5 * (1 - land); rz = lerp(rz, (ci - 1.5) * 0.35, f) + Math.sin(f * 7 + ci) * 0.4 * (1 - land);
              if (land) { x += Math.sin(s.t * 0.4 + ci) * 0.02; rz += Math.sin(s.t * 0.5 + ci) * 0.03; } }
            it.g.position.set(x, y + 0.125, z); it.g.rotation.set(rx, 0, rz); it.g.scale.setScalar(sc); it.g.visible = sc > 0;
            if (it.picked) it.t.show(sc > 0 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 });
          });
        });
        baseLine.visible = barW > 0; { const c = CHUNKS.find((q) => q.b < s.n && s.k(q.b, q.a + 0.3, q.a + 2.0, E.lin) > 0 && s.k(q.b, q.a + 0.3, q.a + 2.0, E.lin) < 1) || CHUNKS[0]; baseLine.position.set(c.slot, BASE, 0.33); baseLine.scale.x = 2.0; }
        // Angela's map pops up beside her (b2), the 七股 pin pulses
        const mk = s.k(2, 4.8, 5.6, E.outBack), mOut = s.k(2, 8.4, 9.4, E.in2);
        map.visible = mk > 0.001 && mOut < 1; map.position.set(2.98, 0.85 - mOut * 1.2, 0.3); map.rotation.set(0, -0.18, Math.sin(s.t * 0.9) * 0.02 - 0.06 + mOut * 0.4); map.scale.set(Math.max(mk, 0.001) * 1.2, Math.max(mk, 0.001) * 1.2, 1);
        const pul = 1 + 0.35 * Math.max(0, Math.sin(s.t * 4)) * s.k(2, 5.4, 5.8); ring.scale.setScalar(pul);
        labQ.show(mk > 0.5 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 }); labA.show(mk > 0.5 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 });
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
