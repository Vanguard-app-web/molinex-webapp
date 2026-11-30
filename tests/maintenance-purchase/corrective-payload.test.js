import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MaintenanceRecordAssembler} from '../../src/asset-maintenance-management/infrastructure/assemblers/maintenance-record.assembler.js';
import {correctiveResource} from '../support/maintenance-resources.js';
test('corrective round trips preserve zero downtime and the independent anomaly and technician ids', () => {
  const resource = correctiveResource({technicianId: 'usr-17', performedAt: '2026-01-05T09:30:00-05:00'});
  const entity = MaintenanceRecordAssembler.toEntityFromResource(resource);
  assert.equal(entity.isCorrective(), true);
  assert.equal(entity.correctiveDetails.downtimeMinutes, 0);
  assert.equal(entity.anomalyReference.anomalyId, 'ANM-17');
  assert.deepEqual(MaintenanceRecordAssembler.toResourceFromEntity(entity), {...resource, performedAt: '2026-01-05T14:30:00.000Z'});
});
test('corrective reconstruction allows no anomaly but rejects absent corrective payload fields', () => {
  const entity = MaintenanceRecordAssembler.toEntityFromResource(correctiveResource({anomalyId: null}));
  assert.equal(MaintenanceRecordAssembler.toResourceFromEntity(entity).anomalyId, null);
  for (const field of ['failure', 'cause', 'actionTaken', 'downtimeMinutes']) assert.throws(() => MaintenanceRecordAssembler.toEntityFromResource(correctiveResource({[field]: null})), field);
});
