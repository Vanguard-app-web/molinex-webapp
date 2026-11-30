import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityAssessmentAssembler as Assessment} from '../../src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js';
import {assessment} from '../support/quality-fixtures.js';

test("Assessment resources serialize timezone offsets as UTC", () => {
    const entity = Assessment.toEntityFromResource({...assessment, assessedAt: '2026-11-01T05:00:00-05:00'});
    assert.equal(Assessment.toResourceFromEntity(entity).assessedAt, assessment.assessedAt);
});
