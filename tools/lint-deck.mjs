// Story-rule linter for deck/script.js. Usage: node tools/lint-deck.mjs  (exit 1 on any violation)
import { pathToFileURL, fileURLToPath } from 'node:url';

const CJK = /[⺀-鿿豈-﫿＀-￯　-〿]/;
// CJK characters and full-width punctuation count 1 each; a run of latin letters/digits/symbols counts 1; spaces 0.
export function countUnits(str) {
  let n = 0, inRun = false;
  for (const ch of str) {
    if (CJK.test(ch)) { n++; inRun = false; }
    else if (/\s/.test(ch)) inRun = false;
    else if (!inRun) { n++; inRun = true; }
  }
  return n;
}

export function lintScene(s, facts) {
  const E = [], id = s.id || '?', B = s.beats || [], n = B.length;
  if (n < 2 || n > 4) E.push(`${id}: needs 2–4 beats (has ${n})`);
  if (!s.enterWith) E.push(`${id}: missing enterWith`);
  if (typeof s.heroBeat !== 'number' || s.heroBeat < 0 || s.heroBeat >= n) E.push(`${id}: heroBeat must index a beat`);
  B.forEach((b, i) => {
    if (i === s.heroBeat) { if (b.dur < 9 || b.dur > 14) E.push(`${id}: hero beat ${i} must be 9–14 s (is ${b.dur})`); }
    else if (b.dur < 4 || b.dur > 7) E.push(`${id}: beat ${i} must be 4–7 s (is ${b.dur})`);
  });
  if (n && !((B[0].delay ?? 0) >= 1 && (B[0].delay ?? 0) <= 3)) E.push(`${id}: first beat delay must be 1–3 s`);
  for (const k of ['headlines', 'captions', 'notes', 'sources', 'illustration']) if (!Array.isArray(s[k]) || s[k].length !== n) E.push(`${id}: ${k} must have one entry per beat`);
  (s.headlines || []).forEach((h, i) => { if (countUnits(h) > 12) E.push(`${id}: headline ${i} is ${countUnits(h)} > 12 字: ${h}`); });
  (s.sources || []).forEach((f, i) => { if (f == null) return; if (!facts[f]) E.push(`${id}: beat ${i} cites unknown fact ${f}`); else if (!facts[f].verified) E.push(`${id}: beat ${i} cites unverified fact ${f}`); });
  if (!s.place) E.push(`${id}: missing place line`);
  else if (countUnits(s.place) > 16) E.push(`${id}: place is ${countUnits(s.place)} > 16 字`);
  if (!s.core) E.push(`${id}: missing core idea`);
  else if (countUnits(s.core) > 34) E.push(`${id}: core idea is ${countUnits(s.core)} > 34 字`);
  (s.captions || []).forEach((c, i) => { if (countUnits(c) > 60) E.push(`${id}: caption ${i} is ${countUnits(c)} > 60 字`); });
  return E;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = new URL('../deck/', import.meta.url);
  const { SCRIPT } = await import(new URL('script.js', root));
  const { FACTS } = await import(new URL('facts.js', root));
  const ids = new Set(); const errs = [];
  for (const s of SCRIPT) { if (ids.has(s.id)) errs.push(`duplicate id ${s.id}`); ids.add(s.id); errs.push(...lintScene(s, FACTS)); }
  if (SCRIPT.length < 8 || SCRIPT.length > 15) errs.push(`needs 8–15 scenes (has ${SCRIPT.length})`);
  const total = SCRIPT.reduce((a, s) => a + s.beats.length, 0);
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  console.log(`lint ok: ${SCRIPT.length} scenes, ${total} beats`);
}
