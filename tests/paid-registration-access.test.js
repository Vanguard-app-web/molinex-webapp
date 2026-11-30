import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import {createPinia, setActivePinia} from 'pinia';
import {installFakeHttp, installStorage} from './support/fake-http.js';
import {SignInCommand} from '../src/iam/application/sign-in.command.js';
import {RoleType} from '../src/iam/domain/model/role-type.js';
import {rolePermissions} from '../src/iam/domain/model/role-permissions.js';
import {Permission} from '../src/iam/domain/model/permission.js';

const http = installFakeHttp();
const requestHeaders = [];
const fakeTransport = axios.defaults.adapter;
axios.defaults.adapter = config => {
    requestHeaders.push({
        recovery: config.headers.get('X-Purchase-Token') ?? null,
        authorization: config.headers.get('Authorization') ?? null,
    });
    return fakeTransport(config);
};
const {usePurchaseStore} = await import('../src/commercial-engagement/application/purchase.store.js');
const {useSubscriptionStore} = await import('../src/commercial-engagement/application/subscription.store.js');
const {default: useIamStore} = await import('../src/iam/application/iam.store.js');
const {authenticationGuard} = await import('../src/iam/infrastructure/authentication.guard.js');
const {tokenStorage} = await import('../src/iam/infrastructure/token-storage.js');

const recovery = {id: 'paid-owner-fixture', token: 'private-fixture-recovery'};
const recoveryKey = 'molinex-purchase-recovery';
const password = 'FixtureRegistration123!';
const registration = {password, fullName: 'Fixture owner', millName: 'Fixture mill', millLocation: 'Piura'};
const production = {path: '/production', fullPath: '/production', meta: {permission: Permission.VIEW_OPERATIONAL_INFORMATION}};
let entries;
let localEntries;
let server;
let purchases;

function reload() {
    setActivePinia(createPinia());
    return usePurchaseStore();
}

async function login(value = password) {
    return useIamStore().signIn(new SignInCommand({email: 'owner@example.test', password: value}));
}

beforeEach(() => {
    localEntries = installStorage();
    tokenStorage.clear();
    entries = new Map([[recoveryKey, JSON.stringify(recovery)]]);
    Object.defineProperty(globalThis, 'sessionStorage', {configurable: true, value: {
        getItem: key => entries.get(key) ?? null,
        setItem: (key, value) => entries.set(key, String(value)),
        removeItem: key => entries.delete(key),
    }});
    http.reset();
    requestHeaders.length = 0;
    server = {state: 'PAID', subscription: {state: 'ACTIVE', planCode: 'BASIC', features: ['PRODUCTION']},
        accountWrites: 0, millWrites: 0, rejectRegistration: false, loseResponse: false, revoked: false};
    // Stateful transport fixture only. It never contacts Stripe, MySQL or a deployed service.
    http.use(request => {
        const key = request.method + ' ' + request.path;
        const headers = requestHeaders.at(-1);
        if (key === 'GET /commercial/purchases/' + recovery.id) {
            if (headers.recovery !== recovery.token) return {status: 403, data: {code: 'FORBIDDEN'}};
            return {data: {id: recovery.id, state: server.state, email: 'owner@example.test'}};
        }
        if (key === 'POST /iam/sign-up') {
            if (server.rejectRegistration) return {status: 503};
            if (headers.recovery !== recovery.token || server.state !== 'PAID') return {status: 403};
            server.accountWrites += 1;
            server.millWrites += 1;
            server.state = 'ACTIVE';
            if (server.loseResponse) return 'network';
            return {status: 201, data: {id: 701, millId: 801}};
        }
        if (key === 'POST /iam/sign-in') {
            if (!server.accountWrites || request.body.password !== password) {
                return {status: 401, data: {code: 'Iam.InvalidCredentials'}};
            }
            return {data: {userId: 701, token: 'fixture.registered-session',
                role: RoleType.ADMINISTRATOR, permissions: rolePermissions[RoleType.ADMINISTRATOR]}};
        }
        if (key === 'GET /iam/profile') {
            return {data: {id: 701, email: 'owner@example.test', fullName: 'Fixture owner',
                role: RoleType.ADMINISTRATOR, status: 'ACTIVE', permissions: rolePermissions[RoleType.ADMINISTRATOR]}};
        }
        if (key === 'GET /commercial/subscription') {
            if (server.revoked) return {status: 401, data: {code: 'INVALID_TOKEN'}};
            return {data: server.subscription};
        }
        throw new Error('Unexpected request in paid onboarding fixture: ' + key);
    });
    purchases = reload();
});

