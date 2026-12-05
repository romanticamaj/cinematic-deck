// S3 一艘紙船 — 嘉義・八掌溪，上午.
// b0 (tilt in from above) looking down through clear layered paper water at river stones; the camera settles on a paper
//    boat moored by the gravel bank — each turn drops a sheet aboard (warm = Gary's, pale blue = the bird's).
// b1 the bird re-reads the whole stack bottom → top: pages lift in order under a blue glow sweep; then the next turn lands.
// b2 HERO turns keep landing, the boat rides low; old sheets fold into a small 「摘要」 packet and four slip overboard and
//    float away downstream — the bird looks round, it can't tell which.
// b3 Gary on the bank writes in his notebook (a file); the old boat drifts off, a new empty boat glides in and the
//    glowing 「筆記」 page is carried aboard first; the camera tilts up the valley to a misty waterfall (next cut: MIST).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { P3 } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge, broadleaf, bambooStalk, backdrop, scatter, magpie, standee, blob, cloudCard, merge, V3 } from './lib/paper.js';
import { NOISE } from '@engine/engine/glsl.js';
import { PAPER_GLSL } from './lib/paper.js';
import { flock, clearWater, sheets, linC, reedGeos, stoneGeo } from './lib/paper-water.js';
import { CAST } from './lib/cast.js';

const S = byId('river');
const DUR = S.beats.map((b) => b.dur);
const sceneT = (s) => { let t = 0; for (let b = 0; b < s.n; b++) t += s.p[b] * DUR[b]; return t; };
const bump = (x) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));

// an origami-style paper boat: flat bottom, out-leaning sides, raised triangular end flaps; gold-foil trim on every panel
function paperBoat(W) {
  const G = new THREE.Group();
  const m = paperMat(W, { color: '#f1e8d4', color2: '#e3d5b6', trans: 0.45, gold: 0.55, mottle: 4 });
  const L = 0.9, bw = 0.27, tw = 0.47, H = 0.34;
  const bot = new THREE.Mesh(card([[-bw, -L * 0.72], [bw, -L * 0.72], [bw, L * 0.72], [-bw, L * 0.72]], 0.01), m); bot.rotation.x = -Math.PI / 2; G.add(bot);
  for (const sx of [-1, 1]) {   // sides (quads from bottom edge to top rim)
    const g = new THREE.BufferGeometry(); const P = [sx * bw, 0, -L * 0.72, sx * bw, 0, L * 0.72, sx * tw, H, L, sx * tw, H, -L];
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m); G.add(mesh);
  }
  for (const sz of [-1, 1]) {   // ends: a trapezoid wall and a raised triangular flap leaning outward
    const end = new THREE.Mesh(card([[-bw, 0], [bw, 0], [tw, H], [-tw, H]], 0.01), m); end.position.z = sz * L * 0.72; end.rotation.x = sz * -0.62; G.add(end);
    const flap = new THREE.Mesh(card([[-tw * 0.85, 0], [tw * 0.85, 0], [0, 0.34]], 0.01), m); flap.position.set(0, H - 0.02, sz * (L - 0.04)); flap.rotation.x = sz * -0.35; G.add(flap);
  }
  // the centre crease line (a thin gold strip) — it's folded from one sheet
  const crease = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, L * 1.4), paperMat(W, { color: '#d9b25a', gold: 1 })); crease.position.y = 0.012; G.add(crease);
  return G;
}

