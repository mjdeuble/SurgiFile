/* Skin check workflow: sanitation, concerns, risk screening, lesions */

const PUNCH_SHAVE_BIOPSY_PLAN = 'Punch / Shave Biopsy';
const PUNCH_BIOPSY_PLAN = 'Punch Biopsy';
const SHAVE_BIOPSY_PLAN = 'Shave Biopsy';
const DEEP_SAUCERISATION_PLAN = 'Deep Saucerisation';
const CURETTE_DIATHERMY_PLAN = 'Curette / Diathermy';
const FORMAL_EXCISION_PLAN = 'Formally Book Excision Procedure';
const CONFIRMED_HISTOLOGY_EXCISION_PLAN = 'Histology already confirmed — book excision';
const EXCISION_AFTER_PRIOR_HISTOLOGY_PLAN = 'Excision planned after prior histology';

function isLegacyCombinedBiopsyPlan(plan) {
    const p = String(plan || '');
    return p.includes('Punch / Shave Biopsy') || p.includes('Biopsy Today');
}

function isPunchBiopsyPlan(plan) {
    return String(plan || '') === PUNCH_BIOPSY_PLAN;
}

function isShaveBiopsyPlan(plan) {
    return String(plan || '') === SHAVE_BIOPSY_PLAN;
}

function isDeepSaucerisationPlan(plan) {
    return String(plan || '') === DEEP_SAUCERISATION_PLAN;
}

function isCuretteDiathermyPlan(plan) {
    const p = String(plan || '');
    return p === CURETTE_DIATHERMY_PLAN || /curette/i.test(p);
}

function isPunchShaveBiopsyPlan(plan) {
    return isLegacyCombinedBiopsyPlan(plan)
        || isPunchBiopsyPlan(plan)
        || isShaveBiopsyPlan(plan)
        || isDeepSaucerisationPlan(plan);
}

function biopsyKindFromLesion(lesion) {
    const plan = String(lesion?.plan || '');
    const biopsyType = String(lesion?.biopsyType || '');
    const type = String(lesion?.type || '');
    if (isCuretteDiathermyPlan(plan) || /curette/i.test(biopsyType) || type === 'curette') return 'curette';
    if (isPunchBiopsyPlan(plan) || type === 'punch' || (/punch/i.test(biopsyType) && !/shave|saucer/i.test(biopsyType))) return 'punch';
    if (isDeepSaucerisationPlan(plan) || ((/saucer/i.test(biopsyType) || /saucer/i.test(plan)) && !/shave/i.test(biopsyType))) return 'saucerisation';
    if (isShaveBiopsyPlan(plan) || type === 'shave' || /shave/i.test(biopsyType)) return 'shave';
    if (isLegacyCombinedBiopsyPlan(plan)) return /punch/i.test(biopsyType) ? 'punch' : 'shave';
    return '';
}

function biopsyTypeForPlan(plan, lesion) {
    if (isPunchBiopsyPlan(plan)) return 'Punch Biopsy';
    if (isShaveBiopsyPlan(plan)) return 'Shave Biopsy';
    if (isDeepSaucerisationPlan(plan)) return 'Deep Saucerisation';
    if (isCuretteDiathermyPlan(plan)) return 'Curette / Diathermy';
    if (isLegacyCombinedBiopsyPlan(plan)) {
        const kind = biopsyKindFromLesion({ ...(lesion || {}), plan });
        if (kind === 'punch') return 'Punch Biopsy';
        if (kind === 'saucerisation') return 'Deep Saucerisation';
        return 'Shave Biopsy';
    }
    return '';
}

function lesionTypeForPlan(plan, lesion) {
    const kind = isPunchShaveBiopsyPlan(plan) || isCuretteDiathermyPlan(plan)
        ? (isLegacyCombinedBiopsyPlan(plan) ? biopsyKindFromLesion({ ...(lesion || {}), plan }) : biopsyKindFromLesion({ plan, biopsyType: biopsyTypeForPlan(plan, lesion) }))
        : '';
    if (kind === 'punch') return 'punch';
    if (kind === 'curette') return 'curette';
    if (kind === 'shave' || kind === 'saucerisation') return 'shave';
    return '';
}

function examPlanSelectValue(lesion) {
    const plan = String(lesion?.plan || '');
    if (isLegacyCombinedBiopsyPlan(plan)) {
        const kind = biopsyKindFromLesion(lesion);
        if (kind === 'punch') return PUNCH_BIOPSY_PLAN;
        if (kind === 'saucerisation') return DEEP_SAUCERISATION_PLAN;
        return SHAVE_BIOPSY_PLAN;
    }
    if (isPunchBiopsyPlan(plan) || isShaveBiopsyPlan(plan) || isDeepSaucerisationPlan(plan) || isCuretteDiathermyPlan(plan)) {
        return isCuretteDiathermyPlan(plan) ? CURETTE_DIATHERMY_PLAN : plan;
    }
    return formPlanValue(plan);
}

function lesionAlreadyHasProcedureConsent(lesion) {
    const status = typeof lesionConsentStatus === 'function'
        ? lesionConsentStatus(lesion)
        : String(lesion?.consentStatus || '').toLowerCase();
    return status === 'verbal' || status === 'written';
}

function shouldPromptVerbalConsent(lesion, biopsyType) {
    const verbal = typeof isVerbalConsentBiopsyType === 'function'
        ? isVerbalConsentBiopsyType(biopsyType)
        : /shave|punch|saucer|curette/i.test(String(biopsyType || ''));
    if (!verbal) return false;
    if (lesionAlreadyHasProcedureConsent(lesion)) return false;
    if (typeof pendingShaveConsentAction !== 'undefined'
        && (pendingShaveConsentAction === 'verbal' || pendingShaveConsentAction === 'skip')) {
        return false;
    }
    return true;
}

function isConfirmedHistologyExcisionPlan(plan) {
    const p = String(plan || '');
    return p === CONFIRMED_HISTOLOGY_EXCISION_PLAN || p.includes('Histology already confirmed');
}

function isExcisionBookingPlan(plan) {
    const p = String(plan || '');
    return p.includes('Formally Book Excision') || isConfirmedHistologyExcisionPlan(p);
}

function formPlanValue(plan) {
    if (isConfirmedHistologyExcisionPlan(plan)) return FORMAL_EXCISION_PLAN;
    return String(plan || '');
}

function lesionUsesCopiedPriorHistology(lesion) {
    if (!lesion || lesion.priorLesionId) return false;
    if (typeof lesionHasCopiedPriorHistology === 'function') return lesionHasCopiedPriorHistology(lesion);
    return !!(String(lesion.priorHistologyResult || '').trim()
        || String(lesion.priorHistologyDiagnosis || '').trim()
        || String(lesion.priorHistologyCaseNumber || '').trim());
}

function emptyCopiedPriorHistology() {
    return {
        priorHistologyDiagnosis: '',
        priorHistologyResult: '',
        priorHistologyCaseNumber: '',
        priorHistologyPot: '',
        priorProcedureKind: '',
        priorProcedureAt: '',
        priorHistologySource: '',
        priorHistologySourceName: '',
        priorBreslowMm: ''
    };
}

function copiedPriorHistologyForSave(enabled, collected, options) {
    if (enabled) return collected || emptyCopiedPriorHistology();
    if (options && options.keepInherited) return null;
    return emptyCopiedPriorHistology();
}

function copiedPriorHistologyHasData(payload) {
    if (!payload) return false;
    return !!(String(payload.priorHistologyDiagnosis || '').trim()
        || String(payload.priorHistologyResult || '').trim()
        || String(payload.priorHistologyCaseNumber || '').trim());
}

function currentPlanAfterCopiedPrior(plan, hasCopiedData, existingCurrentPlan) {
    if (hasCopiedData && isExcisionBookingPlan(plan)) return EXCISION_AFTER_PRIOR_HISTOLOGY_PLAN;
    if (String(existingCurrentPlan || '') === EXCISION_AFTER_PRIOR_HISTOLOGY_PLAN) return '';
    return undefined;
}

