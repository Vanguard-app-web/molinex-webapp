import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MachineAssembler} from '../../src/asset-maintenance-management/infrastructure/assemblers/machine.assembler.js';
import {MaintenanceRecordAssembler} from '../../src/asset-maintenance-management/infrastructure/assemblers/maintenance-record.assembler.js';
import {machineResource, preventiveResource, correctiveResource} from '../support/maintenance-resources.js';
test('collection adapters accept direct lists and their existing named envelopes, including empty lists', () => {
  for (const data of [[machineResource()], {machines: [machineResource()]}]) assert.equal(MachineAssembler.toEntitiesFromResponse({data})[0].id.value, '17');
  for (const data of [[preventiveResource(), correctiveResource()], {maintenanceRecords: [preventiveResource(), correctiveResource()]}]) {
    assert.deepEqual(MaintenanceRecordAssembler.toEntitiesFromResponse({data}).map(record => record.type), ['PREVENTIVE', 'CORRECTIVE']);
  }
  assert.deepEqual(MachineAssembler.toEntitiesFromResponse({data: {machines: []}}), []);
  assert.deepEqual(MaintenanceRecordAssembler.toEntitiesFromResponse({data: []}), []);
});
test('unsupported record types and absent identities cannot silently enter history', () => {
  for (const overrides of [{type: 'INSPECTION'}, {type: 'preventive'}, {id: null}, {machineId: ''}]) {
    assert.throws(() => MaintenanceRecordAssembler.toEntitiesFromResponse({data: [preventiveResource(overrides)]}));
  }
  assert.throws(() => MaintenanceRecordAssembler.toEntitiesFromResponse({data: {records: []}}));
});
