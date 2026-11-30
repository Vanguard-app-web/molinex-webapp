import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityIndicator} from '../../src/quality-yield-control/domain/model/quality-indicator.js';
import {QualityAssessmentAssembler as Assessment} from '../../src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js';
import {assessment} from '../support/quality-fixtures.js';

test("A measured zero is distinct from an unmeasured indicator", () => {
    const entity = Assessment.toEntityFromResource({
        ...assessment, measurements: [{...assessment.measurements[0], value: 0}],
    });
    assert.equal(entity.measurementValue(QualityIndicator.WHOLE_GRAIN_PERCENTAGE), 0);
    assert.equal(entity.measurementValue(QualityIndicator.YIELD_PERCENTAGE), null);
});
