import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityAssessment} from '../../src/quality-yield-control/domain/model/quality-assessment.entity.js';
import {QualityAssessmentAssembler as Assessment} from '../../src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js';
import {assessment} from '../support/quality-fixtures.js';

test("Assessment measurement arrays cannot be changed through their input or getter", () => {
    const original = Assessment.toEntityFromResource(assessment);
    const measurements = [...original.measurements];
    const entity = QualityAssessment.record({
        productionRecordId: original.productionRecordId, assessedAt: original.assessedAt, measurements,
    });
    measurements.length = 0;
    assert.throws(() => entity.measurements.pop(), TypeError);
    assert.equal(entity.measurements.length, 1);
});
