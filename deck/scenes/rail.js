// S5 接頭 — 嘉義・阿里山林鐵，午後. Enters by a paper WIPE (left → right, continuing the hand-car's roll), leaves by a DIP.
// b0 Close on the hand-car rolling in from the left: it stops dead at the end of its rails — the 信箱 station's track is a
//    different gauge. Pull back: 信箱 / 雲端硬碟 / 行事曆 each have their own gauge and their own connector-plate shape.
// b1 A standard gauge is laid end to end (gold sleepers, tag 「MCP 共同規格」); the odd tracks sink away; the same car runs
//    through every station.
// b2 HERO A ready-made line drops in whole, red 林鐵 train and all (tag 「Connector」). Gary flips the switch; the train runs —
//    and halts at a join that isn't seated (red lamp). Gary (not the bird) walks over and seats the join; the lamp goes
//    warm; the train runs on into the tunnel and the frame goes dark (the next cut dips to black).
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge, conifer, broadleaf, cloudCard, backdrop, scatter, magpie, standee, blob, V3 } from './lib/paper.js';
import { CAST } from './lib/cast.js';
import { trackGeo, handcar, tag, paperBox, RAIL_TOP, ballastMat, railProfile, fernGeo } from './lib/paper-alishan.js';
import { station, trainCar, kit, switchStand, signalPost, fence, mossRockGeo, alishanMats } from './lib/props-alishan.js';

const S = byId('rail');
const G = 0.45;                 // the standard gauge (the hand-car's, ×1.4 of the forest car)
const MZ = 0.6, CZ = 2.7;       // main line z, connector line z
const STN = [['信箱', -3.6, 0.2, 'square', '#5d7fa8'], ['雲端硬碟', 0.6, 0.98, 'circle', '#4f9a74'], ['行事曆', 4.8, 0, 'tri', '#9a62a8']];
// each station's build: wall stain, width, small extras (seeded, see props-alishan.js STATION)
const STB = [{ wall: '#6e2a22', wall2: '#7c3326', w: 2.1, seed: 3 }, { wall: '#5b3a26', wall2: '#6a4630', w: 2.3, seed: 5, ticket: true, bench: false }, { wall: '#7a3324', wall2: '#86402a', w: 2.0, seed: 8, chimney: true }];
const JOIN = [4.7, 5.7];        // the connector-line join that isn't seated
const PORTAL = 8.8;

