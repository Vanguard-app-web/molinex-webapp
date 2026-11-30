import {test} from 'node:test';
import assert from 'node:assert/strict';

import {AnomalyReference} from '../../src/asset-maintenance-management/domain/model/anomaly-reference.js';
import {MaintenanceDateTime} from '../../src/asset-maintenance-management/domain/model/maintenance-date-time.js';
import {MaintenanceRecord} from '../../src/asset-maintenance-management/domain/model/maintenance-record.entity.js';
import {recordProps, correctiveDetails} from '../support/maintenance-record-fixtures.js';
test('corrective records accept an optional validated anomaly reference', () => {
  const anomaly = new AnomalyReference('  ANM-17  ');
  const record = MaintenanceRecord.recordCorrective({...recordProps(), correctiveDetails: correctiveDetails(), anomalyReference: anomaly});
  assert.equal(record.anomalyReference.anomalyId, 'ANM-17');
  assert.equal(MaintenanceRecord.recordCorrective({...recordProps(), correctiveDetails: correctiveDetails()}).anomalyReference, null);
  assert.equal(new AnomalyReference('x'.repeat(100)).anomalyId.length, 100);
  for (const value of ['', ' ', null, 'x'.repeat(101)]) assert.throws(() => new AnomalyReference(value));
  assert.throws(() => MaintenanceRecord.recordCorrective({...recordProps(), correctiveDetails: correctiveDetails(), anomalyReference: 'ANM-17'}));
});
test('maintenance dates preserve their instant and reject missing or invalid dates', () => {
  const input = new Date('2026-01-05T09:30:00-05:00');
  const date = new MaintenanceDateTime(input);
  input.setTime(0); date.value.setTime(0);
  assert.equal(date.value.toISOString(), '2026-01-05T14:30:00.000Z');
  for (const value of [null, undefined, '', 'invalid', new Date(NaN)]) assert.throws(() => new MaintenanceDateTime(value));
  assert.throws(() => MaintenanceRecord.recordPreventive(recordProps({performedAt: new Date()})));
});
