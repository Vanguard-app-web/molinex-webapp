import {test} from 'node:test';
import assert from 'node:assert/strict';

import {Machine} from '../../src/asset-maintenance-management/domain/model/machine.entity.js';
import {StatusChangeDateTime} from '../../src/asset-maintenance-management/domain/model/status-change-date-time.js';
import {machineProps} from '../support/maintenance-machine-fixtures.js';
test('status dates reject invalid input and the aggregate requires the value object', () => {
  for (const value of [null, undefined, '', 'not-a-date', new Date(NaN)]) assert.throws(() => new StatusChangeDateTime(value));
  for (const value of ['2026-01-01', new Date(), null]) assert.throws(() => Machine.register(machineProps({statusChangedAt: value})));
});
test('the current domain accepts future status dates and isolates Date mutations', () => {
  // Characterization: the current source has no rule rejecting future instants.
  const future = new Date(Date.now() + 86400000);
  const expected = future.toISOString();
  const date = new StatusChangeDateTime(future);
  const machine = Machine.register(machineProps({statusChangedAt: date}));
  future.setTime(0);
  date.value.setTime(0);
  assert.equal(machine.statusChangedAt.value.toISOString(), expected);
});
