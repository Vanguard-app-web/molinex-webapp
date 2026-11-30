import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MachineModel} from '../../src/asset-maintenance-management/domain/model/machine-model.js';
test('manufacturer models retain punctuation and trim only surrounding whitespace', () => {
  const model = new MachineModel('  HR-10 / Serie B  ');
  assert.equal(model.value, 'HR-10 / Serie B');
  assert.equal(String(model), model.value);
  assert.equal(new MachineModel('A').value, 'A');
  assert.equal(new MachineModel('X'.repeat(100)).value.length, 100);
});
test('model requirements reject absent primitive and oversized input', () => {
  for (const value of [null, undefined, '', '  ', false, 10, 'X'.repeat(101)]) assert.throws(() => new MachineModel(value));
});
