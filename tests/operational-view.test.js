import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createSSRApp} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {createPinia} from 'pinia';
import {createI18n} from 'vue-i18n';

let server, view, useStore;
before(async () => {
    server = await createServer({server: {middlewareMode: true}, appType: 'custom'});
    view = (await server.ssrLoadModule('/src/operational-intelligence/presentation/operational-overview.vue')).default;
    useStore = (await server.ssrLoadModule('/src/operational-intelligence/application/operational.store.js')).useOperationalStore;
});
after(async () => { await server?.close(); });

async function render(state = {}) {
    const pinia = createPinia();
    const store = useStore(pinia);
    Object.assign(store, state);
    const app = createSSRApp(view);
    app.use(pinia);
    app.use(createI18n({legacy: false, locale: 'en-US', missingWarn: false, fallbackWarn: false, messages: {'en-US': {}}}));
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
