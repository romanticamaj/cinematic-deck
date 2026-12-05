// Paper-craft (紙紮 / paper diorama) kit shared by every scene of 《一隻紙做的鳥》.
// Everything is cut paper with thickness, paper grain, a light cream cut edge, wrap lighting and real
// translucency (light from behind glows through tissue paper), lit by ONE key light + an optional lantern.
//
//   const W = paperWorld(scene, { key, keyDir, keyI, sky, ground, fog, density, lamp, lampI, lampR });
//   const m = paperMat(W, { color, color2, trans, gold, emit, grain, sway, inst, ic });   // RawShaderMaterial
//   card(shape|points, depth)  ridge({...})  conifer({...})  broadleaf({...})  bambooStalk({...})
//   cloudCard({...})  backdrop(W, {...})  water(W, {...})  magpie(W, {...})  standee(W, key, {...})  blob(...)
//   scatter(geo, mat, n, fn)  → InstancedMesh (fn(i, R) returns {p,r,s,c})
// Pure functions of time only (uniform uT); no runtime randomness — use rng(seed) at build.
import * as THREE from 'three';
import { lin, rng } from '@engine/engine/util.js';
import { NOISE } from '@engine/engine/glsl.js';
import { P3 } from './kit.js';

export const V3 = (h, k = 1) => new THREE.Color(...lin(h)).multiplyScalar(k);
const vec = (a) => new THREE.Vector3(...a);

// ---------------------------------------------------------------- world lighting
export function paperWorld(scene, { key = '#ffe2b8', keyDir = [0.4, 0.6, 0.5], keyI = 2.2, sky = '#8aa0c8', ground = '#3a2f28', hemiI = 0.35,
  fog = '#9fb2c8', density = 0.02, lamp = '#ffb45e', lampI = 0, lampR = 2, lampP = [0, 1, 0] } = {}) {
  const U = {
    uKeyDir: { value: vec(keyDir).normalize() }, uKeyC: { value: V3(key, keyI) },
    uSkyC: { value: V3(sky, hemiI) }, uGndC: { value: V3(ground, hemiI) },
    uFogC: { value: V3(fog) }, uFogD: { value: density }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 },
    uLampP: { value: vec(lampP) }, uLampC: { value: V3(lamp, lampI) }, uLampR: { value: lampR },
  };
  return {
    U,
    set({ key: k, keyI: ki, keyDir: kd, sky: s, ground: g, hemiI: h, fog: f, density: d, lamp: l, lampI: li, lampR: lr, lampP: lp } = {}) {
      if (k || ki != null) U.uKeyC.value.copy(V3(k || '#ffffff', 1)).multiplyScalar(ki ?? 1);
      if (kd) U.uKeyDir.value.set(...kd).normalize();
      if (s) U.uSkyC.value.copy(V3(s, h ?? 0.35)); if (g) U.uGndC.value.copy(V3(g, h ?? 0.35));
      if (f) U.uFogC.value.copy(V3(f)); if (d != null) U.uFogD.value = d;
      if (l || li != null) U.uLampC.value.copy(V3(l || '#ffb45e', li ?? 1)); if (lr != null) U.uLampR.value = lr; if (lp) U.uLampP.value.set(...lp);
      return this;
    },
    tick(s, cam) { U.uT.value = s.t; U.uCam.value.copy(cam.position); },
  };
}

// ---------------------------------------------------------------- shading
export const PAPER_GLSL = `
uniform vec3 uKeyDir,uKeyC,uSkyC,uGndC,uFogC,uCam,uLampP,uLampC; uniform float uFogD,uT,uLampR;
float fiber(vec2 p){ float n=vnoise(p*38.)*.5+vnoise(p*95.+7.)*.3+vnoise(vec2(p.x*260.,p.y*30.))*.2; return n; }
vec3 paperShade(vec3 alb,vec3 N,vec3 P,float trans){
  vec3 V=normalize(uCam-P); if(dot(N,V)<0.) N=-N;
  float d=dot(N,uKeyDir); float wrap=max((d+.4)/1.4,0.); wrap*=wrap;
  vec3 amb=mix(uGndC,uSkyC,N.y*.5+.5);
  vec3 c=alb*(amb+uKeyC*wrap);
  float back=max(-dot(V,uKeyDir),0.); c+=alb*uKeyC*trans*(.25+.75*pow(back,3.))*max(-d,0.)*1.4;
  vec3 Lv=uLampP-P; float ld=length(Lv); vec3 L=Lv/max(ld,1e-4); float att=1./(1.+ld*ld/(uLampR*uLampR));
  float dl=dot(N,L); c+=alb*uLampC*att*(max((dl+.3)/1.3,0.)+max(-dl,0.)*trans*1.5);
  return c; }
vec3 fogit(vec3 c,vec3 P){ float z=length(P-uCam); float f=1.-exp(-uFogD*uFogD*z*z); return mix(c,uFogC,clamp(f,0.,1.)); }
`;

