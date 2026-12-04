// Scene 6 · 同一顆大腦，不同身體. An architectural cross-section in glass: one glowing cyan core (the model) is carried
// from a chat window into a one-folder room, then shown in three bodies side by side (chat / one-folder room / a whole
// workstation) with a data-driven comparison card; finally a split screen: laptop powers off, cloud rack keeps going.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, std, glow, V } from './lib/kit.js';
import { C } from './lib/palette.js';
import { glassBox, makeCore, contact } from './lib/building-kit.js';
import { PRODUCTS, PRODUCT_COLS } from './lib/building-products.js';

const S = byId('bodies');
const CX = -10, RX = -1, WX = 9.5, SX = 36; // chat, cowork room, workstation, split-screen set

// two boxes → one geometry (folder body + tab)
function folderGeo(w = 0.9, h = 0.62, d = 0.1) {
  const a = new THREE.BoxGeometry(w, h, d).toNonIndexed(); const b = new THREE.BoxGeometry(w * 0.36, h * 0.16, d).toNonIndexed(); b.translate(-w * 0.32, h * 0.58, 0);
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const A = a.getAttribute(k).array, B = b.getAttribute(k).array; const o = new Float32Array(A.length + B.length); o.set(A); o.set(B, A.length); g.setAttribute(k, new THREE.BufferAttribute(o, 3)); }
  g.translate(0, h / 2, 0); return g;
}

