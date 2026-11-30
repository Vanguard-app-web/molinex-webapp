import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WasteRecordAssembler as Waste} from '../../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {waste} from '../support/quality-fixtures.js';

test("Waste resources normalize production record IDs and reject blanks", () => {
    const entity = Waste.toEntityFromResource({...waste, productionRecordId: '  process-2  '});
    assert.equal(Waste.toResourceFromEntity(entity).productionRecordId, 'process-2');
    assert.throws(() => Waste.toEntityFromResource({...waste, productionRecordId: '  '}), /ProductionRecordId requires/);
});
