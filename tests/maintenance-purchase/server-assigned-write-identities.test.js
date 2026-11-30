import {test, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {createMaintenanceHarness} from '../support/maintenance-harness.js';
import {machineResource, preventiveResource, correctiveResource} from '../support/maintenance-resources.js';
const h = await createMaintenanceHarness();
after(() => h.close());
let store;
beforeEach(() => { store = h.reset(); });

test('machine registration appends the server resource and leaves the draft unidentified', async () => {
  h.http.use(({method, body}) => method === 'GET' ? {data: []} : {status: 201, data: {...body, id: 77, name: 'Server normalized name'}});
  const draft = h.machine();
  const created = await store.registerMachine(draft);
  assert.equal(created.id.value, '77');
  assert.equal(created.name.value, 'Server normalized name');
  assert.equal(store.machineById(77), created);
  const write = h.http.calls.find(call => call.method === 'POST');
  assert.equal(write.path, '/machines');
  assert.equal(Object.hasOwn(write.body, 'id'), false);
  assert.equal(draft.id, null);
});
test('maintenance registration uses the server record identity and does not assign one to its draft', async () => {
  h.http.use(({method, body}) => method === 'GET' ? {data: [machineResource()]} : {status: 201, data: {...body, id: 'server-record-99'}});
  const draft = h.record({}, true);
  const created = await store.recordMaintenance(draft);
  assert.equal(created.id.value, 'server-record-99');
  assert.equal(created.machineId.value, '17');
  assert.equal(created.correctiveDetails.downtimeMinutes, 0);
  assert.equal(store.maintenanceRecords[0], created);
  const write = h.http.calls.find(call => call.method === 'POST');
  assert.equal(write.path, '/maintenance-records');
  assert.equal(Object.hasOwn(write.body, 'id'), false);
  assert.equal(draft.id, null);
});