export const river = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 700, look: { exposure: 0.92, bloom: 0.6, threshold: 1.0, knee: 0.6, contrast: 1.1, saturation: 1.06, vignette: 0.4, grain: 0.04, halation: 0.35, warm: 0.04, lift: [0.01, 0.014, 0.02] } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#fff0d6', keyDir: [0.5, 0.78, 0.38], keyI: 2.3, sky: '#a9c7e6', ground: '#6c6250', hemiI: 0.55, fog: '#c3d3d8', density: 0.0085 });
    scene.add(backdrop(W, { top: '#5a8ec8', mid: '#a7c8e0', bottom: '#dfe8e2', horizon: 0.05 }));

    // ---- far: 阿里山 foothills in layered paper, a cliff with a waterfall upstream, mist at its foot
    [['#7d97ad', 220, 22, -150, 5, 1.0], ['#6a8a92', 150, 14, -105, 6, 1.1], ['#56786c', 110, 8, -80, 7, 1.2], ['#4b6a55', 70, 4, -46, 8, 1.3]].forEach(([c, w, h, z, sd, ro]) => {
      const m = new THREE.Mesh(ridge({ w, h, seed: sd + 50, rough: ro, peaks: 1.8 }), paperMat(W, { color: c, color2: c, trans: 0.1, grain: 0.6 })); m.position.set(0, -0.5, z); scene.add(m); });
    const rockM = paperMat(W, { color: '#5d6a5e', color2: '#6f7a68', trans: 0.05, mottle: 2 });
    { const cl = new THREE.Mesh(card([[-30, -1], [-1.8, -1], [-1.6, 6], [-2.2, 11], [-1.4, 13.5], [-3, 15], [-9, 13], [-16, 15.5], [-30, 12]], 0.05), rockM); cl.position.set(0, 0, -71); scene.add(cl);
      const cr = new THREE.Mesh(card([[1.2, -1], [30, -1], [30, 13], [18, 16], [8, 14], [2.6, 15.6], [1.0, 13.4], [1.6, 9], [0.9, 5]], 0.05), rockM); cr.position.set(0, 0, -71); scene.add(cr);
      const back = new THREE.Mesh(card([[-3, -1], [3, -1], [3, 16], [-3, 16]], 0.05), paperMat(W, { color: '#3f4c44' })); back.position.set(0, 0, -72); scene.add(back); }
    // the waterfall: a tall strip of paper with falling cut stripes
    const fallM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...W.U },
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW; out vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; in vec2 vU; out vec4 o; ${NOISE} ${PAPER_GLSL} void main(){ float x=vU.x; float edge=smoothstep(0.,.12,x)*smoothstep(1.,.88,x);
        float n=vnoise(vec2(x*18.,vU.y*3.+uT*1.6)); float st=floor(n*4.)/4.; vec3 alb=mix(vec3(.62,.76,.8),vec3(.97,.98,.96),st);
        vec3 c=paperShade(alb,vec3(0.,0.,1.),vW,.5); if(edge<.3) discard; o=vec4(fogit(c,vW),1.); }` });
    { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 15, 1, 1), fallM); f.position.set(-0.3, 6.6, -70.5); scene.add(f); }
    const mistM = paperMat(W, { color: '#f2f5f3', trans: 0.9, opacity: 0.7, grain: 0.4 });
    [[-0.4, 0, -68, 14, 3.0], [3, 0.5, -60, 18, 2.2], [-6, 0.8, -52, 16, 2.0], [0, 6, -74, 22, 2.6]].forEach(([x, y, z, w, h], i) => { const c = new THREE.Mesh(cloudCard({ w, h, seed: 60 + i }), mistM); c.position.set(x, y, z); scene.add(c); });

    // ---- the river: riverbed of sand + pebbles seen through clear layered water; gravel banks
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(9, 170), paperMat(W, { color: '#9d8f72', color2: '#8a8064', trans: 0, mottle: 1.5 })); bed.rotation.x = -Math.PI / 2; bed.position.set(-0.7, -0.32, -65); scene.add(bed);
    const stM = paperMat(W, { color: '#c9c3b5', color2: '#b3ad9e', trans: 0.05, inst: true, ic: true, mottle: 3 });
    const SC = ['#ffffff', '#c7ccd2', '#d9cdb8', '#9fa6a8', '#e6e1d6', '#b8a68e'];
    scene.add(scatter(stoneGeo(3, 1), stM, 320, (i, R) => ({ p: [-3.6 + R() * 5.8, -0.3, 9 - R() * 40], r: R() * 6.28, s: 0.05 + R() * R() * 0.22, c: SC[i % 6] }), 41));
    scene.add(scatter(stoneGeo(5, 1), stM, 34, (i, R) => { const side = R() > 0.5 ? 1 : -1; return { p: [side > 0 ? 1.4 + R() * 0.8 : -3.4 + R() * 0.9, -0.12, 8 - R() * 36], r: R() * 6.28, s: [0.25 + R() * 0.35, 0.3 + R() * 0.3, 0.22 + R() * 0.3], c: SC[i % 6] }; }, 43));
    const wat = clearWater(W, { size: [7.2, 170], center: [-0.7, -65], color: '#3f8e96', color2: '#e8f7f1', depth: '#21606c', flow: [0, 0.45], alpha: 0.5 }); scene.add(wat);
    const gravel = paperMat(W, { color: '#988c72', color2: '#a89c80', trans: 0, mottle: 1.2 });
    for (const [x, w] of [[8.6, 12.6], [-10.2, 13.6]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 170, 0.16), gravel); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.02, -65); scene.add(b); }
    scene.add(scatter(stoneGeo(7, 1), stM, 260, (i, R) => { const side = R() > 0.45 ? 1 : -1; const x = side > 0 ? 2.4 + R() * 7 : -3.7 - R() * 8; return { p: [x, 0.1, 9 - R() * 45], r: R() * 6.28, s: 0.06 + R() * R() * 0.4, c: SC[(i + 2) % 6] }; }, 47));
    // Gary's boulder
    { const rk = new THREE.Mesh(stoneGeo(11, 1), paperMat(W, { color: '#c4bfb2', color2: '#aaa497', mottle: 2 })); rk.position.set(3.55, 0.12, -0.1); rk.scale.set(0.8, 0.9, 0.6); scene.add(rk); }
    // reeds / 甜根子草 with white plumes along both banks, broadleaf + bamboo behind
    const rg = reedGeos({ h: 1.5, seed: 4 });
    const reedPos = []; { const R = rng(91); for (let i = 0; i < 190; i++) { const side = R() > 0.5 ? 1 : -1; const x = side > 0 ? 2.25 + R() * 2.4 : -3.5 - R() * 2.6, z = 6 - R() * 44; if (side > 0 && z > -1.6 && z < 1.8 && x < 4.4) continue; reedPos.push({ p: [x, 0.08, z], r: R() * 6.28, s: 0.7 + R() * 0.7, c: ['#ffffff', '#dbe4c0', '#c8d0a8'][i % 3] }); } }
    const reedM = paperMat(W, { color: '#4f733a', color2: '#6a8a46', trans: 0.5, sway: 0.7, inst: true, ic: true }), plumeM = paperMat(W, { color: '#f3efe2', color2: '#e3dcc6', trans: 0.9, sway: 0.7, inst: true });
    scene.add(scatter(rg.blades, reedM, reedPos.length, (i) => reedPos[i], 1)); scene.add(scatter(rg.plume, plumeM, reedPos.length, (i) => ({ ...reedPos[i], c: null }), 1));
    const treeM = paperMat(W, { color: '#3f6a3e', color2: '#55804a', trans: 0.35, sway: 0.2, inst: true, ic: true, mottle: 3 });
    scene.add(scatter(broadleaf({ h: 3.4, r: 1.5, seed: 21 }), treeM, 70, (i, R) => { const side = i % 2 ? 1 : -1; return { p: [side * (6 + R() * 12), 0.05, -6 - R() * 40], r: R() * 6.28, s: 0.7 + R() * 0.8, c: ['#ffffff', '#cfe0c0', '#e6efd2'][i % 3] }; }, 23));
    const bamM = paperMat(W, { color: '#5f8a44', color2: '#7a9e52', trans: 0.4, sway: 0.4, inst: true, ic: true, mottle: 4 });
    scene.add(scatter(bambooStalk({ h: 7, r: 0.06, leaves: 8, seed: 5 }), bamM, 40, (i, R) => { const c = i % 4, cx = [-7.5, 7.2, -9, 9.5][c], cz = [-4, -10, -18, -3][c]; return { p: [cx + (R() - 0.5) * 1.6, 0.05, cz + (R() - 0.5) * 1.6], r: [(R() - 0.5) * 0.2, R() * 6, (R() - 0.5) * 0.2], s: [1, 0.7 + R() * 0.5, 1], c: '#ffffff' }; }, 25));

    // ---- life: 小白鷺 wading, one crossing the sky; fish under the water
    const eg = flock(W, 5); scene.add(eg.group);
    const fishGeo = card([[0.12, 0], [0.04, 0.035], [-0.06, 0.03], [-0.1, 0.0], [-0.15, 0.04], [-0.15, -0.04], [-0.1, 0.0], [-0.06, -0.03], [0.04, -0.035]], 0.01);
    const NF = 9, fish = new THREE.InstancedMesh(fishGeo, paperMat(W, { color: '#7f8f74', color2: '#a3ab8c', trans: 0.4, inst: true }), NF); fish.frustumCulled = false; scene.add(fish);
    const FD = []; { const R = rng(5); for (let i = 0; i < NF; i++) FD.push({ x: -2.6 + R() * 3.4, z: -1 - R() * 7, r: 0.3 + R() * 0.6, w: (0.3 + R() * 0.3) * (R() > 0.5 ? 1 : -1), ph: R() * 6.28 }); }

    // ---- people: Gary on the bank (sitting, writing), Angela far up the left bank photographing egrets
    const gary = standee(W, 'gary_sit', { h: 1.42, aspect: CAST.gary_sit }); gary.flip(true); gary.group.position.set(3.05, 0.1, 0.35); gary.group.rotation.y = -0.35; scene.add(gary.group);
    const ang = standee(W, 'angela_camera', { h: 1.62, aspect: CAST.angela_camera }); ang.group.position.set(-4.4, 0.1, -9); ang.group.rotation.y = 0.5; scene.add(ang.group);
    const NOTE = new THREE.Vector3(2.78, 0.83, 0.48);
    const noteGlow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.14), paperMat(W, { color: '#f7ecd2', emit: '#ffb45e', emitK: 0 })); noteGlow.position.copy(NOTE); noteGlow.rotation.set(0.5, -0.35, 0.15); scene.add(noteGlow);

    // ---- the boats, the magpie, the sheets
    const boat1 = paperBoat(W), boat2 = paperBoat(W); scene.add(boat1, boat2);
    const MOOR = new THREE.Vector3(0.55, 0, 0.1);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), paperMat(W, { color: '#a8875a' })); scene.add(rope);
    const bird = magpie(W, { scale: 0.42 }); scene.add(bird.group);
    const NS = 21, SH = sheets(W, NS, { w: 0.44, d: 0.6, ink: '#3b4660' }); scene.add(SH.mesh);
    const SJ = []; { const R = rng(17); for (let i = 0; i < NS; i++) SJ.push({ dx: (R() - 0.5) * 0.05, dz: (R() - 0.5) * 0.06, ry: (R() - 0.5) * 0.22, ph: R() * 6.28 }); }
    const USER = linC('#f6e7c6'), BOT = linC('#d3e4f4'), NOTEC = linC('#fff0cf');
    // drop schedule: [beat, time]  (b0: 6 turns · b1: 2 turns after the re-read · b2: 12 more turns)
    const DROP = []; for (let i = 0; i < 6; i++) DROP.push([0, 0.5 + i * 0.68]); DROP.push([1, 4.3], [1, 5.0]); for (let i = 0; i < 12; i++) DROP.push([2, 0.2 + i * 0.36]);
    const LOST = [1, 4, 6, 9], LOSTSET = new Set(LOST);
    const packet = new THREE.Group(); scene.add(packet);
    { const pm = paperMat(W, { color: '#efe3c6', color2: '#e1d2ae', trans: 0.4, gold: 0.7 }); const pk = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.24), pm); pk.position.y = 0.035; packet.add(pk);
      const flap = new THREE.Mesh(card([[-0.17, 0], [0.17, 0], [0, 0.1]], 0.006), pm); flap.rotation.x = -Math.PI / 2 + 0.15; flap.position.set(0, 0.072, -0.12); packet.add(flap); }
    const pkT = ctx.text('摘要', { size: 56, weight: 700, font: 'serif', color: '#fff0d2', align: 'center', valign: 'middle', shadow: 0 }); { const g = pkT.in3D(0.0032, { gain: 1.3 }); g.position.set(0, 0.62, 0.0); packet.add(g); }
    const qT = ctx.text('？', { size: 96, weight: 700, font: 'serif', color: '#e6edf4', align: 'center', valign: 'middle', shadow: 0 }); const qG = qT.in3D(0.0042, { gain: 1.2 }); scene.add(qG);
    const noteT = ctx.text('筆記', { size: 56, weight: 700, font: 'serif', color: '#8a4a10', align: 'center', valign: 'middle', shadow: 0 }); const noteG = noteT.in3D(0.0026, { gain: 1.3 }); scene.add(noteG);

    // ---- camera: looking down into the water (tilt-in) → settle on the boat → beats → tilt up to the waterfall
    const K = {
      down: { p: [-1.0, 2.5, 4.6], t: [-0.7, -0.3, 2.7] }, set: { p: [-2.4, 1.95, 5.9], t: [0.7, 0.35, -0.3], fov: 30 },
      b1: { p: [-1.35, 1.75, 2.9], t: [0.5, 0.3, -0.05], fov: 30 }, b2: { p: [-2.7, 1.55, 4.8], t: [0.1, 0.4, 0.4], fov: 32 },
      b3: { p: [-0.7, 1.55, 5.6], t: [1.35, 0.6, -0.5], fov: 32 }, up: { p: [-1.4, 1.3, 7.8], t: [-0.3, 5.2, -70], fov: 30 },
    };
    const P = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(); let fov = 30;
    const go = (key, k) => { if (k <= 0) return; P.lerp(A.set(...key.p), k); T.lerp(B.set(...key.t), k); if (key.fov) fov = lerp(fov, key.fov, k); };
    const camera = (s) => {
      P.set(...K.down.p); T.set(...K.down.t); fov = 30;
      go(K.set, s.k(0, 0.1, 3.6, E.io3)); go(K.b1, s.k(1, 0, 2.4, E.io3)); go(K.b2, s.k(2, 0, 2.4, E.io3)); go(K.b3, s.k(3, 0, 1.8, E.io3)); go(K.up, s.k(3, 3.4, 6, E.io3));
      P.x += Math.sin(s.t * 0.19) * 0.03; P.y += Math.sin(s.t * 0.23) * 0.02;
      cam.position.copy(P); cam.lookAt(T); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    };
    const sh = shell(ctx, st, 'river');
    const M = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), SCL = new THREE.Vector3(1, 1, 1), H1 = new THREE.Matrix4(), H2 = new THREE.Matrix4(), RZ = new THREE.Matrix4();
    const C = new THREE.Color();
    const BOW = new THREE.Vector3(), BOW2 = new THREE.Vector3();

    return {
      update(s) {
        camera(s); W.tick(s, cam); const TT = sceneT(s), t = s.t;
        // ---- progress values
        const dropK = DROP.map(([b, a]) => (b < s.n ? s.k(b, a, a + 0.55, E.out3) : 0));
        const comp = s.k(2, 5.0, 6.8, E.io3), lostK = s.k(2, 5.2, 6.6, E.io2), b3k = s.n > 3 ? 1 : 0;
        const away = b3k * s.k(3, 1.2, 3.4, E.in2), arrive = b3k * s.k(3, 0.1, 1.6, E.out3), noteFly = b3k * s.k(3, 1.9, 3.1, E.io3), noteRead = b3k * s.k(3, 3.1, 4.0, E.lin);
        // ---- boat 1: rides lower as the stack grows; rises a little after compaction; drifts downstream in b3
        let onBoard = 0; dropK.forEach((k, i) => { if (i < 12 && comp > 0) onBoard += k * (LOSTSET.has(i) ? 1 - lostK : 1 - comp * 0.85); else onBoard += k; });
        const sink = 0.02 + onBoard * 0.0135, rock = Math.sin(Math.PI * s.k(2, 4.2, 5.4, E.lin)) * 0.06;
        boat1.position.set(MOOR.x - away * 3.2, -sink + Math.sin(t * 1.3) * 0.008, MOOR.z + away * 9);
        boat1.rotation.set(Math.sin(t * 0.9) * 0.012, 0.05 + away * 0.3, Math.sin(t * 1.1) * 0.02 + rock * Math.sin(t * 6)); boat1.updateMatrixWorld();
        boat2.visible = arrive > 0; boat2.position.set(MOOR.x + 0.25, -0.03 + Math.sin(t * 1.2 + 1) * 0.008, MOOR.z - 1.7 - (1 - arrive) * 10); boat2.rotation.set(0, -0.04, Math.sin(t * 1.0) * 0.02); boat2.updateMatrixWorld();
        rope.visible = away < 0.05; { const a = V.set(MOOR.x + 0.45, 0.22 - sink, MOOR.z + 0.2), bnk = new THREE.Vector3(2.35, 0.14, 0.75); rope.position.copy(a).add(bnk).multiplyScalar(0.5); rope.scale.y = a.distanceTo(bnk); rope.lookAt(bnk); rope.rotateX(Math.PI / 2); }
        // ---- sheets
        const sweep = s.k(1, 0.3, 3.9, E.lin) * 6.5 - 0.5;     // b1 re-read: index under the glow
        const sweepAll = s.k(2, 1.2, 3.0, E.lin) * (s.n > 2 ? 1 : 0);
        for (let i = 0; i < 20; i++) {
          const k = dropK[i]; if (k <= 0) { SH.set(i, null); continue; }
          const j = SJ[i], user = i % 2 === 0;
          let level = i; if (comp > 0 && i >= 12) level = lerp(i, i - 12 + 2.0, comp);
          const y0 = 0.03 + level * 0.04, fallY = (1 - k) * 0.95;
          V.set(j.dx + (1 - k) * (user ? 0.5 : 0), y0 + fallY, 0.05 + j.dz + (1 - k) * (user ? 0 : -0.55));
          let lift = 0; if (s.n > 1 && i < 6) lift = bump(clamp((sweep - i + 0.6) / 1.2));
          Q.setFromEuler(EU.set((1 - k) * Math.sin(j.ph + t * 4) * 0.6, j.ry + (1 - k) * 1.2, (1 - k) * Math.cos(j.ph + t * 3) * 0.4));
          M.compose(V, Q, SCL);
          if (lift > 0) { H1.makeTranslation(-0.22, 0, 0); RZ.makeRotationZ(lift * 1.4); H2.makeTranslation(0.22, 0.02 * lift, 0); M.multiply(H2).multiply(RZ).multiply(H1); }
          // compaction: the oldest sheets shrink and fold into the packet at the stern
          if (i < 12 && comp > 0 && !LOSTSET.has(i)) { const c = comp; V.set(lerp(j.dx, 0, c), lerp(y0, 0.06, c), lerp(0.05, 0.42, c)); const sc = lerp(1, 0.25, c); Q.setFromEuler(EU.set(0, j.ry * (1 - c), c * (i % 3 - 1) * 0.5)); M.compose(V, Q, SCL.set(sc, 1, sc)); SCL.set(1, 1, 1); if (c >= 1) { SH.set(i, null); continue; } }
          L.multiplyMatrices(boat1.matrixWorld, M);
          // lost overboard: leave the boat, flutter to the water, float downstream (world space)
          if (LOSTSET.has(i) && lostK > 0) { const li = LOST.indexOf(i); const st0 = new THREE.Vector3().setFromMatrixPosition(L);
            const land = new THREE.Vector3(MOOR.x - 1.0 - li * 0.32, 0.015, MOOR.z + 0.2 + li * 0.35); const f = lostK, e = E.io2(f);
            const drift = Math.max(0, TT - (DUR[0] + DUR[1] + 6.6)) * 0.42;
            V.set(lerp(st0.x, land.x, e) - drift * 0.12, lerp(st0.y, land.y, e) + bump(f) * 0.35, lerp(st0.z, land.z, e) + drift);
            Q.setFromEuler(EU.set(Math.sin(f * 9 + li) * 0.6 * (1 - f), li * 0.9 + f * 1.5 + drift * 0.2, Math.cos(f * 7 + li) * 0.5 * (1 - f))); L.compose(V, Q, SCL);
            if (V.z > 9) { SH.set(i, null); continue; } }
          // tint + glow: warm = Gary, pale blue = the bird; blue sweep on re-read
          C.copy(user ? USER : BOT); if (LOSTSET.has(i) && lostK > 0) C.lerp(linC('#c4c7cc'), lostK * 0.7);
          let g = 0; if (s.n > 1 && i < 6) g = Math.exp(-((sweep - i) ** 2) * 2.5); if (s.n > 2 && i < 20) g = Math.max(g, Math.exp(-((sweepAll * 20 - i) ** 2) * 0.6) * (1 - comp));
          if (b3k) g *= 1 - away;
          SH.set(i, L, C, g > 0.01 ? [0.25 * g, 0.75 * g, 1.6 * g] : null);
        }
        // the note page: from Gary's notebook to the new boat, carried aboard first (warm, glowing)
        const noteGl = b3k * s.k(3, 0.4, 1.2);
        noteGlow.material.uniforms.uEmit.value.copy(V3('#ffb45e', 1.2 * noteGl * (1 - noteFly)));
        if (noteFly > 0) { const to = new THREE.Vector3(0, 0.04, 0.05).applyMatrix4(boat2.matrixWorld); V.lerpVectors(NOTE, to, noteFly); V.y += bump(noteFly) * 0.7;
          Q.setFromEuler(EU.set(Math.sin(noteFly * 8) * 0.4 * (1 - noteFly), 0.6 * (1 - noteFly), Math.cos(noteFly * 6) * 0.4 * (1 - noteFly))); SCL.setScalar(lerp(0.45, 1, noteFly)); M.compose(V, Q, SCL); SCL.set(1, 1, 1);
          const rd = Math.exp(-((noteRead * 2 - 1) ** 2) * 3) * (noteRead > 0 ? 1 : 0);
          SH.set(20, M, NOTEC, [2.4 * (1 - rd) + 0.4 * rd, 1.3 * (1 - rd) + 1.1 * rd, 0.45 * (1 - rd) + 2.2 * rd]);
          noteG.position.set(V.x, V.y + 0.22, V.z + 0.05); noteT.show(1, { style: 'fade', by: 'line', stagger: 0 });
        } else { SH.set(20, null); noteT.show(0); }
        SH.commit();
        // packet (摘要) at the stern of boat 1
        packet.visible = comp > 0.6; packet.position.set(0, 0.03, 0.42).applyMatrix4(boat1.matrixWorld); packet.rotation.copy(boat1.rotation); packet.scale.setScalar(E.outBack(clamp((comp - 0.6) / 0.4)));
        pkT.show(comp > 0.8 && away < 0.4 ? 1 : 0, { style: 'fade', by: 'line', stagger: 0 });
        // ---- the bird: on boat 1's bow facing the stack; glows; reads; looks over the side; hops to the new boat
        BOW.set(0, 0.36, -0.62).applyMatrix4(boat1.matrixWorld); BOW2.set(0, 0.33, -0.62).applyMatrix4(boat2.matrixWorld);
        const hop = b3k * s.k(3, 1.3, 2.0, E.io2);
        V.lerpVectors(BOW, BOW2, hop); V.y += bump(hop) * 0.5; bird.group.position.copy(V);
        const look = s.k(2, 6.0, 6.8, E.io2) * (1 - s.k(2, 9.4, 10.4, E.io2));
        bird.group.rotation.set(0, -Math.PI / 2 + look * 1.6 * Math.sin(t * 0.8 + 0.4) * 0.6 + look * 0.9, 0);
        const reading = s.n > 1 ? Math.max(s.k(1, 0.2, 0.6) * (1 - s.k(1, 4.0, 4.4)), sweepAll * (1 - sweepAll) * 4) : 0;
        bird.pose(t, { flap: bump(hop) * 0.8 + bump(s.k(0, 0.2, 0.9, E.lin)) * 0.3, glow: lerp(0.55, 1, Math.max(reading, noteRead > 0 && noteRead < 1 ? 1 : 0)), fold: 1 - bump(hop) });
        bird.body.rotation.z = -0.25 * reading - 0.2 * look;
        qG.position.set(V.x - 0.1, V.y + 0.55, V.z + 0.1); qT.show(look > 0.5 ? (look - 0.5) * 2 : 0, { style: 'fade', by: 'line', stagger: 0 });
        // ---- Gary writes (pen bob); egrets wade; one crosses; fish swim
        gary.group.position.y = 0.1 + (b3k ? Math.abs(Math.sin(t * 5)) * 0.006 * (1 - noteFly) : Math.sin(t * 1.1) * 0.003);
        eg.set(0, [-2.9, 0.06, -4.5], { yaw: 0.6 + Math.sin(t * 0.3) * 0.2, pitch: -0.5 * Math.max(0, Math.sin(t * 0.8)) ** 8 });
        eg.set(1, [-3.2, 0.06, -7.5], { yaw: 2.4, s: 0.95 });
        eg.set(2, [1.6, 0.06, -9], { yaw: 3.6, pitch: -0.4 * Math.max(0, Math.sin(t * 0.7 + 2)) ** 8 });
        { const f = clamp((TT - 5.6) / 7); eg.set(3, [lerp(-10, 12, f), 3.2 + f * 1.5, -14 + f * 2], { yaw: -0.1, s: f > 0 && f < 1 ? 1 : 0, flap: (0.6 + 0.4 * Math.sin(t * 7)) * 1.1, fly: 1 }); }
        eg.set(4, [-3.0, 0.06, -12], { yaw: 1.2, s: 0.9 });
        eg.commit();
        for (let i = 0; i < NF; i++) { const d = FD[i], a = d.ph + t * d.w; V.set(d.x + Math.cos(a) * d.r, -0.2, d.z + Math.sin(a) * d.r); Q.setFromEuler(EU.set(0, -a - Math.sign(d.w) * Math.PI / 2, 0)); M.compose(V, Q, SCL); fish.setMatrixAt(i, M); }
        fish.instanceMatrix.needsUpdate = true;
        ang.group.position.y = 0.1 + Math.sin(t * 0.9) * 0.004;
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
