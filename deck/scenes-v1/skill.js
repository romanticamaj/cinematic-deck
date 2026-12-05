// Scene · Skill = SOP. Editorial paper on a dark slate table under one raking lamp.
// b0: a long conversation scroll unrolls across the table (warm user turns, cyan model turns).
// b1 (hero): the scroll folds like a bellows, tips flat, folds again in half → a small card 「SKILL.md」.
// b2: a slash-command bar; the menu lights the skill, the card slides in, a cyan check pulse; three cards file into 「Plugin」.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { NOISE } from '@engine/engine/glsl.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, std, V } from './lib/kit.js';
import { C } from './lib/palette.js';
import { canvasTex, rrect, font, contact, label, slab } from './lib/paper-kit.js';

const S = byId('skill');
const NP = 8, LP = 1.5, WD = 2.0, TH = 0.006; // panels, panel length, paper width, layer spacing
const PSI_A = 1.5, PSI_B = 1.566;              // bellows angle, then squeezed

// the printed conversation (no numbers; illustrative)
const MSGS = [
  ['u', '幫我比對這兩份月報表，找出不一樣的地方。'],
  ['m', '好。我先讀兩個檔案的欄位，再一列一列對照。', 3],
  ['u', '金額欄位的格式不一樣，要先統一。'],
  ['m', '了解，先把金額統一成同一種格式，再重新比對。', 2],
  ['u', '差異整理成表格，標出是哪一列。'],
  ['m', '完成：差異整理成表格，每一筆都標出來源列。', 4],
  ['u', '對，就是這樣。以後都照這個做。'],
  ['m', '好的。這次的步驟，可以存成一份固定流程。', 2],
];

