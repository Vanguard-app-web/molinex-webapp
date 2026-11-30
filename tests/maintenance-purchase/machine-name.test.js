import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MachineName} from '../../src/asset-maintenance-management/domain/model/machine-name.js';
test('names preserve their displayed case and accept both supported boundaries', () => {
  assert.equal(new MachineName('  Molino Ñandú  ').value, 'Molino Ñandú');
  assert.equal(String(new MachineName('A')), 'A');
  assert.equal(new MachineName('x'.repeat(100)).value.length, 100);
});
test('machine names reject empty non-text and overlong input', () => {
  for (const value of ['', ' 	 ', null, undefined, 7, {}, 'x'.repeat(101)]) assert.throws(() => new MachineName(value));
});
