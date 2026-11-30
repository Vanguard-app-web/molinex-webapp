import {MachineId} from '../../src/asset-maintenance-management/domain/model/machine-id.js';
import {MaintenanceDateTime} from '../../src/asset-maintenance-management/domain/model/maintenance-date-time.js';
import {MaintenanceDescription} from '../../src/asset-maintenance-management/domain/model/maintenance-description.js';
import {TechnicianReference} from '../../src/asset-maintenance-management/domain/model/technician-reference.js';
import {CorrectiveMaintenanceDetails} from '../../src/asset-maintenance-management/domain/model/corrective-maintenance-details.js';
export const correctiveDetails = (overrides = {}) => new CorrectiveMaintenanceDetails({
  failure: 'Motor stopped', cause: 'Worn bearing', actionTaken: 'Replace bearing', downtimeMinutes: 45, ...overrides,
});
export const recordProps = (overrides = {}) => ({
  machineId: new MachineId('17'), performedAt: new MaintenanceDateTime('2026-01-05T09:30:00-05:00'),
  description: new MaintenanceDescription('Clean and lubricate'),
  responsible: new TechnicianReference('Fixture Technician'), ...overrides,
});
