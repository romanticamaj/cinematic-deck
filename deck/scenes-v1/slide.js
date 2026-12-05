// Scene 1 · 冷開場：一張普通的投影片. A plain white slide 「什麼是 AI？」 types itself; the camera pulls back to show it is a
// sheet of paper hanging in a dark void, and every new character arrives with grey candidates that were not chosen.
// Hero: the whole sheet's characters lift off as glowing token tiles. Then they stream toward camera as a line of light.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeThread } from '@engine/world/world.js';
import { lin } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { C } from './lib/palette.js';
import { makeSlide, voidSky } from './lib/bookends-slide.js';

const S = byId('slide');
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const slide = {
  id: 'slide', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, look: { exposure: 1.0, bloom: 0.55, threshold: 1.15, knee: 0.5, contrast: 1.1, saturation: 1.0, vignette: 0.34, grain: 0.03, halation: 0.35, warm: 0.04, lift: [0.004, 0.005, 0.012] } });
    const { scene, cam } = st;
    const sky = voidSky(); scene.add(sky.mesh);
    scene.fog = new THREE.FogExp2(new THREE.Color(0.004, 0.005, 0.009), 0.012);
    const SL = makeSlide(ctx); scene.add(SL.group);
    const { chars } = SL;
    const cyan = lin(C.MODEL), hot = cyan.map((v) => v * 0.55 + 0.45);

    // caret: a thin bar that follows the typing
    const caret = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.03), transparent: true, fog: false }));
    SL.group.add(caret);

    // line of light: the path of the film, from the sheet toward (and past) the camera
    const path = [[0.5, 0.2, 0.9], [-2.5, -0.4, 5], [-7, -0.9, 10], [-13, -1.3, 15], [-22, -1.6, 21], [-40, -2.2, 30]];
    const th = makeThread(path, { radius: 0.035, color: C.MODEL, intensity: 7, halo: 6, seg: 500 }); th.U.uFlow.value = 0.25; SL.group.add(th.group);
    const curve = th.curve, tmp = new THREE.Vector3();

    // reading-order timing: when each char is typed (beat 0 for title + 2 bullets, beat 1 for bullet 3)
    const order = chars.filter((c) => !c.dot && !c.page);
    const typeAt = (c) => {
      if (c.page) return [0, -1];
      if (c.dot) return c.line === 3 ? [1, 0.7] : [0, c.line === 1 ? 2.05 : 3.45];
      if (c.line === 0) return [0, 0.5 + c.k * 0.17];
      if (c.line === 1) return [0, 2.25 + (c.k - 6) * 0.17];
      if (c.line === 2) return [0, 3.65 + (c.k - 12) * 0.17];
      return [1, 1.1 + (c.k - 18) * 0.72];
    };
    // candidate column beside the slot (above/below), lifted toward camera
    const CAND = [[0.95, 0.4], [-0.95, 0.5], [1.85, 0.3], [-1.85, 0.45]];
    const launch = order.map((c, i) => ({ c, d: ((i * 37) % order.length) / order.length }));
    const launchD = new Map(launch.map(({ c, d }) => [c, d]));

    const cut = rig(cam, [
      { p: [0, 0.05, 21.5], t: [0, 0, 0], fov: 30 },
      { p: [9.5, 2.4, 23], t: [-2.2, -2.7, 0], fov: 31, ease: 4.5 },
      { p: [-9.5, -4.2, 21], t: [-3.4, -2.9, 0.6], fov: 36, ease: 3.5 },
      { p: [6.5, 1.8, 17], t: [-3.2, -0.6, 4.5], fov: 40, ease: 3 },
    ], { drift: (s, P) => { P.x += Math.sin(s.t * 0.17) * 0.18 * (1 - s.p[0] * (1 - s.p[1])); P.y += Math.sin(s.t * 0.13) * 0.1; if (s.p[2] > 0) { P.z -= s.k(2, 0, 11, E.lin) * 1.0 * (1 - s.p[3]); } } });

    const sh = shell(ctx, st, 'slide');

    return {
      update(s) {
        const t = s.t; SL.setTime(t);
        const a0 = s.at(0), a1 = s.at(1), a2 = s.at(2), a3 = s.at(3);
        // ---- light: even slide light → a spot pool in the void → dims as the tiles glow
        const reveal = s.k(1, 0.4, 3.8, E.io2), dim = s.k(2, 0.8, 4.5, E.io2), d3 = s.k(3, 0, 2.5, E.io2);
        const k = lerp(1.3, 1.55, reveal) * lerp(1, 0.22, dim) * lerp(1, 0.7, d3);
        SL.light({ key: [k, k * 0.98, k * 0.94], amb: [lerp(0.2, 0.05, reveal), lerp(0.2, 0.055, reveal), lerp(0.21, 0.07, reveal)], flat: 1 - reveal, shaft: reveal * lerp(1, 0.7, dim), dust: reveal, pool: reveal });
        sky.U.uK.value = lerp(0.4, 1, reveal);
        // ---- characters
        let caretC = null;
        SL.frame((c, o) => {
          const [tb, ta] = typeAt(c), m = o.main;
          if (c.page) { Object.assign(m, { a: 0.55 * (1 - s.k(2, 0.5, 2)) }); return; }
          const at = tb === 0 ? a0 : a1, since = (s.p[tb] > 0 || tb === 0) ? at - ta : -1;
          const done = s.p[tb] >= 1 || since >= 0;
          if (!(since >= 0) && !(tb === 0 && s.p[1] > 0)) { m.a = 0; }
          else m.a = 1;
          if (m.a > 0 && !c.dot && (tb === 0 ? s.p[1] === 0 : s.p[2] === 0)) caretC = c;
          // beat 1: candidates flicker beside each new character; the chosen one arrives cyan and settles to ink
          if (tb === 1 && !c.dot) {
            const u = a1 - ta;
            c.cands.forEach((_, j) => {
              const q = o.cands[j]; const on = sm(0, 0.12, u) * (1 - sm(0.45, 0.8, u)); if (on <= 0) return;
              const fl = 0.55 + 0.45 * Math.sin(t * 29 + j * 2.3 + c.k * 1.7); const [dy, dz] = CAND[j];
              const g = SL.grey, drift = sm(0.45, 0.8, u);
              Object.assign(q, { a: on * (0.45 + 0.55 * fl) * 0.9, r: g[0] * 0.9, g: g[1] * 0.9, b: g[2] * 0.9, dx: 0.06 * Math.sin(t * 7 + j), dy: dy * c.size * (1 + drift * 0.4), dz: dz + drift * 0.3, scale: 0.84 });
            });
            if (u < 0.42) m.a = 0;
            const glow = sm(0.42, 0.5, u) * (1 - sm(0.6, 1.5, u));
            m.r = lerp(SL.ink[0], cyan[0] * 2.6, glow); m.g = lerp(SL.ink[1], cyan[1] * 2.6, glow); m.b = lerp(SL.ink[2], cyan[2] * 2.6, glow);
            m.dz = 0.12 * glow; m.scale = 1 + 0.06 * glow;
          }
          // beat 2: the whole sheet lifts off as glowing token tiles
          if (s.p[2] > 0 && !c.dot) {
            const ts = 0.7 + (c.k < 0 ? 0 : c.k) * 0.1, e = E.io3(clamp((a2 - ts) / 1.5));
            const hc = [lerp(SL.ink[0], hot[0] * 3.2, e), lerp(SL.ink[1], hot[1] * 3.2, e), lerp(SL.ink[2], hot[2] * 3.2, e)];
            Object.assign(m, { r: hc[0], g: hc[1], b: hc[2], tile: e, dz: e * (0.5 + 0.18 * Math.sin(c.k * 2.1)) + e * 0.05 * Math.sin(t * 1.1 + c.k), scale: 1 + 0.1 * e, rot: e * 0.04 * Math.sin(c.k * 3.7) });
            const gh = o.ghost; Object.assign(gh, { a: 0.16 * e, r: 0.35, g: 0.36, b: 0.38 });
          }
          if (s.p[2] > 0 && c.dot) m.a = 1 - s.k(2, 0.6, 2);
          // beat 3: tiles stream toward the camera along the line of light
          if (s.p[3] > 0 && !c.dot) {
            const d = launchD.get(c) || 0, u = clamp((a3 - 0.15 - d * 1.6) / 3.0), f = E.in2(u);
            if (u > 0) {
              curve.getPoint(clamp(f * 0.98 + 0.01 * d), tmp);
              const mix = sm(0, 0.3, u), lane = (d - 0.5) * 0.5 * (1 - f);
              m.dx = lerp(m.dx, tmp.x - c.x + lane, mix); m.dy = lerp(m.dy, tmp.y - c.y + lane * 0.6, mix); m.dz = lerp(m.dz, tmp.z - c.z, mix);
              m.scale *= lerp(1, 0.75, mix); m.a = 1 - sm(0.82, 1, u); m.tile *= m.a;
            }
          }
        });
        // caret blinks after the last typed character (hidden once beat 2 starts)
        const blink = (Math.sin(t * 6.3) > -0.2 ? 1 : 0);
        if (caretC && s.p[2] === 0) { caret.visible = true; caret.position.set(caretC.x + caretC.size * 0.56, caretC.y, caretC.z + 0.01); caret.scale.y = caretC.size / 0.62 * 0.95; caret.material.opacity = blink; }
        else caret.visible = s.p[0] > 0 && s.p[0] < 0.08 ? (blink > 0) : false;
        if (!caretC && s.p[0] < 0.08) caret.position.set(-6.55, 2.75, 0.02);
        // thread
        const dr = s.k(3, 0.1, 2.6, E.io2); th.U.uT.value = t; th.U.uA.value = s.p[3] > 0 ? 1 - clamp(s.exit * 2) : 0; th.set(dr * 0.999 + 0.0005, 0);
        cut(s);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
