import {test, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {createPinia, setActivePinia} from 'pinia';
import {createServer} from 'vite';
import {installFakeHttp, installStorage} from './support/fake-http.js';
import {assessment, waste, process, batch} from './support/quality-fixtures.js';

const http = installFakeHttp();
installStorage();
const vite = await createServer({configFile: false, server: {middlewareMode: true, hmr: false}, appType: 'custom'});
after(() => vite.close());
const {default: useQualityStore} = await vite.ssrLoadModule('/src/quality-yield-control/application/quality.store.js');
const [assessments, wastes, records, batches] = [
    '/quality-assessments', '/waste-records', '/production-records', '/production-batches',
];

let store;
let responses;
let assessmentDraft;
let wasteDraft;

beforeEach(async () => {
    http.reset();
    setActivePinia(createPinia());
    store = useQualityStore();
    responses = {
        [assessments]: [], [wastes]: [], [records]: [process], [batches]: [batch],
    };
    http.use(({method, path}) => {
        if (method === 'POST') return {status: 201, data: path === assessments ? assessment : waste};
        assert.ok(path in responses, 'Unexpected GET ' + path);
        return {data: responses[path]};
    });
    const {QualityAssessmentAssembler} = await vite.ssrLoadModule('/src/quality-yield-control/infrastructure/assemblers/quality-assessment.assembler.js');
    const {WasteRecordAssembler} = await vite.ssrLoadModule('/src/quality-yield-control/infrastructure/assemblers/waste-record.assembler.js');
    const {QualityAssessment} = await vite.ssrLoadModule('/src/quality-yield-control/domain/model/quality-assessment.entity.js');
    const {WasteRecord} = await vite.ssrLoadModule('/src/quality-yield-control/domain/model/waste-record.entity.js');
    assessmentDraft = QualityAssessment.record(QualityAssessmentAssembler.toEntityFromResource(assessment));
    wasteDraft = WasteRecord.record(WasteRecordAssembler.toEntityFromResource(waste));
});

const requests = () => http.calls.map(({method, path}) => method + ' ' + path);

test('assessment loads process and batch references before submitting a draft', async () => {
    await store.recordAssessment(assessmentDraft);
    assert.deepEqual(requests(), ['GET ' + records, 'GET ' + batches, 'POST ' + assessments]);
    const {id, ...draft} = assessment;
    assert.deepEqual(http.calls[2].body, draft);
});

test('unknown processes prevent assessment writes', async () => {
    responses[records] = [];
    assert.equal(await store.recordAssessment(assessmentDraft), null);
    assert.deepEqual(requests(), ['GET ' + records, 'GET ' + batches]);
    assert.deepEqual(store.errors, [{operation: 'record-assessment', message: 'quality.errors.unknown-process'}]);
});

test('unknown processes prevent waste writes', async () => {
    responses[records] = [];
    assert.equal(await store.recordWaste(wasteDraft), null);
    assert.deepEqual(requests(), ['GET ' + records, 'GET ' + batches]);
    assert.deepEqual(store.errors, [{operation: 'record-waste', message: 'quality.errors.unknown-process'}]);
});

test('rejected assessment and waste writes never append local records', async () => {
    await store.fetchProductionReferences();
    http.use(() => ({status: 500, data: {detail: 'Write failed'}}));
    assert.equal(await store.recordAssessment(assessmentDraft), null);
    assert.equal(await store.recordWaste(wasteDraft), null);
    assert.deepEqual(store.assessments, []);
    assert.deepEqual(store.wasteRecords, []);
    assert.equal(store.hasErrors('record-assessment'), true);
    assert.equal(store.hasErrors('record-waste'), true);
});

test('successful writes append records with their server-assigned identities', async () => {
    assert.equal((await store.recordAssessment(assessmentDraft)).id.value, assessment.id);
    assert.equal((await store.recordWaste(wasteDraft)).id.value, waste.id);
    assert.equal(store.assessmentsCount, 1);
    assert.equal(store.wasteRecordsCount, 1);
    assert.deepEqual(store.errors, []);
});

test('empty collections count as successfully loaded results', async () => {
    responses[records] = [];
    responses[batches] = [];
    assert.deepEqual([store.assessmentsLoaded, store.wasteRecordsLoaded, store.referencesLoaded], [false, false, false]);
    await store.fetchQualityData();
    assert.deepEqual([store.assessmentsLoaded, store.wasteRecordsLoaded, store.referencesLoaded], [true, true, true]);
    assert.deepEqual([store.assessmentsCount, store.wasteRecordsCount], [0, 0]);
});

test('failed collection loads can be retried and clear their previous errors', async () => {
    http.use(() => ({status: 503, data: {}}));
    await Promise.all([store.fetchAssessments(), store.fetchWasteRecords()]);
    assert.deepEqual([store.assessmentsLoaded, store.wasteRecordsLoaded], [false, false]);
    assert.equal(store.hasErrors('fetch-assessments'), true);
    assert.equal(store.hasErrors('fetch-waste-records'), true);
    http.use(({path}) => ({data: path === assessments ? [assessment] : [waste]}));
    await Promise.all([store.fetchAssessments(), store.fetchWasteRecords()]);
    assert.deepEqual([store.assessmentsCount, store.wasteRecordsCount], [1, 1]);
    assert.deepEqual(store.errors, []);
});

test('cached assessment and waste lists are reused while references are refreshed', async () => {
    await store.fetchQualityData();
    http.reset();
    responses[records] = [{...process, id: 'process-2'}];
    await store.fetchQualityData();
    assert.deepEqual(requests(), ['GET ' + records, 'GET ' + batches]);
    assert.equal(store.productionRecordById('process-1'), null);
    assert.equal(store.productionRecordById('process-2').id.value, 'process-2');
});

test('averages include zero values and exclude assessments missing that indicator', async () => {
    const measurement = assessment.measurements[0];
    responses[assessments] = [
        assessment,
        {...assessment, id: 'zero', measurements: [{...measurement, value: 0}]},
        {...assessment, id: 'yield', measurements: [{...measurement, indicator: 'YIELD_PERCENTAGE', value: 70}]},
    ];
    await store.fetchAssessments();
    assert.deepEqual([store.averageWholeGrain, store.averageBrokenGrain, store.averageYield], [25, null, 70]);
});

test('lookups support IDs and errors are isolated by operation', async () => {
    await store.fetchProductionReferences();
    assert.equal(store.productionRecordById({value: process.id}).batchId, batch.id);
    assert.equal(store.productionBatchById({value: batch.id}).code, batch.code);
    assert.equal(store.productionBatchById(undefined), null);
    http.use(() => 'network');
    await Promise.all([store.fetchAssessments(), store.fetchWasteRecords()]);
    store.clearErrors('fetch-assessments');
    assert.equal(store.hasErrors('fetch-assessments'), false);
    assert.equal(store.hasErrors('fetch-waste-records'), true);
});
