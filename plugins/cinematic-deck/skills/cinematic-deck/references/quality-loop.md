# Phase 5 — Quality loop

Every visual change goes through: **build → shoot → look → compare → fix**. Never report a visual change you haven't
looked at.

## Tools

```bash
python -I engine/tools/build.py deck 0                       # dev build → deck/build/<name>_v0.html
python -I engine/tools/shot.py deck/build/<name>_v0.html out river:1:4 river:4:9 P:river   # id:beat:seconds, P:id = perf
python -I tools/sheet.py out                                  # contact sheet → out/s.jpg
npm run verify                                                # every beat: errors, requests, console, perf
```

Crop and zoom (`PIL`) when judging detail; compare before/after side by side at native pixels.

**Make sure you are looking at the new build:** check the build's exit code and that the output file's timestamp
changed before shooting — a failed build leaves the previous HTML in place and the screenshots look "unchanged".

`npm run e2e` drives a real browser through the presenter requirements (outline lists and lands on every slide,
manual hold, autoplay dwell, K pause, ← into a slide, jump mid-transition). Run it after any change to navigation,
the slide layer or the script.

## The five-differences loop (for props, characters, the companion)

1. Put the reference image and the current render side by side.
2. Write down the **five biggest differences** (silhouette and proportion first, then materials, then detail).
3. Fix those five only. Rebuild, reshoot, repeat until the differences are small.

Use a dev bench (`deck-dev-<name>/`, gitignored) that renders just the prop with debug views.

## Review checklist (run per scene before showing the user)

- Things that stand on things touch them (no floating, no sinking).
- Text written on objects is inside the object, readable, crisp.
- No sub-pixel speckle: thin lines continuous, no shimmering stripes (anti-alias with `fwidth`).
- Captions fit the bottom bar; headline doesn't collide with the subject.
- Camera framing at each beat's end is a good still (it is what the presenter talks over).
- The hero beat *shows* the core idea without the caption.
- Manual mode: beats that need talking time hold.
- Phone slide: full-frame text is native-resolution sharp; reference chips line up with their click areas.
