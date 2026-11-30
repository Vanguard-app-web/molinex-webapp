import {test, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {createMaintenanceHarness} from '../support/maintenance-harness.js';
import {machineResource, preventiveResource, correctiveResource} from '../support/maintenance-resources.js';
const h = await createMaintenanceHarness();
after(() => h.close());
let store;
beforeEach(() => { store = h.reset(); });

test('a duplicate code is rejected after automatic inventory loading without a POST', async () => {
  h.http.use(() => ({data: [machineResource()]}));
  const draft = h.machine({code: ' mol-17 '});
  assert.equal(await store.registerMachine(draft), null);
  assert.deepEqual(h.http.calls.map(call => call.method + ' ' + call.path), ['GET /machines']);
  assert.deepEqual(store.errors, [{operation: 'register-machine', message: 'maintenance.errors.duplicate-machine-code'}]);
  assert.equal(store.machinesCount, 1);
  assert.equal(store.machines[0].id.value, '17');
  assert.equal(draft.id, null);
});
test('duplicate detection on an already loaded inventory stays local across retries', async () => {
  h.http.use(() => ({data: [machineResource()]}));
  await store.fetchMachines(); h.http.reset();
  for (const code of ['MOL-17', 'mOl-17']) assert.equal(await store.registerMachine(h.machine({code})), null);
  assert.equal(h.http.calls.length, 0);
  assert.equal(store.errors.length, 1, 'retry replaces this operation error instead of duplicating it');
});