export const skill = {
  id: 'skill', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 38, near: 0.05, far: 400, clear: 0x050608,
      look: { exposure: 1.02, bloom: 0.38, threshold: 1.15, contrast: 1.1, saturation: 0.96, vignette: 0.42, grain: 0.045, halation: 0.35, warm: 0.12, lift: [0.012, 0.014, 0.02] } });
    const { scene, cam } = st;
    const LDIR = [0.52, 0.34, -0.78];
    const L = lights(scene, { sky: '#5a6884', ground: '#121214', sun: '#ffe0b8', sunI: 2.4, hemiI: 0.32, dir: LDIR, fog: '#07080b', density: 0.055 });
    const U = L.U;
    const fill = new THREE.DirectionalLight(V('#b8c4dc'), 0.7); fill.position.set(2, 4, 9); scene.add(fill);
    const pool = { uPool: { value: new THREE.Vector3(3.2, 0, -0.2) }, uPoolR: { value: 7.5 } };
    const shU = { uShR: { value: new THREE.Vector4(0, 12, -1, 1) }, uShH: { value: 0 } };
    const LIGHT = `uniform vec3 uPool; uniform float uPoolR;
      float poolAt(vec3 P){ vec2 d=(P.xz-uPool.xz)/uPoolR; return exp(-dot(d,d)*1.6)*1.15+.04; }`;

    // ---------- slate table
    const tableU = { ...U, ...pool, ...shU };
    const table = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: tableU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform vec4 uShR; uniform float uShH; ${NOISE} ${LIT_GLSL} ${LIGHT}
        float box(vec2 p,vec2 a,vec2 b,float s){ vec2 c=(a+b)*.5, h=(b-a)*.5; vec2 q=abs(p-c)-h; float d=length(max(q,0.))+min(max(q.x,q.y),0.); return 1.-smoothstep(-s*.5,s,d); }
        void main(){ vec2 p=vW.xz; float n=fbm(p*.55); float n2=vnoise(p*7.)*.5+vnoise(p*31.)*.5; float vein=smoothstep(.48,.5,fbm(p*.9+n*2.))*smoothstep(.54,.5,fbm(p*.9+n*2.));
          vec3 alb=vec3(.030,.034,.040)*(.72+.55*n)*(.9+.2*n2); alb+=vec3(.02,.022,.026)*vein;
          vec3 N=normalize(vec3((vnoise(p*40.)-.5)*.06,1.,(vnoise(p*40.+7.)-.5)*.06)); vec3 V=normalize(uCam-vW);
          float pl=poolAt(vW); float d=max(dot(N,uSunDir),0.);
          vec2 off=-uSunDir.xz/uSunDir.y*uShH*.55; float sh=box(p-off,uShR.xy*vec2(1.,0.)+vec2(0.,uShR.z),vec2(uShR.y,uShR.w),.06+uShH*.5);
          float sh2=box(p,vec2(uShR.x,uShR.z),vec2(uShR.y,uShR.w),.05); sh=max(sh*.75,sh2*.55);
          vec3 c=alb*(mix(uGndC,uSkyC,.7)*.6+uSunC*d*pl*(1.-sh*.8));
          vec3 R=reflect(-V,N); c+=uSunC*pow(max(dot(R,uSunDir),0.),24.)*.06*pl*(.6+.8*n2)*(1.-sh);
          o=vec4(fogit(c,vW),1.); }` }));
    table.rotation.x = -Math.PI / 2; scene.add(table);

    // ---------- the scroll: one strip, folded in the vertex shader
    const SEGU = 40, SEGV = 40; const nu = NP * SEGU, nv = SEGV;
    const q = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) q.set([i / SEGU, -WD / 2 + WD * j / nv], (i * (nv + 1) + j) * 2);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3)); sg.setAttribute('aQ', new THREE.BufferAttribute(q, 2)); sg.setIndex(idx);
    sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const ink = canvasTex(1024, 6144, (g, w, h) => {
      g.clearRect(0, 0, w, h); let y = 90; let k = 0;
      while (y < h - 200) {
        const [who, txt, extra] = MSGS[k % MSGS.length]; k++;
        if (who === 'u') {
          g.font = font(500, 46); const tw = Math.min(760, g.measureText(txt).width);
          const bw = tw + 90, bh = 112, bx = w - 70 - bw;
          g.fillStyle = 'rgba(255,170,90,0.30)'; rrect(g, bx, y, bw, bh, 28); g.fill();
          g.fillStyle = '#6a3c14'; g.fillText(txt, bx + 45, y + 72, 760);
          g.font = font(500, 24); g.fillStyle = 'rgba(150,90,40,0.75)'; g.fillText('你', w - 100, y - 14);
          y += bh + 70;
        } else {
          g.fillStyle = '#2a95a8'; g.fillRect(70, y, 8, 100 + (extra || 2) * 52);
          g.font = font(500, 24); g.fillStyle = 'rgba(30,110,125,0.85)'; g.fillText('模型', 100, y + 20);
          g.font = font(500, 44); g.fillStyle = '#1d2a2e'; g.fillText(txt, 100, y + 82, 860);
          for (let l = 0; l < (extra || 2); l++) { const lw = 520 + ((k * 7 + l * 13) % 5) * 70 - (l === (extra || 2) - 1 ? 260 : 0); g.fillStyle = 'rgba(40,52,58,0.33)'; rrect(g, 100, y + 120 + l * 52, lw, 18, 9); g.fill(); }
          y += 130 + (extra || 2) * 52 + 80;
        }
      }
    });
    const pU = { ...U, ...pool, uPsi: { value: [0, 0, 0, 0] }, uTip: { value: 0 }, uHalf: { value: 0 }, uRoll: { value: 2 }, uPiv: { value: 1 }, uThick: { value: 0.1 }, uInkOff: { value: 0 }, tInk: { value: ink } };
    const paper = new THREE.Mesh(sg, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: pU, side: THREE.DoubleSide,
      vertexShader: `${P3} in vec3 position; in vec2 aQ; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; uniform float uPsi[4]; uniform float uTip,uHalf,uRoll,uPiv,uThick;
        out vec3 vW; out vec2 vQ; out float vAO;
        const float LP=${LP.toFixed(3)}, TH=${TH.toFixed(4)}; const int NP=${NP};
        void main(){ float u=aQ.x, v=aQ.y; int i=int(min(floor(u),float(NP-1))); float s=(u-float(i))*LP;
          vec2 P=vec2(0.); for(int k=0;k<NP;k++){ if(k>=i) break; float a=uPsi[k/2]; P+=vec2(cos(a)*LP+TH*sin(a), (k%2==0?1.:-1.)*sin(a)*LP); }
          float a=uPsi[i/2]; float sg=i%2==0?1.:-1.; vec2 p=P+s*vec2(cos(a),sg*sin(a));
          float fold=max(max(uPsi[0],uPsi[1]),max(uPsi[2],uPsi[3])); float fl=1.-smoothstep(0.,.25,fold);
          // flat: soft cockle + the rolled-up far end
          p.y+=fl*(.016+.006*sin(u*2.3+v*1.7)+.004*sin(u*5.1-v*2.3));
          if(u>uRoll){ float r0=.16; float ph=(u-uRoll)*LP/r0; float r=r0+.0045*ph/6.2832; p=vec2(uRoll*LP+r*sin(ph), r*(1.-cos(ph))+.004); }
          float yr=p.y/(LP*sin(a)+1e-3); vAO=1.-(.6*sin(a)*(1.-clamp(yr,0.,1.)))*(1.-uTip);
          // tip the pleated block over its right base edge
          float g=-1.5707963*uTip; vec2 d=p-vec2(uPiv,0.); p=vec2(uPiv,0.)+vec2(d.x*cos(g)-d.y*sin(g), d.x*sin(g)+d.y*cos(g));
          vec3 w=vec3(p.x,p.y,v);
          // second fold: the +z half flips over the top
          if(v>0.){ float th=3.14159265*uHalf; float hy=uThick+.004; float dv=v, dy=w.y-hy; w.z=dv*cos(th)-dy*sin(th); w.y=hy+dv*sin(th)+dy*cos(th); vAO*=1.-.25*sin(th); }
          vQ=aQ; vec4 ww=modelMatrix*vec4(w,1.); vW=ww.xyz; gl_Position=projectionMatrix*viewMatrix*ww; }`,
      fragmentShader: `${P3} in vec3 vW; in vec2 vQ; in float vAO; out vec4 o; uniform sampler2D tInk; uniform float uInkOff; ${NOISE} ${LIT_GLSL} ${LIGHT}
        float hgt(vec2 q){ return vnoise(q*vec2(90.,14.))*.5+vnoise(q*vec2(14.,90.)+3.)*.35+vnoise(q*260.)*.25; }
        void main(){ vec3 dx=dFdx(vW), dy=dFdy(vW); vec3 N=normalize(cross(dx,dy)); vec3 V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N;
          float aa=1./(1.+length(fwidth(vQ))*260.); float h=hgt(vQ); vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 Nb=normalize(abs(det)*N-gr*.0035*aa);
          float fib=aa*smoothstep(.62,.9,vnoise(vQ*vec2(3.,40.)+vnoise(vQ*6.)*3.))*.5+smoothstep(.7,.95,vnoise(vQ*vec2(38.,4.)+9.))*.4;
          vec3 alb=vec3(.80,.76,.68)*(.93+.07*vnoise(vQ*8.))-vec3(.05,.05,.04)*fib;
          vec4 tk=texture(tInk,vec2((vQ.y+${(WD / 2).toFixed(2)})/${WD.toFixed(2)}, vQ.x/${NP}.));
          vec3 il=pow(tk.rgb,vec3(2.2)); float ia=tk.a*(gl_FrontFacing?.95:.1)*(1.-uInkOff*.85);
          alb=mix(alb,alb*il*1.15,ia);
          float pl=poolAt(vW); float d=dot(Nb,uSunDir); float wrap=max(d*.85+.15,0.);
          vec3 c=alb*(mix(uGndC,uSkyC,Nb.y*.5+.5)*.9*vAO+uSunC*wrap*pl*mix(.55,1.,vAO));
          c+=alb*uSunC*max(-d,0.)*.22*pl;                               // light through the sheet
          vec3 Hh=normalize(uSunDir+V); c+=uSunC*pow(max(dot(Nb,Hh),0.),28.)*.035*pl;
          o=vec4(fogit(c,vW),1.); }` }));
    paper.frustumCulled = false;
    const roll = new THREE.Group(); roll.add(paper); scene.add(roll);

    // card face (printed after the second fold) — local to the scroll group, sits on the folded stack
    const cardTex = canvasTex(1536, 1024, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#1b2024'; g.font = font(600, 132, 'mono'); g.fillText('SKILL.md', 120, 230);
      g.fillStyle = '#2a95a8'; g.fillRect(120, 280, 150, 10); g.fillStyle = 'rgba(30,36,40,0.35)'; g.fillRect(290, 284, w - 410, 3);
      ['要讀什麼', '怎麼做', '交出什麼'].forEach((s, i) => { const y = 470 + i * 190;
        g.fillStyle = '#2a95a8'; rrect(g, 128, y - 62, 30, 30, 6); g.fill();
        g.fillStyle = '#1b2024'; g.font = font(700, 96); g.fillText(s, 200, y);
        const x0 = 200 + g.measureText(s).width + 50; g.fillStyle = 'rgba(30,36,40,0.28)'; for (let l = 0; l < 2; l++) { rrect(g, x0, y - 66 + l * 42, (w - 140 - x0) * (l ? 0.6 : 1), 16, 8); g.fill(); } });
    });
    const cfU = { tA: { value: cardTex }, uRev: { value: 0 }, uA: { value: 1 } };
    const face = new THREE.Mesh(new THREE.PlaneGeometry(LP - 0.06, WD / 2 - 0.1), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: cfU, transparent: true, depthWrite: false,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform float uRev,uA; ${NOISE}
        void main(){ vec4 t=texture(tA,vUv); float n=vnoise(vUv*vec2(40.,26.))*.12; float m=smoothstep(0.,.06,uRev*1.25-(1.-vUv.y)-n);
          float a=t.a*m*uA*.92; vec3 c=pow(t.rgb,vec3(2.2))*.55; o=vec4(c,a); }` }));
    face.rotation.x = -Math.PI / 2; face.renderOrder = 3; roll.add(face);
    const rollShadow = contact(1, 1, 0.55, 0.35); rollShadow.mesh.visible = false;

    // ---------- props at the edge of the light: a pencil and a loose sheet (depth + scale)
    const pencil = new THREE.Group(); scene.add(pencil);
    const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 6), std('#2b2e33', { roughness: 0.55 })); pb.rotation.z = Math.PI / 2; pb.position.y = 0.045; pencil.add(pb);
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 6), std('#c9b08a', { roughness: 0.8 })); pt.rotation.z = -Math.PI / 2; pt.position.set(0.95, 0.045, 0); pencil.add(pt);
    const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.12, 12), std('#a88a55', { roughness: 0.3, metalness: 0.9 })); pf.rotation.z = Math.PI / 2; pf.position.set(-0.85, 0.045, 0); pencil.add(pf);
    const pcs = contact(2.0, 0.3, 0.6, 0.45); pcs.mesh.position.y = 0.002; pencil.add(pcs.mesh);
    pencil.position.set(-1.2, 0, -2.1); pencil.rotation.y = 0.35;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.9), std('#b9b3a6', { roughness: 0.95 })); sheet.rotation.set(-Math.PI / 2, 0, 0.5); sheet.position.set(9.5, 0.004, 2.8); scene.add(sheet);
    const sheet2 = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.9), std('#a39d92', { roughness: 0.95 })); sheet2.rotation.set(-Math.PI / 2, 0, -0.3); sheet2.position.set(-3.6, 0.003, 1.6); scene.add(sheet2);

    // ---------- the slash-command bar (beat 2)
    const dark = new THREE.MeshPhysicalMaterial({ color: V('#0d1014'), roughness: 0.28, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.2 });
    const BAR = new THREE.Group(); scene.add(BAR); BAR.position.set(4.6, 0, -0.75);
    const bar = new THREE.Mesh(slab(3.8, 0.78, 0.16, 0.36, 0.03), dark); BAR.add(bar);
    const barSh = contact(4.4, 1.3, 0.75, 0.35); barSh.mesh.position.y = 0.002; BAR.add(barSh.mesh);
    const slashT = label(ctx, '/', { size: 120, weight: 600, font: 'mono', color: '#e9eef2' }, 0.0034, 2.2); slashT.g.rotation.x = -Math.PI / 2; slashT.g.position.set(-1.45, 0.165, 0); BAR.add(slashT.g);
    const cmdT = label(ctx, '比對報表', { size: 92, weight: 700, color: C.MODEL, align: 'left' }, 0.0034, 3.2); cmdT.g.rotation.x = -Math.PI / 2; cmdT.g.position.set(-1.27, 0.165, 0.0); BAR.add(cmdT.g);
    const caret = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.005, 0.34), new THREE.MeshBasicMaterial({ color: V('#e9eef2', 2.5), fog: false })); caret.position.set(-1.26, 0.165, 0); BAR.add(caret);
    // check mark (two glowing strokes)
    const chk = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: V(C.MODEL, 6), fog: false });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.045), cm); c1.position.set(-0.06, 0, 0.04); c1.rotation.y = -0.85; chk.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.01, 0.045), cm); c2.position.set(0.09, 0, -0.03); c2.rotation.y = 0.9; chk.add(c2);
    chk.position.set(1.48, 0.17, 0); BAR.add(chk);
    // menu that slides out under the bar
    const MENU = new THREE.Group(); BAR.add(MENU);
    const menu = new THREE.Mesh(slab(2.6, 1.32, 0.04, 0.12, 0.012), new THREE.MeshPhysicalMaterial({ color: V('#171b21'), roughness: 0.4, clearcoat: 0.6, envMapIntensity: 0.8 })); menu.position.set(-0.55, 0, 0); MENU.add(menu);
    const hiU = { uC: { value: V(C.MODEL, 1) }, uA: { value: 0 } };
    const hi = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.34), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: hiU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vUv; out vec4 o; uniform vec3 uC; uniform float uA; void main(){ vec2 d=abs(vUv-.5)*2.; float a=smoothstep(1.,.85,d.x)*smoothstep(1.,.7,d.y); float edge=smoothstep(.9,1.,max(d.x*.98,d.y))*.0; o=vec4(uC*(a*.55+edge)*uA,1.); }` }));
    hi.rotation.x = -Math.PI / 2; hi.position.set(-0.55, 0.046, -0.36); MENU.add(hi);
    const items = ['比對報表', '寫週報', '整理會議紀錄'].map((s, i) => { const l = label(ctx, s, { size: 64, weight: i ? 500 : 700, color: i ? C.UNCHOSEN : '#e9eef2', align: 'left' }, 0.0034, i ? 1.2 : 2); l.g.rotation.x = -Math.PI / 2; l.g.position.set(-1.65, 0.05, -0.36 + i * 0.4); MENU.add(l.g); return l; });
    // pulse ring on the table
    const ringU = { uC: { value: V(C.MODEL, 1) }, uR: { value: 0 }, uA: { value: 0 } };
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${P3} in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix; out vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${P3} in vec2 vP; out vec4 o; uniform vec3 uC; uniform float uR,uA; void main(){ vec2 p=vP; p.y*=2.6; float d=length(p)-uR; float a=exp(-d*d*60.)+exp(-max(-d,0.)*3.)*step(d,0.)*.12; o=vec4(uC*a*uA*2.2,1.); }` }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; BAR.add(ring);

    // ---------- Plugin: a small file box that three skill cards drop into
    const BOX = new THREE.Group(); scene.add(BOX); BOX.position.set(7.3, 0, 0.55); BOX.rotation.y = -0.3;
    const board = std('#d9d2c3', { roughness: 0.85 }), boardIn = std('#9c9587', { roughness: 0.9 });
    const bw = 1.5, bd = 0.8, bh = 0.5, tk = 0.03;
    const wall = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); BOX.add(o); return o; };
    wall(bw, tk, bd, 0, tk / 2, 0, boardIn); wall(bw, bh, tk, 0, bh / 2, bd / 2, board); wall(bw, bh, tk, 0, bh / 2, -bd / 2, board); wall(tk, bh, bd, bw / 2, bh / 2, 0, board); wall(tk, bh, bd, -bw / 2, bh / 2, 0, board);
    const boxSh = contact(2.2, 1.4, 0.7, 0.4); boxSh.mesh.position.y = 0.002; BOX.add(boxSh.mesh);
    const plugT = label(ctx, 'Plugin', { size: 110, weight: 700, color: '#20252a' }, 0.0026, 1); plugT.g.position.set(0, 0.25, bd / 2 + 0.017); BOX.add(plugT.g);
    const mini = [0, 1, 2].map((i) => canvasTex(512, 340, (g, w, h) => {
      g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2024'; g.font = font(600, 54, 'mono'); g.fillText('SKILL.md', 36, 76);
      g.fillStyle = '#2a95a8'; g.fillRect(36, 98, 60, 6); g.fillStyle = 'rgba(30,36,40,0.3)'; for (let l = 0; l < 3; l++) { rrect(g, 36, 150 + l * 50, 300 + ((i * 3 + l * 5) % 4) * 40, 18, 9); g.fill(); }
    }, { srgb: true }));
    const cards = mini.map((tx, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.012), [board, board, board, board, std('#ffffff', { map: tx, roughness: 0.9 }), board]); BOX.add(m); return m; });

    // ---------- camera
    const cut = rig(cam, [
      { p: [-2.9, 1.15, 2.1], t: [5.0, 0.0, -0.4], fov: 38 },
      { p: [-0.2, 3.1, 6.6], t: [1.4, 0.45, -0.4], fov: 40, ease: 2.6 },
      { p: [4.2, 6.2, 6.0], t: [4.6, 0.0, -0.3], fov: 38, ease: 2.2 },
    ], { drift: (s, P, T) => {
      P.x += Math.sin(s.t * 0.19) * 0.12; P.y += Math.sin(s.t * 0.13) * 0.06;
      P.x += s.k(0, 0, 6, E.io2) * 0.9; // slow dolly along the scroll
      // hero: follow the fold back toward the anchor and push in to read the card
      const f = s.k(1, 1.8, 6.4, E.io2) * (1 - s.k(2, 0, 2.2, E.io3));
      P.x += (-0.1 + 0.2) * f; P.y += (2.75 - 3.1) * f; P.z += (3.3 - 6.6) * f; T.x += (-0.3 - 1.4) * f; T.y += (0.0 - 0.45) * f; T.z += (0.25 + 0.4) * f;
    } });

    const sh = shell(ctx, st, 'skill');
    const cardLocal = new THREE.Vector3();

    return {
      update(s) {
        const t = s.t; U.uT.value = t;
        // b0: unroll
        pU.uRoll.value = lerp(2.3, NP + 0.01, s.k(0, 0.2, 5.4, E.io2));
        // b1: bellows from the far end, tip, second fold, ink
        const psi = [0, 1, 2, 3].map((k) => { const a = 0.5 + (3 - k) * 0.42; return PSI_A * s.k(1, a, a + 1.9, E.io2) + (PSI_B - PSI_A) * s.k(1, 4.2, 5.4, E.io2); });
        pU.uPsi.value = psi;
        const tip = s.k(1, 4.3, 5.7, E.io3), half = s.k(1, 5.9, 7.3, E.io3);
        pU.uTip.value = tip; pU.uHalf.value = half; pU.uInkOff.value = s.k(1, 6.6, 7.6, E.lin);
        let piv = 0, hmax = 0; for (let k = 0; k < NP; k++) { const a = psi[k >> 1]; piv += Math.cos(a) * LP + TH * Math.sin(a); hmax = Math.max(hmax, Math.sin(a) * LP); }
        pU.uPiv.value = piv; pU.uThick.value = piv;
        // card face sits on the folded stack
        face.position.set(piv + LP / 2, 2 * piv + 0.012, -WD / 4 - 0.04); cfU.uRev.value = s.k(1, 7.3, 8.9, E.lin); face.visible = half > 0.98;
        // b2: card slides into the bar
        const m1 = s.k(2, 1.8, 2.7, E.io2), m2 = s.k(2, 2.7, 3.3, E.in2);
        const sc = lerp(1, 0.42, m1);
        cardLocal.set(piv + LP / 2, 0, -WD / 4);
        const tgt = new THREE.Vector3(lerp(cardLocal.x, BAR.position.x - 2.25, m1) + m2 * 1.1, 0.05 * m1 + Math.sin(Math.PI * m1) * 0.35, lerp(cardLocal.z, BAR.position.z, m1));
        roll.scale.setScalar(sc); roll.position.set(tgt.x - sc * cardLocal.x, tgt.y, tgt.z - sc * cardLocal.z);
        roll.visible = m2 < 0.999;
        // table shadow footprint (world)
        const flat = s.p[1] <= 0;
        const len = flat ? Math.min(pU.uRoll.value, NP) * LP + 0.3 : (tip > 0.5 ? LP : piv);
        const x0 = tip > 0.5 ? piv : 0, z1 = lerp(WD / 2, 0, half);
        tableU.uShR.value.set(roll.position.x + sc * x0, roll.position.x + sc * (x0 + len), roll.position.z + sc * -WD / 2, roll.position.z + sc * z1);
        tableU.uShH.value = (tip > 0.5 ? 2 * piv : hmax * (1 - tip)) * sc + roll.position.y;
        // the lamp pool slides toward the bar in b2
        pool.uPool.value.set(lerp(3.0, 5.0, s.k(2, 0, 3, E.io2)), 0, lerp(-0.2, -0.1, s.k(2, 0, 3)));
        // bar + menu
        const ba = s.k(2, 0.1, 0.9, E.out3); BAR.visible = s.p[2] > 0; BAR.position.y = (1 - ba) * -0.3; bar.scale.set(1, ba, 1);
        slashT.t.show(s.k(2, 0.5, 0.8, E.lin), { style: 'fade' });
        caret.visible = s.p[2] > 0 && s.k(2, 0.5, 0.6) > 0 && s.k(2, 2.5, 2.6) < 1 && Math.sin(t * 9) > -0.2;
        caret.position.x = s.k(2, 2.5, 2.6) > 0 ? -1.26 : -1.26;
        const mo = s.k(2, 0.9, 1.5, E.out3) * (1 - s.k(2, 3.4, 4.0, E.io2));
        MENU.position.set(0, 0, 0.42 + 0.62 * mo); MENU.visible = mo > 0.01; MENU.scale.set(1, 1, Math.max(0.01, mo));
        hiU.uA.value = s.k(2, 1.5, 1.8, E.out2) * (0.8 + 0.2 * Math.sin(t * 5)) * mo;
        items.forEach((l, i) => l.t.show(mo > 0.05 ? s.k(2, 1.0 + i * 0.12, 1.3 + i * 0.12, E.lin) * mo : 0, { style: 'fade' }));
        cmdT.t.show(s.k(2, 2.6, 3.0, E.lin), { style: 'fade' });
        const ck = s.k(2, 3.2, 3.6, E.outBack); chk.scale.setScalar(Math.max(0.001, ck)); chk.visible = ck > 0.01;
        const rp = s.k(2, 3.2, 4.6, E.out2); ringU.uR.value = 0.4 + rp * 3.2; ringU.uA.value = Math.sin(Math.PI * Math.min(1, rp * 1.05)) * (rp > 0 ? 1 : 0);
        cm.color.copy(V(C.MODEL, 6 + 6 * Math.max(0, 1 - s.k(2, 3.3, 4.2))));
        // Plugin box and its three cards
        const bo = s.k(2, 3.7, 4.3, E.out3); BOX.visible = bo > 0; BOX.scale.setScalar(Math.max(0.001, lerp(0.85, 1, bo))); BOX.position.y = (1 - bo) * -0.2;
        plugT.t.show(s.k(2, 4.2, 4.8, E.lin), { style: 'fade' });
        cards.forEach((c, i) => { const d = s.k(2, 4.2 + i * 0.4, 4.85 + i * 0.4, E.in2); const land = s.k(2, 4.85 + i * 0.4, 5.1 + i * 0.4, E.out2);
          c.visible = d > 0; c.position.set(-0.02 + (i - 1) * 0.04, lerp(2.3, 0.43 + 0.03 * i, d) + Math.sin(Math.PI * land) * 0.02, -0.22 + i * 0.2); c.rotation.set(-0.12 + (1 - d) * 0.3, (i - 1) * 0.04, (1 - d) * (i - 1) * 0.4); });
        cut(s); U.uCam.value.copy(cam.position);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
