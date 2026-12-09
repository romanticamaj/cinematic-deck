// Repo hygiene that a published skill depends on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');
const pkg = JSON.parse(rd('package.json'));
const SKILL = 'plugins/cinematic-deck/skills/cinematic-deck';
const docs = [join(SKILL, 'SKILL.md'), ...readdirSync(join(ROOT, SKILL, 'references')).map((f) => join(SKILL, 'references', f)), 'README.md', 'README.zh-TW.md'];

test('package.json, plugin.json and marketplace.json carry the same version', () => {
  const plugin = JSON.parse(rd('plugins/cinematic-deck/.claude-plugin/plugin.json'));
  const market = JSON.parse(rd('.claude-plugin/marketplace.json'));
  assert.equal(plugin.version, pkg.version); assert.equal(market.metadata.version, pkg.version); assert.equal(market.plugins[0].version, pkg.version);
});
test('every `npm run X` in the skill and READMEs exists in package.json', () => {
  for (const f of docs) for (const m of rd(f).matchAll(/npm run ([\w:-]+)/g)) assert.ok(pkg.scripts[m[1]], `${f}: npm run ${m[1]}`);
});
test('every repo path the skill and READMEs mention exists', () => {
  const re = /`((?:tools|engine|deck|plugins|story|test|docs)\/[\w./-]+)`/g;
  for (const f of docs) for (const m of rd(f).matchAll(re)) {
    const p = m[1].replace(/[.,:]$/, ''); if (/[*<>]/.test(p) || /deck-dev-/.test(p)) continue;
    assert.ok(existsSync(join(ROOT, p)), `${f}: ${p}`);
  }
});
test('the build shells out to Python in UTF-8 mode (Windows consoles otherwise swallow build errors)', () => {
  assert.match(rd('tools/build.mjs'), /-X', 'utf8'|-X utf8/);
});

// Codex reads the same skill folder: .agents/plugins/marketplace.json → plugins/cinematic-deck/.codex-plugin/plugin.json
test('Codex marketplace and plugin manifests exist, point at the shared skill and carry the same version', () => {
  const m = JSON.parse(rd('.agents/plugins/marketplace.json'));
  assert.equal(m.name, 'cinematic-deck'); assert.ok(m.interface && m.interface.displayName);
  const e = m.plugins.find((p) => p.name === 'cinematic-deck'); assert.ok(e, 'marketplace entry');
  assert.deepEqual(e.source, { source: 'local', path: './plugins/cinematic-deck' });
  for (const k of ['installation', 'authentication']) assert.ok(e.policy && e.policy[k], `policy.${k}`); assert.ok(e.category);
  const p = JSON.parse(rd('plugins/cinematic-deck/.codex-plugin/plugin.json'));
  assert.equal(p.name, 'cinematic-deck'); assert.equal(p.version, pkg.version); assert.equal(p.skills, './skills/');
  assert.ok(p.interface && p.interface.displayName && p.interface.defaultPrompt.length <= 3);
  assert.ok(existsSync(join(ROOT, SKILL, 'agents', 'openai.yaml')), 'skill-level agents/openai.yaml');
});
test('the skill speaks to any coding agent, not only Claude Code', () => {
  const s = rd(join(SKILL, 'SKILL.md'));
  assert.match(s, /Codex/); assert.doesNotMatch(s, /the Write tool|use the question tool|Claude does not paint/);
});
