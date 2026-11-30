import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WasteRecordAssembler as Waste} from '../../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {waste, date} from '../support/quality-fixtures.js';

test("Waste timestamps with a timezone offset round-trip as the same UTC instant", () => {
    const entity = Waste.toEntityFromResource({...waste, recordedAt: '2026-11-01T05:00:00-05:00'});
    assert.equal(Waste.toResourceFromEntity(entity).recordedAt, date);
});
