# Phase 2 — Script format

All words live in `deck/script.js`. Scene files only draw. `npm run lint` checks the rules below.

## SCRIPT — one entry per scene, in play order

```js
{
  id: 'river', title: '一艘紙船', place: '嘉義・八掌溪　上午', core: '它只看得到這一輪送進來的內容。',
  enterWith: 'match',                          // transition INTO this scene (see list below)
  cut: { from: [0.5, 0.45], to: [0.5, 0.55] }, // optional, for match / wipe / tilt: screen points that line up
  bed: 'journey', heroBeat: 1,                  // music bed; index of the hero beat
  beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3 }, { dur: 6, hold: 2 }],
  headlines: ['', '每一輪都從頭讀', ''],        // in-picture lesson line per beat ('' = none), ≤ 12 字
  captions: ['…', '…', '…'],                    // narration subtitle per beat, ≤ 60 字
  notes: ['…', '…', '…'],                       // speaker notes per beat (N / P keys)
  sources: [null, 'F-02', null],                // fact id per beat (must exist and be verified)
  illustration: [false, true, false],           // true → shows the「示意」tag (picture is a metaphor)
}
```

Lint rules: 2–4 story beats · exactly one hero beat 9–14 s · other beats 4–7 s · first beat `delay` 1–3 s ·
headline ≤ 12 · `place` ≤ 16 · `core` ≤ 34 · caption ≤ 60 (CJK = 1 unit, a latin word = 1 unit) · sources exist and
are verified · 3–15 scenes by default (`"lint": { "minScenes": 3, "maxScenes": 15 }` in `deck/deck.json`) · every
SLIDES / REFS key matches a scene id · REFS vendors are `openai`, `claude`, `gemini`, `copilot`.

`npm run new-scene -- <id> "<title>"` writes a lint-clean SCRIPT + SLIDES stub for you.

Transitions (`enterWith`): `fade dip portal cloud thread shatter page dawn peel flare iris wash blackout match wipe mist
tilt dissolve`. Music beds (`bed`): `title journey pivot book hackathon research roadmap vision`.

## SLIDES — the phone-slide recap appended to each scene

```js
export const SLIDES = {
  river: { title: '上下文（Context）：一艘載量有限的船', points: ['…', '…', '…'],
           cap: 'Gary 看著船遠去，在手機上記下重點。', note: '…speaker note…' },
};
```

The script appends a final `phone` beat to every scene that has a slide (duration `6.4 + 1.2 × points` s, reading
time `max(3, 1.5 × points)` s — both from `engine/src/engine/beatclock.js`). The words around the slide (lesson
label, footer, references label) come from `deck.json`:
`"slide": { "lesson": "第 {n} 課", "footer": "片名　·　副標", "refs": "參考資料" }`. Title ≤ 20 units,
2–4 points ≤ 22 units each. Put the original term in brackets for jargon: 上下文（Context）.

## REFS — reference row under each slide

```js
export const REFS = { river: { openai: [url, title], claude: [url, title], gemini: [url, title], copilot: [url, title] } };
```

One official, *opened and checked* link per vendor per slide (`https` only — lint enforces). Drop vendors you don't
need; the row adapts.

## FACTS — every on-screen number or claim

```js
export const FACTS = { 'F-02': { claim: '…', short: '…', source: 'site · date · title', url: 'https://…', verified: true } };
```

`verified: true` only after opening the source and matching the wording (keep the matching line in a comment).

## deck.json

```json
{ "name": "my-film", "title": "片名：副標", "lang": "zh-Hant",
  "card": { "title": "片名", "sub": "副標", "credit": "Made by …", "creditHref": "https://…" } }
```

`card` drives the title card; `name` names the build files.

Add `"og": { "url": "https://<user>.github.io/<repo>/", "image": "og.jpg", "description": "…", "site": "…" }` for link previews: the build writes Open Graph + Twitter-card tags; put a 1200×630 `og.jpg` (crop of the title card) in `docs/`.

## Finale

The last SCRIPT entry can be `{ id: 'finale', finale: true, … }` with 2 beats (6 s + a 10 s hero) and no slide; its
scene (`deck/scenes/finale.js`) lists every slide title as a map and ends on your link.
