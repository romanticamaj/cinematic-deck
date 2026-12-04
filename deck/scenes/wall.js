// Scene 8 · 規定不是牆. Blue hour on a wet stone plaza. A chalk line draws itself with 「不准進」 beside it; a thin sheet
// of water sweeps across and washes it away while the cyan glow (the model) drifts over where the line was. Then the
// camera turns to a real concrete wall with an amber edge light: the glow stops there.
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { blendSky, makeParticles } from '@engine/world/world.js';
import { NOISE } from '@engine/engine/glsl.js';
import { fontCss } from '@engine/engine/text.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { lights, LIT_GLSL, P3, rig, glow, V } from './lib/kit.js';
import { C } from './lib/palette.js';
import { makeCore } from './lib/building-kit.js';

const S = byId('wall');
const WX = 8.0, WZ0 = -14, WZ1 = 6, WH = 4.6; // wall face plane x = WX, spans z WZ0..WZ1, height WH
const LX0 = -11, LX1 = 6.4;                     // chalk line along x at z = 0
const TX0 = 0.3, TX1 = 5.1, TZ0 = 0.4, TZ1 = 1.7; // chalk text rectangle on the floor (near side)
const f2 = (x) => x.toFixed(2);

export const wall = {
  id: 'wall', title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: 'predawn', fov: 38, look: { exposure: 1.05, bloom: 0.6, threshold: 1.0, contrast: 1.1, saturation: 0.95, vignette: 0.42, grain: 0.035, halation: 0.3, warm: -0.12, lift: [0.008, 0.012, 0.03] } });
    blendSky(st.sky.U, 'predawn', 'dawn', 0.22);
    st.sky.U.uStars.value = 0.25;
    const { scene, cam } = st;
    const L = lights(scene, { sky: '#6d83c9', ground: '#10131c', sun: '#b9c6ff', sunI: 0.35, hemiI: 0.55, dir: [-0.5, 0.35, -0.8], fog: '#26305a', density: 0.03 });
    const U = L.U;

    // chalk lettering: drawn once into a canvas with the deck's own font, sampled by the floor shader
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 288; const c2 = cv.getContext('2d');
    c2.fillStyle = '#000'; c2.fillRect(0, 0, 1024, 288); c2.fillStyle = '#fff'; c2.font = fontCss(700, 230, 'sans'); c2.textAlign = 'center'; c2.textBaseline = 'middle';
    c2.save(); c2.translate(512, 150); c2.rotate(-0.035); c2.fillText('不准進', 0, 0); c2.restore();
    const txt = new THREE.CanvasTexture(cv); txt.minFilter = THREE.LinearMipmapLinearFilter; txt.generateMipmaps = true; txt.needsUpdate = true;

    const fU = { ...U, tTxt: { value: txt }, uDraw: { value: 0 }, uWrite: { value: 0 }, uFront: { value: -40 }, uGlowP: { value: new THREE.Vector3(0, -9, 0) }, uGlowC: { value: V(C.MODEL, 1) }, uGlowI: { value: 0 },
      uAmb: { value: V(C.PERMISSION, 1) }, uWallOn: { value: 0.3 } };
    const COMMON = `
      uniform vec3 uGlowP,uGlowC,uAmb; uniform float uGlowI,uWallOn;
      // amber light strips along the wall's top edge and its near vertical edge: soft line lights
      vec3 stripLight(vec3 P,vec3 N){ vec3 a=vec3(${f2(WX - 0.05)},${f2(WH)},clamp(P.z,${f2(WZ0)},${f2(WZ1)})); vec3 b=vec3(${f2(WX - 0.05)},clamp(P.y,0.,${f2(WH)}),${f2(WZ1)});
        vec3 la=a-P, lb=b-P; float da=dot(la,la), db=dot(lb,lb);
        return uAmb*uWallOn*(max(dot(N,normalize(la)),0.)*1.6/(1.+da*.9)+max(dot(N,normalize(lb)),0.)*.5/(1.+db*1.5)); }
      vec3 glowLight(vec3 P,vec3 N){ vec3 l=uGlowP-P; float d=dot(l,l); return uGlowC*uGlowI*max(dot(N,normalize(l)),0.)*2.4/(1.+d*1.4); }
    `;

    // ---- wet stone floor + chalk + water film
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: fU,
      vertexShader: `${P3} in vec3 position; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW; out vec4 o; uniform sampler2D tTxt; uniform float uDraw,uWrite,uFront; ${NOISE} ${LIT_GLSL} ${COMMON}
        vec3 skyR(vec3 r){ float y=max(r.y,0.); vec3 c=mix(vec3(.10,.12,.26),vec3(.025,.035,.11),smoothstep(0.,.5,y)); c+=vec3(.17,.17,.32)*exp(-y*9.)*.6; return c; }
        float chalkLine(vec2 p,float widen){ float wob=sin(p.x*1.1)*.035+sin(p.x*3.7+1.)*.012+(vnoise(vec2(p.x*2.,0.))-.5)*.05; float w=.07+widen+(vnoise(vec2(p.x*9.,3.))-.5)*.02;
          float d0=abs(p.y-wob); float m=smoothstep(w,w*.55,d0)+smoothstep(w*3.,w,d0)*.18; m*=smoothstep(${f2(LX0)},${f2(LX0 + 0.15)},p.x)*smoothstep(uDraw+.02,uDraw-.1,p.x); return m; }
        float chalkText(vec2 p){ vec2 uv=vec2((p.x-${f2(TX0)})/${f2(TX1 - TX0)},(${f2(TZ1)}-p.y)/${f2(TZ1 - TZ0)}); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.;
          uv+=(vec2(vnoise(p*14.),vnoise(p*14.+5.))-.5)*.012; float m=texture(tTxt,vec2(uv.x,uv.y)).r; m=smoothstep(.25,.75,m); return m*step(uv.x,uWrite); }
        void main(){ vec2 p=vW.xz;
          // flagstones: offset rows, rounded gaps, per-stone tone
          float fd=length(vW-uCam); float near=smoothstep(30.,6.,fd);
          vec2 sz=vec2(1.25,.62); vec2 q=p/sz; q.x+=hash11(floor(q.y)*1.7)*.9; vec2 id=floor(q), f=fract(q); vec2 e=min(f,1.-f)*sz; float gap=mix(1.,smoothstep(.0,.03,min(e.x,e.y)),near*.9+.1);
          float h=hash12(id); float grain=fbm(p*3.+h*20.); float pit=vnoise(p*22.);
          vec3 alb=mix(vec3(.10,.10,.105),vec3(.2,.185,.17),h*h)*(.7+.6*grain)*(.85+.3*pit); alb*=mix(.3,1.,gap);
          // wetness: everywhere damp, puddles in low areas, the sheet of water behind the front
          const vec2 FD=vec2(.38,.925); vec2 uv2=vec2(dot(p,FD),dot(p,vec2(FD.y,-FD.x))); float front=uFront+sin(uv2.y*.6+uT*.9)*.7+(fbm(vec2(uv2.y*.35,uT*.3))-.5)*2.; float behind=front-uv2.x; float film=smoothstep(0.,.35,behind);
          float puddle=smoothstep(.42,.75,fbm(p*.18+3.))*(1.-gap*.0)+(1.-gap)*.5; float wet=clamp(.55+puddle*.45+film,0.,1.);
          alb*=mix(1.,.45,wet);
          // normal: stone relief on dry, ripples on the water film flowing +x
          vec2 rp=vec2(uv2.x*1.3-uT*1.8,uv2.y*1.1); vec2 rip=vec2(vnoise(rp*1.7)-.5,vnoise(rp*1.7+9.)-.5)*.14+vec2(vnoise(rp*5.)-.5,vnoise(rp*5.+3.)-.5)*.05;
          vec2 sn=vec2(vnoise(p*9.)-.5,vnoise(p*9.+4.)-.5)*.3*(1.-wet*.8)*near; rip*=mix(.3,1.,near);
          vec3 N=normalize(vec3(sn.x+rip.x*film,1.,sn.y+rip.y*film));
          // chalk: deposits on the stone's peaks; washed away (with a short milky smear) behind the water front
          float wash=smoothstep(.2,2.2,behind); float wa2=smoothstep(.0,.6,behind);
          float raw=max(chalkLine(p,0.),chalkText(p)); float tooth=smoothstep(.25,.55,pit*.6+grain*.6);
          float chalk=raw*tooth*(1.-wash)*(1.-wa2*.5);
          float smear=max(chalkLine(p-FD*behind*.25,behind*.05),chalkText(p-FD*behind*.25)*.7)*(wa2-wash*.0)*exp(-max(behind,0.)*.9)*.35;
          vec3 c=shade(alb,N,vW)*.7+alb*(stripLight(vW,N)+glowLight(vW,N));
          vec3 Vv=normalize(uCam-vW); vec3 R=reflect(-Vv,N); float fr=.03+.97*pow(1.-max(dot(N,Vv),0.),5.);
          vec3 refl=skyR(R);
          if(R.x>0.&&vW.x<${f2(WX)}){ float t=(${f2(WX)}-vW.x)/R.x; vec3 H=vW+R*t; if(H.y>0.&&H.y<${f2(WH + 0.2)}&&H.z>${f2(WZ0)}&&H.z<${f2(WZ1 + 0.2)}){
            refl=vec3(.018,.02,.026)+uAmb*uWallOn*(exp(-abs(H.y-${f2(WH)})*3.)+exp(-abs(H.z-${f2(WZ1)})*6.)*.15)*.9*smoothstep(.5,0.,t*.02)*gap*wet*wet*smoothstep(.4,.12,R.y); } }
          vec3 gl=uGlowP-vW; float gd=dot(gl,gl); refl+=uGlowC*uGlowI*pow(max(dot(R,normalize(gl)),0.),mix(30.,400.,wet))*mix(.4,3.,wet)/(1.+gd*.04);
          c+=refl*fr*mix(.25,1.,wet);
          // water front: bright crest, foam flecks
          float crest=exp(-abs(behind-.15)*7.)*step(-60.,uFront); float fleck=smoothstep(.55,.85,vnoise(vec2(uv2.y*5.,uv2.x*2.-uT*3.)));
          c+=vec3(.6,.72,.9)*crest*(.35+1.2*fleck)*.9; c+=vec3(.5,.6,.75)*film*exp(-max(behind,0.)*.5)*fleck*.05;
          c*=1.-smoothstep(-.6,0.,behind)*smoothstep(.9,0.,behind)*.25;
          c=mix(c,vec3(.82,.84,.86)*(.6+.3*grain),clamp(chalk*.92,0.,1.)); c+=vec3(.5,.52,.55)*smear*.25;
          o=vec4(fogit(c,vW),1.); }` }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);

    // ---- the real wall: board-formed concrete, wet at the foot, amber edge light
    const wU = { ...U, ...{ uGlowP: fU.uGlowP, uGlowC: fU.uGlowC, uGlowI: fU.uGlowI, uAmb: fU.uAmb, uWallOn: fU.uWallOn, uPress: { value: 0 } } };
    const wgeo = new THREE.BoxGeometry(0.7, WH, WZ1 - WZ0); wgeo.translate(WX + 0.35, WH / 2, (WZ0 + WZ1) / 2);
    const wallM = new THREE.Mesh(wgeo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: wU,
      vertexShader: `${P3} in vec3 position,normal; uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${P3} in vec3 vW,vN; out vec4 o; uniform float uPress; ${NOISE} ${LIT_GLSL} ${COMMON}
        void main(){ vec3 N=normalize(vN); vec2 p=abs(N.x)>.5?vW.zy:vec2(vW.x,vW.y)+vec2(0.,vW.z);
          float board=fract(p.y/.3); float seam=smoothstep(.03,.0,min(board,1.-board))*.5; float panel=fract(p.x/2.4); float pj=smoothstep(.012,.0,min(panel,1.-panel));
          vec2 tie=vec2(fract(p.x/1.2+.5)-.5,fract(p.y/.9+.5)-.5)*vec2(1.2,.9); float hole=smoothstep(.045,.03,length(tie));
          float n=fbm(p*1.3)*.6+fbm(p*7.)*.4; vec3 alb=vec3(.36,.355,.35)*(.7+.45*n)*(1.-seam*.25)*(1.-pj*.4)*(1.-hole*.6);
          float wetFoot=smoothstep(.9,.0,vW.y+(fbm(p*2.)-.5)*.5); float streak=smoothstep(.55,.8,vnoise(vec2(p.x*5.,p.y*.3)))*smoothstep(4.6,1.,vW.y)*.25;
          alb*=1.-wetFoot*.5-streak;
          vec3 c=shade(alb,N,vW)*.8+alb*(stripLight(vW+N*.02,N)*1.2+glowLight(vW,N)*1.5);
          // grazing wash from the top strip
          c+=uAmb*uWallOn*alb*exp(-(${f2(WH)}-vW.y)*1.1)*.9*step(N.x,-.5);
          // the glow pressing on the wall: a cyan bloom spot, nothing passes
          vec3 gp=uGlowP-vW; c+=uGlowC*uPress*exp(-dot(gp.yz,gp.yz)*1.4)*1.4*step(N.x,-.5);
          o=vec4(fogit(c,vW),1.); }` }));
    scene.add(wallM);
    const stripTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, WZ1 - WZ0), glow(C.PERMISSION, 6)); stripTop.position.set(WX - 0.03, WH - 0.03, (WZ0 + WZ1) / 2); scene.add(stripTop);
    const stripEdge = new THREE.Mesh(new THREE.BoxGeometry(0.06, WH, 0.06), glow(C.PERMISSION, 6)); stripEdge.position.set(WX - 0.03, WH / 2, WZ1 - 0.03); scene.add(stripEdge);

    // ---- the model: the same cyan core as before, small, floating low
    const core = makeCore({ r: 0.24, light: 0, halo: 1.7, seed: 4 }); scene.add(core.g);
    const P0 = new THREE.Vector3(2.6, 1.3, 2.3), P1 = new THREE.Vector3(3.4, 0.72, -3.4), P2 = new THREE.Vector3(WX - 0.42, 0.95, -1.2);

    // distant cool lights in the fog + fine drizzle
    const far = makeParticles({ count: 70, box: [160, 3, 10], center: [0, 1.6, -70], size: [0.25, 0.7], color: '#cfdcff', intensity: 3, seed: 13, drift: [0, 0, 0], twinkle: 0.2 });
    scene.add(far.mesh);
    const mist = makeParticles({ count: 700, box: [26, 6, 20], center: [0, 3, 0], size: [0.01, 0.03], color: '#c9d6ff', intensity: 1.2, seed: 3, drift: [0.4, -2.5, 0], twinkle: 0.3 });
    scene.add(mist.mesh);

    const cut = rig(cam, [
      { p: [0.2, 3.1, 8.4], t: [1.9, 0.0, -0.4], fov: 38 },
      { p: [-5.8, 3.9, 8.2], t: [0.6, -0.3, -1.4], fov: 40, ease: 2.8 },
      { p: [-1.2, 1.7, 5.6], t: [WX, 1.4, -2.6], fov: 40, ease: 3.0 },
    ], { drift: (s, P, T) => { P.x += Math.sin(s.t * 0.17) * 0.18; P.y += Math.sin(s.t * 0.13) * 0.06; const d = s.k(1, 3, 10, E.lin) * (1 - s.k(2, 0, 2)); P.x += d * 1.0; P.z -= d * 0.8; } });
    const sh = shell(ctx, st, 'wall');
    const tmp = new THREE.Vector3();

    return {
      update(s) {
        const t = s.t; U.uT.value = t; far.U.uT.value = t; mist.U.uT.value = t;
        fU.uDraw.value = lerp(LX0, LX1 + 0.2, s.k(0, 0.4, 3.4, E.io2));
        fU.uWrite.value = s.k(0, 3.2, 4.8, E.lin);
        fU.uFront.value = s.p[1] > 0 ? lerp(-14, 14, s.k(1, 0.6, 6.0, E.lin)) : -80;
        // glow path
        const a = s.k(1, 4.6, 8.8, E.io3), b = s.k(2, 0.9, 4.2, E.out3);
        tmp.lerpVectors(P0, P1, a); tmp.lerp(P2, b); tmp.y += Math.sin(t * 1.4) * 0.04 * (1 - b);
        if (b > 0.98) tmp.x = P2.x - Math.max(0, Math.sin(t * 2.0)) * 0.03;
        core.g.position.copy(tmp); core.set(1, 0, t); fU.uGlowP.value.copy(tmp); fU.uGlowI.value = 1;
        const press = s.k(2, 3.2, 4.4, E.out2); wU.uPress.value = press * (0.85 + 0.15 * Math.sin(t * 3));
        fU.uWallOn.value = lerp(0.3, 1.0, s.k(2, 0.2, 2.2, E.io2));
        stripTop.material.color.copy(V(C.PERMISSION, 2.5 + 4 * fU.uWallOn.value)); stripEdge.material.color.copy(stripTop.material.color);
        st.look.warm = lerp(-0.12, -0.02, s.k(2, 0.2, 2.2));
        cut(s); U.uCam.value.copy(cam.position);
        sh.update(s);
      },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
