/* One clinic keep setting covers finished charts, notes, consents, and processed bills. */
const profile = require('../js/clinic-profile.js');
const notes = require('../js/note-vault.js');
const consents = require('../js/consent-vault.js');
const billing = require('../js/billing-vault.js');
const charts = require('../js/chart-vault.js');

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

const day = 24 * 60 * 60 * 1000;
const now = Date.now();
eq(charts.chartIdleKeepMs(), 14 * day, 'finished charts are kept 14 days by default');
eq(consents.consentKeepMs(), 14 * day, 'consents are kept 14 days by default');
eq(billing.billingProcessedKeepMs(), 14 * day, 'processed bills are kept 14 days by default');
eq(notes.visitNoteKeepMs(), 14 * day, 'notes are kept 14 days by default');

const consent = {
    createdAt: new Date(now - (10 * day)).toISOString(),
    expiresAt: new Date(now - (3 * day)).toISOString()
};
eq(consents.consentDocIsExpired(consent), false, 'a consent inside the keep window stays after an old expiry');
const oldConsent = {
    createdAt: new Date(now - (20 * day)).toISOString(),
    expiresAt: new Date(now + day).toISOString()
};
eq(consents.consentDocIsExpired(oldConsent), true, 'a consent older than the keep window is removed even if its stored expiry is later');

const bill = {
    status: 'processed',
    processedAt: new Date(now - (10 * day)).toISOString(),
    expiresAt: new Date(now - day).toISOString()
};
eq(billing.billingIsProcessedExpired(bill), false, 'a processed bill inside the keep window stays');
const oldBill = {
    status: 'processed',
    processedAt: new Date(now - (20 * day)).toISOString(),
    expiresAt: new Date(now + day).toISOString()
};
eq(billing.billingIsProcessedExpired(oldBill), true, 'a processed bill older than the keep window is removed');
eq(billing.billingIsProcessedExpired({ status: 'awaiting', processedAt: new Date(now - (40 * day)).toISOString() }), false, 'an open bill is not removed by the keep timer');

global.clinicDataKeepSettings = () => profile.clinicDataKeepSettings({ dataKeepDays: 30 });
eq(charts.chartIdleKeepMs(), 30 * day, 'the chart timer follows the clinic setting');
eq(consents.consentKeepMs(), 30 * day, 'the consent timer follows the clinic setting');
eq(billing.billingProcessedKeepMs(), 30 * day, 'the billing timer follows the clinic setting');
eq(consents.consentDocIsExpired(oldConsent), false, 'raising the keep setting keeps a 20-day-old consent');
delete global.clinicDataKeepSettings;

const stored = profile.emptyClinicProfile();
eq(stored.dataKeepDays, 14, 'a new clinic profile stores 14 keep days');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('data keep checks passed');