export const bodies = {
  id: 'bodies', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: 'night', fov: 34, look: { exposure: 1.05, bloom: 0.85, threshold: 0.95, contrast: 1.1, saturation: 0.96, vignette: 0.4, grain: 0.03, halation: 0.35, warm: -0.05, lift: [0.006, 0.01, 0.024] } });
    st.sky.U.uStars.value = 0.35; st.sky.U.uHor.value.set(...V('#0d1532').toArray()); st.sky.U.uMid.value.set(...V('#0a1230').toArray()); st.sky.U.uGlowC.value.set(...V('#1b2350').toArray());
    const { scene, cam } = st;
    const L = lights(scene, { sky: '#3a4f8f', ground: '#07080d', sun: '#a9bfff', sunI: 0.45, hemiI: 0.3, dir: [-0.35, 0.85, 0.4], fog: '#0d1532', density: 0.028 });
    const U = L.U;

    // ---- floor: dark polished concrete, 2 m architectural grid, light pools + glossy reflections of every glow
    const NLP = 8; const fU = { ...U, uLP: { value: Array.from({ length: NLP }, () => new THREE.Vector3(0, -50, 0)) }, uLC: { value: Array.from({ length: NLP }, () => new THREE.Vector3()) } };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: fU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform vec3 uLP[${NLP}],uLC[${NLP}]; ${NOISE} ${LIT_GLSL}
        void main(){ vec2 p=vW.xz; float n=fbm(p*.3)*.7+vnoise(p*5.)*.3; vec3 alb=vec3(.05,.055,.065)*(.7+.6*n);
          vec2 g=abs(fract(p/2.+.5)-.5); float line=smoothstep(.485,.5,max(g.x,g.y)); alb*=1.-line*.45;
          vec3 N=normalize(vec3((vnoise(p*3.)-.5)*.03,1.,(vnoise(p*3.+7.)-.5)*.03)); vec3 c=shade(alb,N,vW)*.6;
          vec3 V=normalize(uCam-vW); vec3 R=reflect(-V,N); float rough=.55+.45*n;
          for(int i=0;i<${NLP};i++){ vec3 Lv=uLP[i]-vW; float d2=dot(Lv,Lv); vec3 l=normalize(Lv);
            c+=alb*uLC[i]*max(l.y,0.)*3./(1.+d2*.6);
            c+=uLC[i]*pow(max(dot(R,l),0.),40.+120.*(1.-rough))*(.35+.4*(1.-rough))/(1.+d2*.03); }
          c+=uSkyC*.05*pow(1.-max(V.y,0.),5.);
          o=vec4(fogit(c,vW),1.); }` }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const glows = []; // {p:Vector3, c:Vector3} updated per frame
    const setGlow = (i, p, col, k) => { fU.uLP.value[i].copy(p); fU.uLC.value[i].set(col.r * k, col.g * k, col.b * k); };

    const gl = (size, o) => { const b = glassBox(size, { fogC: U.uFogC.value, fogD: 0.03, ...o }); return b; };
    const concrete = std('#8d9099', { roughness: 0.85 }), dark = std('#1a1c22', { roughness: 0.6, metalness: 0.2 }), metal = std('#4b505a', { roughness: 0.35, metalness: 0.85 });
    const label = (str, color = '#dfe8f5', size = 64) => { const t = ctx.text(str, { size, weight: 600, color, align: 'center', valign: 'middle', shadow: 0, tracking: 0.02 }); const g = t.in3D(0.01, { gain: 1.6 }); return { t, g }; };

    // ================= body 1: the chat window (a floating glass panel with an input bar)
    const chat = new THREE.Group(); chat.position.set(CX, 0, 0); scene.add(chat);
    const cb = gl([3.8, 2.7, 1.1], { edgeI: 2.6, body: 0.05 }); cb.mesh.position.set(0, 2.55, 0); chat.add(cb.mesh);
    const bar = gl([3.2, 0.34, 0.3], { edgeI: 1.6, body: 0.12, tint: '#a8c4ff' }); bar.mesh.position.set(0, 1.55, 0.25); chat.add(bar.mesh);
    const caret = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.02), glow('#e8f2ff', 4)); caret.position.set(-1.35, 1.55, 0.41); chat.add(caret);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.025, 0.9), glow('#9fb8e8', 1.2)); topBar.position.set(0, 3.62, 0); chat.add(topBar);
    const bubH = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 0.05), glow(C.HUMAN, 2.2)); bubH.position.set(0.95, 3.25, 0.35); chat.add(bubH);
    const bubM = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 0.05), glow(C.MODEL, 1.8)); bubM.position.set(-0.8, 2.0, 0.35); chat.add(bubM);
    const chatShadow = contact(4.4, 1.8, { strength: 0.55 }); chat.add(chatShadow.mesh);
    const lChat = label('Chat'); lChat.g.position.set(0, 4.35, 0); chat.add(lChat.g);

    // ================= body 2: Cowork room — glass room, one lit folder
    const room = new THREE.Group(); room.position.set(RX, 0, 0); scene.add(room);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 4.8), concrete); slab.position.y = 0.09; room.add(slab);
    const rg = gl([6.2, 3.0, 4.6], { edgeI: 2.2 }); rg.mesh.position.set(0, 1.68, 0); room.add(rg.mesh);
    const fg = folderGeo(); const folderMat = std('#2a2d35', { roughness: 0.7 });
    const roomFolders = []; [[-1.9, -1.0], [0, -1.0], [1.9, -1.0], [-1.9, 1.0], [0, 1.0], [1.9, 1.0]].forEach(([x, z], i) => {
      const lit = i === 4; const m = lit ? std('#3a2a1a', { roughness: 0.5, emissive: V(C.HUMAN, 1), emissiveIntensity: 0 }) : folderMat;
      for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(fg, m); f.position.set(x - 0.05 + k * 0.05, 0.18, z - 0.18 + k * 0.18); f.rotation.y = 0.0; room.add(f); }
      roomFolders.push({ m, lit });
    });
    const roomLitMat = roomFolders[4].m;
    const beamU = { uA: { value: 0 }, uC: { value: V(C.MODEL, 1) } };
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12, 1, true), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vUv; out vec4 o; uniform float uA; uniform vec3 uC; void main(){ float e=sin(vUv.x*3.14159); o=vec4(uC*uA*(.6+e*1.6),1.); }` }));
    scene.add(beam); const UP = new THREE.Vector3(0, 1, 0), dirV = new THREE.Vector3();
    const roomWarm = new THREE.PointLight(V(C.HUMAN), 0, 0, 2); roomWarm.position.set(0, 1.0, 1.2); room.add(roomWarm);
    const lRoom = label('Cowork'); lRoom.g.position.set(0, 3.75, 0); room.add(lRoom.g);

    // ================= body 3: a whole workstation — desk, tower, monitor, shelves of folders
    const ws = new THREE.Group(); ws.position.set(WX, 0, 0); scene.add(ws);
    const slab2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 5.4), concrete); slab2.position.y = 0.09; ws.add(slab2);
    const wg = gl([7.4, 3.4, 5.2], { edgeI: 2.2 }); wg.mesh.position.set(0, 1.88, 0); ws.add(wg.mesh);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1.3), std('#5a4a3c', { roughness: 0.55 })); desk.position.set(-0.6, 1.0, 0.6); ws.add(desk);
    for (const [x, z] of [[-2.1, 0.05], [0.9, 0.05], [-2.1, 1.15], [0.9, 1.15]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.06), metal); l.position.set(x, 0.59, z); ws.add(l); }
    const mon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.05), dark); mon.position.set(-0.6, 1.62, 0.2); ws.add(mon);
    const screenM = new THREE.MeshBasicMaterial({ color: V('#9cc4ff', 1.2), fog: true }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), screenM); scr.position.set(-0.6, 1.62, 0.23); ws.add(scr);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), metal); stand.position.set(-0.6, 1.12, 0.2); ws.add(stand);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.2, 1.1), dark); tower.position.set(1.55, 0.78, 0.7); ws.add(tower);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.9, 0.03), glow(C.MODEL, 3)); led.position.set(1.27, 0.85, 1.26); ws.add(led);
    const shelfM = std('#3b3f49', { roughness: 0.6, metalness: 0.3 });
    const wsFolders = []; let fi = 0;
    for (let r = 0; r < 3; r++) { const sh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 0.6), shelfM); sh.position.set(0, 0.65 + r * 0.95, -2.15); ws.add(sh);
      for (let c = 0; c < 6; c++) { const m = std('#3a2a1a', { roughness: 0.5, emissive: V(C.HUMAN, 1), emissiveIntensity: 0 }); const f = new THREE.Mesh(fg, m); f.scale.setScalar(0.8); f.position.set(-2.7 + c * 1.08, 0.68 + r * 0.95, -2.15); ws.add(f); wsFolders.push({ m, d: ((c * 7 + r * 3) % 18) / 18, i: fi++ }); } }
    for (let c = 0; c < 4; c++) { const m = std('#3a2a1a', { roughness: 0.5, emissive: V(C.HUMAN, 1), emissiveIntensity: 0 }); const f = new THREE.Mesh(fg, m); f.position.set(2.6, 0.18, -0.9 + c * 0.55); f.rotation.y = Math.PI / 2; ws.add(f); wsFolders.push({ m, d: (c * 5 % 4) / 4 * 0.9, i: fi++ }); }
    const wsWarm = new THREE.PointLight(V(C.HUMAN), 0, 0, 2); wsWarm.position.set(0, 2.2, -1.2); ws.add(wsWarm);
    const lWs = label('Claude Code / Codex'); lWs.g.position.set(0, 4.15, 0); ws.add(lWs.g);
    ws.add(contact(3.8, 2.0, { strength: 0.5, y: 0.19 }).mesh);

    // ================= the cores: 0 travels chat→room; 1 (chat) and 2 (workstation) appear in beat 2; 3 laptop, 4 rack
    const cores = [0, 1, 2, 3, 4].map((i) => { const c = makeCore({ r: i >= 3 ? 0.34 : 0.42, light: 10, halo: 3.0, seed: i * 3.1 }); scene.add(c.g); return c; });
    const P_CHAT = new THREE.Vector3(CX, 2.62, 0), P_ROOM = new THREE.Vector3(RX, 2.25, 0.2), P_WS = new THREE.Vector3(WX - 0.6, 2.55, 0.5);

    // ================= split screen set (beat 3): left laptop on a table, right a server rack
    const split = new THREE.Group(); split.position.set(SX, 0, 0); scene.add(split);
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 1.6), std('#5a4a3c', { roughness: 0.55 })); table.position.set(-3.6, 1.0, 0); split.add(table);
    for (const [x, z] of [[-4.9, -0.6], [-2.3, -0.6], [-4.9, 0.6], [-2.3, 0.6]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 0.07), metal); l.position.set(x, 0.5, z); split.add(l); }
    const lap = new THREE.Group(); lap.position.set(-3.6, 1.05, 0.1); split.add(lap);
    const lapBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 1.15), metal); lapBase.position.y = 0.025; lap.add(lapBase);
    const lid = new THREE.Group(); lid.position.set(0, 0.05, -0.56); lid.rotation.x = -0.28; lap.add(lid);
    const lidB = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 0.035), metal); lidB.position.y = 0.55; lid.add(lidB);
    const lapScrM = new THREE.MeshBasicMaterial({ color: V('#a9c8ff', 1.6) }); const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.96), lapScrM); lapScr.position.set(0, 0.56, 0.02); lid.add(lapScr);
    const lapLight = new THREE.PointLight(V('#a9c8ff'), 0, 0, 2); lapLight.position.set(0, 0.7, 0.6); lap.add(lapLight);
    const lamp = new THREE.PointLight(V(C.HUMAN), 3.5, 0, 2); lamp.position.set(-5.5, 2.6, 1.0); split.add(lamp);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.32, 20, 1, true), std('#2a2622', { roughness: 0.8, side: THREE.DoubleSide })); lampShade.position.set(-4.75, 1.62, -0.35); split.add(lampShade);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), glow(C.HUMAN, 6)); lampBulb.position.set(-4.75, 1.5, -0.35); split.add(lampBulb);
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), metal); lampPole.position.set(-4.75, 1.34, -0.35); split.add(lampPole);
    split.add(Object.assign(contact(3.6, 2.2, { strength: 0.6 }).mesh, {}));
    const rackU = { uT: { value: 0 }, uOn: { value: 1 } };
    const rackFront = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: rackU,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vUv; out vec4 o; uniform float uT,uOn; ${NOISE}
        void main(){ vec2 g=vec2(vUv.x,vUv.y*16.); vec2 id=floor(g), f=fract(g); float unit=step(.08,f.y)*step(f.y,.92);
          vec3 c=vec3(.018,.02,.026)*(.6+.4*unit)+vec3(.02)*smoothstep(.04,.0,abs(f.y-.5))*0.;
          for(int k=0;k<6;k++){ vec2 lp=vec2(.62+float(k)*.055,.5); float h=hash12(id+vec2(float(k)*3.1,0.)); float on=step(.5,fract(h*7.+floor(uT*(2.+h*5.))*.37*h));
            float d=length((vec2(vUv.x,f.y)-lp)*vec2(1.,.12)); vec3 lc=mix(vec3(.4,1.,.6),vec3(.37,.83,.9),step(.6,h)); c+=lc*smoothstep(.012,.0,d)*on*6.*uOn; }
          c+=vec3(.06,.07,.09)*smoothstep(.02,.0,abs(vUv.x-.08))*unit;
          o=vec4(c,1.); }` });
    const mkRack = (x, z, front = true) => { const r = new THREE.Group(); r.position.set(x, 0, z); const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.6, 1.1), dark); b.position.y = 1.3; r.add(b);
      if (front) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.45), rackFront); f.position.set(0, 1.3, 0.556); r.add(f); } split.add(r); return r; };
    mkRack(3.6, 0); mkRack(5.0, -0.2); mkRack(2.2, -0.2); mkRack(6.6, -1.2); mkRack(0.9, -1.4);
    const coolTop = new THREE.PointLight(V('#7fb0ff'), 6, 0, 2); coolTop.position.set(3.6, 3.6, 2.2); split.add(coolTop);
    split.add(contact(6.5, 2.4, { strength: 0.5 }).mesh).children.at(-1).position.set(3.6, 0.012, 0);
    const P_LAP = new THREE.Vector3(SX - 3.6, 2.05, 0.75), P_RACK = new THREE.Vector3(SX + 3.6, 2.05, 0.95);

    // soft overhead light shafts, one per body: museum lighting, haze depth
    const shaftM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: V('#8fa8ff', 0.07) } },
      vertexShader: `${P3} in vec3 position,normal; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; uniform mat3 normalMatrix; out vec3 vN,vV; out vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${P3} in vec3 vN,vV; in vec2 vUv; out vec4 o; uniform vec3 uC; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),2.); float g=smoothstep(0.,.35,vUv.y)*smoothstep(1.,.55,vUv.y); o=vec4(uC*f*g,1.); }` });
    for (const [x, z, r] of [[CX, 0, 2.6], [RX, 0, 3.6], [WX, 0, 4.2], [SX - 3.6, 0, 2.4], [SX + 3.6, 0, 2.8]]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r, 9, 40, 1, true), shaftM); sh.position.set(x, 4.5, z); sh.renderOrder = 7; scene.add(sh); }
    const dust = makeParticles({ count: 500, box: [60, 8, 26], center: [8, 4, -2], size: [0.02, 0.06], color: '#9fb8ff', intensity: 1.6, seed: 5, drift: [0.1, 0.05, 0], twinkle: 0.6 });
    scene.add(dust.mesh);

    // ---- camera
    const cut = rig(cam, [
      { p: [CX + 2.2, 3.4, 8.8], t: [CX - 1.3, 2.45, 0], fov: 34 },
      { p: [RX + 3.2, 5.6, 9.5], t: [RX - 1.3, 1.25, 0], fov: 36 },
      { p: [0.8, 7.2, 25], t: [0.2, 1.7, 0], fov: 36, ease: 3.2 },
      { p: [SX, 3.5, 10.2], t: [SX, 0.95, 0], fov: 38, ease: 2.2 },
    ], { drift: (s, P, T) => {
      const pc = s.k(2, 6.0, 8.5, E.io3) * (1 - s.k(3, 0, 1.2, E.io3)); P.x += pc * 8.2; P.z += pc * 15; P.y += pc * 3; T.x += pc * 9.3; T.y -= pc * 0.2;
      P.x += Math.sin(s.t * 0.19) * 0.35; P.y += Math.sin(s.t * 0.15) * 0.12; } });

    // ---- overlay: comparison card (beat 2 after ~6 s) and split-screen titles (beat 3)
    const ov = st.ov, kx = 1100, ky = 156, kw = 730, rowH = 62;
    const colX = [kx + 34, kx + 236, kx + 448, kx + 556];
    const card = ov.add(new ctx.Panel({ x: kx, y: ky, w: kw, h: 78 + rowH * PRODUCTS.length + 18, r: 14, color: '#0a0d18', fill: 0.74, stroke: '#ffffff', strokeW: 1, strokeA: 0.14, shadow: 0.5, order: 16 }));
    const cardBar = ov.add(new ctx.Panel({ x: kx, y: ky, w: kw, h: 4, r: 2, color: C.MODEL, order: 17 }).hdr(1.2));
    const heads = PRODUCT_COLS.map((h, i) => ov.add(ctx.text(h, { x: colX[i + 1], y: ky + 44, size: 21, weight: 500, color: '#9aa1b2', tracking: 0.08, valign: 'middle', order: 17, shadow: 0 })));
    const rows = PRODUCTS.map((p, r) => {
      const y = ky + 78 + rowH * r + rowH / 2;
      const line = ov.add(new ctx.Panel({ x: kx + 24, y: y - rowH / 2, w: kw - 48, h: 1, color: '#ffffff', fill: 0.12, order: 17 }));
      const dot = ov.add(new ctx.Panel({ x: colX[0] - 2, y: y - 5, w: 10, h: 10, r: 5, color: C.MODEL, order: 17 }).hdr(1.6));
      const name = ov.add(ctx.text(p.name, { x: colX[0] + 20, y, size: 26, weight: 700, color: C.INK, valign: 'middle', order: 17, shadow: 0 }));
      const cells = p.cells.map((c, i) => ov.add(ctx.text(c, { x: colX[i + 1], y, size: 25, weight: 500, color: '#d7dae3', valign: 'middle', order: 17, shadow: 0 })));
      return { line, dot, name, cells };
    });
    const split0 = ov.add(new ctx.Panel({ x: 959, y: 120, w: 2, h: 560, color: '#ffffff', fill: 0.35, order: 16 }));
    const tL = ov.add(ctx.text('你的電腦', { x: 480, y: 168, size: 30, weight: 500, color: C.HUMAN, align: 'center', valign: 'middle', tracking: 0.1, order: 17 }));
    const tR = ov.add(ctx.text('雲端', { x: 1440, y: 168, size: 30, weight: 500, color: C.MODEL, align: 'center', valign: 'middle', tracking: 0.1, order: 17 }));
    const sL = ov.add(ctx.text('關機就停', { x: 480, y: 236, size: 56, weight: 700, font: 'serif', color: '#c9ccd6', align: 'center', valign: 'middle', order: 17 }));
    const sR = ov.add(ctx.text('繼續做', { x: 1440, y: 236, size: 56, weight: 700, font: 'serif', color: C.INK, align: 'center', valign: 'middle', order: 17 }));
    const sh = shell(ctx, st, 'bodies');
    const tmp = new THREE.Vector3(), cM = V(C.MODEL), cH = V(C.HUMAN);

    return {
      update(s) {
        const t = s.t; U.uT.value = t; dust.U.uT.value = t; rackU.uT.value = t;
        // core 0: chat → room in beat 1
        const fly = s.k(1, 0.3, 2.7, E.io3);
        tmp.lerpVectors(P_CHAT, P_ROOM, fly); tmp.y += Math.sin(fly * Math.PI) * 1.6; tmp.y += Math.sin(t * 1.3) * 0.05;
        cores[0].g.position.copy(tmp); cores[0].set(1, 0, t);
        const a1 = s.k(2, 1.2, 2.6, E.out3), a2 = s.k(2, 1.9, 3.3, E.out3);
        cores[1].g.position.copy(P_CHAT).setY(P_CHAT.y + Math.sin(t * 1.3 + 2) * 0.05); cores[1].g.scale.setScalar(Math.max(1e-3, a1)); cores[1].set(a1 * (1 + 2 * (1 - a1)), 0, t + 3);
        cores[2].g.position.copy(P_WS).setY(P_WS.y + Math.sin(t * 1.3 + 4) * 0.05); cores[2].g.scale.setScalar(Math.max(1e-3, a2)); cores[2].set(a2 * (1 + 2 * (1 - a2)), 0, t + 6);
        // beat 3: laptop powers off, the rack keeps going
        const on3 = s.p[3] > 0 ? 1 : 0; split.visible = on3 > 0; const off = s.k(3, 2.7, 3.5, E.io2);
        cores[3].g.position.copy(P_LAP).setY(P_LAP.y + Math.sin(t * 1.3) * 0.04 * (1 - off)); cores[3].set(on3 * (1 - off * 0.85), off * 0.92, t + 1);
        cores[4].g.position.copy(P_RACK).setY(P_RACK.y + Math.sin(t * 1.3 + 1) * 0.04); cores[4].set(on3 * (1 + 0.15 * Math.sin(t * 2.2)), 0, t + 9);
        const flash = Math.exp(-Math.pow((s.at(3) - 2.75) * 9, 2)) * (s.p[3] > 0 ? 1 : 0);
        lapScrM.color.copy(V('#a9c8ff', 1.6 * (1 - off) + flash * 3)); lapScr.scale.y = Math.max(0.01, 1 - s.k(3, 2.6, 2.9, E.in2) * 0.97); lapScr.visible = off < 0.999 || flash > 0.01; lapLight.intensity = 2.5 * (1 - off);
        // chat window life: caret blink, human bubble then model bubble
        caret.visible = Math.sin(t * 6) > 0;
        const bh = s.k(0, 3.4, 4.0, E.out3) , bm = s.k(0, 4.4, 5.0, E.out3);
        bubH.scale.set(Math.max(1e-3, bh), 1, 1); bubH.position.x = 0.95 + (1 - bh) * 0.6; bubM.scale.set(Math.max(1e-3, bm), 1, 1); bubM.position.x = -0.8 - (1 - bm) * 0.75;
        // room: one folder lights after the core arrives, a thin beam reaches it
        const lit = s.k(1, 2.6, 3.6, E.io2); roomLitMat.emissiveIntensity = 2.2 * lit; roomWarm.intensity = 4 * lit;
        const bA = s.k(1, 2.4, 3.2); const from = cores[0].g.position, to = tmp.set(RX, 0.65, 1.0);
        dirV.subVectors(to, from); const bl = dirV.length(); dirV.normalize(); beam.quaternion.setFromUnitVectors(UP, dirV);
        beam.scale.set(1, Math.max(1e-3, bl * bA), 1); beam.position.copy(from).addScaledVector(dirV, bl * bA / 2); beam.visible = bA > 0;
        beamU.uA.value = bA * (0.8 + 0.2 * Math.sin(t * 5));
        // workstation: folders light up in a wave once its core appears
        wsFolders.forEach((f) => { const k = s.k(2, 2.4 + f.d * 2.2, 3.0 + f.d * 2.2, E.out2); f.m.emissiveIntensity = 1.6 * k; });
        wsWarm.intensity = 6 * s.k(2, 2.4, 4.6); screenM.color.copy(V('#9cc4ff', 0.15 + 1.4 * a2));
        // labels
        lChat.t.show(s.k(0, 3.2, 4.2) * (1 - s.k(1, 0.2, 1.0) * (1 - s.k(2, 0.5, 1.5))), { style: 'fade' }); lRoom.t.show(s.k(1, 2.8, 3.8), { style: 'fade' }); lWs.t.show(s.k(2, 2.6, 3.8), { style: 'fade' });
        // floor glow list
        for (let i = 0; i < 5; i++) { const c = cores[i]; const k = c.g.visible ? c.U.uI.value * (1 - c.U.uDim.value) * c.g.scale.x : 0; setGlow(i, c.g.position, cM, k * 0.9); }
        setGlow(5, tmp.set(RX, 0.8, 1.0), cH, 1.4 * lit); setGlow(6, tmp.set(WX, 1.4, -1.8), cH, 2.0 * s.k(2, 2.4, 4.6)); setGlow(7, tmp.set(SX - 4.75, 1.5, -0.35), cH, 1.2);
        cb.U.uGlowP.value.copy(cores[0].g.position); cb.U.uGlowC.value.copy(cM).multiplyScalar(cores[0].g.position.distanceTo(P_CHAT) < 2 ? 1 : 0.2);
        rg.U.uGlowP.value.copy(P_ROOM); rg.U.uGlowC.value.copy(cM).multiplyScalar(fly);
        wg.U.uGlowP.value.copy(P_WS); wg.U.uGlowC.value.copy(cM).multiplyScalar(a2);
        cut(s); U.uCam.value.copy(cam.position);
        // overlay
        const ex = 1 - clamp(s.exit * 2);
        const ca = s.k(2, 6.0, 6.8, E.out3) * (1 - s.k(3, 0, 0.6)) * ex;
        card.alpha(ca); cardBar.alpha(ca); heads.forEach((h) => { h.alpha = ca; h.show(ca > 0 ? 1 : 0, { style: 'fade' }); });
        rows.forEach((r, i) => { const ra = s.k(2, 6.4 + i * 0.35, 7.1 + i * 0.35, E.out3) * (1 - s.k(3, 0, 0.6)) * ex; r.line.alpha(ra * 0.12 * (i ? 1 : 0) / 0.12); r.dot.alpha(ra); r.name.alpha = ra; r.name.show(ra > 0 ? 1 : 0, { style: 'fade' }); r.cells.forEach((c) => { c.alpha = ra; c.show(ra > 0 ? 1 : 0, { style: 'fade' }); }); });
        const sa = s.k(3, 1.5, 2.3, E.out3) * ex; split0.alpha(sa * 0.35); tL.show(sa, { style: 'fade' }); tR.show(sa, { style: 'fade' });
        sL.show(s.k(3, 3.1, 3.9, E.lin) * ex, { style: 'rise' }); sR.show(s.k(3, 3.6, 4.4, E.lin) * ex, { style: 'rise' });
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
