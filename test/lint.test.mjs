import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintScene, countUnits } from '../tools/lint-deck.mjs';

const facts = { 'F-01': { verified: true }, 'F-09': { verified: false } };
const ok = () => ({
  id: 'x', title: 'x', enterWith: 'fade', heroBeat: 1,
  place: '南投・竹林　深夜', core: '一句核心思想。',
  beats: [{ dur: 5, delay: 1.5 }, { dur: 10 }],
  headlines: ['一', '二'], captions: ['a', 'b'], notes: ['n', 'n'],
  sources: ['F-01', null], illustration: [false, false],
});
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), `expected ${re} in ${JSON.stringify(errs)}`);

test('valid scene passes', () => assert.deepEqual(lintScene(ok(), facts), []));
test('beat count 2–4', () => { const s = ok(); s.beats = [{ dur: 10, delay: 1.5 }]; s.heroBeat = 0; for (const k of ['headlines', 'captions', 'notes', 'sources', 'illustration']) s[k] = s[k].slice(0, 1); has(lintScene(s, facts), /2–4 beats/); });
test('hero beat 9–14 s', () => { const s = ok(); s.beats[1].dur = 8; has(lintScene(s, facts), /hero/); });
test('normal beats 4–7 s', () => { const s = ok(); s.beats[0].dur = 8; has(lintScene(s, facts), /4–7/); });
test('first beat waits 1–3 s', () => { const s = ok(); s.beats[0].delay = 0; has(lintScene(s, facts), /delay/); });
test('per-beat arrays match beats', () => { const s = ok(); s.captions = ['a']; has(lintScene(s, facts), /captions/); });
test('headline ≤ 12 units', () => { const s = ok(); s.headlines[0] = '一二三四五六七八九十十一十二'; has(lintScene(s, facts), /headline/); });
test('unknown or unverified fact', () => { const s = ok(); s.sources[0] = 'F-09'; has(lintScene(s, facts), /F-09/); s.sources[0] = 'F-77'; has(lintScene(s, facts), /F-77/); });
test('place and core required', () => { const s = ok(); delete s.place; has(lintScene(s, facts), /place/); delete s.core; has(lintScene(s, facts), /core/); });
test('caption ≤ 60 units', () => { const s = ok(); s.captions[0] = '一'.repeat(61); has(lintScene(s, facts), /caption/); });
test('enterWith required', () => { const s = ok(); delete s.enterWith; has(lintScene(s, facts), /enterWith/); });
test('countUnits: CJK 1 each, latin run 1, spaces 0', () => {
  assert.equal(countUnits('先用 Connector'), 3);
  assert.equal(countUnits('訂閱有上限，API 按量扣款'), 11);
  assert.equal(countUnits('打 /，叫它出來'), 7);
});
