// Scene/beat runtime: timing, transitions, navigation, autoplay, adaptive resolution, warm-up and test hooks.
import * as THREE from 'three';
import { createGfx, createView, Overlay } from './gfx.js';
import { createType } from './text.js';
import { Panel, Stroke, Img } from './shapes.js';
import { clamp, damp, E } from './util.js';
import { assetTexture, createLinks } from './links.js';

export async function createDeck({ canvas, scenes, transitions, audio, qs = new URLSearchParams() }) {
  const headless = qs.has('headless');
  const gfx = createGfx(canvas, { headless });
  gfx.still = qs.has('still');
  const view = createView();
  let ppu = 1;
  const type = createType(() => ppu);
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: 960, py: 540, down: false };
  const links = createLinks(view);
  const ctx = {
    THREE, gfx, view, type, audio, mouse, Panel, Stroke, Img, qs,
    text: (t, o) => type.text(t, o), overlay: () => new Overlay(gfx, view),
    sfx: (name, o) => { if (!audio.quiet) audio.hit(name, o); }, cache: {}, deck: null,
    tex: (name, o) => assetTexture(name, o), link: (o) => links.link(o),
  };
  const A = gfx.target({}), B = gfx.target({}), X = gfx.target({});

  class Runtime {
    constructor(def, i) {
      this.def = def; this.i = i; this.inst = null; this.ready = false;
      const n = def.beats.length; const self = this;
      this.s = { t: 0, dt: 0, beat: 0, n, p: new Array(n).fill(0), since: new Array(n).fill(0), enter: 1, exit: 0, dir: 1, mouse, view, q: 1, fired: {},
        at: (b) => self.s.p[b] * def.beats[b].dur,
        k: (b, a, z, ease = E.io3) => ease(clamp((self.s.p[b] * def.beats[b].dur - a) / Math.max(1e-4, z - a))),
        once(key, cond, fn) { if (cond && !this.fired[key] && this.dt > 0 && this.dir > 0) fn(); this.fired[key] = !!cond; },
      };
    }
    async init() {
      if (this.ready) return;
      if (!this._init) this._init = (async () => { gfx.owner = this; try { this.inst = this.def.create(ctx); const r = this.inst.init && this.inst.init(); gfx.owner = null; if (r) await r; } finally { gfx.owner = null; } this.ready = true; })();
      return this._init;
    }
    park(on) { if (!this.ready || headless || this.parked === on) return; this.parked = on; gfx.park(this, on); if (!on && this.inst.resize) this.inst.resize(); }
    reset(beat = 0, done = false) {
      const s = this.s; s.t = 0; s.beat = beat; s.enter = 1; s.exit = 0; s.fired = {};
      for (let b = 0; b < s.n; b++) { s.p[b] = done && b <= beat ? 1 : 0; s.since[b] = done && b <= beat ? 60 : 0; }
    }
    step(dt) {
      const s = this.s, B = this.def.beats; s.dt = dt; s.t += dt;
      for (let b = 0; b < s.n; b++) {
        if (b <= s.beat) { s.since[b] += dt; if (s.since[b] >= (B[b].delay || 0)) s.p[b] = Math.min(1, s.p[b] + dt / B[b].dur * (b < s.beat ? 3 : 1)); }
        else { s.since[b] = 0; s.p[b] = Math.max(0, s.p[b] - dt / B[b].dur * 2.4); }
      }
      this.inst.update(s);
    }
    render(rt) { this.inst.render(rt, this.s); }
  }

  const R = scenes.map((d, i) => new Runtime(d, i));
  const T = {}; for (const k in transitions) T[k] = { def: transitions[k], inst: null };
  const getT = (name) => { const t = T[name] || T.fade; if (!t.inst) { gfx.owner = t; try { t.inst = t.def.create(ctx); } finally { gfx.owner = null; } } if (t.parked) { gfx.park(t, false); t.parked = false; } return t; };
  let cur = -1, tr = null, auto = qs.has('auto'), muted = false, clock = 0, last = 0, blackT = 0, black = 0, paused = false, frozen = false, queued = 0, Q = 1;
  const listeners = {}; const fire = (e, d) => (listeners[e] || []).forEach((f) => f(d));

  const deck = {
    ctx, gfx, view, R, scenes, audio,
    get cur() { return cur; }, get trans() { return tr; }, get auto() { return auto; }, get muted() { return muted; },
    on(e, f) { (listeners[e] = listeners[e] || []).push(f); return deck; },
    advance() {
      queued = 0;
      if (tr) { tr.speed = 3.2; queued = 1; return; }
      const r = R[cur];
      if (r.s.beat < r.s.n - 1) { r.s.beat++; r.s.dir = 1; audio.emit('beat', { scene: r.def.id, beat: r.s.beat }); fire('move'); }
      else if (cur < R.length - 1) deck.go(cur + 1, { with: scenes[cur + 1].enterWith || 'fade' });
    },
    back() {
      if (tr) { tr.speed = 3.2; return; }
      const r = R[cur]; r.s.dir = -1;
      if (r.s.beat > 0) { r.s.beat--; const b = r.def.beats[r.s.beat]; r.s.since[r.s.beat] = (b.delay || 0) + b.dur - 1.5; audio.emit('back', {}); fire('move'); }
      else if (cur > 0) deck.go(cur - 1, { with: scenes[cur].enterWith || 'fade', reverse: true, beat: scenes[cur - 1].beats.length - 1 });
    },
    async go(i, { with: w = 'fade', reverse = false, beat = 0 } = {}) {
      if (i === cur || i < 0 || i >= R.length) return;
      const r = R[i]; await r.init(); r.park(false); r.reset(beat, reverse || beat > 0);
      if (reverse) { const b = r.def.beats[beat]; r.s.since[beat] = (b.delay || 0) + b.dur - 1.5; r.s.p[beat] = 0.75; }
      r.inst.enter && r.inst.enter(r.s);
      const t = getT(w);
      if (cur < 0) { cur = i; fire('move'); settle(); return; }
      tr = { from: cur, to: i, T: t, name: w, p: 0, t: 0, dur: t.def.dur * (reverse ? 0.6 : 1), speed: 1, reverse, linked: w !== 'fade' };
      t.inst.start && t.inst.start();
      audio.emit('transition', { name: w, from: scenes[cur].id, to: scenes[i].id, dur: tr.dur, reverse });
      fire('move');
    },
    jump(id, beat = 0) {
      const i = typeof id === 'number' ? id : scenes.findIndex((s) => s.id === id); if (i < 0) return;
      if (i === cur && !tr) { R[i].reset(beat, beat > 0); R[i].inst.enter && R[i].inst.enter(R[i].s); fire('move'); return; }
      if (tr) finish();
      deck.go(i, { with: 'fade', beat });
    },
    setAuto(v) { auto = v; fire('auto'); },
    // hold the film (time stops, sound off) e.g. while a phone is held upright
    freeze(v) { if (frozen === !!v) return; frozen = !!v; audio.mute(frozen || muted); },
    toggleBlack() { blackT = blackT ? 0 : 1; },
    mute(v) { muted = v ?? !muted; audio.mute(muted); fire('mute'); },
    // advance cue: 'anim' while the beat animates, 'wait' once it is done and waiting for input (or counting down in autoplay)
    cue() {
      if (cur < 0) return { s: 'none', paused: true };
      if (tr) return { s: 'trans', auto, paused: paused || headless };
      const r = R[cur], b = r.def.beats[r.s.beat], since = r.s.since[r.s.beat] || 0, end = (b.delay || 0) + b.dur;
      const last = cur === R.length - 1 && r.s.beat === r.s.n - 1;
      return { s: last ? (since < end ? 'anim' : 'end') : since < end ? 'anim' : 'wait', auto, k: auto ? clamp((since - end) / (b.hold ?? 2.5)) : 0, beat: r.s.beat, n: r.s.n, paused: paused || headless };
    },
    info() { const r = R[tr ? tr.to : cur]; return { scene: r.def.id, index: r.i, beat: r.s.beat, title: r.def.title, notes: (r.def.notes || [])[r.s.beat] || '' }; },
    errors: gfx.errors,
  };
  ctx.deck = deck;

  function finish() {
    if (!tr) return; const { from, to } = tr;
    R[from].s.exit = 0; R[to].s.enter = 1; R[from].inst.exit && R[from].inst.exit(R[from].s);
    cur = to; tr = null; fire('move'); settle(); if (queued) { queued = 0; deck.advance(); }
  }
  function settle() {
    R.forEach((r, i) => r.park(Math.abs(i - cur) > 1));
    for (const k in T) if (k !== 'fade' && T[k].inst && !T[k].parked && k !== (scenes[cur + 1] || {}).enterWith && k !== scenes[cur].enterWith) { gfx.park(T[k], true); T[k].parked = true; }
    if (!headless) for (const d of [1, 2]) { const r = R[cur + d]; if (r && !r._warm) setTimeout(() => warm(r, { bg: d === 1 ? true : 'idle' }), 250 * d); }
  }
  // compile every program a callback would draw, without drawing: render() is swapped for compileAsync, which uses
  // KHR_parallel_shader_compile where available, so shader compilation no longer freezes the main thread
  async function precompile(fn) {
    const R = gfx.r; if (!R.compileAsync) return; const orig = R.render, jobs = [];
    R.render = (sc, cam) => { try { jobs.push(R.compileAsync(sc, cam).catch(() => {})); } catch { /* compile later */ } };
    links.muted = true; try { fn(); } catch { /* the real warm pass below reports errors */ } finally { R.render = orig; links.muted = false; }
    await Promise.all(jobs);
  }
  // warm = build a scene, compile its programs, draw each beat and its entry transition once (so playback never stalls).
  // Warms run one at a time (a queue) and yield a frame between steps, so they can run in the background while the film
  // plays; a scene that becomes the current/transitioning one mid-warm is left alone (no state reset under the viewer).
  let wq = Promise.resolve();
  const nextFrame = () => new Promise((res) => requestAnimationFrame(() => res()));
  const busy = (r) => r.i === cur || (tr && (tr.to === r.i || tr.from === r.i));
  function warm(r, { bg = false } = {}) {
    if (r._warm) return r._warmP || Promise.resolve(); r._warm = true;
    r._warmP = wq = wq.then(() => doWarm(r, bg)); return r._warmP;
  }
  async function doWarm(r, bg) {
    const q0 = audio.quiet; audio.quiet = true; let aborted = false; links.muted = true;
    // bg === 'idle': only work while the film is holding still (beat finished, waiting for a click / the autoplay hold)
    const calm = () => { const c = deck.cue(); return c.s === 'wait' || c.s === 'end' || c.s === 'none'; };
    const step = async () => {
      links.muted = false; try { await stepWait(); } finally { links.muted = true; }
    };
    const stepWait = async () => {
      if (bg) await nextFrame();
      if (bg === 'idle') while (!calm()) { await nextFrame(); if (busy(r)) break; }
      if (bg && busy(r)) { aborted = true; throw new Error('busy'); }
    };
    try {
      if (bg && busy(r)) { aborted = true; return; }
      await step(); links.muted = false; await r.init(); links.muted = true; await step(); r.park(false); const s = r.s;
      links.muted = false; await precompile(() => { for (let b = 0; b < s.n; b++) { r.reset(b, true); s.p[b] = 0.5; if (b === 0 && r.inst.enter) r.inst.enter(s); r.step(1e-4); r.render(B); } }); links.muted = true;
      for (let b = 0; b < s.n; b++) { await step(); r.reset(b, true); s.p[b] = 0.5; if (b === 0 && r.inst.enter) r.inst.enter(s); r.step(1e-4); r.render(B); }
      await step(); const t = getT(r.def.enterWith || 'fade'); r.reset(0); s.enter = 0.5; r.step(1e-4); t.inst.start && t.inst.start();
      for (const p of [0.25, 0.5, 0.75]) t.inst.render({ A: B, B, p, out: X, a: r, b: r, sa: s, sb: s, time: 0 });
      if (!r.thumb) { await step(); r.reset(s.n - 1, true); r.step(1e-4); r.render(B); r.thumb = thumb(B); }
    } catch (e) { if (!aborted) console.warn('warm', r.def.id, e && e.message); }
    finally {
      links.muted = false; audio.quiet = q0;
      if (aborted) r._warm = false;   // try again later, when it is off screen
      else { r.reset(0); if (bg && cur >= 0 && Math.abs(r.i - cur) > 1) r.park(true); }
    }
  }
  const thumbRT = gfx.target({ w: 384, h: 216, type: THREE.UnsignedByteType });
  function thumb(src) {
    gfx.copy(src, thumbRT); const px = new Uint8Array(384 * 216 * 4); gfx.r.readRenderTargetPixels(thumbRT, 0, 0, 384, 216, px);
    const c = document.createElement('canvas'); c.width = 384; c.height = 216; const g = c.getContext('2d'); const im = g.createImageData(384, 216);
    for (let y = 0; y < 216; y++) im.data.set(px.subarray((215 - y) * 384 * 4, (216 - y) * 384 * 4), y * 384 * 4);
    g.putImageData(im, 0, 0); return c.toDataURL('image/jpeg', 0.82);
  }
  // warm the first `upTo` scenes now (the loader waits on this); the rest are warmed by warmRest() in the background
  deck.warmAll = async (progress, { upTo = R.length } = {}) => {
    resize(); const n = Math.min(upTo, R.length);
    for (let i = 0; i < n; i++) {
      await new Promise((r) => setTimeout(r, 0)); await warm(R[i]); gfx.gl.finish(); if (i > 1) R[i].park(true);
      progress && progress((i + 1) / n); await new Promise((r) => requestAnimationFrame(r));
    }
  };
  // background warm, nearest-ahead scene first; never touches the scene on screen
  deck.warmRest = async () => {
    for (;;) {
      const left = R.map((r, i) => i).filter((i) => !R[i]._warm); if (!left.length) return;
      const order = left.filter((i) => !busy(R[i])).sort((a, b) => ((a - cur + R.length) % R.length) - ((b - cur + R.length) % R.length));
      if (!order.length) { await new Promise((res) => setTimeout(res, 800)); continue; }
      const r = R[order[0]];
      await warm(r, { bg: 'idle' }); if (!R[order[0]]._warm) continue;
      await new Promise((res) => setTimeout(res, 120));
    }
  };

  function resize() {
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight; const coarse = matchMedia('(pointer:coarse)').matches; let dpr = Math.min(devicePixelRatio || 1, 3);
    if (qs.get('px')) dpr = +qs.get('px');
    // the canvas is a fixed 16:9 box (CSS); render it at the device's real pixel density, capped by a pixel budget (phones ~1080p)
    let W = cw * dpr, H = ch * dpr; const k = Math.min(1, Math.sqrt((coarse ? 1920 * 1080 : 2560 * 1440) / (W * H))); W = Math.round(W * k); H = Math.round(H * k);
    view.resize(W, H); gfx.resize(Math.max(2, Math.round(W * Q)), Math.max(2, Math.round(H * Q)), W, H); ppu = view.scale * Q; view.ppu = ppu; gfx.q = Q; type.refresh();
    for (const r of R) if (r.ready && r.inst.resize) r.inst.resize();
  }
  // adaptive resolution
  const LADDER = [1, 0.86, 0.74, 0.62]; let ema = 16, acc = 0, good = 0, drops = [0, 0, 0, 0];
  function adapt(ms) {
    if (headless || document.hidden || ms > 250 || tr) return;
    ema = ema * 0.94 + ms * 0.06; acc += ms; good = ms < 17.5 ? good + ms : Math.max(0, good - ms * 10);
    const i = LADDER.indexOf(Q);
    if (ema > 22 && acc > 1500 && i < LADDER.length - 1) { drops[i]++; Q = LADDER[i + 1]; acc = good = 0; ema = 15; resize(); }
    else if (i > 0 && good > 6000 && acc > 7000 && drops[i - 1] < 3) { Q = LADDER[i - 1]; acc = good = 0; resize(); }
  }
  function tick(dt) {
    clock += dt; const k = damp(6, dt);
    mouse.x += (mouse.tx - mouse.x) * damp(4, dt); mouse.y += (mouse.ty - mouse.y) * damp(4, dt); black += (blackT - black) * k;
    if (tr) {
      tr.t += dt * tr.speed; tr.p = clamp(tr.t / tr.dur);
      const a = R[tr.from], b = R[tr.to], pp = tr.reverse ? 1 - tr.p : tr.p, first = tr.reverse ? b : a, second = tr.reverse ? a : b;
      first.s.exit = tr.linked ? pp : 0; second.s.enter = tr.linked ? pp : 1; a.s.q = b.s.q = Q; a.step(dt); b.step(dt);
      if (tr.p >= 1) finish();
    } else if (cur >= 0) {
      const r = R[cur]; r.s.q = Q; r.step(dt);
      if (auto) { const b = r.def.beats[r.s.beat]; if (r.s.since[r.s.beat] > (b.delay || 0) + b.dur + (b.hold ?? 2.5)) { if (cur === R.length - 1 && r.s.beat === r.s.n - 1) deck.setAuto(false); else deck.advance(); } }
    }
    audio.update(dt, { scene: cur >= 0 ? scenes[tr ? tr.to : cur].id : '', beat: cur >= 0 ? R[tr ? tr.to : cur].s.beat : 0 });
  }
  function frame() {
    if (cur < 0) return; let out = A;
    if (tr) {
      const a = R[tr.from], b = R[tr.to], rev = tr.reverse, first = rev ? b : a, second = rev ? a : b;
      first.render(A); second.render(B);
      tr.T.inst.render({ A, B, p: rev ? 1 - tr.p : tr.p, out: X, a: first, b: second, sa: first.s, sb: second.s, time: clock }); out = X;
    } else R[cur].render(A);
    gfx.present(out, clock, black);
    links.apply();
  }
  function loop(t) {
    requestAnimationFrame(loop); if (paused || frozen) { last = t; return; }
    const ms = t - last; last = t; adapt(ms); tick(Math.min(0.05, Math.max(0, ms / 1000))); frame();
  }
  if (!headless) {
    addEventListener('resize', resize);
    const pos = (e) => { const b = canvas.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2; return [x, y, ...view.fromClip(x, y)]; };
    addEventListener('pointermove', (e) => { const [x, y, px, py] = pos(e); mouse.tx = x; mouse.ty = y; mouse.px = px; mouse.py = py; });
    let sx = 0, sy = 0, st = 0, ptype = 'mouse';
    canvas.addEventListener('pointerdown', (e) => { ptype = e.pointerType || 'mouse'; mouse.down = true; sx = e.clientX; sy = e.clientY; st = performance.now(); audio.unlock(); });
    canvas.addEventListener('pointerup', (e) => {
      mouse.down = false; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? deck.advance() : deck.back(); return; }
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && performance.now() - st < 600 && e.button !== 2) deck.advance();
    });
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); if (ptype === 'mouse') deck.back(); });   // a long-press on touch is not 'back'
  }
  deck.start = async (id, beat = 0) => {
    resize(); const i = Math.max(0, scenes.findIndex((s) => s.id === id));
    const r = R[i]; await r.init(); r.park(false); r.reset(beat, beat > 0); r.inst.enter && r.inst.enter(r.s); cur = i; fire('move'); settle();
    if (!headless) { last = performance.now(); requestAnimationFrame(loop); }
  };
  // deterministic hooks for verification
  deck.test = {
    resize,
    async seek(id, beat, t = 99, { mx = 0, my = 0 } = {}) {
      paused = true; const i = scenes.findIndex((s) => s.id === id), r = R[i]; await r.init(); r.park(false); tr = null; cur = i;
      r.reset(0); r.s.enter = 1; mouse.x = mouse.tx = mx; mouse.y = mouse.ty = my; r.inst.enter && r.inst.enter(r.s);
      const h = 1 / 60;
      for (let b = 0; b <= beat; b++) { r.s.beat = b; const B0 = r.def.beats[b]; const dur = b < beat ? (B0.delay || 0) + B0.dur + 0.5 : t; for (let x = 0; x < dur; x += h) { clock += h; r.step(Math.min(h, dur - x)); } }
      frame();
    },
    async trans(id, p) {
      paused = true; const i = scenes.findIndex((s) => s.id === id); const a = R[i - 1], b = R[i];
      await a.init(); await b.init(); a.park(false); b.park(false);
      await deck.test.seek(scenes[i - 1].id, a.s.n - 1, a.def.beats[a.s.n - 1].dur + 0.5); cur = i - 1;
      const w = b.def.enterWith || 'fade', t = getT(w); b.reset(0); b.inst.enter && b.inst.enter(b.s);
      tr = { from: i - 1, to: i, T: t, name: w, p: 0, t: 0, dur: t.def.dur, speed: 1, reverse: false, linked: w !== 'fade' }; t.inst.start && t.inst.start();
      const h = 1 / 60; while (tr && tr.p < p - 1e-6) tick(Math.min(h, (p - tr.p) * tr.dur + 1e-5));
      frame(); tr = null;
    },
    perf(id, n = 30) { const i = scenes.findIndex((s) => s.id === id); return gfx.time(() => { R[i].s.t += 1 / 60; R[i].render(A); gfx.present(A, 0, 0); }, n); },
    resume() { paused = false; last = performance.now(); },
  };
  return deck;
}
