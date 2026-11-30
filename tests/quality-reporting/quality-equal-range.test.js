import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Percentage} from '../../src/quality-yield-control/domain/model/percentage.js';
import {QualityRange} from '../../src/quality-yield-control/domain/model/quality-range.js';

test("A zero-width quality range accepts only its exact limit", () => {
    const bound = new Percentage(72.5);
    const range = new QualityRange(bound, bound);
    assert.equal(range.contains(bound), true);
    assert.equal(range.contains(new Percentage(72.49)), false);
    assert.equal(range.contains(new Percentage(72.51)), false);
});
