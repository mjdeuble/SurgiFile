/* Patient chart: BP-style text tree, consult-type gate, session toolbar, lesion inspector. */

let selectedChartLesionId = '';
let inspectorRenderedLesionId = '';
let inspectorRenderedMode = '';
let inspectorPaneMode = 'view';
let inspectorFormLesionId = '';
let inspectorFormFocus = '';
let inspectorAdviceKind = 'print';
let manageLesionUiSource = 'modal';
let selectedPracticeDoc = null;
let selectedChartSavedDoc = null;

function chartLesions() {
    if (!hasCurrentPatient()) return [];
    const chartId = currentPatient.chartId;
    const map = new Map();
    managedLesions.forEach((item) => {
        const onChart = typeof lesionBelongsToOpenChart === 'function'
            ? lesionBelongsToOpenChart(item)
            : lesionChartId(item) === chartId;
        if (onChart) map.set(String(item.id), item);
    });
    lesions.forEach((item) => {
        const id = String(item.id);
        const onChart = typeof lesionBelongsToOpenChart === 'function'
            ? lesionBelongsToOpenChart(item)
            : (typeof lesionChartId === 'function' ? lesionChartId(item) === chartId : false);
        if (!onChart) return;
        const existing = map.get(id);
        map.set(id, existing ? { ...existing, ...item } : item);
    });
    return Array.from(map.values()).sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
}

function clinicalChartLesions() {
    const items = typeof chartLesions === 'function' ? chartLesions() : [];
    return items.filter((item) => !(typeof lesionIsHiddenByReexcisionLink === 'function' && lesionIsHiddenByReexcisionLink(item)));
}

function chartTreeLesions() {
    const items = typeof clinicalChartLesions === 'function' ? clinicalChartLesions() : [];
    return items.filter((item) => {
        if (typeof isClinicalLesionTile !== 'function' || isClinicalLesionTile(item)) return true;
        return String(item?.id || '') === String(selectedChartLesionId || '');
    });
}

function isVisitLesion(id) {
    return lesions.some((item) => String(item.id) === String(id));
}

function lesionStatusLabel(lesion) {
    const status = typeof lesionLifecycleStatus === 'function' ? lesionLifecycleStatus(lesion) : (lesion.managementStatus || deriveLesionStatusFromPlan(lesion));
    const type = typeof lesionType === 'function' ? lesionType(lesion) : '';
    let label = '';
    if (lesion?.linkedReexcisionId) {
        const child = typeof findLinkedReexcisionChild === 'function' ? findLinkedReexcisionChild(lesion.id) : null;
        const childIsExcision = child && (
            (typeof lesionType === 'function' ? lesionType(child) : child.type) === 'excision'
            || child.managementStatus === 'planned_procedure'
            || child.managementStatus === 'current_case'
        );
        const billing = /billing/i.test(String(lesion.currentPlan || ''));
        if (childIsExcision) {
            label = billing ? 'Done · re-excision booked · billing pending' : 'Done · re-excision booked';
        } else {
            label = billing ? 'Done · further management open · billing pending' : 'Done · further management open';
        }
    }
    else if (lesion?.priorLesionId && status === 'needs_contact') {
        label = lesion?.contactUrgent ? 'Needs contact · Further management · Urgent' : 'Needs contact · Further management';
    }
    else if (lesion?.priorLesionId && status === 'awaiting_assessment') {
        const proposed = typeof proposedPlanLabel === 'function' ? proposedPlanLabel(lesion.proposedPlan) : '';
        label = proposed ? ('Further management · ' + proposed) : 'Further management';
    }
    else if (status === 'planned_procedure' && type === 'excision') {
        label = lesion?.priorLesionId
            ? 'Planned procedure · Re-excision'
            : ((typeof lesionHasCopiedPriorHistology === 'function' && lesionHasCopiedPriorHistology(lesion))
                ? 'Planned procedure · Excision after prior histology'
                : 'Planned procedure · Excision');
    }
    else if (status === 'planned_procedure' && type === 'punch') label = 'Planned procedure · Punch';
    else if (status === 'planned_procedure' && type === 'shave') label = 'Planned procedure · Shave';
    else if (status === 'planned_procedure') label = 'Planned procedure';
    else if (status === 'awaiting_histology') label = 'Awaiting results';
    else if (status === 'awaiting_plan') label = lesion?.contactUrgent ? 'Awaiting plan · Urgent' : 'Awaiting plan';
    else if (status === 'needs_contact') label = lesion?.contactUrgent ? 'Needs contact · Urgent' : 'Needs contact';
    else if (status === 'appointment_requested') label = 'Appointment requested';
    else if (status === 'awaiting_assessment' && lesion?.monitorFollowUp && lesion.monitorFollowUp !== 'none'
        && (typeof isMonitorLesionPlan === 'function' ? isMonitorLesionPlan(lesion.plan) : /Monitor/i.test(lesion.plan || ''))) {
        label = 'Monitor · review in ' + lesion.monitorFollowUp;
    }
    else if (status === 'awaiting_assessment' && typeof isDeclineTreatmentPlan === 'function'
        && isDeclineTreatmentPlan(lesion.plan) && lesion.declineKind !== 'other'
        && lesion.declineReview && lesion.declineReview !== 'none') {
        label = 'Declined · review in ' + lesion.declineReview;
    }
    else if (status === 'awaiting_assessment' && typeof lesionOpensAsOtherPlan === 'function'
        && lesionOpensAsOtherPlan(lesion)) {
        const follow = typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp;
        if (follow && follow !== 'none') label = 'Other · review in ' + follow;
    }
    else if (status === 'awaiting_assessment' && typeof isReferLesionPlan === 'function' && isReferLesionPlan(lesion.plan)) {
        label = 'Refer / Specialist';
    }
    else if (status === 'awaiting_assessment' && typeof hasOutstandingTopicalWork === 'function' && hasOutstandingTopicalWork(lesion)) {
        label = lesion.topicalDecision === 'pdt' ? 'PDT quoted' : 'Cryotherapy recall';
    }
    else label = LESION_STATUSES[status] || status || 'On chart';
    const consent = typeof lesionConsentLabel === 'function' ? lesionConsentLabel(lesion) : '';
    return consent ? label + ' · ' + consent : label;
}

function isLesionFlyoutOpen() {
    return false;
}

function toggleLesionFlyout() {
    /* Lesion-list flyout removed — lesions live on the Lesions workspace. */
}

function openLesionFlyout() {
    /* Lesion-list flyout removed. */
}

function closeLesionFlyout() {
    /* Lesion-list flyout removed. */
}

function toggleChartSidebar() {
    /* Lesion-list flyout removed. */
}

function closeChartSidebar() {
    /* Lesion-list flyout removed. */
}

function visitConsultTypeLabel(type) {
    const key = String(type || visitConsultType || '').trim();
    if (key === 'phone') return 'Phone consult';
    if (key === 'chart_review') return 'Chart review';
    if (key === 'face_to_face') return 'Face to face';
    return '';
}

function isRemoteOrDeskConsult(type) {
    const key = String(type || visitConsultType || '').trim();
    return key === 'phone' || key === 'chart_review';
}

function visitClinicalUnlocked() {
    return !!visitConsultType || !!isBedSanitised;
}

function openConsultTypeModal() {
    const modal = document.getElementById('consultTypeModal');
    if (modal) modal.classList.remove('hidden');
}

function closeConsultTypeModal() {
    const modal = document.getElementById('consultTypeModal');
    if (modal) modal.classList.add('hidden');
}

function maybePromptConsultType(options) {
    if (!hasCurrentPatient()) return false;
    if (visitConsultType || isBedSanitised) return false;
    if (options?.skipConsultTypePrompt) return false;
    openConsultTypeModal();
    return true;
}

function selectVisitConsultType(type) {
    const key = String(type || '').trim();
    if (key !== 'chart_review' && key !== 'phone' && key !== 'face_to_face') return;
    if (!hasCurrentPatient()) {
        showToast('Select a patient first.');
        return;
    }
    visitConsultType = key;
    pendingSanitise = false;
    if (key === 'face_to_face') {
        isBedSanitised = true;
        if (typeof setModalBedSanitation === 'function') setModalBedSanitation(true);
    } else {
        isBedSanitised = false;
        if (typeof setModalBedSanitation === 'function') setModalBedSanitation(false);
    }
    closeConsultTypeModal();
    renderChartSidebar();
    if (typeof updateOutput === 'function') updateOutput();
    const label = visitConsultTypeLabel(key);
    showToast(key === 'face_to_face'
        ? 'Face to face — room marked sanitised. History, Lesions, Procedure, and Consent unlocked.'
        : label + ' — History, Lesions, Procedure, and Consent unlocked (no sanitation note).');
    if (pendingWorkspaceTab) {
        const tab = pendingWorkspaceTab;
        pendingWorkspaceTab = '';
        switchWorkspaceTab(tab);
    }
    if (pendingVisitSection) {
        selectedVisitSection = pendingVisitSection;
        pendingVisitSection = '';
        if (typeof switchWorkspaceTab === 'function') switchWorkspaceTab('history', { skipPersist: true });
        if (typeof syncChartLesionWorkspace === 'function') syncChartLesionWorkspace();
    }
    if (typeof scheduleChartSave === 'function') scheduleChartSave();
}

function markChartSanitised() {
    if (!hasCurrentPatient()) {
        pendingSanitise = true;
        requireCurrentPatient('Select a patient first. Choose consult type to unlock History, Lesions, Procedure, and Consent.');
        return;
    }
    if (visitConsultType === 'face_to_face' && isBedSanitised) {
        showToast('Already marked face to face / sanitised for this chart. Close the chart to end the visit.');
        return;
    }
    selectVisitConsultType('face_to_face');
}

function pulseSanitiseControl() {
    const btn = document.getElementById('sidebarSanitiseBtn');
    if (!btn) return;
    btn.classList.add('is-pulse');
    setTimeout(() => btn.classList.remove('is-pulse'), 1600);
}

function requireRoomReady(tabName) {
    if (tabName === 'management') return true;
    const clinical = typeof isClinicalWorkspaceTab === 'function'
        ? isClinicalWorkspaceTab(tabName)
        : (tabName === 'history' || tabName === 'skin-check' || tabName === 'excision-generator' || tabName === 'consent');
    if (clinical) {
        if (!hasCurrentPatient()) {
            pendingWorkspaceTab = tabName;
            openPatientModal();
            showToast('Search for a patient in the header, or add a new patient.');
            return false;
        }
        if (!visitClinicalUnlocked()) {
            pendingWorkspaceTab = tabName;
            pulseSanitiseControl();
            openConsultTypeModal();
            showToast('Choose consult type to unlock History, Lesions, Procedure, and Consent.');
            return false;
        }
    }
    return true;
}

let chartTreeCompletedCollapsed = false;
let selectedVisitSection = '';
let pendingVisitSection = '';

function chartLesionInspectorVisible() {
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient()) {
        const tab = typeof activeWorkspaceTab !== 'undefined' ? activeWorkspaceTab : '';
        if (tab === 'history') return false;
        return tab === 'management' || tab === 'skin-check';
    }
    return practiceInspectorVisible();
}

function practiceWorkspaceActive() {
    return typeof hasCurrentPatient !== 'function' || !hasCurrentPatient();
}

function practiceBillingActive() {
    return practiceWorkspaceActive() && typeof mgmtActiveFilter !== 'undefined' && mgmtActiveFilter === 'billing';
}

function practiceNotesActive() {
    return practiceWorkspaceActive() && typeof mgmtActiveFilter !== 'undefined' && mgmtActiveFilter === 'notes';
}

function practiceInspectorVisible() {
    return practiceWorkspaceActive();
}

function practiceFilterLabel(filter) {
    const key = filter || (typeof mgmtActiveFilter !== 'undefined' ? mgmtActiveFilter : 'open');
    if (key === 'open' || key === 'active') return 'Open lesions';
    if (key === 'awaiting_histology') return 'Awaiting results';
    if (key === 'requires_management' || key === 'needs_contact' || key === 'appointment_requested') return 'Requires management';
    if (key === 'planned_procedure' || key === 'planned_excision') return 'Planned procedure';
    if (key === 'completed' || key === 'no_followup') return 'Completed';
    if (key === 'billing') return 'Billing';
    if (key === 'notes') return 'Saved notes';
    return key;
}

function practicePatientKey(record) {
    if (typeof recordAttachmentChartId === 'function') {
        const attached = recordAttachmentChartId(record);
        if (attached) return attached;
    }
    const identity = typeof attachmentPatientIdentity === 'function'
        ? attachmentPatientIdentity(record)
        : (typeof patientIdentityFromRecord === 'function'
            ? patientIdentityFromRecord(record)
            : {
                name: record?.patientName || record?.name || '',
                dob: record?.patientDob || record?.dob || '',
                chartId: record?.chartId || ''
            });
    return identity.chartId
        || [String(identity.name || '').toLowerCase(), String(identity.dob || '')].join('|')
        || 'unnamed';
}

function practicePatientSortName(record) {
    const identity = typeof attachmentPatientIdentity === 'function' ? attachmentPatientIdentity(record) : null;
    if (identity?.name && typeof formatPatientSearchName === 'function') return formatPatientSearchName(identity);
    if (identity?.name) return identity.name;
    if (typeof formatPatientSearchName === 'function') return formatPatientSearchName(record);
    return record?.patientName || record?.name || 'Unnamed patient';
}

function practiceLesionOrderKey(lesion) {
    return String(lesion?.createdAt || lesion?.examinedAt || lesion?.updatedAt || '') + '|' + String(lesion?.id || '');
}

function compareChartTreeLesions(a, b) {
    if (typeof comparePracticeLesions === 'function') return comparePracticeLesions(a, b);
    return practiceLesionOrderKey(a).localeCompare(practiceLesionOrderKey(b));
}

function practiceVisibleLesions() {
    const items = (typeof managedLesions !== 'undefined' ? managedLesions : [])
        .filter((item) => typeof isClinicalLesionTile !== 'function' || isClinicalLesionTile(item)
            || String(item?.id || '') === String(selectedChartLesionId || ''));
    const filter = typeof mgmtActiveFilter !== 'undefined' ? mgmtActiveFilter : 'open';
    if (filter === 'billing' || filter === 'notes') return [];
    const matched = items.filter((item) => (typeof lesionMatchesFilter !== 'function' || lesionMatchesFilter(item, filter))
        || String(item?.id || '') === String(selectedChartLesionId || ''));
    return typeof lesionsForOpenAttention === 'function' ? lesionsForOpenAttention(matched) : matched;
}

function groupPracticePatients(items) {
    const groups = new Map();
    (items || []).forEach((item) => {
        const key = practicePatientKey(item);
        if (!groups.has(key)) {
            const identity = typeof attachmentPatientIdentity === 'function' ? attachmentPatientIdentity(item) : null;
            groups.set(key, {
                key,
                sortName: practicePatientSortName(item),
                dob: identity?.dob || item.patientDob || item.dob || '',
                sample: item,
                items: []
            });
        }
        groups.get(key).items.push(item);
    });
    return Array.from(groups.values())
        .sort((a, b) => a.sortName.localeCompare(b.sortName, 'en', { sensitivity: 'base' }))
        .map((group) => {
            group.items.sort(compareChartTreeLesions);
            return group;
        });
}

function practiceDocDate(item) {
    return item?.at || item?.updatedAt || item?.createdAt || item?.visitDate || '';
}

function practiceSavedDocItems() {
    const notes = typeof adminVisitNotes === 'function' ? adminVisitNotes() : [];
    const consents = typeof adminConsentDocs === 'function' ? adminConsentDocs() : [];
    const items = [];
    notes.forEach((note) => {
        const when = note.updatedAt || note.createdAt || note.visitDate || '';
        const id = String(note.id || '');
        const patient = {
            patientName: note.patientName || '',
            patientDob: note.patientDob || '',
            chartId: note.chartId || '',
            clinician: note.clinician || ''
        };
        if (typeof consultNoteIsSavable === 'function' ? consultNoteIsSavable(note.consultText) : String(note.consultText || '').trim()) {
            items.push({ kind: 'consult', id, site: 'Consult note', at: when, note, ...patient });
        }
        if (typeof procedureNoteIsSavable === 'function' ? procedureNoteIsSavable(note.procedureText) : String(note.procedureText || '').trim()) {
            items.push({ kind: 'procedure', id, site: 'Procedure note', at: when, note, ...patient });
        }
        if (typeof visitNoteHasHistology === 'function' ? visitNoteHasHistology(note) : (note.histologySlipText || note.histologyPrintHtml)) {
            items.push({ kind: 'histology', id, site: 'Histology request', at: when, note, ...patient });
        }
        if (typeof visitNoteHasAdvice === 'function' ? visitNoteHasAdvice(note) : note.aftercareHtml) {
            items.push({ kind: 'advice', id, site: 'Patient advice', at: when, note, ...patient });
        }
    });
    consents.forEach((doc) => {
        items.push({
            kind: 'consent',
            id: String(doc.id || ''),
            site: 'Consent',
            at: doc.createdAt || '',
            note: doc,
            patientName: doc.patientName || '',
            patientDob: doc.patientDob || '',
            chartId: doc.chartId || '',
            clinician: doc.clinician || ''
        });
    });
    return items;
}

function groupPracticeDocuments(items) {
    const groups = new Map();
    (items || []).forEach((item) => {
        const key = practicePatientKey(item);
        if (!groups.has(key)) {
            const identity = typeof attachmentPatientIdentity === 'function' ? attachmentPatientIdentity(item) : null;
            groups.set(key, {
                key,
                sortName: practicePatientSortName(item),
                dob: identity?.dob || item.patientDob || item.dob || '',
                sample: item,
                items: []
            });
        }
        groups.get(key).items.push(item);
    });
    const kindRank = { consult: 1, procedure: 2, histology: 3, advice: 4, consent: 5 };
    return Array.from(groups.values())
        .sort((a, b) => a.sortName.localeCompare(b.sortName, 'en', { sensitivity: 'base' }))
        .map((group) => {
            group.items.sort((a, b) => {
                const dateCmp = String(practiceDocDate(a)).localeCompare(String(practiceDocDate(b)));
                if (dateCmp) return dateCmp;
                return (kindRank[a.kind] || 9) - (kindRank[b.kind] || 9);
            });
            return group;
        });
}

function practiceDocKey(item) {
    return String(item?.kind || '') + ':' + String(item?.id || '');
}

function selectPracticeLesion(id) {
    selectedPracticeDoc = null;
    inspectorPaneMode = 'view';
    inspectorFormLesionId = '';
    selectedChartLesionId = String(id || '');
    selectedVisitSection = '';
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
    if (typeof renderChartLesionInspector === 'function') renderChartLesionInspector({ force: true });
}

function practiceBillingStatus(bill) {
    const raw = String(bill?.status || bill?.billingStatus || '').toLowerCase();
    if (raw === 'confirmed') return 'confirmed';
    if (raw === 'processed') return 'processed';
    return 'awaiting';
}

function practiceBillingGroups() {
    const bills = (typeof adminBillings === 'function' ? adminBillings() : (typeof managedBillings !== 'undefined' ? managedBillings : []))
        .map((bill) => (typeof billingViewModel === 'function' ? billingViewModel(bill) : bill));
    const buckets = {
        awaiting: [],
        confirmed: [],
        processed: []
    };
    bills.forEach((view) => {
        buckets[practiceBillingStatus(view)].push(view);
    });
    const sortItems = (items) => items.sort((a, b) => {
        const name = practicePatientSortName(a).localeCompare(practicePatientSortName(b), 'en', { sensitivity: 'base' });
        if (name) return name;
        return String(a.location || '').localeCompare(String(b.location || ''), 'en', { sensitivity: 'base' });
    });
    return [
        { key: 'awaiting', title: 'Awaiting billings', items: sortItems(buckets.awaiting) },
        { key: 'confirmed', title: 'Confirmed billings', items: sortItems(buckets.confirmed) },
        { key: 'processed', title: 'Processed billings', items: sortItems(buckets.processed) }
    ];
}

function selectPracticeBillingGroup(key) {
    const next = key === 'confirmed' || key === 'processed' ? key : 'awaiting';
    selectedPracticeDoc = { kind: 'billing-group', id: next };
    selectedChartLesionId = '';
    inspectorPaneMode = 'view';
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
    if (typeof renderChartLesionInspector === 'function') renderChartLesionInspector({ force: true });
}

function ensureSelectedPracticeBilling() {
    const key = selectedPracticeDoc && selectedPracticeDoc.kind === 'billing-group' ? selectedPracticeDoc.id : '';
    if (key === 'awaiting' || key === 'confirmed' || key === 'processed') return key;
    selectedPracticeDoc = { kind: 'billing-group', id: 'awaiting' };
    return 'awaiting';
}

function renderPracticeBillingTree() {
    const list = document.getElementById('practiceTreeList');
    const status = document.getElementById('chartLesionTreeStatus');
    const groups = practiceBillingGroups();
    const selected = ensureSelectedPracticeBilling();
    list.innerHTML = groups.map((group) => {
        const on = selected === group.key;
        const count = group.items.length;
        return `<button type="button" role="treeitem" aria-selected="${on ? 'true' : 'false'}" class="chart-tree-folder${on ? ' is-active' : ''}" onclick="selectPracticeBillingGroup('${group.key}')">
            <span class="chart-tree-node-site">${escapeHtml(group.title)}</span>
            <span class="chart-tree-node-meta">${count}</span>
        </button>`;
    }).join('');
    if (status) {
        status.textContent = groups.map((group) => group.items.length + ' ' + group.key).join(' · ');
    }
    return groups.reduce((sum, group) => sum + group.items.length, 0);
}

