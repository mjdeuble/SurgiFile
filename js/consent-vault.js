/* Encrypted surgical consent snapshots for BP Premier copy / reprint.
   Kept for the clinic data-keep setting (14 days unless Clinic settings says otherwise). */

const CONSENT_DOC_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function consentKeepMs() {
    if (typeof clinicDataKeepSettings === 'function') return clinicDataKeepSettings().ms;
    return CONSENT_DOC_TTL_MS;
}

function consentDocFileName() {
    return typeof newOpaqueEncFileName === 'function'
        ? newOpaqueEncFileName('consent')
        : 'consent-' + Date.now() + '-' + Math.random().toString(16).slice(2) + '.json.enc';
}

function consentDocExpiresAt(fromIso) {
    const t = Date.parse(fromIso);
    const start = Number.isNaN(t) ? Date.now() : t;
    return new Date(start + consentKeepMs()).toISOString();
}

function consentDocIsExpired(doc) {
    const created = Date.parse(doc?.createdAt || '');
    if (!Number.isNaN(created)) return created + consentKeepMs() <= Date.now();
    const expiry = Date.parse(doc?.expiresAt || '');
    if (!Number.isNaN(expiry)) return expiry <= Date.now();
    return false;
}

function consentDocDaysLeft(doc) {
    const created = Date.parse(doc?.createdAt || '');
    const expiry = !Number.isNaN(created)
        ? created + consentKeepMs()
        : Date.parse(doc?.expiresAt || '');
    if (Number.isNaN(expiry)) return Math.round(consentKeepMs() / (24 * 60 * 60 * 1000));
    return Math.max(0, Math.ceil((expiry - Date.now()) / (24 * 60 * 60 * 1000)));
}

function findConsentDoc(id) {
    return (managedConsents || []).find((item) => String(item.id) === String(id)) || null;
}

