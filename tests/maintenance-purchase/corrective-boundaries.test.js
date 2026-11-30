import {test} from 'node:test';
import assert from 'node:assert/strict';

import {CorrectiveMaintenanceDetails} from '../../src/asset-maintenance-management/domain/model/corrective-maintenance-details.js';
import {correctiveDetails} from '../support/maintenance-record-fixtures.js';
test('downtime accepts zero and positive whole minutes and rejects non-integers', () => {
  for (const downtimeMinutes of [0, 1, 1440]) assert.equal(correctiveDetails({downtimeMinutes}).downtimeMinutes, downtimeMinutes);
  for (const downtimeMinutes of [-1, 0.5, NaN, Infinity, '0', null, undefined]) assert.throws(() => correctiveDetails({downtimeMinutes}));
});
test('corrective texts enforce inclusive normalized limits independently', () => {
  const limits = {failure: CorrectiveMaintenanceDetails.FAILURE_MAX_LENGTH, cause: CorrectiveMaintenanceDetails.CAUSE_MAX_LENGTH, actionTaken: CorrectiveMaintenanceDetails.ACTION_MAX_LENGTH};
  assert.deepEqual(limits, {failure: 250, cause: 250, actionTaken: 500});
  for (const [field, limit] of Object.entries(limits)) {
    assert.equal(correctiveDetails({[field]: '  ' + 'x'.repeat(limit) + '  '})[field].length, limit);
    assert.throws(() => correctiveDetails({[field]: 'x'.repeat(limit + 1)}));
  }
});
