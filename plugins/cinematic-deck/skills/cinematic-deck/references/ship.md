# Phase 8 — Ship

```bash
npm test && npm run lint
npm run build            # docs/index.html ← deck/build/<name>_v<package.json version>.html
npm run verify           # pass: true, no requests, no console errors, no shader errors
```

## Publish

- GitHub Pages from `main` / `docs/` → `https://<user>.github.io/<repo>/` (`?auto` for the film, plain for presenting).
- Check the Pages run: `gh run list -L 1`.

## Version and release

```bash
# bump "version" in package.json (semver: fix → patch, feature → minor), rebuild, commit
git tag -a v1.2.0 -m "v1.2.0 — what changed"
git push origin HEAD v1.2.0
gh release create v1.2.0 deck/build/<name>_v1.2.0.html --title "v1.2.0 — …" --notes "…"
```

Attach the single HTML file: it plays offline, a backup for venues with bad Wi-Fi.

## Before announcing

Open the live URL on: desktop Chrome, Safari (Mac, Retina), a phone (rotate prompt, tap/swipe). Present through the
whole film once in manual mode with the outline drawer and shortcuts.
