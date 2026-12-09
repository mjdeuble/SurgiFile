/* Node checks: optional idle lock, and the unlock snapshot that puts a chart back. */
const {
    clinicIdleLockSettings,
    emptyClinicProfile,
    DEFAULT_IDLE_LOCK_MINUTES,
    MAX_IDLE_LOCK_MINUTES
} = require('../js/clinic-profile.js');
const {
    normalizeWorkspaceResume,
    normalizeWorkspaceField,
    unlockReturnsToChartPage,
    applyWorkspaceFieldRecord
} = require('../js/chart-vault.js');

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

const defaults = emptyClinicProfile();
eq(defaults.idleLockEnabled, true, 'idle lock stays on until turned off');
eq(defaults.idleLockMinutes, DEFAULT_IDLE_LOCK_MINUTES, 'default lock time is 15 minutes');

const unset = clinicIdleLockSettings({});
eq(unset.enabled, true, 'a clinic file without the setting still locks');
eq(unset.minutes, 15, 'missing minutes stay at 15');
eq(unset.ms, 15 * 60 * 1000, '15 minutes in milliseconds');

const off = clinicIdleLockSettings({ idleLockEnabled: false, idleLockMinutes: 15 });
eq(off.enabled, false, 'the lock can be turned off');
eq(off.ms, 0, 'a disabled lock does not schedule a timer');

const custom = clinicIdleLockSettings({ idleLockEnabled: true, idleLockMinutes: 45 });
eq(custom.minutes, 45, 'the lock time is the saved number of minutes');
eq(custom.ms, 45 * 60 * 1000, 'custom minutes become the timer');

eq(clinicIdleLockSettings({ idleLockMinutes: 0 }).minutes, 1, 'zero minutes is raised to one');
eq(clinicIdleLockSettings({ idleLockMinutes: 999 }).minutes, MAX_IDLE_LOCK_MINUTES, 'minutes are capped');
eq(clinicIdleLockSettings({ idleLockMinutes: 'nope' }).minutes, 15, 'a bad minute value falls back to 15');

const resume = normalizeWorkspaceResume({
    chartId: 'chart-1',
    workspaceTab: 'skin-check',
    selectedLesionId: 'lesion-9',
    visitSection: 'risks',
    openModals: ['lesionModal', 'authModal', 'passwordUpgradeModal'],
    fields: [
        { id: 'lesionMacroscopic', type: 'text', value: 'pink nodule', checked: false },
        { id: 'authPassword', type: 'password', value: 'secret', checked: false },
        { id: 'exExcludeMelanoma', type: 'checkbox', value: 'on', checked: true }
    ]
});
eq(resume.chartId, 'chart-1', 'resume keeps the open chart');
eq(resume.workspaceTab, 'skin-check', 'resume keeps the page');
eq(resume.selectedLesionId, 'lesion-9', 'resume keeps the selected lesion');
eq(resume.visitSection, 'risks', 'resume keeps the history section');
eq(resume.openModals.join(','), 'lesionModal', 'resume does not reopen the sign-in or password dialogs');
eq(resume.fields.map((field) => field.id).join(','), 'lesionMacroscopic,exExcludeMelanoma', 'resume drops the password field');
eq(normalizeWorkspaceResume({ chartId: '', workspaceTab: 'history' }), null, 'no chart means no page to restore');
eq(normalizeWorkspaceResume({ chartId: 'chart-1', workspaceTab: 'billing' }).workspaceTab, 'management', 'an unknown page falls back inside the chart');
eq(normalizeWorkspaceField({ id: 'note', type: 'password', value: 'x' }), null, 'password fields are not restored');

eq(unlockReturnsToChartPage('chart', null), true, 'an open chart is not sent to the practice board');
eq(unlockReturnsToChartPage(false, resume), true, 'a saved page is restored even if the visit was not active');
eq(unlockReturnsToChartPage(false, null), false, 'no chart still opens on the practice board');

const box = { type: 'checkbox', value: '', checked: false };
eq(applyWorkspaceFieldRecord(box, { id: 'exExcludeMelanoma', type: 'checkbox', value: 'on', checked: true }), true, 'a checkbox can be restored');
eq(box.checked, true, 'the checkbox comes back ticked');
const text = { type: 'text', value: '' };
applyWorkspaceFieldRecord(text, { id: 'lesionMacroscopic', type: 'text', value: 'pink nodule', checked: false });
eq(text.value, 'pink nodule', 'typed text comes back');

if (failed) {
    console.error(failed + ' check(s) failed');
    process.exit(1);
}
console.log('idle lock checks passed');
