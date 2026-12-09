# Phase 7 — Performance

Budget (`deck/deck.json` → `"perf": { "gpu": {…}, "igpu": {…} }`):

| key | meaning |
|---|---|
| `jankPct` | % of frames dropped — interval > 1.5 × the display's own measured interval (works at 60/120 Hz and over Remote Desktop) |
| `worstInterval` | longest gap between two frames during playback (a visible freeze), ms |
| `costP50`, `sceneCostP50` | median frame cost = max(CPU, GPU), overall and per scene (skipped when GPU timers read the display wait) |
| `sceneJankPct` | % dropped frames per scene |
| `transitionCostP50`, `transitionJankPct` | the same for cuts, which draw two scenes at once (on a weak GPU the engine also drops bloom for a heavy cut) |
| `playbackLongTaskMs` | longest main-thread stall after playback starts (loading stalls are hidden by the title card) |

## Measure the whole film — it is a test

```bash
npm run perf              # discrete GPU → verify-out/perf-gpu.json, judged by tools/perf-budget.mjs (exit 1 = over budget)
npm run perf:igpu         # forced low-power GPU — a stand-in for ordinary laptops
npm run perf -- --save    # also refresh the committed baseline perf/gpu.json (npm test checks the baselines)
python -I tools/perf.py docs/index.html --profile cpu4   # 4× CPU throttling (main-thread bound devices)
```

**GPU timer caveat:** on some local displays the GPU timer spans the wait for the display, so every frame "costs" one
frame interval. The budget then skips cost checks (`note: cost not judged`) and judges dropped frames only.

It autoplays the film (`?auto&prof&speed=3`) and records per frame: CPU time, GPU time (timer query — independent of
display refresh, so it works over Remote Desktop), scene/beat tag and quality level; plus long tasks (> 50 ms). Report:
p50/p95/p99/max per scene, frames over budget, worst beats. `?prof=parts` splits GPU time into scene draw vs post.

## What the engine already does

- Preloads every scene behind the title card (scene build, `compileAsync` parallel shader compile, first draw per beat).
- Adaptive quality (`engine/src/engine/costmeter.js`, unit-tested): once a second it looks at dropped frames and a
  robust GPU cost (low percentile, immune to display-wait spikes). It lowers quality **only when frames actually drop**
  and the GPU looks like the cause; it raises only when the GPU is measurably light. It lowers the 3D scene's
  resolution first (text/UI stay sharp); only the weakest GPUs lower everything. Ignores loading and scene starts;
  remembers a level only after steady play.
- Fixed-size 3D buffers; quality and transition scaling only change the viewport (no reallocation hitches).
- Canvas snapped to whole pixels at real DPR (desktop budget 4K, phones ~1080p).

## What you control in scenes

- Triangle counts: instance repeats (`scatter`) and give far repeats a LOD (the tea hillside went 2.9 M → 0.66 M tris).
- Per-pixel cost: avoid stacking noise octaves; drop octaves finer than a pixel (`fwidth`); skip effects whose
  uniform is zero.
- Transitions draw two scenes at once — keep both sides of the heaviest cuts lighter.
- Never read pixels back (`readPixels`) during playback; never allocate render targets mid-scene.
- Offscreen warm-up draws run the scene's update: they must not touch the DOM (the engine mutes link placement while
  warming — keep any new DOM overlay behind the same flag) and must not resize (a resize re-rasterises all text).
