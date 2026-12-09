/* Editing a patient keeps the same chart, and a new name or date of birth moves the linked records. */
const vault = require('../js/lesion-vault.js');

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

const chart = {
    id: 'ada lovelace|12031815',
    personId: 'person-ada',
    name: 'Ada Lovelace',
    firstName: 'Ada',
    lastName: 'Lovelace',
    dob: '12/03/1815',
    phone: '0411111111',
    gender: 'female',
    fitzpatrick: 'Type I',
    consultBilling: 'Private Bill',
    biopsyBilling: '$20 OOP per biopsy (Item 30071)'
};
const source = {
    chart,
    charts: [chart, { id: 'other person|01011970', name: 'Other Person' }],
    lesions: [
        { id: 'lesion-1', chartId: chart.id, patientName: 'Ada Lovelace', patientDob: '12/03/1815', patientPhone: '0411111111', location: 'Left cheek' },
        { id: 'lesion-2', chartId: 'other person|01011970', patientName: 'Other Person', patientPhone: '0499999999' }
    ],
    bills: [{ id: 'bill-1', chartId: chart.id, patientName: 'Ada Lovelace', phone: '0411111111' }],
    notes: [{ id: 'note-1', chartId: chart.id, patientName: 'Ada Lovelace', patientDob: '12/03/1815', consultText: 'Leave this note on the chart.' }],
    consents: [{ id: 'consent-1', chartId: chart.id, patientName: 'Ada Lovelace', patientDob: '12/03/1815' }]
};

const renamed = vault.planPatientIdentityEdit(source, {
    firstName: 'Ada',
    lastName: 'Byron',
    dob: '12/03/1815',
    phone: '0412 222 222',
    gender: 'female',
    fitzpatrick: 'Type II',
    consultBilling: 'Bulk bill',
    biopsyBilling: 'No charge'
});
eq(renamed.ok, true, 'a new last name is accepted');
eq(renamed.chartIdChanged, true, 'a new name changes the chart id');
eq(renamed.newId, 'ada byron|12031815', 'the chart id is the normalised name and date digits');
eq(renamed.chart.personId, 'person-ada', 'the person id stays');
eq(renamed.chart.phone, '0412 222 222', 'the phone is updated');
eq(renamed.chart.fitzpatrick, 'Type II', 'Fitzpatrick is updated');
eq(renamed.chart.consultBilling, 'Bulk bill', 'consult billing is updated');
eq(renamed.lesions[0].chartId, renamed.newId, 'the lesion moves to the new chart id');
eq(renamed.lesions[0].patientPhone, '0412 222 222', 'the lesion phone is updated');
eq(renamed.lesions[1].chartId, 'other person|01011970', 'another chart is left alone');
eq(renamed.lesions[1].patientPhone, '0499999999', 'another patient phone is left alone');
eq(renamed.bills[0].chartId, renamed.newId, 'the bill moves with the chart');
eq(renamed.bills[0].phone, '0412 222 222', 'the bill phone is updated');
eq(renamed.notes[0].chartId, renamed.newId, 'the note moves with the chart');
eq(renamed.notes[0].consultText, 'Leave this note on the chart.', 'the note text stays on the chart');
eq(Object.prototype.hasOwnProperty.call(renamed.notes[0], 'patientPhone'), false, 'a note does not gain a phone number');
eq(renamed.consents[0].chartId, renamed.newId, 'the consent moves with the chart');

const sameId = vault.planPatientIdentityEdit(source, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    dob: '12/03/1815',
    phone: '0411111111',
    gender: 'not stated'
});
eq(sameId.ok, true, 'gender can change without a new chart id');
eq(sameId.chartIdChanged, false, 'the chart id stays when the name and date of birth stay');
eq(sameId.chart.gender, 'not_stated', 'gender is stored on the chart');

const clash = vault.planPatientIdentityEdit(source, {
    firstName: 'Other',
    lastName: 'Person',
    dob: '01/01/1970',
    phone: '0411111111',
    gender: 'female'
});
eq(clash.ok, false, 'a name and date already used by another chart is refused');

const shortPhone = vault.planPatientIdentityEdit(source, {
    firstName: 'Ada',
    lastName: 'Lovelace',
    dob: '12/03/1815',
    phone: '123',
    gender: 'female'
});
eq(shortPhone.ok, false, 'a short phone number is refused');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('patient identity edit checks passed');
