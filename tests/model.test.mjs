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

import { referencePrice, closestYear } from '../web/model.mjs';

const sample = [
  ['a', 1, 2021, 'West', 0],
  ['a', 1, 2022, 'West', null],
  ['a', 1, 2023, 'West', 5000],
  ['a', 1, 2020, 'West', 4000],
  ['a', 1, 2022, 'East', 100],
];
test('pin uses regional prices and never treats missing as free', () => {
  assert.deepEqual(referencePrice(sample, 'West', 2021),
    {region: 'West', year: 2021, price: 0});
  assert.equal(referencePrice(sample, 'West', 2022), null);
  assert.equal(referencePrice(sample, 'Unknown', 2021), null);
  assert.equal(referencePrice(sample, 'East', 2022).price, 100);
});

test('nearest published year prefers newer ties, respects the area and accepts zero', () => {
  assert.equal(closestYear(sample, 'West', 2022), 2023);
  assert.equal(closestYear(sample, 'West', 2021), 2021);
  assert.equal(closestYear(sample, 'East', 2020), 2022);
  assert.equal(closestYear(sample, 'Unknown', 2022), undefined);
});
