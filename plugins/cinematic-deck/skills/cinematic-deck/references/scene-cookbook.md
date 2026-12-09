# Phase 4 & 6 — Scene cookbook

One file per scene in `deck/scenes/`, registered in `deck/scenes/index.js` (`SCENES` array, play order = SCRIPT order).
A scene is a pure function of beat state `s`: given the same `s`, it draws the same frame.

## Skeleton

```js
import * as THREE from 'three';
import { stage, E, clamp, lerp } from '@engine/scene.js';
import { byId } from '../script.js';
import { shell } from './lib/shell.js';
import { rig } from './lib/kit.js';
import { paperWorld, paperMat, backdrop, scatter, standee, magpie } from './lib/paper.js';
import { CAST } from './lib/cast.js';

const S = byId('river');
export const river = {
  id: S.id, title: S.title, enterWith: S.enterWith, bed: S.bed, beats: S.beats, notes: S.notes,
  create(ctx) {
    const st = stage(ctx, { sky: null, fov: 30, near: 0.05, far: 700,
      look: { exposure: 0.95, bloom: 0.6, contrast: 1.1, saturation: 1.05, vignette: 0.4, grain: 0.04 } });
    const { scene, cam } = st; scene.add(cam);
    const W = paperWorld(scene, { key: '#ffe2b8', keyDir: [0.4, 0.6, 0.5], keyI: 2.0, sky: '#8aa0c8', ground: '#3a2f28', fog: '#c9d4e8', density: 0.02 });
    scene.add(backdrop(W, { top: '#2b3a66', mid: '#7f8fb5', bottom: '#e8c9a0' }));
    // … props, standees, the companion …
    const cut = rig(cam, [                       // one camera key per beat (key i eases in when beat i starts)
      { p: [0, 1.6, 9], t: [0, 1.2, 0], fov: 30 },
      { p: [1.2, 1.4, 5], t: [0, 1.3, -1], fov: 28, ease: 3 },
      { p: [-2, 2.2, 7], t: [0, 1, -2], fov: 32 },
    ]);
    const sh = shell(ctx, st, 'river');           // place line, captions, headlines, scrim, letterbox, phone slide
    return {
      update(s) { cut(s); W.tick(s, cam); /* animate with s.k(beat, from, to, ease) */ sh.update(s); },
      render(rt, s) { st.render(rt, s); },
    };
  },
};
```

## Beat state `s`

`s.k(b, a, z, ease)` progress 0→1 between `a` and `z` seconds into beat `b` (the workhorse) · `s.at(b)` seconds into
beat b · `s.p[b]` beat progress · `s.beat` current beat · `s.n` beat count (includes the phone beat) · `s.t` clock ·
`s.exit` outgoing transition progress · `s.enter`. Previous beats are complete (p = 1) — write each beat's animation
so it ends in a stable pose.

## Building blocks (`deck/scenes/lib/`)

- `paper.js` — `paperWorld` (lighting/fog/lamp), `paperMat` (paper shading: mottle, fibre, translucency, gold trim,
  emission, feather mode), `card` (extruded cut-paper shape), `scatter` (instancing), `backdrop`, `standee`
  (character cut-outs), `magpie` (the parametric companion — reuse or replace with your own).
- `props-<area>.js` — parametric props per world (stations, lanterns, boats, tea bushes…). Copy the pattern for new
  worlds; give far-away repeats a low-detail LOD.
- `shell.js` — the shared overlay; never draw captions yourself.
- `phone.js` — the phone-slide layer (automatic when a SLIDES entry exists).

**Kit invariants:** keep the `face` attribute when merging or rotating `card()` geometry (or cut edges render cream);
give coloured paper a darker cut-edge colour (light edges turn into speckle at grazing angles).

**Resting contract:** anything that stands on something uses the surface height, not a guess
(`Raycaster` down onto the mesh, then add the foot offset — the magpie's feet sit `0.27 × scale` below its origin).

## Teaching layer

- **Recap slide** — automatic for every SLIDES entry: POV hands lift the phone, push in to a full-frame slide (drawn
  at native resolution), points appear one by one, reference chips appear. Timing rules live in
  `engine/src/engine/beatclock.js` (unit-tested): **manual** holds the complete slide until the next click (the
  "next" cue appears as soon as it is complete); **autoplay** dwells `max(3, 1.5 × points)` s, then pulls out;
  **K** pauses either mode on the slide. Every jump (outline, **S**, `#id-n`, ← from the next scene, even mid-transition)
  lands on the complete slide.
- **Hold beats for talking** — when a beat should wait for the presenter (e.g. questions written out before they fly
  away), split it: one beat writes and settles, the next beat performs the action.
- **Outline** — the ☰ drawer (top-right, or **T**) is built from SCRIPT order by `engine/src/engine/outline.js`
  (unit-tested): 「00 開場」 (title card), one row per scene (the closing scene without a slide is 「終」), and under it a
  「投影片」 row with the slide title whenever the scene has a recap slide. ↑/↓ + Enter works. Verify with `npm run e2e`.
- **Shortcuts / mobile** — `Shift+←/→` or `[ ]` sections, `1–9, 0` jump, `S` slide, `K` pause, `A` autoplay, `H` help;
  rotate prompt, tap / swipe and 44 px targets on phones.
- **Finale** — `deck/scenes/finale.js`: key art, film title, the N slide titles as a map, a clickable site link.

## Text on objects

Signs, lanterns, labels: paint the text into a 1024² canvas texture (`THREE.CanvasTexture`, mipmaps, anisotropy 8)
on a patch that follows the surface, sized to ~85% of the surface, measured *after* web fonts load. Small scaled
screen-text blocks look broken.
