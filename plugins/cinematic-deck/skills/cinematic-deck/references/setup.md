# Phase 0 — Setup

## Requirements

- Node 20+, Python 3.10+ (`pip install fonttools brotli playwright pillow numpy`, then `python -m playwright install chromium`)
- FFmpeg on PATH (`ffmpeg -version`): `npm run audio` measures loudness with it.
- `gh` (GitHub CLI) for publishing; an image model for art (the demo used the Codex CLI — any model that can paint on
  a flat green background works).

## Start from the template

```bash
npx degit romanticamaj/cinematic-deck my-talk      # copy without history (no npm install needed: zero dependencies)
cd my-talk
```

Fonts are not committed. Download the variable TTFs from github.com/google/fonts — `ofl/notosanstc`,
`ofl/notoseriftc`, `ofl/jetbrainsmono` — and save them as `fonts-src/NotoSansTC.ttf`, `fonts-src/NotoSerifTC.ttf`,
`fonts-src/JetBrainsMono.ttf` (`fonts-src/` sits next to the repo's `engine/`), then run
`python -I engine/tools/make-fonts.py`. To use other families, adjust `engine/src/engine/text.js` `FAMILIES`.
The build subsets them to the glyphs your script actually uses.

```bash
npm run build      # → docs/index.html (single file, offline)
npm test && npm run lint
```

Open `docs/index.html`. If the demo film plays, the toolchain works. On Windows, run Python with `-X utf8` when a
build fails silently (esbuild errors are otherwise swallowed by the cp950 console).

## What to keep, what to replace

| Keep (engine + tooling) | Replace (your film) |
|---|---|
| `engine/` (renderer, transitions, audio, UI, loader) | `story/STORY.md` |
| `tools/` (build, lint, verify, perf, keyart, pov, sheet) | `deck/script.js`, `deck/facts.js`, `deck/deck.json` |
| `deck/scenes/lib/` kits (paper, shell, phone, props, cast) | `deck/scenes/*.js` (one per scene) + `index.js` |
| `test/` | `art-src/**`, `deck/assets/*` |

Start your own scenes with `npm run new-scene -- <id> "<title>"` (see SKILL.md, "First slide in 10 minutes"); delete
the showcase scenes you don't need from `deck/scenes/index.js` and `deck/script.js` once yours play.

Reuse kits freely (`paper.js` materials, `magpie`, `standee`, `props-*.js`); write new `props-<area>.js` files for
new worlds. Change `deck.json` (`name`, `title`, `lang`, `card`) first so builds are named after your film.

## URL switches worth knowing

`?auto` autoplay (K pauses it on a slide) · `?title` hold on the title card · `?fast` start before everything is preloaded · `#<scene>-<beat>`
deep link · `?prof` per-frame CPU/GPU log · `?fixq` lock full quality · `?lv=N` force quality level · `?speed=N`.
