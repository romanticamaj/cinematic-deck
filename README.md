<div align="center">

# Cinematic Deck

**Turn any talk, lesson or slide outline into a cinematic, story-driven 3D film deck —
one offline HTML file you can present beat by beat or play as a short film.**

A skill for **Claude Code and Codex** + a ready-to-fork engine. Story design → script → generated art → real-time three.js scenes →
phone-slide recaps → review loop → performance budget → release.

[![Release](https://img.shields.io/github/v/release/romanticamaj/cinematic-deck?color=2a47cf)](https://github.com/romanticamaj/cinematic-deck/releases)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-d97757)](#install-the-skill)
[![Codex plugin](https://img.shields.io/badge/Codex-plugin-10a37f)](#install-the-skill)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Made with three.js](https://img.shields.io/badge/made%20with-three.js-black)](https://threejs.org)

**English** · [繁體中文](README.zh-TW.md)

[**Watch the showcase film**](https://romanticamaj.github.io/cinematic-deck/?auto) ·
[**Present it**](https://romanticamaj.github.io/cinematic-deck/) ·
[**Offline HTML**](https://github.com/romanticamaj/cinematic-deck/releases/latest)

<p>
<a href="https://romanticamaj.github.io/cinematic-deck/?auto"><img src="docs/media/title.jpg" width="32%" alt="Title card"></a>
<a href="https://romanticamaj.github.io/cinematic-deck/"><img src="docs/media/outline.jpg" width="32%" alt="Outline drawer over a story scene"></a>
<a href="https://romanticamaj.github.io/cinematic-deck/"><img src="docs/media/phone-slide.jpg" width="32%" alt="Phone-slide recap"></a>
</p>

https://github.com/user-attachments/assets/2961530e-6432-47b1-8b78-4c6025213dfe

<sub>50-second demo, with sound — clicking through the showcase deck: story scenes, phone-slide recaps, the outline drawer, and the finale. On a phone, or if it doesn’t play here, <a href="https://romanticamaj.github.io/cinematic-deck/media/demo.mp4"><b>▶ watch it on GitHub Pages</b></a>.</sub>

</div>

---

## Why

Slides tell. Films show. Cinematic Deck keeps everything a presenter needs from slides — one idea at a time, a
recap slide, speaker notes, jump-to-section — and wraps it in a short film: a protagonist, a companion that grows one
ability per scene, real places, a camera that moves. The result is a **single HTML file** (no server, no internet) that
runs in any modern browser and adapts its quality to the machine it is shown on.

This repo contains:

- **The skill** (`plugins/cinematic-deck/`) — the complete production workflow, so your coding agent (Claude Code or Codex) can make one for *your* topic.
- **The engine and tooling** (`engine/`, `tools/`) — renderer, transitions, procedural audio, presenter UI, loader,
  build, lint, visual review, performance benchmark.
- **A showcase film** (`deck/`) — *A Taiwan Blue Magpie: from next-word prediction to AI agents*, an 11-lesson AI
  course made with this workflow. Fork it, then replace it with yours. ([making-of notes](deck/README.md))

## Install the skill

The same skill folder serves both agents (`.claude-plugin/` for Claude Code, `.agents/plugins/` + `.codex-plugin/` for
Codex).

**Claude Code:**

```text
/plugin install cinematic-deck --marketplace romanticamaj/cinematic-deck
```

or in two steps:

```text
/plugin marketplace add romanticamaj/cinematic-deck
/plugin install cinematic-deck@cinematic-deck
```

**Codex** (a Codex CLI that has `codex plugin`; tested with 0.169):

```bash
codex plugin marketplace add romanticamaj/cinematic-deck
codex plugin add cinematic-deck@cinematic-deck
```

Reference art comes from Codex image generation: inside Codex the agent draws it in-session; from Claude Code the skill
offers to install the Codex CLI and asks before every batch.

Then just ask:

> Turn my workshop outline (`talk.md`) into a cinematic deck — 8 scenes, a curious intern and a paper robot that
> learns one skill per scene, shown on a projector.

The skill scaffolds from this template, writes the story with you, and walks every phase below.

## How it works

```mermaid
flowchart LR
  A[Your outline] --> B[Story<br/>STORY.md]
  B --> C[Script<br/>script.js · facts · slides]
  C --> D[Art<br/>generated cast · key art]
  D --> E[Scenes<br/>one file per idea]
  E --> F{Review loop<br/>shoot · compare · fix}
  F -->|next scene| E
  F --> G[Teaching layer<br/>phone slides · outline]
  G --> H[Performance<br/>perf.py budget]
  H --> I[Ship<br/>Pages · tag · release]
```

| Phase | What you get | Guide |
|---|---|---|
| 0 Setup | Template builds and plays | [setup](plugins/cinematic-deck/skills/cinematic-deck/references/setup.md) |
| 1 Story | Premise, cast, one idea per scene, hero beats | [story](plugins/cinematic-deck/skills/cinematic-deck/references/story.md) |
| 2 Script | Every word on screen, lint-checked; cited facts | [script-format](plugins/cinematic-deck/skills/cinematic-deck/references/script-format.md) |
| 3 Art | Characters, key art, prop references (green-screen → WebP) | [art-pipeline](plugins/cinematic-deck/skills/cinematic-deck/references/art-pipeline.md) |
| 4 Scenes | three.js dioramas, camera per beat, shared overlay | [scene-cookbook](plugins/cinematic-deck/skills/cinematic-deck/references/scene-cookbook.md) |
| 5 Review | Screenshots, contact sheets, "five biggest differences" loop | [quality-loop](plugins/cinematic-deck/skills/cinematic-deck/references/quality-loop.md) |
| 6 Teaching layer | Phone-slide recaps, reference links, outline, finale | [scene-cookbook](plugins/cinematic-deck/skills/cinematic-deck/references/scene-cookbook.md#teaching-layer) |
| 7 Performance | Whole-film CPU/GPU benchmark on strong and weak GPUs | [performance](plugins/cinematic-deck/skills/cinematic-deck/references/performance.md) |
| 8 Ship | GitHub Pages, semver tag, release with offline HTML | [ship](plugins/cinematic-deck/skills/cinematic-deck/references/ship.md) |

## What every deck gets

<table>
<tr>
<td width="50%"><img src="docs/media/phone-in-hand.jpg" alt="POV: the protagonist lifts a phone"><br><b>Phone-slide recap.</b> Each scene ends in first person: the hero lifts a phone, we push into a plain slide with the key points — drawn at native resolution — then back to the story.</td>
<td width="50%"><img src="docs/media/phone-slide.jpg" alt="Full-frame recap slide with reference links"><br><b>Cited, clickable references.</b> One official link per vendor under every slide; every number on screen points to a verified source.</td>
</tr>
<tr>
<td><img src="docs/media/outline.jpg" alt="Outline drawer"><br><b>Built for presenting.</b> The ☰ outline jumps to the title card, every scene and every slide; slides hold until you move on (K pauses autoplay on a slide); section shortcuts, speaker notes, autoplay for the film version.</td>
<td><img src="docs/media/finale.jpg" alt="Finale map"><br><b>Bookends.</b> A game-style title card with a loading bird, and a finale that maps every lesson and ends on your link.</td>
</tr>
</table>

- **One offline file** — fonts subset to the glyphs you use, assets inlined; ~4–5 MB.
- **Smooth everywhere** — everything is preloaded behind the title card (parallel shader compile); quality adapts to
  *measured* GPU cost and lowers only the 3D layer so text stays sharp; the canvas maps 1:1 to device pixels.
- **Phones** — rotate prompt, tap / swipe, safe areas.
- **Quality tooling** — `npm run lint` (story rules), `npm run verify` (every beat, errors, requests),
  `tools/perf.py` (whole-film frame budget), `shot.py` / `sheet.py` (visual review).

## Showcase: *A Taiwan Blue Magpie*

An ecology guide and a bird photographer build a paper Taiwan blue magpie to finish a bird-survey report. Over two days
across Taiwan it grows — words, context, tools, MCP, permissions, rooms to work in, a goal, a habit, a flock — one
lesson per scene. (Traditional Chinese.)

<table>
<tr>
<td><img src="docs/media/scene-workshop.jpg" alt="Scene 1 — the paper bird"></td>
<td><img src="docs/media/scene-lagoon.jpg" alt="Scene 8 — give it a goal"></td>
</tr>
<tr>
<td><img src="docs/media/scene-ridge.jpg" alt="Scene 10 — a flock"></td>
<td><img src="docs/media/scene-lanterns.jpg" alt="Scene 11 — four questions on sky lanterns"></td>
</tr>
</table>

Measured with `tools/perf.py` over the whole film: RTX 5070 Ti — p95 8.6 ms, worst frame 22.7 ms; a 2-CU integrated
GPU (worst case) — p95 16.2 ms, 4 % of frames over budget.

## Presenting

| Key | Action |
|---|---|
| → / Space / click · ← | next / previous beat |
| Shift + ← → · `[` `]` | previous / next scene |
| 1–9, 0 · S · T / ☰ | jump to scene · this scene's slide · outline |
| K | pause / resume — stays on the current slide, also in autoplay |
| A · M · N / P · F · H | autoplay · sound · notes / notes window · fullscreen · help |

URL: `?auto` film · `?fast` start before preload finishes · `#river-3` deep link · `?prof` frame log.

## Use it without an agent

```bash
npx degit romanticamaj/cinematic-deck my-talk && cd my-talk
# fonts → fonts-src/ then: python -I engine/tools/make-fonts.py
npm run new-scene -- harbor "The harbor"     # a placeholder scene + its recap slide, wired in
npm run lint && npm run build                # open docs/index.html#harbor-3 (or press S) to see the slide
npm test && npm run verify && npm run e2e && npm run audio && npm run perf   # unit · page · presenter · sound · performance
npm run art -- prop station "a mountain railway station" --area alishan --run   # reference image via Codex
```

Requirements: Node 20+, Python 3.10+ (`pip install fonttools brotli playwright pillow numpy`,
`python -m playwright install chromium`). Then follow the phase guides above.

<details>
<summary>Repository layout</summary>

```text
.claude-plugin/marketplace.json     marketplace manifest (this repo is installable)
plugins/cinematic-deck/             the skill: SKILL.md + references/
engine/                             renderer, transitions, audio, presenter UI, loader (fork of 3D Showdeck)
tools/                              build · lint · verify · perf · keyart · pov · sheet
deck/                               the showcase film: script.js, facts.js, scenes/, assets/
story/                              story design + model review of the showcase
art-src/                            prompts and generated art sources
docs/                               the built film (GitHub Pages) + README media
```
</details>

## Credits

Engine adapted from [3D Showdeck](https://github.com/dr-jun/3d-showdeck) (MIT) · [three.js](https://threejs.org) (MIT) ·
Noto Sans/Serif TC, JetBrains Mono (OFL). Details in [NOTICE.md](NOTICE.md).

Made by [Gary Hsieh](https://garyhsieh.com) · [MIT](LICENSE)
