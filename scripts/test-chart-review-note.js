/* Node checks: chart-review notes list today's plan/note plus lesion background. */
const management = require('../js/management.js');
global.formatLesionAddedNoteLines = management.formatLesionAddedNoteLines;
const {
    reviewEventIsToday,
    chartReviewTodayNotes,
    hasTodayReviewPlanEvent,
    chartReviewDisposition,
    chartReviewPlanLine,
    formatChartReviewLesionLines,
    formatChartReviewIdentityLines,
    formatChartReviewLesionBlock,
    formatChartReviewLesionsSection,
    clinicalNoteWithoutAreaPrep,
    generateEMRNotePlainText
} = require('../js/outputs.js');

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

const now = '2026-10-20T10:00:00.000Z';
const todayNote = { type: 'note', at: '2026-10-20T09:10:00.000Z', note: 'Morning review — desk to phone after 10' };
const yesterdayNote = { type: 'note', at: '2026-10-19T09:10:00.000Z', note: 'Old note from yesterday' };
const todayPlan = { type: 'plan', at: '2026-10-20T09:12:00.000Z', note: '', planAfter: 'No follow-up' };

eq(reviewEventIsToday('2026-10-20T01:00:00.000Z', now), true, 'same local day is today');
eq(reviewEventIsToday('2026-10-19T23:00:00.000Z', now), false, 'previous day is not today');

const noted = {
    id: 'L1',
    location: 'Right cheek',
    plan: 'Formally Book Excision Procedure',
    impression: 'BCC',
    macroscopic: '6mm nodule',
    dermoscopy: 'Arborising vessels',
    length: '6',
    width: '6',
    priorHistologyDiagnosis: 'Nodular BCC',
    priorHistologyResult: 'Incompletely excised nodular BCC',
    timeline: [yesterdayNote, todayNote]
};
eq(chartReviewTodayNotes(noted, now), ['Morning review — desk to phone after 10'], 'only today notes');
eq(chartReviewPlanLine(noted, now), '', 'note-only does not reprint the old exam plan');
eq(formatChartReviewLesionLines(noted, now), [], 'note-only lesion has no plan line');
const notedBlock = formatChartReviewLesionBlock(noted, 1, now);
const notedNotes = notedBlock.slice(notedBlock.indexOf('Notes'));
eq(notedNotes.startsWith('Notes\n'), true, 'today notes use one Notes heading');
eq(notedNotes.includes('— Morning review — desk to phone after 10'), true, 'the note line starts with the date');
eq(notedNotes.includes('\n\n'), false, 'notes sit against the lesion without a blank line');
eq(notedBlock.includes('\n\n    Notes'), false, 'there is no blank line before Notes');
eq(notedBlock.includes('Note: '), false, 'the old Note label is not used');
const twoNotes = {
    ...noted,
    id: 'L1b',
    timeline: [
        { type: 'note', at: '2026-10-20T09:10:00.000Z', note: 'First note' },
        { type: 'note', at: '2026-10-20T09:40:00.000Z', note: 'Second note' }
    ]
};
const twoBlock = formatChartReviewLesionBlock(twoNotes, 1, now);
const twoPart = twoBlock.slice(twoBlock.indexOf('Notes'));
eq((twoPart.match(/^Notes$/gm) || []).length, 1, 'two notes share one Notes heading');
eq(twoPart.includes('\n\n'), false, 'there is no blank line between notes');
eq(twoPart.indexOf('First note') < twoPart.indexOf('Second note'), true, 'notes stay in time order');
eq(formatChartReviewIdentityLines(noted).includes('Macroscopic: 6mm nodule'), false, 'identity leaves out macroscopic examination');
eq(formatChartReviewIdentityLines(noted).includes('Dermoscopic: Arborising vessels'), false, 'identity leaves out dermoscopy');
eq(formatChartReviewIdentityLines(noted).includes('Prior histology: Nodular BCC'), true, 'identity includes prior histology');
eq(formatChartReviewLesionBlock(noted, 1, now).includes('Macroscopic: 6mm nodule'), false, 'review block leaves out examination findings');
eq(formatChartReviewLesionBlock(noted, 1, now).includes('Arborising vessels'), false, 'review block leaves out dermoscopy');
eq(formatChartReviewLesionBlock(noted, 1, now).includes('Nodular BCC'), true, 'review block includes prior histology');
eq(formatChartReviewLesionBlock(noted, 1, now).includes('Old note from yesterday'), false, 'review block omits yesterday notes');
eq(formatChartReviewLesionBlock(noted, 1, now).includes('Right cheek'), true, 'review block names the site');

const nfa = {
    id: 'L2',
    location: 'Left forearm',
    resultPlan: 'no_followup',
    managementStatus: 'no_followup',
    clinicallyFinalisedAt: '2026-10-20T09:12:00.000Z',
    plan: 'Punch / Shave Biopsy',
    macroscopic: 'pink plaque',
    timeline: [todayPlan, todayNote]
};
eq(chartReviewDisposition(nfa), 'No further action', 'NFA disposition');
eq(hasTodayReviewPlanEvent(nfa, now), true, 'today plan event detected');
eq(chartReviewPlanLine(nfa, now), 'No further action', 'NFA plan line');
eq(
    formatChartReviewLesionLines(nfa, now),
    ['Plan: No further action'],
    'NFA plan line stays separate from the notes'
);

