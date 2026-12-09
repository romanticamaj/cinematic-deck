# Phase 7 — Sound

Deliverable: `deck/audio/*.ogg` + `deck/audio/sfx.json` + `deck/audio/README.md` (source and licence of every file), and
`npm run audio` passing. Without any files the engine plays its procedural score, so sound can come last.

## Ask first

Ask the user, one question at a time: do they want recorded music (a generator such as Suno costs credits — confirm
before every batch), ambience and real animal/event sounds (Freesound **CC0 only**, candidates shown to the user before
use), or the procedural score only. Never download or commit audio whose licence you have not checked.

## Three layers

| Layer | Files | Spec | Where it plays |
|---|---|---|---|
| Music bed | `<scene>.ogg` | stereo Opus 48 kHz ~72 kbps, -18 LUFS, peak ≤ -1 dBFS, a seamless loop of whole seconds (48 s, or 90 s for a shared bed), one key for the whole film | instead of the procedural bed; crossfades at scene changes |
| Ambience | `amb-<scene>.ogg` | mono Opus ~36 kbps, -20 LUFS, 30–48 s loop | one per scene, ~17 dB under the music (felt, not heard); crossfades at EVERY scene change |
| One-shots | `sfx-<scene>-<name>.ogg`, `<scene>-<name>.ogg` stingers | mono, 0.4–5 s, -18 LUFS | random pool per scene, or fixed cues on `scene:beat` |

Neighbouring scenes with the same mood should **share one music bed** — a new song every 30–40 s feels choppy. The
ambience still changes per scene, so the picture and the sound both move while the music carries on.

## deck/deck.json "music"

```jsonc
"music": {
  "level": 0.8,                       // music bus
  "stingerLevel": 0.63,               // one-shot stingers on the music bus (-4 dB: they swell)
  "loops": { "river": "paddy" },      // river plays paddy.ogg and does not restart between the two scenes
  "stingers": { "lanterns-release": "lanterns:2" },
  "exclude": ["title"]                // nothing can sound before the first click: a title-card loop is never heard
}
```

## deck/audio/sfx.json

```jsonc
{
  "level": { "amb": 0.15, "sfx": 0.42, "cue": 0.6 },   // the defaults: set by ear in the showcase
  "scenes": {
    "workshop": { "amb": "amb-workshop", "pool": ["sfx-workshop-owl", "sfx-workshop-bamboo"], "every": [8, 20], "gain": [0.5, 0.9] },
    "river": { "amb": "amb-river", "ambGain": 1.5 }
  },
  "cues": { "workshop:2": "sfx-workshop-magpie", "lanterns:2": "sfx-lanterns-whoosh" }
}
```

- `pool`: one file every `every` seconds at a random gain/pan, never the same one twice in a row. No one-shots on the
  recap-slide beat (the presenter is talking) or during a transition; the ambience also dips 6 dB on the slide.
- `cues`: beats count from 0; never cue the slide beat. The companion's first sound belongs on the beat where it first
  speaks or moves.
- `ambGain`: trims one ambience file that came out quieter or louder than the rest (`npm run audio` tells you which).
- A missing file only drops that entry, so a half-finished sound set still plays.

## How the engine plays it

Files are base64 in the HTML (offline, single file); only the current scene and its neighbours are decoded (a 48 s
stereo loop is ~18 MB of PCM). Until a loop is decoded the procedural bed plays and crossfades into it. Safari before
macOS 15.4 cannot decode Ogg Opus: the procedural score plays there instead.

## The check

`npm run audio` → `verify-out/audio.json`, judged against `deck.json "audio"`:

| Fails when | Default | Showcase bug it caught |
|---|---|---|
| a file's integrated loudness is under `minFileLUFS` | -40 LUFS | every ambience at -45…-70 LUFS (float64 measured as float32) |
| a file's true peak is over `maxFilePeak` | -0.5 dBFS | — |
| a scene's loudest 3 s is more than `maxSceneOverLU` over the film's median | 2 LU | lantern release +3 LU (stinger + whoosh swelling together) |
| ambience is not `ambUnder` dB under the music of its scene | 12–22 dB | a bed 16.4 dB under (inaudible) |

Fix the named file or level, rebuild, rerun. Then listen once on headphones and once on the room's speakers.

## Default levels (tuned by ear in the showcase)

Start here and change only what the user asks for, by the dB they name (`gain × 10^(dB/20)`):

| Knob | Default | What the showcase learned |
|---|---|---|
| `music.level` | 0.8 | the music carries the film |
| `music.stingerLevel` | 0.63 (-4 dB) | stingers swell for ~2 s; at full level the lantern release jumped +3.5 LU |
| `sfx.json level.amb` | 0.15 | ambience ~17 dB under the music: you feel the place, you do not listen to it (first tried 0.3: too present) |
| `sfx.json level.sfx` | 0.42 | random animal / event one-shots stay in the background (0.5 was a touch loud) |
| `sfx.json level.cue` | 0.6 (-4.4 dB) | fixed cues (the companion's first call, the release whoosh) |

When the user tunes by ear ("ambience 6 dB quieter"), change the level, rebuild, rerun `npm run audio`; if the new
taste is outside `ambUnder`, move the budget in `deck.json "audio"` with them — the test guards balance, the ear
sets taste.
