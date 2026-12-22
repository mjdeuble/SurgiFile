/* Patient education sheets: sun protection, lesion depth, and field treatment. */
const fs = require('fs');
const path = require('path');
const {
    PATIENT_EDUCATION_SHEETS,
    patientEducationHtml,
    patientEducationRecommendedIds,
    patientEducationAdviceSections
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

eq(Object.keys(PATIENT_EDUCATION_SHEETS).sort().join(','), 'depth,efudix,efudix-calcipotriol,field,nicotinamide,sun', 'six education sheets');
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
has(sun, 'Sun protection', 'the sun sheet is titled sun protection');
lacks(sun, 'Nicotinamide', 'the sun sheet does not include nicotinamide');
lacks(sun, '500 mg', 'the sun sheet does not give the nicotinamide dose');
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
lacks(sun, 'ONTRAC', 'the sun sheet does not carry the nicotinamide trial');

const nicotinamide = patientEducationHtml('nicotinamide', identity);
has(nicotinamide, 'Nicotinamide', 'the nicotinamide sheet names the tablet');
has(nicotinamide, '500 mg', 'the nicotinamide sheet gives the studied dose');
has(nicotinamide, 'does not take the place', 'nicotinamide is an extra step beside sun protection');
has(nicotinamide, 'ONTRAC', 'the nicotinamide sheet cites the trial');
lacks(nicotinamide, 'UPF 50', 'the nicotinamide sheet does not repeat the sun-protection clothing advice');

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
has(index, 'printPatientEducation(\'nicotinamide\')', 'the chart prints the nicotinamide sheet');
has(index, 'printPatientEducation(\'depth\')', 'the chart prints the depth chart');
has(index, 'printPatientEducation(\'field\')', 'the chart prints the field sheet');
has(index, 'printPatientEducation(\'efudix\')', 'the chart prints the Efudix handout');
has(index, 'printPatientEducation(\'efudix-calcipotriol\')', 'the chart prints the combination handout');
has(index, 'js/patient-education.js?v=242', 'the education script is on the chart page');

const efudix = patientEducationHtml('efudix', identity);
has(efudix, 'fluorouracil 5%', 'the Efudix sheet names the cream');
has(efudix, 'Doctor: shade the skin to treat', 'the Efudix sheet has a drawing the doctor can shade');
has(efudix, '<svg', 'the Efudix sheet includes the drawing');
has(efudix, '23 cm by 23 cm', 'the Efudix sheet keeps the product area limit');
has(efudix, '1½ to 2 hours before bed', 'the Efudix sheet keeps the bedtime instruction');
has(efudix, 'DPD', 'the Efudix sheet names DPD deficiency');
has(efudix, '13 11 26', 'the Efudix sheet gives the Poisons Information number');
has(efudix, 'fatal if a pet licks it', 'the Efudix sheet warns about pets');
lacks(efudix, 'calcipotriol', 'the Efudix sheet does not add the second medicine');

const combo = patientEducationHtml('efudix-calcipotriol', identity);
has(combo, 'off label', 'the combination sheet says the combined use is off label');
has(combo, 'Put Efudix on first', 'the combination sheet puts Efudix on first');
has(combo, 'Wait 5 minutes', 'the combination sheet sets the wait at 5 minutes');
lacks(combo, 'wait ________ minutes', 'the doctor is not asked to write the wait');
has(combo, 'one compounded cream', 'the combination sheet covers a compounded cream');
has(combo, 'two separate commercial tubes', 'the combination sheet covers separate commercial tubes');
has(combo, 'Doctor: shade the skin to treat', 'the combination sheet has a drawing the doctor can shade');
has(combo, '5 minutes', 'the combination sheet says where a UK protocol waits');
has(combo, 'does not set a wait', 'the combination sheet says Australian guidance does not set a wait');
has(combo, 'disorder of calcium', 'the combination sheet mentions calcium disorders');

eq(patientEducationRecommendedIds([{ topicalDecision: 'efudix' }, { topicalDecision: 'aldara' }]).join(','), 'efudix', 'Efudix advice selects the Efudix handout');
eq(patientEducationRecommendedIds([{ topicalDecision: 'efudix-calcipotriol' }]).join(','), 'efudix-calcipotriol', 'combination advice selects the combination handout');
eq(patientEducationRecommendedIds([{ topicalDecision: 'cryotherapy' }]).join(','), '', 'other topical treatment does not add these handouts');
has(patientEducationAdviceSections([{ topicalDecision: 'efudix' }]), 'Efudix cream handout', 'printed advice includes the Efudix handout');
has(patientEducationAdviceSections([{ topicalDecision: 'efudix-calcipotriol' }]), 'Efudix and calcipotriol handout', 'printed advice includes the combination handout');
lacks(patientEducationAdviceSections([{ topicalDecision: 'pdt' }]), 'handout', 'printed advice leaves these handouts off other plans');

const aftercare = fs.readFileSync(path.join(__dirname, '..', 'js', 'aftercare.js'), 'utf8');
has(aftercare, 'patientEducationAdviceSections', 'patient advice includes the matching topical handout');

const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
has(sw, "const CACHE_VERSION = '242'", 'the cache version includes this sheet');
has(sw, 'patient-education.js', 'the service worker caches the education script');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('patient education checks passed');
