"""Build one self-contained HTML: subset Noto Sans/Serif TC + JetBrains Mono fonts to the characters used, bundle the JS with esbuild,
inline everything. Usage: python3 -I tools/build.py <deck-dir> <version> [--dev]
A deck dir holds deck.json ({name, title, lang}), scenes/index.js (export const SCENES = [...]) and optional assets/**/*.jpg.
It can live anywhere; scenes import the engine as '@engine/...'. Output: <deck-dir>/build/<name>_v<version>.html
Needs: Python 3.10+, fontTools (pip install fonttools brotli), esbuild (tools/bin/esbuild, on PATH, or via npx),
and the font TTFs in vendor/fonts (SIL OFL 1.1, see vendor/fonts/README.md)."""
import base64, io, pathlib, re, shutil, subprocess, sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
import json
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if len(args) < 2: sys.exit('usage: python3 -I tools/build.py <deck-dir> <version> [--dev]')
DECK = pathlib.Path(args[0]).resolve(); ver = args[1]
dev = '--dev' in sys.argv
meta = json.loads((DECK / 'deck.json').read_text(encoding='utf-8'))
DECK_NAME, DECK_TITLE, DECK_LANG = meta['name'], meta.get('title', meta['name']), meta.get('lang', 'en')
entry = 'src/main_dev.js' if dev else 'src/main.js'

chars = set(chr(c) for c in range(0x20, 0x7F))
chars |= set('·×±°%→←↑↓…“”‘’「」『』《》〈〉—–―•∙★☆♥♡✓✔︎①②③④⑤⑥⑦⑧⑨⑩🔊🔇')
REPO_DECK = ROOT.parent / 'deck'  # dev decks under deck-dev-*/ reuse the real deck's text
for f in [*(ROOT / 'src').rglob('*.js'), *(f for d in {DECK, REPO_DECK} if d.exists() for f in d.rglob('*.js') if 'build' not in f.parts), *DECK.glob('*.json')]:
    chars |= set(f.read_text(encoding='utf-8'))
extra = ROOT / 'src' / 'charset.extra.txt'
if extra.exists():
    chars |= set(extra.read_text(encoding='utf-8'))
chars = {c for c in chars if ord(c) >= 0x20}
text = ''.join(sorted(chars))
FONTS = [('sans', 'NotoSansTC', [300, 400, 500, 700, 900]), ('serif', 'NotoSerifTC', [500, 700, 900]), ('mono', 'JetBrainsMono', [400, 600])]
fonts = {}
for fam, file, weights in FONTS:
    for w in weights:
        ttf = ROOT / 'vendor' / 'fonts' / f'{file}-{w}.ttf'
        if not ttf.exists(): sys.exit(f'missing font {ttf.name}: see vendor/fonts/README.md')
        font = TTFont(ttf)
        opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
        s = subset.Subsetter(opts); s.populate(text=text); s.subset(font)
        buf = io.BytesIO(); font.flavor = 'woff2'; font.save(buf)
        fonts[f'{fam}-{w}'] = 'data:font/woff2;base64,' + base64.b64encode(buf.getvalue()).decode()
fonts_js = 'window.__FONTS={' + ','.join(f'"{k}":"{v}"' for k, v in fonts.items()) + '};'
assets = {}
MIME = {'.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'}
ASSET_DIR = DECK / 'assets' if (DECK / 'assets').exists() else REPO_DECK / 'assets'   # dev decks share the film's cast
for f in (sorted(ASSET_DIR.rglob('*')) if ASSET_DIR.exists() else []):
    if f.suffix.lower() not in MIME: continue
    key = f.relative_to(ASSET_DIR).as_posix().rsplit('.', 1)[0]
    assets[key] = 'data:' + MIME[f.suffix.lower()] + ';base64,' + base64.b64encode(f.read_bytes()).decode()
fonts_js += 'window.__ASSETS={' + ','.join(f'"{k}":"{v}"' for k, v in assets.items()) + '};'


