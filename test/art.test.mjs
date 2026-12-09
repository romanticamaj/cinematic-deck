// Reference images and cast art through an image model (Codex CLI by default): prompts are built from templates so
// every image obeys the keying contract, and the Codex call is the exact one that works (stdin closed, sandboxed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, buildPrompt, codexArgs, nextStep, outPath } from '../tools/art.mjs';

const style = 'Hand-cut paper diorama, warm lantern light, visible paper grain, gold-foil edges.';

test('the four kinds of art', () => assert.deepEqual([...KINDS].sort(), ['character', 'keyart', 'pov', 'prop']));
test('a character prompt carries the style anchor verbatim and the green-screen contract', () => {
  const p = buildPrompt('character', { name: 'gary_front', subject: 'a field guide in a denim jacket, front view', style });
  assert.ok(p.includes(style)); assert.match(p, /#00FF00/); assert.match(p, /full body/i); assert.match(p, /no (ground )?shadow/i);
  assert.ok(p.includes(outPath('character', 'gary_front')));
});
test('the POV phone prompt asks for a magenta screen on green, landscape', () => {
  const p = buildPrompt('pov', { name: 'pov_phone', subject: 'the hero\'s hands holding a phone', style });
  assert.match(p, /#FF00FF/); assert.match(p, /#00FF00/); assert.match(p, /landscape/i);
});
test('key art is a 16:9 painting with a calm third for the title', () => {
  const p = buildPrompt('keyart', { name: 'keyart', subject: 'the whole journey in one landscape', style });
  assert.match(p, /16:9/); assert.match(p, /1920/); assert.match(p, /left third/i); assert.doesNotMatch(p, /#00FF00/);
});
test('a prop reference is a clear study, not keyed', () => {
  const p = buildPrompt('prop', { name: 'station', subject: 'a mountain railway station', style, area: 'alishan' });
  assert.match(p, /reference/i); assert.doesNotMatch(p, /#00FF00/); assert.ok(p.includes(outPath('prop', 'station', 'alishan')));
});
test('unknown kinds and missing subjects are rejected', () => {
  assert.throws(() => buildPrompt('logo', { name: 'x', subject: 'y', style }));
  assert.throws(() => buildPrompt('character', { name: 'x', subject: '', style }));
});
test('the Codex call: exec, no git check, sandboxed writes, in the repo root, with the prompt', () => {
  assert.deepEqual(codexArgs('PROMPT'), ['exec', '--skip-git-repo-check', '--sandbox', 'workspace-write', '-C', '.', 'PROMPT']);
});
test('each kind says what to do with the result', () => {
  assert.match(nextStep('character', 'art-src/cast/a.png'), /tools\/keyart\.py art-src\/cast\/a\.png/);
  assert.match(nextStep('pov', 'art-src/pov/pov_phone.png'), /tools\/pov\.py/);
  assert.match(nextStep('keyart', 'art-src/title/keyart.png'), /deck\/assets\/keyart\.webp/);
  assert.match(nextStep('prop', 'art-src/ref/alishan/station.png'), /five/i);
});

import { resolveCodex, generated } from '../tools/art.mjs';
test('resolveCodex: on Windows run the npm entry with node (the .cmd shim cannot take a long prompt); else codex on PATH', () => {
  assert.deepEqual(resolveCodex({ platform: 'linux' }), { cmd: 'codex', pre: [] });
  assert.deepEqual(resolveCodex({ platform: 'win32', npmRoot: 'C:/npm', node: 'node.exe', exists: () => true }), { cmd: 'node.exe', pre: ['C:/npm/@openai/codex/bin/codex.js'] });
  const r = resolveCodex({ platform: 'win32', npmRoot: 'C:/npm', node: 'node.exe', exists: () => false });
  assert.equal(r.cmd, null); assert.match(r.error, /launcher/);
});
test('generated: only a successful run that wrote a NEW file counts (an old PNG must not read as done)', () => {
  assert.equal(generated({ status: 0 }, { mtimeMs: 2000 }, 1000), true);
  assert.equal(generated({ status: 0 }, { mtimeMs: 500 }, 1000), false, 'stale file from an earlier run');
  assert.equal(generated({ status: 1 }, { mtimeMs: 2000 }, 1000), false, 'the run failed');
  assert.equal(generated({ status: 0 }, null, 1000), false, 'no file');
});
