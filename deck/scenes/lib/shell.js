// The overlay every scene shares, driven by deck/script.js. Staged like a film / a play, not a slide:
//  · a fixed letterbox (100 px bars); all small type — kicker, source, 「示意」, subtitles — lives in the bars,
//    so the picture itself only ever carries one line of serif headline.
//  · every scene opens as a stage blackout with a chapter card (Kubrick / Wes Anderson): 「第 四 問」 + the learner's
//    question in quiet serif + one hairline, a dim pool of light on the floor below it; then a lighting cue —
//    the card lifts while scene exposure ramps up — and the set "comes up".
//  · one title colour (warm paper), headlines bottom-left that fade in by glyph (blur on the hero beat), no bloom
//    on type (the overlay is drawn after the grade). Pure function of beat state.
import * as THREE from 'three';
import { reveal, scrim, E, clamp, lerp } from '@engine/scene.js';
import { SCRIPT, byId } from '../../script.js';
import { FACTS } from '../../facts.js';

export const PAPER = '#ede6d6';
export const BAR = 100;                     // letterbox bar height (logical px); picture = y 100 … 980
const L = 120;                              // left margin
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'];
// card timeline (seconds into beat 0)
// (beat 0 has a 1.5 s delay before its clock starts, so the transition + delay already give a held black)
const T = { mark: [0.0, 0.6], q: [0.25, 1.5], rule: [0.8, 1.4], out: [2.5, 3.1], lift: [2.7, 3.8], head: 3.7, kick: [4.1, 4.9] };

