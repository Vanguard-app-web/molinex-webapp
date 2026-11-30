import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProductionReferenceAssembler as Production} from '../../src/quality-yield-control/infrastructure/assemblers/production-reference.assembler.js';
import {process, batch} from '../support/quality-fixtures.js';

test("Production references also accept raw record arrays and enveloped batch lists", () => {
    const [record] = Production.toRecordModelsFromResponse({data: [process]});
    const [lot] = Production.toBatchModelsFromResponse({data: {productionBatches: [batch]}});
    assert.equal(record.batchId, lot.id);
    assert.equal(lot.code, batch.code);
    assert.deepEqual(Production.toBatchModelsFromResponse({data: {productionBatches: []}}), []);
});
