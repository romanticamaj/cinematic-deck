// 終章 — the end card, a sibling of the opening title card: the key art (slow push), a night veil, cinematic type,
// the eleven lessons laid out as one map, and garyhsieh.com.
// b0 the art fades up; kicker + film title + subtitle on the left; the eleven lesson titles rise one by one on the right.
// b1 HERO a hairline draws, the closing line, then garyhsieh.com in large paper-gold serif — the text itself is clickable.
import * as THREE from 'three';
import { E, clamp } from '@engine/scene.js';
import { byId, SCRIPT } from '../script.js';
import { shell } from './lib/shell.js';

const S = byId('finale');
const GOLD = '#e8c98a', PAPERC = '#fbf3e2', DIM = '#b9b3a6';

export const finale = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const { gfx, view } = ctx;
    const st = { ov: ctx.overlay(), post: null };
    const art = ctx.tex('keyart', { srgb: false });
    // key art, cover-fit to the logical 1920×1080 frame, slow push + night veil (darker on the right for the lesson map)
    const bg = gfx.pass(`uniform sampler2D tA; uniform vec4 uView; uniform float uZ,uA,uT;
      void main(){ vec2 L=vec2(uView.x+vUv.x*uView.z, uView.y+(1.-vUv.y)*uView.w); vec2 q=L/vec2(1920.,1080.);
        vec2 c=vec2(.62,.42); vec2 u=(q-c)/uZ+c; vec3 a=texture(tA,vec2(u.x,1.-u.y)).rgb;
        float l=dot(a,vec3(.3,.59,.11)); a=mix(vec3(l),a,.82)*vec3(.86,.9,1.08);
        float veil=.48+.30*smoothstep(.42,.75,q.x)+.18*(1.-smoothstep(.0,.35,q.x))*smoothstep(.1,.6,q.y);
        veil+=.22*(1.-smoothstep(.1,.5,q.x))*smoothstep(.38,.8,q.y);
        veil+=.25*smoothstep(.55,1.1,length((q-vec2(.5))*vec2(1.3,1.)));
        vec3 night=vec3(.024,.035,.11); a=mix(a,night,clamp(veil,0.,.92));
        float g=fract(sin(dot(vUv*vec2(1920.,1080.)+uT,vec2(12.9898,78.233)))*43758.5453)-.5;
        o=vec4(a*uA+g*.012,1.); }`,
      { tA: art, uView: new THREE.Vector4(), uZ: 1.06, uA: 0, uT: 0 });

    const ov = st.ov, T = (str, o) => ov.add(ctx.text(str, { shadow: 0, valign: 'middle', order: 5, ...o }));
    const X = 150;
    const kick = T('終章　·　十一課，一張地圖', { x: X + 86, y: 250, size: 20, weight: 300, color: GOLD, tracking: 0.5 });
    const kickRule = ov.add(new ctx.Panel({ x: X, y: 250, w: 64, h: 1, color: GOLD, order: 5 }));
    const title = T('一隻台灣藍鵲', { x: X - 6, y: 360, size: 124, weight: 900, font: 'serif', color: PAPERC, tracking: 0.06 });
    const sub = T('從文字接龍，到會做事的 AI 代理人', { x: X, y: 470, size: 32, weight: 500, font: 'serif', color: '#c9d6ff', tracking: 0.2 });
    const credit = T('Made by Gary Hsieh', { x: X, y: 540, size: 18, weight: 300, color: DIM, tracking: 0.22 });

    // the map: eleven lessons (the slide titles), numbered, in one column on the right
    const LX = 1060, L0 = 196, LG = 61;
    const lessons = SCRIPT.filter((q) => q.slide).map((q, i) => ({
      no: T(String(i + 1).padStart(2, '0'), { x: LX, y: L0 + i * LG, size: 20, weight: 500, font: 'mono', color: GOLD, tracking: 0.08 }),
      t: T(q.slide.title, { x: LX + 62, y: L0 + i * LG, size: 30, weight: 600, font: 'serif', color: PAPERC, tracking: 0.04 }),
      dot: ov.add(new ctx.Panel({ x: LX - 26, y: L0 + i * LG - 2, w: 4, h: 4, r: 2, color: GOLD, order: 5 })),
    }));
    const spine = ov.add(new ctx.Panel({ x: LX - 25, y: L0, w: 1, h: LG * 10, color: GOLD, order: 4 }));

    // b1: closing line + the site
    const rule = ov.add(new ctx.Panel({ x: X, y: 690, w: 560, h: 1, color: GOLD, color2: 'rgba(0,0,0,0)', gradAngle: 0, order: 5 }));
    const close = T('找我聊聊', { x: X, y: 740, size: 28, weight: 500, font: 'serif', color: '#e9e0cc', tracking: 0.12 });
    const site = T('garyhsieh.com', { x: X - 4, y: 832, size: 76, weight: 700, font: 'serif', color: '#ffd696', tracking: 0.04 });
    const siteSub = T('更多筆記、課程與工具', { x: X, y: 900, size: 18, weight: 300, color: DIM, tracking: 0.4 });
    // the address itself is the link: an invisible hit area laid exactly over the big gold text
    const link = ctx.link({ href: 'https://garyhsieh.com', cls: 'site', html: '<span></span>', title: 'garyhsieh.com' });

    const sh = shell(ctx, st, 'finale', { scrimStrength: 0 });
    let t = 0;
    return {
      update(s) {
        t = s.t; sh.update(s);
        const out = 1 - clamp(s.exit * 1.6);
        bg.u.uA.value = (0.25 + 0.75 * s.k(0, 0, 1.6, E.out2)) * out; bg.u.uZ.value = 1.075 - 0.075 * E.out3(clamp(s.t / 40)); bg.u.uT.value = Math.floor(s.t * 24);
        const sh1 = (txt, a, z, style = 'fade') => txt.show(s.k(0, a, z, E.lin) * out, { style, by: style === 'blur' ? 'glyph' : 'line', stagger: style === 'blur' ? 0.5 : 0 });
        sh1(kick, 0.2, 1.0); kickRule.alpha(s.k(0, 0.2, 1.0, E.lin) * out);
        title.show(s.k(0, 0.4, 2.2, E.lin) * out, { style: 'blur', by: 'glyph', stagger: 0.55 });
        sh1(sub, 1.6, 2.6); credit.alpha = 0.7; sh1(credit, 2.0, 3.0);
        spine.alpha(0.28 * s.k(0, 1.0, 2.6, E.io2) * out); spine.set(LX - 25, L0, 1, LG * 10 * s.k(0, 1.0, 2.6, E.io2));
        lessons.forEach((q, i) => { const a = 1.2 + i * 0.28, k = s.k(0, a, a + 0.7, E.lin) * out; q.no.show(k, { style: 'fade', by: 'line', stagger: 0 }); q.t.show(k, { style: 'rise', by: 'line', stagger: 0 }); q.dot.alpha(k); });
        const r = s.k(1, 0.3, 1.5, E.io3); rule.set(X, 690, 560 * r, 1); rule.alpha(0.7 * out * (r > 0 ? 1 : 0));
        close.show(s.k(1, 0.8, 1.8, E.lin) * out, { style: 'fade', by: 'line', stagger: 0 });
        site.show(s.k(1, 1.6, 3.2, E.lin) * out, { style: 'blur', by: 'glyph', stagger: 0.5 });
        siteSub.alpha = 0.75; siteSub.show(s.k(1, 2.6, 3.6, E.lin) * out, { style: 'fade', by: 'line', stagger: 0 });
        const sw = (site.width || 600) + 16; link.a.style.width = sw + 'px'; link.a.style.height = '96px';
        link.place(X - 12, 832 - 50, s.k(1, 2.4, 3.2, E.lin) * out);
      },
      render(rt, s) {
        bg.u.uView.value.set(view.x0, view.y0, view.w, view.h);
        bg.render(rt); if (st.post) st.post(rt, s); ov.render(rt);
      },
    };
  },
};
