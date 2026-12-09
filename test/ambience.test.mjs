import test from 'node:test';
import assert from 'node:assert/strict';
import { sfxPlan, pickNext, nextDelay } from '../engine/src/audio/ambience.js';

const files = { 'amb-workshop': 'a', 'sfx-workshop-owl': 'o', 'sfx-workshop-bamboo': 'b', 'sfx-finale-magpie': 'm' };
const cfg = {
  level: { amb: 0.25 },
  scenes: {
    workshop: { amb: 'amb-workshop', pool: ['sfx-workshop-owl', 'sfx-workshop-bamboo', 'sfx-missing'], every: [5, 9] },
    paddy: { amb: 'amb-paddy' },
  },
  cues: { 'finale:1': 'sfx-finale-magpie', 'workshop:2': 'sfx-nope' },
};

test('sfxPlan keeps only entries whose files exist', () => {
  const p = sfxPlan(cfg, files);
  assert.equal(p.scenes.workshop.amb, 'amb-workshop');
  assert.deepEqual(p.scenes.workshop.pool, ['sfx-workshop-owl', 'sfx-workshop-bamboo']);
  assert.equal(p.scenes.paddy.amb, null, 'missing ambience file → no ambience, not a broken key');
  assert.deepEqual(p.cues, { 'finale:1': 'sfx-finale-magpie' });
});

test('sfxPlan fills defaults: levels, interval, gain range', () => {
  const p = sfxPlan(cfg, files);
  assert.equal(p.level.amb, 0.25); assert.equal(p.level.sfx, 0.42);
  assert.deepEqual(p.scenes.workshop.every, [5, 9]);
  assert.deepEqual(p.scenes.workshop.gain, [0.5, 0.9]);
  const q = sfxPlan({ scenes: { workshop: { pool: ['sfx-workshop-owl'] } } }, files);
  assert.equal(q.level.amb, 0.15); assert.equal(q.level.sfx, 0.42); assert.deepEqual(q.scenes.workshop.every, [8, 20]);
});

test('sfxPlan with no config is empty', () => {
  const p = sfxPlan(undefined, files);
  assert.deepEqual(p.scenes, {}); assert.deepEqual(p.cues, {});
});

test('pickNext never repeats the last one-shot when there is a choice', () => {
  const pool = ['a', 'b'];
  for (const r of [0, 0.3, 0.6, 0.99]) assert.equal(pickNext(pool, 'a', () => r), 'b');
  assert.equal(pickNext(['a'], 'a', () => 0.5), 'a', 'a pool of one still plays');
  assert.equal(pickNext([], null, () => 0.5), null);
});

test('nextDelay stays within the configured interval', () => {
  assert.equal(nextDelay([8, 20], () => 0), 8);
  assert.equal(nextDelay([8, 20], () => 0.5), 14);
  assert.ok(nextDelay([8, 20], () => 0.999) < 20);
});

test('sfxPlan: level.cue scales fixed cues (default 0.6)', () => {
  assert.equal(sfxPlan({}, files).level.cue, 0.6);
  assert.equal(sfxPlan({ level: { cue: 0.6 } }, files).level.cue, 0.6);
});

test('sfxPlan: per-scene ambGain trims one ambience bed (default 1)', () => {
  const p = sfxPlan({ scenes: { workshop: { amb: 'amb-workshop', ambGain: 1.5 }, paddy: { amb: 'amb-paddy' } } }, { ...files, 'amb-paddy': 'p' });
  assert.equal(p.scenes.workshop.ambGain, 1.5); assert.equal(p.scenes.paddy.ambGain, 1);
});
