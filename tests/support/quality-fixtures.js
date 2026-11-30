export const date = '2026-11-01T10:00:00.000Z';

export const assessment = {
    id: 'assessment-1',
    productionRecordId: 'process-1',
    measurements: [{indicator: 'WHOLE_GRAIN_PERCENTAGE', value: 50, expectedMinimum: 0, expectedMaximum: 100}],
    assessedAt: date,
};

export const waste = {
    id: 'waste-1',
    productionRecordId: 'process-1',
    quantityValue: 25,
    quantityUnit: 'KILOGRAM',
    baseWeightValue: 1,
    baseWeightUnit: 'METRIC_TON',
    percentage: 2.5,
    recordedAt: date,
};

export const process = {
    id: 'process-1', batchId: 'batch-1', processName: 'Sorting',
    processedWeight: 1, unit: 'METRIC_TON', startedAt: date,
};

export const batch = {id: 'batch-1', code: 'LOT-001'};