const further = {
    id: 'L3',
    location: 'Scalp',
    resultPlan: 'further_management',
    proposedPlan: 'excision',
    proposedPlanNote: 'Book 4mm margin',
    timeline: [{ type: 'plan', at: '2026-10-20T09:30:00.000Z', note: '' }]
};
eq(chartReviewPlanLine(further, now), 'Needs further management', 'further management without a proposed-plan helper');
global.formatProposedManagementPlan = (lesion) => 'Proposed: Excision — ' + (lesion.proposedPlanNote || '');
eq(chartReviewPlanLine(further, now), 'Proposed: Excision — Book 4mm margin', 'further management uses proposed plan when helper exists');
delete global.formatProposedManagementPlan;

const createdToday = {
    id: 'L4',
    location: 'Nose',
    createdAt: '2026-10-20T08:00:00.000Z',
    plan: 'Awaiting Assessment',
    timeline: []
};
eq(chartReviewPlanLine(createdToday, now), '', 'lesion documented today is not treated as reviewed');
eq(formatChartReviewLesionBlock(createdToday, 1, now), '', 'documented-today lesion is omitted until it is reviewed');

const reexcisionParent = {
    id: 'L6',
    location: 'Left forearm',
    managementStatus: 'no_followup',
    resultPlan: 'further_management',
    currentPlan: 'Episode complete · re-excision booked',
    timeline: [todayPlan]
};
eq(chartReviewDisposition(reexcisionParent), 'Episode complete · re-excision booked', 'closed parent keeps the re-excision reason');
eq(chartReviewPlanLine(reexcisionParent, now), 'Episode complete · re-excision booked', 'desk note uses the stored closure reason');

const topicalClear = {
    id: 'L7',
    location: 'Forehead',
    managementStatus: 'no_followup',
    currentPlan: 'Cleared at topical review',
    clinicallyFinalisedAt: '2026-10-20T09:12:00.000Z'
};
eq(chartReviewDisposition(topicalClear), 'Cleared at topical review', 'topical clearance is not called no further action');

const stale = {
    id: 'L5',
    location: 'Back',
    resultPlan: 'no_followup',
    managementStatus: 'no_followup',
    clinicallyFinalisedAt: '2026-10-01T09:00:00.000Z',
    timeline: [yesterdayNote]
};
eq(chartReviewPlanLine(stale, now), '', 'old NFA without today action is omitted');
eq(formatChartReviewLesionBlock(stale, 1, now), '', 'untouched lesion is omitted from the review section');

const section = formatChartReviewLesionsSection([noted, nfa], now);
eq(section.includes('=== LESIONS REVIEWED TODAY ==='), true, 'section heading');
eq(section.includes('Arborising'), false, 'section leaves out dermoscopy');
eq(section.includes('6mm nodule'), false, 'section leaves out macroscopic examination');
eq(section.includes('Examination'), false, 'section leaves out an examination heading');
eq(section.includes('— Morning review — desk to phone after 10'), true, 'section includes today note');
eq(section.includes('\n    Notes\n'), true, 'section uses one Notes heading');
eq(section.includes('Note: '), false, 'section does not use the old Note label');
eq(section.includes('Plan: No further action'), true, 'section includes today plan');

