import {createServer} from 'vite';
import {createPinia} from 'pinia';
import {installFakeHttp, installStorage} from './fake-http.js';
import {machineResource, preventiveResource, correctiveResource} from './maintenance-resources.js';

/** Real source modules, Vite env transformation and an Axios adapter that never uses the network. */
export async function createMaintenanceHarness() {
  const http = installFakeHttp();
  installStorage();
  const vite = await createServer({
    configFile: false, appType: 'custom', server: {middlewareMode: true, hmr: false},
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://api.test/api/v1'),
      'import.meta.env.VITE_MACHINES_ENDPOINT_PATH': JSON.stringify('/machines'),
      'import.meta.env.VITE_MAINTENANCE_RECORDS_ENDPOINT_PATH': JSON.stringify('/maintenance-records'),
    },
  });
  try {
    const base = '/src/asset-maintenance-management';
    const {default: useStore} = await vite.ssrLoadModule(base + '/application/maintenance.store.js');
    const {Machine} = await vite.ssrLoadModule(base + '/domain/model/machine.entity.js');
    const {MaintenanceRecord} = await vite.ssrLoadModule(base + '/domain/model/maintenance-record.entity.js');
    const {MachineAssembler} = await vite.ssrLoadModule(base + '/infrastructure/assemblers/machine.assembler.js');
    const {MaintenanceRecordAssembler} = await vite.ssrLoadModule(base + '/infrastructure/assemblers/maintenance-record.assembler.js');
    return {
      http,
      reset() { http.reset(); http.use(async () => ({data: []})); return useStore(createPinia()); },
      machine(overrides = {}) { return Machine.register(MachineAssembler.toEntityFromResource(machineResource(overrides))); },
      record(overrides = {}, corrective = false) {
        const entity = MaintenanceRecordAssembler.toEntityFromResource((corrective ? correctiveResource : preventiveResource)(overrides));
        return corrective ? MaintenanceRecord.recordCorrective(entity) : MaintenanceRecord.recordPreventive(entity);
      },
      close: () => vite.close(),
    };
  } catch (error) { await vite.close(); throw error; }
}
