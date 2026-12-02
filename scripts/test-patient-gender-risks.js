/* Patient gender, Fitzpatrick, and risk factors that stay on the chart. */
const vault = require('../js/lesion-vault.js');
const charts = require('../js/chart-vault.js');

let failed = 0;
function eq(actual, expected, label) {
    const ok = Object.is(actual, expected)
        || (actual && expected && typeof actual === 'object' && JSON.stringify(actual) === JSON.stringify(expected));
    if (!ok) {
        failed += 1;
        console.error('FAIL', label, { actual, expected });
    } else {
        console.log('ok', label);
    }
}

eq(vault.normalizePatientGender('Female'), 'female', 'female label normalises');
eq(vault.normalizePatientGender('male'), 'male', 'male normalises');
eq(vault.normalizePatientGender('not stated'), 'not_stated', 'not stated normalises');
eq(vault.normalizePatientGender('other'), '', 'unknown gender stays blank');
eq(vault.patientGenderLabel('female'), 'Female', 'female display');
eq(vault.patientGenderLabel(''), '', 'blank gender has no display');
const withGender = vault.patientIdentityFromRecord({ firstName: 'Ada', lastName: 'Lovelace', dob: '10/12/1815', gender: 'Female' });
const withoutGender = vault.patientIdentityFromRecord({ firstName: 'Ada', lastName: 'Lovelace', dob: '10/12/1815' });
eq(withGender.gender, 'female', 'identity keeps gender');
eq(withGender.chartId, withoutGender.chartId, 'chart id ignores gender');

eq(charts.chartFitzpatrickValue({ fitzpatrick: 'Type III', exam: { fitzpatrick: 'Type I' } }), 'Type III', 'patient phenotype wins');
eq(charts.chartFitzpatrickValue({ exam: { fitzpatrick: 'Type I' } }), 'Type I', 'older exam phenotype is kept');
eq(charts.chartFitzpatrickValue({}), '', 'missing phenotype is blank');

const stored = {
    groups: { canc: 'NO', all: 'NO', bld: 'YES', dia: 'NO', hea: 'NO' },
    fields: { bldWarfarin: true },
    filled: true,
    completed: true,
    reviewedOn: '2026-11-02',
    visitDate: '2026-11-02',
    collectedAt: '2026-11-02T00:00:00.000Z'
};
const blank = { groups: { canc: 'unset', all: 'unset', bld: 'unset', dia: 'unset', hea: 'unset' }, fields: {}, filled: false, reviewedNow: false };
eq(charts.mergeStoredScreening(stored, blank, '2026-12-02'), stored, 'an empty form does not wipe saved risk factors');

const same = {
    groups: stored.groups,
    fields: stored.fields,
    filled: true,
    reviewedNow: false,
    collectedAt: '2026-12-02T00:00:00.000Z'
};
const kept = charts.mergeStoredScreening(stored, same, '2026-12-02');
eq(kept.reviewedOn, '2026-11-02', 'opening the chart keeps the last review date');
eq(kept.completed, false, 'an old review is not today');

const reviewed = charts.mergeStoredScreening(stored, { ...same, reviewedNow: true }, '2026-12-02');
eq(reviewed.reviewedOn, '2026-12-02', 'review for today stamps today');
eq(reviewed.completed, true, 'today review is complete');
eq(reviewed.fields.bldWarfarin, true, 'review keeps the saved answers');

const edited = {
    groups: stored.groups,
    fields: { bldWarfarin: false, bldDOAC: true },
    filled: true,
    reviewedNow: false
};
const changed = charts.mergeStoredScreening({ ...stored, reviewedOn: '2026-12-02', completed: true }, edited, '2026-12-02');
eq(changed.fields.bldDOAC, true, 'an edited answer is saved');
eq(changed.reviewedOn, '', 'editing after today’s review asks for another review');
eq(changed.completed, false, 'edited answers are not reviewed today');
const changedLater = charts.mergeStoredScreening(stored, edited, '2026-12-02');
eq(changedLater.reviewedOn, '', 'editing an older review asks for another review');

eq(charts.screeningRecordHasAnswers(stored), true, 'warfarin chart has answers');
eq(charts.screeningRecordHasAnswers(blank), false, 'blank chart has no answers');
eq(charts.screeningReviewedOn({ completed: true, visitDate: '2026-10-01' }), '2026-10-01', 'older completed screening counts as the review date');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('patient gender and risk checks passed');
