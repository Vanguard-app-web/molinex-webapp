import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WasteRecordAssembler as Waste} from '../../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {waste} from '../support/quality-fixtures.js';

test("Incomplete weight-base resources serialize with a null base and percentage", () => {
    for (const overrides of [{baseWeightValue: null}, {baseWeightUnit: undefined}]) {
        const payload = Waste.toResourceFromEntity(Waste.toEntityFromResource({...waste, ...overrides}));
        assert.deepEqual([payload.baseWeightValue, payload.baseWeightUnit, payload.percentage], [null, null, null]);
        assert.equal(payload.quantityValue, waste.quantityValue);
    }
});