function renderPracticeBillingInspector(key) {
    const slot = inspectorLesionSlot();
    if (!slot) return;
    const group = practiceBillingGroups().find((item) => item.key === key)
        || { key: 'awaiting', title: 'Awaiting billings', items: [] };
    const empty = key === 'confirmed' ? 'No confirmed billings yet.'
        : (key === 'processed' ? 'No processed billings yet.' : 'No lesions awaiting billing.');
    const hint = key === 'confirmed'
        ? 'Ready for the practice manager. Print this list, then mark items processed once they have been entered.'
        : (key === 'processed'
            ? 'Entered by the practice manager. Kept ' + (typeof clinicDataKeepPhrase === 'function' ? clinicDataKeepPhrase() : '14 days') + ', then deleted.'
            : 'Confirm item numbers here; they move to Confirmed billings for the practice manager.');
    const renderCard = key === 'confirmed' && typeof renderConfirmedBillingCard === 'function'
        ? renderConfirmedBillingCard
        : (key === 'processed' && typeof renderProcessedBillingCard === 'function'
            ? renderProcessedBillingCard
            : (typeof renderBillingQueueCard === 'function' ? renderBillingQueueCard : null));
    const body = group.items.length && renderCard && typeof renderPatientEpisodeGroups === 'function'
        ? renderPatientEpisodeGroups(group.items, (view, opts) => renderCard(view, opts), { sourceOf: typeof billingRecordSource === 'function' ? billingRecordSource : undefined })
        : '';
    const actions = key === 'confirmed' && group.items.length
        ? `<button type="button" onclick="toggleAllConfirmedBillingChecks(true)">Select all</button>
            <button type="button" onclick="printConfirmedBillings()">Print for practice manager</button>
            <button type="button" onclick="processSelectedBilling()">Mark processed</button>`
        : (key === 'processed' && group.items.length
            ? `<button type="button" onclick="printProcessedBillings()">Print processed</button>`
            : '');
    slot.innerHTML = `
        <div class="chart-inspector-caption">
            <h2>${escapeHtml(group.title)}</h2>
            <p>${escapeHtml(group.items.length ? (group.items.length + ' item' + (group.items.length === 1 ? '' : 's') + ' · ' + hint) : empty)}</p>
        </div>
        ${actions ? `<div class="chart-inspector-toolbar">${actions}</div>` : ''}
        <div class="chart-inspector-body" data-inspector-view="1" data-practice-billing="1">${body}</div>`;
}

function selectPracticeDocument(kind, id) {
    selectedPracticeDoc = { kind: String(kind || ''), id: String(id || '') };
    selectedChartLesionId = '';
    inspectorPaneMode = 'view';
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
    if (typeof renderChartLesionInspector === 'function') renderChartLesionInspector({ force: true });
}

function ensureSelectedPracticeLesion() {
    const items = practiceVisibleLesions();
    if (!items.length) {
        selectedChartLesionId = '';
        return null;
    }
    const current = items.find((item) => String(item.id) === String(selectedChartLesionId));
    if (current) return current;
    const pick = items[0];
    selectedChartLesionId = String(pick.id || '');
    return pick;
}

function ensureSelectedPracticeDocument() {
    const items = groupPracticeDocuments(practiceSavedDocItems()).flatMap((group) => group.items);
    if (!items.length) {
        selectedPracticeDoc = null;
        return null;
    }
    const current = selectedPracticeDoc
        ? items.find((item) => item.kind === selectedPracticeDoc.kind && String(item.id) === String(selectedPracticeDoc.id))
        : null;
    if (current) return current;
    const pick = items[0];
    selectedPracticeDoc = { kind: pick.kind, id: String(pick.id || '') };
    return pick;
}

function renderPracticeTree() {
    const list = document.getElementById('practiceTreeList');
    const status = document.getElementById('chartLesionTreeStatus');
    const title = document.getElementById('chartTreeTitle');
    if (title) title.textContent = practiceFilterLabel();
    if (!list) return 0;
    if (practiceBillingActive()) return renderPracticeBillingTree();
    if (practiceNotesActive()) {
        const docs = practiceSavedDocItems();
        const groups = groupPracticeDocuments(docs);
        const selectedKey = selectedPracticeDoc ? practiceDocKey(selectedPracticeDoc) : '';
        if (!groups.length) {
            list.innerHTML = '<p class="chart-tree-empty">No saved notes in the last ' + (typeof clinicDataKeepPhrase === 'function' ? clinicDataKeepPhrase() : '14 days') + '.</p>';
            if (status) status.textContent = 'No saved notes';
            return 0;
        }
        list.innerHTML = groups.map((group) => {
            const dob = group.dob || group.sample?.patientDob || '';
            const kids = group.items.map((item) => {
                const id = String(item.id || '').replace(/'/g, '');
                const kind = String(item.kind || '').replace(/'/g, '');
                const selected = practiceDocKey(item) === selectedKey;
                const when = typeof formatLesionWhen === 'function'
                    ? formatLesionWhen(item.at)
                    : (item.at || '');
                return `<button type="button" role="treeitem" aria-selected="${selected ? 'true' : 'false'}" class="chart-tree-node${selected ? ' is-selected' : ''}" style="--depth:1" onclick="selectPracticeDocument('${kind}', '${id}')">
                    <span class="chart-tree-node-site">${escapeHtml(item.site)}</span>
                    <span class="chart-tree-node-meta">${escapeHtml(when)}</span>
                </button>`;
            }).join('');
            return `<div class="chart-tree-folder" role="group">${escapeHtml(group.sortName)}${dob ? ` <span class="chart-tree-node-meta" style="display:inline;margin-left:0.35rem">${escapeHtml(dob)}</span>` : ''}</div>
                <div class="chart-tree-children">${kids}</div>`;
        }).join('');
        if (status) status.textContent = docs.length + ' document' + (docs.length === 1 ? '' : 's') + ' · ' + groups.length + ' patient' + (groups.length === 1 ? '' : 's');
        return docs.length;
    }
    const lesions = practiceVisibleLesions();
    const groups = groupPracticePatients(lesions);
    if (!groups.length) {
        const attention = typeof openAttentionFilterActive === 'function' && openAttentionFilterActive();
        list.innerHTML = '<p class="chart-tree-empty">' + (attention ? 'No lesions need attention now.' : 'No lesions in this queue.') + '</p>';
        if (status) status.textContent = attention ? 'No lesions need attention now' : 'No lesions';
        return 0;
    }
    list.innerHTML = groups.map((group) => {
        const dob = group.dob || group.sample?.patientDob || '';
        const kids = group.items.map((item, idx) => {
            const id = String(item.id || '').replace(/'/g, '');
            const selected = id && id === String(selectedChartLesionId);
            const site = (typeof practiceLesionTreeNumber === 'function'
                ? practiceLesionTreeNumber(item, idx)
                : String(idx + 1)) + '. ' + (typeof lesionListSiteLabel === 'function'
                ? lesionListSiteLabel(item)
                : (item.location || 'No site'));
            const label = typeof chartTreeNodeLabel === 'function' ? chartTreeNodeLabel(item) : { meta: '' };
            const done = typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(item);
            const waitCls = label.waitTone ? 'is-histo-wait-' + label.waitTone : '';
            const cls = ['chart-tree-node', selected ? 'is-selected' : '', done ? 'is-done' : '', waitCls].filter(Boolean).join(' ');
            return `<button type="button" role="treeitem" aria-selected="${selected ? 'true' : 'false'}" class="${cls}" style="--depth:1" onclick="selectPracticeLesion('${id}')">
                <span class="chart-tree-node-site">${escapeHtml(site)}</span>
                <span class="chart-tree-node-meta">${escapeHtml(label.meta || '')}</span>
            </button>`;
        }).join('');
        return `<div class="chart-tree-folder" role="group">${escapeHtml(group.sortName)}${dob ? ` <span class="chart-tree-node-meta" style="display:inline;margin-left:0.35rem">${escapeHtml(dob)}</span>` : ''}</div>
            <div class="chart-tree-children">${kids}</div>`;
    }).join('');
    if (status) {
        const attention = typeof openAttentionFilterActive === 'function' && openAttentionFilterActive();
        status.textContent = lesions.length + ' lesion' + (lesions.length === 1 ? '' : 's')
            + ' · ' + groups.length + ' patient' + (groups.length === 1 ? '' : 's')
            + (attention ? ' · future dates hidden' : '');
    }
    return lesions.length;
}

function renderPracticeDocumentInspector(item) {
    const slot = inspectorLesionSlot();
    if (!slot || !item) return;
    const when = typeof formatLesionWhen === 'function' ? formatLesionWhen(item.at) : (item.at || '');
    const name = item.patientName || 'Unnamed patient';
    const chartOpen = typeof hasCurrentPatient === 'function' && hasCurrentPatient();
    const title = chartOpen ? (item.site || 'Saved document') : ((item.site || 'Saved document') + ' · ' + name);
    const meta = chartOpen
        ? [item.clinician, when].filter(Boolean).join(' · ')
        : [item.patientDob, item.clinician, when].filter(Boolean).join(' · ');
    const id = String(item.id || '').replace(/'/g, '');
    const kind = item.kind;
    let actions = '';
    let body = '';
    if (kind === 'consult' || kind === 'procedure' || kind === 'note') {
        const consult = item.note?.consultText || '';
        const procedure = item.note?.procedureText || '';
        const showConsult = kind !== 'procedure' && (kind === 'note'
            ? (typeof consultNoteIsSavable === 'function' ? consultNoteIsSavable(consult) : !!String(consult).trim())
            : true);
        const showProc = kind !== 'consult' && (kind === 'note'
            ? (typeof procedureNoteIsSavable === 'function' ? procedureNoteIsSavable(procedure) : !!String(procedure).trim())
            : true);
        const parts = [];
        if (showConsult) {
            parts.push(`<button type="button" onclick="copySavedVisitNote('${id}', 'consult')">Copy consult</button>`);
        }
        if (showProc) {
            parts.push(`<button type="button" onclick="copySavedVisitNote('${id}', 'procedure')">Copy procedure</button>`);
        }
        actions = parts.join('');
        body = [
            showConsult ? `<label class="insp-label">Consult note</label>
            <textarea readonly class="insp-textarea" rows="${showProc ? '10' : '16'}">${escapeHtml(consult)}</textarea>` : '',
            showProc ? `<label class="insp-label">Procedure note</label>
            <textarea readonly class="insp-textarea" rows="${showConsult ? '10' : '16'}">${escapeHtml(procedure)}</textarea>` : ''
        ].filter(Boolean).join('');
    } else if (kind === 'histology' || kind === 'advice') {
        const copyKind = kind === 'advice' ? 'advice' : 'histology';
        actions = `<button type="button" onclick="copySavedHtmlDocFromInspector('${id}', '${copyKind}')">Copy text</button>
            <button type="button" onclick="printSavedHtmlDocFromInspector('${id}', '${copyKind}')">Print</button>`;
        const text = typeof visitArtefactPlainText === 'function' ? visitArtefactPlainText(item.note, copyKind) : '';
        const html = typeof visitArtefactHtml === 'function' ? visitArtefactHtml(item.note, copyKind) : '';
        body = `${text ? `<label class="insp-label">Text</label><textarea readonly class="insp-textarea" rows="8">${escapeHtml(text)}</textarea>` : ''}
            <iframe id="practiceDocFrame" title="Saved document preview" class="w-full bg-white" style="min-height:22rem;border:1px solid #c0c0c0"></iframe>`;
        slot.innerHTML = `
            <div class="chart-inspector-caption">
                <h2>${escapeHtml(title)}</h2>
                <p>${escapeHtml(meta)}</p>
            </div>
            <div class="chart-inspector-toolbar">${actions}</div>
            <div class="chart-inspector-body" data-inspector-view="1" data-practice-doc="1">${body}</div>`;
        const frame = document.getElementById('practiceDocFrame');
        if (frame) frame.srcdoc = html || '<p style="padding:16px;font-family:Segoe UI,sans-serif">No printable copy was saved.</p>';
        return;
    } else if (kind === 'consent') {
        actions = `<button type="button" onclick="copySavedConsentDoc('${id}')">Copy for BP</button>
            <button type="button" onclick="printSavedConsentDoc('${id}')">Print</button>`;
        body = `<label class="insp-label">Consent</label>
            <textarea readonly class="insp-textarea" rows="16">${escapeHtml(item.note?.plainText || '')}</textarea>`;
    }
    slot.innerHTML = `
        <div class="chart-inspector-caption">
            <h2>${escapeHtml(title)}</h2>
            <p>${escapeHtml(meta)}</p>
        </div>
        ${actions ? `<div class="chart-inspector-toolbar">${actions}</div>` : ''}
        <div class="chart-inspector-body" data-inspector-view="1" data-practice-doc="1">${body || '<p class="chart-inspector-empty">Nothing saved on this document.</p>'}</div>`;
}

function copySavedHtmlDocFromInspector(id, artefact) {
    const note = typeof findVisitNote === 'function' ? findVisitNote(id) : null;
    if (!note) {
        showToast('Saved document not found.');
        return;
    }
    const text = typeof visitArtefactPlainText === 'function' ? visitArtefactPlainText(note, artefact) : '';
    if (!text) {
        showToast('No text to copy. Use Print for the PDF copy.');
        return;
    }
    copyTextToClipboard(text, artefact === 'advice' ? 'Patient advice copied.' : 'Histology request copied.');
}

function printSavedHtmlDocFromInspector(id, artefact) {
    const modal = document.getElementById('savedHtmlDocModal');
    if (modal) {
        modal.dataset.noteId = String(id || '');
        modal.dataset.artefact = artefact === 'advice' ? 'advice' : 'histology';
    }
    if (typeof printSavedHtmlDoc === 'function') printSavedHtmlDoc();
}

function selectChartVisitItem(section) {
    if (inspectorToolMode()) inspectorPaneMode = 'view';
    selectedChartSavedDoc = null;
    const key = section === 'scope' || section === 'concerns' || section === 'risks' ? section : 'all';
    pendingVisitSection = key;
    if (typeof requireRoomReady === 'function' && !requireRoomReady('history')) return;
    pendingVisitSection = '';
    selectedVisitSection = key;
    if (typeof switchWorkspaceTab === 'function') switchWorkspaceTab('history');
}

function syncChartVisitTreeStatus() {
    const unlocked = typeof visitClinicalUnlocked === 'function' ? visitClinicalUnlocked() : true;
    const pairs = [
        ['navVisitScope', typeof examMetadataSectionComplete === 'function' && examMetadataSectionComplete()],
        ['navVisitConcerns', typeof concernsSectionComplete === 'function' && concernsSectionComplete()],
        ['navVisitRisks', typeof screeningSectionComplete === 'function' && screeningSectionComplete()]
    ];
    pairs.forEach(([id, done]) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        const key = id === 'navVisitScope' ? 'scope' : (id === 'navVisitConcerns' ? 'concerns' : 'risks');
        btn.classList.toggle('is-complete', !!done);
        btn.classList.toggle('is-incomplete', !done);
        if (id === 'navVisitRisks') {
            const site = btn.querySelector('.chart-tree-node-site');
            const onFile = typeof screeningRecordHasAnswers === 'function'
                && typeof currentManagedChart === 'function'
                && screeningRecordHasAnswers(currentManagedChart()?.screening);
            if (site) site.textContent = (!done && onFile) ? 'Risk screening · on file' : 'Risk screening';
        }
        btn.classList.toggle('is-selected', selectedVisitSection === key);
        btn.classList.toggle('is-locked', !unlocked);
        btn.setAttribute('aria-selected', selectedVisitSection === key ? 'true' : 'false');
    });
}

function applyVisitSectionVisibility() {
    const onHistory = (typeof activeWorkspaceTab !== 'undefined' ? activeWorkspaceTab : '') === 'history';
    const section = selectedVisitSection || '';
    const showAll = !onHistory || !section || section === 'all';
    const cards = {
        scope: document.getElementById('examCardMetadata'),
        concerns: document.getElementById('examCardConcerns'),
        risks: document.getElementById('examCardRisks')
    };
    Object.entries(cards).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('hidden', onHistory && !showAll && key !== section);
    });
    if (!onHistory) return;
    const openId = section === 'scope' ? 'sec-metadata'
        : (section === 'concerns' ? 'sec-concerns'
            : (section === 'risks' ? 'sec-risks' : ''));
    if (openId && typeof setAccordionCollapsed === 'function') setAccordionCollapsed(openId, false);
}

function ensureSelectedChartLesion() {
    if (practiceWorkspaceActive()) {
        if (practiceNotesActive()) return null;
        return ensureSelectedPracticeLesion();
    }
    const items = typeof chartTreeLesions === 'function' ? chartTreeLesions() : [];
    if (!items.length) {
        selectedChartLesionId = '';
        return null;
    }
    const current = items.find((item) => String(item.id) === String(selectedChartLesionId));
    if (current) return current;
    const child = items.find((item) => String(item.priorLesionId || '') === String(selectedChartLesionId));
    if (child) {
        selectedChartLesionId = String(child.id || '');
        return child;
    }
    const live = items.find((item) => !(typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(item)));
    const pick = live || items[0];
    selectedChartLesionId = String(pick.id || '');
    return pick;
}

function chartLesionTreeModel() {
    const items = typeof chartTreeLesions === 'function' ? chartTreeLesions() : [];
    const byId = new Map(items.map((item) => [String(item.id), item]));
    const children = new Map();
    const roots = [];
    items.forEach((item) => {
        const pid = item.priorLesionId ? String(item.priorLesionId) : '';
        if (pid && byId.has(pid)) {
            if (!children.has(pid)) children.set(pid, []);
            children.get(pid).push(item);
        } else {
            roots.push(item);
        }
    });
    children.forEach((kids, key) => {
        kids.sort(compareChartTreeLesions);
        children.set(key, kids);
    });
    roots.sort(compareChartTreeLesions);
    const isLiveBranch = (item) => {
        const done = typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(item);
        const kids = children.get(String(item.id)) || [];
        if (kids.some(isLiveBranch)) return true;
        return !done;
    };
    return {
        live: roots.filter(isLiveBranch),
        done: roots.filter((item) => !isLiveBranch(item)),
        children,
        total: items.length
    };
}

function lesionListSiteLabel(lesion) {
    const site = String(lesion?.location || '').trim() || 'No site';
    const done = typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(lesion);
    if (done && !/\(completed\)\s*$/i.test(site)) return site + ' (completed)';
    return site;
}

function lesionAwaitsHistologyResult(lesion) {
    if (!lesion) return false;
    const status = typeof lesionLifecycleStatus === 'function'
        ? lesionLifecycleStatus(lesion)
        : lesion.managementStatus;
    if (status !== 'awaiting_histology') return false;
    if (typeof lesionHasSavedHistology === 'function' && lesionHasSavedHistology(lesion)) return false;
    return true;
}

function lesionBiopsyAt(lesion) {
    if (typeof lesionProcedureAt === 'function') return lesionProcedureAt(lesion) || '';
    return lesion?.procedureCompletedAt || lesion?.excisionFinalisedAt || '';
}

function calendarDaysSinceIso(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((today.getTime() - start.getTime()) / 86400000);
}

function lesionHistoWaitTone(days) {
    if (days == null || days < 0) return '';
    const t = typeof clinicHistoWaitThresholds === 'function'
        ? clinicHistoWaitThresholds()
        : { green: 7, orange: 10 };
    if (days < t.green) return 'ok';
    if (days < t.orange) return 'soon';
    return 'overdue';
}

function lesionHistoWaitSummary(lesion) {
    if (!lesionAwaitsHistologyResult(lesion)) return { dateLabel: '', tone: '' };
    const at = lesionBiopsyAt(lesion);
    if (!at) return { dateLabel: '', tone: '' };
    const days = calendarDaysSinceIso(at);
    const date = typeof formatLesionCardDate === 'function' ? formatLesionCardDate(at) : '';
    const dateLabel = date ? ('Bx ' + date) : '';
    return { dateLabel, tone: lesionHistoWaitTone(days), days };
}

function chartTreeNodeLabel(lesion) {
    const pot = typeof practiceLesionPotNumber === 'function' ? practiceLesionPotNumber(lesion) : '';
    const site = (pot && lesionAwaitsHistologyResult(lesion) ? pot + '. ' : '') + lesionListSiteLabel(lesion);
    const dx = typeof formatDiagnosisDisplay === 'function'
        ? formatDiagnosisDisplay(lesion?.impression || '')
        : (lesion?.impression || '');
    const done = typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(lesion);
    const status = done ? '' : (typeof lesionStatusLabel === 'function' ? lesionStatusLabel(lesion) : (lesion?.managementStatus || ''));
    const wait = lesionHistoWaitSummary(lesion);
    const today = typeof isVisitLesion === 'function' && isVisitLesion(lesion.id) ? 'Today' : '';
    const actionDate = typeof formatFurtherActionDateLabel === 'function'
        ? formatFurtherActionDateLabel(lesion?.furtherActionDate)
        : '';
    const actionLabel = actionDate ? ('Action ' + actionDate) : '';
    const meta = [dx, status, actionLabel, wait.dateLabel, today].filter(Boolean).join(' · ');
    return { site, meta, waitTone: wait.tone };
}

function lesionTreeHighlightsActive() {
    const tab = typeof activeWorkspaceTab !== 'undefined' ? activeWorkspaceTab : '';
    if (tab === 'excision-generator' || tab === 'consent') return false;
    if (inspectorPaneMode === 'letter' || inspectorPaneMode === 'billing' || inspectorPaneMode === 'advice') return false;
    return tab === 'management' || tab === 'skin-check' || tab === 'history';
}

function renderChartTreeNode(lesion, depth, childrenMap) {
    const id = String(lesion.id || '');
    const toolMode = inspectorPaneMode === 'letter' || inspectorPaneMode === 'billing' || inspectorPaneMode === 'advice';
    const selected = !lesionTreeHighlightsActive()
        ? false
        : (inspectorPaneMode === 'form'
            ? !!(inspectorFormLesionId && id === String(inspectorFormLesionId))
            : (!toolMode && id && id === String(selectedChartLesionId) && !selectedVisitSection && !selectedChartSavedDoc));
    const done = typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(lesion);
    const label = chartTreeNodeLabel(lesion);
    const kids = childrenMap.get(id) || [];
    const waitCls = label.waitTone ? 'is-histo-wait-' + label.waitTone : '';
    const cls = ['chart-tree-node', selected ? 'is-selected' : '', done ? 'is-done' : '', waitCls].filter(Boolean).join(' ');
    const self = `<button type="button" role="treeitem" aria-selected="${selected ? 'true' : 'false'}" class="${cls}" style="--depth:${depth}" onclick="selectChartLesion('${id.replace(/'/g, '')}', { fromTree: true })">
        <span class="chart-tree-node-site">${escapeHtml(label.site)}</span>
        <span class="chart-tree-node-meta">${escapeHtml(label.meta)}</span>
    </button>`;
    return self + kids.map((child) => renderChartTreeNode(child, depth + 1, childrenMap)).join('');
}

function toggleChartTreeCompleted() {
    chartTreeCompletedCollapsed = !chartTreeCompletedCollapsed;
    renderChartLesionTree();
}

function selectChartFolder(tabName) {
    selectedVisitSection = '';
    selectedChartSavedDoc = null;
    if (inspectorToolMode()) inspectorPaneMode = 'view';
    if (tabName === 'excision-generator' || tabName === 'consent') {
        inspectorPaneMode = 'view';
        inspectorFormLesionId = '';
        inspectorFormFocus = '';
    }
    if (typeof switchWorkspaceTab === 'function') switchWorkspaceTab(tabName);
}

function chartTreeSavedDocItems() {
    const docs = typeof practiceSavedDocItems === 'function' ? practiceSavedDocItems() : [];
    return docs.map((item) => {
        const when = typeof formatLesionWhen === 'function'
            ? formatLesionWhen(item.at)
            : (item.at || '');
        const extra = item.kind === 'consent' && Array.isArray(item.note?.procedures)
            ? (item.note.procedures.length
                ? item.note.procedures.length + ' procedure' + (item.note.procedures.length === 1 ? '' : 's')
                : '')
            : '';
        return {
            ...item,
            site: item.site || 'Saved document',
            meta: [when, extra].filter(Boolean).join(' · ')
        };
    });
}

function chartSavedDocKey(item) {
    return String(item?.kind || '') + ':' + String(item?.id || '');
}

function findChartSavedDoc(kind, id) {
    const wantKind = String(kind || selectedChartSavedDoc?.kind || '');
    const wantId = String(id || selectedChartSavedDoc?.id || '');
    if (!wantKind || !wantId) return null;
    const items = chartTreeSavedDocItems();
    return items.find((item) => item.kind === wantKind && String(item.id) === wantId) || null;
}

function selectChartSavedDoc(kind, id) {
    selectedChartSavedDoc = { kind: String(kind || ''), id: String(id || '') };
    inspectorPaneMode = 'view';
    inspectorFormLesionId = '';
    inspectorFormFocus = '';
    selectedVisitSection = '';
    if (typeof closeSavedVisitNote === 'function') closeSavedVisitNote();
    if (typeof closeSavedHtmlDoc === 'function') closeSavedHtmlDoc();
    if (typeof closeSavedConsentDoc === 'function') closeSavedConsentDoc();
    if (typeof switchWorkspaceTab === 'function'
        && activeWorkspaceTab !== 'management'
        && activeWorkspaceTab !== 'skin-check') {
        switchWorkspaceTab('management', { skipPersist: true });
    }
    if (typeof renderChartLesionInspector === 'function') renderChartLesionInspector({ force: true });
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
}

function openSavedDocumentInInspector(kind, id) {
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient() && typeof selectChartSavedDoc === 'function') {
        selectChartSavedDoc(kind, id);
        return true;
    }
    if (typeof practiceNotesActive === 'function' && practiceNotesActive() && typeof selectPracticeDocument === 'function') {
        selectPracticeDocument(kind, id);
        return true;
    }
    return false;
}

