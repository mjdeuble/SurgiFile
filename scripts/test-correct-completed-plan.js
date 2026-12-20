/* A completed parent can be corrected back to awaiting plan. The Manage lesion repeat stays closed. */
const vault = require('../js/lesion-vault.js');
const fs = require('fs');
const path = require('path');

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

global.vaultAuth = { username: 'doctor' };
global.isVaultLoggedIn = () => false;
global.renderManagedLesions = () => {};
global.updateCurrentCaseBanner = () => {};
global.showToast = () => {};
global.syncBillingFromLesion = async () => {};
global.escapeHtml = (str) => String(str ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[ch]));
global.lesionType = (lesion) => lesion?.type || '';
global.lesionLifecycleStatus = vault.lesionLifecycleStatus;
global.completedParentCanBeCorrected = vault.completedParentCanBeCorrected;
global.localStorage = { getItem: () => null, setItem() {} };
global.document = {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => []
};
const management = require('../js/management.js');

const managementSource = fs.readFileSync(path.join(__dirname, '../js/management.js'), 'utf8');
const chart = fs.readFileSync(path.join(__dirname, '../js/chart.js'), 'utf8');
eq(managementSource.includes("histoInlineButton('Change plan'"), true, 'Change plan stays on the unfinished lesion card');
eq(managementSource.includes('Further management is already open'), true, 'Manage lesion refuses a second further-management save');
eq(managementSource.includes('openCorrectCompletedPlan'), true, 'the completed parent offers Correct plan');
eq(chart.includes('editChartLesionPlan'), true, 'Change plan still opens the lesion plan');

(async () => {
    const parent = {
        id: 'P1',
        location: 'Back',
        histologyResult: 'BCC, excised',
        histologyDiagnosis: 'BCC',
        managementStatus: 'no_followup',
        resultPlan: 'further_management',
        currentPlan: 'Episode complete · Excision',
        linkedReexcisionId: 'C1',
        linkedChildId: 'C1',
        clinicallyFinalisedAt: '2026-12-01T00:00:00.000Z',
        billingRecordId: 'B-P1',
        billingLesionType: 'confirmed_bcc',
        history: [],
        timeline: []
    };
    const child = {
        id: 'C1',
        priorLesionId: 'P1',
        plan: 'Excision',
        managementStatus: 'planned_procedure',
        history: [],
        timeline: []
    };
    global.managedLesions = [parent, child];
    eq(vault.lesionHasAppliedFurtherManagement(parent), true, 'a linked parent already has further management');
    eq(vault.completedParentCanBeCorrected(parent), true, 'an unused child can be corrected');
    const parentReport = management.renderInspectorHistologyReport(parent, 'current', 1);
    eq(parentReport.includes('Correct plan'), true, 'the completed parent report offers Correct plan');
    const childCard = management.renderInspectorPlanCard(child);
    eq(childCard.includes('Change plan'), true, 'the unfinished linked lesion keeps Change plan');

    const repeat = await vault.recordHistologyOutcome('P1', '', 'further_management', '', {});
    eq(!!repeat?.alreadyOpen, true, 'saving further management again does not reopen the child');
    eq(global.managedLesions.filter((item) => item.priorLesionId === 'P1').length, 1, 'the repeat does not create a second child');
    eq(child.managementStatus, 'planned_procedure', 'the unused child stays as it was');

    const corrected = await vault.correctCompletedParentPlan('P1');
    eq(corrected.ok, true, 'the completed parent can be corrected');
    eq(parent.managementStatus, 'awaiting_plan', 'correction returns the parent to awaiting plan');
    eq(parent.currentPlan, 'Awaiting plan', 'the plan line waits for a new choice');
    eq(parent.linkedReexcisionId || '', '', 'the parent is unlinked');
    eq(parent.linkedChildId || '', '', 'the child link is cleared');
    eq(parent.resultPlan || '', '', 'the further-management plan is cleared');
    eq(parent.clinicallyFinalisedAt || '', '', 'clinical finalisation is cleared');
    eq(parent.histologyResult, 'BCC, excised', 'the result stays on the parent');
    eq(parent.billingRecordId, 'B-P1', 'billing stays on the original lesion');
    eq(parent.billingLesionType, 'confirmed_bcc', 'the original billing type stays');
    eq(child.priorLesionId || '', '', 'the unused child is unlinked');
    eq(child.managementStatus, 'no_followup', 'the unused child is closed');
    eq(vault.lesionLifecycleStatus(parent), 'awaiting_plan', 'the corrected parent is no longer completed');
    eq(vault.completedParentCanBeCorrected(parent), false, 'an open parent is not offered the correction again');

    const startedParent = {
        id: 'P2',
        histologyResult: 'SCC',
        managementStatus: 'no_followup',
        resultPlan: 'further_management',
        linkedReexcisionId: 'C2',
        linkedChildId: 'C2',
        billingRecordId: 'B-P2',
        history: [],
        timeline: []
    };
    const startedChild = {
        id: 'C2',
        priorLesionId: 'P2',
        managementStatus: 'current_case',
        history: [],
        timeline: []
    };
    global.managedLesions = [startedParent, startedChild];
    eq(vault.completedParentCanBeCorrected(startedParent), false, 'a started child blocks the correction');
    const startedReport = management.renderInspectorHistologyReport(startedParent, 'current', 1);
    eq(startedReport.includes('Correct plan'), false, 'a started child hides Correct plan');
    const refused = await vault.correctCompletedParentPlan('P2');
    eq(refused.ok, false, 'correction is refused once the child procedure has started');
    eq(refused.reason, 'started', 'the refusal names the started procedure');
    eq(startedParent.managementStatus, 'no_followup', 'the started parent stays completed');
    eq(startedParent.linkedReexcisionId, 'C2', 'the started child stays linked');
    eq(startedParent.billingRecordId, 'B-P2', 'the started parent keeps its bill');
    eq(startedChild.managementStatus, 'current_case', 'the started child is unchanged');

    const nfa = {
        id: 'P3',
        histologyResult: 'Naevus',
        managementStatus: 'no_followup',
        resultPlan: 'no_followup',
        currentPlan: 'No follow-up',
        clinicallyFinalisedAt: '2026-12-02T00:00:00.000Z',
        billingRecordId: 'B-P3',
        history: [],
        timeline: []
    };
    global.managedLesions = [nfa];
    const reopened = await vault.correctCompletedParentPlan('P3');
    eq(reopened.ok, true, 'no further action can be corrected');
    eq(nfa.managementStatus, 'awaiting_plan', 'no further action returns to awaiting plan');
    eq(nfa.billingRecordId, 'B-P3', 'no further action keeps billing on the same lesion');
    const correctedReport = management.renderInspectorHistologyReport(parent, 'current', 1);
    eq(correctedReport.includes('Correct plan'), false, 'the corrected parent no longer offers Correct plan');

    if (failed) {
        console.error(failed + ' failed');
        process.exit(1);
    }
    console.log('correct completed plan ok');
})().catch((err) => {
    console.error(err);
    process.exit(1);
});