(DECK / 'build').mkdir(exist_ok=True)
out_js = DECK / 'build' / '_bundle.js'
local = ROOT / 'tools' / 'bin' / 'esbuild'
esb = [str(local)] if local.exists() else [shutil.which('esbuild')] if shutil.which('esbuild') else [shutil.which('npx') or 'npx', '--yes', 'esbuild@0.25']
cmd = [*esb, entry, '--bundle', '--format=iife', '--target=es2022', '--charset=utf8',
       '--alias:three=./vendor/three/three.module.js', '--alias:@engine=./src', f'--alias:@deck={DECK}', '--legal-comments=none', f'--outfile={out_js}', '--log-level=warning']
if not dev:
    cmd.append('--minify')
r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
if r.returncode:
    print(r.stdout, r.stderr); sys.exit(1)
if r.stderr.strip():
    print(r.stderr)
js = out_js.read_text(encoding='utf-8').replace('</script', '<\\/script')
lic = (ROOT / 'vendor' / 'three' / 'LICENSE').read_text(encoding='utf-8').strip()

CSS = """
:root{--panel:rgba(12,14,22,.92);--text:#f2f4f8;--dim:#a4abb8;--sel:#ffcf6b;color-scheme:dark}
html,body{height:100%}
body{margin:0;overflow:hidden;background:#0b1020;color:var(--text);font:15px/1.5 "NotoSansTC",system-ui,-apple-system,"Segoe UI",sans-serif}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none;background:#0b1020}
#ui{position:fixed;inset:0;pointer-events:none}
#ui>*{pointer-events:auto}
body.idle{cursor:none}
.notes{position:absolute;left:0;right:0;bottom:0;padding:18px 28px 22px;background:var(--panel);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 32px;align-items:start}
.notes p{margin:0;max-width:72ch;font-size:19px;white-space:pre-line}
.notes .meta{color:var(--dim);font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.over{position:absolute;inset:0;background:rgba(8,10,16,.96);overflow:auto;padding:40px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:22px;align-content:start}
.over button{all:unset;cursor:pointer;display:grid;gap:8px}
.over .th{aspect-ratio:16/9;background:#1b2030 center/cover;outline:2px solid transparent;outline-offset:3px;border-radius:6px}
.over .th.empty{background:linear-gradient(135deg,#1b2338,#2a3350)}
.over button:hover .th,.over button:focus-visible .th,.over button[aria-current=true] .th{outline-color:var(--sel)}
.over span{color:var(--dim);font-size:14px}
.help{position:absolute;right:24px;bottom:24px;background:var(--panel);padding:18px 22px;display:grid;grid-template-columns:auto auto;gap:4px 20px;max-width:calc(100vw - 48px);border-radius:10px}
.help b{font-weight:500}.help span{color:var(--dim)}
.toast{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);background:var(--panel);padding:8px 16px;font-size:14px;transition:opacity .4s;border-radius:8px}
.load{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 110%,#f6d7c3 0%,#b9b8ea 38%,#4c5fd8 72%,#1d2a8f 100%);color:#fff;display:grid;place-content:center;gap:16px;font:500 18px "NotoSansTC",sans-serif;transition:opacity .7s;letter-spacing:.02em}
.load.gone{opacity:0}
.load p{margin:0;text-align:center}
.load div{width:min(320px,70vw);height:3px;background:rgba(255,255,255,.25);border-radius:2px;overflow:hidden}
.load i{display:block;height:100%;width:0;background:#fff;transition:width .25s}
.sound-pill{position:absolute;left:24px;bottom:24px;background:rgba(12,14,22,.72);color:#f2f4f8;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:8px 16px;font:500 14px/1.2 "NotoSansTC",sans-serif;cursor:pointer;backdrop-filter:blur(8px);transition:opacity .45s,transform .25s;z-index:20}
.sound-pill:hover{background:rgba(24,28,40,.94);transform:translateY(-1px)}
.sound-pill.dim{opacity:.35}
.sound-pill.dim:hover{opacity:1}
body.idle .sound-pill.dim{opacity:0}
.deck-link{position:absolute;left:0;top:0;display:inline-flex;align-items:center;gap:12px;padding:12px 20px 12px 22px;border-radius:999px;background:rgba(10,14,30,.62);border:1px solid rgba(255,255,255,.34);color:#fff;text-decoration:none;font:600 22px/1.2 "NotoSansTC",sans-serif;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 8px 30px rgba(0,0,0,.28);transition:opacity .25s,background .2s,border-color .2s;white-space:nowrap;will-change:transform,opacity}
.deck-link span{font-weight:500;font-size:18px;color:#c9d6ff}
.deck-link i{font-style:normal;font-size:20px;color:#ffd9a6}
.deck-link:hover{background:rgba(30,40,80,.86);border-color:#ffd9a6}
body.idle .deck-link{cursor:pointer}
body.still .deck-link{transition:none}
.cue{position:absolute;right:26px;bottom:24px;display:inline-flex;align-items:center;gap:12px;padding:9px 16px 9px 16px;border-radius:999px;background:rgba(12,14,24,.55);border:1px solid rgba(255,255,255,.22);color:#fff;font:600 15px/1 "NotoSansTC",sans-serif;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);text-shadow:0 1px 6px rgba(0,0,0,.45);box-shadow:0 6px 24px rgba(0,0,0,.18);opacity:0;transform:translateY(6px);pointer-events:none;transition:opacity .45s ease,transform .45s ease,background .2s}
.cue.on{opacity:.9;transform:none;pointer-events:auto}
.cue.on:hover{opacity:1;background:rgba(24,30,52,.85);border-color:#ffd9a6}
.cue .dots{display:inline-flex;gap:5px}
.cue .dots b{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.3)}
.cue .dots b.done{background:rgba(255,217,166,.6)}
.cue .dots b.cur{background:#ffd9a6;box-shadow:0 0 8px rgba(255,217,166,.9)}
.cue .lbl{letter-spacing:.04em}
.cue i{font-style:normal;font-size:18px;color:#ffd9a6;display:inline-block;animation:cue-nudge 1.6s ease-in-out infinite}
.cue .ring{display:none;width:20px;height:20px;transform:rotate(-90deg)}
.cue .ring circle{fill:none;stroke-width:3}
.cue .ring .tr{stroke:rgba(255,255,255,.22)}
.cue .ring .fg{stroke:#ffd9a6;stroke-linecap:round}
.cue.auto .ring{display:block}
.cue.auto i{animation:none}
.cue.end i,.cue.end .ring{display:none}
.cue.end{cursor:default}
@keyframes cue-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}
@media (prefers-reduced-motion:reduce){.cue i{animation:none}}
"""
html = f"""<!doctype html>
<html lang="{DECK_LANG}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{DECK_TITLE}</title>
<style>{CSS}</style>
</head>
<body>
<canvas id="stage" tabindex="0" aria-label="{DECK_TITLE}"></canvas>
<div id="ui"></div>
<script>{fonts_js}</script>
<script>/* Includes three.js
{lic}
Fonts: Noto Sans TC, Noto Serif TC, JetBrains Mono — SIL Open Font License 1.1 (https://openfontlicense.org) */
{js}</script>
</body>
</html>
"""
name = f'{DECK_NAME}_v{ver}{"-dev" if dev else ""}.html'
out = DECK / 'build' / name
out.write_text(html, encoding='utf-8')
out_js.unlink()
ext = re.findall(r'(?:src|href)\s*=\s*["\'](?!data:|#|blob:)([^"\']+)', html)
print(f'{out}  {out.stat().st_size/1e6:.2f} MB  assets={len(assets)}  glyphs={len(text)}  fonts={sum(len(v) for v in fonts.values())/1e6:.2f} MB  ext-refs={ext[:5]}')