function renderChartTreeSavedDocs() {
    const root = document.getElementById('chartTreeSavedDocs');
    if (!root) return;
    const items = chartTreeSavedDocItems();
    if (!items.length) {
        root.innerHTML = '<p class="chart-tree-empty">No saved notes yet</p>';
        return;
    }
    const selectedKey = selectedChartSavedDoc ? chartSavedDocKey(selectedChartSavedDoc) : '';
    root.innerHTML = items.map((item) => {
        const id = String(item.id || '').replace(/'/g, '');
        const kind = String(item.kind || '').replace(/'/g, '');
        const selected = chartSavedDocKey(item) === selectedKey;
        return `<button type="button" role="treeitem" aria-selected="${selected ? 'true' : 'false'}" class="chart-tree-node${selected ? ' is-selected' : ''}" style="--depth:1" onclick="selectChartSavedDoc('${kind}', '${id}')">
            <span class="chart-tree-node-site">${escapeHtml(item.site)}</span>
            <span class="chart-tree-node-meta">${escapeHtml(item.meta)}</span>
        </button>`;
    }).join('');
}

function renderChartLesionTree() {
    const tree = document.getElementById('chartLesionTree');
    const list = document.getElementById('chartLesionTreeLesions');
    const empty = document.getElementById('chartLesionTreeEmpty');
    const status = document.getElementById('chartLesionTreeStatus');
    const toolbar = document.getElementById('chartActionToolbar');
    const chartNodes = document.getElementById('chartTreeChartNodes');
    const practiceList = document.getElementById('practiceTreeList');
    const title = document.getElementById('chartTreeTitle');
    const open = typeof hasCurrentPatient === 'function' && hasCurrentPatient();
    const practice = practiceWorkspaceActive();
    if (tree) tree.classList.toggle('hidden', !open && !practice);
    if (toolbar) toolbar.classList.toggle('hidden', !open);
    const shell = document.getElementById('appShell');
    if (shell) {
        shell.classList.toggle('is-chart-open', !!open);
        shell.classList.toggle('is-practice', !open);
        shell.classList.remove('is-billing');
    }
    if (chartNodes) chartNodes.classList.toggle('hidden', !open);
    if (practiceList) practiceList.classList.toggle('hidden', !practice);
    if (!open) {
        if (practice) {
            if (practiceNotesActive()) ensureSelectedPracticeDocument();
            else if (practiceBillingActive()) ensureSelectedPracticeBilling();
            else ensureSelectedPracticeLesion();
            renderPracticeTree();
        } else if (title) {
            title.textContent = 'Practice';
        }
        if (typeof syncChartTreeLayout === 'function') syncChartTreeLayout();
        return;
    }
    if (title) title.textContent = 'Patient chart';
    ensureSelectedChartLesion();
    const model = chartLesionTreeModel();
    if (list) {
        if (!model.total) {
            list.innerHTML = '';
        } else {
            let html = '';
            if (model.live.length) {
                html += model.live.map((item) => renderChartTreeNode(item, 1, model.children)).join('');
            }
            if (model.done.length) {
                const label = chartTreeCompletedCollapsed
                    ? 'Completed (' + model.done.length + ')'
                    : 'Completed';
                html += `<button type="button" class="chart-tree-group" onclick="toggleChartTreeCompleted()">${escapeHtml(label)}</button>`;
                if (!chartTreeCompletedCollapsed) {
                    html += model.done.map((item) => renderChartTreeNode(item, 1, model.children)).join('');
                }
            }
            list.innerHTML = html;
        }
    }
    if (empty) empty.classList.add('hidden');
    const addBtn = document.getElementById('btnTreeAddLesion');
    if (addBtn) {
        addBtn.classList.toggle('is-selected', lesionTreeHighlightsActive()
            && inspectorPaneMode === 'form' && !inspectorFormLesionId);
    }
    renderChartTreeSavedDocs();
    syncChartVisitTreeStatus();
    syncInspectorActionTreeSelection();
    if (status) {
        if (!model.total) {
            status.textContent = 'No lesions';
        } else {
            const liveCount = model.live.length;
            status.textContent = model.total + ' lesion' + (model.total === 1 ? '' : 's')
                + (liveCount ? ' · ' + liveCount + ' current' : '');
        }
    }
    if (typeof syncChartTreeLayout === 'function') syncChartTreeLayout();
}

function inspectorLesionMode(lesion) {
    const done = !!(lesion && typeof lesionProcedureDone === 'function' && lesionProcedureDone(lesion));
    const unlocked = typeof visitClinicalUnlocked === 'function' ? visitClinicalUnlocked() : true;
    const histo = !!(lesion && typeof lesionHasSavedHistology === 'function' && lesionHasSavedHistology(lesion));
    return (done ? 'done' : 'doc') + ':' + (unlocked ? 'open' : 'lock') + (histo ? ':histo' : '');
}

function smsAcceptableResultLabel(value) {
    const raw = String(value || '').trim().toLowerCase();
    const answer = raw === 'yes' ? 'Yes' : (raw === 'no' ? 'No' : 'Not recorded');
    return 'SMS for Acceptable Result = ' + answer;
}

function lesionSmsAcceptableResult(lesion) {
    const details = typeof patientContactForLesion === 'function'
        ? patientContactForLesion(lesion)
        : { sms: '', chartId: '' };
    let sms = details.sms === 'yes' || details.sms === 'no' ? details.sms : '';
    if (!sms && typeof hasCurrentPatient === 'function' && hasCurrentPatient()
        && typeof smsNormalResultsConsent !== 'undefined') {
        const chartId = String(details.chartId || lesion?.chartId || '');
        if (!chartId || chartId === String(currentPatient.chartId || '')) {
            const live = String(smsNormalResultsConsent || '').trim().toLowerCase();
            if (live === 'yes' || live === 'no') sms = live;
        }
    }
    return sms;
}

function inspectorPatientDisplayName(lesion) {
    const stored = String(lesion?.patientName || '').trim();
    if (stored) return stored;
    if (typeof patientIdentityFromRecord === 'function') {
        const name = String(patientIdentityFromRecord(lesion || {}).name || '').trim();
        if (name) return name;
    }
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient()) {
        return String(currentPatient.name || '').trim() || 'Unnamed patient';
    }
    return 'Unnamed patient';
}

function inspectorPatientSmsHtml(lesion) {
    const sms = lesionSmsAcceptableResult(lesion);
    const tone = sms === 'yes' ? 'is-yes' : (sms === 'no' ? 'is-no' : 'is-unset');
    const name = typeof escapeHtml === 'function' ? escapeHtml(inspectorPatientDisplayName(lesion)) : inspectorPatientDisplayName(lesion);
    const label = typeof escapeHtml === 'function' ? escapeHtml(smsAcceptableResultLabel(sms)) : smsAcceptableResultLabel(sms);
    return `<p class="insp-patient-sms"><span class="insp-patient-sms-name">${name}</span><span class="insp-patient-sms-flag ${tone}">${label}</span></p>`;
}

function paintInspectorCaption(lesion) {
    const cap = document.querySelector('#inspLesionSlot .chart-inspector-caption')
        || document.querySelector('#chartLesionInspector .chart-inspector-caption');
    if (!cap || !lesion) return;
    const h2 = cap.querySelector('h2');
    if (h2) h2.textContent = lesion.location || 'No site';
    const html = inspectorPatientSmsHtml(lesion);
    const existing = cap.querySelector('.insp-patient-sms');
    if (existing) existing.outerHTML = html;
    else cap.insertAdjacentHTML('beforeend', html);
}

function inspectorOpt(current, value) {
    return String(current || '') === String(value) ? ' selected' : '';
}

function inspectorChecked(current, value) {
    return String(current || '') === String(value) ? ' checked' : '';
}

function inspectorDocPlanValue(lesion) {
    const planElValue = String(lesion?.plan || '');
    if (typeof isPunchShaveBiopsyPlan === 'function' && isPunchShaveBiopsyPlan(planElValue)) {
        return typeof examPlanSelectValue === 'function' ? examPlanSelectValue(lesion) : planElValue;
    }
    if (typeof isCuretteDiathermyPlan === 'function' && isCuretteDiathermyPlan(planElValue)) {
        return typeof CURETTE_DIATHERMY_PLAN === 'string' ? CURETTE_DIATHERMY_PLAN : 'Curette / Diathermy';
    }
    if (typeof isTopicalPlan === 'function' && isTopicalPlan(planElValue)) return 'Topical / Field Treatment';
    if (!planElValue && String(lesion?.proposedPlan || '') === 'topical') return 'Topical / Field Treatment';
    if (!planElValue && String(lesion?.proposedPlan || '') === 'excision') {
        return 'Formally Book Excision Procedure';
    }
    if (!planElValue && String(lesion?.proposedPlan || '') === 'biopsy') {
        return '';
    }
    if (!planElValue && String(lesion?.proposedPlan || '') === 'refer') return 'Refer / Specialist';
    if (!planElValue && String(lesion?.proposedPlan || '') === 'monitor') return 'Monitor / Reassure (Benign)';
    if (typeof lesionOpensAsOtherPlan === 'function' && lesionOpensAsOtherPlan(lesion)) {
        return typeof OTHER_CLINICAL_PLAN === 'string' ? OTHER_CLINICAL_PLAN : 'Other';
    }
    if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(planElValue)) {
        return typeof DECLINE_TREATMENT_PLAN === 'string' ? DECLINE_TREATMENT_PLAN : 'Declines treatment';
    }
    if (typeof isConfirmedHistologyExcisionPlan === 'function' && isConfirmedHistologyExcisionPlan(planElValue)) {
        return typeof FORMAL_EXCISION_PLAN === 'string'
            ? FORMAL_EXCISION_PLAN
            : 'Formally Book Excision Procedure';
    }
    return planElValue || 'Awaiting Assessment';
}

