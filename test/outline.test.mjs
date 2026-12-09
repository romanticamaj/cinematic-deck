// The outline drawer (☰ / T): every scene, every slide, the title card — each row must jump to a valid beat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outlineRows, esc } from '../engine/src/engine/outline.js';
import { SCRIPT } from '../deck/script.js';

const scenes = SCRIPT.map((s) => ({ id: s.id, title: s.title, place: s.place, beats: s.beats }));

test('rows = title card + every scene + every slide', () => {
  const rows = outlineRows(scenes, { title: true });
  const slides = scenes.filter((s) => s.beats.some((b) => b.phone)).length;
  assert.equal(rows.length, 1 + scenes.length + slides);
  assert.equal(rows[0].kind, 'title');
  assert.equal(rows.filter((r) => r.kind === 'scene').length, scenes.length);
  assert.equal(rows.filter((r) => r.kind === 'slide').length, slides);
});
test('every slide row targets that scene\'s phone beat and carries the slide title', () => {
  for (const r of outlineRows(scenes).filter((x) => x.kind === 'slide')) {
    const s = scenes[r.i]; assert.equal(r.b, s.beats.findIndex((b) => b.phone)); assert.equal(r.label, s.beats[r.b].label); assert.ok(r.label);
  }
});
test('every row target is a valid (scene, beat)', () => {
  for (const r of outlineRows(scenes, { title: true })) {
    if (r.kind === 'title') continue; assert.ok(r.i >= 0 && r.i < scenes.length); assert.ok(r.b >= 0 && r.b < scenes[r.i].beats.length);
  }
});
test('a slide row follows its scene row; the closing scene without a slide is marked 終', () => {
  const rows = outlineRows(scenes);
  rows.forEach((r, k) => { if (r.kind === 'slide') { assert.equal(rows[k - 1].kind, 'scene'); assert.equal(rows[k - 1].i, r.i); } });
  const last = rows.filter((r) => r.kind === 'scene').at(-1); if (!scenes.at(-1).beats.some((b) => b.phone)) assert.equal(last.num, '終');
});
test('labels are escaped before they go into the drawer', () => {
  assert.equal(esc('<b>"A&B"</b>'), '&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
});
