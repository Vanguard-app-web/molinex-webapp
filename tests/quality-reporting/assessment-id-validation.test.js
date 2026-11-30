import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityAssessmentAssembler as Assessment} from '../../src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js';
import {assessment} from '../support/quality-fixtures.js';

test("Assessment resources require assigned IDs when read from the API", () => {
    for (const id of [undefined, null, '', '   ']) {
        assert.throws(() => Assessment.toEntityFromResource({...assessment, id}), /AssessmentId requires a value/);
    }
});