function renderInspectorDocumentationForm(lesion, unlocked) {
    const plan = inspectorDocPlanValue(lesion);
    const priorOn = typeof lesionUsesCopiedPriorHistology === 'function'
        ? lesionUsesCopiedPriorHistology(lesion)
        : !!(!lesion?.priorLesionId && (lesion?.priorHistologyDiagnosis || lesion?.priorHistologyResult || lesion?.priorHistologyCaseNumber));
    const biopsyKind = typeof biopsyKindFromLesion === 'function' ? biopsyKindFromLesion(lesion) : '';
    const punch = biopsyKind === 'punch' || /punch/i.test(lesion.biopsyType || '');
    const closure = (typeof normalizeExcisionClosure === 'function' ? normalizeExcisionClosure(lesion) : '') || lesion.excisionClosureType || 'Ellipse';
    const discussed = Array.isArray(lesion.topicalDiscussed) ? lesion.topicalDiscussed : [];
    const disabled = unlocked ? '' : ' disabled';
    const lockHint = unlocked
        ? ''
        : '<p class="insp-warn">Choose consult type in the toolbar to edit examination details.</p>';
    const mm = (id, value, placeholder) => `<div class="mm-field">
        <input type="number" id="${id}" value="${escapeHtml(value || '')}" placeholder="${placeholder}" min="0" step="0.1" inputmode="decimal" class="insp-input"${disabled}>
        <span class="mm-unit">mm</span>
    </div>`;
    const isAdd = !String(lesion.id || '').trim();
    return `<section class="insp-card" id="inspDocCard">
        <div class="insp-card-head">${isAdd ? 'Add lesion' : 'Edit lesion'}</div>
        <div class="insp-card-body">
            ${lockHint}
            <input type="hidden" id="inspEditLesionId" value="${escapeHtml(String(lesion.id || ''))}">
            <div class="insp-grid">
                <div>
                    <label class="insp-label" for="inspLesionLocation">Anatomical location</label>
                    <div class="loc-zone">
                        <input type="text" id="inspLesionLocation" class="insp-input loc-zone-input" value="${escapeHtml(lesion.location || '')}" placeholder="e.g. Right cheek"${disabled} autocomplete="off">
                        <p class="loc-zone-note" id="inspLesionLocationZoneNote"></p>
                    </div>
                </div>
                <div>
                    <label class="insp-label" for="inspLesionImpression">Provisional diagnosis</label>
                    <div class="dx-typeahead dx-typeahead-multi">
                        <div class="dx-chips"></div>
                        <input type="text" id="inspLesionImpression" class="insp-input" placeholder="Start typing to add one or more diagnoses"${disabled} autocomplete="off">
                        <div class="dx-suggest hidden" role="listbox"></div>
                        <input type="hidden" id="inspLesionImpressionCodes" value="${escapeHtml(lesion.impression || '')}">
                    </div>
                    <p class="insp-hint">Type to add each diagnosis. You can record more than one.</p>
                </div>
            </div>
            <div>
                <label class="insp-label" for="inspLesionMacroscopic">Macroscopic features</label>
                <input type="text" id="inspLesionMacroscopic" class="insp-input" value="${escapeHtml(lesion.macroscopic === 'Unspecified' ? '' : (lesion.macroscopic || ''))}" placeholder="e.g. 6mm erythematous pink nodule"${disabled}>
            </div>
            <div>
                <label class="insp-label">Dermoscopic features</label>
                <div id="inspLesionDermoscopyEditor"></div>
                <input type="hidden" id="inspLesionDermoscopy" value="${escapeHtml(lesion.dermoscopy === 'Unspecified' ? '' : (lesion.dermoscopy || ''))}">
            </div>
            <div>
                <label class="insp-label" for="inspLesionPlan">Management plan</label>
                <select id="inspLesionPlan" class="insp-select" onchange="handleInspectorPlanChange()"${disabled}>
                    <option value="">Choose a plan</option>
                    <option value="Awaiting Assessment"${inspectorOpt(plan, 'Awaiting Assessment')}>Awaiting Assessment</option>
                    <option value="Monitor / Reassure (Benign)"${inspectorOpt(plan, 'Monitor / Reassure (Benign)')}>Monitor / Reassure (Benign)</option>
                    <option value="Punch Biopsy"${inspectorOpt(plan, 'Punch Biopsy')}>Punch Biopsy</option>
                    <option value="Shave Biopsy"${inspectorOpt(plan, 'Shave Biopsy')}>Shave Biopsy</option>
                    <option value="Deep Saucerisation"${inspectorOpt(plan, 'Deep Saucerisation')}>Deep Saucerisation</option>
                    <option value="Curette / Diathermy"${inspectorOpt(plan, 'Curette / Diathermy')}>Curette / Diathermy</option>
                    <option value="Formally Book Excision Procedure"${inspectorOpt(plan, 'Formally Book Excision Procedure')}>Formally Book Excision Procedure</option>
                    <option value="Topical / Field Treatment"${inspectorOpt(plan, 'Topical / Field Treatment')}>Topical / Field Treatment</option>
                    <option value="Refer / Specialist"${inspectorOpt(plan, 'Refer / Specialist')}>Refer / Specialist</option>
                    <option value="Declines treatment"${inspectorOpt(plan, 'Declines treatment')}>Declines treatment</option>
                    <option value="Other"${inspectorOpt(plan, 'Other')}>Other</option>
                </select>
                <label class="insp-choice" style="margin-top:0.35rem">
                    <input type="checkbox" id="inspPriorHistologyEnabled" onchange="syncInspectorPriorHistologyFieldsUi()"${priorOn ? ' checked' : ''}${disabled}>
                    Previous biopsy / histology on file
                </label>
                <p class="insp-hint">Use with any plan. Copied prior results are not billed here.</p>
            </div>
            <div id="inspPlanMonitorFields" class="insp-sub hidden">
                <label class="insp-label" for="inspMonitorFollowUp">Follow-up</label>
                <select id="inspMonitorFollowUp" class="insp-select"${disabled}>
                    <option value="none"${inspectorOpt(lesion.monitorFollowUp || 'none', 'none')}>No scheduled follow-up</option>
                    <option value="2 weeks"${inspectorOpt(lesion.monitorFollowUp, '2 weeks')}>Review in 2 weeks</option>
                    <option value="4 weeks"${inspectorOpt(lesion.monitorFollowUp, '4 weeks')}>Review in 4 weeks</option>
                    <option value="8 weeks"${inspectorOpt(lesion.monitorFollowUp, '8 weeks')}>Review in 8 weeks</option>
                    <option value="3 months"${inspectorOpt(lesion.monitorFollowUp, '3 months')}>Review in 3 months</option>
                    <option value="6 months"${inspectorOpt(lesion.monitorFollowUp, '6 months')}>Review in 6 months</option>
                </select>
                <p class="insp-hint">A scheduled review keeps this lesion on Open until you clear it or open further management.</p>
            </div>
            <div id="inspPlanBiopsyFields" class="insp-sub hidden">
                <p class="insp-hint">Punch, shave, deep saucerisation, and curette / diathermy are separate plans.</p>
                <div id="inspExamShaveMeasureFields" class="${punch ? 'hidden' : ''}">
                    <p class="insp-hint">Lesion size / margin (optional)</p>
                    <div class="insp-grid" style="grid-template-columns:1fr 1fr 1fr">
                        ${mm('inspExamLesionLength', lesion.length, 'Length')}
                        ${mm('inspExamLesionWidth', lesion.width, 'Width')}
                        ${mm('inspExamLesionMargin', lesion.margin, 'Margin')}
                    </div>
                    <button type="button" class="btn-margin-suggest-link" onclick="openMarginSuggestModal('inspExamLesionMargin')"${disabled}>Suggest margin</button>
                </div>
                <div id="inspExamPunchMeasureFields" class="${punch ? '' : 'hidden'}">
                    <label class="insp-label" for="inspExamPunchSize">Punch size</label>
                    ${mm('inspExamPunchSize', lesion.punchSize, 'e.g. 3')}
                </div>
            </div>
            <div id="inspPlanExcisionFields" class="insp-sub is-excision hidden">
                <p class="insp-label" style="margin:0">Excision you are organising</p>
                <div class="insp-grid">
                    <div>
                        <label class="insp-label" for="inspExcisionMargin">Planned surgical margin</label>
                        <div class="mm-field-row">
                            ${mm('inspExcisionMargin', lesion.excisionMarginMm || lesion.excisionMargin, 'e.g. 4')}
                            <button type="button" class="btn-margin-suggest" onclick="openMarginSuggestModal('inspExcisionMargin')"${disabled}>Suggest</button>
                        </div>
                    </div>
                    <div>
                        <label class="insp-label" for="inspExcisionReconstruction">Closure type</label>
                        <select id="inspExcisionReconstruction" class="insp-select" onchange="handleInspectorClosureChange()"${disabled}>
                            <option value="Ellipse"${inspectorOpt(closure, 'Ellipse')}>Simple ellipse</option>
                            <option value="Secondary Intention"${inspectorOpt(closure, 'Secondary Intention')}>Secondary intention</option>
                            <option value="Flap"${inspectorOpt(closure, 'Flap')}>Flap</option>
                            <option value="Graft"${inspectorOpt(closure, 'Graft')}>Graft</option>
                            <option value="Graft + Flap"${inspectorOpt(closure, 'Graft + Flap')}>Flap + Graft</option>
                        </select>
                    </div>
                </div>
                <div id="inspConsultExcisionGraftWrap" class="hidden">
                    <label class="insp-label" for="inspConsultExcisionGraftType">Graft type</label>
                    <select id="inspConsultExcisionGraftType" class="insp-select"${disabled}>
                        <option value="Full-Thickness Skin Graft (FTSG)"${inspectorOpt(lesion.graftType || lesion.billingGraftType, 'Full-Thickness Skin Graft (FTSG)')}>Full-thickness (FTSG)</option>
                        <option value="Split-Skin Graft (SSG)"${inspectorOpt(lesion.graftType || lesion.billingGraftType, 'Split-Skin Graft (SSG)')}>Split-skin (SSG)</option>
                    </select>
                </div>
            </div>
            <div id="inspPlanTopicalFields" class="insp-sub is-topical hidden">
                <p class="insp-label" style="margin:0">Topical / field treatment</p>
                <div class="insp-actions" style="margin:0 0 0.35rem">
                    <button type="button" id="btnInspShowAkComparison" onclick="openAkComparisonModal()"${disabled}>Show comparison chart</button>
                    <button type="button" onclick="printAkComparisonChart()"${disabled}>Print comparison</button>
                </div>
                <p class="insp-hint">Tick the treatments you discussed. The comparison chart and printout use those columns.</p>
                <div class="insp-choice-list">
                    ${['cryotherapy|Cryotherapy', 'efudix|Efudix (5-fluorouracil)', 'efudix-calcipotriol|Efudix + Calcipotriol', 'aldara|Aldara (imiquimod)', 'pdt|Red Light PDT'].map((row) => {
                        const [value, label] = row.split('|');
                        return `<label class="insp-choice"><input type="checkbox" name="inspTopicalDiscussed" value="${value}"${discussed.includes(value) ? ' checked' : ''} onchange="onInspectorTopicalDiscussedChange()"${disabled}> ${label}</label>`;
                    }).join('')}
                </div>
                <p class="insp-label">Patient decision</p>
                <div class="insp-choice-row">
                    ${['cryotherapy|Cryotherapy', 'efudix|Efudix', 'efudix-calcipotriol|Efudix + Calcipotriol', 'aldara|Aldara', 'pdt|PDT', 'declined|Declined'].map((row) => {
                        const [value, label] = row.split('|');
                        return `<label class="insp-choice"><input type="radio" name="inspTopicalDecision" value="${value}"${inspectorChecked(lesion.topicalDecision, value)} onchange="handleInspectorTopicalDecisionChange()"${disabled}> ${label}</label>`;
                    }).join('')}
                </div>
                <div id="inspEfudixCoursePanel" class="hidden">
                    <p class="insp-label" style="margin:0">Efudix course</p>
                    <p class="insp-hint">Duration and frequency discussed for 5-fluorouracil (typically 2–4 weeks).</p>
                    <div class="insp-grid">
                        <div>
                            <label class="insp-label" for="inspEfudixDuration">Duration</label>
                            <select id="inspEfudixDuration" class="insp-select" onchange="syncCreamCourseUi(); updateOutput();"${disabled}>
                                ${creamSelectOptionsHtml(typeof EFUDIX_DURATION_OPTIONS !== 'undefined' ? EFUDIX_DURATION_OPTIONS : [], lesion.efudixDuration)}
                            </select>
                        </div>
                        <div>
                            <label class="insp-label" for="inspEfudixFrequency">Frequency</label>
                            <select id="inspEfudixFrequency" class="insp-select"${disabled}>
                                ${creamSelectOptionsHtml(typeof CREAM_FREQUENCY_OPTIONS !== 'undefined' ? CREAM_FREQUENCY_OPTIONS : [], lesion.efudixFrequency)}
                            </select>
                        </div>
                    </div>
                    <div id="inspEfudixDurationCustomWrap" class="${durationSelectValue(lesion.efudixDuration, typeof EFUDIX_DURATION_OPTIONS !== 'undefined' ? EFUDIX_DURATION_OPTIONS : []) === 'other' ? '' : 'hidden'}">
                        <label class="insp-label" for="inspEfudixDurationCustom">Custom duration</label>
                        <input type="text" id="inspEfudixDurationCustom" class="insp-input" value="${escapeHtml(durationSelectValue(lesion.efudixDuration, typeof EFUDIX_DURATION_OPTIONS !== 'undefined' ? EFUDIX_DURATION_OPTIONS : []) === 'other' ? (lesion.efudixDuration || '') : '')}" placeholder="e.g. 10 days, then review"${disabled}>
                    </div>
                </div>
                <div id="inspComboCoursePanel" class="hidden">
                    <p class="insp-label" style="margin:0">Efudix + Calcipotriol course</p>
                    <p class="insp-hint">Short combination course discussed (often 4 consecutive days, twice daily).</p>
                    <div class="insp-grid">
                        <div>
                            <label class="insp-label" for="inspComboDuration">Duration</label>
                            <select id="inspComboDuration" class="insp-select" onchange="syncCreamCourseUi(); updateOutput();"${disabled}>
                                ${creamSelectOptionsHtml(typeof COMBO_DURATION_OPTIONS !== 'undefined' ? COMBO_DURATION_OPTIONS : [], lesion.comboDuration)}
                            </select>
                        </div>
                        <div>
                            <label class="insp-label" for="inspComboFrequency">Frequency</label>
                            <select id="inspComboFrequency" class="insp-select"${disabled}>
                                ${creamSelectOptionsHtml(typeof CREAM_FREQUENCY_OPTIONS !== 'undefined' ? CREAM_FREQUENCY_OPTIONS : [], lesion.comboFrequency)}
                            </select>
                        </div>
                    </div>
                    <div id="inspComboDurationCustomWrap" class="${durationSelectValue(lesion.comboDuration, typeof COMBO_DURATION_OPTIONS !== 'undefined' ? COMBO_DURATION_OPTIONS : []) === 'other' ? '' : 'hidden'}">
                        <label class="insp-label" for="inspComboDurationCustom">Custom duration</label>
                        <input type="text" id="inspComboDurationCustom" class="insp-input" value="${escapeHtml(durationSelectValue(lesion.comboDuration, typeof COMBO_DURATION_OPTIONS !== 'undefined' ? COMBO_DURATION_OPTIONS : []) === 'other' ? (lesion.comboDuration || '') : '')}" placeholder="e.g. 4 mornings only"${disabled}>
                    </div>
                </div>
                <div id="inspPdtQuotePanel" class="hidden">
                    <p class="insp-label" style="margin:0">Red Light PDT quote</p>
                    <div class="insp-actions" style="margin:0">
                        <button type="button" onclick="openClinicSettingsModal('pdt')"${disabled}>Edit clinic PDT prices</button>
                    </div>
                    <p class="insp-hint">Tick every region in this field. Fees come from clinic PDT prices, or record a quoted fee below.</p>
                    <div id="inspPdtAreaChecklist" class="insp-choice-list"></div>
                    <p id="inspPdtQuotePreview" class="insp-hint">Select one or more body areas for this field.</p>
                    <div class="insp-grid">
                        <div>
                            <label class="insp-label" for="inspPdtCustomArea">Custom area</label>
                            <input type="text" id="inspPdtCustomArea" class="insp-input" value="${escapeHtml(lesion.pdtCustomArea || '')}" placeholder="e.g. Neck" oninput="updatePdtQuotePreview()"${disabled}>
                        </div>
                        <div>
                            <label class="insp-label" for="inspPdtCustomFee">Custom area fee $</label>
                            <input type="number" id="inspPdtCustomFee" class="insp-input" min="0" step="1" value="${escapeHtml(lesion.pdtCustomFee || '')}" placeholder="0" oninput="updatePdtQuotePreview()"${disabled}>
                        </div>
                    </div>
                    <div>
                        <label class="insp-label" for="inspPdtQuotedFee">Quoted fee for this field $</label>
                        <input type="number" id="inspPdtQuotedFee" class="insp-input" min="0" step="1" value="${escapeHtml(lesion.pdtQuotedFeeOverride || '')}" placeholder="Leave blank to use clinic area prices" oninput="updatePdtQuotePreview()"${disabled}>
                    </div>
                </div>
                <div>
                    <label class="insp-label" for="inspTopicalFollowUp">Follow-up</label>
                    <select id="inspTopicalFollowUp" class="insp-select"${disabled}>
                        <option value="none"${inspectorOpt(lesion.topicalFollowUp || 'none', 'none')}>No scheduled follow-up</option>
                        <option value="2 weeks"${inspectorOpt(lesion.topicalFollowUp, '2 weeks')}>Review in 2 weeks</option>
                        <option value="4 weeks"${inspectorOpt(lesion.topicalFollowUp, '4 weeks')}>Review in 4 weeks</option>
                        <option value="8 weeks"${inspectorOpt(lesion.topicalFollowUp, '8 weeks')}>Review in 8 weeks</option>
                        <option value="3 months"${inspectorOpt(lesion.topicalFollowUp, '3 months')}>Review in 3 months</option>
                        <option value="6 months"${inspectorOpt(lesion.topicalFollowUp, '6 months')}>Review in 6 months</option>
                    </select>
                </div>
                <div>
                    <label class="insp-label" for="inspTopicalNotes">Notes</label>
                    <input type="text" id="inspTopicalNotes" class="insp-input" value="${escapeHtml(lesion.topicalNotes || '')}"${disabled}>
                </div>
            </div>
            <div id="inspPlanDeclineFields" class="insp-sub is-decline hidden">
                ${typeof renderDeclinePlanFieldsHtml === 'function'
                    ? renderDeclinePlanFieldsHtml('insp', lesion, !unlocked)
                    : ''}
            </div>
            <div id="inspPlanOtherFields" class="insp-sub hidden">
                <p class="insp-label" style="margin:0">Other skin condition</p>
                <p class="insp-hint">For a presentation that is not a skin-cancer plan, such as dermatitis. This does not record an informed refusal.</p>
                <label class="insp-label" for="inspOtherPlanNote">Condition and plan</label>
                <textarea id="inspOtherPlanNote" rows="3" class="insp-textarea" placeholder="e.g. Seborrhoeic dermatitis of the scalp — ketoconazole shampoo"${disabled}>${escapeHtml((typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).note : lesion.otherPlanNote) || '')}</textarea>
                <label class="insp-label" for="inspOtherFollowUp">Review</label>
                <select id="inspOtherFollowUp" class="insp-select"${disabled}>
                    <option value="none"${inspectorOpt((typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp) || 'none', 'none')}>No scheduled review</option>
                    <option value="2 weeks"${inspectorOpt(typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp, '2 weeks')}>Review in 2 weeks</option>
                    <option value="4 weeks"${inspectorOpt(typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp, '4 weeks')}>Review in 4 weeks</option>
                    <option value="8 weeks"${inspectorOpt(typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp, '8 weeks')}>Review in 8 weeks</option>
                    <option value="3 months"${inspectorOpt(typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp, '3 months')}>Review in 3 months</option>
                    <option value="6 months"${inspectorOpt(typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(lesion).follow : lesion.otherFollowUp, '6 months')}>Review in 6 months</option>
                </select>
                <p class="insp-hint">A scheduled review keeps this on Open. At that visit you can add a note, clear it, or change the plan.</p>
            </div>
            <div id="inspPlanConfirmedHistoFields" class="insp-sub is-histo${priorOn ? '' : ' hidden'}">
                <p class="insp-label" style="margin:0">Previous biopsy / histology</p>
                <p class="insp-hint">Copy a prior result — old chart or a colleague’s biopsy. This is not billed here. Choose any management plan above.</p>
                <div class="insp-grid">
                    <div>
                        <label class="insp-label" for="inspPriorHistologyDiagnosis">Confirmed diagnosis</label>
                        <div class="dx-typeahead">
                            <input type="text" id="inspPriorHistologyDiagnosis" class="insp-input" value="${escapeHtml(lesion.priorHistologyDiagnosis || '')}" placeholder="e.g. basal cell carcinoma"${disabled} autocomplete="off">
                            <div class="dx-suggest hidden" role="listbox"></div>
                        </div>
                    </div>
                    <div>
                        <label class="insp-label" for="inspPriorProcedureKind">Prior procedure</label>
                        <select id="inspPriorProcedureKind" class="insp-select"${disabled}>
                            <option value="">Unknown</option>
                            <option value="punch"${inspectorOpt(lesion.priorProcedureKind, 'punch')}>Punch biopsy</option>
                            <option value="shave"${inspectorOpt(lesion.priorProcedureKind, 'shave')}>Shave biopsy</option>
                            <option value="saucerisation"${inspectorOpt(lesion.priorProcedureKind, 'saucerisation')}>Deep saucerisation</option>
                            <option value="curette"${inspectorOpt(lesion.priorProcedureKind, 'curette')}>Curette / diathermy</option>
                            <option value="excision"${inspectorOpt(lesion.priorProcedureKind, 'excision')}>Excision</option>
                            <option value="incisional"${inspectorOpt(lesion.priorProcedureKind, 'incisional')}>Incisional biopsy</option>
                        </select>
                    </div>
                    <div>
                        <label class="insp-label" for="inspPriorProcedureDate">Date of biopsy</label>
                        <input type="date" id="inspPriorProcedureDate" class="insp-input" value="${escapeHtml(String(lesion.priorProcedureAt || '').slice(0, 10))}"${disabled}>
                    </div>
                    <div>
                        <label class="insp-label" for="inspPriorHistologySource">Source</label>
                        <select id="inspPriorHistologySource" class="insp-select" onchange="syncInspectorPriorHistoSource()"${disabled}>
                            <option value="own_notes"${inspectorOpt(lesion.priorHistologySource || 'own_notes', 'own_notes')}>Own previous notes / old chart</option>
                            <option value="colleague"${inspectorOpt(lesion.priorHistologySource, 'colleague')}>Colleague / another clinic</option>
                        </select>
                    </div>
                    <div id="inspPriorHistologySourceNameWrap" class="${lesion.priorHistologySource === 'colleague' ? '' : 'hidden'}" style="grid-column:1 / -1">
                        <label class="insp-label" for="inspPriorHistologySourceName">Colleague / clinic</label>
                        <input type="text" id="inspPriorHistologySourceName" class="insp-input" value="${escapeHtml(lesion.priorHistologySourceName || '')}"${disabled}>
                    </div>
                    <div>
                        <label class="insp-label" for="inspPriorHistologyCaseNumber">Lab case number</label>
                        <input type="text" id="inspPriorHistologyCaseNumber" class="insp-input" value="${escapeHtml(lesion.priorHistologyCaseNumber || '')}"${disabled}>
                    </div>
                    <div>
                        <label class="insp-label" for="inspPriorHistologyPot">Pot / specimen</label>
                        <input type="text" id="inspPriorHistologyPot" class="insp-input" value="${escapeHtml(lesion.priorHistologyPot || '')}"${disabled}>
                    </div>
                </div>
                <div>
                    <label class="insp-label" for="inspPriorHistologyResult">Result / report</label>
                    <textarea id="inspPriorHistologyResult" rows="3" class="insp-textarea"${disabled}>${escapeHtml(lesion.priorHistologyResult || '')}</textarea>
                </div>
            </div>
            <div class="insp-actions">
                <button type="button" onclick="cancelInspectorLesionForm()">Cancel</button>
                <button type="button" class="insp-save" id="btnSaveInspectorDoc" onclick="saveInspectorLesionDocumentation()"${disabled}>Save lesion</button>
            </div>
        </div>
    </section>`;
}

function inspectorAwaitsResultPlan(lesion) {
    if (!lesion) return false;
    if (typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(lesion)) return false;
    const status = typeof lesionLifecycleStatus === 'function'
        ? lesionLifecycleStatus(lesion)
        : lesion.managementStatus;
    const histo = typeof lesionHasSavedHistology === 'function'
        ? lesionHasSavedHistology(lesion)
        : !!String(lesion.histologyResult || '').trim();
    return histo && (status === 'awaiting_plan' || !String(lesion.resultPlan || '').trim());
}

function inspectorCanSetResultPlan(lesion) {
    if (!lesion) return false;
    if (typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(lesion)) return false;
    if (typeof lesionReviewDispositionKind === 'function' && lesionReviewDispositionKind(lesion) === 'cancel_plan') return false;
    if (typeof lesionAllowsReviewDisposition === 'function' && lesionAllowsReviewDisposition(lesion)) return true;
    if (typeof isTopicalFollowUpLesion === 'function' && isTopicalFollowUpLesion(lesion)) return true;
    return !!(typeof lesionHasSavedHistology === 'function'
        ? lesionHasSavedHistology(lesion)
        : String(lesion?.histologyResult || '').trim());
}

function inspectorShowsHistologyEntry(lesion) {
    return typeof inspectorNeedsHistologyEntry === 'function'
        ? inspectorNeedsHistologyEntry(lesion)
        : !!(lesion && (lesion.procedureCompletedAt || lesion.excisionFinalisedAt) && !String(lesion.histologyResult || '').trim());
}

function renderFurtherActionDateCard(lesion) {
    if (!lesion) return '';
    const active = typeof isActiveManagementStatus === 'function'
        ? isActiveManagementStatus(lesion.managementStatus)
        : false;
    if (!active) return '';
    const date = typeof normalizeFurtherActionDate === 'function'
        ? normalizeFurtherActionDate(lesion.furtherActionDate)
        : '';
    const saved = date && typeof formatFurtherActionDateLabel === 'function'
        ? formatFurtherActionDateLabel(date)
        : '';
    return `<section class="insp-card" id="inspFurtherActionCard">
        <div class="insp-card-head">Further action</div>
        <div class="insp-card-body">
            <label class="insp-label" for="inspFurtherActionDate">Next attention date</label>
            <p class="insp-hint">The day this lesion next needs attention. Leave it blank to keep the lesion on Needs attention now. A later date hides it from Open lesions and Requires management until that day. You can change it after contact, after a procedure is planned, or if the patient does not attend.</p>
            <div class="further-action-row">
                <input type="date" id="inspFurtherActionDate" class="insp-input" value="${escapeHtml(date)}" onchange="saveFurtherActionDateFromInspector()">
                <button type="button" onclick="clearFurtherActionDateFromInspector()">Clear</button>
            </div>
            <p class="insp-hint">${saved ? ('Saved: ' + escapeHtml(saved)) : 'No date set.'}</p>
        </div>
    </section>`;
}

