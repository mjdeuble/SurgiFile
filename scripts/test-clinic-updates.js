/* Checks for in-page print, diagnosis labels, benign options, and dermoscopy mapping. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
let failed = 0;

function eq(actual, expected, label) {
    const ok = Object.is(actual, expected) || (actual && expected && JSON.stringify(actual) === JSON.stringify(expected));
    if (!ok) {
        failed += 1;
        console.error('FAIL', label, { actual, expected });
    } else {
        console.log('ok', label);
    }
}

function has(hay, needle, label) {
    eq(String(hay).includes(needle), true, label);
}

function lacks(hay, needle, label) {
    eq(String(hay).includes(needle), false, label);
}

function read(rel) {
    return fs.readFileSync(path.join(root, rel), 'utf8');
}

const aftercare = read('js/aftercare.js');
const education = read('js/patient-education.js');
const consent = read('js/consent.js');
const consentVault = read('js/consent-vault.js');
const ui = read('js/ui.js');

has(ui, 'function printHtmlInPage', 'shared in-page print helper exists');
lacks(aftercare, "window.open('', '_blank'", 'patient advice does not open a print window');
lacks(education, 'Pop-up blocked', 'handout print does not report a blocked pop-up');
lacks(consent, "window.open('', '_blank'", 'consent print does not open a print window');
lacks(consentVault, "window.open('', '_blank'", 'saved consent print does not open a print window');
has(consent, 'printHtmlInPage', 'consent print uses the in-page helper');
has(consentVault, 'printHtmlInPage', 'saved consent print uses the in-page helper');
has(education, 'printHtmlInPage', 'handout print uses the in-page helper');

const context = {
    window: {},
    console,
    module: { exports: {} },
    exports: {}
};
context.window = context;
context.global = context;
vm.createContext(context);
vm.runInContext(read('js/state.js'), context);
vm.runInContext(read('js/diagnosis-catalogue.js'), context);

const labels = vm.runInContext('DIAGNOSIS_CATALOGUE.map((entry) => entry.label)', context);
eq(labels.includes('BCC'), true, 'BCC is a diagnosis label');
eq(labels.includes('?BCC'), false, '?BCC is not a diagnosis label');
eq(labels.includes('?Basal cell carcinoma'), false, '?Basal cell carcinoma is not a diagnosis label');
eq(vm.runInContext("DIAGNOSIS_CATALOGUE.some((entry) => entry.code === '?BCC')", context), false, '?BCC is not a catalogue code');
eq(vm.runInContext("findDiagnosisEntry('BCC').label", context), 'BCC', 'typed BCC resolves to BCC');
eq(vm.runInContext("findDiagnosisEntry('basal cell carcinoma').label", context), 'BCC', 'basal cell carcinoma still finds BCC');
eq(vm.runInContext("findDiagnosisEntry('nodular').label", context), 'BCC, nodular', 'nodular subtype stays BCC, nodular');
eq(vm.runInContext("formatDiagnosisDisplay('BCC')", context), 'BCC (Basal cell carcinoma)', 'stored BCC displays with the full name');

const benign = [
    'Freckle', 'Lentigo simplex', 'Café-au-lait macule', 'Halo naevus', 'Naevus spilus',
    'Becker naevus', 'Dermatosis papulosa nigra', 'Stucco keratosis', 'Inverted follicular keratosis',
    'Venous lake', 'Angiokeratoma', 'Milium', 'Xanthelasma', 'Syringoma', 'Hidrocystoma',
    'Clear cell acanthoma', 'Poroma', 'Sebaceous adenoma', 'Trichoepithelioma', 'Neurofibroma',
    'Lipoma', 'Keloid scar', 'Hypertrophic scar', 'Molluscum contagiosum', 'Digital mucous cyst',
    'Acquired digital fibrokeratoma', 'Accessory nipple', 'Fordyce spots'
];
benign.forEach((label) => {
    eq(labels.includes(label), true, label + ' is a diagnosis option');
});
eq(vm.runInContext("searchDiagnoses('venous lake')[0].label", context), 'Venous lake', 'venous lake is searchable');
eq(vm.runInContext("searchDiagnoses('milium')[0].label", context), 'Milium', 'milium is searchable');

const dermoscopy = require('../js/dermoscopy.js');
eq(dermoscopy.DERMOSCOPY_ELEMENTS.map((item) => item.label).join(','), 'Lines,Pseudopods,Circles,Clods,Dots,Structureless,Vessels', 'step 1 lists the seven primary elements');
eq(dermoscopy.DERMOSCOPY_LINE_SUBTYPES.join(','), 'Reticular,Branched,Parallel,Radial,Curved,Angulated', 'lines subtypes match the specification');
eq(dermoscopy.DERMOSCOPY_VESSEL_MORPH.join(','), 'Dots,Clods,Linear', 'vessel morphology matches the specification');
eq(dermoscopy.DERMOSCOPY_LINEAR_TYPES.join(','), 'Straight,Looped,Curved,Serpentine,Helical,Coiled', 'linear vessel types match the specification');
eq(dermoscopy.DERMOSCOPY_VESSEL_ARRANGEMENTS.join(','), 'Random,Clustered,Serpiginous,Linear,Centered,Radial,Reticular,Branched', 'vessel arrangements match the specification');
eq(dermoscopy.DERMOSCOPY_COLOURS.join(','), 'Black,Dark Brown,Light Brown,Gray,Blue,Red,Purple,Orange,Yellow,White,Skin-colored', 'colours match the specification');
eq(dermoscopy.DERMOSCOPY_DISTRIBUTIONS.join(','), 'Symmetrical,Asymmetrical,Focal,Multifocal,Diffuse,Peripheral,Central', 'distribution matches the specification');

const mappings = {
    'Arborising vessels': 'Vessels: Linear, serpentine, branched (red)',
    'Comma vessels': 'Vessels: Linear, curved (red)',
    'Hairpin vessels': 'Vessels: Linear, looped (red)',
    'Glomerular vessels': 'Vessels: Linear, coiled, clustered (red)',
    'Crown vessels': 'Vessels: Linear, curved, radial (peripheral)',
    'Strawberry pattern': 'Structureless (red) interrupted by follicular openings / white circles',
    'Leaf-like areas': 'Lines: Radial, connected to a common base (brown/gray)',
    'Spoke-wheel areas': 'Lines: Radial, converging to a central dot/clod (brown/gray)',
    'Blue-gray ovoid nests': 'Clods: Large, well-circumscribed (blue or gray)',
    'Milia-like cysts': 'Clods: Small, round (white or yellow)',
    'Comedo-like openings': 'Clods: Well-circumscribed (yellow, orange, or brown)',
    'Pigment network': 'Lines: Reticular (brown)',
    'Negative pigment network': 'Lines: Reticular (white/hypopigmented) surrounding brown clods',
    'Starburst pattern': 'Lines: Radial OR Pseudopods, circumferential (peripheral)',
    'Blue-white veil': 'Structureless (blue) overlying clinically raised area',
    'Pepper-like granules': 'Dots: Multiple, clustered (gray)',
    'Chrysalis / Shiny white streaks': 'Lines: Short, straight, orthogonal/perpendicular (white, polarized)'
};
Object.keys(mappings).forEach((term) => {
    const hit = dermoscopy.findDermoscopyMetaphor(term);
    eq(!!hit && hit.term === term, true, term + ' is searchable');
    eq(hit && hit.mapping, mappings[term], term + ' keeps the specified mapping');
});
const arborising = dermoscopy.findDermoscopyMetaphor('arborising vessels');
eq(arborising.elements.join(','), 'vessels', 'arborising auto-selects vessels');
eq(arborising.vesselMorph.join(','), 'Linear', 'arborising auto-selects linear vessels');
eq(arborising.linearTypes.join(','), 'Serpentine', 'arborising auto-selects serpentine');
eq(arborising.vesselArrangements.join(','), 'Branched', 'arborising auto-selects branched arrangement');
eq(arborising.colours.join(','), 'Red', 'arborising auto-selects red');
eq(dermoscopy.findDermoscopyMetaphor('milia-like cysts').elements.join(','), 'clods', 'milia-like cysts auto-select clods');
eq(dermoscopy.findDermoscopyMetaphor('chrysalis').colours.join(','), 'White', 'chrysalis auto-selects white');
eq(dermoscopy.findDermoscopyMetaphor('network'), null, 'network alone does not map');
eq(dermoscopy.findDermoscopyMetaphor('comma'), null, 'comma alone does not map');
eq(dermoscopy.findDermoscopyMetaphor('pigment network').term, 'Pigment network', 'pigment network still maps');
eq(dermoscopy.findDermoscopyMetaphor('comma vessels').term, 'Comma vessels', 'comma vessels still maps');

const tableTerms = {
    'pigment network': 'Pigment network',
    'broadened network': 'Broadened network',
    'reticular and thick': 'Broadened network',
    'delicate network': 'Delicate network',
    'reticular and thin': 'Delicate network',
    'atypical pigment network': 'Atypical pigment network',
    'reticular white': 'Reticular white lines',
    'inverse network': 'Negative pigment network',
    'reticular depigmentation': 'Negative pigment network',
    'chrysalids': 'Chrysalis / Shiny white streaks',
    'white perpendicular': 'Chrysalis / Shiny white streaks',
    'branched streaks': 'Branched streaks',
    'streaks': 'Streaks',
    'radial streaming': 'Radial streaming',
    'brain-like': 'Cerebriform pattern',
    'fissures and ridges': 'Cerebriform pattern',
    'gyri and sulci': 'Cerebriform pattern',
    'fat fingers': 'Cerebriform pattern',
    'fingerprinting': 'Fingerprinting',
    'crypts': 'Crypts',
    'fibrillar pattern': 'Fibrillar pattern',
    'parallel ridge pattern': 'Parallel ridge pattern',
    'lattice-like pattern': 'Lattice-like pattern',
    'parallel furrows pattern': 'Parallel furrows pattern',
    'rhomboids': 'Rhomboids',
    'angulated lines': 'Angulated lines',
    'polygons': 'Angulated lines',
    'zig-zag pattern': 'Angulated lines',
    'globules': 'Globules',
    'rim of brown globules': 'Rim of brown globules',
    'concentric globules': 'Concentric globules',
    'cobblestone pattern': 'Cobblestone pattern',
    'blue globules': 'Blue globules',
    'clod within a clod': 'Variant of spoke-wheel area',
    'shiny white blotches and strands': 'Shiny white blotches and strands',
    'milky red globules': 'Milky red globules',
    'red lacunes': 'Red lacunes',
    'granularity': 'Granularity',
    'granules': 'Granularity',
    'peppering': 'Pepper-like granules',
    'annular-granular pattern': 'Annular-granular pattern',
    'cloudy or starry': 'Milia-like cysts',
    'rosettes': 'Rosettes',
    'linear dots': 'Linear dots',
    'targetoid dots': 'Targetoid dots',
    'white circles': 'White circles',
    'circle within a circle': 'Circle within a circle',
    'asymmetric pigmented follicular openings': 'Asymmetric pigmented follicular openings',
    'blotch': 'Blotch',
    'milky red areas': 'Milky red areas',
    'scar-like depigmentation': 'Scar-like depigmentation',
    'central white patch': 'Central white patch',
    'rainbow pattern': 'Rainbow pattern',
    'structureless brown tan eccentric': 'Structureless brown tan eccentric',
    'homogenous pattern': 'Homogenous pattern',
    'pseudo-network': 'Pseudo-network',
    'moth-eaten border': 'Moth-eaten border'
};
Object.keys(tableTerms).forEach((phrase) => {
    const hit = dermoscopy.findDermoscopyMetaphor(phrase);
    eq(hit && hit.term, tableTerms[phrase], phrase + ' is in the findings dictionary');
    eq(dermoscopy.searchDermoscopyMetaphors(phrase).some((item) => item.term === tableTerms[phrase]), true, phrase + ' is in metaphor search');
});
eq(dermoscopy.findDermoscopyMetaphor('granularity').term === 'Pepper-like granules', false, 'granularity is separate from gray peppering');
eq(dermoscopy.parseDermoscopyText('reticular and thick').chips[0].metaphor, 'Broadened network', 'a descriptive phrase with and stays one finding');
eq(dermoscopy.parseDermoscopyText('gyri and sulci').chips[0].metaphor, 'Cerebriform pattern', 'a former synonym with and stays one finding');
eq(dermoscopy.parseDermoscopyText('shiny white streaks').chips[0].metaphor, 'Chrysalis / Shiny white streaks', 'shiny white streaks stay distinct from streaks');
eq(dermoscopy.findDermoscopyMetaphor('broadened network').significance, 'Melanoma', 'broadened network keeps its recognition note');
eq(dermoscopy.recognitionNote(dermoscopy.findDermoscopyMetaphor('broadened network')), 'Recognition: Melanoma. For recognition, not a diagnosis.', 'significance is shown as recognition, not a diagnosis');
eq(dermoscopy.findDermoscopyMetaphor('chrysalis').polarisedOnly, true, 'shiny white streaks are marked polarised only');
eq(dermoscopy.findDermoscopyMetaphor('rosettes').polarisedOnly, true, 'rosettes are marked polarised only');
eq(dermoscopy.findDermoscopyMetaphor('shiny white blotches and strands').polarisedOnly, true, 'shiny white blotches are marked polarised only');

const both = dermoscopy.parseDermoscopyText('arborising vessels and pigment network');
eq(both.chips.map((chip) => chip.metaphor).join('|'), 'Arborising vessels|Pigment network', 'a combined sentence becomes two chips');
const ulcer = dermoscopy.parseDermoscopyText('arborising vessels, ulcerated');
eq(ulcer.chips[0].metaphor, 'Arborising vessels', 'the recognised term becomes a chip');
eq(ulcer.unmatched, 'ulcerated', 'unmatched words stay as written');
const starburst = dermoscopy.parseDermoscopyText('starburst pattern');
eq(starburst.chips[0].metaphor, 'Starburst pattern', 'starburst is recognised');
eq(starburst.chips[0].elements.join(','), '', 'starburst does not select both lines and pseudopods');
eq(starburst.chips[0].choiceRequired, true, 'starburst waits for a line or pseudopod choice');
const brown = dermoscopy.parseDermoscopyText('reticular brown lines');
eq(brown.chips[0].colours.join(','), 'Dark Brown', 'brown maps to Dark Brown');
eq(brown.chips[0].lineSubtypes.join(','), 'Reticular', 'reticular lines stay structured');
const oldFree = dermoscopy.parseDermoscopyText('Chaos');
eq(oldFree.chips.length, 0, 'an old free-text record stays unmatched');
eq(oldFree.unmatched, 'Chaos', 'the old wording is kept');
const oldMetaphor = dermoscopy.parseDermoscopyText('Arborising vessels');
eq(oldMetaphor.chips[0].metaphor, 'Arborising vessels', 'an old metaphor still opens as a chip');
const draft = dermoscopy.emptyDermoscopyDraft();
dermoscopy.applyMetaphorToDraft({ draft }, arborising);
has(dermoscopy.composeDermoscopyFinding({
    elements: ['vessels'],
    vesselMorph: ['Linear'],
    linearTypes: ['Serpentine'],
    vesselArrangements: ['Branched'],
    colours: ['Red'],
    metaphor: 'Arborising vessels',
    mapping: mappings['Arborising vessels']
}), 'Vessels; Vessels: Linear; Serpentine; Arrangement: Branched; Colour: Red (Arborising vessels)', 'a finding records the cascade and the metaphor');

eq(dermoscopy.correctDermoscopyMetaphor('pigment network').text, 'Lines: Reticular (brown)', 'Tab or Enter corrects pigment network to the analytic term');
eq(dermoscopy.correctDermoscopyMetaphor('chrysalids').text, mappings['Chrysalis / Shiny white streaks'], 'a former synonym is corrected to the analytic term');
eq(dermoscopy.correctDermoscopyMetaphor('ulcerated, arborising vessels').text, 'ulcerated, Vessels: Linear, serpentine, branched (red)', 'correction keeps unmatched words');
eq(dermoscopy.correctDermoscopyMetaphor('network'), null, 'network alone is not corrected');
eq(dermoscopy.suggestDermoscopyAnalytic('retic').includes('Reticular'), true, 'an analytic term shows matching options');
eq(dermoscopy.acceptDermoscopySuggestion('retic', 5, 'Reticular').text, 'Reticular', 'Tab or Enter accepts the analytic choice');
eq(dermoscopy.dermoscopySuggestionsFor('starburst pattern', 17).options.join('|'), 'Lines: Radial, circumferential (peripheral)|Pseudopods: circumferential (peripheral)', 'starburst offers the two analytic choices');
eq(dermoscopy.parseDermoscopyText('Chaos').unmatched, 'Chaos', 'unmatched words stay as written');
lacks(read('js/dermoscopy.js'), 'type="checkbox"', 'the dermoscopy editor has no tick boxes');
lacks(read('js/dermoscopy.js'), 'dermoscopy-cascade-panel', 'the tick-box cascade is removed');

const index = read('index.html');
has(index, 'js/dermoscopy.js', 'the dermoscopy script is on the chart page');
has(index, 'lesionDermoscopyEditor', 'the lesion form mounts the findings box');
has(read('js/chart.js'), 'inspLesionDermoscopyEditor', 'the inspector mounts the findings box');

if (failed) {
    console.error(failed + ' check(s) failed');
    process.exit(1);
}
console.log('All clinic-update checks passed.');
