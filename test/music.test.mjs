import test from 'node:test';
import assert from 'node:assert/strict';
import { musicPlan, b64ToBuffer, loopEndFor } from '../engine/src/audio/music.js';

const SCENES = ['workshop', 'paddy', 'lanterns', 'finale'];

test('musicPlan: a file named after a scene is that scene\'s loop', () => {
  const p = musicPlan({ workshop: 'x', paddy: 'y', title: 'z' }, SCENES, {});
  assert.deepEqual(p.loops, { workshop: 'workshop', paddy: 'paddy' });
});

test('musicPlan: stingers map "scene:beat" to a file, only when the file exists', () => {
  const p = musicPlan({ lanterns: 'a', 'lanterns-release': 'b' }, SCENES, { stingers: { 'lanterns-release': 'lanterns:2', missing: 'paddy:1' } });
  assert.deepEqual(p.stingers, { 'lanterns:2': 'lanterns-release' });
});

test('musicPlan: level comes from config with a safe default', () => {
  assert.equal(musicPlan({}, SCENES, {}).level, 0.8);
  assert.equal(musicPlan({}, SCENES, { level: 0.6 }).level, 0.6);
});

test('loopEndFor: each loop ends at its own whole-second length, dropping the Opus tail', () => {
  assert.equal(loopEndFor(48.0065), 48);
  assert.equal(loopEndFor(90.0065), 90);
  assert.equal(loopEndFor(47.5), 47.5, 'a length that is not near a whole second is kept as is');
});

test('musicPlan: no files → empty plan', () => {
  const p = musicPlan(undefined, SCENES, undefined);
  assert.deepEqual(p.loops, {}); assert.deepEqual(p.stingers, {});
});

test('b64ToBuffer decodes base64 into an ArrayBuffer', () => {
  const buf = b64ToBuffer(Buffer.from([1, 2, 250]).toString('base64'));
  assert.ok(buf instanceof ArrayBuffer);
  assert.deepEqual([...new Uint8Array(buf)], [1, 2, 250]);
});

test('musicPlan: cfg.loops lets neighbouring scenes share one loop key (no restart between them)', () => {
  const p = musicPlan({ paddy: 'x', workshop: 'w' }, SCENES, { loops: { lanterns: 'paddy', finale: 'nope' } });
  assert.equal(p.loops.lanterns, 'paddy');
  assert.equal(p.loops.finale, undefined, 'a missing file falls back to nothing, not a broken key');
  assert.equal(p.loops.workshop, 'workshop');
});

test('musicPlan: stingerLevel scales one-shot stingers (default 0.63)', () => {
  assert.equal(musicPlan({}, SCENES, {}).stingerLevel, 0.63);
  assert.equal(musicPlan({}, SCENES, { stingerLevel: 0.63 }).stingerLevel, 0.63);
});
