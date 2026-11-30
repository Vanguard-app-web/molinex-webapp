import {test} from 'node:test';
import assert from 'node:assert/strict';

import {MaintenanceRecord} from '../../src/asset-maintenance-management/domain/model/maintenance-record.entity.js';
import {recordProps, correctiveDetails} from '../support/maintenance-record-fixtures.js';
test('corrective records derive the activity description from the performed action', () => {
  const details = correctiveDetails({actionTaken: '  Replace drive belt  '});
  const record = MaintenanceRecord.recordCorrective({...recordProps(), correctiveDetails: details});
  assert.equal(record.type, 'CORRECTIVE');
  assert.equal(record.isCorrective(), true);
  assert.equal(record.description.value, 'Replace drive belt');
  assert.equal(record.description.value, details.actionTaken);
  assert.equal(record.id, null);
});
test('missing corrective information cannot create a corrective record', () => {
  for (const details of [null, undefined, {}, 'failure']) assert.throws(() => MaintenanceRecord.recordCorrective({...recordProps(), correctiveDetails: details}));
  assert.throws(() => new MaintenanceRecord({...recordProps(), type: 'CORRECTIVE'}));
  for (const field of ['failure', 'cause', 'actionTaken']) {
    for (const value of ['', '  ', null]) assert.throws(() => correctiveDetails({[field]: value}), field);
  }
});
