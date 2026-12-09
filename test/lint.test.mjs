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
test('beat count 2–4', () => { const s = ok(); s.beats = [{ dur: 10, delay: 1.5 }]; s.heroBeat = 0; for (const k of ['headlines', 'captions', 'notes', 'sources', 'illustration']) s[k] = s[k].slice(0, 1); has(lintScene(s, facts), /2–4 story beats/); });
const withPhone = () => { const s = ok(); s.slide = { title: '重點', points: ['第一點', '第二點'] }; s.beats.push({ dur: 9, phone: true }); for (const [k, v] of [['headlines', ''], ['captions', 'c'], ['notes', 'n'], ['sources', null], ['illustration', false]]) s[k].push(v); return s; };
test('phone (slide) beat: valid, not counted as a story beat', () => assert.deepEqual(lintScene(withPhone(), facts), []));
test('phone beat must be last and 8–14 s', () => { const s = withPhone(); s.beats[2].dur = 5; has(lintScene(s, facts), /phone beat must be 8–14/); const t = withPhone(); t.beats.unshift(t.beats.pop()); t.beats[1].delay = undefined; has(lintScene(t, facts), /must be last/); });
test('slide needs 2–4 short points', () => { const s = withPhone(); s.slide.points = ['只有一點']; has(lintScene(s, facts), /2–4 points/); const t = withPhone(); t.slide.points[0] = '這是一個非常非常非常非常非常非常非常長的重點句子喔'; has(lintScene(t, facts), /> 22 字/); });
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

// ---- the film's shape: title card → (story beats + recap slide) × N → finale
import { lintStructure, lintMeta } from '../tools/lint-deck.mjs';
const sc = (id, { slide = true, finale = false } = {}) => ({ id, finale, slide: slide && !finale ? { title: 't', points: ['a', 'b'] } : undefined,
  beats: slide && !finale ? [{ dur: 5 }, { dur: 10 }, { dur: 9, phone: true }] : [{ dur: 5 }, { dur: 10 }] });
test('structure: story scenes with slides, then a finale → ok', () => assert.deepEqual(lintStructure([sc('a'), sc('b'), sc('end', { finale: true })]), []));
test('structure: every story scene must end on a recap slide', () => has(lintStructure([sc('a'), sc('b', { slide: false }), sc('end', { finale: true })]), /b: no recap slide/));
test('structure: a finale must close the film', () => has(lintStructure([sc('a'), sc('b')]), /finale/));
test('structure: the finale must be the last scene, and only one', () => {
  has(lintStructure([sc('a'), sc('end', { finale: true }), sc('b')]), /finale must be the last/);
  has(lintStructure([sc('a'), sc('e1', { finale: true }), sc('e2', { finale: true })]), /one finale/);
});
test('meta: the title card needs a title', () => {
  assert.deepEqual(lintMeta({ title: 'T', card: { title: '片名', sub: '副標' } }), []);
  has(lintMeta({ title: 'T' }), /card\.title/);
  has(lintMeta({ title: 'T', card: { title: '' } }), /card\.title/);
});
