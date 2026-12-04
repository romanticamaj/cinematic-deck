import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtWan, tokensToZhChars } from '../deck/scenes/lib/units.js';
test('fmtWan', () => {
  assert.equal(fmtWan(1000000), '100 萬'); assert.equal(fmtWan(990000), '99 萬'); assert.equal(fmtWan(200000), '20 萬');
  assert.equal(fmtWan(12345), '1.2 萬'); assert.equal(fmtWan(800), '800'); assert.equal(fmtWan(0), '0');
});
test('tokensToZhChars', () => { assert.equal(tokensToZhChars(1000000), 500000); assert.equal(tokensToZhChars(3), 2); });