function formatExamPlanBadge(lesion) {
    if (!lesion) return '';
    if (typeof isTopicalPlan === 'function' && isTopicalPlan(lesion.plan)
        && typeof formatTopicalTableBadge === 'function') {
        return formatTopicalTableBadge(lesion);
    }
    if (typeof lesionOpensAsOtherPlan === 'function' && lesionOpensAsOtherPlan(lesion)) {
        return (typeof formatOtherPlanSummary === 'function' && formatOtherPlanSummary(lesion))
            || 'Other';
    }
    if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(lesion.plan)) {
        return (typeof formatDeclinePlanSummary === 'function' && formatDeclinePlanSummary(lesion))
            || 'Declines treatment';
    }
    if (typeof isReferLesionPlan === 'function' && isReferLesionPlan(lesion.plan)) {
        return 'Refer / Specialist';
    }
    const linkedReexcision = typeof linkedLesionPlansReexcision === 'function'
        ? linkedLesionPlansReexcision(lesion)
        : !!lesion.priorLesionId;
    if (linkedReexcision) return 'Re-excision';
    const plan = examPlanSelectValue(lesion) || formPlanValue(lesion.plan) || lesion.plan || '';
    const biopsyType = String(lesion.biopsyType || '').trim();
    const extra = biopsyType && biopsyType !== plan && !isPunchShaveBiopsyPlan(plan) && !isCuretteDiathermyPlan(plan)
        ? ` (${biopsyType})`
        : '';
    const prior = lesionUsesCopiedPriorHistology(lesion) ? ' · prior histology' : '';
    return `${plan}${extra}${prior}`.trim();
}

function readPriorHistologyDiagnosis() {
    if (typeof readDiagnosisTypeahead === 'function') return readDiagnosisTypeahead('priorHistologyDiagnosis');
    return document.getElementById('priorHistologyDiagnosis')?.value.trim() || '';
}

function fillPriorHistologyForm(item) {
    if (typeof setDiagnosisTypeahead === 'function') {
        setDiagnosisTypeahead('priorHistologyDiagnosis', item?.priorHistologyDiagnosis || '');
    } else {
        const dxEl = document.getElementById('priorHistologyDiagnosis');
        if (dxEl) dxEl.value = item?.priorHistologyDiagnosis || '';
    }
    const resultEl = document.getElementById('priorHistologyResult');
    if (resultEl) resultEl.value = item?.priorHistologyResult || '';
    const caseEl = document.getElementById('priorHistologyCaseNumber');
    if (caseEl) caseEl.value = item?.priorHistologyCaseNumber || '';
    const potEl = document.getElementById('priorHistologyPot');
    if (potEl) potEl.value = item?.priorHistologyPot || '';
    const kindEl = document.getElementById('priorProcedureKind');
    if (kindEl) kindEl.value = item?.priorProcedureKind || '';
    const dateEl = document.getElementById('priorProcedureDate');
    if (dateEl) dateEl.value = String(item?.priorProcedureAt || '').slice(0, 10);
    const sourceEl = document.getElementById('priorHistologySource');
    if (sourceEl) sourceEl.value = item?.priorHistologySource || 'own_notes';
    const nameEl = document.getElementById('priorHistologySourceName');
    if (nameEl) nameEl.value = item?.priorHistologySourceName || '';
    const bresEl = document.getElementById('priorBreslowMm');
    if (bresEl) bresEl.value = item?.priorBreslowMm || '';
    if (typeof syncPriorHistologySourceUi === 'function') syncPriorHistologySourceUi();
}

function clearPriorHistologyForm() {
    fillPriorHistologyForm({});
}

function syncPriorHistologySourceUi() {
    const source = document.getElementById('priorHistologySource')?.value || '';
    document.getElementById('priorHistologySourceNameWrap')?.classList.toggle('hidden', source !== 'colleague');
}

function priorHistologyFormEnabled() {
    return !!document.getElementById('priorHistologyEnabled')?.checked;
}

function setPriorHistologyFormEnabled(on) {
    const cb = document.getElementById('priorHistologyEnabled');
    if (cb) cb.checked = !!on;
    syncPriorHistologyFieldsUi();
}

function syncPriorHistologyFieldsUi() {
    const on = priorHistologyFormEnabled();
    document.getElementById('planConfirmedHistoFields')?.classList.toggle('hidden', !on);
    if (on) syncPriorHistologySourceUi();
}

function collectCopiedPriorHistology() {
    const diagnosis = readPriorHistologyDiagnosis();
    const result = document.getElementById('priorHistologyResult')?.value.trim() || '';
    const caseNumber = typeof normalizeHistologyCaseNumber === 'function'
        ? normalizeHistologyCaseNumber(document.getElementById('priorHistologyCaseNumber')?.value)
        : (document.getElementById('priorHistologyCaseNumber')?.value.trim() || '');
    const pot = typeof normalizeHistologyPot === 'function'
        ? normalizeHistologyPot(document.getElementById('priorHistologyPot')?.value)
        : (document.getElementById('priorHistologyPot')?.value.trim() || '');
    return {
        priorHistologyDiagnosis: diagnosis,
        priorHistologyResult: result || diagnosis,
        priorHistologyCaseNumber: caseNumber,
        priorHistologyPot: pot,
        priorProcedureKind: document.getElementById('priorProcedureKind')?.value || '',
        priorProcedureAt: document.getElementById('priorProcedureDate')?.value || '',
        priorHistologySource: document.getElementById('priorHistologySource')?.value || 'own_notes',
        priorHistologySourceName: document.getElementById('priorHistologySourceName')?.value.trim() || '',
        priorBreslowMm: document.getElementById('priorBreslowMm')?.value.trim() || ''
    };
}

function syncPatientIdentifiers(source) {
    const mainName = document.getElementById('mainPatientName');
    const mainDOB = document.getElementById('mainPatientDOB');
    const mainDoc = document.getElementById('mainDoctorName');

    const consentName = document.getElementById('consentPatientName');
    const consentDOB = document.getElementById('consentPatientDOB');
    const consentDoc = document.getElementById('consentDoctorName');

    if (source === 'main') {
        if (consentName && mainName) consentName.value = mainName.value;
        if (consentDOB && mainDOB) consentDOB.value = mainDOB.value;
        if (consentDoc && mainDoc) consentDoc.value = mainDoc.value;
    } else if (source === 'consent') {
        if (mainName && consentName) mainName.value = consentName.value;
        if (mainDOB && consentDOB) mainDOB.value = consentDOB.value;
        if (mainDoc && consentDoc) mainDoc.value = consentDoc.value;
    }
    const doctor = (typeof currentDoctorName === 'function' && currentDoctorName())
        || (typeof loggedInDoctorName === 'function' && loggedInDoctorName())
        || '';
    if (mainDoc) mainDoc.value = doctor;
    if (consentDoc) consentDoc.value = doctor;
    const name = currentPatient?.name || mainName?.value || '';
    const dob = currentPatient?.dob || mainDOB?.value || '';
    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value || '—';
    };
    setText('mainPatientNameDisplay', name);
    setText('mainPatientDobDisplay', dob);
    setText('mainDoctorNameDisplay', doctor);
    setText('consentPatientNameDisplay', name);
    setText('consentPatientDobDisplay', dob);
    setText('consentDoctorNameDisplay', doctor);
    updateOutput();
}

function openSanitationModal() {
    applyCurrentPatientToForms();
    if (typeof applyPatientBillingToDom === 'function') {
        applyPatientBillingToDom({
            consultBilling: typeof currentConsultBilling === 'function' ? currentConsultBilling() : '',
            biopsyBilling: typeof currentBiopsyBilling === 'function' ? currentBiopsyBilling() : ''
        });
    }
    const modal = document.getElementById('sanitationModal');
    if (modal) modal.classList.remove('hidden');
}

function setModalBedSanitation(isClean) {
    if (!isClean && isBedSanitised && typeof hasCurrentPatient === 'function' && hasCurrentPatient()) {
        isClean = true;
    }
    isBedSanitised = isClean;
    const btnYes = document.getElementById('modalBedYes');
    const btnNo = document.getElementById('modalBedNo');
    const confirmBtn = document.getElementById('confirmSanitationBtn');
    if (!btnYes || !btnNo || !confirmBtn) return;

    if (isClean) {
        btnYes.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-emerald-600 text-white shadow cursor-pointer";
        btnNo.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-600 hover:bg-slate-300 cursor-pointer";
        
        confirmBtn.disabled = false;
        confirmBtn.className = "w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow cursor-pointer";
    } else {
        btnNo.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-red-600 text-white shadow cursor-pointer";
        btnYes.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-600 hover:bg-slate-300 cursor-pointer";
        
        confirmBtn.disabled = true;
        confirmBtn.className = "w-full py-3 bg-slate-300 text-slate-500 font-bold rounded-xl transition-all shadow cursor-not-allowed opacity-60";
    }
}