function renderInspectorHistologyEntryForm(lesion) {
    if (!inspectorShowsHistologyEntry(lesion)) return '';
    const id = String(lesion.id || '');
    const caseNumber = lesion.histologyCaseNumber
        || (typeof histologyBatchSharedCaseNumber === 'function' ? histologyBatchSharedCaseNumber(lesion) : '')
        || '';
    const pot = lesion.histologyPot || '';
    return `<section class="insp-card" id="inspHistologyEntryCard">
        <div class="insp-card-head">Enter histology</div>
        <div class="insp-card-body">
            <input type="hidden" id="inspHistologyLesionId" value="${escapeHtml(id)}">
            <p class="insp-hint">Record diagnosis, result, and lab details. The plan appears after this result is saved.</p>
            <div>
                <label class="insp-label" for="inspHistologyDiagnosis">Diagnosis</label>
                <div class="dx-typeahead">
                    <input type="text" id="inspHistologyDiagnosis" class="insp-input" placeholder="Start typing, e.g. infiltrative or basal cell carcinoma" autocomplete="off" oninput="if (typeof syncHistologyBillingTypeFromResult === 'function') syncHistologyBillingTypeFromResult()">
                    <div class="dx-suggest hidden" role="listbox"></div>
                </div>
            </div>
            <div>
                <label class="insp-label" for="inspHistologyResultText">Result</label>
                <textarea id="inspHistologyResultText" rows="4" class="insp-textarea" placeholder="e.g. BCC, margins clear" oninput="if (typeof syncHistologyBillingTypeFromResult === 'function') syncHistologyBillingTypeFromResult()">${escapeHtml(lesion.histologyResult || '')}</textarea>
            </div>
            <div class="insp-grid">
                <div>
                    <label class="insp-label" for="inspHistologyCaseNumber">Lab case number</label>
                    <input type="text" id="inspHistologyCaseNumber" class="insp-input" value="${escapeHtml(caseNumber)}" placeholder="e.g. S26-04512" autocomplete="off">
                    <p class="insp-hint">Optional. Pots from the same Finish procedure share one lab number.</p>
                </div>
                <div>
                    <label class="insp-label" for="inspHistologyPot">Pot / specimen</label>
                    <input type="text" id="inspHistologyPot" class="insp-input" value="${escapeHtml(pot)}" placeholder="e.g. 2 or B" autocomplete="off">
                </div>
            </div>
            <div id="inspHistologyCaseShareWrap" class="hidden">
                <label class="insp-choice">
                    <input type="checkbox" id="inspHistologyApplyCaseToSiblings">
                    <span>Also set this case number on <span id="inspHistologyCaseShareCount">0</span> <span id="inspHistologyCaseShareKind">other pots from this procedure</span>. Each keeps its own pot and result.</span>
                </label>
                <p id="inspHistologyCaseShareList" class="insp-hint"></p>
            </div>
            <div>
                <p class="insp-label">Billing type</p>
                <p id="inspHistologyBillingTypeStatus" class="insp-hint">Assigned automatically from the diagnosis and result.</p>
                <p id="inspHistologyBillingTypeHint" class="insp-hint hidden"></p>
                <input type="hidden" id="inspHistologyBillingType" value="">
                <div id="inspHistologyBillingTypeFallback" class="hidden">
                    <label class="insp-label" for="inspHistologyBillingTypeOverride">Could not classify this result</label>
                    <select id="inspHistologyBillingTypeOverride" class="insp-select" onchange="if (typeof onHistologyBillingTypeOverrideChange === 'function') onHistologyBillingTypeOverrideChange()">
                        <option value="">Choose benign, malignant, or confirmed melanoma…</option>
                        <option value="benign">Benign</option>
                        <option value="malignant">Malignant</option>
                        <option value="confirmed_melanoma">Confirmed melanoma</option>
                    </select>
                </div>
            </div>
            <p id="inspHistologyUrgentNote" class="insp-warn hidden">Urgent — phone today if the patient is not in the room.</p>
            <div class="insp-actions">
                <button type="button" onclick="copyHistologyResultNote()">Copy note</button>
                <button type="button" onclick="copyHistologyReceptionMessage()">Copy reception</button>
                <button type="button" class="insp-save" id="btnSaveInspectorHistology" onclick="submitHistologyModal()">Save result</button>
            </div>
        </div>
    </section>`;
}

function inspectorNotePlaceholder(lesion) {
    if (typeof lesionReviewDispositionCopy === 'function') {
        const copy = lesionReviewDispositionCopy(lesion);
        if (copy && copy.kind && copy.kind !== 'result' && copy.kind !== 'cancel_plan') return copy.placeholder;
    }
    if (typeof isTopicalFollowUpLesion === 'function' && isTopicalFollowUpLesion(lesion)) {
        return 'e.g. Field clear at review — no further treatment';
    }
    const done = !!(lesion && typeof lesionProcedureDone === 'function' && lesionProcedureDone(lesion));
    if (!done) return 'e.g. Advised to rebook for procedure';
    if (!inspectorCanSetResultPlan(lesion)) return 'e.g. Advised result not back yet';
    return 'e.g. Morning review — desk to phone after 10';
}

function renderInspectorAwaitingPlanFields(lesion) {
    const discussed = Array.isArray(lesion?.topicalDiscussed) ? lesion.topicalDiscussed : [];
    const punch = (typeof biopsyKindFromLesion === 'function' ? biopsyKindFromLesion(lesion) === 'punch' : /punch/i.test(lesion?.biopsyType || ''));
    const closure = (typeof normalizeExcisionClosure === 'function' ? normalizeExcisionClosure(lesion) : '') || lesion?.excisionClosureType || 'Ellipse';
    const mm = (id, value, placeholder) => `<div class="mm-field">
        <input type="number" id="${id}" value="${escapeHtml(value || '')}" placeholder="${placeholder}" min="0" step="0.1" inputmode="decimal" class="insp-input">
        <span class="mm-unit">mm</span>
    </div>`;
    return `<div id="inspAwaitingPlanFields">
                <label class="insp-label" for="inspLesionPlan">Management plan</label>
                <select id="inspLesionPlan" class="insp-select" onchange="handleInspectorPlanChange()">
                    <option value="">Choose a plan</option>
                    <option value="Monitor / Reassure (Benign)">Monitor / Reassure (Benign)</option>
                    <option value="Punch Biopsy">Punch Biopsy</option>
                    <option value="Shave Biopsy">Shave Biopsy</option>
                    <option value="Deep Saucerisation">Deep Saucerisation</option>
                    <option value="Curette / Diathermy">Curette / Diathermy</option>
                    <option value="Formally Book Excision Procedure">Formally Book Excision Procedure</option>
                    <option value="Topical / Field Treatment">Topical / Field Treatment</option>
                    <option value="Refer / Specialist">Refer / Specialist</option>
                    <option value="Declines treatment">Declines treatment</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            <div id="inspPlanMonitorFields" class="insp-sub hidden">
                <label class="insp-label" for="inspMonitorFollowUp">Follow-up</label>
                <select id="inspMonitorFollowUp" class="insp-select">
                    <option value="none">No scheduled follow-up</option>
                    <option value="2 weeks">Review in 2 weeks</option>
                    <option value="4 weeks">Review in 4 weeks</option>
                    <option value="8 weeks">Review in 8 weeks</option>
                    <option value="3 months">Review in 3 months</option>
                    <option value="6 months">Review in 6 months</option>
                </select>
            </div>
            <div id="inspPlanBiopsyFields" class="insp-sub hidden">
                <p class="insp-hint">Punch, shave, deep saucerisation, and curette / diathermy are separate plans.</p>
                <div id="inspExamShaveMeasureFields" class="${punch ? 'hidden' : ''}">
                    <div class="insp-grid" style="grid-template-columns:1fr 1fr 1fr">
                        ${mm('inspExamLesionLength', lesion?.length, 'Length')}
                        ${mm('inspExamLesionWidth', lesion?.width, 'Width')}
                        ${mm('inspExamLesionMargin', lesion?.margin, 'Margin')}
                    </div>
                </div>
                <div id="inspExamPunchMeasureFields" class="${punch ? '' : 'hidden'}">
                    <label class="insp-label" for="inspExamPunchSize">Punch size</label>
                    ${mm('inspExamPunchSize', lesion?.punchSize, 'e.g. 3')}
                </div>
            </div>
            <div id="inspPlanExcisionFields" class="insp-sub is-excision hidden">
                <div class="insp-grid">
                    <div>
                        <label class="insp-label" for="inspExcisionMargin">Planned surgical margin</label>
                        ${mm('inspExcisionMargin', lesion?.excisionMarginMm || lesion?.excisionMargin, 'e.g. 4')}
                    </div>
                    <div>
                        <label class="insp-label" for="inspExcisionReconstruction">Closure type</label>
                        <select id="inspExcisionReconstruction" class="insp-select" onchange="handleInspectorClosureChange()">
                            <option value="Ellipse"${inspectorOpt(closure, 'Ellipse')}>Simple ellipse</option>
                            <option value="Secondary Intention"${inspectorOpt(closure, 'Secondary Intention')}>Secondary intention</option>
                            <option value="Flap"${inspectorOpt(closure, 'Flap')}>Flap</option>
                            <option value="Graft"${inspectorOpt(closure, 'Graft')}>Graft</option>
                            <option value="Graft + Flap"${inspectorOpt(closure, 'Graft + Flap')}>Flap + Graft</option>
                        </select>
                    </div>
                </div>
                <div id="inspConsultExcisionGraftWrap" class="hidden">
                    <label class="insp-label" for="inspConsultExcisionGraftType">Graft type</label>
                    <select id="inspConsultExcisionGraftType" class="insp-select">
                        <option value="Full-Thickness Skin Graft (FTSG)">Full-thickness (FTSG)</option>
                        <option value="Split-Skin Graft (SSG)">Split-skin (SSG)</option>
                    </select>
                </div>
            </div>
            <div id="inspPlanTopicalFields" class="insp-sub is-topical hidden">
                <p class="insp-hint">Tick the treatments you discussed.</p>
                <div class="insp-choice-list">
                    ${['cryotherapy|Cryotherapy', 'efudix|Efudix (5-fluorouracil)', 'efudix-calcipotriol|Efudix + Calcipotriol', 'aldara|Aldara (imiquimod)', 'pdt|Red Light PDT'].map((row) => {
                        const [value, label] = row.split('|');
                        return `<label class="insp-choice"><input type="checkbox" name="inspTopicalDiscussed" value="${value}"${discussed.includes(value) ? ' checked' : ''}> ${label}</label>`;
                    }).join('')}
                </div>
                <p class="insp-label">Patient decision</p>
                <div class="insp-choice-row">
                    ${['cryotherapy|Cryotherapy', 'efudix|Efudix', 'efudix-calcipotriol|Efudix + Calcipotriol', 'aldara|Aldara', 'pdt|PDT', 'declined|Declined'].map((row) => {
                        const [value, label] = row.split('|');
                        return `<label class="insp-choice"><input type="radio" name="inspTopicalDecision" value="${value}"> ${label}</label>`;
                    }).join('')}
                </div>
                <label class="insp-label" for="inspTopicalFollowUp">Follow-up</label>
                <select id="inspTopicalFollowUp" class="insp-select">
                    <option value="none">No scheduled follow-up</option>
                    <option value="2 weeks">Review in 2 weeks</option>
                    <option value="4 weeks">Review in 4 weeks</option>
                    <option value="8 weeks">Review in 8 weeks</option>
                    <option value="3 months">Review in 3 months</option>
                    <option value="6 months">Review in 6 months</option>
                </select>
                <label class="insp-label" for="inspTopicalNotes">Notes</label>
                <input type="text" id="inspTopicalNotes" class="insp-input" value="${escapeHtml(lesion?.topicalNotes || '')}">
            </div>
            <div id="inspPlanDeclineFields" class="insp-sub is-decline hidden">
                ${typeof renderDeclinePlanFieldsHtml === 'function' ? renderDeclinePlanFieldsHtml('insp', lesion, false) : ''}
            </div>
            <div id="inspPlanOtherFields" class="insp-sub hidden">
                <label class="insp-label" for="inspOtherPlanNote">Condition and plan</label>
                <textarea id="inspOtherPlanNote" rows="3" class="insp-textarea">${escapeHtml(lesion?.otherPlanNote || '')}</textarea>
                <label class="insp-label" for="inspOtherFollowUp">Review</label>
                <select id="inspOtherFollowUp" class="insp-select">
                    <option value="none">No scheduled review</option>
                    <option value="2 weeks">Review in 2 weeks</option>
                    <option value="4 weeks">Review in 4 weeks</option>
                    <option value="8 weeks">Review in 8 weeks</option>
                    <option value="3 months">Review in 3 months</option>
                    <option value="6 months">Review in 6 months</option>
                </select>
            </div>`;
}

function renderInspectorPlanContactForm(lesion) {
    const showPlan = inspectorCanSetResultPlan(lesion);
    const awaitsPlan = inspectorAwaitsResultPlan(lesion);
    const alreadyNfa = typeof lesionAlreadyClinicallyFinalised === 'function'
        ? lesionAlreadyClinicallyFinalised(lesion)
        : (lesion?.resultPlan === 'no_followup' || lesion?.managementStatus === 'no_followup');
    const further = lesion?.resultPlan === 'further_management' || lesion?.resultPlan === 'plan_excision';
    const planVal = showPlan ? (further ? 'further_management' : (alreadyNfa ? 'no_followup' : '')) : '';
    const proposed = String(lesion?.proposedPlan || '').trim();
    const notes = typeof renderLesionNotesListHtml === 'function' ? renderLesionNotesListHtml(lesion) : '';
    const copy = typeof lesionReviewDispositionCopy === 'function'
        ? lesionReviewDispositionCopy(lesion)
        : null;
    const topicalReview = typeof isTopicalFollowUpLesion === 'function' && isTopicalFollowUpLesion(lesion);
    const reviewHeading = copy?.heading || (topicalReview ? 'This review' : 'Clinical plan');
    const nfaLabel = copy?.nfa || (topicalReview ? 'Cleared / no further action' : 'No further action');
    const furtherLabel = copy?.further || 'Needs further management';
    const nfaHint = copy?.hint || (topicalReview
        ? 'Cleared at this review — no further action. The original topical episode stays on the history.'
        : 'Confirming no further action clinically finalises this lesion. You can reopen it later if more treatment is needed.');
    const cardTitle = !showPlan ? 'Notes' : (reviewHeading === 'This review' ? 'This review' : 'Plan');
    const choiceHeading = reviewHeading === 'This review' ? '' : `<p class="insp-label">${reviewHeading}</p>`;
    const planBlock = showPlan ? (awaitsPlan ? `<div>
                ${choiceHeading}
                <div class="insp-choice-list">
                    <label class="insp-choice"><input type="radio" name="inspHistologyNext" value="no_followup"${inspectorChecked(planVal, 'no_followup')} onchange="onInspectorManagePlanChange()"> ${nfaLabel}</label>
                </div>
                <p id="inspManageLesionNfaHint" class="insp-hint${planVal === 'no_followup' ? '' : ' hidden'}">${nfaHint}</p>
                ${renderInspectorAwaitingPlanFields(lesion)}
            </div>` : `<div>
                ${choiceHeading}
                <div class="insp-choice-list">
                    <label class="insp-choice"><input type="radio" name="inspHistologyNext" value="no_followup"${inspectorChecked(planVal, 'no_followup')} onchange="onInspectorManagePlanChange()"> ${nfaLabel}</label>
                    <label class="insp-choice"><input type="radio" name="inspHistologyNext" value="further_management"${inspectorChecked(planVal, 'further_management')} onchange="onInspectorManagePlanChange()"> ${furtherLabel}</label>
                </div>
                <p id="inspManageLesionNfaHint" class="insp-hint${planVal === 'no_followup' ? '' : ' hidden'}">${nfaHint}</p>
            </div>
            <div id="inspProposedPlanWrap" class="${further ? '' : 'hidden'} space-y-2">
                <p class="insp-label">Proposed plan <span style="font-weight:500;text-transform:none;letter-spacing:0">(optional)</span></p>
                <div class="insp-choice-row">
                    <label class="insp-choice"><input type="radio" name="inspHistologyProposedPlan" value=""${inspectorChecked(proposed, '') || !proposed ? ' checked' : ''}> Undecided</label>
                    <label class="insp-choice"><input type="radio" name="inspHistologyProposedPlan" value="topical"${inspectorChecked(proposed, 'topical')}> Topical / field</label>
                    <label class="insp-choice"><input type="radio" name="inspHistologyProposedPlan" value="excision"${inspectorChecked(proposed, 'excision')}> Excision</label>
                    <label class="insp-choice"><input type="radio" name="inspHistologyProposedPlan" value="biopsy"${inspectorChecked(proposed, 'biopsy')}> Biopsy</label>
                    <label class="insp-choice"><input type="radio" name="inspHistologyProposedPlan" value="monitor"${inspectorChecked(proposed, 'monitor')}> Monitor</label>
                    <label class="insp-choice"><input type="radio" name="inspHistologyProposedPlan" value="refer"${inspectorChecked(proposed, 'refer')}> Refer</label>
                </div>
                <div>
                    <label class="insp-label" for="inspHistologyProposedPlanNote">Note</label>
                    <input type="text" id="inspHistologyProposedPlanNote" class="insp-input" value="${escapeHtml(lesion.proposedPlanNote || '')}" placeholder="e.g. Efudix forehead · discuss with patient">
                </div>
            </div>`) : '';
    const lesionId = escapeHtml(String(lesion.id || ''));
    const noteCard = `<section class="insp-card" id="inspLesionNotesCard">
        <div class="insp-card-head">Notes</div>
        <div class="insp-card-body">
            ${showPlan ? '' : `<input type="hidden" id="inspManageLesionId" value="${lesionId}">`}
            ${notes}
            <textarea id="inspLesionNote" rows="2" class="insp-textarea" aria-label="Add note" placeholder="${escapeHtml(inspectorNotePlaceholder(lesion))}"></textarea>
            <div class="insp-actions">
                <button type="button" class="insp-save" id="btnAddInspectorNote" onclick="submitInspectorLesionNote()">Add note</button>
            </div>
        </div>
    </section>`;
    if (!showPlan) return noteCard;
    return `<section class="insp-card" id="inspPlanContactCard">
        <div class="insp-card-head">${cardTitle}</div>
        <div class="insp-card-body">
            <input type="hidden" id="inspManageLesionId" value="${lesionId}">
            ${planBlock}
            <div class="insp-actions">
                <button type="button" class="insp-save" id="btnSaveInspectorManage" onclick="submitInspectorManageLesion()">Save plan</button>
            </div>
        </div>
    </section>
    ${noteCard}`;
}

function bindInspectorHistologyEntry(lesion) {
    if (!document.getElementById('inspHistologyResultText')) return;
    if (typeof bindDiagnosisTypeahead === 'function') {
        bindDiagnosisTypeahead('inspHistologyDiagnosis', {
            onChange: () => {
                if (typeof syncHistologyBillingTypeFromResult === 'function') syncHistologyBillingTypeFromResult();
            }
        });
        if (typeof setDiagnosisTypeahead === 'function') {
            setDiagnosisTypeahead('inspHistologyDiagnosis', lesion?.histologyDiagnosis || '');
        }
    }
    if (typeof fillHistologyCaseShareUI === 'function') fillHistologyCaseShareUI(lesion);
    if (typeof syncHistologyBillingTypeFromResult === 'function') syncHistologyBillingTypeFromResult();
}

function bindInspectorTypeaheads() {
    if (typeof bindLocationZoneField === 'function') {
        bindLocationZoneField('inspLesionLocation', { noteId: 'inspLesionLocationZoneNote' });
    }
    if (typeof bindDiagnosisTypeahead !== 'function') return;
    bindDiagnosisTypeahead('inspLesionImpression', {
        multi: true,
        hiddenId: 'inspLesionImpressionCodes',
        onChange: () => {
            if (typeof handleExamDiagnosisChange === 'function') handleExamDiagnosisChange();
        }
    });
    bindDiagnosisTypeahead('inspPriorHistologyDiagnosis', {
        onChange: (value) => {
            const existing = typeof readInspectorImpression === 'function' ? readInspectorImpression() : '';
            if (!existing && value && typeof setDiagnosisTypeahead === 'function') {
                setDiagnosisTypeahead('inspLesionImpression', value);
            }
        }
    });
    if (typeof setDiagnosisTypeahead === 'function') {
        const hidden = document.getElementById('inspLesionImpressionCodes');
        setDiagnosisTypeahead('inspLesionImpression', hidden?.value || '');
        const prior = document.getElementById('inspPriorHistologyDiagnosis');
        if (prior) setDiagnosisTypeahead('inspPriorHistologyDiagnosis', prior.value);
    }
}

function onInspectorTopicalDiscussedChange() {
    if (typeof renderAkComparisonTable === 'function') renderAkComparisonTable();
    if (typeof updateAkComparisonControls === 'function') updateAkComparisonControls();
    if (typeof updateTopicalFieldVisibility === 'function') updateTopicalFieldVisibility();
    if (typeof renderPdtAreaSelect === 'function') renderPdtAreaSelect();
}

function handleInspectorPlanChange() {
    const plan = document.getElementById('inspLesionPlan')?.value || '';
    const bFields = document.getElementById('inspPlanBiopsyFields');
    const eFields = document.getElementById('inspPlanExcisionFields');
    const tFields = document.getElementById('inspPlanTopicalFields');
    const dFields = document.getElementById('inspPlanDeclineFields');
    const oFields = document.getElementById('inspPlanOtherFields');
    const mFields = document.getElementById('inspPlanMonitorFields');
    if (bFields) bFields.classList.add('hidden');
    if (eFields) eFields.classList.add('hidden');
    if (tFields) tFields.classList.add('hidden');
    if (dFields) dFields.classList.add('hidden');
    if (oFields) oFields.classList.add('hidden');
    if (mFields) mFields.classList.add('hidden');
    if (typeof isMonitorLesionPlan === 'function' ? isMonitorLesionPlan(plan) : /Monitor/i.test(plan)) {
        if (mFields) mFields.classList.remove('hidden');
    } else if ((typeof isPunchShaveBiopsyPlan === 'function' && isPunchShaveBiopsyPlan(plan))
        || (typeof isCuretteDiathermyPlan === 'function' && isCuretteDiathermyPlan(plan))) {
        if (bFields) bFields.classList.remove('hidden');
        handleInspectorBiopsyTypeChange();
    } else if (typeof isExcisionBookingPlan === 'function' && isExcisionBookingPlan(plan)) {
        if (eFields) eFields.classList.remove('hidden');
        handleInspectorClosureChange();
    } else if (typeof isTopicalPlan === 'function' && isTopicalPlan(plan)) {
        if (tFields) tFields.classList.remove('hidden');
        if (typeof updateAkComparisonControls === 'function') updateAkComparisonControls();
        if (typeof renderPdtAreaSelect === 'function') {
            const lesion = typeof inspectorFormLesion === 'function' ? inspectorFormLesion() : null;
            const regionIds = (typeof normalizePdtRegions === 'function' && lesion)
                ? normalizePdtRegions(lesion).map((row) => row.id).filter((id) => id && id !== 'pdt-custom')
                : [];
            renderPdtAreaSelect(regionIds);
        }
        if (typeof fillCreamCourseFields === 'function') {
            const lesion = typeof inspectorFormLesion === 'function' ? inspectorFormLesion() : null;
            fillCreamCourseFields(lesion || {});
        }
        if (typeof updateTopicalFieldVisibility === 'function') updateTopicalFieldVisibility();
    } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan)) {
        if (dFields) dFields.classList.remove('hidden');
        if (typeof syncDeclinePlanUi === 'function') syncDeclinePlanUi('insp');
    } else if (typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan)) {
        if (oFields) oFields.classList.remove('hidden');
    }
    syncInspectorPriorHistologyFieldsUi();
}

