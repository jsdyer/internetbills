import test from 'node:test';
import assert from 'node:assert/strict';
import { money, compare } from '../web/model.mjs';
test('compare monthly cents and supplied speed', () =>
  assert.deepEqual(compare('100', '500', 8365), {
    annual: 120000,
    delta: 1635,
    unit: 20,
  }));
test('missing differs from zero', () => {
  assert.equal(compare('', '', 5), null);
  assert.equal(compare('0', '0', null).delta, null);
  assert.equal(money(null), '—');
  assert.equal(money(0), '$0.00');
});