async function confirmSanitationModal() {
    if (!isBedSanitised) return;
    if (!hasCurrentPatient()) {
        showToast('Open a patient chart before starting in Lesions.');
        return;
    }
    const modal = document.getElementById('sanitationModal');
    if (modal) modal.classList.add('hidden');
    if (typeof persistPatientBillingFromDom === 'function') persistPatientBillingFromDom();
    if (typeof collapseAllAccordions === 'function') collapseAllAccordions();
    updateOutput();
}

function handleScopeChange() {
    const regionalRadio = document.getElementById('scopeRegionalRadio');
    const panel = document.getElementById('regionalAreaPanel');
    if (regionalRadio && regionalRadio.checked) {
        if (panel) panel.classList.remove('hidden');
    } else {
        if (panel) panel.classList.add('hidden');
    }
    updateExamRequiredFields();
    updateOutput();
}

function setExamFieldComplete(id, complete) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('is-complete', !!complete);
    el.classList.toggle('is-incomplete', !complete);
}

let examMetadataWasComplete = false;

function examScopeIsComplete() {
    const selected = document.querySelector('input[name="scopeConsent"]:checked');
    if (!selected) return false;
    if (selected.id === 'scopeRegionalRadio') {
        return !!(document.getElementById('regionalAreaInput')?.value.trim());
    }
    return true;
}

function examMetadataSectionComplete() {
    return examScopeIsComplete()
        && !!(document.getElementById('fitzpatrick')?.value)
        && !!(document.getElementById('lastSkinCheck')?.value)
        && smsNormalResultsConsentIsSet();
}

function normalizeSmsNormalResultsConsent(value) {
    const raw = String(value || '').trim().toLowerCase();
    if (raw === 'yes' || raw === 'true' || raw === 'agreed') return 'yes';
    if (raw === 'no' || raw === 'false' || raw === 'declined') return 'no';
    return '';
}

function smsNormalResultsConsentIsSet() {
    return smsNormalResultsConsent === 'yes' || smsNormalResultsConsent === 'no';
}

function smsNormalResultsConsentLabelFor(value, options) {
    const v = typeof normalizeSmsNormalResultsConsent === 'function'
        ? normalizeSmsNormalResultsConsent(value)
        : String(value || '').trim().toLowerCase();
    const short = !!(options && options.short);
    if (v === 'yes') return short ? 'Text OK for normal results' : 'Yes — happy to receive normal results by text';
    if (v === 'no') return short ? 'Do not text results' : 'No — do not send normal results by text';
    return '';
}

function smsNormalResultsConsentLabel() {
    return smsNormalResultsConsentLabelFor(smsNormalResultsConsent);
}

function updateSmsNormalResultsButtons() {
    const btnNo = document.getElementById('smsResultsNo');
    const btnYes = document.getElementById('smsResultsYes');
    const unset = 'px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer';
    const yesOn = 'px-3 py-1 rounded text-xs font-bold transition-all bg-emerald-600 text-white shadow cursor-pointer';
    const noOn = 'px-3 py-1 rounded text-xs font-bold transition-all bg-slate-700 text-white shadow cursor-pointer';
    if (btnYes) btnYes.className = smsNormalResultsConsent === 'yes' ? yesOn : unset;
    if (btnNo) btnNo.className = smsNormalResultsConsent === 'no' ? noOn : unset;
    setExamFieldComplete('examSmsResultsField', smsNormalResultsConsentIsSet());
}

function applySmsNormalResultsConsent(value) {
    smsNormalResultsConsent = normalizeSmsNormalResultsConsent(value);
    updateSmsNormalResultsButtons();
}

function setSmsNormalResultsConsent(value) {
    smsNormalResultsConsent = normalizeSmsNormalResultsConsent(value);
    updateSmsNormalResultsButtons();
    updateExamRequiredFields();
    updateOutput();
    if (typeof applyingChartRecord !== 'undefined' && applyingChartRecord) return;
    if (typeof scheduleChartSave === 'function') scheduleChartSave();
}

function concernsSectionComplete() {
    return !!noPatientConcerns || (Array.isArray(patientConcerns) && patientConcerns.length > 0);
}

function screeningGroupsComplete(groups) {
    const g = groups || groupStates || {};
    return ['canc', 'all', 'bld', 'dia', 'hea'].every((key) => g[key] === 'YES' || g[key] === 'NO');
}

function screeningSectionComplete() {
    return !!screeningMarkedComplete && screeningGroupsComplete() && isSection1RiskComplete();
}

function setExamSectionDone(id, done) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('is-done', !!done);
}

function updateExamSectionHeaders() {
    setExamSectionDone('examSecNumMetadata', examMetadataSectionComplete());
    setExamSectionDone('examSecNumConcerns', concernsSectionComplete());
    setExamSectionDone('examSecNumRisks', screeningSectionComplete());
    if (typeof syncChartVisitTreeStatus === 'function') syncChartVisitTreeStatus();
}

function updateExamRequiredFields() {
    const scopeOk = examScopeIsComplete();
    const fitzOk = !!(document.getElementById('fitzpatrick')?.value);
    const lastOk = !!(document.getElementById('lastSkinCheck')?.value);
    setExamFieldComplete('examScopeField', scopeOk);
    setExamFieldComplete('examFitzField', fitzOk);
    setExamFieldComplete('examLastCheckField', lastOk);
    setExamFieldComplete('examSmsResultsField', smsNormalResultsConsentIsSet());
    const complete = scopeOk && fitzOk && lastOk && smsNormalResultsConsentIsSet();
    if (complete && !examMetadataWasComplete) {
        if (typeof collapseExamSectionWhenComplete === 'function') collapseExamSectionWhenComplete('sec-metadata');
    }
    examMetadataWasComplete = complete;
    updateExamSectionHeaders();
}

function addPatientConcern() {
    if (!requireCurrentPatient('Select a patient before adding a lesion.')) return;
    if (!visitClinicalUnlocked()) {
        if (typeof pulseSanitiseControl === 'function') pulseSanitiseControl();
        if (typeof openConsultTypeModal === 'function') openConsultTypeModal();
        showToast('Choose consult type to unlock Lesions.');
        return;
    }
    const input = document.getElementById('newConcernLocation');
    if (!input || !input.value.trim()) return;

    if (noPatientConcerns) {
        noPatientConcerns = false;
        const noneBox = document.getElementById('noPatientConcerns');
        if (noneBox) noneBox.checked = false;
    }

    const locText = input.value.trim();
    patientConcerns.push(locText);
    
    lesions.push({
        id: newLesionId(),
        location: locText,
        impression: 'Pending Assessment',
        macroscopic: 'Patient reported spot',
        dermoscopy: 'To be examined',
        plan: 'Awaiting Assessment',
        biopsyType: '',
        isConcern: true
    });

    input.value = '';
    renderPatientConcerns();
    renderLesionsTable();
    if (typeof renderChartSidebar === 'function') renderChartSidebar();
    updateExamSectionHeaders();
    updateOutput();
    const saved = lesions[lesions.length - 1];
    if (saved && typeof persistSessionLesionToVault === 'function') {
        persistSessionLesionToVault(saved).catch((err) => {
            showToast(err.message || 'Could not write the encrypted lesion file.');
        });
    }
}

function quickAddConcern(presetText) {
    const input = document.getElementById('newConcernLocation');
    if (input) {
        input.value = presetText;
        addPatientConcern();
    }
}

function removeConcern(index) {
    patientConcerns.splice(index, 1);
    renderPatientConcerns();
    updateExamSectionHeaders();
    updateOutput();
}

function syncNoPatientConcernsUi() {
    const noneBox = document.getElementById('noPatientConcerns');
    if (noneBox) noneBox.checked = !!noPatientConcerns;
    const addWrap = document.getElementById('patientConcernsAddWrap');
    if (addWrap) addWrap.classList.toggle('opacity-50', !!noPatientConcerns);
    const input = document.getElementById('newConcernLocation');
    const addBtn = document.getElementById('btnAddPatientConcern');
    if (input) input.disabled = !!noPatientConcerns;
    if (addBtn) addBtn.disabled = !!noPatientConcerns;
    document.querySelectorAll('[data-concern-preset]').forEach((btn) => {
        btn.disabled = !!noPatientConcerns;
    });
}