export function shell(ctx, st, id, { headY = 930, heroY = 930, align = 'left', scrimMode = 'bl', scrimStrength = 0.55 } = {}) {
  const S = byId(id); if (!S) throw new Error('no script for ' + id);
  const idx = SCRIPT.indexOf(S), num = NUM[idx] || String(idx + 1);
  const ov = st.ov, n = S.beats.length, cc = () => ctx.deck && (ctx.deck.auto || ctx.qs.has('cc'));
  const sc = scrim(ctx, { mode: scrimMode, strength: scrimStrength });
  const cx = align === 'center' ? 960 : L;

  // ---- stage passes (drawn after the grade, under the type): blackout card with a floor pool, then the letterbox
  const card = ctx.gfx.pass(`uniform float uA,uP,uAsp; void main(){ vec2 q=vUv; vec2 d=(q-vec2(.53,.2))*vec2(uAsp,1.);
      float pool=exp(-dot(d*vec2(1.,3.4),d*vec2(1.,3.4))*3.2);            // soft elliptical spill on the floor, below the text
      float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
      vec3 c=vec3(.15,.135,.115)*pool*uP + n*.006;
      o=vec4(c,uA); }`, { uA: 0, uP: 0, uAsp: 16 / 9 }, { blending: THREE.NormalBlending, transparent: true });
  const bars = ctx.gfx.pass(`uniform float uH; void main(){ float y=vUv.y; float a=max(1.-smoothstep(uH-.0012,uH+.0012,y), smoothstep(1.-uH-.0012,1.-uH+.0012,y)); o=vec4(0.,0.,0.,a); }`,
    { uH: BAR / 1080 }, { blending: THREE.NormalBlending, transparent: true });

  // ---- chapter card
  const qMark = ov.add(ctx.text('第 ' + num.split('').join(' ') + ' 問', { x: 960, y: 392, size: 22, weight: 500, font: 'serif', color: PAPER, tracking: 0.45, align: 'center', valign: 'middle', order: 22, shadow: 0 }));
  const qTxt = ov.add(ctx.text(S.question.text, { x: 960, y: 520, size: 64, weight: 500, font: 'serif', color: PAPER, tracking: 0.06, align: 'center', valign: 'middle', maxWidth: 1120, leading: 1.55, order: 22, shadow: 0 }));
  const qRule = ov.add(new ctx.Panel({ x: 912, y: 650, w: 96, h: 1.2, r: 0, color: PAPER, order: 22 }));
  // ---- top bar: chapter + question (left) · source (right of centre) · 示 意 (right)
  const kick = ov.add(ctx.text(num + '　' + S.question.text, { x: L, y: BAR / 2, size: 20, weight: 400, font: 'serif', color: PAPER, tracking: 0.16, valign: 'middle', order: 22, shadow: 0 }));
  const srcs = S.sources.map((f) => f && FACTS[f] ? ov.add(ctx.text('資料　' + FACTS[f].source, { x: 1660, y: BAR / 2, size: 16, weight: 400, color: PAPER, tracking: 0.06, align: 'right', valign: 'middle', order: 22, shadow: 0 })) : null);
  const tag = ov.add(ctx.text('示 意', { x: 1800, y: BAR / 2, size: 18, weight: 400, font: 'serif', color: PAPER, tracking: 0.5, align: 'right', valign: 'middle', order: 22, shadow: 0 }));
  const tagRule = ov.add(new ctx.Panel({ x: 1690, y: BAR / 2, w: 26, h: 1, r: 0, color: PAPER, order: 22 }));
  // ---- picture: one serif headline per beat, bottom-left, above the lower bar
  const heads = S.headlines.map((h, b) => h ? ov.add(ctx.text(h, { x: cx, y: b === S.heroBeat ? heroY : headY, size: b === S.heroBeat ? 96 : 72, weight: b === S.heroBeat ? 700 : 600, font: 'serif', color: PAPER, align, valign: 'bottom', tracking: 0.02, maxWidth: 1500, leading: 1.2, order: 15, shadow: 0.3 })) : null);
  // ---- bottom bar: subtitles (autoplay or ?cc), centred, no flourish
  const caps = S.captions.map((c) => ov.add(ctx.text(c, { x: 960, y: 1080 - BAR / 2, size: 28, weight: 500, color: '#f4f1ea', align: 'center', valign: 'middle', maxWidth: 1400, leading: 1.32, order: 22, shadow: 0.4 })));

  let scrimA = 0;
  const cardA = (s) => 1 - s.k(0, T.lift[0], T.lift[1], E.io2);
  const api = {
    S, heads, caps,
    update(s) {
      const out = 1 - clamp(s.exit * 2);
      // chapter card
      const ca = cardA(s);
      card.u.uA.value = ca; card.u.uP.value = s.k(0, 0.2, 1.4, E.out3) * ca; card.u.uAsp.value = ctx.gfx.aspect;
      const qOut = s.k(0, T.out[0], T.out[1], E.lin);
      qMark.alpha = 0.55; qMark.show(s.k(0, T.mark[0], T.mark[1], E.lin), { style: 'fade', by: 'line', stagger: 0, q: qOut });
      qTxt.show(s.k(0, T.q[0], T.q[1], E.lin), { style: 'blur', by: 'glyph', stagger: 0.35, q: qOut });
      const rw = 96 * s.k(0, T.rule[0], T.rule[1], E.out3);
      qRule.set(960 - rw / 2, 650, Math.max(rw, 0.001), 1.2).alpha(0.4 * (1 - qOut));
      // top bar
      const ka = s.k(0, T.kick[0], T.kick[1], E.out3) * out;
      kick.alpha = 0.5; kick.show(ka, { style: 'fade', by: 'line', stagger: 0 });
      srcs.forEach((c, b) => { if (!c) return; c.alpha = 0.42; reveal(c, s, b, { a: b === 0 ? T.head + 0.8 : 1.2, z: (b === 0 ? T.head + 0.8 : 1.2) + 0.8, style: 'fade', by: 'line', stagger: 0 }); });
      let ta = 0; for (let b = 0; b < n; b++) if (S.illustration[b]) ta = Math.max(ta, s.k(b, b === 0 ? T.head : 0.4, (b === 0 ? T.head : 0.4) + 0.8, E.lin) * (b + 1 < n ? 1 - s.k(b + 1, 0, 0.6, E.lin) : 1));
      ta *= out; tag.alpha = 0.5; tag.show(ta, { style: 'fade', by: 'line', stagger: 0 }); tagRule.alpha(ta * 0.35);
      // headlines: quiet fade by glyph; the hero beat is bigger and slower (blur)
      heads.forEach((h, b) => { if (!h) return; const a = b === 0 ? T.head : 0.35, hero = b === S.heroBeat; reveal(h, s, b, { a, z: a + (hero ? 1.8 : 0.9), style: hero ? 'blur' : 'fade', by: 'glyph', stagger: hero ? 0.45 : 0.25 }); });
      // subtitles: hard in/out
      caps.forEach((c, b) => { if (!cc()) { c.show(0); return; } const a = b === 0 ? T.head + 0.3 : 0.6; reveal(c, s, b, { a, z: a + 0.12, style: 'fade', by: 'line', stagger: 0 }); });
      // scrim follows whether a headline is written over the picture
      let w = 0; for (let b = 0; b < n; b++) if (heads[b]) w = Math.max(w, s.k(b, b === 0 ? T.head - 0.2 : 0.2, (b === 0 ? T.head : 0.2) + 1, E.lin) * (b + 1 < n ? 1 - s.k(b + 1, 0, 0.8, E.lin) : 1));
      scrimA = scrimStrength * w * (1 - clamp(s.exit * 1.5));
      sc.set(scrimA);
    },
    post(rt) { sc.draw(rt); if (card.u.uA.value > 0.002) card.render(rt); bars.render(rt); },
    qa: (s) => cardA(s),
  };
  // lighting cue: the set's exposure comes up as the card lifts (multiplies whatever the scene's look is doing)
  const r0 = st.render;
  st.render = (rt, s, extra) => { const cue = lerp(0.3, 1, s.k(0, T.lift[0] - 0.2, T.lift[1] + 0.4, E.io2)); const ex = (extra && extra.exposure) ?? st.look.exposure; return r0(rt, s, { ...(extra || {}), exposure: ex * cue }); };
  const prevPost = st.post; st.post = (rt, s) => { if (prevPost) prevPost(rt, s); api.post(rt); };
  return api;
}