const signedParent = {
    id: 'P4',
    personId: 'person-1',
    spotNumber: 4,
    episodeNumber: 1,
    location: 'Left forearm',
    currentPlan: 'Episode complete · re-excision booked',
    timeline: [{ type: 'plan', at: now, planAfter: 'Episode complete · re-excision booked' }]
};
const bookedChild = {
    id: 'C4',
    personId: 'person-1',
    spotNumber: 4,
    episodeNumber: 2,
    priorLesionId: 'P4',
    location: 'Left forearm',
    createdAt: '2026-10-20T09:30:00.000Z',
    currentPlan: 'Re-excision planned',
    timeline: [{ type: 'plan', at: now, planAfter: 'Re-excision planned' }]
};
const grouped = formatChartReviewLesionsSection([signedParent, bookedChild, noted], now);
eq((grouped.match(/Lesion #/g) || []).length, 2, 'a reviewed spot is one lesion in the note');
eq(grouped.includes('Episode complete · re-excision booked'), true, 'the signed decision stays under that lesion');
eq(grouped.includes('Plan: Re-excision'), true, 'the latest episode plan stays under that lesion');
eq(grouped.includes('Spot'), false, 'the spot number is not written in the note');
eq(grouped.includes('4.00'), false, 'the episode code is not written in the note');

const phoneNote = [
    '=== PHONE CONSULT CLINICAL NOTE (10/12/2026) ===',
    '',
    '- Pre-Exam Sanitation: Couch sanitised, disposable liner fitted, dermatoscope disinfected.',
    '',
    '=== OPERATIVE NOTE ===',
    '',
    '- Anesthetic: Lignocaine administered.',
    '- Prep: Site prepped and draped in a sterile manner.',
    '- Prep: Skin prepped with chlorhexidine and draped in a sterile manner.',
    '- Findings: A 6mm lesion excised.',
    '    Notes',
    '    20 Oct, 07:10 pm — Patient mentioned sterilising the area at home'
].join('\n');
const cleaned = clinicalNoteWithoutAreaPrep(phoneNote);
eq(cleaned.includes('Pre-Exam Sanitation'), false, 'phone and chart review drop room sanitation');
eq(cleaned.includes('sterile manner'), false, 'phone and chart review drop sterilising the area');
eq(cleaned.includes('- Prep:'), false, 'phone and chart review drop the prep line');
eq(cleaned.includes('Anesthetic: Lignocaine'), true, 'the anaesthetic line stays');
eq(cleaned.includes('Findings: A 6mm lesion excised.'), true, 'the findings stay');
eq(cleaned.includes('sterilising the area at home'), true, 'a written note stays');
eq(cleaned.includes('=== PHONE CONSULT CLINICAL NOTE (10/12/2026) ==='), true, 'the phone heading stays');
eq(cleaned.includes('Consult type:'), false, 'the phone note does not repeat the consult type');

global.document = {
    querySelector: () => ({ value: 'Full skin check' }),
    getElementById: (id) => {
        if (id === 'fitzpatrick') return { value: 'Fitzpatrick Type II (Usually burns, tans minimally - White)' };
        if (id === 'lastSkinCheck') return { value: '12 months' };
        return null;
    }
};
global.patientConcerns = [];
global.procedureSession = {};
global.lesions = [];
global.isTopicalPlan = () => false;
global.sessionBiopsyCount = () => 0;
global.visitConsultTypeLabel = (type) => {
    const key = type || global.visitConsultType;
    if (key === 'phone') return 'Phone consult';
    if (key === 'chart_review') return 'Chart review';
    if (key === 'face_to_face') return 'Face to face';
    return '';
};
global.isRemoteOrDeskConsult = () => global.visitConsultType === 'phone' || global.visitConsultType === 'chart_review';
global.visitConsultType = 'phone';
const phoneGenerated = generateEMRNotePlainText();
eq(phoneGenerated.startsWith('=== PHONE CONSULT CLINICAL NOTE ('), true, 'a phone note keeps its heading');
eq(phoneGenerated.includes('Consult type:'), false, 'a phone note drops the consult type line');
eq(phoneGenerated.includes('Fitzpatrick'), false, 'a phone note leaves out Fitzpatrick');
eq(phoneGenerated.includes('Skin Phenotype'), false, 'a phone note leaves out skin phenotype');
eq(phoneGenerated.includes('EXAMINATION'), false, 'a phone note leaves out examination');
eq(phoneGenerated.includes('Consented Scope'), false, 'a phone note leaves out the examination scope');
global.visitConsultType = 'chart_review';
const reviewGenerated = generateEMRNotePlainText();
eq(reviewGenerated.startsWith('=== CHART REVIEW CLINICAL NOTE ('), true, 'a chart review keeps its heading');
eq(reviewGenerated.includes('Consult type:'), false, 'a chart review drops the consult type line');
eq(reviewGenerated.includes('Fitzpatrick'), false, 'a chart review leaves out Fitzpatrick');
eq(reviewGenerated.includes('Skin Phenotype'), false, 'a chart review leaves out skin phenotype');
eq(reviewGenerated.includes('EXAMINATION'), false, 'a chart review leaves out examination');
eq(reviewGenerated.includes('Consented Scope'), false, 'a chart review leaves out the examination scope');
global.visitConsultType = 'face_to_face';
global.isBedSanitised = true;
global.noPatientConcerns = false;
global.formatExamFindingsPlainText = () => '';
global.generateRegionalClearanceSummary = () => '';
global.generateHistologyResultEmrSection = () => '';
const faceGenerated = generateEMRNotePlainText();
eq(faceGenerated.startsWith('=== SKIN EXAMINATION CLINICAL NOTE ('), true, 'a face-to-face note keeps its heading');
eq(faceGenerated.includes('Pre-Exam Sanitation:'), true, 'a face-to-face note still records sanitation');
eq(faceGenerated.includes('Consult type:'), false, 'a face-to-face note has no consult type line');
eq(faceGenerated.includes('Skin Phenotype: Fitzpatrick Type II'), true, 'a face-to-face note still records Fitzpatrick');
eq(faceGenerated.includes('Examination: Full skin check performed as consented'), true, 'a face-to-face note still records the examination');

if (failed) {
    console.error('\n' + failed + ' failing check(s)');
    process.exit(1);
}
console.log('\nall chart-review note checks passed');