function handleNoPatientConcernsChange() {
    const noneBox = document.getElementById('noPatientConcerns');
    const wanted = !!noneBox?.checked;
    if (wanted && patientConcerns.length > 0) {
        if (noneBox) noneBox.checked = false;
        noPatientConcerns = false;
        showToast('Remove listed concerns before marking none.');
        return;
    }
    noPatientConcerns = wanted;
    syncNoPatientConcernsUi();
    if (noPatientConcerns && typeof collapseExamSectionWhenComplete === 'function') {
        collapseExamSectionWhenComplete('sec-concerns');
    }
    updateExamSectionHeaders();
    updateOutput();
}

function applyNoPatientConcerns(value) {
    noPatientConcerns = !!value;
    syncNoPatientConcernsUi();
    updateExamSectionHeaders();
}

function renderPatientConcerns() {
    const list = document.getElementById('patientConcernsList');
    if (!list) return;
    syncNoPatientConcernsUi();

    if (noPatientConcerns && patientConcerns.length === 0) {
        list.innerHTML = `<div class="text-xs text-emerald-800 font-medium">No patient-reported lesion concerns today.</div>`;
        return;
    }

    if (patientConcerns.length === 0) {
        list.innerHTML = `<div class="text-xs text-slate-400 italic">No specific patient concerns recorded yet.</div>`;
        return;
    }

    list.innerHTML = patientConcerns.map((c, i) => `
        <div class="flex justify-between items-center p-2 rounded bg-blue-50 border border-blue-200 text-xs">
            <span class="font-semibold text-blue-900">• ${typeof escapeHtml === 'function' ? escapeHtml(c) : c}</span>
            <button onclick="removeConcern(${i})" class="text-red-500 hover:text-red-700 font-bold cursor-pointer">&times;</button>
        </div>
    `).join('');
}

function markScreeningReviewStale() {
    if (typeof applyingChartRecord !== 'undefined' && applyingChartRecord) return;
    if (typeof screeningMarkedComplete !== 'undefined') screeningMarkedComplete = false;
    if (typeof screeningAskedThisConsult !== 'undefined') screeningAskedThisConsult = false;
    if (typeof updateScreeningOnFileHint === 'function') {
        const stored = typeof currentManagedChart === 'function' ? currentManagedChart()?.screening : null;
        updateScreeningOnFileHint(stored || {});
    }
    if (typeof updateScreeningCompleteButton === 'function') updateScreeningCompleteButton();
}

function bindScreeningAnswerEdits() {
    const root = document.getElementById('sec-risks');
    if (!root || root.dataset.reviewEditBound === '1') return;
    root.dataset.reviewEditBound = '1';
    root.addEventListener('change', () => markScreeningReviewStale());
}

function setGroupState(grpKey, state) {
    groupStates[grpKey] = state;
    markScreeningReviewStale();
    
    const btnNo = document.getElementById(`grp-${grpKey}-no`);
    const btnYes = document.getElementById(`grp-${grpKey}-yes`);
    const subpanel = document.getElementById(`subpanel-${grpKey}`);

    if (state === 'YES') {
        if (btnYes) btnYes.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-red-600 text-white shadow";
        if (btnNo) btnNo.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-700 hover:bg-slate-300";
        if (subpanel) subpanel.classList.remove('hidden');
    } else if (state === 'NO') {
        if (btnNo) btnNo.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-emerald-600 text-white shadow";
        if (btnYes) btnYes.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-700 hover:bg-slate-300";
        if (subpanel) subpanel.classList.add('hidden');
    } else {
        if (btnYes) btnYes.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-700 hover:bg-slate-300";
        if (btnNo) btnNo.className = "px-3 py-1 rounded text-xs font-bold transition-all bg-slate-200 text-slate-700 hover:bg-slate-300";
        if (subpanel) subpanel.classList.add('hidden');
    }

    recalculateRecall();
    updateScreeningCompleteButton();
    updateExamSectionHeaders();
    updateOutput();
    if (typeof scheduleChartSave === 'function') scheduleChartSave();
}

function updateScreeningCompleteButton() {
    const btn = document.getElementById('btnCompleteScreening');
    if (!btn) return;
    const ready = screeningGroupsComplete() && isSection1RiskComplete();
    btn.disabled = !ready;
    btn.textContent = screeningMarkedComplete ? 'Reviewed today' : 'Review for today';
    btn.className = ready
        ? 'px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow cursor-pointer'
        : 'px-4 py-2 bg-slate-300 text-slate-500 font-bold text-xs rounded-lg cursor-not-allowed';
}

function completeRiskScreening() {
    if (typeof requireCurrentPatient === 'function' && !requireCurrentPatient('Open a patient chart before completing risk screening.')) {
        return;
    }
    if (!screeningGroupsComplete()) {
        showToast('Select YES or NO for every risk category.');
        return;
    }
    if (!isSection1RiskComplete()) {
        showToast('Complete the skin-cancer history details before finishing screening.');
        return;
    }
    screeningMarkedComplete = true;
    if (typeof screeningAskedThisConsult !== 'undefined') screeningAskedThisConsult = true;
    updateScreeningCompleteButton();
    updateExamSectionHeaders();
    if (typeof updateScreeningOnFileHint === 'function') {
        updateScreeningOnFileHint(typeof collectChartScreeningFromDom === 'function' ? collectChartScreeningFromDom() : null);
    }
    if (typeof collapseExamSectionWhenComplete === 'function') collapseExamSectionWhenComplete('sec-risks');
    updateOutput();
    if (typeof scheduleChartSave === 'function') scheduleChartSave();
    showToast('Risk factors reviewed for today.');
}

function setAllGroupedRisksNo() {
    ['canc', 'all', 'bld', 'dia', 'hea'].forEach(grp => {
        setGroupState(grp, 'NO');
    });
}

function toggleMelanomaSubFields() {
    const chk = document.getElementById('hxPersonalMelanoma');
    const sub = document.getElementById('melanomaSubFields');
    if (chk && chk.checked) {
        if (sub) sub.classList.remove('hidden');
    } else {
        if (sub) sub.classList.add('hidden');
    }
    recalculateRecall();
}

function isSection1RiskComplete() {
    if (groupStates['canc'] === 'NO') return true;
    if (groupStates['canc'] === 'YES') {
        const hasMel = document.getElementById('hxPersonalMelanoma')?.checked;
        const hasNMSC = document.getElementById('hxPersonalNMSC')?.checked;
        const hasFam = document.getElementById('hxFamilyMelanoma')?.checked;
        const hasMoles = document.getElementById('hxHighMoleCount')?.checked;
        return !!(hasMel || hasNMSC || hasFam || hasMoles);
    }
    return false;
}

function setRecallDisplay(interval, reason) {
    const titleEl = document.getElementById('recallRecommendationTitle');
    const reasonEl = document.getElementById('recallRecommendationReason');
    const badgeEl = document.getElementById('headerRecallBadgeText');
    const headerReasonEl = document.getElementById('headerRecallReason');
    if (titleEl) titleEl.innerText = interval;
    if (reasonEl) reasonEl.innerText = reason;
    if (badgeEl) badgeEl.innerText = interval;
    if (headerReasonEl) headerReasonEl.innerText = reason;
    if (typeof renderPatientChartSummary === 'function') renderPatientChartSummary();
}

function computedRecallInterval() {
    if (!isSection1RiskComplete()) return '';
    const title = document.getElementById('recallRecommendationTitle')?.innerText
        .replace('Recommended Repeat Skin Check: ', '')
        .trim() || '';
    if (!title || /pending/i.test(title)) return '';
    return title;
}

function computedRecallReason() {
    if (!computedRecallInterval()) return '';
    return document.getElementById('recallRecommendationReason')?.innerText.trim() || '';
}

