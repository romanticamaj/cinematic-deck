// Scene · 長出手腳：工具. A laptop on a dark desk at night, shot as a macro with shallow depth of field (fog + bokeh).
// Beat 0: the model only prints words — cyan text types onto the screen, the keyboard stays still.
// Beat 1 (hero): the model's output becomes commands — keys press down by themselves glowing cyan, a folder opens,
// a browser window opens (with your login); right column contrasts search (summary only) with driving the browser.
// Beat 2: it reports first — 「讀到 29 列」 after a row-by-row scan, then a cyan-green confirm light.
import * as THREE from 'three';
import { stage, E, clamp } from '@engine/scene.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { C } from './lib/palette.js';
import { room, surf, contact, bokeh, motes, canvasTex, cfont, rrect, V } from './lib/desk-kit.js';

const S = byId('hands');
const OK = '#7ff0d0';
const HINGE = [0, 0.016, -0.104], TILT = -0.28;
const U_TXT = '幫我整理上週的報表';
const M_TXT = ['好的，我先讀完報表，', '再把重點整理給你。'];
const CMD = ['開啟資料夾：報表', '打開瀏覽器，讀網頁全文'];
const FOLD = ['報表', '照片', '合約'];
const NM = M_TXT[0].length + M_TXT[1].length;
// beat-1 timing: each typed command char is a real key press
const T1 = [{ t0: 0.6, dt: 0.22, enter: 2.75 }, { t0: 5.0, dt: 0.145, enter: 6.85 }];

