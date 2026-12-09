// The slide (phone) beat's clock and the navigation landing rules. These lock in the presenter requirements:
// the slide must be able to stay on screen — manual holds, autoplay dwells long enough to read, K pauses —
// and every jump / back lands on the complete slide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phoneDur, readTime, holdAt, slideDoneAt, phoneClock, landing, autoEnd, shouldAdvance, cueState } from '../engine/src/engine/beatclock.js';

const phone = (n = 3) => ({ dur: phoneDur(n), hold: 0.8, phone: true, read: readTime(n) });
const normal = () => ({ dur: 6, delay: 1.5, hold: 2 });

test('phone beat duration stays within the lint range (8–14 s) for 2–4 points', () => {
  for (const n of [2, 3, 4]) { const d = phoneDur(n); assert.ok(d >= 8 && d <= 14, `n=${n} dur=${d}`); }
});
test('the slide is complete (title, points, reference chips) before the hold point', () => {
  for (const n of [2, 3, 4]) assert.ok(holdAt(phone(n)) >= slideDoneAt(n), `n=${n}`);
});
test('manual: the clock clamps at the hold point, however long the presenter talks', () => {
  const b = phone(); for (const t of [holdAt(b), b.dur, 60, 1e4]) assert.equal(phoneClock(t, b, { auto: false }), holdAt(b));
  assert.equal(phoneClock(1, b, { auto: false }), 1);
});
test('autoplay: dwells on the complete slide for the reading time, then pulls out', () => {
  const b = phone(4), h = holdAt(b);
  assert.ok(b.read >= 3);
  for (const t of [h, h + b.read / 2, h + b.read]) assert.equal(phoneClock(t, b, { auto: true }), h);
  assert.ok(Math.abs(phoneClock(h + b.read + 1, b, { auto: true }) - (h + 1)) < 1e-9);
  let prev = -1; for (let t = 0; t <= b.dur + b.read; t += 0.05) { const c = phoneClock(t, b, { auto: true }); assert.ok(c >= prev - 1e-9); prev = c; }
});
test('held (K) clamps the slide even in autoplay', () => {
  const b = phone(); assert.equal(phoneClock(999, b, { auto: true, held: true }), holdAt(b));
});
test('landing: a jump/back target beat lands finished — a slide lands on the complete slide', () => {
  assert.equal(landing(phone()), holdAt(phone()));
  assert.equal(landing(normal()), 1.5 + 6);
});
test('autoplay does not skip a landed beat: it waits its reading/hold time first', () => {
  for (const b of [phone(), normal()]) {
    assert.equal(shouldAdvance(b, landing(b), { auto: true }), false);
    assert.equal(shouldAdvance(b, autoEnd(b) + (b.hold ?? 2.5) + 0.01, { auto: true }), true);
  }
  assert.ok(autoEnd(phone()) - landing(phone()) >= 3, 'a jumped-to slide is readable for ≥ 3 s in autoplay');
});
test('never advances in manual mode or while held', () => {
  const b = normal(); assert.equal(shouldAdvance(b, 999, { auto: false }), false); assert.equal(shouldAdvance(b, 999, { auto: true, held: true }), false);
});
test('cue: a held slide shows "next" as soon as it is complete', () => {
  const b = phone();
  assert.equal(cueState(b, holdAt(b) - 0.5, { auto: false }).s, 'anim');
  assert.equal(cueState(b, holdAt(b), { auto: false }).s, 'wait');
  assert.equal(cueState(normal(), 7.6, { auto: false }).s, 'wait');
  assert.equal(cueState(normal(), 3, { auto: false }).s, 'anim');
  assert.equal(cueState(normal(), 99, { auto: false, last: true }).s, 'end');
});
