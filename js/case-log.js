/* De-identified case cards, written when a finished chart is removed.
   One encrypted file per month, in the user's case-log folder.
   Sign-in, tidy, and lesion save do not read this folder. */

const CASE_LOG_DIR = 'case-log';
const CASE_LOG_FIELDS = ['caseId', 'age', 'sex', 'site', 'clinicalDiagnosis', 'procedure', 'histology'];

let caseLogPending = null;

function caseLogFileName(month) {
    return String(month || '') + '.json.enc';
}

function caseLogProcedureIso(lesion) {
    return lesion?.procedureCompletedAt
        || lesion?.excisionFinalisedAt
        || lesion?.histologyAt
        || lesion?.updatedAt
        || lesion?.createdAt
        || '';
}

function caseLogMonthKey(iso) {
    const t = Date.parse(iso || '');
    if (Number.isNaN(t)) return '';
    const d = new Date(t);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return d.getFullYear() + '-' + month;
}

function caseLogDobParts(dob) {
    const text = String(dob || '').trim();
    const labelled = text.match(/(\d{1,2})\D+(\d{1,2})\D+(\d{4})/);
    if (labelled) {
        return { day: Number(labelled[1]), month: Number(labelled[2]), year: Number(labelled[3]) };
    }
    const digits = text.replace(/\D/g, '');
    if (digits.length < 8) return null;
    return { day: Number(digits.slice(0, 2)), month: Number(digits.slice(2, 4)), year: Number(digits.slice(4, 8)) };
}

function caseLogAgeYears(dob, atIso) {
    const parts = caseLogDobParts(dob);
    const at = new Date(atIso || '');
    if (!parts || Number.isNaN(at.getTime())) return null;
    if (!parts.day || !parts.month || parts.year < 1900) return null;
    let age = at.getFullYear() - parts.year;
    if (at.getMonth() + 1 < parts.month || (at.getMonth() + 1 === parts.month && at.getDate() < parts.day)) age -= 1;
    if (age < 0 || age > 120) return null;
    return age;
}

function caseLogCaseId(lesion) {
    const id = String(lesion?.id || '').trim();
    if (!id || id.includes('|') || id.includes('@')) return '';
    return id;
}

function caseLogProcedureLabel(lesion) {
    if (typeof lesionOwnProcedureKind === 'function') {
        const kind = String(lesionOwnProcedureKind(lesion) || '').trim();
        if (kind) return kind;
    }
    return String(lesion?.procedure || lesion?.biopsyType || lesion?.type || lesion?.plan || '').trim();
}

function caseLogHistology(lesion) {
    const diagnosis = String(lesion?.histologyDiagnosis || '').trim();
    if (diagnosis) return diagnosis;
    return String(lesion?.histologyResult || '').trim().slice(0, 240);
}

function caseLogCard(lesion, chart) {
    const caseId = caseLogCaseId(lesion);
    if (!lesion || !caseId) return null;
    const at = caseLogProcedureIso(lesion);
    const sex = typeof normalizePatientGender === 'function'
        ? normalizePatientGender(chart?.gender || lesion.gender || '')
        : '';
    return {
        caseId,
        age: caseLogAgeYears(chart?.dob || lesion.patientDob || '', at),
        sex,
        site: String(lesion.location || '').trim(),
        clinicalDiagnosis: String(lesion.impression || '').trim(),
        procedure: caseLogProcedureLabel(lesion),
        histology: caseLogHistology(lesion)
    };
}

function caseLogCardsForChart(chart, lesions) {
    return (lesions || []).map((lesion) => caseLogCard(lesion, chart)).filter(Boolean);
}

function caseLogBundlesToMonths(bundles, removedAt) {
    const groups = {};
    (bundles || []).forEach((bundle) => {
        const cards = caseLogCardsForChart(bundle && bundle.chart, bundle && bundle.lesions);
        cards.forEach((card) => {
            const lesion = (bundle.lesions || []).find((item) => caseLogCaseId(item) === card.caseId);
            const month = caseLogMonthKey(caseLogProcedureIso(lesion)) || caseLogMonthKey(removedAt);
            if (!month) return;
            if (!groups[month]) groups[month] = [];
            groups[month].push(card);
        });
    });
    return groups;
}

function caseLogMergeCases(existing, incoming) {
    const byId = new Map();
    (existing || []).forEach((card) => {
        if (card && card.caseId) byId.set(String(card.caseId), card);
    });
    (incoming || []).forEach((card) => {
        if (card && card.caseId) byId.set(String(card.caseId), card);
    });
    return Array.from(byId.values());
}

function caseLogSameWording(card) {
    const clinical = String(card?.clinicalDiagnosis || '').trim().toLowerCase();
    const histology = String(card?.histology || '').trim().toLowerCase();
    return !!(clinical && histology && clinical === histology);
}

async function persistCaseLogMonths(groups, store) {
    const months = Object.keys(groups || {}).sort();
    for (const month of months) {
        const name = caseLogFileName(month);
        let existing = [];
        const raw = await store.readText(name);
        if (raw) {
            const body = await decryptJson(store.key, JSON.parse(raw));
            existing = body && Array.isArray(body.cases) ? body.cases : [];
        }
        const cases = caseLogMergeCases(existing, groups[month]);
        const envelope = await encryptJson(store.key, { v: 1, month, cases });
        await store.writeText(name, JSON.stringify(envelope));
    }
}

