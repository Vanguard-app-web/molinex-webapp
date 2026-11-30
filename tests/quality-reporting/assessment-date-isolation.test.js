import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AssessmentDateTime} from '../../src/quality-yield-control/domain/model/assessment-date-time.js';

test("Assessment dates isolate both the input Date and returned copies", () => {
    const date = new Date('2026-11-08T12:30:00Z');
    const assessed = new AssessmentDateTime(date);
    date.setUTCDate(9);
    assessed.value.setUTCDate(10);
    assert.equal(assessed.value.toISOString(), '2026-11-08T12:30:00.000Z');
});
