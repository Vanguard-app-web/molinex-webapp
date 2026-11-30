import {test, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {createMaintenanceHarness} from '../support/maintenance-harness.js';
import {machineResource, preventiveResource, correctiveResource} from '../support/maintenance-resources.js';
const h = await createMaintenanceHarness();
after(() => h.close());
let store;
beforeEach(() => { store = h.reset(); });

test('preventive and corrective records for unknown machines cannot submit HTTP writes', async () => {
  h.http.use(() => ({data: [machineResource()]}));
  for (const corrective of [false, true]) {
    const draft = h.record({machineId: 'missing-machine'}, corrective);
    assert.equal(await store.recordMaintenance(draft), null);
    assert.equal(draft.id, null);
  }
  assert.deepEqual(h.http.calls.map(call => call.method + ' ' + call.path), ['GET /machines']);
  assert.deepEqual(store.maintenanceRecords, []);
  assert.deepEqual(store.errors, [{operation: 'record-maintenance', message: 'maintenance.errors.unknown-machine'}]);
});
test('an empty successfully loaded inventory also prevents a maintenance POST', async () => {
  await store.fetchMachines(); h.http.reset();
  assert.equal(await store.recordMaintenance(h.record()), null);
  assert.equal(h.http.calls.length, 0);
  assert.equal(store.hasErrors('record-maintenance'), true);
});
