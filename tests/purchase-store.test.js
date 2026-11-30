import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import axios, {AxiosError} from 'axios';
import {createPinia, setActivePinia} from 'pinia';

const calls = [];
let handler;
axios.defaults.baseURL = 'http://api.test/api/v1';
axios.defaults.adapter = async config => {
    const call = {method: config.method, path: config.url, token: config.headers.get('X-Purchase-Token'),
        body: config.data ? JSON.parse(config.data) : undefined};
    calls.push(call);
    const result = await handler(call);
    const response = {data: result.data, status: result.status ?? 200, statusText: '', headers: {}, config};
    if (response.status >= 400) throw new AxiosError('Request rejected', 'ERR_BAD_REQUEST', config, {}, response);
    return response;
};
const {usePurchaseStore} = await import('../src/commercial-engagement/application/purchase.store.js');
const entries = new Map();
const recovery = {id: 'purchase-1', token: 'private-test-key'};
let store;

beforeEach(() => {
    entries.clear();
    calls.length = 0;
    Object.defineProperty(globalThis, 'sessionStorage', {configurable: true, value: {
        getItem: key => entries.get(key) ?? null,
        setItem: (key, value) => entries.set(key, value),
        removeItem: key => entries.delete(key),
    }});
    setActivePinia(createPinia());
    store = usePurchaseStore();
    handler = async () => ({data: {id: recovery.id, recoveryToken: recovery.token, checkoutUrl: 'https://checkout.example/test'}});
});

test('checkout saves only private recovery data and never exposes the key in a URL or store state', async () => {
    await store.start(' owner@example.test ', 'BASIC');
    assert.deepEqual(calls[0].body, {email: 'owner@example.test', plan: 'BASIC'});
    assert.deepEqual(store.saved(), recovery);
    assert.ok(store.recoveryPersisted);
    assert.ok(!JSON.stringify(store.$state).includes(recovery.token));
    assert.ok(!calls[0].path.includes(recovery.token));
});

test('a saved key cannot be used to recover a different purchase', async () => {
    await store.start('owner@example.test', 'BASIC');
    const before = calls.length;
    assert.equal(await store.refresh('purchase-2'), null);
    assert.equal(calls.length, before);
    assert.equal(store.error, 'purchase.recoveryRequired');
    assert.equal(store.purchase, null);
});

test('a recovery key is sent in its header and survives a temporary API failure', async () => {
    handler = async () => ({data: {id: recovery.id, state: 'PAID'}});
    await store.refresh(recovery.id, recovery.token);
    assert.equal(calls[0].token, recovery.token);
    assert.equal(calls[0].path, '/commercial/purchases/purchase-1');
    handler = async () => ({status: 503, data: {}});
    assert.equal(await store.refresh(recovery.id), null);
    assert.equal(store.error, 'api-errors.server');
    assert.deepEqual(store.saved(), recovery);
    handler = async () => ({data: {id: recovery.id, state: 'PAID'}});
    assert.ok(await store.refresh(recovery.id));
    assert.equal(store.error, '');
});

test('blocked browser storage retains recovery in memory for a private download', async () => {
    Object.defineProperty(globalThis, 'sessionStorage', {configurable: true, get() { throw new Error('denied'); }});
    assert.ok(await store.start('owner@example.test', 'BASIC'));
    assert.deepEqual(store.saved(), recovery);
    assert.equal(store.recoveryPersisted, false);
});

test('registration rechecks payment and keeps recovery for retry when not paid', async () => {
    handler = async () => ({data: {id: recovery.id, state: 'PENDING_PAYMENT'}});
    await store.refresh(recovery.id, recovery.token);
    assert.equal(await store.register({password: 'not-persisted'}), null);
    assert.equal(store.error, 'purchase.paymentRequired');
    assert.equal(calls.filter(call => call.method === 'post').length, 0);
    assert.deepEqual(store.saved(), recovery);
    assert.ok(!JSON.stringify([...entries.values()]).includes('not-persisted'));
});

test('paid registration posts only account and mill fields and clears recovery only after success', async () => {
    handler = async () => ({data: {id: recovery.id, state: 'PAID'}});
    await store.refresh(recovery.id, recovery.token);
    handler = async call => call.method === 'post' ? {status: 503, data: {}} : {data: {id: recovery.id, state: 'PAID'}};
    const data = {password: 'private-password', fullName: 'Test Owner', millName: 'Test Mill', millLocation: 'Lima', role: 'OPERATOR'};
    assert.equal(await store.register(data), null);
    assert.deepEqual(store.saved(), recovery);
    handler = async call => ({data: call.method === 'post' ? {id: 'owner-1'} : {id: recovery.id, state: 'PAID'}});
    assert.deepEqual(await store.register(data), {id: 'owner-1'});
    const posted = calls.filter(call => call.method === 'post').at(-1);
    assert.equal(posted.path, '/iam/sign-up');
    assert.equal(posted.token, recovery.token);
    assert.deepEqual(posted.body, {purchaseId: recovery.id, password: data.password, fullName: data.fullName,
        millName: data.millName, millLocation: data.millLocation});
    assert.equal(store.saved(), null);
    assert.equal(entries.size, 0);
    assert.ok(!JSON.stringify(store.$state).includes(data.password));
});
