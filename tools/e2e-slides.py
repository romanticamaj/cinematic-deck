"""End-to-end checks for the presenter requirements around recap slides (run: npm run e2e).
   1. the outline (☰ / T) lists the title card, every scene and every slide; each slide row lands on that slide
   2. manual mode holds the slide; the "next" cue shows while it holds
   3. autoplay: jumping to a slide lands on it (not skipped) and dwells; K pauses on the slide
   4. ← from the next scene lands on the complete slide; S pressed mid-transition lands on the target's slide
Usage: python -X utf8 -I tools/e2e-slides.py docs/index.html"""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright

HTML = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'docs/index.html').resolve().as_uri()
fails = []
def check(name, ok, detail=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail else '')); (None if ok else fails.append(name))

async def page_pixel(pg, x=0.5, y=0.45):
    import io
    from PIL import Image
    im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); return list(im.getpixel((int(im.width * x), int(im.height * y))))
def is_page(px): return all(abs(a - b) < 26 for a, b in zip(px, (251, 249, 244)))

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(channel='chromium', headless=False, args=['--ignore-gpu-blocklist', '--mute-audio', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 900})
        await pg.goto(HTML + '?quick'); await pg.wait_for_function('window.__deck && __deck.cur >= 0', timeout=120000); await pg.wait_for_timeout(1500)
        await pg.evaluate("__deck.gfx.r.getContext().getContextAttributes()")  # warm
        sc = await pg.evaluate("__deck.scenes.map(s=>({id:s.id, n:s.beats.length, pb:s.beats.findIndex(b=>b.phone)}))")
        slides = [(i, s['pb']) for i, s in enumerate(sc) if s['pb'] >= 0]
        info = lambda: pg.evaluate("[__deck.info().index, __deck.info().beat, !!__deck.trans]")

        # 1. outline rows and slide jumps (manual)
        await pg.keyboard.press('t'); await pg.wait_for_timeout(600)
        n_rows = await pg.evaluate("document.querySelectorAll('.toc button[data-i], .toc button[data-title]').length")
        check('outline lists title + scenes + slides', n_rows == 1 + len(sc) + len(slides), f'{n_rows} rows')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        bad = []
        for i, pb in slides:
            await pg.keyboard.press('t'); await pg.wait_for_timeout(500)
            await pg.click(f'.toc button[data-i="{i}"][data-b="{pb}"]'); await pg.wait_for_timeout(2600)
            got = await info()
            if got[:2] != [i, pb]: bad.append((sc[i]['id'], got))
        check('every slide row lands on its slide', not bad, str(bad[:3]))

        # 2. manual hold + cue
        i, pb = slides[2]
        await pg.keyboard.press('t'); await pg.wait_for_timeout(500); await pg.click(f'.toc button[data-i="{i}"][data-b="{pb}"]')
        await pg.wait_for_timeout(2400); check('cue shows while the slide holds', await pg.evaluate("!!document.querySelector('.cue.on')"))
        await pg.wait_for_timeout(15000)
        check('manual: still on the slide after 17 s', (await info())[:2] == [i, pb]); check('manual: slide page on screen', is_page(await page_pixel(pg)), str(await page_pixel(pg)))

        # 3. autoplay: jump lands on the slide and dwells; K pauses
        await pg.keyboard.press('a'); await pg.wait_for_timeout(300)
        i, pb = slides[4]
        await pg.keyboard.press('t'); await pg.wait_for_timeout(500); await pg.click(f'.toc button[data-i="{i}"][data-b="{pb}"]')
        await pg.wait_for_timeout(2500)
        check('autoplay: a jump to a slide is not skipped', (await info())[:2] == [i, pb]); check('autoplay: the complete slide is shown', is_page(await page_pixel(pg)))
        await pg.keyboard.press('k'); await pg.wait_for_timeout(14000)
        check('autoplay + K: paused on the slide for 14 s', (await info())[:2] == [i, pb] and is_page(await page_pixel(pg)))
        await pg.keyboard.press('k'); await pg.keyboard.press('a'); await pg.wait_for_timeout(300)   # resume, back to manual

        # 4a. back from the next scene's first beat lands on the complete slide
        i, pb = slides[1]
        await pg.evaluate(f"__deck.jump({i + 1}, 0)"); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(3500)
        got = await info(); check('← from the next scene lands on the slide', got[:2] == [i, pb] and is_page(await page_pixel(pg)), str(got))
        # 4b. S pressed while a transition into a scene is playing lands on that scene's slide
        i, pb = slides[5]
        await pg.evaluate(f"__deck.jump({i - 1}, __deck.scenes[{i - 1}].beats.length - 1)"); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(150)
        mid = (await info())[2]
        await pg.keyboard.press('s'); await pg.wait_for_timeout(2500)
        got = await info(); check('S during a transition lands on the target slide', got[:2] == [i, pb], f'mid-transition={mid} got={got}')
        await b.close()
    print(f'\n{len(fails)} failed' if fails else '\nall e2e checks passed'); sys.exit(1 if fails else 0)

asyncio.run(main())