async function caseLogStoreForDir(dir) {
    return {
        key: vaultAuth.key,
        async readText(name) {
            try {
                return await readTextFile(dir, name);
            } catch (err) {
                if (err && (err.name === 'NotFoundError' || err.name === 'NotFound')) return '';
                throw err;
            }
        },
        async writeText(name, text) {
            await writeTextFile(dir, name, text);
        }
    };
}

async function getCaseLogDir(create) {
    const userDir = await getUserDir(vaultAuth.username, true);
    return userDir.getDirectoryHandle(CASE_LOG_DIR, { create: !!create });
}

function beginCaseLogBatch() {
    caseLogPending = [];
}

function queueRemovedChartForCaseLog(chart, lesions) {
    const entry = { chart: chart || null, lesions: (lesions || []).slice() };
    if (caseLogPending) {
        caseLogPending.push(entry);
        return Promise.resolve();
    }
    return writeCaseLogBundles([entry]);
}

async function flushCaseLogBatch() {
    const entries = caseLogPending || [];
    caseLogPending = null;
    if (!entries.length) return;
    await writeCaseLogBundles(entries);
}

async function writeCaseLogBundles(bundles) {
    if (!bundles || !bundles.length) return;
    if (typeof isVaultLoggedIn !== 'function' || !isVaultLoggedIn()) return;
    if (typeof getUserDir !== 'function' || typeof vaultAuth === 'undefined' || !vaultAuth.key) return;
    const grouped = caseLogBundlesToMonths(bundles, new Date().toISOString());
    if (!Object.keys(grouped).length) return;
    const dir = await getCaseLogDir(true);
    await persistCaseLogMonths(grouped, await caseLogStoreForDir(dir));
}

async function loadCaseLogCases() {
    if (typeof isVaultLoggedIn !== 'function' || !isVaultLoggedIn()) return [];
    let dir = null;
    try {
        dir = await getCaseLogDir(false);
    } catch (err) {
        return [];
    }
    if (!dir) return [];
    const cases = [];
    for await (const [name, handle] of dir.entries()) {
        if (!handle || handle.kind !== 'file' || !name.endsWith('.json.enc')) continue;
        try {
            const text = await handle.getFile().then((file) => file.text());
            const body = await decryptJson(vaultAuth.key, JSON.parse(text));
            (body && body.cases ? body.cases : []).forEach((card) => {
                if (card && card.caseId) cases.push(card);
            });
        } catch (err) {
            console.warn('Skipped unreadable case log file', name);
        }
    }
    return cases;
}

function caseLogSummary(cases) {
    const list = cases || [];
    const withHistology = list.filter((card) => String(card.histology || '').trim()).length;
    return {
        total: list.length,
        withHistology,
        withoutHistology: list.length - withHistology,
        sameWording: list.filter(caseLogSameWording).length
    };
}

function renderCaseLogTable(cases) {
    const summary = caseLogSummary(cases);
    const rows = (cases || []).map((card) => {
        const sex = typeof patientGenderLabel === 'function' ? (patientGenderLabel(card.sex) || '') : (card.sex || '');
        return `<tr>
            <td class="p-2">${card.age == null ? '' : String(card.age)}</td>
            <td class="p-2">${escapeHtml(sex)}</td>
            <td class="p-2">${escapeHtml(card.site || '')}</td>
            <td class="p-2">${escapeHtml(card.clinicalDiagnosis || '')}</td>
            <td class="p-2">${escapeHtml(card.procedure || '')}</td>
            <td class="p-2">${escapeHtml(card.histology || '')}</td>
        </tr>`;
    }).join('');
    const empty = summary.total
        ? ''
        : '<p class="text-sm text-slate-500">No removed charts are in the case log yet. A case is written when a finished chart is removed.</p>';
    return `
        <p class="text-[12px] text-slate-600">${summary.total} cases. ${summary.withHistology} with histology. ${summary.withoutHistology} without histology. ${summary.sameWording} use the same wording for the clinical diagnosis and the histology.</p>
        ${empty}
        ${summary.total ? `<div class="overflow-auto max-h-[60vh] border border-slate-200 rounded-lg">
            <table class="w-full text-left text-[12px]">
                <thead class="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr><th class="p-2">Age</th><th class="p-2">Sex</th><th class="p-2">Site</th><th class="p-2">Clinical diagnosis</th><th class="p-2">Procedure</th><th class="p-2">Histology</th></tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>` : ''}`;
}

async function openCaseLogModal() {
    if (typeof isVaultLoggedIn !== 'function' || !isVaultLoggedIn()) {
        if (typeof showToast === 'function') showToast('Sign in to open the case log.');
        return;
    }
    const modal = document.getElementById('caseLogModal');
    const body = document.getElementById('caseLogBody');
    if (!modal || !body) return;
    body.innerHTML = '<p class="text-sm text-slate-500">Opening the case log…</p>';
    modal.classList.remove('hidden');
    try {
        const cases = await loadCaseLogCases();
        body.innerHTML = renderCaseLogTable(cases);
    } catch (err) {
        body.innerHTML = '<p class="text-sm text-red-700">The case log could not be opened.</p>';
        console.warn('Could not open the case log', err);
    }
}

function closeCaseLogModal() {
    const modal = document.getElementById('caseLogModal');
    if (modal) modal.classList.add('hidden');
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CASE_LOG_DIR,
        CASE_LOG_FIELDS,
        caseLogFileName,
        caseLogMonthKey,
        caseLogAgeYears,
        caseLogCard,
        caseLogCardsForChart,
        caseLogBundlesToMonths,
        caseLogMergeCases,
        caseLogSummary,
        caseLogSameWording,
        persistCaseLogMonths
    };
}
