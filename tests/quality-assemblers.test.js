import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QualityAssessmentAssembler as Assessment} from '../src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js';
import {WasteRecordAssembler as Waste} from '../src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js';
import {ProductionReferenceAssembler as Production} from '../src/quality-yield-control/infrastructure/assemblers/production-reference.assembler.js';
import {QualityAssessment} from '../src/quality-yield-control/domain/model/quality-assessment.entity.js';
import {WasteRecord} from '../src/quality-yield-control/domain/model/waste-record.entity.js';
import {assessment, waste, process, batch, date} from './support/quality-fixtures.js';

test('assessment serialization includes an assigned ID and omits it for a draft', () => {
    const entity = Assessment.toEntityFromResource(assessment);
    const {id, ...payload} = assessment;
    const draft = QualityAssessment.record(entity);
    assert.equal(entity.id.value, id);
    assert.deepEqual(Assessment.toResourceFromEntity(entity), assessment);
    assert.deepEqual(Assessment.toResourceFromEntity(draft), payload);
});

test('assessment arrays and envelopes reconstruct dates and measurement bounds', () => {
    for (const data of [[assessment], {qualityAssessments: [assessment]}]) {
        const [entity] = Assessment.toEntitiesFromResponse({data});
        assert.equal(entity.assessedAt.value.toISOString(), date);
        assert.deepEqual(Assessment.toResourceFromEntity(entity), assessment);
    }
});

test('waste serialization preserves units and optional base and computes the percentage', () => {
    const entity = Waste.toEntityFromResource({...waste, percentage: 99});
    assert.deepEqual(Waste.toResourceFromEntity(entity), waste);
    const draft = WasteRecord.record({
        productionRecordId: entity.productionRecordId, quantity: entity.quantity, recordedAt: entity.recordedAt,
    });
    const {id, ...fields} = waste;
    assert.deepEqual(Waste.toResourceFromEntity(draft), {
        ...fields, baseWeightValue: null, baseWeightUnit: null, percentage: null,
    });
});

test('waste collection envelopes and arrays preserve identity and reject blank IDs', () => {
    for (const data of [[waste], {wasteRecords: [waste]}]) {
        const [entity] = Waste.toEntitiesFromResponse({data});
        assert.equal(entity.id.value, waste.id);
        assert.equal(entity.recordedAt.toISOString(), date);
    }
    assert.throws(() => Waste.toEntityFromResource({...waste, id: '  '}), /requires a value/);
});

test('production references retain process and batch identities and processed weight', () => {
    const [record] = Production.toRecordModelsFromResponse({data: {productionRecords: [process]}});
    const [lot] = Production.toBatchModelsFromResponse({data: [batch]});
    assert.deepEqual(
        [record.id.value, record.batchId, record.processName, record.processedWeight.toKilograms(), record.startedAt.toISOString()],
        [process.id, batch.id, process.processName, 1000, date],
    );
    assert.deepEqual([lot.id, lot.code], [batch.id, batch.code]);
});
