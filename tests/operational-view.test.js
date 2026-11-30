import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {createPinia} from 'pinia';
import {createI18n} from 'vue-i18n';
import {readFileSync} from 'node:fs';

let server, view, useStore, useIam, Role;
before(async () => {
    server = await createServer({server: {middlewareMode: true}, appType: 'custom'});
    view = (await server.ssrLoadModule('/src/operational-intelligence/presentation/operational-overview.vue')).default;
    useStore = (await server.ssrLoadModule('/src/operational-intelligence/application/operational.store.js')).useOperationalStore;
    useIam = (await server.ssrLoadModule('/src/iam/application/iam.store.js')).default;
    Role = (await server.ssrLoadModule('/src/iam/domain/model/role.js')).Role;
});
after(async () => { await server?.close(); });

async function render(state = {}, role = null, locale = 'en-US', messages = {}) {
    const pinia = createPinia();
    const store = useStore(pinia);
    Object.assign(store, state);
    if (role) useIam(pinia).currentSession = {allows: permission => Role.of(role).allows(permission)};
    const app = createSSRApp(view);
    app.use(pinia);
    app.use(createI18n({legacy: false, locale, missingWarn: false, fallbackWarn: false, messages: {[locale]: messages}}));
    return renderToString(app);
}

test('monitoring renders server anomaly flags rather than calculating them from values', async () => {
    const base = {machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', recordedAt: '2026-11-30T06:00:00Z', minimum: 20, maximum: 60};
    const html = await render({loaded: true, machines: [{id: 7, name: 'Test mill machine'}], readings: [
        {...base, id: 1, value: 999, anomalous: false}, {...base, id: 2, value: 40, anomalous: true},
    ]});
    assert.match(html, /Test mill machine/);
    assert.match(html, /operational\.normal/);
    assert.match(html, /class="anomalous"/);
    assert.match(html, /operational\.anomaly/);
    assert.match(html, /operational\.illustrative/);
    assert.match(html, /20 – 60/);
});
test('monitoring distinguishes loading empty collections and API errors', async () => {
    assert.match(await render({loading: true}), /role="status"/);
    const empty = await render({loaded: true});
    assert.match(empty, /operational\.noReadings/);
    assert.match(empty, /operational\.noAlerts/);
    assert.match(await render({error: 'Monitoring unavailable'}), /role="alert"[^>]*>Monitoring unavailable/);
});
test('alert display preserves the notification state independently of acknowledgement', async () => {
    const html = await render({loaded: true, alerts: [{id: 1, machineId: 7, message: 'Demo alert', status: 'ACKNOWLEDGED', notificationStatus: 'PENDING'}]});
    assert.match(html, /ACKNOWLEDGED/);
    assert.match(html, /PENDING/);
    assert.doesNotMatch(html, /DELIVERED/);
});
test('administrator and technician can record readings and acknowledge open alerts', async () => {
    for (const role of ['ADMINISTRATOR', 'MAINTENANCE_TECHNICIAN']) {
        const html = await render({loaded: true, machines: [{id: 7, name: 'Test machine'}], alerts: [{id: 1, status: 'OPEN', notificationStatus: 'PENDING'}]}, role);
        assert.match(html, /<form/);
        assert.match(html, /operational\.record/);
        assert.match(html, /operational\.acknowledge/);
    }
});
test('operator and unauthenticated view cannot render write controls', async () => {
    for (const role of ['PRODUCTION_OPERATOR', null]) {
        const html = await render({loaded: true, alerts: [{id: 1, status: 'OPEN'}]}, role);
        assert.doesNotMatch(html, /<form/);
        assert.doesNotMatch(html, /operational\.acknowledge/);
        assert.match(html, /operational\.readOnly/);
    }
});
test('acknowledged alerts offer no further confirmation and busy forms disable submission', async () => {
    const html = await render({loading: true, machines: [{id: 7, name: 'Test machine'}], alerts: [{id: 1, status: 'ACKNOWLEDGED', notificationStatus: 'PENDING'}]}, 'ADMINISTRATOR');
    assert.doesNotMatch(html, /operational\.acknowledge/);
    assert.match(html, /type="submit" disabled/);
    assert.match(html, /PENDING/);
});
test('monitoring renders real English and Spanish messages including delivery and metric labels', async () => {
    for (const [file, locale, title, anomaly, delivery, metric] of [
        ['en', 'en-US', 'Monitoring and alerts', 'Out of range', 'Pending delivery', 'Temperature'],
        ['es', 'es-419', 'Monitoreo y alertas', 'Fuera de rango', 'Entrega pendiente', 'Temperatura'],
    ]) {
        const messages = JSON.parse(readFileSync(new URL(`../src/locales/${file}.json`, import.meta.url), 'utf8'));
        const html = await render({loaded: true, machines: [{id: 7, name: 'Test machine'}],
            readings: [{id: 1, machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', value: 90, anomalous: true, recordedAt: '2026-11-30T06:00:00Z', minimum: 20, maximum: 60}],
            alerts: [{id: 1, status: 'OPEN', notificationStatus: 'PENDING'}]}, 'ADMINISTRATOR', locale, messages);
        for (const label of [title, anomaly, delivery, metric]) assert.ok(html.includes(label), label);
        assert.doesNotMatch(html, /operational\./);
    }
});
test('both languages cover dynamic metrics units alert statuses notifications and validation messages', () => {
    for (const file of ['en', 'es']) {
        const messages = JSON.parse(readFileSync(new URL(`../src/locales/${file}.json`, import.meta.url), 'utf8')).operational;
        for (const [group, values] of Object.entries({metrics: ['TEMPERATURE', 'VIBRATION', 'CURRENT'], units: ['CELSIUS', 'MM_PER_SECOND', 'AMPERE'], statuses: ['OPEN', 'ACKNOWLEDGED'], notifications: ['PENDING', 'DELIVERED', 'FAILED']})) {
            for (const value of values) assert.equal(typeof messages[group][value], 'string', `${file}: ${group}.${value}`);
        }
        for (const key of ['invalidReading', 'recorded', 'acknowledgedNotice']) assert.equal(typeof messages[key], 'string', `${file}: ${key}`);
    }
});
