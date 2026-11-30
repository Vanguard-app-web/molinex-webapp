import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProductionReferenceAssembler as Production} from '../../src/quality-yield-control/infrastructure/assemblers/production-reference.assembler.js';
import {process} from '../support/quality-fixtures.js';

test("Production references reject unsupported weight units", () => {
    assert.throws(() => Production.toRecordModelFromResource({...process, unit: 'POUND'}), /Unsupported measurement unit/);
});
