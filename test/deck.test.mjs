// Whole-deck rules: every lesson has a recap slide wired into the film, and typos can't silently drop one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCRIPT, SLIDES, REFS } from '../deck/script.js';
import { FACTS } from '../deck/facts.js';
import { lintDeck, VENDORS } from '../tools/lint-deck.mjs';
import { readTime } from '../engine/src/engine/beatclock.js';

const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), `expected ${re} in ${JSON.stringify(errs)}`);
const clone = (o) => JSON.parse(JSON.stringify(o));

test('the showcase deck passes the whole-deck lint', () => assert.deepEqual(lintDeck({ SCRIPT, SLIDES, REFS, FACTS }), []));
test('every lesson (all but the finale) has a recap slide', () => {
  for (const s of SCRIPT.filter((x) => !x.finale)) assert.ok(SLIDES[s.id], `${s.id} has no slide`);
});
test('the slide is appended as the last beat, with matching per-beat arrays and a reading time', () => {
  for (const s of SCRIPT.filter((x) => x.slide)) {
    const n = s.beats.length, b = s.beats[n - 1];
    assert.equal(s.phoneBeat, n - 1); assert.ok(b.phone); assert.equal(b.label, s.slide.title);
    assert.equal(b.read, readTime(s.slide.points.length));
    for (const k of ['headlines', 'captions', 'notes', 'sources', 'illustration']) assert.equal(s[k].length, n, `${s.id}.${k}`);
  }
});
test('a SLIDES or REFS key with no matching scene is an error, not silently dropped', () => {
  has(lintDeck({ SCRIPT, SLIDES: { ...SLIDES, rivr: SLIDES.river }, REFS, FACTS }), /SLIDES.*rivr/);
  has(lintDeck({ SCRIPT, SLIDES, REFS: { ...REFS, tee: REFS.tea }, FACTS }), /REFS.*tee/);
});
test('reference vendors must be known (they are the icons drawn on the slide)', () => {
  const R = clone(REFS); R.river.bing = ['https://example.com', 'x'];
  has(lintDeck({ SCRIPT, SLIDES, REFS: R, FACTS }), /vendor.*bing/);
  assert.deepEqual([...VENDORS].sort(), ['claude', 'copilot', 'gemini', 'openai']);
});
test('a short talk (5 scenes) is allowed; the scene range is configurable', () => {
  const five = [...SCRIPT.slice(0, 4), SCRIPT[SCRIPT.length - 1]]; /* 4 story scenes + the finale */ const S5 = Object.fromEntries(five.map((s) => [s.id, SLIDES[s.id]]).filter(([, v]) => v));
  const R5 = Object.fromEntries(five.map((s) => [s.id, REFS[s.id]]).filter(([, v]) => v));
  assert.deepEqual(lintDeck({ SCRIPT: five, SLIDES: S5, REFS: R5, FACTS }), []);
  has(lintDeck({ SCRIPT: five, SLIDES: S5, REFS: R5, FACTS }, { minScenes: 8 }), /needs 8–15 scenes/);
});
