// S-lanterns 天燈 — 新北・平溪（十分老街）夜 → 南投・竹山 黎明 (bookend).
// b0 (enters by MATCH: the first frame holds one rising sky lantern at screen (.5,.55)) the camera settles down to the
//    railway through the old street: Gary and Angela with four paper lanterns on the tracks, the magpie on the rail;
//    (the lanterns are still blank).
// b1 HERO Gary writes all four questions, left to right; all four lanterns sit lit on the tracks, and the film WAITS (manual mode)
// b2 on the next click they are released and rise one by one into a night full of hundreds of lanterns:
//    牠知道什麼？ 碰得到什麼？ 被允許做什麼？ 能做多久？ — and hang there together.
// b3 bookend: we follow them up into the light; it opens on DAWN at S1's bamboo workshop — the desk clear but for one
//    finished report, the magpie asleep on the hanging lantern, its glow dim and breathing. A calm held frame.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, card, ridge as ridgeGeo, broadleaf, backdrop, scatter, magpie, standee, blob, V3 } from './lib/paper.js';
import { CAST } from './lib/cast.js';
import { glow, bambooWorkshop } from './lib/paper-ridge.js';
import { skyLanternGeo, lanternMat, flameCard, shophouseStreet } from './lib/props-lanterns.js';

const S = byId('lanterns');
const Q4 = ['牠知道\n什麼？', '碰得到\n什麼？', '被允許\n做什麼？', '能做\n多久？'];
const NIGHT = { key: '#9fb4ff', keyI: 0.45, keyDir: [-0.4, 0.6, -0.5], sky: '#2c3a6a', ground: '#1a1612', hemiI: 0.25, fog: '#121830', density: 0.018, lamp: '#ffb060', lampI: 2.4, lampR: 2.6, lampP: [0, 1.2, 0.3] };
const DAWN = { key: '#ffcf98', keyI: 1.05, keyDir: [0.75, 0.32, -0.45], sky: '#b9c6e2', ground: '#5a4c3a', hemiI: 0.42, fog: '#e6d3bd', density: 0.028, lamp: '#ff9a50', lampI: 0.6, lampR: 1.4, lampP: [0.2, 2.25, 0.2] };

// ---- ink on lantern paper. One font size for all four questions: the widest line fills ~88% of the patch.
const INKC = 1024;
// measured lazily (first write, after the web fonts are loaded) — measuring at import time used the fallback font
let INKPX = 0;
const inkPx = () => INKPX || (INKPX = (() => { const c = document.createElement('canvas').getContext('2d'); c.font = '700 100px NotoSerifTC';
  const w = Math.max(...Q4.flatMap((q) => q.split('\n')).map((l) => c.measureText(l).width)); return Math.floor(Math.min(100 * INKC * 0.94 / w, INKC / 2.5)); })());
function inkPatch(text) {
  const cv = document.createElement('canvas'); cv.width = cv.height = INKC; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.FrontSide });
  const lines = text.split('\n'), chars = lines.reduce((a, l) => a + [...l].length, 0); let shown = -1;
  const write = (k) => {
    const n = Math.round(Math.max(0, Math.min(1, k)) * chars * 8) / 8; if (n === shown) return; shown = n;   // redraw only when it changes
    const px = inkPx(), lh = px * 1.14; g.clearRect(0, 0, INKC, INKC); g.font = `700 ${px}px NotoSerifTC`; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#2a160c'; g.lineWidth = px * 0.045; g.lineJoin = 'round';   // a touch of stroke = brush weight
    let i = 0; lines.forEach((l, li) => { const cs = [...l], w = g.measureText(l).width; let x = (INKC - w) / 2; const y = INKC / 2 + (li - (lines.length - 1) / 2) * lh;
      for (const ch of cs) { const a = Math.max(0, Math.min(1, n - i)); if (a > 0) { g.globalAlpha = a * 0.92; g.fillText(ch, x, y); g.strokeText(ch, x, y); } x += g.measureText(ch).width; i++; } });
    g.globalAlpha = 1; tex.needsUpdate = true; mat.visible = n > 0;
  };
  write(0); return { mat, write };
}

