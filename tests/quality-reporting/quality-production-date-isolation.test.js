import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProductionReferenceAssembler as Production} from '../../src/quality-yield-control/infrastructure/assemblers/production-reference.assembler.js';
import {process, date} from '../support/quality-fixtures.js';

test("A production reference returns an independent start date", () => {
    const reference = Production.toRecordModelFromResource(process);
    const firstRead = reference.startedAt;
    firstRead.setUTCFullYear(1990);
    assert.equal(reference.startedAt.toISOString(), date);
});
