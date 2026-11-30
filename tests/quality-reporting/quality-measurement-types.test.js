import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityIndicator} from '../../src/quality-yield-control/domain/model/quality-indicator.js';
import {Percentage} from '../../src/quality-yield-control/domain/model/percentage.js';
import {QualityRange} from '../../src/quality-yield-control/domain/model/quality-range.js';
import {QualityMeasurement} from '../../src/quality-yield-control/domain/model/quality-measurement.js';

test("QualityMeasurement rejects primitive percentages and missing ranges", () => {
    const indicator = QualityIndicator.YIELD_PERCENTAGE;
    assert.throws(() => new QualityMeasurement(indicator, 50, QualityRange.fullScale()), /percentage value/);
    assert.throws(() => new QualityMeasurement(indicator, new Percentage(50), null), /expected range/);
});
