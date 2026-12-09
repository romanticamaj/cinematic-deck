// The adaptive-quality cost estimate must not be fooled by GPU timer samples that include waiting for the display
// (seen on a local 60 Hz screen: real work 0.5 ms, some samples read 16.6 ms) — but must react to real overload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCostMeter, percentile } from '../engine/src/engine/costmeter.js';

const feed = (m, xs) => { for (const x of xs) m.push(x); return m.value(); };
test('percentile', () => { assert.equal(percentile([5, 1, 3], 0.5), 3); assert.equal(percentile([1, 2, 3, 4], 0), 1); });
test('vsync-wait spikes on a light scene read as light', () => {
  const xs = []; for (let i = 0; i < 31; i++) xs.push(i % 3 === 0 ? 16.6 : 0.5);
  assert.ok(feed(createCostMeter(), xs) < 2);
});
test('a genuinely heavy scene reads as heavy', () => {
  const xs = []; for (let i = 0; i < 31; i++) xs.push(14 + (i % 4) * 0.5);
  assert.ok(feed(createCostMeter(), xs) >= 14);
});
test('real load plus a few stalls reads as the real load', () => {
  const xs = []; for (let i = 0; i < 31; i++) xs.push(i % 5 === 0 ? 16.6 : 8);
  const v = feed(createCostMeter(), xs); assert.ok(v >= 7.5 && v <= 9, String(v));
});
test('needs a full window before it reports', () => {
  const m = createCostMeter(); m.push(20); assert.equal(m.ready(), false); feed(m, Array(40).fill(20)); assert.equal(m.ready(), true);
});

// Quality decisions follow what the audience sees: only dropped frames justify lowering quality.
import { decideLevel } from '../engine/src/engine/costmeter.js';
test('keeping up with the display (even if GPU timers read a full frame) never lowers quality', () => {
  assert.equal(decideLevel({ cost: 16.4, period: 16.7, jank: 0.004 }), 'stay');
  assert.equal(decideLevel({ cost: 3, period: 16.7, jank: 0 }), 'up');
});
test('dropping frames with a heavy (or unmeasurable) GPU load lowers quality', () => {
  assert.equal(decideLevel({ cost: 26, period: 16.7, jank: 0.3 }), 'down');
  assert.equal(decideLevel({ cost: 16.6, period: 16.7, jank: 0.25 }), 'down');   // timer reads the display wait: trust the drops
  assert.equal(decideLevel({ cost: null, period: 16.7, jank: 0.2 }), 'down');    // no GPU timer (Safari)
});
test('dropped frames with a light GPU load are not a resolution problem', () => {
  assert.equal(decideLevel({ cost: 2, period: 16.7, jank: 0.2 }), 'stay');
});
test('raising quality needs a measurably light GPU and no drops', () => {
  assert.equal(decideLevel({ cost: 16.5, period: 16.7, jank: 0 }), 'stay');
  assert.equal(decideLevel({ cost: 3, period: 16.7, jank: 0.05 }), 'stay');
});

// How far to step down: one level normally; straight to the level that should fit when clearly overloaded
// (cost scales with pixel count), so the first scene on a weak GPU doesn't spend seconds dropping frames.
import { stepDown } from '../engine/src/engine/costmeter.js';
const PX = [1, 0.74, 0.55, 0.41, 0.3, 0.23, 0.18, 0.13];   // relative pixel cost per level
test('mild drops step down one level', () => assert.equal(stepDown({ i: 0, cost: 11, period: 16.7, jank: 0.1, px: PX }), 1));
test('clear overload jumps to the level whose pixels should fit', () => {
  const j = stepDown({ i: 0, cost: 30, period: 16.7, jank: 0.2, px: PX });
  assert.ok(j >= 2, String(j)); assert.ok(30 * PX[j] / PX[0] <= 16.7 * 0.6);
  assert.ok(30 * PX[j - 1] / PX[0] > 16.7 * 0.6, 'not lower than needed');
});
test('an unreliable timer (reads the display wait) only ever steps one level', () => assert.equal(stepDown({ i: 2, cost: 16.6, period: 16.7, jank: 0.4, px: PX }), 3));
test('never past the last level', () => assert.equal(stepDown({ i: 7, cost: 90, period: 16.7, jank: 0.9, px: PX }), 7));
import { readsWait } from '../engine/src/engine/costmeter.js';
test('only samples close to the display interval read as the display wait', () => {
  assert.ok(readsWait(16.6, 16.7)); assert.ok(!readsWait(30, 16.7)); assert.ok(!readsWait(8, 16.7)); assert.ok(!readsWait(null, 16.7));
});
