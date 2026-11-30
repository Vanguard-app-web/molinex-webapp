import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia, setActivePinia} from 'pinia';
import {installFakeHttp, installStorage} from './support/fake-http.js';
import {AuthenticatedSession} from '../src/iam/domain/model/authenticated-session.js';
import {AccessToken} from '../src/iam/domain/model/access-token.js';
import {UserId} from '../src/iam/domain/model/user-id.js';
import {Role} from '../src/iam/domain/model/role.js';
import {RoleType} from '../src/iam/domain/model/role-type.js';
import {Permission} from '../src/iam/domain/model/permission.js';
import {featureForPath} from '../src/commercial-engagement/domain/model/subscription-access.js';

const http = installFakeHttp();
const {authenticationGuard} = await import('../src/iam/infrastructure/authentication.guard.js');
const {default: useIamStore} = await import('../src/iam/application/iam.store.js');
const {useSubscriptionStore} = await import('../src/commercial-engagement/application/subscription.store.js');
const {tokenStorage} = await import('../src/iam/infrastructure/token-storage.js');

const active = {state: 'ACTIVE', planCode: 'BASIC', features: ['PRODUCTION']};
const production = {
    name: 'production-overview', path: '/production', fullPath: '/production?view=recent',
    meta: {permission: Permission.VIEW_OPERATIONAL_INFORMATION},
};
let iam;
let subscription;

function signIn(role = RoleType.ADMINISTRATOR, userId = 'owner-1', token = 'fixture.signed-session') {
    const session = new AuthenticatedSession({
        userId: new UserId(userId), token: new AccessToken(token), role: Role.of(role),
    });
    tokenStorage.save(session.token);
    iam.currentSession = session;
    return session;
}

beforeEach(() => {
    installStorage();
    tokenStorage.clear();
    http.reset();
    http.use(() => ({data: active}));
    setActivePinia(createPinia());
    iam = useIamStore();
    subscription = useSubscriptionStore();
});

for (const role of Object.values(RoleType)) {
    test(`the ${role} session can read production only after its benefit is confirmed`, async () => {
        signIn(role);
        assert.equal(await authenticationGuard(production), true);
        assert.equal(http.calls.length, 1);
        assert.equal(http.calls[0].path, '/commercial/subscription');
        assert.equal(http.calls[0].authorization, 'Bearer fixture.signed-session');
    });
}

test('a visitor is sent to sign-in with the requested destination and no subscription lookup', async () => {
    assert.deepEqual(await authenticationGuard(production), {
        name: 'iam-sign-in', query: {redirect: production.fullPath},
    });
    assert.equal(http.calls.length, 0);
});

test('public routes remain available and do not load a subscription', async () => {
    for (const signedIn of [false, true]) {
        if (signedIn) signIn();
        for (const path of ['/plans', '/purchase', '/purchase/return', '/reports']) {
            assert.equal(await authenticationGuard({path, fullPath: path, meta: {public: true}}), true);
        }
    }
    assert.equal(http.calls.length, 0);
});

test('profile access does not require an operational subscription', async () => {
    signIn();
    assert.equal(await authenticationGuard({path: '/profile', fullPath: '/profile', meta: {}}), true);
    assert.equal(http.calls.length, 0);
});

test('role denial happens before a subscription request', async () => {
    signIn(RoleType.PRODUCTION_OPERATOR);
    const route = {path: '/assets/machinery/new', fullPath: '/assets/machinery/new',
        meta: {permission: Permission.MANAGE_MAINTENANCE}};
    assert.deepEqual(await authenticationGuard(route), {name: 'access-denied', query: {from: route.fullPath}});
    assert.equal(http.calls.length, 0);
});

for (const data of [
    {state: 'INACTIVE', features: []},
    {state: 'SUSPENDED', features: ['PRODUCTION']},
    {state: 'ACTIVE', planCode: 'BASIC', features: []},
    {state: 'ACTIVE', planCode: 'BASIC'},
    null,
]) {
    test(`unavailable or missing production benefits deny direct navigation for ${JSON.stringify(data)}`, async () => {
        const session = signIn();
        http.use(() => ({data}));
        assert.deepEqual(await authenticationGuard(production), {
            name: 'access-denied', query: {from: production.fullPath, plan: 'required'},
        });
        assert.equal(iam.currentSession, session);
    });
}

