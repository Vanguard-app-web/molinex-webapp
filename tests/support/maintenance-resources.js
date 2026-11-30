export const machineResource = (overrides = {}) => ({
  id: '17', code: 'MOL-17', name: 'Rice husker', model: 'Fixture HR-10',
  status: 'OPERATIONAL', statusChangedAt: '2026-01-05T13:00:00.000Z', ...overrides,
});
export const preventiveResource = (overrides = {}) => ({
  id: 'rec-17', machineId: '17', type: 'PREVENTIVE', performedAt: '2026-01-05T14:30:00.000Z',
  description: 'Clean and lubricate', technicianId: null, technicianName: 'Fixture Technician',
  anomalyId: null, failure: null, cause: null, actionTaken: null, downtimeMinutes: null, ...overrides,
});
export const correctiveResource = (overrides = {}) => preventiveResource({
  id: 'rec-18', type: 'CORRECTIVE', description: 'Replace bearing', failure: 'Motor stopped',
  cause: 'Worn bearing', actionTaken: 'Replace bearing', downtimeMinutes: 0, anomalyId: 'ANM-17', ...overrides,
});
