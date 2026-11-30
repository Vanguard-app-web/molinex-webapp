import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MaintenanceRecord} from '../../src/asset-maintenance-management/domain/model/maintenance-record.entity.js';
import {recordProps, correctiveDetails} from '../support/maintenance-record-fixtures.js';
test('preventive registration has no identity, anomaly or corrective details', () => {
  const record = MaintenanceRecord.recordPreventive(recordProps());
  assert.equal(record.id, null);
  assert.equal(record.type, 'PREVENTIVE');
  assert.equal(record.isCorrective(), false);
  assert.equal(record.description.value, 'Clean and lubricate');
  assert.equal(record.correctiveDetails, null);
  assert.equal(record.anomalyReference, null);
});
test('direct preventive reconstruction rejects corrective details', () => {
  assert.throws(() => new MaintenanceRecord({...recordProps(), type: 'PREVENTIVE', correctiveDetails: correctiveDetails()}), /Preventive/);
  assert.throws(() => new MaintenanceRecord({...recordProps(), type: 'PREVENTIVE', correctiveDetails: {failure: 'Motor'}}), /Invalid corrective/);
});
