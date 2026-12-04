import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintScene, countUnits } from '../tools/lint-deck.mjs';

const facts = { 'F-01': { verified: true }, 'F-09': { verified: false } };
const questions = { 'Q-01': {} };
const ok = () => ({
  id: 'x', title: 'x', enterWith: 'fade', heroBeat: 1,
  question: { ref: 'Q-01', text: '知識庫要放哪？' },
  beats: [{ dur: 5, delay: 1.5 }, { dur: 10 }],
  headlines: ['一', '二'], captions: ['a', 'b'], notes: ['n', 'n'],
  sources: ['F-01', null], illustration: [false, false],
});
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), `expected ${re} in ${JSON.stringify(errs)}`);

test('valid scene passes', () => assert.deepEqual(lintScene(ok(), facts, questions), []));
test('beat count 2–4', () => { const s = ok(); s.beats = [{ dur: 10, delay: 1.5 }]; s.heroBeat = 0; for (const k of ['headlines', 'captions', 'notes', 'sources', 'illustration']) s[k] = s[k].slice(0, 1); has(lintScene(s, facts, questions), /2–4 beats/); });
test('hero beat 9–14 s', () => { const s = ok(); s.beats[1].dur = 8; has(lintScene(s, facts, questions), /hero/); });
test('normal beats 4–7 s', () => { const s = ok(); s.beats[0].dur = 8; has(lintScene(s, facts, questions), /4–7/); });
test('first beat waits 1–3 s', () => { const s = ok(); s.beats[0].delay = 0; has(lintScene(s, facts, questions), /delay/); });
test('per-beat arrays match beats', () => { const s = ok(); s.captions = ['a']; has(lintScene(s, facts, questions), /captions/); });
test('headline ≤ 12 units', () => { const s = ok(); s.headlines[0] = '一二三四五六七八九十十一十二'; has(lintScene(s, facts, questions), /headline/); });
test('unknown or unverified fact', () => { const s = ok(); s.sources[0] = 'F-09'; has(lintScene(s, facts, questions), /F-09/); s.sources[0] = 'F-77'; has(lintScene(s, facts, questions), /F-77/); });
test('question required and known', () => { const s = ok(); s.question = { ref: 'Q-99', text: 'x' }; has(lintScene(s, facts, questions), /Q-99/); delete s.question; has(lintScene(s, facts, questions), /question/); });
test('question ≤ 24 units', () => { const s = ok(); s.question.text = '一'.repeat(25); has(lintScene(s, facts, questions), /question/); });
test('enterWith required', () => { const s = ok(); delete s.enterWith; has(lintScene(s, facts, questions), /enterWith/); });
test('countUnits: CJK 1 each, latin run 1, spaces 0', () => {
  assert.equal(countUnits('先用 Connector'), 3);
  assert.equal(countUnits('訂閱有上限，API 按量扣款'), 11);
  assert.equal(countUnits('打 /，叫它出來'), 7);
});