export const hands = {
  id: 'hands', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 34, near: 0.01, far: 20, look: { exposure: 1.08, bloom: 0.7, threshold: 0.8, knee: 0.5, contrast: 1.12, saturation: 1.0, vignette: 0.55, grain: 0.05, halation: 0.5, warm: 0.12, lift: [0.006, 0.01, 0.02] } });
    const { scene, cam } = st;
    const R = room({ sky: '#22304a', gnd: '#0c0806', ambI: 0.1, fog: '#05070c', density: 0.5 });
    const U = R.U;

    // ---- lights: 0 screen glow, 1 warm desk lamp (off frame), 2 cyan key glow, 3 cool back fill, 4 confirm LED, 5 warm bounce
    R.light(0, { p: [0, 0.117, -0.128], d: [0, -0.45, 1], color: '#bcd6ff', I: 0.03, outer: 85, inner: 30, soft: 0.01 });
    R.light(1, { p: [-0.75, 0.6, -0.35], d: [0.75, -0.6, 0.45], color: '#ffb878', I: 1.0, outer: 38, inner: 14, soft: 0.05 });
    R.light(3, { p: [0.9, 0.7, -0.9], d: [-0.6, -0.4, 0.7], color: '#5a78c8', I: 0.18, outer: 60, inner: 20, soft: 0.1 });
    R.light(5, { p: [-0.2, 0.08, 0.15], color: '#ff9a55', I: 0.006, soft: 0.05 });

    // ---- desk, desk mat, back wall
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), surf(R, { rough: 0.35, frag: `float g=fbm(vec2(P.x*3.,P.z*42.)); float ring=sin(P.z*140.+g*8.+P.x*2.)*.5+.5;
      alb=mix(vec3(.035,.022,.015),vec3(.11,.065,.035),ring*.5+g*.5); rough=.28+.25*fbm(P.xz*vec2(2.,60.));` }));
    desk.rotation.x = -Math.PI / 2; desk.position.set(0, 0, -0.3); scene.add(desk);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.4), surf(R, { rough: 0.95, frag: `alb=vec3(.035,.038,.045)*(.85+.3*vnoise(P.xz*900.)); vec2 d=abs(vUv-.5)*2.; alb*=1.-.35*step(.985,max(d.x,d.y));` }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(0.02, 0.0008, -0.03); scene.add(mat);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), surf(R, { rough: 0.9, frag: `alb=vec3(.07,.065,.06)*(.7+.5*fbm(P.xy*4.));` }));
    wall.position.set(0, 1.0, -1.9); scene.add(wall);

    // ---- laptop base
    const alu = surf(R, { color: '#7d838c', rough: 0.32, metal: 1, frag: `alb*=.92+.08*vnoise(vec2(P.x*3000.,P.z*20.));` });
    const darkM = surf(R, { color: '#0b0c0f', rough: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.016, 0.215), alu); base.position.set(0, 0.008, 0); scene.add(base);
    const well = new THREE.Mesh(new THREE.PlaneGeometry(0.285, 0.104), surf(R, { color: '#050608', rough: 0.6, uniforms: { uBL: { value: 0 } }, decl: 'uniform float uBL;', frag: `em=vec3(.75,.85,1.)*uBL*(.6+.4*vnoise(P.xz*80.));` }));
    well.rotation.x = -Math.PI / 2; well.position.set(0, 0.0162, -0.048); scene.add(well);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.072), surf(R, { color: '#6c727b', rough: 0.22, metal: 0.9 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.0162, 0.055); scene.add(pad);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 16), darkM); hinge.rotation.z = Math.PI / 2; hinge.position.set(0, 0.014, -0.103); scene.add(hinge);
    const ledU = { value: 0 };
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.0016, 12), surf(R, { color: '#101214', rough: 0.3, uniforms: { uOn: ledU, uC: { value: V(OK) } }, decl: 'uniform float uOn; uniform vec3 uC;', frag: 'em=uC*uOn*14.;' }));
    led.position.set(0.014, 0.2025, 0.0024);
    const lapS = contact(0.4, 0.3, { k: 0.8 }); lapS.position.set(0, 0.0012, -0.005); scene.add(lapS);

    // ---- keyboard: instanced caps, per-instance press + glow
    const P_ = 0.019, KW = 14.5 * P_;
    const ROWS = [[...Array(13).fill(1), 1.5], [1.5, ...Array(13).fill(1)], [1.75, ...Array(11).fill(1), 1.75], [2.25, ...Array(10).fill(1), 2.25], [1.25, 1, 1.25, 6.5, 1.25, 1, 1, 1.25]];
    const keys = []; ROWS.forEach((row, r) => { let u = 0; row.forEach((w) => { keys.push({ x: -KW / 2 + (u + w / 2) * P_, z: -0.09 + r * P_, w: w * P_ - 0.0032, r }); u += w; }); });
    const NK = keys.length, ENTER = ROWS[0].length + ROWS[1].length + ROWS[2].length - 1;
    const kGeo = new THREE.BoxGeometry(1, 1, 1); const kD = new Float32Array(NK * 4); const Rk = rng(17);
    keys.forEach((k, i) => { kD[i * 4 + 3] = Rk(); });
    const kDA = new THREE.InstancedBufferAttribute(kD, 4); kDA.setUsage(THREE.DynamicDrawUsage); kGeo.setAttribute('iD', kDA);
    const keyM = surf(R, { inst: true, color: '#14161b', rough: 0.55, uniforms: { uMod: { value: V(C.MODEL) }, uBL: { value: 0 } },
      vdecl: 'in vec4 iD; out vec4 vD;', vbody: 'vD=iD;', decl: 'in vec4 vD; uniform vec3 uMod; uniform float uBL;',
      frag: `float top=step(.45,vL.y); vec2 q=vL.xz; float sd=vD.w*61.;
        vec2 g=floor((q+vec2(.18,.18))/.12); float in3=step(abs(q.x),.17)*step(abs(q.y),.17);
        float h=hash12(vec2(sd,3.)); float aa=.02; float ring=smoothstep(.035,.035-aa,abs(length(q)-.1)); float tee=max(smoothstep(.03,.03-aa,abs(q.x))*step(abs(q.y+.02),.12), smoothstep(.03,.03-aa,abs(q.y-.1))*step(abs(q.x),.1)); float ell=max(smoothstep(.03,.03-aa,abs(q.x+.07))*step(abs(q.y),.12), smoothstep(.03,.03-aa,abs(q.y-.12))*step(abs(q.x),.07)*step(q.x,.0)); float glyph=(h<.34?ring:h<.67?tee:ell)*in3*top;
        float edge=smoothstep(.40,.5,max(abs(q.x),abs(q.y)))*top;
        em=vec3(.8,.88,1.)*glyph*uBL*.9 + uMod*(vD.y*(3.*glyph+1.3*top+1.8*(1.-top))+vD.x*2.5*edge);
        rough=mix(.55,.35,edge);` });
    const keyMesh = new THREE.InstancedMesh(kGeo, keyM, NK); keyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); keyMesh.frustumCulled = false; scene.add(keyMesh);
    const dummy = new THREE.Object3D();
    const KH = 0.0035, KY = 0.0162 + 0.0006 + KH / 2;
    // key sequence for the two typed commands (chars → random letter keys) + Enter
    const NL4 = ROWS[0].length + ROWS[1].length + ROWS[2].length + ROWS[3].length;
    const seq = []; T1.forEach((c, ci) => { const n = CMD[ci].length; for (let j = 0; j < n; j++) { let ki; do { ki = Math.floor(Rk() * NL4); } while (ki === ENTER || keys[ki].w > P_); seq.push({ k: ki, t: c.t0 + j * c.dt }); } seq.push({ k: ENTER, t: c.enter, big: 1 }); });

    // ---- lid + screen
    const lid = new THREE.Group(); lid.position.set(...HINGE); lid.rotation.x = TILT; scene.add(lid); lid.add(led);
    const lidB = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.21, 0.006), alu); lidB.position.set(0, 0.105, -0.001); lid.add(lidB);
    const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.304, 0.204), surf(R, { color: '#060608', rough: 0.15 })); bez.position.set(0, 0.105, 0.0021); lid.add(bez);
    const scr = canvasTex(1280, 800);
    const scrU = { value: 1 };
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.181), surf(R, { color: '#000000', rough: 0.12, metal: 0, uniforms: { uTex: { value: scr.tex }, uK: scrU }, decl: 'uniform sampler2D uTex; uniform float uK;',
      frag: `vec3 tx=texture(uTex,vUv).rgb; em=tx*1.55*uK; alb=vec3(.004); float vg=smoothstep(0.,.03,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))); em*=.9+.1*vg;` }));
    screen.position.set(0, 0.108, 0.0023); lid.add(screen);
    const cam0 = new THREE.Mesh(new THREE.CircleGeometry(0.0018, 12), surf(R, { color: '#101418', rough: 0.1 })); cam0.position.set(0, 0.2025, 0.0023); lid.add(cam0);

    // ---- props: mug (left, behind), notebook + pen (right)
    const mugM = surf(R, { color: '#cfc8bb', rough: 0.25 });
    const mug = new THREE.Group(); mug.position.set(-0.29, 0, -0.16); scene.add(mug);
    const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.037, 0.095, 32, 1, true), mugM); mb.material.side = THREE.DoubleSide; mb.position.y = 0.0475; mug.add(mb);
    const mt = new THREE.Mesh(new THREE.CircleGeometry(0.038, 24), surf(R, { color: '#140904', rough: 0.05 })); mt.rotation.x = -Math.PI / 2; mt.position.y = 0.08; mug.add(mt);
    const mh = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 10, 24, Math.PI), mugM); mh.position.set(-0.041, 0.05, 0); mh.rotation.z = Math.PI / 2; mug.add(mh);
    const mugS = contact(0.13, 0.13, { k: 0.7, round: 0.9 }); mugS.position.set(-0.29, 0.001, -0.16); scene.add(mugS);
    const nb = new THREE.Group(); nb.position.set(0.31, 0, 0.0); nb.rotation.y = -0.25; scene.add(nb);
    const nbB = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.21), surf(R, { color: '#2b3440', rough: 0.85 })); nbB.position.y = 0.006; nb.add(nbB);
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12), surf(R, { color: '#c9a25a', rough: 0.25, metal: 1 })); pen.rotation.x = Math.PI / 2; pen.position.set(0.03, 0.017, 0.0); pen.rotation.z = 0.2; nb.add(pen);
    const nbS = contact(0.2, 0.26, { k: 0.6 }); nbS.position.set(0.31, 0.0011, 0); nbS.rotation.z = -0.25; scene.add(nbS);

    // ---- out-of-focus background: string lights + a far monitor glow
    const Rb = rng(5); const bl = [];
    for (let i = 0; i < 26; i++) { const x = -1.2 + i * 0.1 + (Rb() - 0.5) * 0.06; bl.push([x, 0.3 + Math.sin(i * 0.7) * 0.06 + Rb() * 0.05, -1.1 - Rb() * 0.6, 0.03 + Rb() * 0.035, '#ffc890', 0.18 + Rb() * 0.3]); }
    for (let i = 0; i < 8; i++) bl.push([0.45 + Rb() * 0.8, 0.08 + Rb() * 0.25, -1.0 - Rb() * 0.5, 0.025 + Rb() * 0.03, '#6f9cff', 0.12 + Rb() * 0.15]);
    const bk = bokeh({ list: bl }); bk.material.depthTest = true; bk.renderOrder = 0; scene.add(bk);
    const dust = motes(R, { only: 0, count: 260, box: [0.4, 0.22, 0.35], center: [0, 0.11, 0.05], size: [0.0004, 0.0012], gain: 0.25, seed: 9, drift: [0.002, 0.003, 0.002] }); scene.add(dust);

    // ---- camera
    const cut = rig(cam, [
      { p: [0.27, 0.11, 0.43], t: [-0.055, 0.095, -0.08], fov: 34 },
      { p: [-0.25, 0.33, 0.46], t: [0.075, 0.07, -0.07], fov: 36 },
      { p: [0.11, 0.15, 0.29], t: [-0.025, 0.115, -0.14], fov: 34 },
    ], { drift: (s, P, T) => { P.x += Math.sin(s.t * 0.17) * 0.006; P.y += Math.sin(s.t * 0.13) * 0.003; const push = s.k(1, 0, 11, E.lin) * (1 - s.k(2, 0, 2.4)); P.lerp(T, push * 0.1); } });

    // ---- overlay: right column, search vs driving your browser
    const ov = st.ov, gx = 1430, gy = 160;
    const lA = ov.add(ctx.text('搜尋：只拿到摘要', { x: gx, y: gy, size: 30, weight: 500, color: '#c3c6d0', order: 16 }));
    const barsA = [220, 140].map((w, i) => ov.add(new ctx.Panel({ x: gx, y: gy + 52 + i * 18, w, h: 8, r: 4, color: C.UNCHOSEN, fill: 0.7, order: 16 })));
    const lB = ov.add(ctx.text('操作瀏覽器：帶著你的登入', { x: gx, y: gy + 120, size: 30, weight: 700, color: C.HUMAN, order: 16 }));
    const barsB = [360, 330, 350, 300, 340, 260].map((w, i) => ov.add(new ctx.Panel({ x: gx, y: gy + 172 + i * 18, w, h: 8, r: 4, color: '#e8dccb', fill: 0.55, order: 16 })));
    const sh = shell(ctx, st, 'hands');

    // ---- screen drawing (content-keyed)
    const sub = (str, n) => str.slice(0, Math.max(0, Math.min(str.length, n)));
    function draw(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#111925'); g.addColorStop(1, '#0a0e15'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#161e2a'; c.fillRect(0, 0, W, 50); c.fillStyle = '#3a4352'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(34 + i * 30, 25, 8, 0, 7); c.fill(); }
      c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      // chat
      c.globalAlpha = q.chat;
      if (q.bub > 0) { c.font = cfont(500, 38); const tw = c.measureText(U_TXT).width; c.globalAlpha = q.chat * q.bub; rrect(c, W - 90 - tw - 56, 86, tw + 56, 72, 24); c.fillStyle = '#2b2118'; c.fill(); c.strokeStyle = C.HUMAN; c.lineWidth = 2; c.globalAlpha *= 0.7; c.stroke(); c.globalAlpha = q.chat * q.bub; c.fillStyle = '#ffd9b0'; c.fillText(U_TXT, W - 90 - tw - 28, 136); c.globalAlpha = q.chat; }
      if (q.typed > 0 || q.cur) { c.fillStyle = C.MODEL; c.beginPath(); c.arc(92, 214, 13, 0, 7); c.fill();
        c.font = cfont(500, 44); c.fillStyle = C.MODEL; const l0 = sub(M_TXT[0], q.typed), l1 = sub(M_TXT[1], q.typed - M_TXT[0].length);
        c.fillText(l0, 130, 230); if (l1) c.fillText(l1, 130, 292);
        if (q.cur) { const lx = 130 + c.measureText(l1 ? l1 : l0).width + 6, ly = l1 ? 292 : 230; c.fillRect(lx, ly - 38, 22, 44); } }
      c.globalAlpha = 1;
      // commands
      for (let i = 0; i < 2; i++) { const n = q.cmd[i]; if (n <= 0) continue; const y = 360 + i * 96;
        rrect(c, 80, y, 600, 70, 14); c.fillStyle = '#0d2329'; c.fill(); c.strokeStyle = C.MODEL; c.lineWidth = 2; c.globalAlpha = 0.45 + 0.55 * q.run[i]; c.stroke(); c.globalAlpha = 1;
        c.fillStyle = C.MODEL; c.beginPath(); c.moveTo(106, y + 22); c.lineTo(126, y + 35); c.lineTo(106, y + 48); c.closePath(); c.fill();
        c.font = cfont(700, 36); c.fillText(sub(CMD[i], n), 146, y + 48);
        if (q.run[i] > 0) { c.globalAlpha = q.run[i]; c.beginPath(); c.arc(648, y + 35, 10, 0, 7); c.fill(); c.globalAlpha = 1; } }
      // folder window
      if (q.fold > 0) { c.save(); const cx = 990, cy = 470, e = q.fold; c.translate(cx, cy); c.scale(0.6 + 0.4 * e, 0.6 + 0.4 * e); c.translate(-cx, -cy); c.globalAlpha = e;
        rrect(c, 740, 280, 500, 380, 18); c.fillStyle = '#151c27'; c.fill(); c.strokeStyle = '#2c3646'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#1c2432'; c.fillRect(742, 282, 496, 44);
        for (let i = 0; i < 3; i++) { const fx = 780 + i * 150, fy = 420; const op = i === 0 ? q.flap : 0;
          if (i === 0 && q.fold > 0.95) { rrect(c, fx - 18, fy - 70, 146, 230, 14); c.strokeStyle = C.MODEL; c.globalAlpha = e * 0.8; c.lineWidth = 3; c.stroke(); c.globalAlpha = e; }
          c.fillStyle = '#b97a42'; rrect(c, fx, fy - 12, 44, 20, 6); c.fill(); rrect(c, fx, fy, 110, 80, 8); c.fill();
          if (i === 0 && q.files > 0) for (let j = 0; j < 3; j++) { c.fillStyle = '#f3efe6'; c.fillRect(fx + 8 + j * 24, fy + 10 - 46 * q.files + j * 8, 44, 60); c.fillStyle = '#9aa1ab'; for (let r = 0; r < 4; r++) c.fillRect(fx + 14 + j * 24, fy + 20 - 46 * q.files + j * 8 + r * 10, 30, 3); }
          const fh = 70 * (1 - 0.6 * op); c.fillStyle = C.HUMAN; c.beginPath(); c.moveTo(fx, fy + 80); c.lineTo(fx + 110, fy + 80); c.lineTo(fx + 110 + 16 * op, fy + 80 - fh); c.lineTo(fx + 16 * op, fy + 80 - fh); c.closePath(); c.fill();
          c.fillStyle = '#e8dccb'; c.font = cfont(500, 28); c.textAlign = 'center'; c.fillText(FOLD[i], fx + 55, fy + 124); c.textAlign = 'left'; }
        c.restore(); }
      // browser window
      if (q.brw > 0) { c.save(); const cx = 900, cy = 450, e = q.brw; c.translate(cx, cy); c.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); c.translate(-cx, -cy); c.globalAlpha = e;
        c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 40; rrect(c, 560, 140, 690, 620, 16); c.fillStyle = '#1b2230'; c.fill(); c.shadowBlur = 0;
        rrect(c, 640, 158, 380, 40, 20); c.fillStyle = '#0d1219'; c.fill(); c.fillStyle = '#4a5363'; c.fillRect(668, 175, 220, 6);
        c.fillStyle = C.HUMAN; c.beginPath(); c.arc(1068, 178, 16, 0, 7); c.fill(); c.font = cfont(700, 26); c.fillText('已登入', 1094, 188);
        c.fillStyle = '#cfcbc3'; c.fillRect(574, 214, 662, 532);
        c.fillStyle = '#2a2f38'; c.fillRect(620, 252, 360, 26); const nr = Math.floor(17 * q.load); const Rr = rng(3);
        for (let r = 0; r < 17; r++) { const w = r % 6 === 5 ? 260 + Rr() * 120 : 520 + Rr() * 60; if (r < nr) { c.fillStyle = '#8b919b'; c.fillRect(620, 304 + r * 25, w, 9); } }
        c.restore(); }
      // report card
      if (q.dim > 0) { c.fillStyle = `rgba(4,6,10,${0.68 * q.dim})`; c.fillRect(0, 0, W, H); }
      if (q.card > 0) { c.save(); const cx = 640, cy = 410, e = q.card; c.translate(cx, cy); c.scale(0.85 + 0.15 * e, 0.85 + 0.15 * e); c.translate(-cx, -cy); c.globalAlpha = e;
        rrect(c, 150, 160, 980, 500, 26); c.fillStyle = '#0d1820'; c.fill(); c.strokeStyle = C.MODEL; c.lineWidth = 3; c.globalAlpha = e * 0.55; c.stroke(); c.globalAlpha = e;
        c.font = cfont(500, 32); c.fillStyle = '#9aa3b0'; c.fillText('回報', 220, 240);
        c.font = cfont(700, 100); c.fillStyle = C.MODEL; c.fillText(q.read ? '讀到 29 列' : '讀取中', 212, 380);
        const tx = 800, ty = 206, rh = 14.4; for (let r = 0; r < 29; r++) { const on = r < q.rows; c.fillStyle = on ? C.MODEL : '#24303c'; c.globalAlpha = e * (on ? 0.9 : 1); c.fillRect(tx, ty + r * rh, 270, 9); c.fillRect(tx - 34, ty + r * rh, 24, 9); }
        c.globalAlpha = e;
        if (q.ok > 0) { c.globalAlpha = e * q.ok; c.strokeStyle = OK; c.lineWidth = 7; c.beginPath(); c.arc(262, 540, 38, 0, 7); c.stroke(); c.beginPath(); c.moveTo(244, 541); c.lineTo(258, 556); c.lineTo(284, 525); c.stroke(); c.font = cfont(700, 46); c.fillStyle = OK; c.fillText('確認', 322, 556); }
        c.restore(); }
    }

    const q = { chat: 1, bub: 0, typed: 0, cur: 0, cmd: [0, 0], run: [0, 0], fold: 0, flap: 0, files: 0, brw: 0, load: 0, dim: 0, card: 0, read: 0, rows: 0, ok: 0 };
    const r2 = (x) => Math.round(x * 50) / 50;

    return {
      update(s) {
        const t = s.t; U.uT.value = t; dust.U.uT.value = t; bk.U.uT.value = t;
        let b = 0; for (let i = s.n - 1; i >= 0; i--) if (s.p[i] > 0) { b = i; break; }
        const tb = s.at(b);
        // ---- screen state
        q.bub = b > 0 ? 1 : r2(s.k(0, 2.9, 3.3));
        q.typed = b > 0 ? NM : Math.floor(NM * clamp((tb - 3.5) / 2.4));
        q.cur = b === 0 && tb > 3.3 ? (tb < 5.9 || Math.floor(t * 2.2) % 2 === 0 ? 1 : 0) : 0;
        q.chat = b === 0 ? 1 : 0.45;
        for (let i = 0; i < 2; i++) { const c = T1[i]; q.cmd[i] = b === 1 ? Math.floor(clamp((tb - c.t0 + c.dt) / c.dt, 0, CMD[i].length)) : b > 1 ? CMD[i].length : 0; q.run[i] = b > 1 ? 1 : b === 1 ? r2(clamp((tb - c.enter) / 0.25)) : 0; }
        q.fold = b > 1 ? 1 : b === 1 ? r2(E.out3(s.k(1, 2.95, 3.5, E.lin))) : 0;
        q.flap = b > 1 ? 1 : b === 1 ? r2(s.k(1, 3.6, 4.2)) : 0;
        q.files = b > 1 ? 1 : b === 1 ? r2(s.k(1, 4.0, 4.6)) : 0;
        q.brw = b > 1 ? 1 : b === 1 ? r2(E.out3(s.k(1, 7.0, 7.55, E.lin))) : 0;
        q.load = b > 1 ? 1 : b === 1 ? r2(s.k(1, 7.5, 8.6, E.lin)) : 0;
        q.dim = b === 2 ? r2(s.k(2, 0.3, 0.9)) : 0;
        q.card = b === 2 ? r2(E.out3(s.k(2, 0.5, 1.0, E.lin))) : 0;
        q.rows = b === 2 ? Math.floor(29 * s.k(2, 1.0, 2.6, E.lin)) : 0;
        q.read = b === 2 && tb >= 2.65 ? 1 : 0;
        q.ok = b === 2 ? r2(s.k(2, 3.3, 3.7)) : 0;
        scr.draw(JSON.stringify(q), (c, W, H) => draw(c, W, H, q));
        // ---- keyboard
        let glowSum = 0, gx0 = 0, gz0 = 0, gw = 0;
        for (let i = 0; i < NK; i++) { kD[i * 4] = 0; kD[i * 4 + 1] = 0; }
        if (b === 1) for (const e of seq) { const dt = tb - e.t; if (dt < 0) continue; const pr = dt < 0.05 ? dt / 0.05 : Math.max(0, 1 - (dt - 0.05) / 0.14); const gl = Math.exp(-dt * (e.big ? 1.6 : 2.6));
          kD[e.k * 4] = Math.max(kD[e.k * 4], pr); kD[e.k * 4 + 1] = Math.max(kD[e.k * 4 + 1], gl); glowSum += gl; gx0 += keys[e.k].x * gl; gz0 += keys[e.k].z * gl; gw += gl; }
        for (let i = 0; i < NK; i++) { const k = keys[i]; dummy.position.set(k.x, KY - 0.0026 * kD[i * 4], k.z); dummy.scale.set(k.w, KH, P_ - 0.0032); dummy.updateMatrix(); keyMesh.setMatrixAt(i, dummy.matrix); }
        keyMesh.instanceMatrix.needsUpdate = true; kDA.needsUpdate = true;
        const bl0 = b === 0 ? 0.25 : 0.35; keyM.uniforms.uBL.value = bl0; well.material.uniforms.uBL.value = bl0 * 0.35;
        if (gw > 0) R.light(2, { p: [gx0 / gw, 0.03, gz0 / gw], color: C.MODEL, I: 0.0016 * Math.min(glowSum, 2.5), soft: 0.002 }); else R.light(2, { color: C.MODEL, I: 0 });
        // ---- lights
        const bright = 0.75 + 0.55 * q.brw * (1 - q.dim) - 0.25 * q.dim;
        R.light(0, { color: '#bcd6ff', I: 0.03 * bright });
        ledU.value = q.ok * (0.85 + 0.15 * Math.sin(t * 3.0));
        R.light(4, { p: [0.014, 0.22, -0.14], color: OK, I: 0.0015 * q.ok, soft: 0.003 });
        cut(s); R.setCam(cam);
        // ---- overlay
        const on1 = b === 1 ? 1 - clamp(s.exit * 2) : 0;
        const fa = s.k(1, 8.0, 8.6) * on1, fb = s.k(1, 8.8, 9.4) * on1;
        lA.alpha = fa; lA.show(fa > 0 ? 1 : 0, { style: 'fade' }); barsA.forEach((p) => p.alpha(fa * 0.7));
        lB.alpha = fb; lB.show(fb > 0 ? 1 : 0, { style: 'fade' }); barsB.forEach((p, i) => p.alpha(fb * 0.55 * clamp((tb - 9.0 - i * 0.12) / 0.3)));
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
