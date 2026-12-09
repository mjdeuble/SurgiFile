/* Patient education sheets: sun protection, lesion depth, and field treatment. */
const fs = require('fs');
const path = require('path');
const {
    PATIENT_EDUCATION_SHEETS,
    patientEducationHtml
} = require('../js/patient-education.js');

let failed = 0;
function eq(actual, expected, label) {
    const ok = Object.is(actual, expected);
    if (!ok) {
        failed += 1;
        console.error('FAIL', label, { actual, expected });
    } else {
        console.log('ok', label);
    }
}
function has(html, needle, label) {
    const ok = String(html).includes(needle);
    if (!ok) {
        failed += 1;
        console.error('FAIL', label, needle);
    } else {
        console.log('ok', label);
    }
}
function lacks(html, needle, label) {
    const ok = !String(html).includes(needle);
    if (!ok) {
        failed += 1;
        console.error('FAIL', label, needle);
    } else {
        console.log('ok', label);
    }
}

eq(Object.keys(PATIENT_EDUCATION_SHEETS).sort().join(','), 'depth,field,sun', 'three education sheets');
eq(patientEducationHtml('missing'), '', 'an unknown sheet is empty');

const identity = {
    name: 'Ada Lovelace',
    dob: '12/03/1960',
    doctorLine: 'Dr Martin',
    dateStr: '9 December 2026',
    clinicLines: ['Phone 07 4000 0000']
};

const sun = patientEducationHtml('sun', identity);
has(sun, 'Ada Lovelace', 'the sun sheet names the patient');
has(sun, 'North Queensland', 'the sun sheet is written for North Queensland');
has(sun, 'Nicotinamide', 'the sun sheet explains nicotinamide');
has(sun, '500 mg', 'the sun sheet gives the studied dose');
has(sun, 'Mineral', 'the sun sheet includes mineral sunscreen');
has(sun, 'Zinc oxide', 'mineral sunscreen names zinc oxide');
has(sun, 'titanium dioxide', 'mineral sunscreen names titanium dioxide');
has(sun, 'Chemical', 'the sun sheet includes chemical sunscreen');
has(sun, 'UPF 50', 'the sun sheet includes UPF 50 clothing');
has(sun, '98', 'UPF 50 is described as blocking about 98 percent');
has(sun, 'Print / Save as PDF', 'the sheet can be printed');
has(sun, 'window.print()', 'print uses the browser print dialog');
lacks(sun, 'consult note', 'the sun sheet does not copy a consult note');
lacks(sun, 'ada lovelace|12031960', 'the sun sheet does not print a chart id');
has(sun, 'does not take the place', 'nicotinamide is an extra step beside sun protection');

const depth = patientEducationHtml('depth', identity);
has(depth, 'Actinic keratosis', 'the depth sheet names actinic keratosis');
has(depth, 'Intraepidermal carcinoma', 'the depth sheet names IEC');
has(depth, 'Squamous cell carcinoma', 'the depth sheet names SCC');
has(depth, '<svg', 'the depth sheet has a skin diagram');
has(depth, 'Epidermis', 'the diagram labels the epidermis');
has(depth, 'Dermis', 'the diagram labels the dermis');
has(depth, 'they have not crossed into the dermis', 'actinic keratosis has not entered the dermis');
has(depth, 'They are not in the dermis', 'IEC stays in the epidermis');
has(depth, 'crossed the base into the dermis', 'invasive SCC is in the dermis');
has(depth, 'lower part of the epidermis', 'actinic keratosis sits in the lower epidermis');

const field = patientEducationHtml('field', identity);
has(field, 'field', 'the field sheet explains field damage');
has(field, '<svg', 'the field sheet has a diagram');
has(field, 'whole field', 'the diagram contrasts field treatment');
has(field, 'topical', 'the sheet explains topical treatment');
has(field, 'not the prescription', 'the sheet does not replace the prescribed course');
lacks(field, 'Ada Lovelace consult', 'the field sheet does not copy notes');

const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
has(index, 'printPatientEducation(\'sun\')', 'the chart prints the sun sheet');
has(index, 'printPatientEducation(\'depth\')', 'the chart prints the depth chart');
has(index, 'printPatientEducation(\'field\')', 'the chart prints the field sheet');
has(index, 'js/patient-education.js?v=236', 'the education script is on the chart page');

const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
has(sw, "const CACHE_VERSION = '236'", 'the cache version includes this sheet');
has(sw, 'patient-education.js', 'the service worker caches the education script');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('patient education checks passed');
