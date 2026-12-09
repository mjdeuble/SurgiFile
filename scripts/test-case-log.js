/* De-identified case log: monthly files, no name, date of birth, phone, or chart id. */
const { deriveVaultKey, encryptJson, decryptJson } = require('../js/crypto.js');
const log = require('../js/user-log.js');
const cases = require('../js/case-log.js');
const vault = require('../js/lesion-vault.js');

let failed = 0;
function eq(actual, expected, label) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) {
        failed += 1;
        console.error('FAIL', label, { actual, expected });
    } else {
        console.log('ok', label);
    }
}

global.normalizePatientGender = vault.normalizePatientGender;

const chart = {
    id: 'ada lovelace|12031960',
    name: 'Ada Lovelace',
    dob: '12/03/1960',
    phone: '0412345678',
    gender: 'female'
};
const lesion = {
    id: '11111111-2222-4333-8444-555555555555',
    chartId: chart.id,
    patientName: 'Ada Lovelace',
    patientDob: chart.dob,
    patientPhone: chart.phone,
    location: 'Left temple',
    impression: 'Basal cell carcinoma',
    procedure: 'Excision',
    histologyDiagnosis: 'Nodular basal cell carcinoma',
    procedureCompletedAt: '2026-06-15T01:00:00.000Z',
    consultNote: 'Do not copy this consult note',
    pathologyHtml: '<p>Do not copy pathology</p>'
};
const card = cases.caseLogCard(lesion, chart);
eq(Object.keys(card).sort(), cases.CASE_LOG_FIELDS.slice().sort(), 'a case card has only the log fields');
eq(card.age, 66, 'age is the years at the procedure');
eq(card.sex, 'female', 'sex comes from the patient record');
eq(card.site, 'Left temple', 'site is the lesion location');
eq(card.clinicalDiagnosis, 'Basal cell carcinoma', 'clinical diagnosis is the impression');
eq(card.procedure, 'Excision', 'procedure is the procedure label');
eq(card.histology, 'Nodular basal cell carcinoma', 'histology prefers the diagnosis');
const blob = JSON.stringify(card);
eq(blob.includes('Ada Lovelace'), false, 'the card has no name');
eq(blob.includes('0412345678'), false, 'the card has no phone');
eq(blob.includes('12031960'), false, 'the card has no date of birth');
eq(blob.includes(chart.id), false, 'the card has no chart id');
eq(blob.includes('consult note'), false, 'the card does not copy notes');
eq(blob.includes('pathology'), false, 'the card does not copy pathology');

const longResult = 'x'.repeat(300);
const fromResult = cases.caseLogCard({
    id: 'result-only',
    location: 'Back',
    histologyResult: longResult,
    createdAt: '2026-01-02T00:00:00.000Z'
}, { gender: 'male', dob: 'not a date' });
eq(fromResult.histology.length, 240, 'a histology result is trimmed to 240 characters');
eq(fromResult.age, null, 'an unreadable date of birth becomes a blank age');
eq(cases.caseLogCard({ id: 'ada lovelace|12031960', location: 'Arm' }, chart), null, 'a chart id cannot be a case id');

const second = {
    chart,
    lesions: [{
        id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        location: 'Right cheek',
        impression: 'Seborrhoeic keratosis',
        procedure: 'Shave',
        histologyDiagnosis: 'Seborrhoeic keratosis',
        procedureCompletedAt: '2026-06-20T00:00:00.000Z'
    }]
};
const otherMonth = {
    chart,
    lesions: [{
        id: 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff',
        location: 'Scalp',
        impression: 'Actinic keratosis',
        procedure: 'Cryotherapy',
        histologyResult: 'Not sent',
        updatedAt: '2026-07-01T00:00:00.000Z'
    }]
};
const months = cases.caseLogBundlesToMonths([
    { chart, lesions: [lesion] },
    second,
    otherMonth
], '2026-08-01T00:00:00.000Z');
eq(Object.keys(months).sort(), ['2026-06', '2026-07'], 'cases are grouped by procedure month');
eq(months['2026-06'].length, 2, 'one month file can hold more than one case');
eq(cases.caseLogFileName('2026-06'), '2026-06.json.enc', 'each month is one encrypted file');
eq(cases.CASE_LOG_DIR, 'case-log', 'the log has its own folder');
eq(log.USER_LOG_KINDS.indexOf('case-log'), -1, 'the case log is not a snapshot record');
eq(log.USER_LOG_KINDS.indexOf('case'), -1, 'the case log is not a user-log kind');

const merged = cases.caseLogMergeCases(months['2026-06'], [months['2026-06'][0]]);
eq(merged.length, 2, 'writing the same case again does not add a second card');
eq(cases.caseLogSummary(months['2026-06']).sameWording, 1, 'matching clinical and histology wording is counted');

async function roundTrip() {
    const key = await deriveVaultKey('case-log', new TextEncoder().encode('salt'), 1000);
    const files = new Map();
    global.encryptJson = encryptJson;
    global.decryptJson = decryptJson;
    const store = {
        key,
        async readText(name) { return files.has(name) ? files.get(name) : ''; },
        async writeText(name, text) { files.set(name, text); }
    };
    await cases.persistCaseLogMonths({ '2026-06': months['2026-06'] }, store);
    await cases.persistCaseLogMonths({ '2026-06': [months['2026-06'][0]] }, store);
    eq(files.size, 1, 'a month is rewritten in place');
    const body = await decryptJson(key, JSON.parse(files.get('2026-06.json.enc')));
    eq(body.cases.length, 2, 'the rewritten month still has both cases');
    eq(JSON.stringify(body).includes('Ada Lovelace'), false, 'the encrypted month has no name once opened');
    eq(JSON.stringify(body).includes('0412345678'), false, 'the encrypted month has no phone once opened');
}

roundTrip().then(() => {
    if (failed) {
        console.error(failed + ' failed');
        process.exit(1);
    }
    console.log('case log checks passed');
}).catch((err) => {
    console.error(err);
    process.exit(1);
});
