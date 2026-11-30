import {test} from 'node:test';
import assert from 'node:assert/strict';

import {Machine} from '../../src/asset-maintenance-management/domain/model/machine.entity.js';
import {MachineId} from '../../src/asset-maintenance-management/domain/model/machine-id.js';
import {machineStatuses} from '../../src/asset-maintenance-management/domain/model/machine-status.js';
import {machineProps} from '../support/maintenance-machine-fixtures.js';
test('each supported status can be registered without assigning a local identity', () => {
  assert.deepEqual(machineStatuses, ['OPERATIONAL', 'REQUIRES_ATTENTION', 'UNDER_MAINTENANCE', 'OUT_OF_SERVICE']);
  for (const status of machineStatuses) assert.equal(Machine.register(machineProps({status})).status, status);
  assert.equal(Machine.register(machineProps()).id, null);
  for (const status of ['operational', 'PAUSED', '', null]) assert.throws(() => Machine.register(machineProps({status})));
});
test('only MachineId objects identify reconstructed machines', () => {
  const machine = new Machine({...machineProps(), id: new MachineId(' 17 ')});
  assert.equal(machine.id.value, '17');
  assert.ok(machine.id.equals(new MachineId(17)));
  assert.equal(machine.id.equals('17'), false);
  for (const id of ['', ' ', null, undefined]) assert.throws(() => new MachineId(id));
  for (const id of ['17', 17, {}]) assert.throws(() => new Machine({...machineProps(), id}));
});
