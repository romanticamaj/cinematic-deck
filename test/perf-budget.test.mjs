// Performance is part of the test suite: a whole-film report (tools/perf.py) is judged against the budget in
// deck/deck.json "perf"; the committed baselines (perf/*.json) must stay inside it.
// Primary metric = what the audience sees: dropped frames (interval > 1.5 × the display's own frame interval, measured,
// so it works at 60 Hz, 120 Hz and over Remote Desktop). Cost (max of CPU/GPU time) is judged by its median, because GPU
// timer samples can include display waits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { evaluate } from '../tools/perf-budget.mjs';

const rd = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const BUDGET = rd('deck/deck.json').perf;
const report = (o = {}) => ({
  profile: 'gpu',
  frames: { n: 6000, interval_median: 16.7, jank: 30, jank_pct: 0.5, worst_interval: 60, ...(o.frames || {}) },
  overall: { n: 6000, cost_p50: 3, cost_p95: 8, cost_max: 20, ...(o.overall || {}) },
  longtasks: { n: 20, max: 300 }, longtasks_playback: { n: 1, max: 60, ...(o.lt || {}) },
  scenes: { river: { n: 500, cost_p50: 3, jank_pct: 0 }, ...(o.scenes || {}) },
});
const B = BUDGET.gpu;

test('deck.json defines the budget for the strong and the weak GPU profile', () => {
  for (const p of ['gpu', 'igpu']) for (const k of ['jankPct', 'worstInterval', 'costP50', 'sceneCostP50', 'sceneJankPct', 'transitionCostP50', 'transitionJankPct', 'playbackLongTaskMs']) assert.ok(BUDGET[p]?.[k] > 0, `${p}.${k}`);
});
test('a report inside the budget passes', () => assert.deepEqual(evaluate(report(), B), { pass: true, failures: [] }));
test('too many dropped frames fails', () => assert.match(evaluate(report({ frames: { jank_pct: B.jankPct + 1 } }), B).failures.join(), /dropped/));
test('a long freeze (worst frame interval) fails', () => assert.match(evaluate(report({ frames: { worst_interval: B.worstInterval + 1 } }), B).failures.join(), /freeze/));
test('a heavy median frame cost fails', () => assert.match(evaluate(report({ overall: { cost_p50: B.costP50 + 1 } }), B).failures.join(), /median/));
test('display-wait spikes in GPU timers do not fail by themselves (p95 is informational)', () => assert.equal(evaluate(report({ overall: { cost_p95: 16.7, cost_max: 40 } }), B).pass, true));
test('when GPU timers read the display wait (cost ≈ frame interval) cost is not judged — dropped frames are', () => {
  const r = report({ overall: { cost_p50: 16.6 }, scenes: { tea: { n: 400, cost_p50: 16.6, jank_pct: 0 } } });
  assert.deepEqual(evaluate(r, B), { pass: true, failures: [], note: 'cost not judged: GPU timers include the display wait' });
  assert.match(evaluate(report({ overall: { cost_p50: 16.6 }, frames: { jank_pct: B.jankPct + 1 } }), B).failures.join(), /dropped/);
});
test('a scene that drops frames or is heavy is named', () => {
  assert.match(evaluate(report({ scenes: { tea: { n: 400, cost_p50: 3, jank_pct: B.sceneJankPct + 2 } } }), B).failures.join(), /tea/);
  assert.match(evaluate(report({ scenes: { ridge: { n: 400, cost_p50: B.sceneCostP50 + 1, jank_pct: 0 } } }), B).failures.join(), /ridge/);
});
test('transitions draw two scenes at once and are judged by their own budget', () => {
  assert.ok(B.transitionCostP50 > 0 && B.transitionJankPct > 0);
  assert.equal(evaluate(report({ scenes: { transitions: { n: 300, cost_p50: B.sceneCostP50 + 0.5, jank_pct: 0 } } }), B).pass, B.sceneCostP50 + 0.5 <= B.transitionCostP50);
  assert.match(evaluate(report({ scenes: { transitions: { n: 300, cost_p50: B.transitionCostP50 + 1, jank_pct: 0 } } }), B).failures.join(), /transitions/);
});
test('a main-thread stall during playback fails; loading-time stalls do not', () => {
  assert.match(evaluate(report({ lt: { max: B.playbackLongTaskMs + 1 } }), B).failures.join(), /stall/);
  const r = report(); r.longtasks.max = 5000; assert.equal(evaluate(r, B).pass, true);
});
for (const p of ['gpu', 'igpu']) {
  test(`the committed ${p} baseline (perf/${p}.json) is inside the budget`, () => {
    assert.ok(existsSync(new URL(`../perf/${p}.json`, import.meta.url)), `run: python -X utf8 -I tools/perf.py docs/index.html --profile ${p} --save`);
    assert.deepEqual(evaluate(rd(`perf/${p}.json`), BUDGET[p]).failures, []);
  });
}
