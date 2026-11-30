import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Weight} from '../src/shared/domain/model/weight.js';
import {MeasurementUnit} from '../src/shared/domain/model/measurement-unit.js';
import {WasteRecord} from '../src/quality-yield-control/domain/model/waste-record.entity.js';
import {ProductionRecordId} from '../src/quality-yield-control/domain/model/production-record-id.js';

const kg = value => new Weight(value, MeasurementUnit.KILOGRAM);
const tons = value => new Weight(value, MeasurementUnit.METRIC_TON);
const recordedAt = '2026-11-01T10:00:00.000Z';
const record = (overrides = {}) => WasteRecord.record({
    productionRecordId: new ProductionRecordId('process-1'),
    quantity: kg(25),
    baseWeight: kg(100),
    recordedAt: new Date(recordedAt),
    ...overrides,
});

test('waste requires positive quantity and positive processed weight when supplied', () => {
    assert.throws(() => record({quantity: kg(0)}), /quantity must be greater/);
    assert.throws(() => record({baseWeight: kg(0)}), /base must be greater/);
    assert.equal(record().percentage.value, 25);
});

test('waste compares compatible units and accepts equality with processed weight', () => {
    assert.throws(() => record({quantity: kg(1001), baseWeight: tons(1)}), /cannot exceed/);
    assert.throws(() => record({quantity: tons(1.01), baseWeight: kg(1000)}), /cannot exceed/);
    assert.equal(record({quantity: kg(1000), baseWeight: tons(1)}).percentage.value, 100);
});

test('waste without a processed weight has no percentage', () => {
    const sample = record({baseWeight: null});
    assert.equal(sample.baseWeight, null);
    assert.equal(sample.percentage, null);
    assert.equal(sample.quantity.value, 25);
});

test('fractional waste percentages round to two decimal places across units', () => {
    assert.equal(record({quantity: kg(1.234), baseWeight: tons(0.003)}).percentage.value, 41.13);
    assert.equal(record({quantity: kg(2), baseWeight: kg(3)}).percentage.value, 66.67);
});

test('waste copies dates on input and output and keeps the process identity', () => {
    const date = new Date(recordedAt);
    const sample = record({recordedAt: date});
    date.setUTCFullYear(2000);
    sample.recordedAt.setUTCFullYear(2001);
    assert.equal(sample.recordedAt.toISOString(), recordedAt);
    assert.equal(sample.productionRecordId.value, 'process-1');
    assert.throws(() => record({recordedAt: new Date(NaN)}), /valid date/);
    assert.throws(() => record({productionRecordId: null}), /requires its production record/);
});