test('navigation waits for a pending subscription response before granting access', async () => {
    signIn();
    let answer;
    http.use(() => new Promise(resolve => { answer = resolve; }));
    let completed = false;
    const navigation = authenticationGuard(production).then(result => { completed = true; return result; });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(subscription.busy, true);
    assert.equal(completed, false);
    answer({data: active});
    assert.equal(await navigation, true);
});

test('a failed subscription lookup denies access and the next navigation can retry', async () => {
    signIn();
    http.use(() => 'network');
    assert.equal((await authenticationGuard(production)).name, 'access-denied');
    assert.equal(subscription.loaded, false);
    http.use(() => ({data: active}));
    assert.equal(await authenticationGuard(production), true);
    assert.equal(http.calls.length, 2);
});

test('a rejected token during subscription loading ends the session and clears cached access', async () => {
    signIn();
    await subscription.load('owner-1');
    http.use(() => ({status: 401, data: {code: 'INVALID_TOKEN'}}));
    assert.deepEqual(await authenticationGuard(production), {
        name: 'iam-sign-in', query: {redirect: production.fullPath},
    });
    assert.equal(iam.currentSession, null);
    assert.equal(tokenStorage.get(), null);
    assert.equal(subscription.access, null);
});

test('a subscription 403 denies navigation while keeping the authenticated session', async () => {
    const session = signIn();
    http.use(() => ({status: 403, data: {code: 'FORBIDDEN'}}));
    assert.equal((await authenticationGuard(production)).name, 'access-denied');
    assert.equal(iam.currentSession, session);
    assert.notEqual(tokenStorage.get(), null);
});

test('a plan change is checked again even while the previous response is cached', async () => {
    signIn();
    assert.equal(await authenticationGuard(production), true);
    http.use(() => ({data: {state: 'INACTIVE', features: []}}));
    assert.equal((await authenticationGuard(production)).name, 'access-denied');
    assert.equal(http.calls.length, 2);
});

test('a replacement session cannot inherit authorization from a pending response', async () => {
    signIn();
    let answer;
    http.use(() => new Promise(resolve => { answer = resolve; }));
    const navigation = authenticationGuard(production);
    await new Promise(resolve => setImmediate(resolve));
    signIn(RoleType.PRODUCTION_OPERATOR, 'owner-2', 'fixture.replacement');
    answer({data: active});
    assert.equal((await navigation).name, 'access-denied');
});

test('sign-out during loading prevents navigation and discards the subscription', async () => {
    signIn();
    let answer;
    http.use(() => new Promise(resolve => { answer = resolve; }));
    const navigation = authenticationGuard(production);
    await new Promise(resolve => setImmediate(resolve));
    iam.currentSession = null;
    tokenStorage.clear();
    answer({data: active});
    assert.equal((await navigation).name, 'iam-sign-in');
    assert.equal(subscription.access, null);
});

test('module benefits match case-insensitive and encoded router paths without prefix collisions', () => {
    assert.equal(featureForPath('/Production/records'), 'PRODUCTION');
    assert.equal(featureForPath('/%71uality/waste'), 'QUALITY');
    assert.equal(featureForPath('/ASSETS/machinery'), 'ASSETS');
    assert.equal(featureForPath('/operational'), 'OPERATIONAL');
    assert.equal(featureForPath('/reports?start=2026-11-01'), 'REPORTS');
    assert.equal(featureForPath('/production-extra'), null);
    assert.equal(featureForPath('/%ZZ'), null);
});

test('all operational module paths enforce the corresponding benefit', async () => {
    signIn();
    for (const path of ['/quality', '/assets/machinery', '/operational', '/reports', '/Production/records', '/%70roduction']) {
        http.use(() => ({data: {state: 'ACTIVE', planCode: 'BASIC', features: []}}));
        assert.equal((await authenticationGuard({...production, path, fullPath: path})).name, 'access-denied');
        http.use(() => ({data: {state: 'ACTIVE', planCode: 'ENTERPRISE', features: [featureForPath(path)]}}));
        assert.equal(await authenticationGuard({...production, path, fullPath: path}), true);
    }
});

test('guest-only destinations preserve the safe redirect and root role destinations', async () => {
    const login = {path: '/sign-in', fullPath: '/sign-in', meta: {guestOnly: true}, query: {redirect: '/production'}};
    assert.equal(await authenticationGuard(login), true);
    signIn();
    assert.equal(await authenticationGuard(login), '/production');
    assert.deepEqual(await authenticationGuard({name: 'home', path: '/', fullPath: '/', meta: {public: true}}),
        {name: 'production-overview'});
    assert.equal(http.calls.length, 0);
});
