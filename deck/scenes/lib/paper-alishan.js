// Helpers shared by the two 阿里山 scenes (forest = S4 tools, rail = S5 MCP/connector).
//   trunkGeo     faceted 紅檜 trunk: fluted, tapered, buttress flare, optional arched hollow (cut-paper facets)
//   fernGeo      a 蕨 clump of serrated frond cards
//   trackGeo     rails + sleepers along a polyline [[x,z],...] at a given gauge
//   handcar      the paper hand-car (the TOOL): vermilion deck, gold trim, bamboo pump lever, a slot for a slip
//   tag          a paper slip / sign with in-world text (Traditional Chinese)
//   rays         noon god-rays as additive translucent tissue strips
// Every frame stays a pure function of beat state; no runtime randomness.
import * as THREE from 'three';
import { rng } from '@engine/engine/util.js';
import { NOISE } from '@engine/engine/glsl.js';
import { P3 } from './kit.js';
import { paperMat, card, merge, V3 } from './paper.js';

// ---------------------------------------------------------------- giant cypress trunk (non-indexed → flat paper facets)
// hole: { at: angle (0 = +z, +π/2 = +x), half: half-width angle, top: arch height }
export function trunkGeo({ r = 1, h = 30, seed = 1, flutes = 9, seg = 26, rows = 30, flare = 0.6, taper = 0.45, lean = 0, hole = null } = {}) {
  const R = rng(seed), ph = R() * 6.28, ph2 = R() * 6.28, ph3 = R() * 6.28;
  const P = (i, j) => {
    const th = (i / seg) * Math.PI * 2, y = h * Math.pow(j / rows, 2.1);
    const tp = 1 - taper * Math.min(1, y / h);
    const fl = 1 + flare * Math.exp(-y / 0.9) * (0.55 + 0.45 * Math.sin(5 * th + ph));
    const fu = 1 + 0.07 * Math.sin(flutes * th + ph2 + y * 0.08) + 0.035 * Math.sin(17 * th + ph3 + y * 0.3);
    const rr = r * tp * fl * fu;
    return [Math.sin(th) * rr + lean * y, y, Math.cos(th) * rr];
  };
  const pos = [], uv = [];
  const angD = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
    if (hole) { const thc = ((i + 0.5) / seg) * Math.PI * 2, yc = h * Math.pow((j + 0.5) / rows, 2.1); const d = Math.abs(angD(thc, hole.at)) / hole.half; if (d < 1 && yc < hole.top * Math.sqrt(1 - d * d)) continue; }
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const u0 = i / seg, u1 = (i + 1) / seg, v0 = j / rows, v1 = (j + 1) / rows;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
// loose bark strips peeling off a trunk (layered paper)
export function barkStrips({ r = 1, h = 6, n = 8, seed = 3 } = {}) {
  const R = rng(seed), parts = [];
  for (let i = 0; i < n; i++) { const L = 1.2 + R() * h * 0.5, w = 0.08 + R() * 0.12; const s = card([[-w, 0], [w * 0.8, 0.05], [w * 0.4, L], [-w * 0.3, L * 0.97]], 0.006);
    const th = R() * Math.PI * 2, y = R() * h * 0.5; s.rotateX(-0.04 - R() * 0.06); s.translate(0, 0, r * (0.98 + R() * 0.05)); s.rotateY(th); s.translate(0, y, 0); parts.push(s); }
  return merge(parts);
}

// ---------------------------------------------------------------- fern clump
export function fernGeo({ n = 7, L = 0.8, seed = 9 } = {}) {
  const R = rng(seed), parts = [];
  for (let f = 0; f < n; f++) {
    const len = L * (0.7 + R() * 0.5), k = 9, pts = [[0, -0.012]];
    for (let i = 1; i <= k; i++) { const x = len * i / k, w = 0.13 * len * Math.pow(Math.sin(Math.PI * (i - 0.3) / k), 0.8); pts.push([x - len / k * 0.7, -w * 0.25], [x - len / k * 0.2, -w]); }
    pts.push([len * 1.04, 0]);
    for (let i = k; i >= 1; i--) { const x = len * i / k, w = 0.13 * len * Math.pow(Math.sin(Math.PI * (i - 0.3) / k), 0.8); pts.push([x - len / k * 0.2, w], [x - len / k * 0.7, w * 0.25]); }
    pts.push([0, 0.012]);
    const g = card(pts, 0.003); g.rotateX(-Math.PI / 2); g.rotateZ(0.3 + R() * 0.35); g.rotateY((f / n) * Math.PI * 2 + R() * 0.5); parts.push(g);
  }
  return merge(parts);
}

// ---------------------------------------------------------------- track along a polyline [[x,z],...]
export function trackGeo(pts, { gauge = 0.32, every = 0.16, railW = 0.026, railH = 0.034, sleeperW = 0.07, over = 0.11 } = {}) {
  const rails = [], sl = [];
  const seg = (ax, az, bx, bz, off) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-4, nx = -dz / L, nz = dx / L; const g = new THREE.BoxGeometry(L + 0.012, railH, railW);
    g.rotateY(-Math.atan2(dz, dx)); g.translate((ax + bx) / 2 + nx * off, 0.022 + railH / 2, (az + bz) / 2 + nz * off); return g; };
  for (let i = 0; i < pts.length - 1; i++) for (const s of [-1, 1]) rails.push(seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], s * gauge / 2));
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    while (acc <= L) { const t = acc / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t; const g = new THREE.BoxGeometry(sleeperW, 0.022, gauge + over * 2); g.rotateY(-Math.atan2(bz - az, bx - ax)); g.translate(x, 0.011, z); sl.push(g); acc += every; }
    acc -= L; }
  return { rails: merge(rails), sleepers: merge(sl) };
}
export const RAIL_TOP = 0.056;

