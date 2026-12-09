import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAudio, AUDIO_DEFAULTS } from '../tools/audio-budget.mjs';

const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), `expected ${re} in ${JSON.stringify(errs)}`);
const rep = () => ({
  files: { paddy: { lufs: -18, peak: -1.2 }, 'amb-paddy': { lufs: -20, peak: -3 }, 'sfx-paddy-egret': { lufs: -19, peak: -2 } },
  mix: { music: 0.8, amb: 0.15 },
  beds: [{ scene: 'paddy', music: 'paddy', amb: 'amb-paddy' }],
  scenes: [{ id: 'a', stMax: -19 }, { id: 'b', stMax: -19.5 }, { id: 'c', stMax: -18.6 }, { id: 'd', stMax: -19.2 }],
});

test('a balanced mix passes', () => assert.deepEqual(evaluateAudio(rep()), []));

test('a nearly silent file fails (the ambience-converted-at-the-wrong-bit-depth bug)', () => {
  const r = rep(); r.files['amb-paddy'].lufs = -58; has(evaluateAudio(r), /amb-paddy.*silent/);
});

test('a file peaking at full scale fails', () => {
  const r = rep(); r.files.paddy.peak = -0.1; has(evaluateAudio(r), /paddy.*peak/);
});

test('one scene much louder than the film fails (the lantern-release bug: stinger + whoosh stacked)', () => {
  const r = rep(); r.scenes.push({ id: 'lanterns', stMax: -16.2 }); has(evaluateAudio(r), /lanterns.*louder/);
});

test('ambience must sit under the music by the configured range', () => {
  // music -18 + 20log10(0.8) = -19.9; ambience -20 + 20log10(0.15) = -36.5 → 16.6 dB under: ok
  const loud = rep(); loud.mix.amb = 1; has(evaluateAudio(loud), /amb-paddy.*under the music/);      // 1.9 dB under: too loud
  const quiet = rep(); quiet.files['amb-paddy'].lufs = -28; has(evaluateAudio(quiet), /amb-paddy.*under the music/);   // 24.6 dB under: inaudible
});

test('budget is configurable and has defaults', () => {
  assert.equal(AUDIO_DEFAULTS.maxSceneOverLU, 2); assert.deepEqual(AUDIO_DEFAULTS.ambUnder, [12, 22]);
  const r = rep(); r.scenes.push({ id: 'x', stMax: -16.8 });   // median -19.0 → 2.2 LU over
  has(evaluateAudio(r), /x.*louder/);
  assert.deepEqual(evaluateAudio(r, { maxSceneOverLU: 3 }), []);
});

test('a per-scene ambGain counts toward the ambience margin', () => {
  const r = rep(); r.files['amb-paddy'].lufs = -26.5;                 // 23.1 dB under: too quiet
  has(evaluateAudio(r), /amb-paddy.*under the music/);
  r.beds[0].ambGain = 1.5;                                             // +3.5 dB → 19.6 dB under
  assert.deepEqual(evaluateAudio(r), []);
});

test('a cue that never played fails (cues were muted while scenes pre-rendered in the background)', () => {
  const r = rep(); r.cues = [{ at: 'workshop:2', key: 'sfx-workshop-magpie', played: false }, { at: 'lanterns:2', key: 'lanterns-release', played: true }];
  has(evaluateAudio(r), /workshop:2.*sfx-workshop-magpie.*did not play/);
  r.cues[0].played = true; assert.deepEqual(evaluateAudio(r), []);
});
