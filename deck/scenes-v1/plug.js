// Scene · MCP 與 connector = 接頭. Industrial: a brushed-steel wall under cool light.
// b0: three tool plugs float, each with its own pin layout (信箱 / 雲端硬碟 / 行事曆).
// b1: adapters snap on; all three push into one row of identical sockets labelled 「MCP」, rings light cyan.
// b2 (hero): pull back — a recipe card 「Skill：教它怎麼做」 beside the sockets 「MCP：讓它碰得到」; one socket sparks,
//            flickers grey, and its plug is set aside.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { rng } from '@engine/engine/util.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, std, glow, V } from './lib/kit.js';
import { C } from './lib/palette.js';
import { canvasTex, rrect, font, contact, label, sprite } from './lib/paper-kit.js';

const S = byId('plug');
const SX = [-0.2, 1.6, 3.4], SY = 0.35, SZ = 0.2;   // socket centres (wall plate front at z≈0.2)
const PLUG_Z = SZ + 0.86;                          // assembly z when fully inserted

export const plug = {
  id: 'plug', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 34, near: 0.05, far: 400, clear: 0x040507,
      look: { exposure: 1.0, bloom: 0.55, threshold: 1.05, contrast: 1.12, saturation: 0.9, vignette: 0.4, grain: 0.04, halation: 0.25, warm: -0.12, lift: [0.008, 0.012, 0.02] } });
    const { scene, cam } = st;
    const L = lights(scene, { sky: '#7f93b4', ground: '#16181c', sun: '#dfe9ff', sunI: 2.6, hemiI: 0.36, dir: [-0.42, 0.5, 0.76], fog: '#06080b', density: 0.05 });
    const U = L.U;
    const rim = new THREE.DirectionalLight(V('#9ab8ff'), 1.6); rim.position.set(6, 3, -4); scene.add(rim);
    const front = new THREE.DirectionalLight(V('#dfe7f5'), 1.1); front.position.set(1, 2, 10); scene.add(front);
    const poolU = { uPool: { value: new THREE.Vector3(1.2, 0.6, 0) } };

    // ---------- brushed-steel wall with panel seams and rivets
    const wallU = { ...U, ...poolU };
    const BRUSH = `
      float seamD(vec2 p,vec2 s){ p.x+=s.x*.5*mod(floor(p.y/s.y+.5),2.); vec2 g=abs(fract(p/s+.5)-.5)*s; return min(g.x,g.y); }
      vec3 steel(vec2 p,vec3 P,vec3 N,float base){ vec2 cell=floor(p/vec2(3.2,2.4)+.5); float pv=hash12(cell);
        float br=vnoise(vec2(p.x*.5,p.y*180.))*.55+vnoise(vec2(p.x*3.,p.y*700.))*.45; float sm=fbm(p*.6+pv*7.);
        vec3 alb=vec3(.10,.112,.13)*base*(.78+.3*br)*(.85+.25*pv)*(.85+.3*sm);
        vec3 V=normalize(uCam-P); vec3 R=reflect(-V,N); vec3 d=R-uSunDir;
        float an=exp(-(d.x*d.x*5.+d.y*d.y*.6))*(.25+1.1*br*br);                          // brushed highlight, stretched across the grain
        float pl=exp(-dot((P.xy-uPool.xy)*vec2(.16,.26),(P.xy-uPool.xy)*vec2(.16,.26)))*1.2+.05;
        vec3 c=alb*(mix(uGndC,uSkyC,.6)*.5*pl+uSunC*max(dot(N,uSunDir),0.)*pl)+uSunC*an*.09*pl*vec3(.85,.93,1.);
        float sd=seamD(p,vec2(4.8,2.4)); c*=mix(.3,1.,smoothstep(.0,.02,sd)); c+=uSunC*.05*smoothstep(.05,.035,sd)*smoothstep(.035,.045,sd)*pl;
        vec2 rq=abs(fract(p/vec2(3.2,2.4)+.5)-.5)*vec2(3.2,2.4); vec2 rv=vec2(min(abs(rq.x-.0),9.),0.);
        vec2 rc=mod(p+vec2(1.6,1.2)-vec2(.12),vec2(3.2,.6))-vec2(0.,.3); float rr=length(vec2(rc.x,rc.y)); float riv=smoothstep(.05,.035,rr)*step(rq.x,.2);
        c=mix(c,alb*1.2*(mix(uGndC,uSkyC,.7)+uSunC*.6*pl)+uSunC*.25*pl*smoothstep(.04,.0,length(rc-vec2(-.015,.015))),riv);
        return c; }`;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 36), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: wallU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform vec3 uPool; ${NOISE} ${LIT_GLSL} ${BRUSH}
        void main(){ vec3 c=steel(vW.xy,vW,vec3(0.,0.,1.),1.); o=vec4(fogit(c,vW),1.); }` }));
    wall.position.set(0, 4, 0); scene.add(wall);
    // floor: dark plate far below, catching a little light (depth)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: wallU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform vec3 uPool; ${NOISE} ${LIT_GLSL}
        void main(){ vec2 p=vW.xz; vec2 q=abs(fract(p*2.2)-.5); float dm=smoothstep(.12,.05,abs(q.x-q.y))*.5; float n=fbm(p*.4);
          vec3 alb=vec3(.05,.055,.06)*(.7+.5*n)*(1.+dm*.6); vec3 N=vec3(0.,1.,0.); vec3 V=normalize(uCam-vW); vec3 R=reflect(-V,N);
          float pl=exp(-dot(vW.xz-vec2(1.,1.),vW.xz-vec2(1.,1.))*.03); vec3 c=alb*(uSkyC*.5+uSunC*max(dot(N,uSunDir),0.)*pl*.8)+uSunC*pow(max(dot(R,uSunDir),0.),20.)*.05*pl;
          c*=smoothstep(-.2,1.2,vW.z); o=vec4(fogit(c,vW),1.); }` }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.4, 12); scene.add(floor);

    // ---------- socket plate + three identical sockets
    const steelM = std('#8f959e', { roughness: 0.32, metalness: 0.85 }), darkM = std('#0b0c0e', { roughness: 0.7 }), nickel = std('#c9ccd2', { roughness: 0.25, metalness: 1 }), rubber = std('#1a1c20', { roughness: 0.62 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 0.16), std('#6f757e', { roughness: 0.38, metalness: 0.8 })); plate.position.set(1.6, SY, 0.08); scene.add(plate);
    const rings = [];
    SX.forEach((x) => {
      const g = new THREE.Group(); g.position.set(x, SY, SZ - 0.04); scene.add(g);
      const bez = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.06, 14, 48), steelM); g.add(bez);
      const faceD = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), darkM); faceD.position.z = -0.02; g.add(faceD);
      for (const hx of [-0.13, 0.13]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })); h.position.set(hx, 0, -0.015); g.add(h); }
      const rl = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.016, 8, 64), new THREE.MeshBasicMaterial({ color: V(C.UNCHOSEN, 0.3), fog: false })); rl.position.z = 0.0; g.add(rl);
      const fl = sprite(C.MODEL, 1.6, 0); fl.mesh.position.z = 0.1; g.add(fl.mesh);
      rings.push({ rl, fl });
    });
    const mcpT = label(ctx, 'MCP', { size: 150, weight: 900, font: 'sans', color: '#c9d2de', tracking: 0.12 }, 0.0042, 1.1); mcpT.g.position.set(1.6, 1.45, 0.02); scene.add(mcpT.g);
    const mcpH = label(ctx, 'MCP：讓它碰得到', { size: 96, weight: 700, color: C.MODEL }, 0.0042, 2.2); mcpH.g.position.set(1.6, 1.45, 0.02); scene.add(mcpH.g);

    // ---------- plugs (different pin layouts) + identical adapters
    const KINDS = ['信箱', '雲端硬碟', '行事曆'];
    const R = rng(17);
    const accentM = KINDS.map(() => new THREE.MeshBasicMaterial({ color: V(C.HUMAN, 1.6), fog: false }));
    const plugs = KINDS.map((name, i) => {
      const A = new THREE.Group(); scene.add(A);              // assembly root: pins point to local −z
      const P = new THREE.Group(); A.add(P);                  // the plug itself
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.8, 32), rubber); body.rotation.x = Math.PI / 2; P.add(body);
      for (let r = 0; r < 3; r++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.022, 8, 32), rubber); t.position.z = 0.08 + r * 0.1; P.add(t); }
      const acc = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.014, 8, 48), accentM[i]); acc.position.z = -0.12; P.add(acc);
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 32), std('#26292e', { roughness: 0.5 })); nose.rotation.x = Math.PI / 2; nose.position.z = -0.42; P.add(nose);
      const pin = (geo, x, y) => { const m = new THREE.Mesh(geo, nickel); m.position.set(x, y, -0.56); P.add(m); };
      if (i === 0) { for (const x of [-0.1, 0.1]) pin(new THREE.BoxGeometry(0.035, 0.16, 0.24), x, 0); }
      else if (i === 1) { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.24, 14); g.rotateX(Math.PI / 2); pin(g, 0, 0.11); pin(g, -0.1, -0.06); pin(g, 0.1, -0.06); }
      else { pin(new THREE.BoxGeometry(0.3, 0.075, 0.24), 0, 0.04); const g = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 14); g.rotateX(Math.PI / 2); pin(g, 0, -0.12); }
      // cable out of the back, drooping down
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.38), new THREE.Vector3(0, -0.05, 0.75), new THREE.Vector3(0, -0.6, 1.05), new THREE.Vector3(0.1, -2.2, 1.0), new THREE.Vector3(0.3, -6, 0.6)]);
      const cab = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.07, 10), rubber); P.add(cab);
      // adapter: same face for everyone
      const AD = new THREE.Group(); A.add(AD);
      const ab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.42), steelM); ab.position.z = -0.63; AD.add(ab);
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.04), std('#2a2e34', { roughness: 0.5, metalness: 0.6 })); ac.position.z = -0.43; AD.add(ac);
      const g2 = new THREE.CylinderGeometry(0.048, 0.048, 0.22, 16); g2.rotateX(Math.PI / 2);
      for (const x of [-0.13, 0.13]) { const m = new THREE.Mesh(g2, nickel); m.position.set(x, 0, -0.95); AD.add(m); }
      const lab = label(ctx, name, { size: 64, weight: 700, color: '#eef2f8' }, 0.0042, 1.6); scene.add(lab.g);
      return { A, P, AD, lab, acc, i, ph: R() * 6 };
    });
    // spark burst at the failing socket (deterministic trajectories)
    const NS = 90; const sa = new Float32Array(NS * 8); const Rs = rng(5);
    for (let i = 0; i < NS; i++) { const a = Rs() * Math.PI * 2, e = Rs() * 0.9; sa.set([Math.cos(a) * (0.6 + Rs() * 2.4), Math.abs(Math.sin(a)) * 1.6 + Rs() * 1.2 - 0.3, 0.6 + Rs() * 2.2, 0.25 + Rs() * 0.45, Rs() * 0.12, Rs(), e, Rs() < 0.5 ? 0 : 0.7], i * 8); }
    const spg = new THREE.InstancedBufferGeometry(); const qd = new THREE.PlaneGeometry(1, 1); spg.index = qd.index; spg.setAttribute('position', qd.getAttribute('position'));
    const sib = new THREE.InstancedInterleavedBuffer(sa, 8, 1); spg.setAttribute('iV', new THREE.InterleavedBufferAttribute(sib, 4, 0)); spg.setAttribute('iR', new THREE.InterleavedBufferAttribute(sib, 4, 4)); spg.instanceCount = NS;
    const spU = { uT0: { value: -1 }, uO: { value: new THREE.Vector3(SX[2] + 0.2, SY + 0.46, SZ + 0.35) } };
    const sparks = new THREE.Mesh(spg, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: spU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `${P3} in vec3 position; in vec4 iV,iR; uniform mat4 projectionMatrix,viewMatrix; uniform float uT0; uniform vec3 uO; out vec2 vQ; out float vA;
        void main(){ float t=uT0-iR.x-iR.w; float life=iV.w; vA=0.; vec3 p=uO;
          if(t>0.&&t<life){ vec3 v=iV.xyz; p=uO+v*t+vec3(0.,-4.9,0.)*t*t; vA=1.-t/life; }
          vec3 v2=iV.xyz+vec3(0.,-9.8,0.)*max(t,0.); vec4 a=viewMatrix*vec4(p,1.); vec4 b=viewMatrix*vec4(p-v2*.11,1.); vec2 d=a.xy-b.xy; float L=length(d)+1e-4; vec2 dir=d/L; vec2 nrm=vec2(-dir.y,dir.x);
          vec4 mv=a; mv.xy+=dir*position.y*(L+.012)+nrm*position.x*.045; vQ=position.xy*2.; if(vA<=0.) mv=vec4(0.,0.,1e3,1.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${P3} in vec2 vQ; in float vA; out vec4 o; void main(){ float a=(1.-abs(vQ.x))*vA*vA; o=vec4(vec3(.85,.93,1.)*a*26.,1.); }` }));
    sparks.frustumCulled = false; sparks.renderOrder = 9; scene.add(sparks);
    const flash = sprite('#d8ecff', 0.9, 0); flash.mesh.position.set(SX[2] + 0.2, SY + 0.46, SZ + 0.4); scene.add(flash.mesh);

    // ---------- recipe card pinned on the wall (hero contrast: Skill vs MCP)
    const recipe = canvasTex(820, 1060, (g, w, h) => {
      g.fillStyle = '#efe5d0'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(200,120,60,0.35)'; g.lineWidth = 3; for (let y = 250; y < h - 60; y += 86) { g.beginPath(); g.moveTo(60, y); g.lineTo(w - 60, y); g.stroke(); }
      g.fillStyle = 'rgba(214,90,60,0.5)'; g.fillRect(60, 0, 4, h);
      g.fillStyle = '#3a2a1c'; g.font = font(600, 46, 'mono'); g.fillText('SKILL.md', 90, 110);
      g.font = font(700, 76); g.fillText('比對報表', 90, 205);
      ['讀兩份報表', '統一欄位格式', '逐列對照', '交出差異表'].forEach((s, i) => { g.fillStyle = '#b8642a'; rrect(g, 92, 296 + i * 172 - 30, 22, 22, 5); g.fill(); g.fillStyle = '#3a2a1c'; g.font = font(500, 56); g.fillText(s, 140, 296 + i * 172); g.fillStyle = 'rgba(58,42,28,0.28)'; rrect(g, 140, 296 + i * 172 + 40, 380 + (i % 2) * 120, 14, 7); g.fill(); });
    }, { srgb: true });
    const CARD = new THREE.Group(); CARD.position.set(-4.7, 0.5, 0.03); CARD.rotation.z = 0.035; scene.add(CARD);
    const cardM = new THREE.Mesh(new THREE.BoxGeometry(1.64, 2.12, 0.015), [std('#e6dcc7'), std('#e6dcc7'), std('#e6dcc7'), std('#e6dcc7'), std('#ffffff', { map: recipe, roughness: 0.9 }), std('#e6dcc7')]); CARD.add(cardM);
    const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 24), std('#20242a', { roughness: 0.3, metalness: 0.6 })); mag.rotation.x = Math.PI / 2; mag.position.set(0, 0.98, 0.05); CARD.add(mag);
    const cardSh = contact(2.1, 2.6, 0.6, 0.3); cardSh.mesh.rotation.x = 0; cardSh.mesh.position.set(0.08, -0.1, -0.012); CARD.add(cardSh.mesh);
    const warm = new THREE.PointLight(V(C.HUMAN), 3.5, 6, 1.6); warm.position.set(-4.2, 1.6, 2.0); scene.add(warm);
    const skillH = label(ctx, 'Skill：教它怎麼做', { size: 96, weight: 700, color: C.HUMAN }, 0.0042, 2.0); skillH.g.position.set(-4.7, 1.98, 0.02); scene.add(skillH.g);

    // dust in the light
    const dust = makeParticles({ count: 500, box: [18, 9, 10], center: [0.5, 1.2, 5], size: [0.008, 0.03], color: '#d6e2f4', intensity: 1.4, seed: 21, drift: [0.06, 0.05, 0.02], twinkle: 0.6 });
    scene.add(dust.mesh);

    // ---------- overlay notes (right column)
    const ov = st.ov, gx = 1400;
    const tagDot = ov.add(new ctx.Panel({ x: gx, y: 168, w: 10, h: 10, r: 5, color: C.MODEL, order: 16 }).hdr(1.4));
    const tagT = ov.add(ctx.text('Connector：廠商包好的 MCP', { x: gx + 24, y: 156, size: 30, weight: 500, color: '#dfe6ee', order: 16 }));
    const tagS = ov.add(ctx.text('點一下授權，就接上了', { x: gx + 24, y: 200, size: 24, weight: 400, color: '#9aa3b0', order: 16 }));
    const wDot = ov.add(new ctx.Panel({ x: gx, y: 168, w: 10, h: 10, r: 5, color: C.UNCHOSEN, order: 16 }));
    const wT = ov.add(ctx.text('接不上？多半是那一端的問題', { x: gx + 24, y: 156, size: 30, weight: 500, color: '#dfe2e8', order: 16 }));
    const wS = ov.add(ctx.text('先擱著，不必自己硬修', { x: gx + 24, y: 200, size: 24, weight: 400, color: '#9aa3b0', order: 16 }));

    // ---------- camera
    const cut = rig(cam, [
      { p: [0.4, 1.25, 14.2], t: [0.35, 0.8, 5.0], fov: 30 },
      { p: [4.6, 1.9, 7.6], t: [1.5, 0.45, 0.9], fov: 36, ease: 2.6 },
      { p: [-0.6, 0.2, 12.4], t: [-0.5, -0.45, 0], fov: 38, ease: 3.2 },
    ], { drift: (s, P, T) => { P.x += Math.sin(s.t * 0.17) * 0.18; P.y += Math.sin(s.t * 0.23) * 0.06; P.z -= s.k(0, 0, 6, E.io2) * 0.8; } });

    const sh = shell(ctx, st, 'plug');
    const HOME = [[-1.75, 0.95, 5.6], [0.35, 1.4, 4.9], [2.45, 0.75, 5.8]];
    const ROT0 = [[0.1, 2.9, 0.2], [-0.15, 3.2, -0.15], [0.08, 3.4, 0.3]];
    const ASIDE = [3.9, -0.4, 3.0];
    const fl = (t, i) => { const h = Math.sin(Math.floor(t * 17 + i * 3.1) * 91.7) * 43758.5; return h - Math.floor(h); };

    return {
      update(s) {
        const t = s.t; U.uT.value = t; dust.U.uT.value = t;
        plugs.forEach((pg, i) => {
          const bob = Math.sin(t * 0.9 + pg.ph) * 0.06;
          // b1: turn to the wall, adapter on, push in
          const turn = s.k(1, 0.1 + i * 0.12, 1.5 + i * 0.12, E.io3);
          const ad = s.k(1, 0.8 + i * 0.15, 1.9 + i * 0.15, E.io3);
          const ins = s.k(1, 2.3 + i * 0.3, 3.3 + i * 0.3, E.io3);
          const stage1 = [SX[i], SY, PLUG_Z + 1.25];
          const p = HOME[i].map((h, k) => lerp(h + (k === 1 ? bob : 0), stage1[k], turn));
          p[2] = lerp(p[2], PLUG_Z, ins);
          // b2: the failing one (i=2) pulls out and is set aside
          if (i === 2) { const out = s.k(2, 6.2, 7.0, E.io2), aside = s.k(2, 6.8, 8.6, E.io3); p[2] = lerp(p[2], PLUG_Z + 0.9, out); for (let k = 0; k < 3; k++) p[k] = lerp(p[k], ASIDE[k], aside); }
          // a little jolt when the spark hits
          const jolt = i === 2 ? Math.sin(t * 60) * 0.012 * (s.k(2, 4.6, 4.7) - s.k(2, 5.6, 5.8)) : 0;
          pg.A.position.set(p[0] + jolt, p[1], p[2]);
          pg.A.rotation.set(lerp(ROT0[i][0], 0, turn) + (i === 2 ? pg.A.rotation.x * 0 : 0), lerp(ROT0[i][1] + Math.sin(t * 0.3 + pg.ph) * 0.12, 0, turn), lerp(ROT0[i][2], 0, turn));
          if (i === 2) { const aside = s.k(2, 6.8, 8.6, E.io3); pg.A.rotation.z += aside * 0.5; pg.A.rotation.x += -aside * 0.3; }
          // adapter flies in from below-front and clicks on
          pg.AD.visible = ad > 0; pg.AD.position.set(0, (1 - ad) * -1.6, (1 - ad) * -1.2 + s.k(1, 1.9 + i * 0.15, 2.1 + i * 0.15, E.out2) * 0 - (1 - ad) * 0.0); pg.AD.rotation.x = (1 - ad) * 1.2;
          pg.P.position.z = (ad >= 1 ? 0 : 0);
          // labels float above; they fade as the plugs reach the wall
          pg.lab.g.position.set(p[0], p[1] + 0.68, p[2]);
          pg.lab.t.show(s.k(0, 0.6 + i * 0.25, 1.6 + i * 0.25, E.lin) * (1 - s.k(1, 0.4, 1.1, E.lin)), { style: 'fade' });
          // warm accent dims to grey when set aside
          const grey = i === 2 ? s.k(2, 6.0, 7.0) : 0;
          accentM[i].color.copy(V(C.HUMAN, 1.6 * (1 - grey))).lerp(V(C.UNCHOSEN, 0.25), grey);
          // socket ring: grey → cyan when inserted; the failing one flickers and dies
          const on = s.k(1, 3.1 + i * 0.3, 3.4 + i * 0.3, E.out2);
          let c = on, gry = 0;
          if (i === 2) { const fw = s.k(2, 4.5, 4.55) * (1 - s.k(2, 6.0, 6.05)); if (fw > 0) c = fl(t, i) > 0.45 ? 1 : 0.15; gry = s.k(2, 6.0, 6.4); c *= 1 - gry; }
          rings[i].rl.material.color.copy(V(C.UNCHOSEN, 0.35 + gry * 0.5)).lerp(V(C.MODEL, 5), c);
          rings[i].fl.U.uI.value = (Math.max(0, 1 - s.k(1, 3.4 + i * 0.3, 4.4 + i * 0.3)) * on * 2.2 + c * 0.35);
        });
        // sparks: two bursts in b2
        const b2 = s.at(2); const tb = b2 >= 5.25 ? b2 - 5.25 : b2 - 4.6; spU.uT0.value = s.p[2] > 0 && b2 > 4.6 ? tb : -1;
        flash.U.uI.value = s.p[2] > 0 ? (Math.exp(-Math.max(0, b2 - 4.6) * 14) * (b2 > 4.6 ? 1 : 0) + Math.exp(-Math.max(0, b2 - 5.25) * 14) * (b2 > 5.25 ? 1 : 0)) * 2.5 : 0;
        // labels on the wall
        const hb = s.k(2, 1.6, 2.6, E.lin);
        mcpT.t.show(s.k(1, 1.0, 2.0, E.lin) * (1 - hb), { style: 'fade' }); mcpH.t.show(hb, { style: 'blur', by: 'glyph', stagger: 0.4 });
        skillH.t.show(s.k(2, 1.0, 2.0, E.lin), { style: 'blur', by: 'glyph', stagger: 0.4 });
        // overlay notes
        const ta = s.k(1, 3.9, 4.6, E.lin) * (1 - s.k(2, 0, 0.6, E.lin)) * (1 - clamp(s.exit * 2));
        tagDot.alpha(ta); tagT.alpha = ta; tagT.show(ta > 0 ? 1 : 0, { style: 'fade' }); tagS.alpha = ta; tagS.show(ta > 0 ? 1 : 0, { style: 'fade' });
        const wa = s.k(2, 6.6, 7.4, E.lin) * (1 - clamp(s.exit * 2));
        wDot.alpha(wa); wT.alpha = wa; wT.show(wa > 0 ? 1 : 0, { style: 'fade' }); wS.alpha = wa; wS.show(wa > 0 ? 1 : 0, { style: 'fade' });
        poolU.uPool.value.set(lerp(lerp(0.4, 1.6, s.k(1, 0, 3)), -1.0, s.k(2, 0, 3)), 0.6, 0);
        cut(s); U.uCam.value.copy(cam.position);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
