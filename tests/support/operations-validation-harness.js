import {createServer} from 'vite';
import {createPinia} from 'pinia';
import {installFakeHttp, installStorage} from './fake-http.js';

export const reading = (overrides = {}) => ({
    id: 11, machineId: 7, metric: 'TEMPERATURE', unit: 'CELSIUS', value: 45,
    recordedAt: '2026-11-30T06:00:00Z', anomalous: false, ...overrides,
});
export const alert = (overrides = {}) => ({
    id: 21, readingId: 11, machineId: 7, status: 'OPEN',
    notificationStatus: 'PENDING', message: 'Fixture alert', ...overrides,
});
export const machine = (overrides = {}) => ({id: 7, name: 'Fixture machine', ...overrides});

export function monitoringSnapshot({path}) {
    if (path === '/operational-readings') return {data: [reading()]};
    if (path === '/operational-alerts') return {data: [alert()]};
    if (path === '/machines') return {data: [machine()]};
    throw new Error('Unexpected monitoring request: ' + path);
}

/** Load production modules through Vite while every Axios request stays in memory. */
export async function createOperationsHarness() {
    const http = installFakeHttp();
    installStorage();
    const vite = await createServer({
        configFile: false, appType: 'custom',
        server: {middlewareMode: true, hmr: false, ws: false, watch: {ignored: ['**/*']}},
        define: {'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://api.test/api/v1')},
    });
    try {
        const {OperationalApi} = await vite.ssrLoadModule('/src/operational-intelligence/infrastructure/operational-api.js');
        const {useOperationalStore} = await vite.ssrLoadModule('/src/operational-intelligence/application/operational.store.js');
        const {tokenStorage} = await vite.ssrLoadModule('/src/iam/infrastructure/token-storage.js');
        return {
            http,
            api: new OperationalApi(),
            reset() {
                http.reset();
                http.use(monitoringSnapshot);
                tokenStorage.clear();
                return useOperationalStore(createPinia());
            },
            close: () => vite.close(),
        };
    } catch (error) {
        await vite.close();
        throw error;
    }
}
