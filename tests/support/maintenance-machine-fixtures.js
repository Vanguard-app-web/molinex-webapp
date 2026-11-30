import {Machine} from '../../src/asset-maintenance-management/domain/model/machine.entity.js';
import {MachineCode} from '../../src/asset-maintenance-management/domain/model/machine-code.js';
import {MachineName} from '../../src/asset-maintenance-management/domain/model/machine-name.js';
import {MachineModel} from '../../src/asset-maintenance-management/domain/model/machine-model.js';
import {StatusChangeDateTime} from '../../src/asset-maintenance-management/domain/model/status-change-date-time.js';
export const machineProps = (overrides = {}) => ({
  code: new MachineCode('MOL-17'), name: new MachineName('Rice husker'),
  model: new MachineModel('Fixture HR-10'), status: 'OPERATIONAL',
  statusChangedAt: new StatusChangeDateTime('2026-01-05T08:00:00-05:00'), ...overrides,
});
export const machineDraft = overrides => Machine.register(machineProps(overrides));