// ---------------------------------------------------------------- the hand-car (the TOOL). Origin on the track centre, faces +x.
export function handcar(W, { gauge = 0.32 } = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  const red = paperMat(W, { color: '#b8412c', color2: '#cf5a38', trans: 0.2, mottle: 3 });
  const trim = paperMat(W, { color: '#e2b04a', trans: 0, gold: 1 });
  const dark = paperMat(W, { color: '#2a2422', color2: '#3a302a', trans: 0.05 });
  const bam = paperMat(W, { color: '#d1ad72', color2: '#b08a50', trans: 0.15, grain: 1.4 });
  const cream = paperMat(W, { color: '#f1e8d2', trans: 0.4 });
  const wr = 0.085, wy = RAIL_TOP + wr;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, gauge + 0.14), red); deck.position.y = wy + 0.06; body.add(deck);
  const top = new THREE.Mesh(card([[-0.31, -(gauge + 0.1) / 2], [0.31, -(gauge + 0.1) / 2], [0.31, (gauge + 0.1) / 2], [-0.31, (gauge + 0.1) / 2]], 0.004), trim); top.rotation.x = -Math.PI / 2; top.position.y = wy + 0.093; body.add(top);
  const inner = new THREE.Mesh(card([[-0.29, -(gauge + 0.06) / 2], [0.29, -(gauge + 0.06) / 2], [0.29, (gauge + 0.06) / 2], [-0.29, (gauge + 0.06) / 2]], 0.004), red); inner.rotation.x = -Math.PI / 2; inner.position.y = wy + 0.096; body.add(inner);
  const wheels = [];
  for (const x of [-0.21, 0.21]) for (const z of [-gauge / 2, gauge / 2]) { const w = new THREE.Group(); w.position.set(x, wy, z); body.add(w);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.03, 14), dark); disc.rotation.x = Math.PI / 2; w.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.036, 8), trim); hub.rotation.x = Math.PI / 2; w.add(hub);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(wr * 1.8, 0.012, 0.036), bam); w.add(spoke); wheels.push(w); }
  // A-frame + see-saw pump lever
  for (const z of [-0.07, 0.07]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.36, 5), bam); p.position.set(-0.02, wy + 0.27, z); body.add(p); }
  const lever = new THREE.Group(); lever.position.set(-0.02, wy + 0.45, 0); body.add(lever);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 5), bam); bar.rotation.z = Math.PI / 2; lever.add(bar);
  for (const x of [-0.31, 0.31]) { const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 5), red); grip.rotation.x = Math.PI / 2; grip.position.x = x; lever.add(grip); }
  // slip holder at the front: a cream backboard with gold rim
  const hold = new THREE.Mesh(card([[-0.1, 0], [0.1, 0], [0.1, 0.05], [-0.1, 0.05]], 0.01), cream); hold.rotation.y = Math.PI / 2; hold.position.set(0.25, wy + 0.09, 0); body.add(hold);
  const slot = new THREE.Vector3(0.2, wy + 0.2, 0);
  return {
    group: G, body, lever, wheels, slot, mats: { red, trim },
    roll(dist, pump = 1) { for (const w of wheels) w.rotation.z = -dist / wr; lever.rotation.z = Math.sin(dist * 7) * 0.32 * pump; body.position.y = Math.abs(Math.sin(dist * 22)) * 0.006 * pump; },
  };
}