function upsertConsentDocMemory(doc) {
    const idx = managedConsents.findIndex((item) => item.id === doc.id);
    if (idx === -1) managedConsents.unshift(doc);
    else managedConsents[idx] = doc;
    managedConsents.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

function adminConsentDocs() {
    const docs = (managedConsents || []).filter((item) => !consentDocIsExpired(item));
    if (hasCurrentPatient()) {
        return docs.filter((item) => item.chartId === currentPatient.chartId);
    }
    return docs;
}

async function writeManagedConsentDoc(doc) {
    if (!isVaultLoggedIn() || !doc?.id) return;
    if (typeof userLogIsActive === 'function' && userLogIsActive()) {
        await appendUserLogPut('consent', doc);
        return;
    }
    const dir = await getUserConsentsDir(vaultAuth.username, true);
    await writeOpaqueEncryptedJson(dir, doc, 'consent', vaultAuth.key);
}

async function deleteManagedConsentDocFile(doc) {
    if (!isVaultLoggedIn() || !doc) return false;
    if (typeof userLogIsActive === 'function' && userLogIsActive()) {
        if (!doc.id) return false;
        await appendUserLogDelete('consent', doc.id);
        return true;
    }
    if (!doc.fileName) return false;
    const dir = await getUserConsentsDir(vaultAuth.username, true);
    return await deleteTextFile(dir, doc.fileName);
}

async function deleteManagedConsentDoc(id) {
    const doc = findConsentDoc(id);
    if (!doc) return false;
    const ok = await deleteManagedConsentDocFile(doc);
    if (!ok) {
        if (typeof toastVaultDeleteFailure === 'function') toastVaultDeleteFailure('consents');
        return false;
    }
    managedConsents = managedConsents.filter((item) => String(item.id) !== String(id));
    if (typeof renderManagedLesions === 'function') renderManagedLesions();
    return true;
}

async function pruneExpiredConsentDocs() {
    const keep = [];
    let failed = 0;
    for (const doc of managedConsents.slice()) {
        if (!consentDocIsExpired(doc)) {
            keep.push(doc);
            continue;
        }
        const ok = await deleteManagedConsentDocFile(doc);
        if (ok) continue;
        keep.push(doc);
        failed += 1;
    }
    managedConsents = keep;
    if (failed && typeof toastVaultDeleteFailure === 'function') toastVaultDeleteFailure('consents');
}

async function loadManagedConsentsFromVault() {
    managedConsents = [];
    if (!isVaultLoggedIn()) return;
    const dir = await getUserConsentsDir(vaultAuth.username, true);
    if (typeof recoverIncompleteVaultWrites === 'function') await recoverIncompleteVaultWrites(dir);
    for await (const [name, handle] of dir.entries()) {
        if (handle.kind !== 'file' || !name.endsWith('.json.enc')) continue;
        try {
            const text = await handle.getFile().then((f) => f.text());
            const doc = await decryptJson(vaultAuth.key, JSON.parse(text));
            if (doc && doc.id) {
                doc.fileName = name;
                managedConsents.push(doc);
            }
        } catch (err) {
            console.warn('Skipped unreadable consent doc', name);
        }
        if (typeof vaultLoadTickFile === 'function') vaultLoadTickFile();
    }
    await pruneExpiredConsentDocs();
    if (typeof dedupeVaultRecordsById === 'function') {
        managedConsents = await dedupeVaultRecordsById(managedConsents, 'consent', dir);
    }
    if (typeof migrateIdentifyingEncFilenames === 'function') {
        await migrateIdentifyingEncFilenames(managedConsents, 'consent', dir, vaultAuth.key);
    }
    if (typeof migrateIdentifyingRecordIds === 'function') {
        await migrateIdentifyingRecordIds(managedConsents, 'consent', (doc) => writeManagedConsentDoc(doc));
    }
    managedConsents.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function saveGeneratedConsentDoc(data, plainText, printHtml) {
    if (!hasCurrentPatient()) return null;
    const text = String(plainText || '').trim();
    if (text.length < 40) return null;
    const patient = typeof sessionPatientSnapshot === 'function' ? sessionPatientSnapshot() : currentPatient;
    const chartId = patient.chartId || currentPatient.chartId;
    if (!chartId) return null;
    const now = new Date().toISOString();
    const procedures = Array.isArray(data?.procedures) ? data.procedures : [];
    const episodeRefs = typeof consentEpisodeRefs === 'function'
        ? consentEpisodeRefs(procedures, typeof managedLesions !== 'undefined' ? managedLesions : [])
        : [];
    const doc = {
        id: (typeof newOpaqueRecordId === 'function' ? newOpaqueRecordId('consent') : 'consent-' + Date.now()),
        chartId,
        patientName: patient.patientName || currentPatient.name || data?.name || '',
        patientDob: patient.patientDob || currentPatient.dob || data?.dob || '',
        clinician: patient.clinician || currentPatient.clinician || data?.doctor || '',
        createdAt: now,
        expiresAt: consentDocExpiresAt(now),
        plainText: text,
        printHtml: String(printHtml || ''),
        lesionIds: [...new Set(procedures.map((p) => p.lesionId).filter(Boolean).map(String))],
        episodeRefs,
        procedureId: episodeRefs.map((ref) => ref.procedureId).find(Boolean) || '',
        procedures: procedures.map((p) => ({
            lesionId: p.lesionId || '',
            procedureKind: p.procedureKind || '',
            location: p.location || '',
            diagnosis: p.diagnosis || ''
        })),
        fileName: consentDocFileName(),
        owner: (typeof vaultAuth !== 'undefined' && vaultAuth.username) || ''
    };
    upsertConsentDocMemory(doc);
    if (isVaultLoggedIn()) await writeManagedConsentDoc(doc);
    if (mgmtActiveFilter === 'notes' && typeof renderManagedLesions === 'function') renderManagedLesions();
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient() && typeof renderChartTreeSavedDocs === 'function') {
        renderChartTreeSavedDocs();
    }
    return doc;
}

function renderSavedConsentDocsQueue(docs) {
    const items = docs || adminConsentDocs();
    return `
        <section class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-2">
            <header class="px-4 py-3 bg-violet-50 border-b border-violet-200 flex flex-wrap justify-between items-center gap-2">
                <div>
                    <h3 class="text-sm font-bold text-slate-800">Saved consents</h3>
                    <p class="text-[11px] text-slate-500 mt-0.5">Generated surgical consent text for BP Premier copy or reprint. Kept for ${typeof clinicDataKeepPhrase === 'function' ? clinicDataKeepPhrase() : '14 days'}, then deleted. Email from BP Premier after paste.</p>
                </div>
                <span class="text-[11px] font-semibold text-slate-500">${items.length}</span>
            </header>
            <div class="divide-y divide-slate-100">
                ${items.length ? items.map(renderSavedConsentDocCard).join('') : '<p class="p-4 text-slate-400 italic text-sm">No saved consents in the last ' + (typeof clinicDataKeepPhrase === 'function' ? clinicDataKeepPhrase() : '14 days') + '.</p>'}
            </div>
        </section>`;
}

function renderSavedConsentDocCard(doc) {
    const when = typeof formatLesionWhen === 'function'
        ? formatLesionWhen(doc.createdAt)
        : (doc.createdAt || '');
    const days = consentDocDaysLeft(doc);
    const id = String(doc.id || '');
    const n = Array.isArray(doc.procedures) ? doc.procedures.length : 0;
    const sites = (doc.procedures || []).map((p) => p.location).filter(Boolean).slice(0, 3).join(', ');
    const idAttr = escapeHtml(id);
    return `
        <article class="p-4 space-y-2">
            <div class="flex flex-wrap justify-between gap-2">
                <div class="min-w-0">
                    <p class="text-sm font-semibold text-slate-800">${escapeHtml(doc.patientName || 'Unnamed patient')}</p>
                    <p class="text-xs text-slate-600">${escapeHtml(doc.patientDob || '')}${doc.clinician ? ' · ' + escapeHtml(doc.clinician) : ''}</p>
                    <p class="text-[11px] text-slate-500">Saved ${escapeHtml(when)} · kept ${days} more day${days === 1 ? '' : 's'} · ${n} procedure${n === 1 ? '' : 's'}${sites ? ' · ' + escapeHtml(sites) : ''}</p>
                </div>
                <span class="inline-flex items-center px-2 py-0.5 rounded bg-violet-100 text-violet-900 text-[10px] font-bold shrink-0">Consent</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
                <button type="button" data-consent-action="open" data-consent-id="${idAttr}" class="mgmt-action-btn">View</button>
                <button type="button" data-consent-action="copy" data-consent-id="${idAttr}" class="mgmt-action-btn mgmt-action-btn-primary">Copy for BP</button>
                <button type="button" data-consent-action="print" data-consent-id="${idAttr}" class="mgmt-action-btn">Print</button>
            </div>
        </article>`;
}

function openSavedConsentDoc(id) {
    const doc = findConsentDoc(id);
    if (!doc) {
        showToast('Saved consent not found.');
        return;
    }
    if (typeof openSavedDocumentInInspector === 'function' && openSavedDocumentInInspector('consent', doc.id)) {
        return;
    }
    const modal = document.getElementById('savedConsentModal');
    if (!modal) {
        showToast('Saved consent not found.');
        return;
    }
    const title = document.getElementById('savedConsentTitle');
    const meta = document.getElementById('savedConsentMeta');
    const body = document.getElementById('savedConsentBody');
    if (title) title.textContent = doc.patientName || 'Saved consent';
    if (meta) {
        const when = typeof formatLesionWhen === 'function' ? formatLesionWhen(doc.createdAt) : doc.createdAt;
        const n = Array.isArray(doc.procedures) ? doc.procedures.length : 0;
        meta.textContent = (doc.patientDob || '') + (when ? ' · Saved ' + when : '') + ' · ' + n + ' procedure' + (n === 1 ? '' : 's') + ' · Deletes after ' + (typeof clinicDataKeepPhrase === 'function' ? clinicDataKeepPhrase() : '14 days');
    }
    if (body) body.value = doc.plainText || '';
    modal.dataset.consentId = doc.id;
    modal.classList.remove('hidden');
}

function closeSavedConsentDoc() {
    const modal = document.getElementById('savedConsentModal');
    if (modal) {
        modal.classList.add('hidden');
        delete modal.dataset.consentId;
    }
}

function copySavedConsentDoc(id) {
    const doc = findConsentDoc(id) || findConsentDoc(document.getElementById('savedConsentModal')?.dataset.consentId);
    if (!doc) {
        showToast('Saved consent not found.');
        return;
    }
    if (!String(doc.plainText || '').trim()) {
        showToast('No consent text was saved.');
        return;
    }
    copyTextToClipboard(doc.plainText, 'Consent copied for BP Premier.');
}

function copySavedConsentDocFromModal() {
    copySavedConsentDoc(document.getElementById('savedConsentModal')?.dataset.consentId);
}

function printSavedConsentDoc(id) {
    const doc = findConsentDoc(id) || findConsentDoc(document.getElementById('savedConsentModal')?.dataset.consentId);
    if (!doc) {
        showToast('Saved consent not found.');
        return;
    }
    const html = String(doc.printHtml || '').trim()
        || ('<pre style="white-space:pre-wrap;font-family:system-ui,sans-serif;font-size:12px;padding:16px;">'
            + String(doc.plainText || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            + '</pre><script>window.onload=function(){window.print();}</script>');
    if (!String(doc.plainText || '').trim() && !String(doc.printHtml || '').trim()) {
        showToast('No consent content was saved.');
        return;
    }
    const printWin = window.open('', '_blank', 'width=850,height=950');
    if (printWin) {
        printWin.document.open();
        printWin.document.write(html);
        printWin.document.close();
        return;
    }
    showToast('Unable to open print window. Please check popup permissions.');
}

function printSavedConsentDocFromModal() {
    printSavedConsentDoc(document.getElementById('savedConsentModal')?.dataset.consentId);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        consentKeepMs,
        consentDocIsExpired,
        consentDocDaysLeft
    };
}