export const rail = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const LOOK = { exposure: 1.0, bloom: 0.55, threshold: 0.95, knee: 0.6, contrast: 1.08, saturation: 1.06, vignette: 0.42, grain: 0.04, halation: 0.45, warm: 0.1, lift: [0.012, 0.01, 0.014] };
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 900, look: { ...LOOK } });
    const { scene, cam } = st;
    const W = paperWorld(scene, { key: '#ffe2b4', keyDir: [0.55, 0.62, 0.48], keyI: 2.1, sky: '#bcd4ee', ground: '#5a5038', hemiI: 0.55, fog: '#dfe6e8', density: 0.011,
      lamp: '#ff3a2a', lampI: 0, lampR: 0.7, lampP: [5.2, 0.8, 3.3] });
    scene.add(backdrop(W, { top: '#6f9ad0', mid: '#cddfeb', bottom: '#f4e7cf', horizon: 0.08, sun: true, sunDir: [0.62, 0.2, -1], sunSize: 0.03, sunColor: '#fff0d0', sunK: 2.4 }));

    // ---- sea of clouds below the terrace, with far ridges standing out of it
    [['#7f93b4', 180, 22, -150, 2, -6], ['#93a6c2', 140, 15, -95, 4, -5], ['#a8b8cc', 110, 9, -60, 6, -4]].forEach(([c, w, h, z, sd, y]) => { const m = new THREE.Mesh(ridge({ w, h, seed: sd, rough: 0.7, peaks: 2.2 }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.5 })); m.position.set(10, y, z); scene.add(m); });
    const cloudM = paperMat(W, { color: '#ffffff', color2: '#eef1f4', trans: 0.7, inst: true, ic: true, mottle: 2 });
    scene.add(scatter(cloudCard({ w: 9, h: 2.2, seed: 5 }), cloudM, 70, (i, R) => { const z = -9 - Math.pow(R(), 0.7) * 70; return { p: [-50 + R() * 110, -2.6 + R() * 1.4 + (z < -40 ? -1 : 0), z], r: [-0.1, (R() - 0.5) * 0.4, 0], s: [1 + R() * 2.2, 0.7 + R() * 0.8, 1], c: ['#ffffff', '#f1f3f6', '#fff4e8'][i % 3] }; }, 41));
    { const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), paperMat(W, { color: '#eef2f5', color2: '#dfe6ee', trans: 0, mottle: 0.08 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -2.4, -160); scene.add(sea); }

    // ---- the terrace (a cut-paper mountain shelf) — moss on top, a paper cliff face at the back edge
    const top = paperBox(paperMat(W, { color: '#6f8a44', color2: '#89a052', trans: 0, mottle: 0.35 }), 34, 1.6, 13, { faces: 'pypznz' }); top.position.set(0, -0.8, 1.6); scene.add(top);
    { const cliff = new THREE.Mesh(ridge({ w: 34, h: 0.6, seed: 12, rough: 1.4, peaks: 4, below: 4 }), paperMat(W, { color: '#6b5a44', color2: '#7d6a50', trans: 0 })); cliff.position.set(0, -0.62, -4.95); scene.add(cliff); }
    // gravel bed under the main line and the connector line
    const balM = ballastMat(W);
    { const t = trackGeo([[-20, MZ], [PORTAL + 0.2, MZ]], { gauge: G, ballast: 0.3, every: 99 }); scene.add(new THREE.Mesh(t.ballast, balM)); }

    // ---- trees: 山櫻 (pink), 楓 (red), 紅檜/柳杉 conifers; falling petals
    const blM = paperMat(W, { color: '#ffffff', color2: '#f2eee8', trans: 0.55, sway: 0.3, inst: true, ic: true, mottle: 3 });
    const treeSpots = [[-11, -3.6], [-9.2, -3.9], [-6.8, -3.3], [-1.6, -3.6], [2.6, -3.8], [7.2, -3.2], [-12.5, 4.5], [-13, -0.5], [11.5, -3.6], [-8.6, 5.2], [-5.6, -3.9]];
    scene.add(scatter(broadleaf({ h: 2.8, r: 1.2, seed: 3 }), blM, treeSpots.length, (i, R) => ({ p: [treeSpots[i][0], 0, treeSpots[i][1]], r: R() * 6, s: 0.8 + R() * 0.5, c: i % 3 === 1 ? '#d8442c' : i % 3 === 2 ? '#e7a0b2' : '#f3b9c8' }), 43));
    const conM = paperMat(W, { color: '#2e5233', color2: '#41693d', trans: 0.25, sway: 0.2, inst: true, ic: true, mottle: 3 });
    scene.add(scatter(conifer({ h: 4.2, r: 1.0, tiers: 6, seed: 7 }), conM, 46, (i, R) => { const a = i < 26; const x = a ? -16 + R() * 12 : 9 + R() * 8, z = a ? -4.6 + R() * 2.2 : -4 + R() * 12; return { p: [x, a ? 0 : (x > PORTAL + 0.5 ? 3.2 : 0), z], r: R() * 6, s: 0.6 + R() * 0.8, c: R() > 0.5 ? '#ffffff' : '#c3d6b0' }; }, 45));
    const petals = makeParticles({ count: 180, box: [26, 6, 12], center: [0, 2.5, 0], size: [0.03, 0.06], color: '#ffc6d4', color2: '#fff0f2', intensity: 1.3, seed: 12, drift: [0.25, -0.35, 0.05], twinkle: 0.4 }); scene.add(petals.mesh);

    // ---- the mountain the line tunnels into (right), with an arched stone portal and a black bore
    const rock = paperMat(W, { color: '#6b7457', color2: '#7f8763', trans: 0, mottle: 1.2 });
    { const bx = (x0, x1, y0, y1, z0, z1) => { const g = paperBox(rock, x1 - x0, y1 - y0, z1 - z0); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(g); };
      bx(PORTAL, 26, 1.75, 3.2, -6, 9); bx(PORTAL, 26, -0.1, 1.75, -6, CZ - 0.75); bx(PORTAL, 26, -0.1, 1.75, CZ + 0.75, 9);
      const hill = new THREE.Mesh(ridge({ w: 22, h: 4, seed: 19, rough: 1, below: 0.2 }), rock); hill.rotation.y = Math.PI / 2; hill.position.set(PORTAL + 1.5, 3.0, 1.5); scene.add(hill);
      const sh = new THREE.Shape([[-1.25, 0], [1.25, 0], [1.25, 2.3], [-1.25, 2.3]].map(([x, y]) => new THREE.Vector2(x, y)));
      const hole = new THREE.Path(); hole.moveTo(-0.72, 0); hole.lineTo(0.72, 0); hole.lineTo(0.72, 1.15); hole.absarc(0, 1.15, 0.72, 0, Math.PI, false); hole.lineTo(-0.72, 0); sh.holes.push(hole);
      const portal = new THREE.Mesh(card(sh, 0.18), paperMat(W, { color: '#9b9484', color2: '#b0a894', trans: 0, mottle: 5, gold: 0.3 })); portal.rotation.y = -Math.PI / 2; portal.position.set(PORTAL - 0.05, 0, CZ); scene.add(portal);
      const bore = new THREE.Mesh(new THREE.BoxGeometry(30, 2.0, 1.5), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, fog: false })); bore.position.set(PORTAL + 15, 0.95, CZ); scene.add(bore);
      const mouth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ color: 0x020203, fog: false })); mouth.rotation.y = -Math.PI / 2; mouth.position.set(PORTAL + 3.5, 0.95, CZ); scene.add(mouth); }

    // ---- materials for track
    const AM = alishanMats(W);
    const railM = paperMat(W, { color: '#3a3330', color2: '#4a403a', trans: 0.05, solid: true });
    const slpM = paperMat(W, { color: '#7e5a3a', color2: '#9a7048', trans: 0.08, mottle: 5, grain: 1.6, solid: true });
    const goldM = paperMat(W, { color: '#e2b04a', trans: 0, gold: 1 });
    const addTrack = (pts, o, parent = scene) => { const t = trackGeo(pts, { ballast: 0, ...o }); const a = new THREE.Mesh(t.rails, railM), b = new THREE.Mesh(t.sleepers, slpM); parent.add(a, b); if (t.ballast) parent.add(new THREE.Mesh(t.ballast, balM)); return [a, b]; };
    // plates: the connector shape at each end of a station's track
    const shapeGeo = (k, s = 0.17) => { if (k === 'circle') { const sh = new THREE.Shape(); sh.absarc(0, 0, s, 0, Math.PI * 2, false); return card(sh, 0.03); } if (k === 'tri') return card([[-s * 1.1, -s * 0.8], [s * 1.1, -s * 0.8], [0, s * 1.1]], 0.03); if (k === 'hex') return card([...Array(6)].map((_, i) => [Math.cos(i * Math.PI / 3) * s, Math.sin(i * Math.PI / 3) * s]), 0.03); return card([[-s, -s], [s, -s], [s, s], [-s, s]], 0.03); };
    const plate = (k, x, mat, parent = scene) => { const g = new THREE.Group(); g.position.set(x, 0, MZ); parent.add(g); const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), slpM); post.position.y = 0.21; g.add(post); const p = new THREE.Mesh(shapeGeo(k), mat); p.rotation.y = Math.PI / 2; p.position.y = 0.5; g.add(p); return g; };

    // ---- the hand-car's own short track + its gold standard plate
    addTrack([[-14, MZ], [-5.6, MZ]], { gauge: G, every: 0.2 }); plate('hex', -5.55, goldM);
    // ---- stations, each with its own odd track (b0) that sinks away in b1
    const odd = [], newPlates = [];
    STN.forEach(([name, x, g, shp, col], i) => {
      const oM = paperMat(W, { color: col, trans: 0.15, mottle: 3, solid: true });
      const sta = station(W, { ...STB[i], accent: col }); const hut = sta.group; hut.position.set(x, 0, -1.9); scene.add(hut);
      const sign = tag(ctx, W, name, { size: 64, scale: 0.0037, h: 0.33, color: '#f6ecd4', ink: '#3a2614', gold: 1, trans: 0.3 }); sign.group.position.set(sta.sign.x, sta.sign.y, sta.sign.z); hut.add(sign.group); hut.userData.sign = sign;
      // its own track along the main line: different gauge each
      const seg = new THREE.Group(); scene.add(seg); const x0 = x - 1.6, x1 = x + 1.6;
      const tt = g > 0 ? trackGeo([[x0, MZ], [x1, MZ]], { gauge: g, every: 0.2, over: g < 0.3 ? 0.07 : 0.1, ballast: 0, seed: 11 + i }) : trackGeo([[x0, MZ], [x1, MZ]], { gauge: 0, every: 0.24, railW: 0.08, railH: 0.07, over: 0.16, ballast: 0 });
      seg.add(new THREE.Mesh(tt.rails, railM), new THREE.Mesh(tt.sleepers, oM));
      for (const px of [x0 + 0.03, x1 - 0.03]) plate(shp, px, oM, seg);
      odd.push({ seg, x0, x1, hut });
      const np = new THREE.Group(); scene.add(np); for (const px of [x0 + 0.03, x1 - 0.03]) plate('hex', px, goldM, np); newPlates.push({ g: np, x: x0 });
    });

    // ---- MCP standard track: laid piece by piece in b1 (instanced), gold-trimmed sleepers
    const MX0 = -5.6, MX1 = 9.2, NP = Math.round((MX1 - MX0) / 0.25);
    const mRailM = paperMat(W, { color: '#3a3330', color2: '#4a403a', trans: 0.05, inst: true, solid: true });
    const mSlpM = paperMat(W, { color: '#c89a4a', color2: '#e0b45a', trans: 0.1, gold: 0.7, inst: true, solid: true });
    const mRails = new THREE.InstancedMesh(railProfile(0.262), mRailM, NP * 2); mRails.frustumCulled = false; scene.add(mRails);
    const mSlps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.022, G + 0.22), mSlpM, NP); mSlps.frustumCulled = false; scene.add(mSlps);
    const mcpTag = tag(ctx, W, 'MCP 共同規格', { size: 64, scale: 0.0034, h: 0.3, color: '#fbefd2', ink: '#5a3410', gold: 1, trans: 0.4 }); scene.add(mcpTag.group);
    const mcpPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.3, 6), slpM); scene.add(mcpPost);

    // ---- Connector line: a ready-made line with its train, dropped in whole (b2)
    const con = new THREE.Group(); scene.add(con);
    addTrack([[-16, CZ], [JOIN[0], CZ]], { gauge: G, every: 0.2, ballast: 0.3 }, con); addTrack([[JOIN[1], CZ], [PORTAL + 14, CZ]], { gauge: G, every: 0.2, ballast: 0.3 }, con);
    const join = new THREE.Group(); con.add(join); { const t = trackGeo([[JOIN[0] - 0.5, 0], [JOIN[1] - 0.5 - 0.02, 0]], { gauge: G, every: 0.2 }); join.add(new THREE.Mesh(t.rails, railM), new THREE.Mesh(t.sleepers, slpM));
      for (const dx of [-0.5, 0.48]) for (const zs of [-1, 1]) { const pl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.05), goldM); pl.position.set(dx, RAIL_TOP - 0.01, zs * G / 2); join.add(pl); } }
    const conTag = tag(ctx, W, 'Connector', { size: 64, scale: 0.0036, h: 0.3, color: '#fbefd2', ink: '#5a3410', gold: 1, trans: 0.4, font: 'sans' }); conTag.group.position.set(0.9, 1.45, CZ - 0.55); con.add(conTag.group);
    { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.3, 6), slpM); p.position.set(1.5, 0.65, CZ - 0.58); con.add(p); }
    // the 林鐵 train: red diesel with cream stripes + two coaches
    const train = new THREE.Group(); train.position.z = CZ; con.add(train);
    { const K = kit(); trainCar(W, K, { x0: 0, L: 1.5, loco: true, G }); trainCar(W, K, { x0: -1.6, L: 1.7, G }); trainCar(W, K, { x0: -3.4, L: 1.7, G }); K.build(train); }
    // switch lever + the join's lamp
    const sw = switchStand(W); sw.group.position.set(2.75, 0, 1.95); scene.add(sw.group); const handle = sw.handle;
    const lampMat = new THREE.MeshBasicMaterial({ color: V3('#ff3020', 4) }); const lampB = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampMat);
    const lampG = signalPost(W, lampB, { h: 0.68 }); lampG.position.set(5.25, 0, CZ + 0.62); scene.add(lampG);

    // ---- environment: a split-rail fence along the back, mossy rocks, fern tufts at the station corners
    scene.add(fence(W, [[-14, -4.3], [-6.2, -4.4], [-1.0, -4.25], [3.4, -4.4], [8.6, -4.3]]));
    { const rockM = AM.grey, mossM = AM.moss, rocks = [[-6.0, -1.4, 0.35], [-1.6, -0.9, 0.28], [2.9, -1.2, 0.32], [7.0, -1.0, 0.4], [-9.6, 1.6, 0.4], [7.6, -0.2, 0.3]];
      rocks.forEach(([x, z, r], i) => { const g = mossRockGeo({ r, seed: i + 2 }); const m = new THREE.Group(); m.add(new THREE.Mesh(g.rock, rockM), new THREE.Mesh(g.moss, mossM)); m.position.set(x, 0, z); m.rotation.y = i * 1.3; scene.add(m); });
      const fM = paperMat(W, { color: '#4f8a2c', color2: '#7fae3e', trans: 0.6, sway: 0.6, inst: true, ic: true, mottle: 4, solid: true });
      const spots = [[-5.9, -1.0], [-1.3, -1.2], [-1.9, -0.7], [3.1, -0.8], [6.8, -0.7], [7.3, -1.3], [-9.2, -1.2], [-8.4, 1.9], [8.6, 3.6], [8.1, 1.6], [-11.5, -2.0], [-0.9, -3.3], [3.2, -3.2], [-6.5, -3.0]];
      scene.add(scatter(fernGeo({ n: 9, L: 0.45, seed: 13 }), fM, spots.length * 2, (i, R) => { const [x, z] = spots[i >> 1]; return { p: [x + (R() - 0.5) * 0.5, 0, z + (R() - 0.5) * 0.4], r: [0, R() * 6.28, 0], s: 0.6 + R() * 0.5, c: ['#ffffff', '#d6e8b8', '#b8cf98'][i % 3] }; }, 51)); }

    // ---- characters
    const garyF = standee(W, 'gary_front', { h: 1.7, aspect: CAST.gary_front }); scene.add(garyF.group);
    const garyP = standee(W, 'gary_point', { h: 1.7, aspect: CAST.gary_point }); scene.add(garyP.group);
    const garyS = standee(W, 'gary_side', { h: 1.7, aspect: CAST.gary_side }); scene.add(garyS.group);
    const hc = handcar(W, { gauge: 0.32 }); hc.group.scale.setScalar(1.4); scene.add(hc.group); const hcSh = blob(0.55, 0.35); scene.add(hcSh);
    const bird = magpie(W, { scale: 0.45 });  scene.add(bird.group);

    // ---- camera
    const B0W = { p: new THREE.Vector3(0.9, 4.3, 14.2), t: new THREE.Vector3(0.7, 0.3, -0.5) };
    const TUN1 = { p: new THREE.Vector3(4.6, 1.5, 7.4), t: new THREE.Vector3(PORTAL, 0.9, CZ) }, TUN2 = { p: new THREE.Vector3(PORTAL - 0.9, 1.0, CZ + 0.45), t: new THREE.Vector3(PORTAL + 6, 0.95, CZ) };
    const cut = rig(cam, [
      { p: [-5.8, 2.5, 3.9], t: [-5.6, 0.15, 0.45], fov: 30 },
      { p: [1.1, 4.6, 13.6], t: [0.8, 0.3, -0.3], fov: 30 },
      { p: [1.9, 2.0, 10.6], t: [2.6, 0.35, 2.2], fov: 28 },
    ], { drift: (s, P, T) => {
      const pb = s.k(0, 3.0, 6.0, E.io2) * (1 - s.k(1, 0, 0.1)); if (s.p[1] <= 0) { P.lerp(B0W.p, pb); T.lerp(B0W.t, pb); }
      const t1 = s.k(2, 7.9, 9.4, E.io2), t2 = s.k(2, 9.4, 11.0, E.io2); if (t1 > 0) { P.lerp(TUN1.p, t1); T.lerp(TUN1.t, t1); } if (t2 > 0) { P.lerp(TUN2.p, t2); T.lerp(TUN2.t, t2); }
      P.x += Math.sin(s.t * 0.1) * 0.08 * (1 - t1); P.y += Math.sin(s.t * 0.14) * 0.04 * (1 - t1); } });
    const sh = shell(ctx, st, 'rail');
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PP = new THREE.Vector3(), V = new THREE.Vector3(), OT = new THREE.Vector3();
    const arc = (a, b, k, h, out) => out.lerpVectors(a, b, k).setY(lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * h);

    return {
      update(s) {
        cut(s); W.tick(s, cam); petals.U.uT.value = s.t;
        // ---- b1: lay the standard gauge from the car's track to the tunnel
        const lay = s.k(1, 0.3, 2.8, E.lin), front = lerp(MX0 - 0.6, MX1 + 0.6, lay);
        for (let i = 0; i < NP; i++) { const x = MX0 + (i + 0.5) * 0.25, a = clamp((front - x) / 0.7), e = E.out3(a);
          SC.setScalar(a > 0 ? 1 : 0); PP.set(x, (1 - e) * 0.6, MZ); Q.identity();
          M4.compose(PP.set(x, 0.011 + (1 - e) * 0.6, MZ), Q, SC); mSlps.setMatrixAt(i, M4);
          for (const zs of [0, 1]) { M4.compose(PP.set(x, 0.022 + 0.017 + (1 - e) * 0.6, MZ + (zs ? 1 : -1) * G / 2), Q, SC); mRails.setMatrixAt(i * 2 + zs, M4); } }
        mRails.instanceMatrix.needsUpdate = true; mSlps.instanceMatrix.needsUpdate = true;
        odd.forEach((o) => { const a = clamp((front - o.x0) / 1.2); o.seg.position.y = -0.7 * E.in2(a); o.seg.visible = a < 1; });
        newPlates.forEach((n) => { const a = E.outBack(clamp((front - n.x - 1.0) / 0.8)); n.g.scale.setScalar(Math.max(a, 0.001)); n.g.visible = a > 0.01; });
        const mt = E.outBack(s.k(1, 0.6, 1.3)) * (1 - s.k(2, 0, 0.5)); mcpTag.group.position.set(-1.5, 1.3 - (1 - clamp(mt)) * 0.3, MZ + 0.75); mcpTag.group.scale.setScalar(Math.max(0.001, mt)); mcpTag.show(clamp(mt));
        mcpPost.position.set(-1.5, 0.6, MZ + 0.7); mcpPost.visible = mt > 0.01;
        odd.forEach((o) => o.hut.userData.sign.show(1));

        // ---- the hand-car (b0 rolls in, stops dead at the gauge break; b1 runs the whole line)
        const r0 = s.k(0, 0.2, 2.0, E.out2), bump = s.k(0, 2.0, 2.6, E.lin);
        let x = lerp(-7.4, -6.05, r0) - Math.sin(Math.PI * bump) * 0.18 * (1 - bump * 0.5);
        const run = s.k(1, 2.9, 6.0, E.lin); const k = run + Math.sin(run * Math.PI * 2 * 3) * 0.025 * Math.sin(run * Math.PI);
        if (run > 0) x = lerp(-6.05, 6.8, E.io2(clamp(k)));
        hc.group.position.set(x, 0, MZ); hc.roll(x / 1.4, run > 0 && run < 1 ? 1 : r0 < 1 ? 1 : 0.1); hc.group.rotation.z = -Math.sin(Math.PI * bump) * 0.07;
        hcSh.position.set(x, 0.06, MZ);
        // ---- the bird: rides the hand-car, then hops to the train roof in b2
        hc.group.updateMatrixWorld(true); const onCar = V.copy(hc.perch).setY(hc.perch.y + 0.345 * 0.45 / 1.4).applyMatrix4(hc.group.matrixWorld);
        const hop = s.k(2, 1.6, 3.0, E.io2);
        con.updateMatrixWorld(true); const onTrain = OT.set(-0.55, RAIL_TOP + 0.2 + 0.68 + 0.17, 0).applyMatrix4(train.matrixWorld);
        if (hop >= 1) bird.group.position.copy(onTrain); else if (hop > 0) arc(onCar, onTrain, hop, 1.4, bird.group.position); else bird.group.position.copy(onCar);
        const startle = Math.sin(Math.PI * s.k(0, 2.0, 2.9)) ;
        bird.group.position.y += startle * 0.15;
        bird.group.rotation.y = hop > 0 && hop < 1 ? 0.6 : lerp(-0.35, 0.1, s.k(1, 2.9, 3.5)) - s.k(2, 6.0, 6.6) * (1 - s.k(2, 7.8, 8.4)) * 0.9;
        bird.pose(s.t, { flap: Math.max(startle * 0.9, Math.sin(Math.PI * hop) * 1.0), fold: 1 - Math.max(startle, Math.sin(Math.PI * hop)), glow: 0.75 + 0.25 * s.k(1, 5.6, 6.0), bob: 1 });

        // ---- b2: connector line drops in whole; Gary flips the switch; the train runs, halts at the join; Gary seats it
        const drop = s.k(2, 0.2, 1.4, E.out3); con.position.y = (1 - drop) * 3.2; con.visible = s.p[2] > 0; conTag.show(drop);
        const flip = s.k(2, 1.9, 2.4, E.outBack); handle.rotation.z = lerp(0.5, -0.5, flip); sw.disc.rotation.y = flip * Math.PI / 2;
        const run1 = s.k(2, 2.6, 5.2, E.io2), fix = s.k(2, 7.0, 7.6, E.outBack), run2 = s.k(2, 7.9, 10.0, E.in2);
        train.position.x = lerp(lerp(-5.2, JOIN[0] - 0.55, run1), PORTAL + 6.5, run2);
        join.position.set(JOIN[0] + 0.5 + (1 - fix) * 0.05, (1 - clamp(fix)) * 0.07, CZ + (1 - fix) * 0.3); join.rotation.set(0, (1 - fix) * 0.28, (1 - clamp(fix)) * 0.06);
        const broken = s.p[2] > 0 && fix < 0.5; const blink = broken ? (Math.sin(s.t * 9) > -0.2 ? 1 : 0.15) * s.k(2, 4.4, 4.6) : 0;
        lampMat.color.copy(fix >= 0.5 ? V3('#ffc864', 4) : V3('#ff3020', 0.4 + 4 * blink)); W.U.uLampC.value.copy(fix >= 0.5 ? V3('#ffc864', 0.8) : V3('#ff3020', 1.6 * blink));

        // Gary: by the lever; walks to the join (5.0–6.6), leans in and seats it (6.6–7.8), then watches the train go
        const walk = s.k(2, 5.0, 6.6, E.io2), lean = s.k(2, 6.6, 7.1, E.io2) * (1 - s.k(2, 7.6, 8.2, E.io2));
        const come = s.k(2, 0, 1.5, E.io2);
        let gx = lerp(2.45, 5.0, walk), gz = 1.75; if (come < 1) { gx = lerp(7.6, 2.45, come); gz = lerp(3.6, 1.75, come); }
        const bob = (walk > 0 && walk < 1) || (come > 0 && come < 1) ? Math.abs(Math.sin(s.t * 7)) * 0.03 : 0;
        const pointing = (s.k(2, 1.5, 1.6) > 0 && s.k(2, 2.9, 3.0) < 1) || (s.k(2, 6.6, 6.7) > 0 && s.k(2, 8.0, 8.1) < 1);
        const walking = (walk > 0 && walk < 1) || (come > 0 && come < 1); garyS.flip(come > 0 && come < 1);
        garyS.group.visible = walking; garyP.group.visible = !walking && pointing; garyF.group.visible = !walking && !pointing;
        for (const g of [garyF, garyP, garyS]) { g.group.position.set(gx, bob, gz); g.group.rotation.set(0, 0, 0); }
        garyP.group.rotation.x = lean * 0.2; garyP.group.position.z += lean * 0.15;

        // the frame goes dark as the camera follows the train into the bore
        st.look.exposure = LOOK.exposure * (1 - 0.985 * s.k(2, 9.6, 10.9, E.in2));
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
