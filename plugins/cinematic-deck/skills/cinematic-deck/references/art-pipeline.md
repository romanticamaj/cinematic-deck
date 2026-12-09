# Phase 3 — Art pipeline

Ask before generating (SKILL.md, "Art and reference images"): image source, style anchor, the image list, then batch by
batch with the user's OK. The tool:

```bash
npm run art -- character gary_front "a field guide in a denim jacket, front view"          # writes the prompt only
npm run art -- character gary_front "a field guide in a denim jacket, front view" --run    # … and runs Codex
npm run art -- pov pov_phone "the hero's hands in denim cuffs holding a phone" --run
npm run art -- keyart keyart "the whole journey across the island in one landscape" --run
npm run art -- prop station "a small mountain railway station with a wooden platform" --area alishan --run
```

Prompts come from templates (`tools/art.mjs`, unit-tested): the style anchor from `art-src/style.md` verbatim, and the
keying contract per kind (characters on pure #00FF00, POV phone screen pure #FF00FF, key art 16:9 with a calm left third,
prop references on a neutral background). Without Codex, paste the printed prompt into any image model and save the PNG
at the printed path. After each image the tool prints the next step.

Characters, key art and reference images are painted by an image model; geometry, props and the companion are
built in code. Keep prompts next to their output in `art-src/<group>/prompt.md`.

## Characters (cut-out standees)

1. Write one style anchor and reuse it verbatim in every prompt (material, palette, line quality, lighting).
2. Ask for: full body, one pose per image (front / side / pointing / sitting / holding a camera…), the character
   centred, **pure #00FF00 background, no shadow on the ground, no props touching the frame edge**.
3. Generate: `npm run art -- character <name> "<subject>"` writes `art-src/cast/<name>.prompt.md` and prints the PNG
   path. **Codex** draws it in-session from that prompt and saves it at that path; other agents add `--run` (the tool
   launches the Codex CLI with stdin closed and checks that a *new* PNG appeared). Wait for (or stop) background generation runs before committing — a late run can overwrite a reference you have
   already approved. Logs (`codex-log*.txt`) are gitignored.
4. Key and register: `python -I tools/keyart.py art-src/cast/gary_front.png art-src/cast/gary_side.png …` — list the
   files (PowerShell does not expand `*.png` for Python; bash does) → `deck/assets/<name>.webp` (900 px tall) and
   regenerates `deck/scenes/lib/cast.js` (aspect ratios). Use in a scene with
   `standee(W, 'gary_point', { h: 1.7, aspect: CAST.gary_point })`.

If the user supplies a photo of a real person to base a character on: use it only as a reference for the model,
never commit it; commit only the stylized result.

## Key art (title card)

A single 1920×1080 painting of the whole film's world → `deck/assets/keyart.webp`. Leave the left third calm for the
title. The loader veils and slowly pushes it.

## POV phone (slides)

Hands holding a landscape phone, **screen pure #FF00FF**, background #00FF00 →
`python -I tools/pov.py art-src/pov/pov_phone.png` keys it and writes the screen rectangle to `deck/scenes/lib/pov.js`.

## Prop references

For any prop that matters (a station, a boat, a lantern): generate 2–4 reference images into `art-src/ref/<area>/`
with a `.md` note of what to copy (proportions, silhouette, materials). Build the prop parametrically in
`deck/scenes/lib/props-<area>.js` and iterate against the reference (see quality-loop). Don't commit downloaded web
images; use them only to look.

## Budgets

Assets are inlined into one HTML file: WebP, standees ≤ 900 px tall, key art ≤ 1920 px. The demo's whole film is
≈ 4.4 MB including fonts.