function handleInspectorBiopsyTypeChange() {
    const plan = document.getElementById('inspLesionPlan')?.value || '';
    const isPunch = typeof isPunchBiopsyPlan === 'function' ? isPunchBiopsyPlan(plan) : /punch/i.test(plan);
    document.getElementById('inspExamShaveMeasureFields')?.classList.toggle('hidden', isPunch);
    document.getElementById('inspExamPunchMeasureFields')?.classList.toggle('hidden', !isPunch);
}

function handleInspectorClosureChange() {
    const closure = document.getElementById('inspExcisionReconstruction')?.value || '';
    const wrap = document.getElementById('inspConsultExcisionGraftWrap');
    if (wrap) wrap.classList.toggle('hidden', !(typeof closureNeedsGraftType === 'function' && closureNeedsGraftType(closure)));
}

function syncInspectorPriorHistoSource() {
    const source = document.getElementById('inspPriorHistologySource')?.value || '';
    document.getElementById('inspPriorHistologySourceNameWrap')?.classList.toggle('hidden', source !== 'colleague');
}

function inspectorPriorHistologyEnabled() {
    return !!document.getElementById('inspPriorHistologyEnabled')?.checked;
}

function syncInspectorPriorHistologyFieldsUi() {
    const on = inspectorPriorHistologyEnabled();
    document.getElementById('inspPlanConfirmedHistoFields')?.classList.toggle('hidden', !on);
    if (on) syncInspectorPriorHistoSource();
}

function syncInspectorFollowUpUi() {
    const plan = document.querySelector('input[name="inspHistologyNext"]:checked')?.value || '';
    const proposedWrap = document.getElementById('inspProposedPlanWrap');
    if (proposedWrap) proposedWrap.classList.toggle('hidden', plan !== 'further_management' && plan !== 'plan_excision');
    const nfaHint = document.getElementById('inspManageLesionNfaHint');
    if (nfaHint) nfaHint.classList.toggle('hidden', plan !== 'no_followup');
    const awaitingFields = document.getElementById('inspAwaitingPlanFields');
    if (awaitingFields) {
        const hidePlan = plan === 'no_followup';
        awaitingFields.classList.toggle('hidden', hidePlan);
        ['inspPlanMonitorFields', 'inspPlanBiopsyFields', 'inspPlanExcisionFields', 'inspPlanTopicalFields', 'inspPlanDeclineFields', 'inspPlanOtherFields'].forEach((id) => {
            const el = document.getElementById(id);
            if (el && hidePlan) el.classList.add('hidden');
        });
        if (!hidePlan && typeof handleInspectorPlanChange === 'function') handleInspectorPlanChange();
    }
}

function onInspectorManagePlanChange() {
    manageLesionUiSource = 'inspector';
    const next = document.querySelector('input[name="inspHistologyNext"]:checked')?.value || '';
    const lesion = typeof histologyDraftLesion === 'function' ? histologyDraftLesion() : null;
    if (next === 'no_followup' && !manageLesionNfaConfirmed
        && !(typeof lesionAlreadyClinicallyFinalised === 'function' && lesionAlreadyClinicallyFinalised(lesion))) {
        const nfaEl = document.querySelector('input[name="inspHistologyNext"][value="no_followup"]');
        if (nfaEl) nfaEl.checked = false;
        const prev = manageLesionPrevPlan && manageLesionPrevPlan !== 'no_followup'
            ? document.querySelector('input[name="inspHistologyNext"][value="' + manageLesionPrevPlan + '"]')
            : null;
        if (prev) prev.checked = true;
        manageLesionPendingSave = true;
        if (typeof openManageLesionNfaConfirm === 'function') openManageLesionNfaConfirm();
        return;
    }
    if (next === 'further_management') manageLesionNfaConfirmed = false;
    if (next) manageLesionPrevPlan = next;
    syncInspectorFollowUpUi();
}

function readInspectorImpression() {
    if (typeof readDiagnosisTypeahead === 'function') return readDiagnosisTypeahead('inspLesionImpression');
    return document.getElementById('inspLesionImpression')?.value.trim() || '';
}

function collectInspectorCopiedPriorHistology(existing) {
    const diagnosis = typeof readDiagnosisTypeahead === 'function'
        ? readDiagnosisTypeahead('inspPriorHistologyDiagnosis')
        : (document.getElementById('inspPriorHistologyDiagnosis')?.value.trim() || '');
    const result = document.getElementById('inspPriorHistologyResult')?.value.trim() || '';
    const caseNumber = typeof normalizeHistologyCaseNumber === 'function'
        ? normalizeHistologyCaseNumber(document.getElementById('inspPriorHistologyCaseNumber')?.value)
        : (document.getElementById('inspPriorHistologyCaseNumber')?.value.trim() || '');
    const pot = typeof normalizeHistologyPot === 'function'
        ? normalizeHistologyPot(document.getElementById('inspPriorHistologyPot')?.value)
        : (document.getElementById('inspPriorHistologyPot')?.value.trim() || '');
    return {
        priorHistologyDiagnosis: diagnosis,
        priorHistologyResult: result || diagnosis,
        priorHistologyCaseNumber: caseNumber,
        priorHistologyPot: pot,
        priorProcedureKind: document.getElementById('inspPriorProcedureKind')?.value || '',
        priorProcedureAt: document.getElementById('inspPriorProcedureDate')?.value || '',
        priorHistologySource: document.getElementById('inspPriorHistologySource')?.value || 'own_notes',
        priorHistologySourceName: document.getElementById('inspPriorHistologySourceName')?.value.trim() || '',
        priorBreslowMm: existing?.priorBreslowMm || ''
    };
}

function readInspectorTopicalFields(existing) {
    if (typeof readTopicalFieldsFromForm === 'function') {
        const fromForm = readTopicalFieldsFromForm();
        const keep = existing || {};
        const emptyCryo = typeof emptyCryoFields === 'function' ? emptyCryoFields() : {};
        Object.keys(emptyCryo).forEach((key) => {
            if (fromForm[key] == null || fromForm[key] === emptyCryo[key]) {
                fromForm[key] = keep[key] != null ? keep[key] : emptyCryo[key];
            }
        });
        return fromForm;
    }
    const discussed = [];
    document.querySelectorAll('input[name="inspTopicalDiscussed"]:checked').forEach((el) => discussed.push(el.value));
    const decision = document.querySelector('input[name="inspTopicalDecision"]:checked')?.value || '';
    const keep = existing || {};
    return {
        topicalDiscussed: discussed,
        topicalDecision: decision,
        topicalNotes: document.getElementById('inspTopicalNotes')?.value.trim() || '',
        topicalFollowUp: document.getElementById('inspTopicalFollowUp')?.value || 'none',
        pdtRegions: Array.isArray(keep.pdtRegions) ? keep.pdtRegions : [],
        pdtAreaId: keep.pdtAreaId || '',
        pdtAreaName: keep.pdtAreaName || '',
        pdtQuotedPrice: keep.pdtQuotedPrice || 0
    };
}

function patchSessionAndManagedLesion(id, fields) {
    const apply = (arr) => {
        if (!Array.isArray(arr)) return;
        const idx = arr.findIndex((item) => String(item.id) === String(id));
        if (idx !== -1) arr[idx] = { ...arr[idx], ...fields, id: arr[idx].id };
    };
    if (typeof lesions !== 'undefined') apply(lesions);
    if (typeof managedLesions !== 'undefined') apply(managedLesions);
}

function saveInspectorLesionDocumentation() {
    if (typeof visitClinicalUnlocked === 'function' && !visitClinicalUnlocked()) {
        if (typeof pulseSanitiseControl === 'function') pulseSanitiseControl();
        if (typeof openConsultTypeModal === 'function') openConsultTypeModal();
        showToast('Choose consult type to document a lesion.');
        return;
    }
    if (typeof requireCurrentPatient === 'function' && !requireCurrentPatient('Select a patient so this lesion is saved to their chart.')) return;
    const loc = document.getElementById('inspLesionLocation')?.value.trim() || '';
    const locZone = typeof requireMatchedLocation === 'function' ? requireMatchedLocation(loc) : (loc ? { region: '' } : null);
    if (!locZone) return;
    const editId = document.getElementById('inspEditLesionId')?.value || '';
    const plan = document.getElementById('inspLesionPlan')?.value || '';
    let impression = readInspectorImpression();
    const existingLesion = editId
        ? ((typeof lesions !== 'undefined' ? lesions : []).find((item) => String(item.id) === String(editId))
            || (typeof chartLesions === 'function' ? chartLesions() : []).find((item) => String(item.id) === String(editId))
            || (typeof managedLesions !== 'undefined' ? managedLesions.find((item) => String(item.id) === String(editId)) : null))
        : null;
    const copiedPrior = typeof copiedPriorHistologyForSave === 'function'
        ? copiedPriorHistologyForSave(
            inspectorPriorHistologyEnabled(),
            collectInspectorCopiedPriorHistology(existingLesion),
            { keepInherited: !!existingLesion?.priorLesionId }
        )
        : (inspectorPriorHistologyEnabled() ? collectInspectorCopiedPriorHistology(existingLesion) : null);
    if (copiedPrior && inspectorPriorHistologyEnabled()) {
        if (!copiedPrior.priorHistologyDiagnosis && !copiedPrior.priorHistologyResult) {
            showToast('Enter the confirmed diagnosis or the prior histology result.');
            return;
        }
        if (!impression) impression = copiedPrior.priorHistologyDiagnosis || copiedPrior.priorHistologyResult;
    }
    if (!impression) {
        showToast('Please choose or enter a diagnosis.');
        return;
    }
    const macroscopic = document.getElementById('inspLesionMacroscopic')?.value.trim() || 'Unspecified';
    const dermoscopy = (typeof collectDermoscopyText === 'function'
        ? collectDermoscopyText('inspLesionDermoscopy')
        : (document.getElementById('inspLesionDermoscopy')?.value.trim() || '')) || 'Unspecified';
    let biopsyType = '';
    let excisionMargin = '';
    let excisionReconstruction = '';
    let excisionClosureType = '';
    let graftType = '';
    let topicalFields = typeof emptyTopicalFields === 'function' ? emptyTopicalFields() : {};
    let declineFields = typeof emptyDeclineFields === 'function' ? emptyDeclineFields() : {};
    let lesionOtherNote = '';
    let lesionOtherFollow = 'none';
    let length = '';
    let width = '';
    let margin = '';
    let punchSize = '';
    if ((typeof isPunchShaveBiopsyPlan === 'function' && isPunchShaveBiopsyPlan(plan))
        || (typeof isCuretteDiathermyPlan === 'function' && isCuretteDiathermyPlan(plan))) {
        biopsyType = typeof biopsyTypeForPlan === 'function' ? biopsyTypeForPlan(plan, existingLesion) : '';
        if ((typeof isPunchBiopsyPlan === 'function' && isPunchBiopsyPlan(plan)) || /punch/i.test(biopsyType)) {
            punchSize = document.getElementById('inspExamPunchSize')?.value.trim() || '';
        } else {
            length = typeof parseMarginMm === 'function'
                ? (parseMarginMm(document.getElementById('inspExamLesionLength')?.value) || document.getElementById('inspExamLesionLength')?.value.trim() || '')
                : (document.getElementById('inspExamLesionLength')?.value.trim() || '');
            width = typeof parseMarginMm === 'function'
                ? (parseMarginMm(document.getElementById('inspExamLesionWidth')?.value) || document.getElementById('inspExamLesionWidth')?.value.trim() || '')
                : (document.getElementById('inspExamLesionWidth')?.value.trim() || '');
            margin = typeof readMmInputValue === 'function'
                ? readMmInputValue('inspExamLesionMargin')
                : (document.getElementById('inspExamLesionMargin')?.value.trim() || '');
        }
        const promptConsent = typeof shouldPromptVerbalConsent === 'function'
            ? shouldPromptVerbalConsent(existingLesion, biopsyType)
            : ((typeof isVerbalConsentBiopsyType === 'function' ? isVerbalConsentBiopsyType(biopsyType) : biopsyType.includes('Shave'))
                && pendingShaveConsentAction !== 'verbal' && pendingShaveConsentAction !== 'skip');
        if (promptConsent) {
            pendingLesionSaveSource = 'inspector';
            if (typeof openShaveConsentModal === 'function') openShaveConsentModal(biopsyType);
            return;
        }
    } else if (typeof isExcisionBookingPlan === 'function' && isExcisionBookingPlan(plan)) {
        const excisionMarginNum = typeof readMmInputValue === 'function'
            ? readMmInputValue('inspExcisionMargin')
            : (document.getElementById('inspExcisionMargin')?.value.trim() || '');
        const excisionMeta = typeof plannedMarginFieldsFromNumber === 'function'
            ? plannedMarginFieldsFromNumber(excisionMarginNum, typeof suggestionMetaIfMatches === 'function' ? suggestionMetaIfMatches('inspExcisionMargin') : null)
            : { excisionMargin: excisionMarginNum, excisionMarginMm: excisionMarginNum };
        excisionMargin = excisionMeta.excisionMargin;
        excisionClosureType = document.getElementById('inspExcisionReconstruction')?.value || 'Ellipse';
        excisionReconstruction = typeof closureToReconstruction === 'function'
            ? closureToReconstruction(excisionClosureType)
            : excisionClosureType;
        graftType = document.getElementById('inspConsultExcisionGraftType')?.value || '';
        if (typeof closureNeedsGraftType === 'function' && !closureNeedsGraftType(excisionClosureType)) graftType = '';
    } else if (typeof isTopicalPlan === 'function' && isTopicalPlan(plan)) {
        topicalFields = readInspectorTopicalFields(existingLesion);
        if (!topicalFields.topicalDiscussed.length) {
            showToast('Select at least one treatment that was discussed.');
            return;
        }
        if (!topicalFields.topicalDecision) {
            showToast('Record the patient decision, or mark treatment as declined.');
            return;
        }
    } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan)) {
        declineFields = typeof readDeclineFieldsFromForm === 'function'
            ? readDeclineFieldsFromForm('insp')
            : declineFields;
        const declineError = typeof validateDeclineFields === 'function' ? validateDeclineFields(declineFields) : '';
        if (declineError) {
            showToast(declineError);
            return;
        }
    } else if (typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan)) {
        const otherNote = typeof readOtherPlanNote === 'function' ? readOtherPlanNote('insp') : '';
        const otherError = typeof otherPlanNoteError === 'function' ? otherPlanNoteError(otherNote) : '';
        if (otherError) {
            showToast(otherError);
            return;
        }
        lesionOtherNote = otherNote;
        lesionOtherFollow = typeof readOtherFollowUp === 'function' ? readOtherFollowUp('insp') : 'none';
    }
    pendingLesionSaveSource = '';
    inspectorPaneMode = 'view';
    inspectorFormLesionId = editId || '';
    const patientSnap = typeof sessionPatientSnapshot === 'function' ? sessionPatientSnapshot() : null;
    const lesionRecord = {
        location: loc,
        impression,
        macroscopic,
        dermoscopy,
        plan,
        biopsyType,
        length,
        width,
        margin,
        punchSize,
        excisionMargin,
        excisionMarginMm: typeof parseMarginMm === 'function' ? parseMarginMm(excisionMargin) : excisionMargin,
        excisionReconstruction,
        excisionClosureType,
        graftType,
        billingGraftType: graftType,
        billingReconstruction: typeof isExcisionBookingPlan === 'function' && isExcisionBookingPlan(plan)
            && typeof inferBillingReconstruction === 'function'
            ? inferBillingReconstruction({ excisionReconstruction, excisionClosureType })
            : '',
        ...topicalFields,
        ...declineFields,
        ...(copiedPrior || {}),
        ...(patientSnap || {}),
        ...(typeof locationZoneFields === 'function' ? locationZoneFields(loc) : {})
    };
    if (typeof applyInferredBillingLesionType === 'function') applyInferredBillingLesionType(lesionRecord);
    else if (typeof inferBillingLesionType === 'function') lesionRecord.billingLesionType = inferBillingLesionType(lesionRecord);
    const suggestMeta = typeof suggestionMetaIfMatches === 'function'
        ? (suggestionMetaIfMatches('inspExcisionMargin') || suggestionMetaIfMatches('inspExamLesionMargin'))
        : null;
    if (suggestMeta) {
        lesionRecord.suggestedMarginMm = suggestMeta.suggestedMm || suggestMeta.mm || '';
        lesionRecord.marginSuggestionReason = suggestMeta.reason || '';
    }
    if ((typeof isVerbalConsentBiopsyType === 'function' ? isVerbalConsentBiopsyType(biopsyType) : /shave|punch|saucer|curette/i.test(biopsyType))
        && pendingShaveConsentAction === 'verbal') {
        const existingConsent = editId && typeof lesionConsentStatus === 'function'
            ? lesionConsentStatus((typeof lesions !== 'undefined' ? lesions : []).find((item) => String(item.id) === String(editId))
                || (typeof chartLesions === 'function' ? chartLesions() : []).find((item) => String(item.id) === String(editId)))
            : '';
        if (existingConsent !== 'written') {
            lesionRecord.consentStatus = 'verbal';
            lesionRecord.consentedAt = new Date().toISOString();
        }
        if (typeof shaveConsentVerified !== 'undefined') shaveConsentVerified = true;
    }
    pendingShaveConsentAction = '';
    if ((typeof isPunchShaveBiopsyPlan === 'function' && isPunchShaveBiopsyPlan(plan))
        || (typeof isCuretteDiathermyPlan === 'function' && isCuretteDiathermyPlan(plan))) {
        lesionRecord.type = typeof lesionTypeForPlan === 'function'
            ? (lesionTypeForPlan(plan, lesionRecord) || (biopsyType.includes('Punch') ? 'punch' : 'shave'))
            : (biopsyType.includes('Punch') ? 'punch' : 'shave');
        lesionRecord.managementStatus = 'planned_procedure';
    } else if (typeof isExcisionBookingPlan === 'function' && isExcisionBookingPlan(plan)) {
        lesionRecord.type = 'excision';
        lesionRecord.managementStatus = 'planned_procedure';
    } else if (typeof isTopicalPlan === 'function' && isTopicalPlan(plan)) {
        lesionRecord.type = 'topical';
    } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan)) {
        lesionRecord.type = 'none';
        lesionRecord.otherPlanNote = '';
        lesionRecord.otherFollowUp = '';
        lesionRecord.currentPlan = typeof formatDeclinePlanSummary === 'function'
            ? formatDeclinePlanSummary(lesionRecord)
            : 'Declined recommended treatment';
        if (typeof deriveLesionStatusFromPlan === 'function') {
            lesionRecord.managementStatus = deriveLesionStatusFromPlan(lesionRecord);
        }
    } else if (typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan)) {
        lesionRecord.type = 'none';
        lesionRecord.plan = 'Other';
        lesionRecord.declineKind = '';
        lesionRecord.otherPlanNote = lesionOtherNote;
        lesionRecord.otherFollowUp = lesionOtherFollow || 'none';
        lesionRecord.currentPlan = typeof formatOtherPlanSummary === 'function'
            ? formatOtherPlanSummary(lesionRecord)
            : lesionOtherNote;
        if (typeof deriveLesionStatusFromPlan === 'function') {
            lesionRecord.managementStatus = deriveLesionStatusFromPlan(lesionRecord);
        }
    } else if (typeof isMonitorLesionPlan === 'function' ? isMonitorLesionPlan(plan) : /Monitor/i.test(plan)) {
        lesionRecord.type = 'none';
        lesionRecord.monitorFollowUp = document.getElementById('inspMonitorFollowUp')?.value || 'none';
        if (typeof deriveLesionStatusFromPlan === 'function') {
            lesionRecord.managementStatus = deriveLesionStatusFromPlan(lesionRecord);
        }
    } else {
        lesionRecord.type = 'none';
    }
    if (typeof currentPlanAfterCopiedPrior === 'function') {
        const nextCurrentPlan = currentPlanAfterCopiedPrior(
            plan,
            typeof copiedPriorHistologyHasData === 'function'
                ? copiedPriorHistologyHasData(copiedPrior)
                : !!(copiedPrior && (copiedPrior.priorHistologyDiagnosis || copiedPrior.priorHistologyResult)),
            existingLesion?.currentPlan || lesionRecord.currentPlan
        );
        if (nextCurrentPlan !== undefined
            && !(typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan))
            && !(typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan))) {
            lesionRecord.currentPlan = nextCurrentPlan;
        }
    }
    if (typeof commitLesionRecordToSession === 'function') {
        return commitLesionRecordToSession(editId, lesionRecord, {
            button: document.getElementById('btnSaveInspectorDoc'),
            closeModal: false,
            forceInspector: true
        });
    }
}

function cancelChartLesionPlan(id) {
    manageLesionUiSource = 'inspector';
    manageLesionForcedAction = 'no_followup';
    manageLesionNfaConfirmed = false;
    manageLesionPendingSave = true;
    const hidden = document.getElementById('inspManageLesionId');
    if (hidden && id) hidden.value = String(id);
    if (typeof openManageLesionNfaConfirm === 'function') openManageLesionNfaConfirm();
}

