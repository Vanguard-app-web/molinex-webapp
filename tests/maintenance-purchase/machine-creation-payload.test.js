import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MachineAssembler} from '../../src/asset-maintenance-management/infrastructure/assemblers/machine.assembler.js';
import {machineDraft} from '../support/maintenance-machine-fixtures.js';
import {Machine} from '../../src/asset-maintenance-management/domain/model/machine.entity.js';
import {MachineId} from '../../src/asset-maintenance-management/domain/model/machine-id.js';
import {machineProps} from '../support/maintenance-machine-fixtures.js';
test('a new machine payload omits id and is directly JSON serializable', () => {
  const draft = machineDraft();
  const payload = MachineAssembler.toResourceFromEntity(draft);
  assert.deepEqual(JSON.parse(JSON.stringify(payload)), {code: 'MOL-17', name: 'Rice husker', model: 'Fixture HR-10', status: 'OPERATIONAL', statusChangedAt: '2026-01-05T13:00:00.000Z'});
  assert.equal(Object.hasOwn(payload, 'id'), false);
  assert.equal(draft.id, null);
});
test('an assigned server identity survives serialization and payload edits cannot mutate the machine', () => {
  const entity = new Machine({...machineProps(), id: new MachineId('server-17')});
  const payload = MachineAssembler.toResourceFromEntity(entity);
  assert.equal(payload.id, 'server-17');
  payload.code = 'OTHER';
  assert.equal(entity.code.value, 'MOL-17');
});
