// The overlay every scene shares, driven by deck/script.js:
// opening learner-question card → small kicker that stays top-left → one serif headline per beat
// (bigger on the hero beat) → captions (autoplay or ?cc) → source line → 「示意」 tag. Pure function of beat state.
import { reveal, scrim, E, clamp } from '@engine/scene.js';
import { byId } from '../../script.js';
import { FACTS } from '../../facts.js';
import { C } from './palette.js';

const L = 120; // left margin
export function shell(ctx, st, id, { headY = 812, heroY = 790, align = 'left', scrimMode = 'bl', scrimStrength = 0.6, cardTint = C.HUMAN } = {}) {
  const S = byId(id); if (!S) throw new Error('no script for ' + id);
  const ov = st.ov, n = S.beats.length, cc = () => ctx.deck && (ctx.deck.auto || ctx.qs.has('cc'));
  const sc = scrim(ctx, { mode: scrimMode, strength: scrimStrength });
  const cx = align === 'center' ? 960 : L;
  // question card
  const qBg = ov.add(new ctx.Panel({ x: 960 - 640, y: 400, w: 1280, h: 250, r: 18, color: '#0b0e18', fill: 0.62, stroke: '#ffffff', strokeW: 1, strokeA: 0.14, shadow: 0.5, order: 20 }));
  const qBar = ov.add(new ctx.Panel({ x: 960 - 640, y: 400, w: 6, h: 250, r: 3, color: cardTint, order: 21 }).hdr(1.2));
  const qLab = ov.add(ctx.text('課堂上，學員常問', { x: 960, y: 452, size: 26, weight: 500, color: cardTint, tracking: 0.12, align: 'center', order: 22, shadow: 0 }));
  const qTxt = ov.add(ctx.text('「' + S.question.text + '」', { x: 960, y: 540, size: 60, weight: 700, font: 'serif', color: C.INK, align: 'center', valign: 'middle', maxWidth: 1160, leading: 1.3, order: 22 }));
  const kick = ov.add(ctx.text(S.question.text, { x: L, y: 76, size: 26, weight: 500, color: cardTint, tracking: 0.04, order: 22, shadow: 0.6 }));
  const kDot = ov.add(new ctx.Panel({ x: L - 26, y: 80, w: 10, h: 10, r: 5, color: cardTint, order: 22 }).hdr(1.4));
  // per-beat lines
  const heads = S.headlines.map((h, b) => h ? ov.add(ctx.text(h, { x: cx, y: b === S.heroBeat ? heroY : headY, size: b === S.heroBeat ? 112 : 80, weight: b === S.heroBeat ? 900 : 700, font: 'serif', color: C.INK, align, valign: 'bottom', tracking: -0.01, maxWidth: 1500, leading: 1.15, order: 15 })) : null);
  const caps = S.captions.map((c) => ov.add(ctx.text(c, { x: align === 'center' ? 960 : L, y: 968, size: 32, weight: 400, color: C.DIM, align, valign: 'middle', maxWidth: 1600, order: 15 })));
  const srcs = S.sources.map((f) => f && FACTS[f] ? ov.add(ctx.text('資料：' + FACTS[f].source, { x: L, y: 1036, size: 20, weight: 400, color: '#8e93a0', order: 15, shadow: 0.5 })) : null);
  const tag = ov.add(ctx.text('示意', { x: 1772, y: 79, size: 22, weight: 500, color: '#c9ccd6', tracking: 0.2, align: 'center', valign: 'middle', order: 22, shadow: 0.6 }));
  const tagBox = ov.add(new ctx.Panel({ x: 1724, y: 60, w: 96, h: 36, r: 18, color: '#ffffff', fill: 0, stroke: '#ffffff', strokeW: 1.2, strokeA: 0.4, order: 21 }));
  let scrimA = 0;
  const api = {
    S, heads, caps,
    // q: question-card visibility. Card: in 0–0.7s of beat 0, out 2.4–3.1s. Kicker fades in as card leaves.
    update(s) {
      const qa = s.k(0, 0, 0.7, E.out3) * (1 - s.k(0, 2.4, 3.1, E.in2)) * (1 - clamp(s.exit * 2));
      const ty = (1 - s.k(0, 0, 0.9, E.out4)) * 26;
      qBg.alpha(qa).set(320, 400 + ty, 1280, 250); qBar.alpha(qa).set(320, 400 + ty, 6, 250);
      qLab.y = 452 + ty; qTxt.y = 556 + ty; qLab.alpha = qa; qLab.show(qa > 0 ? 1 : 0, { style: 'fade' }); qTxt.show(s.k(0, 0.15, 1.2, E.lin), { style: 'blur', by: 'glyph', stagger: 0.5, q: s.k(0, 2.4, 3.1, E.lin) });
      const ka = s.k(0, 2.9, 3.8, E.out3) * (1 - clamp(s.exit * 2));
      kick.show(ka, { style: 'fade' }); kDot.alpha(ka);
      const b0 = 3.2; // beat-0 headline waits for the card
      heads.forEach((h, b) => { if (!h) return; const a = b === 0 ? b0 : 0.35; reveal(h, s, b, { a, z: a + (b === S.heroBeat ? 1.6 : 1.1), style: b === S.heroBeat ? 'blur' : 'rise', by: 'glyph', stagger: 0.45 }); });
      caps.forEach((c, b) => { if (cc()) reveal(c, s, b, { a: b === 0 ? b0 + 0.4 : 0.8, z: (b === 0 ? b0 + 0.4 : 0.8) + 0.8, style: 'fade', by: 'line', stagger: 0 }); else c.show(0); });
      srcs.forEach((c, b) => { if (c) reveal(c, s, b, { a: b === 0 ? b0 + 0.8 : 1.2, z: (b === 0 ? b0 + 0.8 : 1.2) + 0.8, style: 'fade', stagger: 0 }); });
      let ta = 0; for (let b = 0; b < n; b++) if (S.illustration[b]) ta = Math.max(ta, s.k(b, 0.4, 1.2, E.lin) * (b + 1 < n ? 1 - s.k(b + 1, 0, 0.6, E.lin) : 1));
      ta *= 1 - clamp(s.exit * 2); tag.alpha = ta * 0.9; tag.show(ta > 0 ? 1 : 0, { style: 'fade' }); tagBox.alpha(ta * 0.9);
      // scrim follows whether anything is written over the picture
      let w = qa; for (let b = 0; b < n; b++) if (heads[b]) w = Math.max(w, s.k(b, b === 0 ? b0 : 0.2, (b === 0 ? b0 : 0.2) + 1, E.lin) * (b + 1 < n ? 1 - s.k(b + 1, 0, 0.8, E.lin) : 1));
      scrimA = scrimStrength * Math.max(w, cc() ? 0.6 : 0) * (1 - clamp(s.exit * 1.5));
      sc.set(scrimA);
    },
    post(rt) { sc.draw(rt); },
    qa: (s) => s.k(0, 0, 0.7) * (1 - s.k(0, 2.4, 3.1)),
  };
  const prevPost = st.post; st.post = (rt, s) => { if (prevPost) prevPost(rt, s); api.post(rt); };
  return api;
}
