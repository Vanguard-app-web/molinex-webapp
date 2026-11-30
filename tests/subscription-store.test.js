import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia, setActivePinia} from 'pinia';
import {installFakeHttp} from './support/fake-http.js';
import {allowsFeature, featureForPath} from '../src/commercial-engagement/domain/model/subscription-access.js';

const http = installFakeHttp();
const {useSubscriptionStore} = await import('../src/commercial-engagement/application/subscription.store.js');
let store;
const active = {state: 'ACTIVE', planCode: 'BASIC', features: ['PRODUCTION']};

beforeEach(() => {
    http.reset();
    http.use(async () => ({data: active}));
    setActivePinia(createPinia());
    store = useSubscriptionStore();
});

test('module access requires an active subscription containing that benefit', () => {
    assert.equal(featureForPath('/production/batches?filter=x'), 'PRODUCTION');
    assert.equal(featureForPath('/reports'), 'REPORTS');
    assert.equal(featureForPath('/production-other'), null);
    assert.equal(featureForPath('/plans'), null);
    assert.equal(allowsFeature(active, 'PRODUCTION'), true);
    assert.equal(allowsFeature(active, 'QUALITY'), false);
    assert.equal(allowsFeature({...active, state: 'SUSPENDED'}, 'PRODUCTION'), false);
    assert.equal(allowsFeature(null, 'PRODUCTION'), false);
    assert.equal(allowsFeature(null, null), true);
});

test('subscription loads once per user, caches success briefly and supports explicit refresh', async () => {
    await Promise.all([store.load('owner-1'), store.load('owner-1')]);
    await store.load('owner-1');
    assert.equal(http.calls.length, 1);
    assert.equal(http.calls[0].path, '/commercial/subscription');
    assert.equal(store.active, true);
    assert.equal(store.allows('PRODUCTION'), true);
    await store.load('owner-1', true);
    assert.equal(http.calls.length, 2);
});

test('failed subscription lookup grants no benefits and allows an immediate retry', async () => {
    http.use(async () => ({status: 503}));
    await store.load('owner-1');
    assert.equal(store.loaded, false);
    assert.equal(store.active, false);
    assert.equal(store.allows('PRODUCTION'), false);
    assert.equal(store.error, 'api-errors.server');
    http.use(async () => ({data: active}));
    await store.load('owner-1');
    assert.equal(store.active, true);
    assert.equal(store.error, '');
});

test('an incomplete response cannot be treated as permission to buy another plan', async () => {
    http.use(async () => ({data: {state: 'ACTIVE'}}));
    await store.load('owner-1');
    assert.equal(store.loaded, false);
    assert.equal(store.active, false);
    assert.equal(store.error, 'api-errors.invalid-data');
});

test('a late response from the previous owner cannot replace the current subscription', async () => {
    let answerFirst;
    const arrived = new Promise(resolve => { answerFirst = resolve; });
    http.use(async () => arrived);
    const first = store.load('owner-1');
    // Let Axios enter the adapter before starting a second session.
    await new Promise(resolve => setImmediate(resolve));
    http.use(async () => ({data: {state: 'INACTIVE', features: []}}));
    await store.load('owner-2');
    answerFirst({data: active});
    await first;
    assert.equal(store.owner, 'owner-2');
    assert.equal(store.active, false);
    assert.equal(store.access.state, 'INACTIVE');
});

test('sign-out clears cached benefits and ignores an in-flight response', async () => {
    let answer;
    http.use(async () => new Promise(resolve => { answer = resolve; }));
    const loading = store.load('owner-1');
    await new Promise(resolve => setImmediate(resolve));
    await store.load(null);
    answer({data: active});
    await loading;
    assert.equal(store.owner, null);
    assert.equal(store.access, null);
    assert.equal(store.active, false);
    assert.equal(store.busy, false);
});