function recalculateRecall() {
    if (!isSection1RiskComplete()) {
        setRecallDisplay(
            'Pending Risk Screening',
            'Complete the skin-cancer history category to calculate the interval.'
        );
        updateOutput();
        return;
    }

    let interval = "12 Months";
    let reason = "Standard annual recall for low-risk Australian adults.";

    const groupCancYes = groupStates['canc'] === 'YES';
    const groupHeaYes = groupStates['hea'] === 'YES';

    const hasMelanoma = groupCancYes && document.getElementById('hxPersonalMelanoma')?.checked;
    const melanomaStage = document.getElementById('melanomaStage')?.value || '';
    const melanomaTime = document.getElementById('melanomaTime')?.value || '';
    const melanomaYoung = groupCancYes && document.getElementById('melanomaYoungAge')?.checked;

    const hasNMSC = groupCancYes && document.getElementById('hxPersonalNMSC')?.checked;
    const hasFamilyMel = groupCancYes && document.getElementById('hxFamilyMelanoma')?.checked;
    const hasHighMoles = groupCancYes && document.getElementById('hxHighMoleCount')?.checked;
    const isImmuno = groupHeaYes && document.getElementById('heaImmuno')?.checked;

    if (hasMelanoma) {
        if (melanomaStage.includes('Multiple') || melanomaTime.includes('Less than 2 years')) {
            interval = "3 Months";
            reason = "Very high risk: Personal history of melanoma diagnosed <2 yrs ago or multiple primary melanomas.";
        } else if (melanomaTime.includes('2 to 5 years') || melanomaYoung || melanomaStage.includes('Thick')) {
            interval = "3 - 6 Months";
            reason = "High risk: Personal history of melanoma (2-5 yrs ago, thick/ulcerated, or young age <50).";
        } else {
            interval = "6 - 12 Months";
            reason = "Tapered high risk: Personal history of melanoma >5 yrs ago (disease free).";
        }
    } else if (hasNMSC || hasFamilyMel || hasHighMoles || isImmuno) {
        interval = "6 Months";
        reason = "Increased risk: Personal history of NMSC (BCC/SCC), family melanoma, dysplastic nevi, or immunosuppression.";
    }

    setRecallDisplay(interval, reason);
    updateOutput();
}

function triggerAddLesion() {
    if (!requireCurrentPatient('Select a patient before adding a lesion.')) return;
    if (typeof visitClinicalUnlocked === 'function' ? !visitClinicalUnlocked() : !isBedSanitised) {
        pendingWorkspaceTab = 'skin-check';
        if (typeof pulseSanitiseControl === 'function') pulseSanitiseControl();
        if (typeof openConsultTypeModal === 'function') openConsultTypeModal();
        showToast('Choose consult type to unlock Lesions.');
        return;
    }
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient()
        && typeof openLesionInInspector === 'function') {
        openLesionInInspector('');
        return;
    }
    openLesionModal();
}

function openLesionModal(lesionId = null) {
    if (typeof hasCurrentPatient === 'function' && hasCurrentPatient()
        && typeof chartLesionInspectorVisible === 'function'
        && typeof openLesionInInspector === 'function') {
        const inspectorReady = chartLesionInspectorVisible()
            || (typeof activeWorkspaceTab !== 'undefined'
                && (activeWorkspaceTab === 'management' || activeWorkspaceTab === 'skin-check' || activeWorkspaceTab === 'excision-generator' || activeWorkspaceTab === 'consent' || activeWorkspaceTab === 'history'));
        if (inspectorReady) {
            openLesionInInspector(lesionId || '');
            return;
        }
    }
    const modal = document.getElementById('lesionModal');
    if (!modal) return;

    document.getElementById('editLesionId').value = lesionId || '';
    
    if (lesionId) {
        const item = (typeof chartLesions === 'function' ? chartLesions() : lesions).find(l => String(l.id) === String(lesionId));
        if (item) {
            document.getElementById('lesionModalTitle').innerText = "Edit Skin Lesion Record";
            document.getElementById('lesionLocation').value = item.location;
            applyExamImpressionValue(item.impression);
            document.getElementById('lesionMacroscopic').value = item.macroscopic;
            document.getElementById('lesionDermoscopy').value = item.dermoscopy;
            if (typeof mountDermoscopyEditor === 'function') mountDermoscopyEditor('lesionDermoscopyEditor', 'lesionDermoscopy', item.dermoscopy);
            const planEl = document.getElementById('lesionPlan');
            planEl.value = examPlanSelectValue(item) || item.plan;
            if ((isPunchShaveBiopsyPlan(item.plan) || isCuretteDiathermyPlan(item.plan)) && planEl.value !== examPlanSelectValue(item)) {
                planEl.value = examPlanSelectValue(item);
            }
            if (isTopicalPlan(item.plan) && planEl.value !== item.plan) {
                planEl.value = 'Topical / Field Treatment';
            }
            if (typeof lesionOpensAsOtherPlan === 'function' && lesionOpensAsOtherPlan(item)) {
                planEl.value = typeof OTHER_CLINICAL_PLAN === 'string' ? OTHER_CLINICAL_PLAN : 'Other';
            } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(item.plan)) {
                planEl.value = typeof DECLINE_TREATMENT_PLAN === 'string' ? DECLINE_TREATMENT_PLAN : 'Declines treatment';
            }
            if (isConfirmedHistologyExcisionPlan(item.plan)) {
                planEl.value = FORMAL_EXCISION_PLAN;
            }
            fillPriorHistologyForm(item);
            setPriorHistologyFormEnabled(lesionUsesCopiedPriorHistology(item));

            const biopsyRadios = document.getElementsByName('biopsyType');
            biopsyRadios.forEach(r => {
                if (r.value === item.biopsyType) r.checked = true;
            });
            const marginEl = document.getElementById('excisionMargin');
            const reconEl = document.getElementById('excisionReconstruction');
            if (marginEl) {
                if (typeof setMmInputValue === 'function') setMmInputValue(marginEl, item.excisionMarginMm || item.excisionMargin);
                else marginEl.value = item.excisionMargin || '';
            }
            if (reconEl) reconEl.value = normalizeExcisionClosure(item);
            const graftEl = document.getElementById('consultExcisionGraftType');
            if (graftEl) graftEl.value = item.graftType || item.billingGraftType || 'Full-Thickness Skin Graft (FTSG)';
            const examLen = document.getElementById('examLesionLength');
            const examWid = document.getElementById('examLesionWidth');
            const examMar = document.getElementById('examLesionMargin');
            const examPunch = document.getElementById('examPunchSize');
            if (examLen) examLen.value = typeof parseMarginMm === 'function' ? (parseMarginMm(item.length) || item.length || '') : (item.length || '');
            if (examWid) examWid.value = typeof parseMarginMm === 'function' ? (parseMarginMm(item.width) || item.width || '') : (item.width || '');
            if (examMar) {
                if (typeof setMmInputValue === 'function') setMmInputValue(examMar, item.margin);
                else examMar.value = item.margin || '';
            }
            if (examPunch) examPunch.value = typeof parseMarginMm === 'function' ? (parseMarginMm(item.punchSize) || item.punchSize || '') : (item.punchSize || '');
            populateTopicalForm(item);
            const monitorEl = document.getElementById('monitorFollowUp');
            if (monitorEl) monitorEl.value = item.monitorFollowUp || 'none';
            if (typeof mountDeclinePlanFields === 'function') mountDeclinePlanFields('planDeclineFields', '', item);
            const otherSaved = typeof otherFieldsFromLesion === 'function' ? otherFieldsFromLesion(item) : { note: item.otherPlanNote || '', follow: item.otherFollowUp || 'none' };
            const otherNoteEl = document.getElementById('otherPlanNote');
            if (otherNoteEl) otherNoteEl.value = otherSaved.note || '';
            const otherFollowEl = document.getElementById('otherFollowUp');
            if (otherFollowEl) otherFollowEl.value = otherSaved.follow || 'none';
        }
    } else {
        document.getElementById('lesionModalTitle').innerText = "Document Skin Lesion";
        document.getElementById('lesionLocation').value = '';
        document.getElementById('lesionMacroscopic').value = '';
        document.getElementById('lesionDermoscopy').value = '';
        if (typeof mountDermoscopyEditor === 'function') mountDermoscopyEditor('lesionDermoscopyEditor', 'lesionDermoscopy', '');
        applyExamImpressionValue('');
        document.getElementById('lesionPlan').value = 'Awaiting Assessment';
        const examLen = document.getElementById('examLesionLength');
        const examWid = document.getElementById('examLesionWidth');
        const examMar = document.getElementById('examLesionMargin');
        const examPunch = document.getElementById('examPunchSize');
        if (examLen) examLen.value = '';
        if (examWid) examWid.value = '';
        if (examMar) examMar.value = '';
        if (examPunch) examPunch.value = '';
        const marginEl = document.getElementById('excisionMargin');
        const reconEl = document.getElementById('excisionReconstruction');
        if (marginEl) marginEl.value = '';
        if (reconEl) reconEl.value = 'Ellipse';
        const graftEl = document.getElementById('consultExcisionGraftType');
        if (graftEl) graftEl.value = 'Full-Thickness Skin Graft (FTSG)';

        resetTopicalForm();
        clearPriorHistologyForm();
        setPriorHistologyFormEnabled(false);
        const monitorEl = document.getElementById('monitorFollowUp');
        if (monitorEl) monitorEl.value = 'none';
        if (typeof mountDeclinePlanFields === 'function') mountDeclinePlanFields('planDeclineFields', '', emptyDeclineFields());
        const otherNoteEl = document.getElementById('otherPlanNote');
        if (otherNoteEl) otherNoteEl.value = '';
        const otherFollowEl = document.getElementById('otherFollowUp');
        if (otherFollowEl) otherFollowEl.value = 'none';
    }

    handlePlanChange();
    syncPriorHistologyFieldsUi();
    if (typeof updateConsultExcisionClosureUI === 'function') updateConsultExcisionClosureUI();
    if (typeof refreshLocationZoneField === 'function') refreshLocationZoneField('lesionLocation');
    modal.classList.remove('hidden');
}

