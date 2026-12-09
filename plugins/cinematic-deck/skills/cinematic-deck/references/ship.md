# Phase 8 — Ship

```bash
npm test && npm run lint
npm run build            # docs/index.html ← deck/build/<name>_v<package.json version>.html
npm run verify           # pass: true, no requests, no console errors, no shader errors
npm run e2e              # outline → every slide, holds, autoplay dwell, K pause, back / mid-transition jumps
npm run perf             # whole-film performance budget (and npm run perf:igpu for laptop-class GPUs)
```

## Publish

- GitHub Pages from `main` / `docs/` → `https://<user>.github.io/<repo>/` (`?auto` for the film, plain for presenting).
- Check the Pages run: `gh run list -L 1`.

## Version and release

Bump the versions together — `package.json`, `plugins/*/.claude-plugin/plugin.json`, `plugins/*/.codex-plugin/plugin.json`,
`.claude-plugin/marketplace.json` (metadata + plugin entry); `npm test` fails if they drift. Check both installs:
`claude plugin validate .`, and in Codex `codex plugin marketplace add <owner>/<repo>` then
`codex plugin add <plugin>@<marketplace>` (the Codex marketplace is `.agents/plugins/marketplace.json`).

```bash
# bump the versions (semver: fix → patch, feature → minor), rebuild, commit
git tag -a v1.2.0 -m "v1.2.0 — what changed"
git push origin HEAD v1.2.0
gh release create v1.2.0 deck/build/<name>_v1.2.0.html --title "v1.2.0 — …" --notes "…"
```

Attach the single HTML file: it plays offline, a backup for venues with bad Wi-Fi.

## Caches and renames

- GitHub Pages caches pages for up to ~10 minutes: check with `?v=<anything>` or a hard reload before saying "it's live".
- Link previews (`og` in deck.json): Facebook / LINE cache them — refetch with Facebook's Sharing Debugger.
- Renaming the repo changes the Pages URL (`/<old>/` starts returning 404; GitHub only redirects the repo): update
  `og.url`, the repo homepage, README links and badges; re-check both installs (Claude Code and Codex, see above).

## Before announcing

Open the live URL on: desktop Chrome, Safari (Mac, Retina), a real phone. Present through the whole film once in
manual mode with the outline drawer and shortcuts, and once in autoplay pausing on a slide with K.

Phone checklist: the film stays a 16:9 letterbox (never stretched) · rendering at the real DPR within the pixel budget
(check the budget line is code, not a comment) · upright → the rotate prompt pauses the film and mutes it · tap = next,
swipe = prev/next, long-press does not go back · ☰ stays visible (no hover on touch) · 44 px targets, no double-tap
zoom · nothing under the notch or home bar.
