---
name: cinematic-deck
description: Use when the user wants to turn a talk, lesson, course outline or existing slide deck into a cinematic, story-driven, real-time 3D "film deck" — a single offline HTML file that plays as a short film (auto) or steps beat by beat (presenting), with a protagonist, scene-per-idea storytelling, phone-slide recaps, presenter outline/shortcuts and an adaptive performance budget. Triggers include 「把我的投影片做成電影感／故事感」「做一部像《一隻台灣藍鵲》那樣的簡報」「cinematic deck」「3D 故事簡報」「紙紮動畫投影片」, or a request to reproduce / adapt the cinematic-deck production workflow for a new topic.
---

# Cinematic Deck — the production workflow

This skill reproduces how *一隻台灣藍鵲：從文字接龍，到會做事的 AI 代理人* was made, so it can be applied to any topic:
a story film that teaches, rendered live in the browser (three.js + GLSL), shipped as one HTML file.

Demo: https://romanticamaj.github.io/cinematic-deck/ · Template repo: https://github.com/romanticamaj/cinematic-deck

**Core principle:** a story film, not a deck of questions. One protagonist, one companion object that *grows* one
ability per scene, every scene carries exactly ONE core idea, and every scene ends with a plain "phone slide" that
states that idea like a traditional slide. Picture, caption and slide all serve the same idea.

## Before you start

Read the user's material first (outline, slides, notes, links). Then settle, in conversation, the four things the
whole film hangs on — propose concrete options, don't interrogate:

1. **Audience and the N ideas** (6–12 scenes; one idea each, ordered so each builds on the previous).
2. **Protagonist + growing companion** (Gary + a paper magpie that gains words → tools → keys → a flock). The
   companion's growth IS the curriculum.
3. **World and look** (paper-craft dioramas of real places in the demo; any coherent handmade look works).
4. **Where it will be shown** (projector / laptop / phones) → sets the performance budget.

Write these into `story/STORY.md` before any code. Get a second-model review of the story (the demo used Codex)
and revise; it catches muddled metaphors cheaply.

## Workflow (do the phases in order; each has a deliverable you show the user)

| # | Phase | Deliverable | Reference |
|---|---|---|---|
| 0 | Scaffold from the template, confirm the demo builds | `npm run build` → `docs/index.html` opens | [setup](references/setup.md) |
| 1 | Story: premise, cast, scene table (place · time · one idea · hero beat) | `story/STORY.md` | [story](references/story.md) |
| 2 | Script: every word on screen, per beat; slides; sources | `deck/script.js`, `deck/facts.js`, `deck/deck.json`; `npm run lint` green | [script-format](references/script-format.md) |
| 3 | Art: characters, key art, props references (image model + green screen) | `art-src/**`, `deck/assets/*.webp` | [art-pipeline](references/art-pipeline.md) |
| 4 | Scenes: one file per scene, camera per beat, shell overlay | `deck/scenes/*.js` | [scene-cookbook](references/scene-cookbook.md) |
| 5 | Review loop: shots → contact sheet → "five biggest differences" → fix | screenshots each round | [quality-loop](references/quality-loop.md) |
| 6 | Teaching layer: phone slides, references row, outline, finale | works in manual and auto mode | [scene-cookbook](references/scene-cookbook.md#teaching-layer) |
| 7 | Performance: measure the whole film on a strong and a weak GPU | `tools/perf.py` report within budget | [performance](references/performance.md) |
| 8 | Ship: build, verify, publish, tag a release | live URL + GitHub release | [ship](references/ship.md) |

Work scene by scene once phase 2 is done: build one scene end-to-end (art → scene → review), show it, then do the
next. Keep a dev bench (`deck-dev-<name>/`, gitignored) for any prop or character that needs many iterations.

## Rules that keep it good

- **Words live in `deck/script.js` only.** Scene files draw; they never contain captions or lesson text.
- **One idea per scene, one hero beat per scene** (the 9–14 s beat where the idea is shown, not told).
  `npm run lint` enforces beat counts, durations, headline/caption/slide lengths and source ids.
- **Every number or factual claim on screen cites `deck/facts.js`**, and is marked `verified: true` only after the
  source was opened and the wording matched.
- **Look before you claim.** After every visual change: build, shoot the affected beats, *look at the images*,
  compare with the reference. Never report a visual fix you have not seen.
- **Real people:** only stylized generated art goes in the repo, never a real photo; never add personal data.
- **Presenting > animating:** manual mode must hold on anything the presenter talks over (phone slides, the
  "four questions" style beats). Autoplay may continue.

## Hard-won pitfalls (check these every time)

- Objects that rest on things: put feet/bases ON the actual surface (raycast it), don't guess heights.
- Text in 3D (signs, lanterns): never a tiny scaled screen-text block — paint it into a mipmapped canvas texture on
  the object's surface, sized to the surface.
- Sub-pixel detail (thin shafts, gold trims, stripes) turns into dotted lines: anti-alias with `fwidth`.
- Canvas must map 1:1 to device pixels (integer CSS box, real DPR) or everything looks broken on Retina.
- Never decide quality from frame intervals alone (a 30 Hz remote screen is not a slow GPU); use GPU timer
  queries, and never adapt while scenes are still being prepared.
- Preload everything behind the title card; keep 3D buffers fixed-size and scale the viewport instead.
- Windows: run Python with `-X utf8` when a tool shells out to esbuild, or build errors are swallowed.
- When generating JS from a script, a literal `'\n'` can become a real newline — grep the output.

## Hand-off checklist

Live URL works in Chrome, Safari and on a phone (rotate prompt) · `npm test`, `npm run lint`, `npm run verify` pass ·
`tools/perf.py` within budget on the target hardware · README has screenshots and controls · tagged release with the
offline HTML attached.