async function persistLesionNote(id, callNote) {
    const note = String(callNote || '').trim();
    if (!id) return false;
    if (!note) {
        showToast('Enter a note.');
        return false;
    }
    const lesion = (typeof managedLesions !== 'undefined' ? managedLesions : [])
        .find((item) => String(item.id) === String(id))
        || (typeof lesions !== 'undefined' ? lesions : []).find((item) => String(item.id) === String(id));
    if (!lesion) {
        showToast('Could not find that lesion.');
        return false;
    }
    if (typeof appendLesionNote === 'function') appendLesionNote(lesion, note);
    else if (typeof appendLesionTimeline === 'function') {
        lesion.adminCallNote = note;
        appendLesionTimeline(lesion, { type: 'note', note });
    }
    patchSessionAndManagedLesion(id, {
        adminCallNote: note,
        timeline: lesion.timeline
    });
    const saved = (typeof managedLesions !== 'undefined' ? managedLesions : [])
        .find((item) => String(item.id) === String(id))
        || (typeof lesions !== 'undefined' ? lesions : []).find((item) => String(item.id) === String(id));
    if (saved && typeof persistSessionLesionToVault === 'function') {
        try { await persistSessionLesionToVault(saved); } catch (err) { /* session copy kept */ }
    } else if (saved && typeof saveManagedLesionRecord === 'function' && typeof isVaultLoggedIn === 'function' && isVaultLoggedIn()) {
        await saveManagedLesionRecord(saved, 'note', note);
    }
    if (typeof markVisitReviewAndRefreshOutput === 'function') markVisitReviewAndRefreshOutput(id);
    return true;
}

async function submitInspectorLesionNote() {
    const id = document.getElementById('inspManageLesionId')?.value;
    const callNote = document.getElementById('inspLesionNote')?.value.trim() || '';
    const save = async () => {
        const ok = await persistLesionNote(id, callNote);
        if (!ok) return false;
        showToast('Note added.');
        renderChartLesionInspector({ force: true });
        if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
        if (typeof refreshManageLesionNotes === 'function') refreshManageLesionNotes(id);
        return true;
    };
    if (typeof runBusyAction === 'function') {
        return runBusyAction('Saving note…', save, {
            button: document.getElementById('btnAddInspectorNote'),
            buttonText: 'Saving…'
        });
    }
    return save();
}

function readInspectorAssignedPlanFields(lesion) {
    const plan = document.getElementById('inspLesionPlan')?.value || '';
    if (!plan) {
        showToast('Choose a plan.');
        return null;
    }
    const fields = { plan };
    if ((typeof isPunchShaveBiopsyPlan === 'function' && isPunchShaveBiopsyPlan(plan))
        || (typeof isCuretteDiathermyPlan === 'function' && isCuretteDiathermyPlan(plan))) {
        const biopsyType = typeof biopsyTypeForPlan === 'function' ? biopsyTypeForPlan(plan, lesion) : '';
        fields.biopsyType = biopsyType;
        fields.type = typeof lesionTypeForPlan === 'function'
            ? (lesionTypeForPlan(plan, { plan, biopsyType }) || (/punch/i.test(biopsyType) ? 'punch' : 'shave'))
            : (/punch/i.test(biopsyType) ? 'punch' : 'shave');
        if (/punch/i.test(biopsyType)) fields.punchSize = document.getElementById('inspExamPunchSize')?.value.trim() || '';
        else {
            fields.length = document.getElementById('inspExamLesionLength')?.value.trim() || '';
            fields.width = document.getElementById('inspExamLesionWidth')?.value.trim() || '';
            fields.margin = document.getElementById('inspExamLesionMargin')?.value.trim() || '';
        }
    } else if (typeof isExcisionBookingPlan === 'function' && isExcisionBookingPlan(plan)) {
        const margin = document.getElementById('inspExcisionMargin')?.value.trim() || '';
        fields.type = 'excision';
        fields.excisionMargin = margin;
        fields.excisionMarginMm = margin;
        fields.excisionClosureType = document.getElementById('inspExcisionReconstruction')?.value || 'Ellipse';
        fields.excisionReconstruction = typeof closureToReconstruction === 'function'
            ? closureToReconstruction(fields.excisionClosureType)
            : fields.excisionClosureType;
        fields.graftType = document.getElementById('inspConsultExcisionGraftType')?.value || '';
        fields.billingGraftType = fields.graftType;
    } else if (typeof isTopicalPlan === 'function' && isTopicalPlan(plan)) {
        const topical = readInspectorTopicalFields(lesion);
        if (!topical.topicalDiscussed.length) {
            showToast('Select at least one treatment that was discussed.');
            return null;
        }
        if (!topical.topicalDecision) {
            showToast('Record the patient decision, or mark treatment as declined.');
            return null;
        }
        Object.assign(fields, topical, { type: 'topical' });
    } else if (typeof isMonitorLesionPlan === 'function' ? isMonitorLesionPlan(plan) : /Monitor/i.test(plan)) {
        fields.type = 'none';
        fields.monitorFollowUp = document.getElementById('inspMonitorFollowUp')?.value || 'none';
    } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan)) {
        const decline = typeof readDeclineFieldsFromForm === 'function' ? readDeclineFieldsFromForm('insp') : {};
        const declineError = typeof validateDeclineFields === 'function' ? validateDeclineFields(decline) : '';
        if (declineError) {
            showToast(declineError);
            return null;
        }
        Object.assign(fields, decline, { type: 'none' });
    } else if (typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan)) {
        const note = typeof readOtherPlanNote === 'function' ? readOtherPlanNote('insp') : (document.getElementById('inspOtherPlanNote')?.value.trim() || '');
        const otherError = typeof otherPlanNoteError === 'function' ? otherPlanNoteError(note) : '';
        if (otherError) {
            showToast(otherError);
            return null;
        }
        fields.type = 'none';
        fields.otherPlanNote = note;
        fields.otherFollowUp = document.getElementById('inspOtherFollowUp')?.value || 'none';
    } else {
        fields.type = 'none';
    }
    return fields;
}

function paintSavedResultPlan(lesion, plan) {
    const card = document.getElementById('inspPlanContactCard');
    if (card) {
        card.outerHTML = `<section class="insp-card" id="inspPlanContactCard" data-saved-result-plan="1">
            <div class="insp-card-head">Plan</div>
            <div class="insp-card-body">
                <p class="insp-hint">${escapeHtml(plan || lesion?.currentPlan || 'Plan saved')}</p>
            </div>
        </section>`;
    }
    const further = document.getElementById('inspFurtherActionCard');
    const active = typeof isActiveManagementStatus === 'function' && isActiveManagementStatus(lesion?.managementStatus);
    if (further && !active) further.remove();
}

async function submitInspectorManageLesion() {
    manageLesionUiSource = 'inspector';
    const id = document.getElementById('inspManageLesionId')?.value;
    const next = document.querySelector('input[name="inspHistologyNext"]:checked')?.value
        || manageLesionForcedAction
        || '';
    const proposedPlan = document.querySelector('input[name="inspHistologyProposedPlan"]:checked')?.value || '';
    const proposedPlanNote = document.getElementById('inspHistologyProposedPlanNote')?.value.trim() || '';
    const draftNote = document.getElementById('inspLesionNote')?.value || '';
    if (!id) {
        manageLesionForcedAction = '';
        return false;
    }
    const lesion = (typeof managedLesions !== 'undefined' ? managedLesions : [])
        .find((item) => String(item.id) === String(id))
        || (typeof lesions !== 'undefined' ? lesions : []).find((item) => String(item.id) === String(id));
    if (!lesion) {
        manageLesionForcedAction = '';
        showToast('Could not find that lesion.');
        return false;
    }
    const hasExistingResult = typeof lesionHasSavedHistology === 'function'
        ? lesionHasSavedHistology(lesion)
        : !!String(lesion?.histologyResult || '').trim();
    if (next === 'no_followup' && !manageLesionNfaConfirmed
        && !(typeof lesionAlreadyClinicallyFinalised === 'function' && lesionAlreadyClinicallyFinalised(lesion))) {
        manageLesionPendingSave = true;
        if (typeof openManageLesionNfaConfirm === 'function') openManageLesionNfaConfirm();
        return false;
    }
    manageLesionForcedAction = '';
    const reviewDisposition = (typeof lesionAllowsReviewDisposition === 'function' && lesionAllowsReviewDisposition(lesion) && !hasExistingResult)
        || (typeof isTopicalFollowUpLesion === 'function' && isTopicalFollowUpLesion(lesion));
    const canOpenFurther = typeof lesionCanOpenFurtherManagement === 'function'
        ? lesionCanOpenFurtherManagement(lesion)
        : (hasExistingResult || reviewDisposition);
    if (next === 'further_management' && !hasExistingResult && !canOpenFurther) {
        showToast('Save a histology result before opening further management.');
        const resultEl = document.getElementById('inspHistologyResultText');
        if (resultEl) resultEl.focus();
        else if (typeof openHistologyModal === 'function') openHistologyModal(id);
        return false;
    }
    const chosenPlan = document.getElementById('inspLesionPlan')?.value || '';
    const awaitingResultPlan = typeof inspectorAwaitsResultPlan === 'function' && inspectorAwaitsResultPlan(lesion);
    if (awaitingResultPlan && next !== 'no_followup') {
        if (!chosenPlan) {
            showToast('Choose a plan.');
            return false;
        }
    } else if (next !== 'no_followup' && next !== 'further_management' && next !== 'plan_excision') {
        showToast('Choose a plan.');
        return false;
    }
    const extras = {
        contact: reviewDisposition ? 'advised_now' : (lesion.contactState || 'mark_for_contact'),
        fileNoCall: false,
        allowWithoutHistology: reviewDisposition && canOpenFurther,
        proposedPlan: (next === 'further_management' || next === 'plan_excision') ? proposedPlan : '',
        proposedPlanNote: (next === 'further_management' || next === 'plan_excision') ? proposedPlanNote : ''
    };
    const save = async ({ progress }) => {
        if (progress) progress('Saving lesion…', 0.25);
        if (awaitingResultPlan && next !== 'no_followup') {
            if (typeof assignResultTreatment !== 'function') return false;
            const fields = readInspectorAssignedPlanFields(lesion);
            if (!fields) return false;
            const saved = await assignResultTreatment(id, fields);
            if (!saved?.ok) {
                showToast('Could not save that plan.');
                return false;
            }
            showToast('Plan saved.');
            if (typeof markVisitReviewAndRefreshOutput === 'function') markVisitReviewAndRefreshOutput(id);
            paintSavedResultPlan(saved.lesion || lesion, fields.plan);
            if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
            if (typeof renderManagedLesions === 'function') renderManagedLesions();
            return true;
        }
        if (next === 'no_followup' || (next === 'further_management' && (hasExistingResult || reviewDisposition))) {
            if (typeof recordHistologyOutcome !== 'function') return false;
            if (typeof upsertManagedLesionMemory === 'function') upsertManagedLesionMemory(lesion);
            const saved = await recordHistologyOutcome(id, '', next, lesion?.billingLesionType || '', extras);
            const live = saved?.lesion || lesion;
            if (live) patchSessionAndManagedLesion(id, {
                resultPlan: live.resultPlan,
                contactState: live.contactState,
                adminCallNote: live.adminCallNote,
                managementStatus: live.managementStatus,
                currentPlan: live.currentPlan,
                clinicallyFinalisedAt: live.clinicallyFinalisedAt,
                resultAdvisedAt: live.resultAdvisedAt,
                proposedPlan: live.proposedPlan,
                proposedPlanNote: live.proposedPlanNote,
                timeline: live.timeline
            });
            let message = 'Lesion updated.';
            if (next === 'further_management') message = 'Further management opened on a linked lesion.';
            else if (next === 'no_followup') {
                message = typeof reviewClosureMessage === 'function'
                    ? reviewClosureMessage(saved?.closurePlan, saved?.billingHold)
                    : (saved?.billingHold
                        ? 'Lesion clinically finalised. Unbilled items stay on Billing.'
                        : 'Lesion clinically finalised. No further action.');
            }
            showToast(message);
            if (saved?.openChildId && next !== 'no_followup' && !awaitingResultPlan) selectedChartLesionId = String(saved.openChildId);
            if (typeof markVisitReviewAndRefreshOutput === 'function') {
                markVisitReviewAndRefreshOutput(id);
                if (saved?.openChildId) markVisitReviewAndRefreshOutput(saved.openChildId);
            }
            renderChartLesionInspector({ force: true });
            if (draftNote.trim() && String(selectedChartLesionId || id) === String(id)) {
                const noteEl = document.getElementById('inspLesionNote');
                if (noteEl) noteEl.value = draftNote;
            }
            if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
            return true;
        }
        showToast('Choose a plan.');
        return false;
    };
    if (typeof runBusyAction === 'function') {
        return runBusyAction('Saving lesion…', save, {
            button: document.getElementById('btnSaveInspectorManage'),
            buttonText: 'Saving…'
        });
    }
    return save({});
}

function openLesionInInspector(lesionId, options) {
    if (typeof visitClinicalUnlocked === 'function' && !visitClinicalUnlocked()) {
        pendingWorkspaceTab = 'skin-check';
        if (typeof pulseSanitiseControl === 'function') pulseSanitiseControl();
        if (typeof openConsultTypeModal === 'function') openConsultTypeModal();
        showToast('Choose consult type to document a lesion.');
        return;
    }
    inspectorPaneMode = 'form';
    inspectorFormLesionId = lesionId ? String(lesionId) : '';
    inspectorFormFocus = options?.focus || '';
    if (lesionId) selectedChartLesionId = String(lesionId);
    selectedVisitSection = '';
    selectedChartSavedDoc = null;
    if (typeof switchWorkspaceTab === 'function'
        && activeWorkspaceTab !== 'management'
        && activeWorkspaceTab !== 'skin-check') {
        switchWorkspaceTab('management', { skipPersist: true });
    }
    renderChartLesionInspector({ force: true });
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
}

function cancelInspectorLesionForm() {
    inspectorPaneMode = 'view';
    inspectorFormLesionId = '';
    inspectorFormFocus = '';
    renderChartLesionInspector({ force: true });
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
}

async function editChartLesion(id) {
    if (typeof hasCurrentPatient === 'function' && !hasCurrentPatient() && typeof openChartFromLesion === 'function') {
        await openChartFromLesion(id);
    }
    openLesionInInspector(id);
}

async function editChartLesionPlan(id) {
    if (typeof hasCurrentPatient === 'function' && !hasCurrentPatient() && typeof openChartFromLesion === 'function') {
        await openChartFromLesion(id);
    }
    openLesionInInspector(id, { focus: 'plan' });
}

function focusInspectorPlanField() {
    const el = document.getElementById('inspLesionPlan');
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus();
    const wrap = el.closest('div');
    if (wrap) wrap.classList.add('insp-plan-focus');
}

function inspectorFormLesion() {
    const id = String(inspectorFormLesionId || '');
    if (!id) return {};
    const items = typeof chartLesions === 'function' ? chartLesions() : [];
    const fromChart = items.find((item) => String(item.id) === id);
    if (fromChart) return fromChart;
    return (typeof findLesionRecordById === 'function' ? findLesionRecordById(id) : null) || {};
}

function inspectorLesionSlot() {
    return document.getElementById('inspLesionSlot') || document.getElementById('chartLesionInspector');
}

function currentInspectorLesion() {
    const id = String(selectedChartLesionId || inspectorFormLesionId || '');
    if (!id) return null;
    const fromChart = (typeof chartLesions === 'function' ? chartLesions() : [])
        .find((item) => String(item.id) === id);
    if (fromChart) return fromChart;
    return typeof findLesionRecordById === 'function' ? findLesionRecordById(id) : null;
}

function lesionHistoryShareVisible() {
    if (typeof chartLesionInspectorVisible === 'function' && !chartLesionInspectorVisible()) return false;
    if (typeof practiceBillingActive === 'function' && practiceBillingActive()) return false;
    if (typeof practiceNotesActive === 'function' && practiceNotesActive()) return false;
    if (typeof inspectorToolMode === 'function' && inspectorToolMode()) return false;
    if (inspectorPaneMode === 'form') return false;
    return !!currentInspectorLesion();
}

function inspectorPrintPatient() {
    const identityFrom = (source) => {
        if (!source) return null;
        const ident = typeof patientIdentityFromRecord === 'function'
            ? patientIdentityFromRecord(source)
            : {
                name: source.name || source.patientName || '',
                dob: source.dob || source.patientDob || '',
                phone: source.phone || source.patientPhone || '',
                clinician: source.clinician || '',
                chartId: source.chartId || ''
            };
        const storedName = String(source.name || source.patientName || '').trim();
        if (storedName) ident.name = storedName;
        if (!ident.name && !ident.dob && !ident.phone) return null;
        return ident;
    };
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient() && typeof currentPatient !== 'undefined') {
        const open = identityFrom(currentPatient);
        if (open) {
            open.clinician = (typeof loggedInDoctorName === 'function' && loggedInDoctorName())
                || open.clinician
                || currentPatient.clinician
                || '';
            return open;
        }
    }
    const fromLesion = identityFrom(currentInspectorLesion());
    if (fromLesion) return fromLesion;
    return { name: '', dob: '', phone: '', clinician: '', chartId: '' };
}

function iframePrintHtml(frame) {
    const srcdoc = String(frame?.srcdoc || '');
    if (srcdoc) {
        const body = srcdoc.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        return body ? body[1] : srcdoc;
    }
    try {
        return frame?.contentDocument?.body?.innerHTML || '';
    } catch (err) {
        return '';
    }
}

function snapshotLesionHistoryForPrint() {
    const slot = inspectorLesionSlot();
    if (!slot) return null;
    const wrap = document.createElement('div');
    wrap.className = 'lesion-history-print';
    const caption = slot.querySelector('.chart-inspector-caption');
    const dossier = slot.querySelector('.histo-dossier');
    const notes = slot.querySelector('.lesion-timeline');
    if (caption) wrap.appendChild(caption.cloneNode(true));
    if (dossier) wrap.appendChild(dossier.cloneNode(true));
    if (notes && notes.children.length) {
        const sec = document.createElement('section');
        sec.className = 'insp-card';
        sec.innerHTML = '<div class="insp-card-head">Notes</div>';
        const body = document.createElement('div');
        body.className = 'insp-card-body';
        body.appendChild(notes.cloneNode(true));
        sec.appendChild(body);
        wrap.appendChild(sec);
    }
    wrap.querySelectorAll('button, script, .no-print, .sr-only, .insp-actions').forEach((el) => el.remove());
    return wrap.innerHTML.trim() ? wrap : null;
}

function inspectorPrintStylesheetTags() {
    return [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) => {
        const href = link.href || link.getAttribute('href') || '';
        return href ? `<link rel="stylesheet" href="${escapeHtml(href)}">` : '';
    }).filter(Boolean).join('\n');
}

function inspectorPrintPageCss() {
    return `
        @page { size: A4; margin: 12mm; }
        html, body.inspector-print {
            background: #fff !important;
            color: #111;
            margin: 0;
            height: auto !important;
            overflow: visible !important;
        }
        body.inspector-print { font-family: "Segoe UI", Calibri, Arial, sans-serif; }
        .inspector-print-patient {
            border: 2px solid #111;
            padding: 10px 12px;
            margin: 0 0 12px;
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 4px 16px;
        }
        .inspector-print-kicker {
            font-size: 8.5pt;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: #444;
            grid-column: 1 / -1;
        }
        .inspector-print-name {
            font-size: 16pt;
            font-weight: 800;
            line-height: 1.15;
        }
        .inspector-print-when {
            font-size: 9pt;
            color: #333;
            text-align: right;
        }
        .inspector-print-meta {
            font-size: 10pt;
            grid-column: 1 / -1;
        }
        .inspector-print-pane .chart-inspector-caption,
        .inspector-print-pane .histo-dossier,
        .inspector-print-pane .insp-card {
            display: block !important;
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
            background: #fff !important;
        }
        .inspector-print-pane button,
        .inspector-print-pane .insp-actions {
            display: none !important;
        }
        @media print {
            .no-print { display: none !important; }
            a { color: inherit; text-decoration: none; }
        }
    `;
}