function closeLesionModal() {
    const modal = document.getElementById('lesionModal');
    if (modal) modal.classList.add('hidden');
}

function populateExamDiagnosisSelect() {
    if (typeof initDiagnosisTypeaheads === 'function') initDiagnosisTypeaheads();
}

function handleExamDiagnosisChange() {
    if (typeof isCryoRelevant === 'function' && isCryoRelevant()) {
        const panel = document.getElementById('cryoPlanPanel');
        if (panel && panel.dataset.modified !== '1' && typeof applyCryoRecommendationFromImpression === 'function') {
            applyCryoRecommendationFromImpression({ force: true });
        }
    }
}

function applyExamImpressionValue(raw) {
    const t = String(raw || '').trim();
    const next = (!t || /^pending assessment$/i.test(t)) ? '' : t;
    if (typeof setDiagnosisTypeahead === 'function') {
        setDiagnosisTypeahead('lesionImpression', next);
        return;
    }
    const el = document.getElementById('lesionImpression');
    if (el) el.value = next;
}

function readExamImpression() {
    if (typeof readDiagnosisTypeahead === 'function') return readDiagnosisTypeahead('lesionImpression');
    return document.getElementById('lesionImpression')?.value.trim() || '';
}

function selectedExamBiopsyType() {
    const plan = document.getElementById('lesionPlan')?.value || '';
    const fromPlan = biopsyTypeForPlan(plan);
    if (fromPlan) return fromPlan;
    let biopsyType = '';
    document.getElementsByName('biopsyType').forEach((r) => { if (r.checked) biopsyType = r.value; });
    return biopsyType;
}

function handleBiopsyTypeChange() {
    const plan = document.getElementById('lesionPlan')?.value || '';
    const biopsyType = selectedExamBiopsyType();
    const isPunch = isPunchBiopsyPlan(plan) || (/punch/i.test(biopsyType) && !isDeepSaucerisationPlan(plan) && !isShaveBiopsyPlan(plan));
    const isCurette = isCuretteDiathermyPlan(plan);
    document.getElementById('examShaveMeasureFields')?.classList.toggle('hidden', isPunch);
    document.getElementById('examPunchMeasureFields')?.classList.toggle('hidden', !isPunch);
    document.getElementById('examShaveSafetyPrompt')?.classList.toggle('hidden', isPunch || isCurette);
    document.getElementById('examCuretteSafetyPrompt')?.classList.toggle('hidden', !isCurette);
}

function handlePlanChange() {
    const plan = document.getElementById('lesionPlan').value;
    const bFields = document.getElementById('planBiopsyFields');
    const eFields = document.getElementById('planExcisionFields');
    const tFields = document.getElementById('planTopicalFields');
    const dFields = document.getElementById('planDeclineFields');
    const oFields = document.getElementById('planOtherFields');
    const mFields = document.getElementById('planMonitorFields');

    if (bFields) bFields.classList.add('hidden');
    if (eFields) eFields.classList.add('hidden');
    if (tFields) tFields.classList.add('hidden');
    if (dFields) dFields.classList.add('hidden');
    if (oFields) oFields.classList.add('hidden');
    if (mFields) mFields.classList.add('hidden');

    if (typeof isMonitorLesionPlan === 'function' ? isMonitorLesionPlan(plan) : /Monitor/i.test(plan)) {
        if (mFields) mFields.classList.remove('hidden');
    } else if (isPunchShaveBiopsyPlan(plan) || isCuretteDiathermyPlan(plan)) {
        if (bFields) bFields.classList.remove('hidden');
        handleBiopsyTypeChange();
    } else if (isExcisionBookingPlan(plan)) {
        if (eFields) eFields.classList.remove('hidden');
        if (typeof updateConsultExcisionClosureUI === 'function') updateConsultExcisionClosureUI();
    } else if (isTopicalPlan(plan)) {
        if (tFields) tFields.classList.remove('hidden');
        updateTopicalFieldVisibility();
    } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan)) {
        if (dFields) {
            if (!dFields.innerHTML && typeof mountDeclinePlanFields === 'function') {
                mountDeclinePlanFields('planDeclineFields', '', emptyDeclineFields());
            }
            dFields.classList.remove('hidden');
        }
        if (typeof syncDeclinePlanUi === 'function') syncDeclinePlanUi('');
    } else if (typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan)) {
        if (oFields) oFields.classList.remove('hidden');
    }
    syncPriorHistologyFieldsUi();
}

function updateConsultExcisionClosureUI() {
    const closure = document.getElementById('excisionReconstruction')?.value || '';
    const wrap = document.getElementById('consultExcisionGraftWrap');
    if (wrap) wrap.classList.toggle('hidden', !closureNeedsGraftType(closure));
}

