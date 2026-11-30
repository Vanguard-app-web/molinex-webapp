import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MachineCode} from '../../src/asset-maintenance-management/domain/model/machine-code.js';
test('inventory codes normalize whitespace and case and compare by value only', () => {
  const code = new MachineCode('  mol-hsk-01  ');
  assert.equal(code.value, 'MOL-HSK-01');
  assert.equal(String(code), 'MOL-HSK-01');
  assert.ok(code.equals(new MachineCode('MoL-hSk-01')));
  for (const other of [new MachineCode('MOL-HSK-02'), 'MOL-HSK-01', {value: code.value}, null]) assert.equal(code.equals(other), false);
});
test('machine codes reject missing and oversized values after normalization', () => {
  for (const value of [null, undefined, '', '   ', 123, 'X'.repeat(31)]) assert.throws(() => new MachineCode(value));
  assert.equal(new MachineCode('  ' + 'x'.repeat(30) + '  ').value.length, 30);
});
