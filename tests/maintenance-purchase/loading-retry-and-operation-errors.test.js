import {test, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {createMaintenanceHarness} from '../support/maintenance-harness.js';
import {machineResource, preventiveResource, correctiveResource} from '../support/maintenance-resources.js';
const h = await createMaintenanceHarness();
after(() => h.close());
let store;
beforeEach(() => { store = h.reset(); });

test('independent loading errors remain scoped and successful retries clear only their own operation', async () => {
  h.http.use(({path}) => path === '/machines' ? 'network' : {status: 503, data: {}});
  await store.fetchMaintenanceData();
  assert.equal(store.machinesLoaded, false);
  assert.equal(store.historyLoaded, false);
  assert.deepEqual(store.errors.map(error => error.message).sort(), ['api-errors.network', 'api-errors.server']);
  h.http.use(() => ({data: []}));
  await store.fetchMachines();
  assert.equal(store.machinesLoaded, true);
  assert.deepEqual(store.errors, [{operation: 'fetch-maintenance-history', message: 'api-errors.server'}]);
  await store.fetchMaintenanceHistory();
  assert.equal(store.historyLoaded, true);
  assert.deepEqual(store.errors, []);
});
test('a rejected maintenance write cannot append optimistic history or erase a successful inventory', async () => {
  h.http.use(({method}) => method === 'GET' ? {data: [machineResource()]} : {status: 403, data: {}});
  assert.equal(await store.recordMaintenance(h.record()), null);
  assert.equal(store.machinesCount, 1);
  assert.deepEqual(store.maintenanceRecords, []);
  assert.deepEqual(store.errors, [{operation: 'record-maintenance', message: 'api-errors.forbidden'}]);
  h.http.use(({method, body}) => method === 'POST' ? {status: 201, data: {...body, id: 'retry-record'}} : {data: []});
  assert.equal((await store.recordMaintenance(h.record())).id.value, 'retry-record');
  assert.equal(store.maintenanceRecords.length, 1);
  assert.equal(store.hasErrors('record-maintenance'), false);
});
