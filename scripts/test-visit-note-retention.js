/* Visit notes follow the clinic keep setting. The default is 14 days from the day they were written. */
const profile = require('../js/clinic-profile.js');
const {
    VISIT_NOTE_TTL_MS,
    visitNoteKeepMs,
    visitNoteIsExpired,
    extendVisitNoteRetention,
    visitNoteDaysLeft
} = require('../js/note-vault.js');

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
eq(profile.DEFAULT_DATA_KEEP_DAYS, 14, 'the clinic keep default is 14 days');
eq(VISIT_NOTE_TTL_MS, 14 * day, 'visit notes fall back to 14 days');
eq(visitNoteKeepMs(), 14 * day, 'without a clinic setting the keep is 14 days');

const recent = {
    createdAt: new Date(now - (10 * day)).toISOString(),
    expiresAt: new Date(now - (3 * day)).toISOString()
};
eq(visitNoteIsExpired(recent, now), false, 'a note inside 14 days is kept after its old expiry');
eq(extendVisitNoteRetention(recent), true, 'the stored expiry is extended');
eq(Date.parse(recent.expiresAt), Date.parse(recent.createdAt) + (14 * day), 'the new expiry is 14 days from the day it was written');
eq(extendVisitNoteRetention(recent), false, 'a second pass leaves the extended expiry alone');

const old = {
    createdAt: new Date(now - (20 * day)).toISOString(),
    expiresAt: new Date(now - (13 * day)).toISOString()
};
eq(visitNoteIsExpired(old, now), true, 'a note older than 14 days is expired');
eq(visitNoteDaysLeft(recent) > 0 && visitNoteDaysLeft(recent) <= 14, true, 'days remaining follow the 14-day window');

global.clinicDataKeepSettings = () => profile.clinicDataKeepSettings({ dataKeepDays: 45 });
const custom = {
    createdAt: new Date(now - (20 * day)).toISOString(),
    expiresAt: new Date(now - (13 * day)).toISOString()
};
eq(visitNoteKeepMs(), 45 * day, 'clinic settings can keep notes for 45 days');
eq(visitNoteIsExpired(custom, now), false, 'a 20-day-old note is kept when the setting is 45 days');
eq(extendVisitNoteRetention(custom), true, 'the stored expiry follows the clinic setting');
eq(Date.parse(custom.expiresAt), Date.parse(custom.createdAt) + (45 * day), 'the extended expiry uses the clinic setting');
delete global.clinicDataKeepSettings;

const clamped = profile.clinicDataKeepSettings({ dataKeepDays: 900 });
eq(clamped.days, 365, 'keep days cannot go past a year');
eq(profile.clinicDataKeepSettings({ dataKeepDays: 0 }).days, 1, 'keep days cannot be zero');
eq(profile.clinicDataKeepSettings({}).days, 14, 'a missing keep setting uses 14 days');
eq(profile.clinicDataKeepPhrase({ dataKeepDays: 1 }), '1 day', 'one day is singular');

const stampedOnly = { expiresAt: new Date(now - day).toISOString() };
eq(visitNoteIsExpired(stampedOnly, now), true, 'a note with no written date still follows its stored expiry');
eq(extendVisitNoteRetention(stampedOnly), false, 'a note with no written date is not given a new expiry');

if (failed) {
    console.error(failed + ' failed');
    process.exit(1);
}
console.log('visit note retention checks passed');
