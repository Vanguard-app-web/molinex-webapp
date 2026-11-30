import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MaintenanceRecordAssembler} from '../../src/asset-maintenance-management/infrastructure/assemblers/maintenance-record.assembler.js';
import {MaintenanceRecord} from '../../src/asset-maintenance-management/domain/model/maintenance-record.entity.js';
import {recordProps} from '../support/maintenance-record-fixtures.js';
import {preventiveResource} from '../support/maintenance-resources.js';
test('preventive writes explicitly serialize optional corrective fields as null and omit id', () => {
  const draft = MaintenanceRecord.recordPreventive(recordProps());
  const {id, ...expected} = preventiveResource();
  const payload = MaintenanceRecordAssembler.toResourceFromEntity(draft);
  assert.deepEqual(JSON.parse(JSON.stringify(payload)), expected);
  for (const key of ['technicianId', 'anomalyId', 'failure', 'cause', 'actionTaken', 'downtimeMinutes']) assert.equal(payload[key], null, key);
  assert.equal(Object.hasOwn(payload, 'id'), false);
});
test('preventive resource round trips keep the assigned identity and principal name', () => {
  const resource = preventiveResource({technicianId: 'usr-17'});
  assert.deepEqual(MaintenanceRecordAssembler.toResourceFromEntity(MaintenanceRecordAssembler.toEntityFromResource(resource)), resource);
});
