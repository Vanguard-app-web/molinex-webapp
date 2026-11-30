import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityAssessmentAssembler as Assessment} from '../../src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js';
import {assessment, date} from '../support/quality-fixtures.js';

test("An invalid resource date is rejected during assessment collection conversion", () => {
    const invalid = {...assessment, id: 'invalid-date', assessedAt: 'bad-date'};
    assert.throws(() => Assessment.toEntitiesFromResponse({data: [assessment, invalid]}), /valid date/);
});
