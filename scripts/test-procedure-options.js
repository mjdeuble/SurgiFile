/* Punch, shave, deep saucerisation, and curette are separate plans, with matching consent. */
const fs = require('fs');
const path = require('path');
const skin = require('../js/skin-check.js');
const vault = require('../js/lesion-vault.js');
const consent = require('../js/consent.js');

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

const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const chart = fs.readFileSync(path.join(__dirname, '..', 'js/chart.js'), 'utf8');

eq(index.includes('value="Punch Biopsy"'), true, 'the exam plan lists punch biopsy');
eq(index.includes('value="Shave Biopsy"'), true, 'the exam plan lists shave biopsy');
eq(index.includes('value="Deep Saucerisation"'), true, 'the exam plan lists deep saucerisation');
eq(index.includes('value="Curette / Diathermy"'), true, 'the exam plan lists curette / diathermy');
eq(index.includes('value="Punch / Shave Biopsy"'), false, 'the combined punch / shave plan is gone');
eq(index.includes('Shave / Deep Saucerisation'), false, 'shave and deep saucerisation are not one radio');
eq(chart.includes('value="Punch / Shave Biopsy"'), false, 'the inspector does not offer the combined biopsy plan');
eq(chart.includes('name="inspBiopsyType"'), false, 'the inspector does not nest technique radios under one plan');

eq(skin.isPunchShaveBiopsyPlan('Punch Biopsy'), true, 'punch biopsy is a biopsy plan');
eq(skin.isPunchShaveBiopsyPlan('Shave Biopsy'), true, 'shave biopsy is a biopsy plan');
eq(skin.isPunchShaveBiopsyPlan('Deep Saucerisation'), true, 'deep saucerisation is a biopsy plan');
eq(skin.isPunchShaveBiopsyPlan('Punch / Shave Biopsy'), true, 'the old combined plan is still recognised');
eq(skin.isCuretteDiathermyPlan('Curette / Diathermy'), true, 'curette / diathermy is its own plan');
eq(skin.isPunchShaveBiopsyPlan('Curette / Diathermy'), false, 'curette / diathermy is not a biopsy subset');

eq(skin.examPlanSelectValue({ plan: 'Punch / Shave Biopsy', biopsyType: 'Punch Biopsy', type: 'punch' }), 'Punch Biopsy', 'an old punch record opens as punch biopsy');
eq(skin.examPlanSelectValue({ plan: 'Punch / Shave Biopsy', biopsyType: 'Shave / Deep Saucerisation Biopsy', type: 'shave' }), 'Shave Biopsy', 'an old combined shave record opens as shave biopsy');
eq(skin.examPlanSelectValue({ plan: 'Deep Saucerisation', biopsyType: 'Deep Saucerisation', type: 'shave' }), 'Deep Saucerisation', 'deep saucerisation stays its own plan');
eq(skin.biopsyTypeForPlan('Shave Biopsy'), 'Shave Biopsy', 'shave saves as shave');
eq(skin.biopsyTypeForPlan('Deep Saucerisation'), 'Deep Saucerisation', 'deep saucerisation saves as deep saucerisation');
eq(skin.lesionTypeForPlan('Curette / Diathermy'), 'curette', 'curette / diathermy is its own lesion type');

eq(vault.lesionType({ plan: 'Deep Saucerisation', biopsyType: 'Deep Saucerisation' }), 'shave', 'deep saucerisation stays a shave-type procedure');
eq(vault.lesionType({ plan: 'Curette / Diathermy', biopsyType: 'Curette / Diathermy' }), 'curette', 'curette / diathermy derives its own type');
eq(vault.deriveLesionStatusFromPlan({ plan: 'Deep Saucerisation' }), 'planned_procedure', 'deep saucerisation is a planned procedure');
eq(vault.deriveLesionStatusFromPlan({ plan: 'Curette / Diathermy' }), 'planned_procedure', 'curette / diathermy is a planned procedure');
eq(vault.isVerbalConsentBiopsyType('Deep Saucerisation'), true, 'deep saucerisation uses verbal consent');
eq(vault.isVerbalConsentBiopsyType('Curette / Diathermy'), true, 'curette / diathermy uses verbal consent');
eq(vault.lesionConsentRequirement({ type: 'curette' }), 'verbal', 'curette requires verbal consent');

eq(skin.shouldPromptVerbalConsent({ consentStatus: 'verbal' }, 'Shave Biopsy'), false, 'a consented shave is not prompted again');
eq(skin.shouldPromptVerbalConsent({ consentStatus: '' }, 'Shave Biopsy'), true, 'an unconsented shave is prompted');
eq(skin.shouldPromptVerbalConsent({ consentStatus: 'verbal' }, 'Punch Biopsy'), false, 'a consented punch is not prompted again');

const shaveRisks = consent.consentRisksForProcedureKind('shave').join(' ');
const saucerRisks = consent.consentRisksForProcedureKind('saucerisation').join(' ');
const punchRisks = consent.consentRisksForProcedureKind('punch').join(' ');
const curetteRisks = consent.consentRisksForProcedureKind('curette').join(' ');
eq(shaveRisks.includes('shave biopsy'), true, 'shave consent names the shave');
eq(saucerRisks.includes('deep saucerisation'), true, 'saucerisation consent names deep saucerisation');
eq(saucerRisks.includes('deeper wound'), true, 'saucerisation consent includes the deeper wound');
eq(punchRisks.includes('punch biopsy'), true, 'punch consent names the punch');
eq(curetteRisks.includes('curette and diathermy'), true, 'curette consent names curette and diathermy');
eq(curetteRisks.includes('pacemaker'), true, 'curette consent includes the diathermy pacemaker risk');
eq(shaveRisks === saucerRisks, false, 'shave and deep saucerisation do not share one risk list');
eq(consent.consentProcedureName('saucerisation'), 'Deep saucerisation', 'the consent form names deep saucerisation');
eq(consent.consentProcedureName('curette'), 'Curette / diathermy', 'the consent form names curette / diathermy');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('procedure options ok');