const VERT = (inst, ic) => `${P3}
in vec3 position,normal; in vec2 uv; ${inst ? 'in mat4 instanceMatrix;' : ''} ${ic ? 'in vec3 instanceColor;' : ''}
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uT,uSway;
out vec3 vW,vN,vNL,vL; out vec2 vUv; out vec3 vIC;
void main(){ mat4 M=modelMatrix${inst ? '*instanceMatrix' : ''}; vec4 w=M*vec4(position,1.);
  float h=max(position.y,0.); vec3 o=(M*vec4(0.,0.,0.,1.)).xyz;
  w.x+=uSway*h*h*.05*sin(uT*1.1+o.x*.35+o.z*.21); w.z+=uSway*h*h*.03*sin(uT*.8+o.x*.17);
  vW=w.xyz; vN=normalize(mat3(M)*normal); vNL=normal; vL=position; vUv=uv; vIC=${ic ? 'instanceColor' : 'vec3(1.)'};
  gl_Position=projectionMatrix*viewMatrix*w; }`;

// color/color2: the sheet colour varies between the two by a low-frequency mottling (hand-dyed paper).
// trans: 0 card stock … 1 tissue. gold: gold-foil trim along uv edges. emit: self-light (lantern paper) colour*k.
export function paperMat(W, { color = '#e9e1cf', color2 = null, trans = 0.25, gold = 0, emit = null, emitK = 0, grain = 1, sway = 0, inst = false, ic = false, edge = '#f3ecdc', side = THREE.DoubleSide, opacity = 1, mottle = 1.6 } = {}) {
  const u = { ...W.U, uC: { value: V3(color) }, uC2: { value: V3(color2 || color) }, uTrans: { value: trans }, uGold: { value: gold }, uEmit: { value: V3(emit || '#000000', emitK) },
    uGrain: { value: grain }, uSway: { value: sway }, uEdge: { value: V3(edge) }, uOp: { value: opacity }, uMot: { value: mottle } };
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, side, transparent: opacity < 1, depthWrite: opacity >= 1,
    vertexShader: VERT(inst, ic),
    fragmentShader: `${P3} in vec3 vW,vN,vNL,vL; in vec2 vUv; in vec3 vIC; out vec4 o; ${NOISE} ${PAPER_GLSL}
      uniform vec3 uC,uC2,uEmit,uEdge; uniform float uTrans,uGold,uGrain,uOp,uMot;
      void main(){
        float isEdge=1.-smoothstep(.35,.6,abs(vNL.z));                       // cut edge of an extruded card
        vec2 gp=vL.xy+vL.z*.7;
        float mo=vnoise(gp*uMot)*.6+vnoise(gp*uMot*3.1+3.)*.4;
        vec3 alb=mix(uC,uC2,smoothstep(.25,.8,mo))*vIC;
        alb*=1.+(fiber(gp+vL.zx*.5)-.5)*.16*uGrain;
        alb=mix(alb,uEdge,isEdge*.85);
        vec2 e=min(vUv,1.-vUv); float trim=(1.-smoothstep(.0,.035,min(e.x,e.y)))*uGold;
        vec3 N=normalize(vN); vec3 c=paperShade(alb,N,vW,uTrans*(1.-isEdge));
        if(trim>0.){ vec3 V=normalize(uCam-vW); vec3 H=normalize(uKeyDir+V); float sp=pow(max(dot(N,H),0.),24.); c=mix(c,vec3(1.,.72,.3)*(.35+uKeyC*(.4+2.5*sp)),trim); }
        c+=uEmit*(.85+.15*fiber(gp*.5));
        o=vec4(fogit(c,vW),uOp); }`,
  });
  return m;
}