export const lanterns = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 900, look: { exposure: 1.0, bloom: 0.8, threshold: 0.85, knee: 0.6, contrast: 1.12, saturation: 1.02, vignette: 0.5, grain: 0.045, halation: 0.55, warm: 0.07, lift: [0.008, 0.01, 0.02] } });
    const { scene, cam } = st; scene.add(cam);
    const W = paperWorld(scene, NIGHT);
    const night = new THREE.Group(), dawn = new THREE.Group(); scene.add(night, dawn);
    night.add(backdrop(W, { top: '#04071a', mid: '#101a42', bottom: '#2a2546', horizon: 0.06, sun: true, sunDir: [-0.45, 0.42, -1], sunSize: 0.03, sunColor: '#f4ecd4', sunK: 2.2, stars: 1 }));

    // ---- 平溪 valley: layered dark hills, a wooded slope, the street of paper shophouses with the railway through it
    [['#1a2444', 90, 14, -95, 1, 0], ['#17213a', 70, 10, -65, 2, -8], ['#141d2e', 50, 7, -42, 3, 10]].forEach(([c, w, h, z, sd, x]) => { const m = new THREE.Mesh(ridgeGeo({ w, h, seed: sd + 10, rough: 0.7, peaks: 1.4 }), paperMat(W, { color: c, color2: c, trans: 0, grain: 0.6 })); m.position.set(x, -0.5, z); night.add(m); });
    night.add(scatter(broadleaf({ h: 3, r: 1.3, seed: 4 }), paperMat(W, { color: '#1d2a22', color2: '#26362a', edge: '#2e3e32', trans: 0.1, inst: true, ic: true, mottle: 3 }), 70, (i, R) => { const side = i % 2 ? 1 : -1; const x = side * (11 + R() * 16), z = -10 - R() * 30; return { p: [x, 0, z], r: R() * 6, s: 1 + R() * 1.2, c: R() > 0.5 ? '#ffffff' : '#c8d0c0' }; }, 5));
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), paperMat(W, { color: '#2a2520', color2: '#332c24', trans: 0, mottle: 0.4 })); gnd.rotation.x = -Math.PI / 2; night.add(gnd);
    // 十分老街: a seeded street of brick / plaster shophouses hugging the 平溪線 track (props-lanterns.js#shophouseStreet)
    const street = shophouseStreet(W, ctx, { seed: 17 }); night.add(street.group);
    // the little 平溪線 train waiting further down the line
    const train = new THREE.Group(); train.position.set(0, 0, -30); night.add(train);
    for (let c = 0; c < 2; c++) { const car = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 8), paperMat(W, { color: '#e6e0d0', color2: '#d4ccb8', trans: 0.05 })); car.position.set(0, 1.45, -c * 8.3); train.add(car);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.3, 8.02), paperMat(W, { color: '#2f5f9a', trans: 0 })); stripe.position.set(0, 0.85, -c * 8.3); train.add(stripe);
      const face = new THREE.Mesh(card([[-0.9, 0], [0.9, 0], [0.9, 0.7], [-0.9, 0.7]], 0.01), paperMat(W, { color: '#ffe0a8', emit: '#ffc070', emitK: 1.2 })); face.position.set(0, 1.6, 4.01 - c * 8.3); train.add(face); }

    // ---- hundreds of sky lanterns rising: hand-made 天燈 (tissue panels, seams, brush wishes, hoop + burning pad),
    //      one instanced mesh; some sewn from four colours, one per face, like the real ones
    const LG = skyLanternGeo({ h: 1, w0: 0.42, w1: 0.6 }).geo;
    const NSL = 330, SKYC = ['#f2c27a', '#e86a48', '#f6e0a0', '#f0a860', '#f3d6b0', '#ea8a5a'];
    const skyL = new THREE.InstancedMesh(LG, lanternMat(W, { inst: true, ic: true, multi: 0.3, glowK: 1.5, glow: '#ff9a48', inkK: 0.9 }), NSL); skyL.frustumCulled = false; night.add(skyL);
    const SL = []; { const R = rng(23); for (let i = 0; i < NSL; i++) { SL.push({ x: (R() - 0.5) * 60, z: -6 - R() * 85, ph: R(), sp: 0.5 + R() * 0.6, s: 0.7 + R() * 0.5, w: R() * 6.28 }); skyL.setColorAt(i, V3(SKYC[i % SKYC.length])); } skyL.instanceColor.needsUpdate = true; }
    // the match lantern: the first thing we see, rising at screen (.5,.55)
    const LM = new THREE.Mesh(skyLanternGeo({ h: 1, w0: 0.42, w1: 0.6, rows: 12, cols: 6, hoopSeg: 32, lash: 8 }).geo, lanternMat(W, { seed: 4.2, color: '#f2c27a', glowK: 1.6, glow: '#ffa050' })); night.add(LM);
    const LMp = (t, out) => out.set(0.6 + Math.sin(t * 0.3) * 0.1, 7.2 + t * 0.35, -6);

    // ---- the four question lanterns (big, cream tissue; the question in ink on the front, other wishes on the sides)
    const QH = 1.9;
    const QL0 = skyLanternGeo({ h: QH, w0: 0.6, w1: 0.86, rows: 16, cols: 8, hoopSeg: 48, lash: 8, pad: 0.17 });
    const QL = Q4.map((q, i) => { const g = new THREE.Group(); night.add(g);
      const mat = lanternMat(W, { seed: 11 + i * 3.3, color: ['#f6e2b8', '#f4dcae', '#f7e6c2', '#f2d8a8'][i], ink: [0, 1, 1, 1], glowK: 0.75, glow: '#ffb060', inkK: 0.8 });
      g.add(new THREE.Mesh(QL0.geo, mat));
      const flame = glow('#ffb050', 0.5, 0); flame.mesh.position.y = 0.0; g.add(flame.mesh);
      const fc = flameCard(0.2); fc.mesh.position.y = -0.04; g.add(fc.mesh);
      // the question is inked ON the lantern paper: a 1024² canvas texture (mipmapped, so it stays crisp when small) on a
      // patch that follows the face's bulge; written stroke by stroke via ink(k)
      const fy = QH * 0.5, hw = QL0.faceHalfW(fy), bz = QL0.faceZ(fy) - hw, W2 = 2 * hw * 0.92;
      const pg = new THREE.PlaneGeometry(W2, W2, 16, 1); const pp = pg.getAttribute('position');
      for (let k = 0; k < pp.count; k++) { const sx = pp.getX(k) / hw; pp.setZ(k, -bz * sx * sx); }
      const ink = inkPatch(q); const tg = new THREE.Mesh(pg, ink.mat); tg.renderOrder = 2;
      tg.position.set(0, fy, QL0.faceZ(fy) + 0.004); tg.rotation.x = QL0.faceLean(fy); g.add(tg);
      return { g, ink, tg, flame, fc, mat, home: new THREE.Vector3(-2.4 + i * 1.6, 0.0, 0.2 - Math.abs(i - 1.5) * 0.25), up: new THREE.Vector3(-2.55 + i * 1.7, [6.0, 7.1, 6.5, 7.6][i], -1.8 - (i % 2) * 0.6) }; });

    // ---- Gary (pointing at the lanterns), Angela, and the magpie on the rail
    const gary = standee(W, 'gary_point', { h: 1.7, aspect: CAST.gary_point }); gary.group.position.set(-3.6, 0, 0.75); gary.group.rotation.y = 0.35; night.add(gary.group);
    const angela = standee(W, 'angela_front', { h: 1.64, aspect: CAST.angela_front }); angela.group.position.set(3.4, 0, 0.7); angela.group.rotation.y = -0.3; night.add(angela.group);
    const bird = magpie(W, { scale: 0.42 }); const BP = new THREE.Vector3(-0.72, street.rail.y + 0.27 * 0.42, 1.25); bird.group.position.copy(BP); bird.group.rotation.y = -Math.PI * 0.62; night.add(bird.group);
    { const b = blob(0.35, 0.4); b.position.set(BP.x, 0.03, BP.z); night.add(b); }

    // ---- dawn: S1's bamboo workshop, desk clear with one finished report; the magpie asleep on the hanging lantern
    const WS = bambooWorkshop(W); dawn.add(WS.group);
    dawn.add(backdrop(W, { top: '#7d93c4', mid: '#e9c9a8', bottom: '#f6dcb4', horizon: 0.08, sun: true, sunDir: [0.75, 0.1, -0.6], sunSize: 0.04, sunColor: '#fff0d0', sunK: 3 }));
    const sleeper = magpie(W, { scale: 0.42 }); sleeper.group.position.set(0.2, 2.25 + 0.265 + 0.27 * 0.42, 0.2); sleeper.group.rotation.y = -0.5; dawn.add(sleeper.group);
    const rt = ctx.text('季報', { size: 64, weight: 700, font: 'serif', color: '#f1e2b0', align: 'center', valign: 'middle', shadow: 0 }); const rtg = rt.in3D(0.0019, { gain: 1.2 }); rtg.rotation.x = -Math.PI / 2; rtg.position.set(0, 0.062, 0); WS.report.add(rtg);
    const motes = makeParticles({ count: 160, box: [8, 4, 6], center: [0.4, 1.8, -0.4], size: [0.01, 0.025], color: '#ffe8c0', color2: '#fff4dc', intensity: 1.6, seed: 9, drift: [0.03, 0.05, 0.02], twinkle: 0.6 }); dawn.add(motes.mesh);

    // ---- the light we follow up into (a camera-attached veil)
    const veilM = new THREE.MeshBasicMaterial({ color: V3('#ffe6c0', 1.5), transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilM); veil.position.z = -0.3; veil.renderOrder = 999; cam.add(veil);

    const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EU = new THREE.Euler(), SC = new THREE.Vector3(), PP = new THREE.Vector3(), T0 = new THREE.Vector3(), P0 = new THREE.Vector3(0, 1.6, 7.5);
    const cut = rig(cam, [
      { p: [0.2, 1.75, 10.5], t: [0, 1.25, 0], fov: 30 },
      { p: [0.1, 1.65, 9.2], t: [0, 1.3, 0], fov: 30, ease: 3 },
      { p: [0, 1.4, 13.5], t: [0, 6.6, -1.5], fov: 32, ease: 8 },
      { p: [2.3, 1.55, 5.6], t: [0.4, 1.8, -0.4], fov: 30, ease: 0.01 },
    ], { drift: (s, P, T) => {
      // b0: open on the rising match lantern, then come down to the tracks
      const e = s.k(0, 0.3, 4.4, E.io3); LMp(s.t, T0); const d = T0.distanceTo(P0); const Tm = T0.clone(); Tm.y += 0.5 + d * 0.1 * Math.tan(15 * Math.PI / 180) * 1.0;
      if (e < 1) { P.lerpVectors(P0, P, e); T.lerpVectors(Tm, T, e); }
      // b3: keep tilting up into the light; once at dawn, a very slow settle
      const up = s.k(3, 0, 1.6, E.in2); if (s.p[3] > 0 && s.at(3) < 1.6) { P.set(0, 1.4, 13.5); T.set(0, 6.6, -1.5); T.y += up * 6; P.y += up * 0.6; }
      else { const k = s.k(3, 1.6, 7, E.out3); P.x += (1 - k) * 0.35; P.z += (1 - k) * 0.5; P.y += (1 - k) * 0.12; }
      P.x += Math.sin(s.t * 0.11) * 0.05; P.y += Math.sin(s.t * 0.15) * 0.025; } });
    const sh = shell(ctx, st, 'lanterns');
    const lmPos = new THREE.Vector3();

    return {
      update(s) {
        cut(s); const t = s.t;
        const isDawn = s.n > 3 && s.at(3) >= 1.6;
        night.visible = !isDawn; dawn.visible = isDawn; W.set(isDawn ? DAWN : NIGHT); W.tick(s, cam);
        veilM.opacity = s.k(3, 0.4, 1.6, E.in2) * (1 - s.k(3, 1.65, 3.8, E.out2)); veil.visible = veilM.opacity > 0.002;
        if (!isDawn) {
          // sky lanterns
          for (let i = 0; i < NSL; i++) { const L = SL[i]; const y = 0.8 + ((L.ph * 48 + t * L.sp) % 48); const a = clamp((y - 0.8) / 2.5);
            PP.set(L.x + Math.sin(t * 0.2 + L.w) * 0.6 + y * 0.05, y, L.z); QQ.setFromEuler(EU.set(Math.sin(t * 0.7 + L.w) * 0.06, L.w + t * 0.05, Math.sin(t * 0.5 + L.w) * 0.06)); SC.setScalar(L.s * a); M4.compose(PP, QQ, SC); skyL.setMatrixAt(i, M4); }
          skyL.instanceMatrix.needsUpdate = true; street.update(t);
          LMp(t, lmPos); LM.position.copy(lmPos); LM.rotation.y = t * 0.1;
          // question lanterns: written (b0 for the first, b1 for the rest) and lit; released one by one in b2
          QL.forEach((q, i) => {
            // all four are written in one go in b1 (left to right), then the film waits; the next click releases them (b2)
            const wA = 0.3 + i * 1.7;
            const wr = s.k(1, wA, wA + 1.3, E.lin);
            const rA = 0.25 + i * 0.9, rise = s.k(2, rA, rA + 3.8, E.io2), lit = s.k(1, wA + 1.2, wA + 1.8);
            q.g.position.lerpVectors(q.home, q.up, rise); q.g.position.y += rise > 0 ? s.k(2, rA + 3.8, 12, E.lin) * 0.5 + Math.sin(t * 0.8 + i) * 0.05 * rise : 0;
            q.g.rotation.set(Math.sin(t * 0.6 + i) * 0.04 * rise, Math.sin(t * 0.3 + i) * 0.08 * rise, Math.sin(t * 0.5 + i * 2) * 0.05 * rise);
            q.flame.set(null, 1.6 * lit * (0.85 + 0.15 * Math.sin(t * 11 + i * 3)), 0.5); q.fc.set(t + i * 1.7, lit); q.mat.uniforms.uLit.value = 0.12 + 0.88 * lit;
            q.ink.write(wr);
          });
          // the lamp light follows the newest rising lantern
          const L0 = QL[0].g.position; W.U.uLampP.value.set(L0.x, L0.y + 0.6, L0.z + 0.3);
          // people + bird
          gary.group.rotation.z = Math.sin(t * 0.8) * 0.006 + s.k(1, 0.1, 0.8, E.io2) * 0.03 * (1 - s.k(1, 6.6, 7.3));
          gary.group.position.x = -3.6 + s.k(0, 1.6, 3.0, E.io2) * 0.6 - s.k(1, 0.2, 2, E.io2) * 0.3;
          angela.group.position.y = Math.sin(t * 1.1) * 0.004;
          const fl = Math.max(0, Math.sin(Math.PI * s.k(2, 0.1, 1.3, E.lin)));
          bird.pose(t, { flap: fl * 0.8, fold: 1 - fl, glow: 0.7 + 0.2 * Math.sin(t * 1.3) }); bird.body.rotation.z = 0.25 * s.k(2, 0, 3);
        } else {
          // dawn: the lantern dim and breathing, the sleeping bird glowing faintly in time
          const br = 0.5 + 0.5 * Math.sin(t * 1.25);
          WS.lanMat.uniforms.uEmK.value = 0.4 + 0.35 * br; W.U.uLampC.value.copy(V3('#ff9a50', 0.45 + 0.3 * br));
          sleeper.pose(t, { flap: 0, fold: 1, glow: 0.12 + 0.12 * br, bob: 0.15 }); sleeper.body.rotation.z = -0.28; sleeper.body.position.y += br * 0.012;
          WS.lantern.rotation.z = Math.sin(t * 0.5) * 0.015; motes.U.uT.value = t;
        }
        sh.update(s, { headAt: [null, null, null, 3.6] });
      },
      render(rt2, s) { st.render(rt2, s); },
    };
  },
};
