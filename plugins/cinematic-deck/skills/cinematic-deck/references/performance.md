# Phase 7 — Performance

Budget: frames under 16.7 ms (60 Hz) on the hardware it will be shown on; no main-thread stalls during playback.

## Measure the whole film

```bash
python -I tools/perf.py docs/index.html --profile gpu    # default (discrete) GPU
python -I tools/perf.py docs/index.html --profile igpu   # forced low-power GPU — a stand-in for ordinary laptops
python -I tools/perf.py docs/index.html --profile cpu4   # 4× CPU throttling
```

It autoplays the film (`?auto&prof&speed=3`) and records per frame: CPU time, GPU time (timer query — independent of
display refresh, so it works over Remote Desktop), scene/beat tag and quality level; plus long tasks (> 50 ms). Report:
p50/p95/p99/max per scene, frames over budget, worst beats. `?prof=parts` splits GPU time into scene draw vs post.

## What the engine already does

- Preloads every scene behind the title card (scene build, `compileAsync` parallel shader compile, first draw per beat).
- Adaptive quality from measured GPU cost: lowers the 3D scene's resolution first (text/UI stay sharp), only the
  weakest GPUs lower everything; ignores loading time and scene starts; remembers a level only after steady play.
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
