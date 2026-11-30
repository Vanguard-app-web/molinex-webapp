import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WasteRecord} from '../../src/quality-yield-control/domain/model/waste-record.entity.js';
import {WasteRecordAssembler as Waste} from '../../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {waste} from '../support/quality-fixtures.js';

test("Waste requires Weight objects for its quantity and optional base", () => {
    const entity = Waste.toEntityFromResource(waste);
    assert.throws(() => WasteRecord.record({
        productionRecordId: entity.productionRecordId, recordedAt: entity.recordedAt, quantity: 25,
    }), /quantity must be greater/);
    assert.throws(() => WasteRecord.record({
        productionRecordId: entity.productionRecordId, recordedAt: entity.recordedAt,
        quantity: entity.quantity, baseWeight: 1000,
    }), /base must be greater/);
});