function saveLesion() {
    if (!requireCurrentPatient('Select a patient so this lesion is saved to their chart.')) return;
    const loc = document.getElementById('lesionLocation').value.trim();
    const locZone = typeof requireMatchedLocation === 'function' ? requireMatchedLocation(loc) : (loc ? { region: '' } : null);
    if (!locZone) return;

    const editId = document.getElementById('editLesionId').value;
    const plan = document.getElementById('lesionPlan').value;
    let impression = readExamImpression();
    const existingLesion = editId
        ? ((lesions || []).find((item) => String(item.id) === String(editId))
            || (typeof chartLesions === 'function' ? chartLesions() : []).find((item) => String(item.id) === String(editId))
            || (typeof managedLesions !== 'undefined' ? managedLesions.find((item) => String(item.id) === String(editId)) : null))
        : null;
    const copiedPrior = copiedPriorHistologyForSave(
        priorHistologyFormEnabled(),
        collectCopiedPriorHistology(),
        { keepInherited: !!existingLesion?.priorLesionId }
    );
    if (copiedPrior && priorHistologyFormEnabled()) {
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
    const macroscopic = document.getElementById('lesionMacroscopic').value.trim() || 'Unspecified';
    const dermoscopy = (typeof collectDermoscopyText === 'function'
        ? collectDermoscopyText('lesionDermoscopy')
        : document.getElementById('lesionDermoscopy').value.trim()) || 'Unspecified';

    let biopsyType = '';
    let excisionMargin = '';
    let excisionReconstruction = '';
    let excisionClosureType = '';
    let graftType = '';
    let topicalFields = emptyTopicalFields();
    let declineFields = typeof emptyDeclineFields === 'function' ? emptyDeclineFields() : {};
    let lesionOtherNote = '';
    let lesionOtherFollow = 'none';
    let length = '';
    let width = '';
    let margin = '';
    let punchSize = '';

    if (isPunchShaveBiopsyPlan(plan) || isCuretteDiathermyPlan(plan)) {
        biopsyType = biopsyTypeForPlan(plan, existingLesion) || selectedExamBiopsyType();
        if (isPunchBiopsyPlan(plan) || (/punch/i.test(biopsyType) && !isShaveBiopsyPlan(plan) && !isDeepSaucerisationPlan(plan))) {
            punchSize = document.getElementById('examPunchSize')?.value.trim() || '';
        } else {
            length = typeof parseMarginMm === 'function'
                ? (parseMarginMm(document.getElementById('examLesionLength')?.value) || document.getElementById('examLesionLength')?.value.trim() || '')
                : (document.getElementById('examLesionLength')?.value.trim() || '');
            width = typeof parseMarginMm === 'function'
                ? (parseMarginMm(document.getElementById('examLesionWidth')?.value) || document.getElementById('examLesionWidth')?.value.trim() || '')
                : (document.getElementById('examLesionWidth')?.value.trim() || '');
            margin = typeof readMmInputValue === 'function'
                ? readMmInputValue('examLesionMargin')
                : (document.getElementById('examLesionMargin')?.value.trim() || '');
        }

        const consentLesion = existingLesion
            || (editId && typeof managedLesions !== 'undefined'
                ? managedLesions.find((item) => String(item.id) === String(editId))
                : null);
        if (shouldPromptVerbalConsent(consentLesion, biopsyType)) {
            openShaveConsentModal(biopsyType);
            return;
        }
    } else if (isExcisionBookingPlan(plan)) {
        const excisionMarginNum = typeof readMmInputValue === 'function'
            ? readMmInputValue('excisionMargin')
            : (document.getElementById('excisionMargin')?.value.trim() || '');
        const excisionMeta = typeof plannedMarginFieldsFromNumber === 'function'
            ? plannedMarginFieldsFromNumber(excisionMarginNum, typeof suggestionMetaIfMatches === 'function' ? suggestionMetaIfMatches('excisionMargin') : null)
            : { excisionMargin: excisionMarginNum, excisionMarginMm: excisionMarginNum };
        excisionMargin = excisionMeta.excisionMargin;
        excisionClosureType = document.getElementById('excisionReconstruction')?.value || 'Ellipse';
        excisionReconstruction = closureToReconstruction(excisionClosureType);
        graftType = document.getElementById('consultExcisionGraftType')?.value || '';
        if (typeof closureNeedsGraftType === 'function' && !closureNeedsGraftType(excisionClosureType)) {
            graftType = '';
        }
    } else if (isTopicalPlan(plan)) {
        topicalFields = readTopicalFieldsFromForm();
        if (topicalFields.topicalDiscussed.length === 0) {
            showToast('Select at least one treatment that was discussed.');
            return;
        }
        if (!topicalFields.topicalDecision) {
            showToast('Record the patient decision, or mark treatment as declined.');
            return;
        }
        if (topicalFields.topicalDecision === 'pdt' && !(topicalFields.pdtRegions || []).length) {
            showToast('Select at least one PDT body area so the stored fee can be quoted.');
            return;
        }
        if (topicalFields.topicalDecision === 'cryotherapy' && !(Number(topicalFields.cryoFreezeSeconds) > 0)) {
            showToast('Choose a cryotherapy protocol (or enter freeze time) before saving.');
            return;
        }
    } else if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan)) {
        declineFields = typeof readDeclineFieldsFromForm === 'function'
            ? readDeclineFieldsFromForm('')
            : declineFields;
        const declineError = typeof validateDeclineFields === 'function' ? validateDeclineFields(declineFields) : '';
        if (declineError) {
            showToast(declineError);
            return;
        }
    } else if (typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan)) {
        lesionOtherNote = typeof readOtherPlanNote === 'function' ? readOtherPlanNote('') : '';
        lesionOtherFollow = typeof readOtherFollowUp === 'function' ? readOtherFollowUp('') : 'none';
        const otherError = typeof otherPlanNoteError === 'function' ? otherPlanNoteError(lesionOtherNote) : '';
        if (otherError) {
            showToast(otherError);
            return;
        }
    }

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
        billingReconstruction: isExcisionBookingPlan(plan)
            ? inferBillingReconstruction({ excisionReconstruction, excisionClosureType })
            : '',
        ...topicalFields,
        ...declineFields,
        ...(copiedPrior || {}),
        ...(patientSnap || {}),
        ...(typeof locationZoneFields === 'function' ? locationZoneFields(loc) : {})
    };
    if (typeof applyInferredBillingLesionType === 'function') {
        applyInferredBillingLesionType(lesionRecord);
    } else if (typeof inferBillingLesionType === 'function') {
        lesionRecord.billingLesionType = inferBillingLesionType(lesionRecord);
    }

    const suggestMeta = typeof suggestionMetaIfMatches === 'function'
        ? (suggestionMetaIfMatches('excisionMargin') || suggestionMetaIfMatches('examLesionMargin'))
        : null;
    if (suggestMeta) {
        lesionRecord.suggestedMarginMm = suggestMeta.suggestedMm || suggestMeta.mm || '';
        lesionRecord.marginSuggestionReason = suggestMeta.reason || '';
    }

    if ((typeof isVerbalConsentBiopsyType === 'function' ? isVerbalConsentBiopsyType(biopsyType) : /shave|punch|saucer|curette/i.test(biopsyType))
        && pendingShaveConsentAction === 'verbal') {
        const existingConsent = editId && typeof lesionConsentStatus === 'function'
            ? lesionConsentStatus((lesions || []).find((item) => String(item.id) === String(editId))
                || (typeof chartLesions === 'function' ? chartLesions() : []).find((item) => String(item.id) === String(editId)))
            : '';
        if (existingConsent !== 'written') {
            lesionRecord.consentStatus = 'verbal';
            lesionRecord.consentedAt = new Date().toISOString();
        }
        shaveConsentVerified = true;
    }
    pendingShaveConsentAction = '';

    if (isPunchShaveBiopsyPlan(plan) || isCuretteDiathermyPlan(plan)) {
        lesionRecord.type = lesionTypeForPlan(plan, lesionRecord) || (biopsyType.includes('Punch') ? 'punch' : 'shave');
        lesionRecord.managementStatus = 'planned_procedure';
    } else if (isExcisionBookingPlan(plan)) {
        lesionRecord.type = 'excision';
        lesionRecord.managementStatus = 'planned_procedure';
    } else if (isTopicalPlan(plan)) {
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
        lesionRecord.monitorFollowUp = document.getElementById('monitorFollowUp')?.value || 'none';
        if (typeof deriveLesionStatusFromPlan === 'function') {
            lesionRecord.managementStatus = deriveLesionStatusFromPlan(lesionRecord);
        }
    } else {
        lesionRecord.type = 'none';
    }
    const nextCurrentPlan = currentPlanAfterCopiedPrior(
        plan,
        copiedPriorHistologyHasData(copiedPrior),
        existingLesion?.currentPlan || lesionRecord.currentPlan
    );
    if (nextCurrentPlan !== undefined
        && !(typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(plan))
        && !(typeof isOtherClinicalPlan === 'function' && isOtherClinicalPlan(plan))) {
        lesionRecord.currentPlan = nextCurrentPlan;
    }

    return commitLesionRecordToSession(editId, lesionRecord, {
        button: document.getElementById('btnSaveLesion'),
        closeModal: true
    });
}

function commitLesionRecordToSession(editId, lesionRecord, options) {
    options = options || {};
    if (editId) {
        const idx = lesions.findIndex(l => String(l.id) === String(editId));
        if (idx !== -1) {
            lesions[idx] = { ...lesions[idx], ...lesionRecord, id: lesions[idx].id };
        } else {
            const prior = (typeof chartLesions === 'function' ? chartLesions() : []).find(l => String(l.id) === String(editId)) || {};
            lesions.push({ ...prior, ...lesionRecord, id: editId });
        }
    } else {
        lesions.push({
            id: newLesionId(),
            ...lesionRecord
        });
        if (typeof assignFreshSpotIdentity === 'function') {
            const chart = typeof currentManagedChart === 'function' ? currentManagedChart() : null;
            const pool = (typeof managedLesions !== 'undefined' ? managedLesions : []).concat(lesions);
            assignFreshSpotIdentity(lesions[lesions.length - 1], chart, pool);
        }
    }

    const saved = lesions.find(l => editId ? String(l.id) === String(editId) : l.id === lesions[lesions.length - 1].id);
    const finish = async () => {
        if (saved && typeof persistSessionLesionToVault === 'function') {
            try {
                await persistSessionLesionToVault(saved);
            } catch (err) {
                showToast(err.message || 'Lesion saved in this session, but the encrypted file was not written.');
            }
        }
        if (saved && typeof offerLesionToProcedureSession === 'function') {
            offerLesionToProcedureSession(saved);
        }
        if (saved?.id) selectedChartLesionId = String(saved.id);
        if (typeof renderManagedLesions === 'function') renderManagedLesions();
        if (options.closeModal !== false) closeLesionModal();
        renderLesionsTable();
        if (typeof renderChartSidebar === 'function') renderChartSidebar();
        if (options.forceInspector && typeof renderChartLesionInspector === 'function') {
            renderChartLesionInspector({ force: true });
        } else if (typeof syncChartLesionWorkspace === 'function') {
            syncChartLesionWorkspace();
        }
        updateOutput();
        if (options.forceInspector) showToast('Examination saved.');
    };
    if (typeof runBusyAction === 'function') {
        return runBusyAction('Saving lesion…', finish, {
            button: options.button || document.getElementById('btnSaveLesion'),
            buttonText: 'Saving…'
        });
    }
    return finish();
}

