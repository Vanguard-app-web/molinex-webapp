import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia, setActivePinia} from 'pinia';
import {installFakeHttp, installStorage} from './support/fake-http.js';

const http = installFakeHttp();
installStorage();
const {useOperationalStore} = await import('../src/operational-intelligence/application/operational.store.js');
const {tokenStorage} = await import('../src/iam/infrastructure/token-storage.js');
let store;
const normal = {id: 1, machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', value: 45, recordedAt: '2026-11-30T06:00:00Z', anomalous: false};
const anomalous = {...normal, id: 2, value: 95, anomalous: true};
const alert = {id: 3, readingId: 2, machineId: 7, message: 'Illustrative range exceeded', status: 'OPEN', notificationStatus: 'PENDING'};
const snapshot = ({path}) => ({data: path === '/operational-readings' ? [normal, anomalous] : path === '/operational-alerts' ? [alert] : [{id: 7, name: 'Test machine'}]});

beforeEach(() => { http.reset(); tokenStorage.clear(); setActivePinia(createPinia()); store = useOperationalStore(); });

test('operational refresh uses the three real read endpoints and keeps backend anomaly flags', async () => {
    http.use(snapshot);
    assert.equal(await store.refresh(), true);
    assert.deepEqual(http.calls.map(call => call.path), ['/operational-readings', '/operational-alerts', '/machines']);
    assert.equal(store.readings[0].anomalous, false);
    assert.equal(store.readings[1].anomalous, true);
    assert.equal(store.machines[0].name, 'Test machine');
    assert.equal(store.loaded, true);
    assert.equal(store.busy, false);
});
test('empty operational collections are valid loaded results', async () => {
    http.use(async () => ({data: []}));
    await store.refresh();
    assert.equal(store.loaded, true);
    assert.deepEqual(store.readings, []);
    assert.deepEqual(store.alerts, []);
});
test('a failed refresh keeps the previous snapshot and exposes the backend detail', async () => {
    http.use(snapshot); await store.refresh();
    http.use(async () => ({status: 503, data: {detail: 'Monitoring is unavailable.'}}));
    assert.equal(await store.refresh(), false);
    assert.equal(store.error, 'Monitoring is unavailable.');
    assert.equal(store.readings.length, 2);
    assert.equal(store.busy, false);
    http.use(snapshot); assert.equal(await store.refresh(), true); assert.equal(store.error, '');
});
test('invalid collection data is rejected without inventing results', async () => {
    http.use(async () => ({data: {unexpected: true}}));
    assert.equal(await store.refresh(), false);
    assert.equal(store.error, 'api-errors.invalid-data');
    assert.equal(store.loaded, false);
});
test('network failures reuse shared error messages', async () => {
    http.use(async () => 'network');
    assert.equal(await store.refresh(), false);
    assert.equal(store.error, 'api-errors.network');
});
test('concurrent refresh and writes are ignored while a snapshot is loading', async () => {
    let release; const gate = new Promise(resolve => { release = resolve; });
    http.use(async request => { await gate; return snapshot(request); });
    const pending = store.refresh();
    assert.equal(store.loading, true);
    assert.equal(await store.refresh(), false);
    assert.equal(await store.record(normal), false);
    release(); await pending;
    assert.equal(http.calls.length, 3);
});
test('record sends the exact backend resource and reloads after confirmation', async () => {
    const draft = {machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', value: 45, recordedAt: normal.recordedAt};
    http.use(async request => request.method === 'POST' ? {status: 201, data: normal} : snapshot(request));
    assert.equal(await store.record(draft), true);
    assert.equal(http.calls[0].method, 'POST');
    assert.equal(http.calls[0].path, '/operational-readings');
    assert.deepEqual(http.calls[0].body, draft);
    assert.equal(http.calls.length, 4);
    assert.equal(store.saving, false);
});
test('a rejected reading preserves the caller draft and never reports success', async () => {
    const draft = {machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', value: 45};
    http.use(async () => ({status: 400, data: {detail: 'Recorded date is invalid.'}}));
    assert.equal(await store.record(draft), false);
    assert.equal(store.error, 'Recorded date is invalid.');
    assert.equal(draft.value, 45);
    assert.deepEqual(store.readings, []);
    assert.equal(http.calls.length, 1);
});
test('confirmed write stays successful if reload fails and its returned reading remains visible', async () => {
    http.use(async request => request.method === 'POST' ? {status: 201, data: normal} : {status: 503, data: {detail: 'Reload failed.'}});
    assert.equal(await store.record(normal), true);
    assert.equal(store.error, 'Reload failed.');
    assert.equal(store.readings[0].id, 1);
});
test('acknowledgement uses PUT and never changes notification delivery by itself', async () => {
    store.alerts = [alert];
    const confirmed = {...alert, status: 'ACKNOWLEDGED'};
    http.use(async request => request.method === 'PUT' ? {data: confirmed} : request.path === '/operational-alerts' ? {data: [confirmed]} : snapshot(request));
    assert.equal(await store.acknowledge(3), true);
    assert.equal(http.calls[0].method, 'PUT');
    assert.equal(http.calls[0].path, '/operational-alerts/3/acknowledgement');
    assert.deepEqual(http.calls[0].body, {});
    assert.equal(store.alerts[0].status, 'ACKNOWLEDGED');
    assert.equal(store.alerts[0].notificationStatus, 'PENDING');
});
test('failed acknowledgement preserves alert and backend delivery states', async () => {
    store.alerts = [alert];
    http.use(async () => ({status: 403, data: {detail: 'This role cannot acknowledge alerts.'}}));
    assert.equal(await store.acknowledge(3), false);
    assert.equal(store.alerts[0].status, 'OPEN');
    assert.equal(store.alerts[0].notificationStatus, 'PENDING');
    assert.equal(store.acknowledging, null);
});
test('DELIVERED is displayed only when it was returned by the API', async () => {
    http.use(async request => request.path === '/operational-alerts' ? {data: [{...alert, notificationStatus: 'DELIVERED'}]} : snapshot(request));
    await store.refresh();
    assert.equal(store.alerts[0].notificationStatus, 'DELIVERED');
});
