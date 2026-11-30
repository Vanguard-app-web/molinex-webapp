import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Percentage} from '../src/quality-yield-control/domain/model/percentage.js';
import {QualityRange} from '../src/quality-yield-control/domain/model/quality-range.js';
import {QualityMeasurement} from '../src/quality-yield-control/domain/model/quality-measurement.js';
import {QualityAssessment} from '../src/quality-yield-control/domain/model/quality-assessment.entity.js';
import {AssessmentDateTime} from '../src/quality-yield-control/domain/model/assessment-date-time.js';
import {ProductionRecordId} from '../src/quality-yield-control/domain/model/production-record-id.js';
import {QualityIndicator} from '../src/quality-yield-control/domain/model/quality-indicator.js';

const {WHOLE_GRAIN_PERCENTAGE: whole, BROKEN_GRAIN_PERCENTAGE: broken} = QualityIndicator;
const measurement = (indicator, value, range = QualityRange.fullScale()) =>
    new QualityMeasurement(indicator, new Percentage(value), range);
const assessment = (measurements, overrides = {}) => QualityAssessment.record({
    productionRecordId: new ProductionRecordId('process-1'),
    assessedAt: new AssessmentDateTime('2026-11-01T10:00:00Z'),
    measurements,
    ...overrides,
});

test('percentages accept both endpoints and reject non-finite or nonnumeric input', () => {
    for (const value of [0, 42.5, 100]) assert.equal(new Percentage(value).value, value);
    for (const value of [-0.1, 100.1, NaN, Infinity, -Infinity, '50', null]) {
        assert.throws(() => new Percentage(value), /between/);
    }
});

test('quality ranges reject reversed limits and accept measurements on both bounds', () => {
    const low = new Percentage(20);
    const high = new Percentage(60);
    assert.throws(() => new QualityRange(high, low), /must not exceed/);
    const range = new QualityRange(low, high);
    assert.equal(measurement(whole, 20, range).isOutsideExpectedRange(), false);
    assert.equal(measurement(whole, 60, range).isOutsideExpectedRange(), false);
});

test('unsupported indicators and measurements outside the expected range are rejected', () => {
    assert.throws(() => measurement('MOISTURE', 40), /Unsupported/);
    const range = new QualityRange(new Percentage(20), new Percentage(60));
    for (const value of [19, 61]) {
        const sample = measurement(whole, value, range);
        assert.equal(sample.isOutsideExpectedRange(), true);
        assert.throws(() => assessment([sample]), /within their expected range/);
    }
});

test('assessments reject duplicate indicators and composition above 100 percent', () => {
    assert.throws(() => assessment([measurement(whole, 50), measurement(whole, 40)]), /only once/);
    assert.throws(() => assessment([measurement(whole, 70), measurement(broken, 31)]), /cannot exceed/);
    assert.equal(assessment([measurement(whole, 70), measurement(broken, 30)]).measurements.length, 2);
});

test('assessments require a date, a production reference and at least one measurement', () => {
    assert.throws(() => new AssessmentDateTime('invalid'), /valid date/);
    assert.throws(() => assessment([measurement(whole, 50)], {assessedAt: null}), /assessment date/);
    assert.throws(() => assessment([measurement(whole, 50)], {productionRecordId: 'process-1'}), /production record/);
    assert.throws(() => assessment([]), /at least one/);
    assert.equal(assessment([measurement(whole, 50)]).productionRecordId.value, 'process-1');
});