function deleteLesion(id) {
    lesions = lesions.filter(l => String(l.id) !== String(id));
    if (typeof deleteManagedLesionFile === 'function') {
        deleteManagedLesionFile(id).catch(() => {});
        managedLesions = managedLesions.filter(l => String(l.id) !== String(id));
        if (typeof renderManagedLesions === 'function') renderManagedLesions();
    }
    renderLesionsTable();
    updateOutput();
    if (typeof selectedChartLesionId !== 'undefined' && String(selectedChartLesionId) === String(id)) {
        selectedChartLesionId = '';
    }
    if (typeof renderChartSidebar === 'function') renderChartSidebar();
    if (typeof syncChartLesionWorkspace === 'function') syncChartLesionWorkspace();
}

function renderLesionsTable() {
    const tbody = document.getElementById('lesionsTableBody');
    if (!tbody) return;
    const rows = typeof clinicalChartLesions === 'function'
        ? clinicalChartLesions()
        : (typeof chartLesions === 'function' ? chartLesions() : lesions);

    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-400 italic">No lesions on this chart yet. Click "+ Add Lesion" to record a spot.</td></tr>`;
        return;
    }

    tbody.innerHTML = rows.map((l, idx) => {
        const status = typeof lesionStatusLabel === 'function' ? lesionStatusLabel(l) : (l.plan || '');
        const today = typeof isVisitLesion === 'function' && isVisitLesion(l.id);
        return `
        <tr class="hover:bg-slate-50 transition-colors">
            <td class="p-3 font-bold text-slate-500">${idx + 1}</td>
            <td class="p-3 font-semibold text-slate-800">${escapeHtml(l.location || '')}${today ? ' <span class="text-[10px] font-bold text-emerald-700">Today</span>' : ''}</td>
            <td class="p-3 text-slate-700">${escapeHtml(typeof formatDiagnosisDisplay === 'function' ? formatDiagnosisDisplay(l.impression) : (l.impression || ''))}</td>
            <td class="p-3"><span class="text-[11px] font-semibold text-blue-800">${escapeHtml(status)}</span>${l.currentPlan ? `<div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(l.currentPlan)}</div>` : ''}${typeof lastUnsuccessfulCall === 'function' && lastUnsuccessfulCall(l) ? `<span class="lesion-call-badge">${escapeHtml(formatCallBadge(lastUnsuccessfulCall(l)))}</span>` : ''}</td>
            <td class="p-3">
                        <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${((l.plan || '').includes('Biopsy') || /saucer|curette/i.test(l.plan || '')) ? 'bg-blue-100 text-blue-800' : ((l.plan || '').includes('Excision') || isConfirmedHistologyExcisionPlan(l.plan)) ? 'bg-purple-100 text-purple-800' : (typeof isReferLesionPlan === 'function' && isReferLesionPlan(l.plan)) ? 'bg-indigo-100 text-indigo-800' : isTopicalPlan(l.plan) ? 'bg-teal-100 text-teal-800' : (typeof lesionOpensAsOtherPlan === 'function' && lesionOpensAsOtherPlan(l)) ? 'bg-slate-100 text-slate-800 border border-slate-300' : (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(l.plan)) ? 'bg-amber-100 text-amber-950 border border-amber-300' : (l.plan || '').includes('Awaiting') ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-slate-100 text-slate-700'}">
                            ${escapeHtml(formatExamPlanBadge(l))}
                        </span>
            </td>
            <td class="p-3 text-right space-x-2">
                <button onclick="openLesionModal('${String(l.id).replace(/'/g, '')}')" class="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer">Edit</button>
                <button onclick="deleteLesion('${String(l.id).replace(/'/g, '')}')" class="text-red-500 hover:text-red-700 font-semibold cursor-pointer">Delete</button>
            </td>
        </tr>`;
    }).join('');
}

function openShaveConsentModal(biopsyType) {
    const modal = document.getElementById('shaveConsentModal');
    if (!modal) return;
    const kind = typeof consentKindFromBiopsyType === 'function'
        ? consentKindFromBiopsyType(biopsyType)
        : (/curette/i.test(String(biopsyType || '')) ? 'curette'
            : (/saucer/i.test(String(biopsyType || '')) ? 'saucerisation'
                : (/punch/i.test(String(biopsyType || '')) && !/shave/i.test(String(biopsyType || '')) ? 'punch' : 'shave')));
    const title = modal.querySelector('h3');
    const kicker = modal.querySelector('p.text-xs');
    const skip = document.getElementById('btnSkipShaveVerbalConsent');
    const risks = document.getElementById('shaveConsentRiskList');
    const label = typeof consentProcedureKindLabel === 'function'
        ? consentProcedureKindLabel(kind)
        : (kind === 'punch' ? 'Punch biopsy' : (kind === 'saucerisation' ? 'Deep saucerisation' : (kind === 'curette' ? 'Curette / diathermy' : 'Shave biopsy')));
    if (title) title.textContent = 'Verbal Consent Checklist';
    if (kicker) {
        kicker.textContent = kind === 'punch'
            ? 'Punch biopsy — verbal consent (not the written consent form)'
            : (label + ' consent');
    }
    if (risks && typeof consentRisksForProcedureKind === 'function') {
        risks.innerHTML = consentRisksForProcedureKind(kind).map((risk) => `<li>${typeof escapeHtml === 'function' ? escapeHtml(risk) : risk}</li>`).join('');
    }
    if (skip) skip.classList.toggle('hidden', kind === 'punch');
    modal.classList.remove('hidden');
}

function closeShaveConsentModal() {
    const modal = document.getElementById('shaveConsentModal');
    if (modal) modal.classList.add('hidden');
}

function resumePendingLesionSave() {
    if (pendingLesionSaveSource === 'inspector' && typeof saveInspectorLesionDocumentation === 'function') {
        return saveInspectorLesionDocumentation();
    }
    return saveLesion();
}

function stampVerbalConsentOnOpenLesion() {
    const editId = (pendingLesionSaveSource === 'inspector'
        ? document.getElementById('inspEditLesionId')?.value
        : document.getElementById('editLesionId')?.value) || '';
    if (!editId) return;
    const stamp = { consentStatus: 'verbal', consentedAt: new Date().toISOString() };
    const apply = (arr) => {
        if (!Array.isArray(arr)) return;
        const idx = arr.findIndex((item) => String(item.id) === String(editId));
        if (idx === -1) return;
        if (String(arr[idx].consentStatus || '').toLowerCase() === 'written') return;
        arr[idx] = { ...arr[idx], ...stamp };
    };
    if (typeof lesions !== 'undefined') apply(lesions);
    if (typeof managedLesions !== 'undefined') apply(managedLesions);
}

function confirmShaveConsent() {
    pendingShaveConsentAction = 'verbal';
    shaveConsentVerified = true;
    stampVerbalConsentOnOpenLesion();
    closeShaveConsentModal();
    resumePendingLesionSave();
}

function skipShaveVerbalConsent() {
    pendingShaveConsentAction = 'skip';
    closeShaveConsentModal();
    resumePendingLesionSave();
}

function cancelShaveConsent() {
    pendingShaveConsentAction = '';
    pendingLesionSaveSource = '';
    closeShaveConsentModal();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PUNCH_SHAVE_BIOPSY_PLAN,
        PUNCH_BIOPSY_PLAN,
        SHAVE_BIOPSY_PLAN,
        DEEP_SAUCERISATION_PLAN,
        CURETTE_DIATHERMY_PLAN,
        FORMAL_EXCISION_PLAN,
        CONFIRMED_HISTOLOGY_EXCISION_PLAN,
        EXCISION_AFTER_PRIOR_HISTOLOGY_PLAN,
        isPunchShaveBiopsyPlan,
        isPunchBiopsyPlan,
        isShaveBiopsyPlan,
        isDeepSaucerisationPlan,
        isCuretteDiathermyPlan,
        isLegacyCombinedBiopsyPlan,
        biopsyKindFromLesion,
        biopsyTypeForPlan,
        lesionTypeForPlan,
        examPlanSelectValue,
        lesionAlreadyHasProcedureConsent,
        shouldPromptVerbalConsent,
        isConfirmedHistologyExcisionPlan,
        isExcisionBookingPlan,
        formPlanValue,
        lesionUsesCopiedPriorHistology,
        emptyCopiedPriorHistology,
        copiedPriorHistologyForSave,
        copiedPriorHistologyHasData,
        currentPlanAfterCopiedPrior,
        formatExamPlanBadge
    };
}

