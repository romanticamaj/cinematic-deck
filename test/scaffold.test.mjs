// `npm run new-scene <id>`: the fast path to a first scene + slide for a new user.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneTemplate, registerScene, scriptStub, validId } from '../tools/new-scene.mjs';
import { lintScene } from '../tools/lint-deck.mjs';

test('ids are lower-case identifiers', () => {
  assert.ok(validId('harbor')); assert.ok(validId('scene2')); assert.ok(!validId('Harbor')); assert.ok(!validId('my-scene')); assert.ok(!validId('2x'));
});
test('the scene template is wired to the script and the shared overlay (captions, slide)', () => {
  const src = sceneTemplate('harbor');
  assert.match(src, /byId\('harbor'\)/); assert.match(src, /shell\(ctx, st, 'harbor'\)/); assert.match(src, /export const harbor = \{/);
  assert.match(src, /rig\(cam,/); assert.match(src, /render\(rt, s\) \{ st\.render\(rt, s\); \}/);
  assert.doesNotMatch(src, /一隻台灣藍鵲|garyhsieh/);
});
test('registering adds the import and places the scene before the finale, once', () => {
  const idx = "import { a } from './a.js';\nimport { finale } from './finale.js';\nexport const SCENES = [a, finale];\n";
  const out = registerScene(idx, 'harbor');
  assert.match(out, /import \{ harbor \} from '\.\/harbor\.js';/); assert.match(out, /SCENES = \[a, harbor, finale\]/);
  assert.equal(registerScene(out, 'harbor'), out);
  assert.match(registerScene("export const SCENES = [a];\n", 'b'), /SCENES = \[a, b\]/);
});
test('the script stub (scene + recap slide) passes the story lint as-is', () => {
  const { scene, slide } = scriptStub('harbor', '港口');
  assert.deepEqual(lintScene(scene, {}), []);
  assert.ok(slide.title && slide.points.length >= 2 && slide.points.length <= 4 && slide.cap && slide.note);
});