test('recovered paid registration leads to an IAM session and benefit-checked navigation', async () => {
    assert.deepEqual(purchases.saved(), recovery);
    await purchases.refresh(recovery.id);
    assert.deepEqual(await purchases.register(registration), {id: 701, millId: 801});
    assert.equal(entries.has(recoveryKey), false);
    assert.equal(useIamStore().currentSession, null, 'registration does not authenticate the visitor');
    assert.notEqual(await login(), null);
    assert.equal(await authenticationGuard(production), true);
    const quality = {path: '/quality', fullPath: '/quality', meta: production.meta};
    assert.equal((await authenticationGuard(quality)).name, 'access-denied');
    assert.equal(server.accountWrites, 1);
    assert.equal(server.millWrites, 1);
    const writes = http.calls.filter(call => call.path === '/iam/sign-up');
    assert.equal(writes.length, 1);
    assert.equal(writes[0].body.purchaseId, recovery.id);
    assert.equal(http.calls.some(call => call.path.includes(recovery.token)), false);
    assert.equal([...entries.values(), ...localEntries.values()].some(value => value.includes(password)), false);
});

test('a registration rejected before writing can resume after reload and grant only its plan access', async () => {
    await purchases.refresh(recovery.id);
    server.rejectRegistration = true;
    assert.equal(await purchases.register(registration), null);
    assert.equal(server.accountWrites, 0);
    assert.deepEqual(purchases.saved(), recovery);
    purchases = reload();
    server.rejectRegistration = false;
    await purchases.refresh(recovery.id);
    assert.notEqual(await purchases.register(registration), null);
    assert.notEqual(await login(), null);
    assert.equal(await authenticationGuard(production), true);
    assert.equal(http.calls.filter(call => call.path === '/iam/sign-up').length, 2);
    assert.equal(server.accountWrites, 1);
    assert.equal(server.millWrites, 1);
});

test('payment becoming pending on revalidation prevents registration and authenticated access', async () => {
    await purchases.refresh(recovery.id);
    server.state = 'PENDING_PAYMENT';
    assert.equal(await purchases.register(registration), null);
    assert.equal(purchases.error, 'purchase.paymentRequired');
    assert.equal(server.accountWrites, 0);
    assert.equal(server.millWrites, 0);
    assert.equal(http.calls.some(call => call.path === '/iam/sign-up'), false);
    assert.equal((await authenticationGuard(production)).name, 'iam-sign-in');
    assert.deepEqual(purchases.saved(), recovery);
});

test('a wrong private recovery key cannot create an identity or grant a plan', async () => {
    assert.equal(await purchases.refresh(recovery.id, 'wrong-fixture-key'), null);
    assert.equal(purchases.error, 'api-errors.forbidden');
    assert.equal(server.accountWrites, 0);
    assert.equal((await authenticationGuard(production)).name, 'iam-sign-in');
    assert.deepEqual(purchases.saved(), recovery);
    assert.equal(http.calls.some(call => call.path === '/commercial/subscription'), false);
});

test('a lost successful registration response does not cause another write when the server reports active', async () => {
    await purchases.refresh(recovery.id);
    server.loseResponse = true;
    assert.equal(await purchases.register(registration), null);
    assert.deepEqual(purchases.saved(), recovery);
    assert.equal(server.accountWrites, 1);
    purchases = reload();
    await purchases.refresh(recovery.id);
    assert.equal(purchases.purchase.state, 'ACTIVE');
    assert.equal(await purchases.register(registration), null);
    assert.equal(http.calls.filter(call => call.path === '/iam/sign-up').length, 1);
    assert.equal(server.accountWrites, 1);
    assert.equal(server.millWrites, 1);
    assert.notEqual(await login(), null);
    assert.equal(await authenticationGuard(production), true);
});

test('a suspended subscription after registration denies operations and keeps profile access', async () => {
    await purchases.refresh(recovery.id);
    await purchases.register(registration);
    await login();
    const session = useIamStore().currentSession;
    server.subscription = {state: 'SUSPENDED', features: []};
    assert.equal((await authenticationGuard(production)).name, 'access-denied');
    assert.equal(await authenticationGuard({path: '/profile', fullPath: '/profile', meta: {}}), true);
    assert.equal(useIamStore().currentSession, session);
});

test('invalid credentials after registration do not fabricate a session or load benefits', async () => {
    await purchases.refresh(recovery.id);
    await purchases.register(registration);
    assert.equal(await login('incorrect-fixture-password'), null);
    assert.equal(useIamStore().currentSession, null);
    assert.equal((await authenticationGuard(production)).name, 'iam-sign-in');
    assert.equal(http.calls.some(call => call.path === '/commercial/subscription'), false);
});

test('revocation after paid registration removes the session and cached benefits', async () => {
    await purchases.refresh(recovery.id);
    await purchases.register(registration);
    await login();
    assert.equal(await authenticationGuard(production), true);
    server.revoked = true;
    assert.equal((await authenticationGuard(production)).name, 'iam-sign-in');
    assert.equal(useIamStore().currentSession, null);
    assert.equal(useSubscriptionStore().access, null);
    assert.equal(tokenStorage.get(), null);
});