// ---------------------------------------------------------------- geometry
// a flat cut-paper card with thickness from a THREE.Shape or [[x,y],...]
export function card(shape, depth = 0.012) {
  const S = Array.isArray(shape) ? new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y))) : shape;
  const g = new THREE.ExtrudeGeometry(S, { depth, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  // normalise cap uvs to 0..1 over the shape bbox (for gold trim)
  g.computeBoundingBox(); const bb = g.boundingBox, uv = g.getAttribute('uv'), pos = g.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x || 1), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y || 1));
  return g;
}
// merge non-indexed copies (position/normal/uv) — no addons dependency
export function merge(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const n = parts.reduce((a, g) => a + g.getAttribute('position').count, 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { const c = g.getAttribute('position').count; P.set(g.getAttribute('position').array, o * 3); N.set(g.getAttribute('normal').array, o * 3); const uv = g.getAttribute('uv'); if (uv) T.set(uv.array, o * 2); o += c; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  out.computeBoundingSphere(); return out;
}
const fbm1 = (R) => { const ph = [R() * 10, R() * 10, R() * 10, R() * 10]; return (x) => Math.sin(x * 1.3 + ph[0]) * 0.5 + Math.sin(x * 2.9 + ph[1]) * 0.27 + Math.sin(x * 6.1 + ph[2]) * 0.14 + Math.sin(x * 13.7 + ph[3]) * 0.07; };

// mountain / hill silhouette card: width w, peak height h, base at y=0 extended down by `below`
export function ridge({ w = 40, h = 8, seed = 1, rough = 1, peaks = 1.6, below = 6, steps = 120, depth = 0.04, flat = 0 } = {}) {
  const R = rng(seed), f = fbm1(R), pts = [[-w / 2, -below]];
  for (let i = 0; i <= steps; i++) { const t = i / steps, x = -w / 2 + w * t; const env = Math.pow(Math.sin(Math.PI * t), 0.6 + flat); const y = h * (0.55 * env + 0.45 * env * (0.5 + 0.5 * f(t * peaks * 6))) + rough * 0.18 * h * f(t * 40 + 3) * env; pts.push([x, Math.max(y, 0.02)]); }
  pts.push([w / 2, -below]); return card(pts, depth);
}
// cut-paper conifer: tiers of zig-zag triangles on two crossed cards (Chamaecyparis / 檜木-ish when tall)
export function conifer({ h = 4, r = 1.1, tiers = 5, seed = 2, trunk = 0.12, depth = 0.01 } = {}) {
  const R = rng(seed), pts = [[-trunk, 0], [-trunk, h * 0.16]];
  for (let i = 0; i < tiers; i++) { const t0 = i / tiers, y0 = h * (0.16 + 0.84 * t0), w = r * (1 - t0 * 0.78) * (0.9 + R() * 0.2); pts.push([-w, y0]); pts.push([-w * 0.32, y0 + h * 0.84 / tiers * 0.9]); }
  pts.push([0, h]); const right = pts.slice(1).reverse().map(([x, y]) => [-x, y]); const all = [...pts, ...right, [trunk, 0]];
  const a = card(all, depth), b = card(all, depth); b.rotateY(Math.PI / 2); return merge([a, b]);
}
// broadleaf crown: lumpy blob on two crossed cards + trunk
export function broadleaf({ h = 3, r = 1.4, seed = 3, trunk = 0.14, depth = 0.01 } = {}) {
  const R = rng(seed), f = fbm1(R), pts = [[-trunk, 0], [-trunk, h * 0.42]], cy = h - r, N = 40;
  for (let i = 0; i <= N; i++) { const a = Math.PI * 1.38 - (i / N) * Math.PI * 2.76; const rr = r * (0.82 + 0.18 * f(i * 0.6)) * (1 + 0.12 * Math.sin(i * 1.7)); pts.push([Math.cos(a) * rr * 1.1, cy + Math.sin(a) * rr]); }
  pts.push([trunk, h * 0.42], [trunk, 0]); const a = card(pts, depth), b = card(pts, depth); b.rotateY(Math.PI / 2); return merge([a, b]);
}
// a bamboo stalk: segmented cylinder with nodes, plus a few leaf cards near the top
export function bambooStalk({ h = 8, r = 0.07, seed = 4, leaves = 7 } = {}) {
  const R = rng(seed), parts = []; let y = 0;
  while (y < h) { const seg = 0.55 + R() * 0.25; const c = new THREE.CylinderGeometry(r * 0.96, r, seg * 0.97, 7, 1, true); c.translate(0, y + seg / 2, 0); parts.push(c); const nd = new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.03, 7); nd.translate(0, y + seg, 0); parts.push(nd); y += seg; }
  for (let i = 0; i < leaves; i++) { const L = 0.5 + R() * 0.4, W = 0.08; const lf = card([[0, 0], [L * 0.3, W], [L, 0], [L * 0.3, -W]], 0.004); lf.rotateZ(-0.5 - R() * 0.6); lf.rotateY(R() * Math.PI * 2); lf.translate(0, h * (0.55 + R() * 0.45), 0); parts.push(lf); }
  return merge(parts);
}
// a puffy cut-paper cloud
export function cloudCard({ w = 4, h = 1.3, seed = 5, depth = 0.02 } = {}) {
  const R = rng(seed), pts = [], N = 7; pts.push([-w / 2, 0]);
  for (let i = 0; i <= N; i++) { const t = i / N, cx = -w / 2 + w * t; const rr = h * (0.35 + 0.65 * Math.sin(Math.PI * t)) * (0.75 + R() * 0.3); for (let k = 0; k <= 6; k++) { const a = Math.PI - (k / 6) * Math.PI; pts.push([cx + Math.cos(a) * w / N * 0.62, Math.sin(a) * rr]); } }
  pts.push([w / 2, 0]); return card(pts, depth);
}
// instanced copies: fn(i, R) → { p:[x,y,z], r:[rx,ry,rz]|ry, s:number|[x,y,z], c:'#hex'|null }
export function scatter(geo, mat, n, fn, seed = 7) {
  const R = rng(seed), mesh = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let col = false;
  for (let i = 0; i < n; i++) { const d = fn(i, R); p.set(...d.p); const r = Array.isArray(d.r) ? d.r : [0, d.r || 0, 0]; q.setFromEuler(e.set(...r)); const sc = d.s ?? 1; if (Array.isArray(sc)) s.set(...sc); else s.setScalar(sc);
    m.compose(p, q, s); mesh.setMatrixAt(i, m); if (d.c) { mesh.setColorAt(i, new THREE.Color(...lin(d.c))); col = true; } }
  mesh.instanceMatrix.needsUpdate = true; if (col) mesh.instanceColor.needsUpdate = true; mesh.frustumCulled = false; return mesh;
}

// ---------------------------------------------------------------- painted paper sky (a big curved backdrop)
export function backdrop(W, { top = '#2b3a66', mid = '#7f8fb5', bottom = '#e8c9a0', horizon = 0.25, sun = null, sunDir = [0, 0.2, -1], sunSize = 0.05, sunColor = '#fff1d0', sunK = 3, stars = 0, radius = 400, grain = 1 } = {}) {
  const geo = new THREE.SphereGeometry(radius, 48, 24); const u = { ...W.U, uTop: { value: V3(top) }, uMid: { value: V3(mid) }, uBot: { value: V3(bottom) }, uHz: { value: horizon },
    uSunD: { value: vec(sunDir).normalize() }, uSunS: { value: sun ? sunSize : 0 }, uSunC: { value: V3(sunColor, sunK) }, uStars: { value: stars }, uGr: { value: grain } };
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: `${P3} in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform vec3 uCam; out vec3 vD; void main(){ vD=position; vec4 w=modelMatrix*vec4(position,1.); w.xyz+=uCam; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w*.9999; }`,
    fragmentShader: `${P3} in vec3 vD; out vec4 o; ${NOISE} uniform vec3 uTop,uMid,uBot,uSunD,uSunC; uniform float uHz,uSunS,uStars,uGr,uT;
      void main(){ vec3 d=normalize(vD); float y=d.y;
        float band=floor((y+.2)*14.+vnoise(d.xz*3.)*.8)/14.;                       // the sky is painted in torn horizontal strips
        float yy=mix(y,band,.55);
        vec3 c=yy>uHz?mix(uMid,uTop,smoothstep(uHz,.75,yy)):mix(uBot,uMid,smoothstep(-.1,uHz,yy));
        vec2 p=vec2(atan(d.x,-d.z)*2.,y*4.); c*=1.+(vnoise(p*40.)-.5)*.06*uGr+(vnoise(p*7.)-.5)*.05*uGr;
        if(uSunS>0.){ float a=acos(clamp(dot(d,uSunD),-1.,1.)); float disk=1.-smoothstep(uSunS*.96,uSunS,a); c=mix(c,uSunC,disk); c+=uSunC*.12*exp(-a*a/(uSunS*uSunS*40.)); }
        if(uStars>0.){ vec2 q=floor(p*90.); float h=fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); c+=vec3(1.,.95,.85)*step(.996,h)*uStars*(.6+.4*sin(uT*2.+h*40.))*smoothstep(.0,.3,y); }
        o=vec4(c,1.); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}

// ---------------------------------------------------------------- layered paper water (a flat sheet with cut ripples + moving highlights)
export function water(W, { size = [60, 60], color = '#2f6f86', color2 = '#8fd0d8', depth = '#0d2a3a', flow = [0, 0.4], y = 0, trans = 0.2 } = {}) {
  const geo = new THREE.PlaneGeometry(size[0], size[1], 1, 1); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const u = { ...W.U, uA: { value: V3(color) }, uB: { value: V3(color2) }, uD: { value: V3(depth) }, uFlow: { value: new THREE.Vector2(...flow) } };
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u,
    vertexShader: `${P3} in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${P3} in vec3 vW; out vec4 o; ${NOISE} ${PAPER_GLSL} uniform vec3 uA,uB,uD; uniform vec2 uFlow;
      void main(){ vec2 p=vW.xz; vec2 f=p-uFlow*uT;
        float r=vnoise(f*vec2(.35,1.4))*.7+vnoise(f*vec2(.9,3.))*.3;            // stacked cut strips of blue paper
        float strip=floor(r*5.)/5.; vec3 alb=mix(uD,uA,strip); alb=mix(alb,uB,smoothstep(.78,.82,r)*.8);
        alb*=1.+(fiber(p*.6)-.5)*.12;
        vec3 V=normalize(uCam-vW); vec3 R=reflect(-V,vec3(0.,1.,0.)); float sp=pow(max(dot(R,uKeyDir),0.),60.)*smoothstep(.6,.9,vnoise(f*2.));
        vec3 c=paperShade(alb,vec3(0.,1.,0.),vW,0.)+uKeyC*sp*.6;
        vec3 Lv=uLampP-vW; float ld=length(Lv); c+=uLampC*pow(max(dot(reflect(-V,vec3(0.,1.,0.)),Lv/ld),0.),30.)*.4/(1.+ld*ld/(uLampR*uLampR*4.));
        o=vec4(fogit(c,vW),1.); }` });
  return new THREE.Mesh(geo, m);
}

// ---------------------------------------------------------------- soft contact shadow
export function blob(r = 1, a = 0.5, color = '#000000') {
  const g = new THREE.PlaneGeometry(r * 2, r * 2); g.rotateX(-Math.PI / 2);
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { uA: { value: a }, uC: { value: V3(color) } },
    vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader: `${P3} in vec2 vU; out vec4 o; uniform float uA; uniform vec3 uC; void main(){ float d=length(vU-.5)*2.; o=vec4(uC,uA*pow(max(1.-d,0.),1.8)); }` });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = 0.005; mesh.renderOrder = 1; return mesh;
}

// ---------------------------------------------------------------- the 紙紮 Taiwan blue magpie (台灣藍鵲)
// Bamboo-strip skeleton + translucent blue tissue membranes + white-tipped long tail + red beak/feet + gold eye ring,
// lit from inside by its own little lantern (uGlow). Facing +x. pose(t, { flap, glow, tail, look }) per frame.
export function magpie(W, { scale = 1, glow = 1 } = {}) {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  const blue = paperMat(W, { color: '#1f5fbf', color2: '#3d86e0', trans: 0.9, emit: '#4fb8ff', emitK: 0, mottle: 3 });
  const white = paperMat(W, { color: '#f2efe6', trans: 0.7 });
  const black = paperMat(W, { color: '#14161c', color2: '#252a34', trans: 0.3 });
  const red = paperMat(W, { color: '#d2302a', trans: 0.4 });
  const bam = paperMat(W, { color: '#c9a46a', color2: '#a9824c', trans: 0.1, grain: 1.4 });
  const gold = paperMat(W, { color: '#e2b04a', trans: 0, gold: 1 });
  // body: a low-poly lathe (paper over ribs)
  const prof = [[0, -0.18], [0.12, -0.16], [0.2, -0.08], [0.22, 0.02], [0.18, 0.12], [0.1, 0.18], [0, 0.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeo = new THREE.LatheGeometry(prof, 8); bodyGeo.rotateZ(-Math.PI / 2); bodyGeo.scale(1.5, 0.9, 0.85);
  body.add(new THREE.Mesh(bodyGeo, blue));
  // head (black), white belly patch
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), black); head.position.set(0.34, 0.12, 0); head.scale.set(1.1, 1, 0.95); body.add(head);
  const belly = new THREE.Mesh(card([[0, 0], [0.22, -0.02], [0.3, 0.08], [0.18, 0.12], [0, 0.1]], 0.01), white); belly.position.set(-0.05, -0.12, 0.13); belly.rotation.y = 0.1; body.add(belly);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 5), red); beak.rotation.z = -Math.PI / 2; beak.position.set(0.52, 0.1, 0); body.add(beak);
  for (const zs of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 5, 12), gold); ring.position.set(0.41, 0.16, 0.12 * zs); ring.rotation.y = Math.PI / 2 * 0 + (zs > 0 ? 0 : Math.PI); body.add(ring);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.024, 14), black); eye.position.set(0.41, 0.16, 0.127 * zs); if (zs < 0) eye.rotation.y = Math.PI; body.add(eye);
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.007, 8), new THREE.MeshBasicMaterial({ color: V3('#ffffff', 3) })); hl.position.set(0.418, 0.168, 0.129 * zs); if (zs < 0) hl.rotation.y = Math.PI; body.add(hl); }
  // bamboo ribs visible over the body
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.17 - Math.abs(i - 2) * 0.03, 0.006, 4, 16), bam); t.rotation.y = Math.PI / 2; t.position.x = -0.22 + i * 0.12; t.scale.set(1, 0.9, 0.85); body.add(t); }
  // wings: hinged cards with bamboo struts
  const wingPts = [[0, 0], [-0.1, 0.55], [-0.32, 0.75], [-0.5, 0.62], [-0.42, 0.3], [-0.3, 0]];
  const mkWing = (zs) => { const piv = new THREE.Group(); piv.position.set(0.02, 0.08, 0.1 * zs); const w = new THREE.Mesh(card(wingPts, 0.008), blue); w.rotation.x = zs > 0 ? -Math.PI / 2 : Math.PI / 2; piv.add(w);
    for (const [x, y] of [[-0.1, 0.55], [-0.32, 0.75], [-0.5, 0.62]]) { const len = Math.hypot(x, y); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 4), bam); s.position.set(x / 2, y / 2, 0.006); s.rotation.z = Math.atan2(y, x) - Math.PI / 2; w.add(s); }
    const tip = new THREE.Mesh(card([[-0.32, 0.75], [-0.5, 0.62], [-0.44, 0.5], [-0.3, 0.62]], 0.009), white); tip.position.z = 0.002; w.add(tip);
    body.add(piv); return piv; };
  const wL = mkWing(1), wR = mkWing(-1);
  // tail: two long strips with white tips
  const tail = new THREE.Group(); tail.position.set(-0.3, 0.02, 0); body.add(tail);
  for (const zs of [-1, 1]) { const strip = new THREE.Mesh(card([[0, -0.05], [-1.05, -0.07], [-1.05, 0.07], [0, 0.05]], 0.008), blue); strip.rotation.x = -Math.PI / 2; strip.position.z = 0.03 * zs; strip.rotation.y = 0.05 * zs; tail.add(strip);
    const tipT = new THREE.Mesh(card([[-1.05, -0.07], [-1.3, -0.08], [-1.32, 0.08], [-1.05, 0.07]], 0.009), white); tipT.rotation.x = -Math.PI / 2; tipT.position.z = 0.03 * zs + 0.002; tipT.rotation.y = 0.05 * zs; tail.add(tipT);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.3, 4), bam); sp.rotation.z = Math.PI / 2; sp.position.set(-0.65, 0.006, 0.03 * zs); tail.add(sp); }
  // legs
  for (const zs of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4), red); l.position.set(0.02, -0.25, 0.06 * zs); body.add(l); }
  // inner lantern: a small emissive core you can see through the tissue
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: V3('#8fd8ff', 6) })); core.position.set(0.0, 0.02, 0); body.add(core);
  G.scale.setScalar(scale);
  const skinMats = [blue, white, black, red]; skinMats.forEach((m) => { m.transparent = true; });
  const api = {
    group: G, body, core, mats: { blue, white, black },
    // 0 = bare bamboo frame … 1 = fully papered
    skin(k) { skinMats.forEach((m) => { m.uniforms.uOp.value = k; m.depthWrite = k > 0.98; m.visible = k > 0.01; }); return api; },
    // flap 0..1 amplitude, glow 0..1 inner lantern, t time
    pose(t, { flap = 0, glow: gl = 1, tail: tl = 0, bob = 1, fold = 0 } = {}) {
      const a = Math.sin(t * 9) * 0.9 * flap; const spread = (1 - fold);
      wL.rotation.x = -(0.15 + 1.1 * fold) + a * spread; wR.rotation.x = (0.15 + 1.1 * fold) - a * spread;
      wL.rotation.z = wR.rotation.z = -0.15 * fold;
      tail.rotation.z = 0.15 + tl + Math.sin(t * 2.3) * 0.04; body.position.y = Math.sin(t * 1.7) * 0.03 * bob + (flap > 0 ? -a * 0.05 : 0);
      core.material.color.copy(V3('#8fd8ff', 6 * gl)); core.visible = gl > 0.01;
      blue.uniforms.uEmit.value.copy(V3('#4fb8ff', 0.55 * gl));
      return api;
    },
  };
  api.pose(0, { glow });
  return api;
}

// ---------------------------------------------------------------- a paper standee from an embedded PNG (window.__ASSETS[key])
// The card has a front (the art), a cream back, and a cut edge suggested by darkening the alpha rim. Bottom-centre is the origin.
const texCache = {};
export function assetTex(key) {
  if (texCache[key]) return texCache[key];
  const src = (typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[key]) || null;
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (src) { const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; }; img.src = src; }
  texCache[key] = t; return t;
}
export function standee(W, key, { h = 1.75, aspect = 0.5, trans = 0.15 } = {}) {
  const w = h * aspect, geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
  const tex = assetTex(key);
  const u = { ...W.U, uTex: { value: tex }, uTrans: { value: trans }, uFlip: { value: 0 }, uSway: { value: 0 } };
  const frag = (back) => `${P3} in vec3 vW,vN,vNL,vL; in vec2 vUv; in vec3 vIC; out vec4 o; ${NOISE} ${PAPER_GLSL} uniform sampler2D uTex; uniform float uTrans,uFlip;
    void main(){ vec2 uv=vec2(mix(vUv.x,1.-vUv.x,uFlip),vUv.y); ${back ? 'uv.x=1.-uv.x;' : ''} vec4 t=texture(uTex,uv); if(t.a<.5) discard;
      float rim=smoothstep(.5,.9,t.a);
      vec3 alb=${back ? 'vec3(.86,.82,.74)' : 'pow(t.rgb,vec3(2.2))'}; alb*=1.+(fiber(vL.xy*.7)-.5)*.1; alb=mix(vec3(.93,.9,.82),alb,rim);
      vec3 c=paperShade(alb,normalize(vN),vW,uTrans); o=vec4(fogit(c,vW),1.); }`;
  const mk = (back) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, side: back ? THREE.BackSide : THREE.FrontSide, vertexShader: VERT(false, false), fragmentShader: frag(back) });
  const G = new THREE.Group(), front = new THREE.Mesh(geo, mk(false)), back = new THREE.Mesh(geo, mk(true)); G.add(front, back);
  // contact shadow
  const sh = blob(w * 0.55, 0.45); G.add(sh);
  return { group: G, front, u, flip(f) { u.uFlip.value = f ? 1 : 0; }, shadow: sh };
}
