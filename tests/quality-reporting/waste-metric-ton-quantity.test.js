import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WasteRecordAssembler as Waste} from '../../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {waste} from '../support/quality-fixtures.js';

test("Metric-ton quantities calculate a percentage against a kilogram base", () => {
    const entity = Waste.toEntityFromResource({
        ...waste, quantityValue: 0.125, quantityUnit: 'METRIC_TON', baseWeightValue: 500, baseWeightUnit: 'KILOGRAM',
    });
    assert.equal(entity.percentage.value, 25);
    assert.equal(Waste.toResourceFromEntity(entity).quantityUnit, 'METRIC_TON');
});
