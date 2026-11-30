import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WasteRecordAssembler as Waste} from '../../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {waste} from '../support/quality-fixtures.js';

test("Positive waste can legitimately round to zero percent", () => {
    const entity = Waste.toEntityFromResource({...waste, quantityValue: 0.001});
    assert.equal(entity.quantity.value, 0.001);
    assert.equal(entity.percentage.value, 0);
    assert.equal(Waste.toResourceFromEntity(entity).percentage, 0);
});