// ---------------------------------------------------------------- a paper tag / slip with text
// ink: text colour. glow: emissive colour (cyan for the model's slips). Faces +z; origin = centre.
export function tag(ctx, W, str, { w = null, h = 0.16, size = 64, scale = 0.0021, color = '#f2e9d4', ink = '#2a241c', glow = null, glowK = 0.9, gold = 0, weight = 700, font = 'serif', gain = 1.3, trans = 0.5, depth = 0.01 } = {}) {
  const G = new THREE.Group();
  const tw = w ?? Math.max(0.18, [...str].reduce((a, c) => a + (/[ -~]/.test(c) ? 0.56 : 1), 0) * size * scale + 0.1);
  const pts = [[-tw / 2, -h / 2], [tw / 2, -h / 2], [tw / 2 + 0.008, h / 2 - 0.01], [tw / 2 - 0.01, h / 2], [-tw / 2, h / 2 + 0.006], [-tw / 2 - 0.01, h / 2 - 0.02]];
  const mat = paperMat(W, { color, color2: color, trans, gold, emit: glow, emitK: glow ? glowK : 0, mottle: 4 });
  const c = new THREE.Mesh(card(pts, depth), mat); G.add(c);
  const t = ctx.text(str, { size, weight, font, color: ink, align: 'center', valign: 'middle', shadow: 0 });
  const tg = t.in3D(scale, { gain }); tg.position.z = depth / 2 + 0.004; G.add(tg);
  return { group: G, text: t, mat, w: tw, show(a) { G.visible = a > 0.002; t.show(a, { style: 'fade', by: 'line', stagger: 0 }); } };
}

// ---------------------------------------------------------------- god-rays: translucent tissue strips of light (additive)
export function rays(W, list, { color = '#fff0c8', k = 0.5 } = {}) {
  const G = new THREE.Group();
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: W.U.uT, uC: { value: V3(color, k) }, uA: { value: 1 } },
    vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec2 vU; out vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${P3} in vec2 vU; in vec3 vW; out vec4 o; ${NOISE} uniform vec3 uC; uniform float uT,uA;
      void main(){ float x=vU.x, y=vU.y;
        float edge=smoothstep(0.,.28,x)*smoothstep(1.,.72,x);
        float cutx=vnoise(vec2(x*7.+vW.x*.3,1.7))*.5+.5;                       // fibrous tissue edge
        float len=smoothstep(0.,.55,y)*smoothstep(1.,.85,y);
        float shim=.75+.25*sin(uT*.6+vW.x*.7+y*3.);
        float streak=.7+.3*vnoise(vec2(x*18.,y*1.5+uT*.05));
        float a=edge*len*shim*streak*mix(.8,1.,cutx);
        o=vec4(uC*a*uA,1.); }` });
  for (const { p, w = 1.4, L = 22, rz = 0.35, ry = 0, k: kk = 1 } of list) {
    const g = new THREE.PlaneGeometry(w, L); g.translate(0, -L / 2, 0);
    const m = new THREE.Mesh(g, mat); m.position.set(...p); m.rotation.set(0, ry, rz); m.scale.x = kk; m.renderOrder = 6; G.add(m);
  }
  G.userData.mat = mat; return G;
}

// ---------------------------------------------------------------- a paper box whose faces all read as sheet (not cut edge):
// paperMat treats faces whose LOCAL normal isn't ±z as cream cut edges, so each face is its own plane mesh rotated into place.
export function paperBox(mat, w, h, d, { faces = 'pxnxpynypznz' } = {}) {
  const G = new THREE.Group();
  const F = { px: [d, h, [0, Math.PI / 2, 0], [w / 2, 0, 0]], nx: [d, h, [0, -Math.PI / 2, 0], [-w / 2, 0, 0]], py: [w, d, [-Math.PI / 2, 0, 0], [0, h / 2, 0]], ny: [w, d, [Math.PI / 2, 0, 0], [0, -h / 2, 0]], pz: [w, h, [0, 0, 0], [0, 0, d / 2]], nz: [w, h, [0, Math.PI, 0], [0, 0, -d / 2]] };
  for (const k of Object.keys(F)) { if (!faces.includes(k)) continue; const [a, b, r, p] = F[k]; const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b), mat); m.rotation.set(...r); m.position.set(...p); G.add(m); }
  return G;
}
