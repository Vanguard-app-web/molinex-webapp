import {test, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {createMaintenanceHarness} from '../support/maintenance-harness.js';
import {machineResource, preventiveResource, correctiveResource} from '../support/maintenance-resources.js';
const h = await createMaintenanceHarness();
after(() => h.close());
let store;
beforeEach(() => { store = h.reset(); });

test('inventory and history load through the configured routes and expose each status count', async () => {
  const statuses = ['OPERATIONAL', 'REQUIRES_ATTENTION', 'UNDER_MAINTENANCE', 'OUT_OF_SERVICE'];
  const machines = statuses.map((status, index) => machineResource({id: index + 17, code: 'MOL-' + index, status}));
  h.http.use(({path}) => ({data: path === '/machines' ? {machines} : {maintenanceRecords: []}}));
  assert.equal(store.machinesCount, 0);
  assert.equal(store.machinesLoaded, false);
  await store.fetchMaintenanceData();
  assert.deepEqual(h.http.calls.map(call => call.path), ['/machines', '/maintenance-records']);
  assert.equal(store.machinesCount, 4);
  for (const status of statuses) assert.equal(store.countByStatus(status), 1, status);
  assert.equal(store.countByStatus('UNKNOWN'), 0);
  assert.equal(store.machineById(17).id.value, '17');
  assert.equal(store.machineById({value: '18'}).status, 'REQUIRES_ATTENTION');
  assert.equal(store.machineById(null), null);
  assert.equal(store.historyLoaded, true);
  await store.fetchMaintenanceData();
  assert.equal(h.http.calls.length, 2, 'cached lists are not requested twice');
});
test('empty collections finish loading with zero inventory and no records', async () => {
  await store.fetchMaintenanceData();
  assert.equal(store.machinesLoaded, true);
  assert.equal(store.historyLoaded, true);
  assert.equal(store.machinesCount, 0);
  assert.deepEqual(store.maintenanceRecords, []);
  assert.deepEqual(store.errors, []);
});
