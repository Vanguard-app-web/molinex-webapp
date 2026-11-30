import {test} from 'node:test';
import assert from 'node:assert/strict';

import {TechnicianReference} from '../../src/asset-maintenance-management/domain/model/technician-reference.js';
import {MaintenanceRecord} from '../../src/asset-maintenance-management/domain/model/maintenance-record.entity.js';
import {recordProps} from '../support/maintenance-record-fixtures.js';
test('technicians retain a required display name with or without an IAM principal', () => {
  for (const principalId of [undefined, null]) {
    const reference = new TechnicianReference('  Ana Fixture  ', principalId);
    assert.equal(reference.displayName, 'Ana Fixture');
    assert.equal(reference.principalId, null);
    assert.equal(MaintenanceRecord.recordPreventive(recordProps({responsible: reference})).responsible, reference);
  }
  assert.equal(new TechnicianReference('Ana', 17).principalId, '17');
  assert.equal(new TechnicianReference('Ana', 'usr-17').principalId, 'usr-17');
});
test('technician display names enforce both boundaries and the record rejects plain objects', () => {
  assert.equal(new TechnicianReference('x'.repeat(100)).displayName.length, 100);
  for (const name of ['', ' ', null, 17, 'x'.repeat(101)]) assert.throws(() => new TechnicianReference(name));
  assert.throws(() => MaintenanceRecord.recordPreventive(recordProps({responsible: {displayName: 'Ana'}})));
});
