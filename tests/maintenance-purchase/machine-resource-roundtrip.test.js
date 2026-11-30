import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MachineAssembler} from '../../src/asset-maintenance-management/infrastructure/assemblers/machine.assembler.js';
import {machineResource} from '../support/maintenance-resources.js';
test('reconstruction retains all fields and serializes offset dates as the same UTC instant', () => {
  const resource = machineResource({id: 17, code: ' mol-17 ', statusChangedAt: '2026-01-05T08:00:00-05:00'});
  const original = structuredClone(resource);
  const entity = MachineAssembler.toEntityFromResource(resource);
  assert.deepEqual(MachineAssembler.toResourceFromEntity(entity), machineResource());
  assert.equal(entity.id.value, '17');
  assert.deepEqual(resource, original, 'reading a resource must not normalize it in place');
});
test('invalid reconstructed resources fail without manufacturing an identity or status', () => {
  for (const overrides of [{id: null}, {id: ''}, {status: 'DISABLED'}, {statusChangedAt: 'invalid'}]) assert.throws(() => MachineAssembler.toEntityFromResource(machineResource(overrides)));
});
