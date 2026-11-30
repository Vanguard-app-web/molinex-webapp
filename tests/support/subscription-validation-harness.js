import {createServer} from 'vite';
import {createPinia} from 'pinia';
import {installFakeHttp, installStorage} from './fake-http.js';

export const activeAccess = (overrides = {}) => ({
    state: 'ACTIVE', planCode: 'BASIC', features: ['PRODUCTION'], ...overrides,
});

/** Isolated Pinia state and Vite modules with an in-memory entitlement transport. */
export async function createSubscriptionHarness() {
    const http = installFakeHttp();
    installStorage();
    const vite = await createServer({
        configFile: false, appType: 'custom',
        server: {middlewareMode: true, hmr: false, ws: false, watch: {ignored: ['**/*']}},
        define: {'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://api.test/api/v1')},
    });
    try {
        const {useSubscriptionStore} = await vite.ssrLoadModule('/src/commercial-engagement/application/subscription.store.js');
        const rules = await vite.ssrLoadModule('/src/commercial-engagement/domain/model/subscription-access.js');
        const {tokenStorage} = await vite.ssrLoadModule('/src/iam/infrastructure/token-storage.js');
        return {
            http,
            rules,
            reset() {
                http.reset();
                http.use(() => ({data: activeAccess()}));
                tokenStorage.clear();
                return useSubscriptionStore(createPinia());
            },
            close: () => vite.close(),
        };
    } catch (error) {
        await vite.close();
        throw error;
    }
}