function buildLesionHistoryPrintHtml(patient, paneHtml, extras) {
    const esc = typeof escapeHtml === 'function' ? escapeHtml : (value) => String(value ?? '');
    const printed = new Date().toLocaleString('en-AU', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    const clinic = (typeof clinicProfile !== 'undefined' && clinicProfile?.clinicName) ? clinicProfile.clinicName : '';
    const doctor = patient.clinician
        || (typeof loggedInDoctorName === 'function' && loggedInDoctorName())
        || '';
    const bits = [
        patient.dob ? 'DOB ' + patient.dob : '',
        patient.phone || '',
        doctor ? 'Dr ' + doctor : '',
        clinic
    ].filter(Boolean);
    const titleBits = [patient.name || 'Patient', patient.dob, extras?.caption].filter(Boolean);
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>${esc(titleBits.join(' · '))} — DermRecord</title>
    ${typeof document !== 'undefined' ? inspectorPrintStylesheetTags() : ''}
    <style>${inspectorPrintPageCss()}</style>
</head>
<body class="inspector-print">
    <header class="inspector-print-patient">
        <div class="inspector-print-kicker">DermRecord · lesion history${extras?.queue ? ' · ' + esc(extras.queue) : ''}</div>
        <div class="inspector-print-name">${esc(patient.name || 'Unnamed patient')}</div>
        <div class="inspector-print-when">Printed ${esc(printed)}</div>
        <div class="inspector-print-meta">${esc(bits.join(' · ') || 'No further patient details on file')}</div>
    </header>
    <main class="inspector-print-pane">${paneHtml}</main>
    <p class="no-print" style="margin-top:12px;"><button type="button" onclick="window.print()">Print</button></p>
    <script>window.onload = function () { window.print(); };<\/script>
</body>
</html>`;
}

function openInspectorPrintWindow(html) {
    const printWin = window.open('', '_blank', 'width=900,height=1100');
    if (!printWin) {
        if (typeof showToast === 'function') showToast('Unable to open print window. Please allow pop-ups for this app.');
        return false;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    return true;
}

function copyLesionHistory() {
    const lesion = currentInspectorLesion();
    if (!lesion) {
        if (typeof showToast === 'function') showToast('Open a lesion to copy its history.');
        return false;
    }
    const text = typeof formatLesionHistoryShareText === 'function'
        ? formatLesionHistoryShareText(lesion, inspectorPrintPatient())
        : '';
    if (!text) {
        if (typeof showToast === 'function') showToast('Nothing to copy for this lesion.');
        return false;
    }
    if (typeof copyTextToClipboard === 'function') {
        return copyTextToClipboard(text, 'Lesion history copied.');
    }
    return false;
}

function printLesionHistory() {
    const lesion = currentInspectorLesion();
    if (!lesion) {
        if (typeof showToast === 'function') showToast('Open a lesion to print its history.');
        return false;
    }
    const snap = snapshotLesionHistoryForPrint();
    if (!snap) {
        if (typeof showToast === 'function') showToast('Nothing in the right pane to print.');
        return false;
    }
    const patient = inspectorPrintPatient() || {};
    const caption = snap.querySelector('.chart-inspector-caption h2')?.textContent?.trim()
        || lesion.location
        || '';
    const queue = (typeof practiceWorkspaceActive === 'function' && practiceWorkspaceActive()
        && typeof practiceFilterLabel === 'function')
        ? practiceFilterLabel()
        : '';
    const html = buildLesionHistoryPrintHtml(patient, snap.innerHTML, { caption, queue });
    return openInspectorPrintWindow(html);
}

function openChartFromCurrentLesion() {
    const lesion = currentInspectorLesion();
    if (!lesion || typeof openChartFromLesion !== 'function') return;
    openChartFromLesion(String(lesion.id || ''));
}

function syncLesionHistoryActions() {
    const on = lesionHistoryShareVisible();
    const bar = document.getElementById('chartInspectorPrintbar');
    if (bar) bar.classList.toggle('hidden', !on);
    const openBtn = document.getElementById('btnOpenChartFromLesion');
    if (openBtn) {
        const showOpen = on && typeof practiceWorkspaceActive === 'function' && practiceWorkspaceActive();
        openBtn.classList.toggle('hidden', !showOpen);
    }
}

function inspectorToolMode() {
    return inspectorPaneMode === 'letter' || inspectorPaneMode === 'billing' || inspectorPaneMode === 'advice';
}

function showInspectorToolSlot(mode) {
    const isTool = mode === 'letter' || mode === 'billing' || mode === 'advice';
    const pairs = [
        ['inspLesionSlot', !isTool],
        ['inspLetterSlot', mode === 'letter'],
        ['inspBillingSlot', mode === 'billing'],
        ['inspAdviceSlot', mode === 'advice']
    ];
    pairs.forEach(([id, on]) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !on);
    });
}

function dockInspectorTool(mode) {
    const map = {
        letter: ['letterModal', 'letterModalCard', 'inspLetterSlot'],
        billing: ['patientBillingModal', 'billingModalCard', 'inspBillingSlot'],
        advice: ['aftercarePreviewModal', 'aftercarePreviewCard', 'inspAdviceSlot']
    };
    const spec = map[mode];
    if (!spec) return;
    const overlay = document.getElementById(spec[0]);
    const slot = document.getElementById(spec[2]);
    let card = document.getElementById(spec[1]);
    if (!card && overlay) card = overlay.firstElementChild;
    if (card && slot && card.parentElement !== slot) {
        slot.appendChild(card);
        card.classList.add('insp-docked');
    }
    if (overlay) overlay.classList.add('hidden');
}

function syncInspectorActionTreeSelection() {
    const letter = document.getElementById('btnGenerateLetter');
    const billing = document.getElementById('btnChartBilling');
    const printBtn = document.getElementById('btnPrintAftercare');
    const saveBtn = document.getElementById('btnDownloadAftercare');
    const adviceFolder = document.getElementById('navPatientAdvice');
    const letterOn = inspectorPaneMode === 'letter';
    const billingOn = inspectorPaneMode === 'billing';
    const printOn = inspectorPaneMode === 'advice' && inspectorAdviceKind !== 'download';
    const saveOn = inspectorPaneMode === 'advice' && inspectorAdviceKind === 'download';
    if (letter) {
        letter.classList.toggle('is-selected', letterOn);
        letter.setAttribute('aria-selected', letterOn ? 'true' : 'false');
    }
    if (billing) {
        billing.classList.toggle('is-selected', billingOn);
        billing.setAttribute('aria-selected', billingOn ? 'true' : 'false');
    }
    if (printBtn) {
        printBtn.classList.toggle('is-selected', printOn);
        printBtn.setAttribute('aria-selected', printOn ? 'true' : 'false');
    }
    if (saveBtn) {
        saveBtn.classList.toggle('is-selected', saveOn);
        saveBtn.setAttribute('aria-selected', saveOn ? 'true' : 'false');
    }
    if (adviceFolder) {
        adviceFolder.classList.toggle('is-selected', inspectorPaneMode === 'advice');
    }
}

function openInspectorToolPane(mode, extra) {
    if (typeof hasCurrentPatient === 'function' && !hasCurrentPatient()) return false;
    inspectorPaneMode = mode;
    inspectorFormLesionId = '';
    selectedVisitSection = '';
    selectedChartSavedDoc = null;
    inspectorAdviceKind = extra?.download ? 'download' : 'print';
    if (typeof switchWorkspaceTab === 'function'
        && activeWorkspaceTab !== 'management'
        && activeWorkspaceTab !== 'skin-check') {
        switchWorkspaceTab('management', { skipPersist: true });
    }
    renderChartLesionInspector({ force: true });
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
    return true;
}

function closeInspectorToolPane(mode) {
    if (mode && inspectorPaneMode !== mode) return;
    if (!inspectorToolMode()) return;
    inspectorPaneMode = 'view';
    renderChartLesionInspector({ force: true });
    if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
}

function renderChartLesionInspector(options) {
    const pane = document.getElementById('chartLesionInspector');
    if (!pane) return;
    const show = chartLesionInspectorVisible();
    pane.classList.toggle('hidden', !show);
    if (!show) return;
    const force = !!(options && options.force);
    const unlocked = typeof visitClinicalUnlocked === 'function' ? visitClinicalUnlocked() : true;
    showInspectorToolSlot(inspectorPaneMode);
    syncInspectorActionTreeSelection();
    syncLesionHistoryActions();
    if (inspectorToolMode()) {
        dockInspectorTool(inspectorPaneMode);
        inspectorRenderedMode = inspectorPaneMode;
        return;
    }
    const slot = inspectorLesionSlot();
    if (!slot) return;
    if (inspectorPaneMode === 'form') {
        const lesion = inspectorFormLesion();
        const formKey = 'form:' + (inspectorFormLesionId || 'new') + ':' + (unlocked ? 'open' : 'lock');
        if (!force && inspectorRenderedMode === formKey && slot.querySelector('[data-inspector-form]')) return;
        const title = inspectorFormLesionId ? (lesion.location || 'Edit lesion') : 'Add lesion';
        const sub = inspectorFormFocus === 'plan'
            ? 'Choose excision, biopsy, topical, or another plan. Margins and options appear as needed.'
            : (inspectorFormLesionId ? 'Update the examination details, then save.' : 'Document a new spot on this chart.');
        slot.innerHTML = `
            <div class="chart-inspector-caption">
                <h2>${escapeHtml(title)}</h2>
                <p>${escapeHtml(sub)}</p>
            </div>
            <div class="chart-inspector-body" data-inspector-form="1">
                ${renderInspectorDocumentationForm(lesion, unlocked)}
            </div>`;
        inspectorRenderedLesionId = inspectorFormLesionId || 'new';
        inspectorRenderedMode = formKey;
        bindInspectorTypeaheads();
        if (typeof mountDermoscopyEditor === 'function') {
            const saved = document.getElementById('inspLesionDermoscopy')?.value || '';
            mountDermoscopyEditor('inspLesionDermoscopyEditor', 'inspLesionDermoscopy', saved, { disabled: !unlocked });
        }
        handleInspectorPlanChange();
        handleInspectorClosureChange();
        syncInspectorPriorHistoSource();
        if (inspectorFormFocus === 'plan') {
            inspectorFormFocus = '';
            requestAnimationFrame(focusInspectorPlanField);
        }
        return;
    }
    if (practiceBillingActive()) {
        const key = ensureSelectedPracticeBilling();
        inspectorRenderedLesionId = 'billing-group:' + key;
        inspectorRenderedMode = 'practice-billing';
        renderPracticeBillingInspector(key);
        return;
    }
    if (practiceNotesActive()) {
        const doc = ensureSelectedPracticeDocument();
        inspectorRenderedLesionId = doc ? practiceDocKey(doc) : '';
        inspectorRenderedMode = 'practice-doc';
        if (!doc) {
            slot.innerHTML = '<div class="chart-inspector-empty">No saved notes in the last ' + (typeof clinicDataKeepPhrase === 'function' ? clinicDataKeepPhrase() : '14 days') + '.</div>';
            return;
        }
        renderPracticeDocumentInspector(doc);
        return;
    }
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient() && selectedChartSavedDoc) {
        const doc = findChartSavedDoc();
        if (doc) {
            inspectorRenderedLesionId = chartSavedDocKey(doc);
            inspectorRenderedMode = 'chart-doc';
            renderPracticeDocumentInspector(doc);
            return;
        }
        selectedChartSavedDoc = null;
    }
    const lesion = ensureSelectedChartLesion();
    if (!lesion) {
        inspectorRenderedLesionId = '';
        inspectorRenderedMode = '';
        slot.innerHTML = practiceWorkspaceActive()
            ? '<div class="chart-inspector-empty">No lesions in this queue.</div>'
            : '<div class="chart-inspector-empty">No lesions on this chart. Click Add lesion to document a spot.</div>';
        return;
    }
    const id = String(lesion.id || '');
    const mode = 'view:' + inspectorLesionMode(lesion);
    if (!force && inspectorRenderedLesionId === id && inspectorRenderedMode === mode && slot.querySelector('[data-inspector-view]')) {
        paintInspectorCaption(lesion);
        return;
    }
    const safeId = id.replace(/'/g, '');
    const dossier = typeof renderInspectorLesionDossier === 'function'
        ? renderInspectorLesionDossier(lesion)
        : '';
    const refer = String(lesion.proposedPlan || '') === 'refer'
        || (typeof isReferLesionPlan === 'function' && isReferLesionPlan(lesion.plan));
    const pendingBill = typeof lesionIsClinicallyFinalised === 'function' && lesionIsClinicallyFinalised(lesion)
        && typeof lesionCanCloseNoFollowup === 'function' && !lesionCanCloseNoFollowup(lesion);
    const toolbar = refer
        ? `<button type="button" onclick="openLetterModalForRefer('${safeId}')">Generate letter</button>`
        : '';
    slot.innerHTML = `
        <div class="chart-inspector-caption">
            <h2>${escapeHtml(lesion.location || 'No site')}</h2>
            ${inspectorPatientSmsHtml(lesion)}
        </div>
        ${toolbar ? `<div class="chart-inspector-toolbar">${toolbar}</div>` : ''}
        <div class="chart-inspector-body" data-inspector-view="1">
            ${pendingBill ? '<p class="insp-warn" style="margin-bottom:0.45rem">Clinically finalised · billing still pending</p>' : ''}
            ${renderFurtherActionDateCard(lesion)}
            ${dossier}
            ${renderInspectorHistologyEntryForm(lesion)}
            ${renderInspectorPlanContactForm(lesion)}
        </div>`;
    inspectorRenderedLesionId = id;
    inspectorRenderedMode = mode;
    manageLesionPrevPlan = document.querySelector('input[name="inspHistologyNext"]:checked')?.value || '';
    manageLesionNfaConfirmed = manageLesionPrevPlan === 'no_followup';
    syncInspectorFollowUpUi();
    if (document.getElementById('inspAwaitingPlanFields') && typeof handleInspectorPlanChange === 'function') {
        handleInspectorPlanChange();
    }
    bindInspectorHistologyEntry(lesion);
}

function syncChartLesionWorkspace() {
    const open = typeof hasCurrentPatient === 'function' && hasCurrentPatient();
    if (!open && (inspectorToolMode() || inspectorPaneMode === 'form')) {
        inspectorPaneMode = 'view';
        inspectorFormLesionId = '';
        inspectorFormFocus = '';
    }
    if (!open) selectedChartSavedDoc = null;
    const inspectorOn = chartLesionInspectorVisible();
    const shell = document.getElementById('appShell');
    if (shell) {
        shell.classList.toggle('is-chart-open', !!open);
        shell.classList.toggle('is-practice', !open);
        shell.classList.remove('is-billing');
    }
    document.body.classList.toggle('chart-open', !!open);
    const tabs = document.getElementById('practiceFilterBar');
    if (tabs) tabs.classList.toggle('hidden', !!open);
    document.querySelectorAll('[data-mgmt-filter]').forEach((btn) => {
        const key = btn.getAttribute('data-mgmt-filter');
        const raw = typeof mgmtActiveFilter !== 'undefined' ? mgmtActiveFilter : 'open';
        const active = typeof normalizeMgmtFilter === 'function' ? normalizeMgmtFilter(raw) : raw;
        const on = key === active;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderChartLesionTree();
    renderChartLesionInspector();
    syncLesionHistoryActions();
    applyVisitSectionVisibility();
    syncChartVisitTreeStatus();
    const viewMgmt = document.getElementById('view-management');
    const header = document.getElementById('mgmtWorkspaceHeader');
    const board = document.getElementById('mgmtBoard');
    const empty = document.getElementById('mgmtEmptyState');
    if (header) header.classList.add('hidden');
    if (board) board.classList.toggle('hidden', inspectorOn);
    if (empty && inspectorOn) empty.classList.add('hidden');
    const examLesions = document.getElementById('examLesionsBlock');
    if (examLesions && inspectorOn && activeWorkspaceTab === 'skin-check') {
        examLesions.classList.add('hidden');
    }
    const viewSkin = document.getElementById('view-skin-check');
    if (viewSkin && inspectorOn && activeWorkspaceTab === 'skin-check') {
        viewSkin.classList.add('hidden');
    }
    if (viewMgmt && inspectorOn && activeWorkspaceTab === 'management') {
        viewMgmt.classList.add('hidden');
    } else if (viewMgmt && activeWorkspaceTab === 'management' && !inspectorOn) {
        viewMgmt.classList.remove('hidden');
    }
}

function documentChartLesion(id) {
    openLesionInInspector(id);
}

function selectChartLesion(id, options) {
    inspectorPaneMode = 'view';
    inspectorFormLesionId = '';
    selectedChartLesionId = String(id || '');
    selectedVisitSection = '';
    selectedChartSavedDoc = null;
    const fromTree = !!(options && options.fromTree);
    if (typeof renderChartSidebar === 'function') renderChartSidebar();
    if (fromTree || chartLesionInspectorVisible()) {
        syncChartLesionWorkspace();
    }
    const lesion = (typeof chartLesions === 'function' ? chartLesions() : []).find((item) => String(item.id) === selectedChartLesionId);
    if (!lesion) return;

    if (fromTree) {
        if (activeWorkspaceTab === 'excision-generator' && typeof visitClinicalUnlocked === 'function' && visitClinicalUnlocked()) {
            if (typeof openProcedureLesionDetail === 'function') openProcedureLesionDetail(lesion.id);
            else if (typeof applyManagedLesionToExcisionForm === 'function') applyManagedLesionToExcisionForm(lesion);
            return;
        }
        if (activeWorkspaceTab !== 'management' && activeWorkspaceTab !== 'skin-check') {
            if (typeof switchWorkspaceTab === 'function') switchWorkspaceTab('management', { skipPersist: true });
        }
        return;
    }

    if (activeWorkspaceTab === 'management') {
        if (!options?.skipComms && typeof openManageLesionModal === 'function') openManageLesionModal(lesion.id);
        return;
    }

    if (!visitClinicalUnlocked()) {
        pulseSanitiseControl();
        openConsultTypeModal();
        showToast('Choose consult type to examine or operate on this lesion.');
        return;
    }

    closeLesionFlyout();

    if (activeWorkspaceTab === 'excision-generator') {
        if (typeof openProcedureLesionDetail === 'function') {
            openProcedureLesionDetail(lesion.id);
        } else if (typeof allocateManagedLesionAsCurrentCase === 'function' && (typeof lesionType === 'function' ? lesionType(lesion) === 'excision' : (lesion.managementStatus === 'planned_excision' || lesion.managementStatus === 'current_case' || String(lesion.plan || '').includes('Excision')))) {
            allocateManagedLesionAsCurrentCase(lesion.id);
        } else if (typeof applyManagedLesionToExcisionForm === 'function') {
            applyManagedLesionToExcisionForm(lesion);
            showToast('Lesion loaded into the procedure form.');
        }
        return;
    }

    if (typeof openLesionModal === 'function') openLesionModal(lesion.id);
}

function railModeVisible(mode, tab) {
    if (mode === 'never') return false;
    if (!mode || mode === 'always') return true;
    if (mode === 'exam') return tab === 'history' || tab === 'skin-check';
    if (mode === 'clinical') {
        return typeof isClinicalWorkspaceTab === 'function'
            ? isClinicalWorkspaceTab(tab)
            : (tab === 'history' || tab === 'skin-check' || tab === 'excision-generator' || tab === 'consent');
    }
    if (mode === 'admin') return tab === 'management';
    return true;
}

function renderChartSidebar() {
    const patientOn = hasCurrentPatient();
    const tab = activeWorkspaceTab;
    const toolbar = document.getElementById('chartActionToolbar');
    if (toolbar) toolbar.classList.toggle('hidden', !patientOn);

    const sanitiseBtn = document.getElementById('sidebarSanitiseBtn');
    const sanitiseLabel = document.getElementById('sidebarSanitiseLabel');
    const sanitiseHint = document.getElementById('sidebarSanitiseHint');
    const unlocked = visitClinicalUnlocked();
    const typeLabel = visitConsultTypeLabel();
    if (sanitiseBtn) {
        sanitiseBtn.classList.toggle('is-on', !!isBedSanitised || visitConsultType === 'face_to_face');
        sanitiseBtn.setAttribute('aria-label', typeLabel || 'Consult type');
    }
    if (sanitiseLabel) sanitiseLabel.textContent = typeLabel || 'Consult type';
    if (sanitiseHint) {
        if (visitConsultType === 'face_to_face' || isBedSanitised) {
            sanitiseHint.textContent = 'Face to face — room sanitised for this visit. Close the chart to end the visit.';
        } else if (visitConsultType === 'phone') {
            sanitiseHint.textContent = 'Phone consult — no sanitation note. Close the chart to end the visit.';
        } else if (visitConsultType === 'chart_review') {
            sanitiseHint.textContent = 'Chart review — no sanitation note. Close the chart to end the visit.';
        } else {
            sanitiseHint.textContent = 'Choose consult type (chart review, phone, or face to face) to unlock History, Lesions, Procedure, and Consent.';
        }
    }

    const historyBtn = document.getElementById('navTabHistory');
    const examBtn = document.getElementById('navTabSkinCheck');
    const procBtn = document.getElementById('navTabExcisionGen');
    const consentBtn = document.getElementById('navTabConsent');
    const adminBtn = document.getElementById('navTabManagement');
    const clinicalLocked = !unlocked;
    const setNav = (btn, workspace) => {
        if (!btn) return;
        btn.classList.toggle('is-active', tab === workspace);
        btn.classList.toggle('is-locked', workspace !== 'management' && clinicalLocked);
        btn.setAttribute('aria-selected', tab === workspace ? 'true' : 'false');
    };
    setNav(historyBtn, 'history');
    setNav(examBtn, 'skin-check');
    setNav(procBtn, 'excision-generator');
    setNav(consentBtn, 'consent');
    setNav(adminBtn, 'management');
    if (adminBtn) {
        const visitOn = tab === 'history';
        adminBtn.classList.toggle('is-active', visitOn);
        adminBtn.setAttribute('aria-selected', visitOn ? 'true' : 'false');
    }
    if (examBtn) examBtn.setAttribute('aria-expanded', 'true');
    syncChartVisitTreeStatus();

    document.querySelectorAll('#chartActionToolbar [data-rail]').forEach((el) => {
        el.classList.toggle('hidden', !patientOn || !railModeVisible(el.getAttribute('data-rail'), tab));
    });

    const recall = document.getElementById('headerRecallBadgeContainer');
    const accordion = document.getElementById('accordionHeaderControls');
    if (recall) recall.classList.toggle('hidden', !patientOn || tab !== 'history');
    if (accordion) accordion.classList.toggle('hidden', !patientOn || (tab !== 'history' && tab !== 'skin-check'));

    if (tab === 'excision-generator' && typeof renderProcedureWorkspace === 'function') renderProcedureWorkspace();
    if (typeof syncChartLesionWorkspace === 'function') syncChartLesionWorkspace();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        inspectorCanSetResultPlan,
        renderInspectorPlanContactForm,
        smsAcceptableResultLabel,
        inspectorPatientSmsHtml
    };
}
