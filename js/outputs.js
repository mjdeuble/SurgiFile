/* EMR note, pathology request, reception message, and action-card status */

function examScopeKind(scopeVal) {
    const s = String(scopeVal || '');
    if (/full body|full skin check/i.test(s)) return 'full';
    if (/regional/i.test(s)) return 'regional';
    if (/spot check/i.test(s)) return 'spot';
    return '';
}

function examPerformedLabel(scopeVal, regionalArea) {
    const raw = String(scopeVal || '');
    const kind = examScopeKind(raw);
    const area = String(regionalArea || '').trim();
    if (kind === 'full') {
        if (/beneath undergarment/i.test(raw)) {
            return 'Full skin check performed (including examination of areas beneath undergarments)';
        }
        if (/undergarment|underwear|covered areas/i.test(raw)) {
            return 'Full skin check performed (undergarments remained in place; covered areas unexamined)';
        }
        return 'Full skin check performed';
    }
    if (kind === 'regional') {
        const fromLabel = raw.match(/Regional skin check\s*\((.+)\)/i);
        const region = area || (fromLabel ? fromLabel[1].trim() : '');
        return region ? 'Regional skin check performed (' + region + ')' : 'Regional skin check performed';
    }
    if (kind === 'spot') return 'Spot check performed of specific patient-flagged lesion(s)';
    return raw ? ('Examination performed: ' + raw) : '';
}

function examConsentedPerformedLabel(scopeVal, regionalArea) {
    const raw = String(scopeVal || '');
    const kind = examScopeKind(raw);
    const area = String(regionalArea || '').trim();
    if (kind === 'full') {
        if (/beneath undergarment/i.test(raw)) {
            return 'Full skin check performed as consented (including examination of areas beneath undergarments)';
        }
        if (/undergarment|underwear|covered areas/i.test(raw)) {
            return 'Full skin check performed as consented (undergarments remained in place; covered areas unexamined)';
        }
        return 'Full skin check performed as consented';
    }
    if (kind === 'regional') {
        const fromLabel = raw.match(/Regional skin check\s*\((.+)\)/i);
        const region = area || (fromLabel ? fromLabel[1].trim() : '');
        return region
            ? 'Regional skin check of ' + region + ' performed as consented'
            : 'Regional skin check performed as consented';
    }
    if (kind === 'spot') return 'Spot check of patient-flagged lesion(s) performed as consented';
    return raw ? ('Examination performed as consented: ' + raw) : '';
}

function resolveExamScopeForNote() {
    let raw = document.querySelector('input[name="scopeConsent"]:checked')?.value || '';
    let regionalArea = document.getElementById('regionalAreaInput')?.value.trim() || '';
    let fitz = document.getElementById('fitzpatrick')?.value || '';
    let lastCheck = document.getElementById('lastSkinCheck')?.value || '';
    if (!raw || !fitz || !lastCheck) {
        const chart = typeof currentManagedChart === 'function' ? currentManagedChart() : null;
        const exam = chart?.exam || {};
        const sameVisit = !exam.visitDate
            || (typeof todayVisitKey === 'function' && exam.visitDate === todayVisitKey());
        if (!fitz) {
            fitz = typeof chartFitzpatrickValue === 'function' ? chartFitzpatrickValue(chart) : (exam.fitzpatrick || '');
        }
        if (sameVisit) {
            if (!raw) raw = exam.scope || '';
            if (!regionalArea) regionalArea = String(exam.regionalArea || '').trim();
            if (!lastCheck) lastCheck = exam.lastSkinCheck || '';
        }
    }
    let consentedLabel = raw;
    if (/regional area/i.test(raw)) {
        consentedLabel = regionalArea ? ('Regional skin check (' + regionalArea + ')') : 'Regional skin check';
    }
    return {
        raw,
        regionalArea,
        fitz,
        lastCheck,
        kind: examScopeKind(raw || consentedLabel),
        consentedLabel,
        performedLabel: examPerformedLabel(raw || consentedLabel, regionalArea),
        consentedPerformedLabel: examConsentedPerformedLabel(raw || consentedLabel, regionalArea)
    };
}

function formatExamFindingsPlainText(scope, lesionCount) {
    const hasExam = !!(scope?.consentedPerformedLabel || scope?.performedLabel || scope?.kind);
    if (!hasExam) return '';
    const n = Number(lesionCount) || 0;
    const findings = n > 0
        ? (n === 1
            ? 'Findings: One lesion identified and documented below. Remainder of examined skin: no further dysplastic or suspicious lesions identified.'
            : 'Findings: ' + n + ' lesions identified and documented below. Remainder of examined skin: no further dysplastic or suspicious lesions identified.')
        : 'Findings: No dysplastic or suspicious lesions requiring biopsy or excision identified today.';
    return '=== EXAMINATION PERFORMED ===\n\n- ' + findings + '\n\n';
}

function generateRegionalClearanceSummary() {
    const scope = typeof resolveExamScopeForNote === 'function' ? resolveExamScopeForNote() : null;
    const scopeVal = scope?.raw || document.querySelector('input[name="scopeConsent"]:checked')?.value || '';
    if (examScopeKind(scopeVal) !== 'full') {
        return "";
    }

    const regions = [
        { name: 'Head & Neck', keywords: ['head', 'scalp', 'face', 'nose', 'cheek', 'ear', 'forehead', 'neck', 'lip', 'chin', 'temple'] },
        { name: 'Anterior Trunk', keywords: ['chest', 'breast', 'abdomen', 'flank', 'groin'] },
        { name: 'Posterior Trunk', keywords: ['back', 'shoulder', 'scapula', 'lumbar', 'gluteal'] },
        { name: 'Upper Limbs', keywords: ['arm', 'elbow', 'forearm', 'wrist', 'hand', 'axilla'] },
        { name: 'Lower Limbs', keywords: ['thigh', 'knee', 'calf', 'ankle', 'foot', 'toe', 'shin'] }
    ];

    let regionalFindings = {};
    regions.forEach(r => { regionalFindings[r.name] = []; });

    const examLesions = typeof visitNoteLesions === 'function'
        ? visitNoteLesions()
        : (typeof lesions !== 'undefined' && Array.isArray(lesions) ? lesions : []);
    examLesions.forEach(l => {
        const locLower = String(l.location || '').toLowerCase();
        let matched = false;
        regions.forEach(r => {
            if (r.keywords.some(k => locLower.includes(k))) {
                regionalFindings[r.name].push(l.location);
                matched = true;
            }
        });
        if (!matched) {
            regionalFindings['Posterior Trunk'].push(l.location);
        }
    });

    let summaryText = `=== REGIONAL ANATOMICAL CLEARANCE SUMMARY ===\n\n`;
    
    regions.forEach(r => {
        const found = regionalFindings[r.name];
        if (found.length === 0) {
            summaryText += `- ${r.name}: Examined in full; no dysplastic or suspicious lesions identified.\n`;
        } else {
            summaryText += `- ${r.name}: Lesion(s) identified at [${found.join(', ')}]. Remainder of region examined; no further suspicious lesions identified.\n`;
        }
    });

    return summaryText + `\n`;
}

/** IEMR management line: punch or shave alone when that technique is chosen. */
function formatLesionPlanIemr(lesion) {
    if (!lesion) return '';
    if (typeof isReferLesionPlan === 'function' && isReferLesionPlan(lesion.plan)) {
        return 'Refer / Specialist';
    }
    if (String(lesion.proposedPlan || '') === 'refer') return 'Refer / Specialist';
    if (typeof isTopicalPlan === 'function' && isTopicalPlan(lesion.plan)) {
        return 'Topical / Field Treatment';
    }
    if (typeof lesionOpensAsOtherPlan === 'function' && lesionOpensAsOtherPlan(lesion)) {
        return typeof formatOtherPlanSummary === 'function' && formatOtherPlanSummary(lesion)
            ? formatOtherPlanSummary(lesion)
            : 'Other';
    }
    if (typeof isDeclineTreatmentPlan === 'function' && isDeclineTreatmentPlan(lesion.plan)) {
        return typeof formatDeclinePlanSummary === 'function' && formatDeclinePlanSummary(lesion)
            ? formatDeclinePlanSummary(lesion)
            : 'Declines treatment';
    }
    const biopsyPlan = typeof isPunchShaveBiopsyPlan === 'function'
        ? isPunchShaveBiopsyPlan(lesion.plan)
        : /Biopsy/i.test(String(lesion.plan || ''));
    if (typeof isCuretteDiathermyPlan === 'function' ? isCuretteDiathermyPlan(lesion.plan) : /curette/i.test(String(lesion.plan || ''))) {
        return 'Curette / Diathermy';
    }
    const linkedReexcision = typeof linkedLesionPlansReexcision === 'function'
        ? linkedLesionPlansReexcision(lesion)
        : !!lesion.priorLesionId;
    if (linkedReexcision) return 'Re-excision';
    const copiedPrior = typeof lesionUsesCopiedPriorHistology === 'function'
        ? lesionUsesCopiedPriorHistology(lesion)
        : (typeof lesionHasCopiedPriorHistology === 'function' && !lesion.priorLesionId && lesionHasCopiedPriorHistology(lesion));
    if (copiedPrior && typeof isExcisionBookingPlan === 'function' && isExcisionBookingPlan(lesion.plan)) {
        return 'Excision after prior histology';
    }
    if (typeof isConfirmedHistologyExcisionPlan === 'function' && isConfirmedHistologyExcisionPlan(lesion.plan)) {
        return 'Excision after prior histology';
    }
    if (biopsyPlan) {
        const type = String(lesion.biopsyType || '').trim();
        if (/punch/i.test(type)) {
            return /excision/i.test(type) && !/biopsy/i.test(type) ? type : 'Punch Biopsy';
        }
        if (/saucer/i.test(type) && !/shave/i.test(type)) return 'Deep Saucerisation';
        if (/shave/i.test(type)) return 'Shave Biopsy';
        if (type) return type;
        if (typeof lesionType === 'function') {
            if (lesionType(lesion) === 'punch') return 'Punch Biopsy';
            if (lesionType(lesion) === 'shave') return 'Shave Biopsy';
        }
        return 'Biopsy';
    }
    return String(lesion.plan || '').trim();
}

function noteIsPhoneOrChartReview() {
    if (typeof isRemoteOrDeskConsult === 'function' && isRemoteOrDeskConsult()) return true;
    return typeof visitConsultType !== 'undefined'
        && (visitConsultType === 'phone' || visitConsultType === 'chart_review');
}

function clinicalNoteWithoutAreaPrep(text) {
    const stripped = String(text || '')
        .replace(/^[ \t]*- Pre-Exam Sanitation:.*(?:\r?\n)?/gm, '')
        .replace(/^[ \t]*- Prep:.*(?:\r?\n)?/gm, '');
    return stripped.replace(/\n{3,}/g, '\n\n').trim();
}

function generateEMRNotePlainText(options) {
    const dateStr = new Date().toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const remote = noteIsPhoneOrChartReview();
    const consultLabel = typeof visitConsultTypeLabel === 'function' ? visitConsultTypeLabel() : '';
    const faceToFace = !remote && (
        (typeof visitConsultType !== 'undefined' && visitConsultType === 'face_to_face')
        || (typeof isBedSanitised !== 'undefined' && isBedSanitised)
        || !consultLabel
    );

    const examScope = typeof resolveExamScopeForNote === 'function' ? resolveExamScopeForNote() : null;
    const scopeVal = examScope?.consentedLabel
        || document.querySelector('input[name="scopeConsent"]:checked')?.value
        || '';
    const fitz = examScope?.fitz || document.getElementById('fitzpatrick')?.value || '';
    const lastCheck = examScope?.lastCheck || document.getElementById('lastSkinCheck')?.value || '';
    const smsLabel = typeof smsNormalResultsConsentLabel === 'function' ? smsNormalResultsConsentLabel() : '';
    const hasScopeBlock = !!(scopeVal || lastCheck || smsLabel || (faceToFace && fitz));

    const title = remote
        ? (consultLabel === 'Phone consult'
            ? `=== PHONE CONSULT CLINICAL NOTE (${dateStr}) ===\n\n`
            : `=== CHART REVIEW CLINICAL NOTE (${dateStr}) ===\n\n`)
        : `=== SKIN EXAMINATION CLINICAL NOTE (${dateStr}) ===\n\n`;
    let txt = title;

    if (!remote && typeof visitConsultType !== 'undefined' && visitConsultType === 'face_to_face' && typeof isBedSanitised !== 'undefined' && isBedSanitised) {
        txt += `- Pre-Exam Sanitation: Couch sanitised, disposable liner fitted, dermatoscope disinfected.\n\n`;
    }

    if (hasScopeBlock) {
        txt += `=== EXAMINATION SCOPE & PATIENT PHENOTYPE ===\n\n`;
        const examLine = !remote
            ? String(examScope?.consentedPerformedLabel || '').trim()
            : '';
        if (examLine) txt += `- Examination: ${examLine}\n`;
        else if (scopeVal) txt += `- Consented Scope: ${scopeVal}\n`;
        if (fitz) txt += `- Skin Phenotype: ${fitz}\n`;
        if (lastCheck) txt += `- Interval Since Last Skin Check: ${lastCheck}\n`;
        if (smsLabel) txt += `- Normal results by text: ${smsLabel}\n`;
        txt += `\n`;
    }

    if (patientConcerns.length > 0) {
        txt += `=== PATIENT REPORTED CONCERNS ===\n\n`;
        patientConcerns.forEach(c => {
            txt += `- ${c}\n`;
        });
        txt += `\n`;
    } else if (!remote && noPatientConcerns) {
        txt += `=== PATIENT REPORTED CONCERNS ===\n\n`;
        txt += `- No patient-reported lesion concerns today.\n\n`;
    }

    if (typeof generateScreeningEmrSection === 'function') {
        txt += generateScreeningEmrSection({
            forceFull: !!(options && (options.forceFull || options.includeFullScreening))
        });
    }

    const noteLesions = typeof visitNoteLesions === 'function'
        ? visitNoteLesions()
        : (typeof lesions !== 'undefined' && Array.isArray(lesions) ? lesions : []);
    const reviewLesions = remote && typeof visitDeskReviewLesions === 'function'
        ? visitDeskReviewLesions()
        : [];

    if (!remote) {
        txt += formatExamFindingsPlainText(examScope, noteLesions.length);
        txt += generateRegionalClearanceSummary();
    }

    if (remote) {
        txt += formatChartReviewLesionsSection(reviewLesions);
    } else if (noteLesions.length > 0) {
        txt += `=== DOCUMENTED SKIN LESIONS & DERMOSCOPY ===\n\n`;
        noteLesions.forEach((l, idx) => {
            txt += `Lesion #${idx + 1}: ${l.location}\n`;
            const episode = typeof formatLesionEpisodePlainText === 'function'
                ? formatLesionEpisodePlainText(l, { indent: '    ', slimProcedureToday: true })
                : '';
            if (episode) {
                txt += episode + '\n';
                const comms = typeof lesionIemrCommsLine === 'function' ? lesionIemrCommsLine(l) : '';
                if (comms) txt += `    ${comms}\n`;
                txt += `\n`;
                return;
            }
            const performedToday = typeof lesionPerformedToday === 'function' && lesionPerformedToday(l);
            const dx = typeof formatDiagnosisIemr === 'function'
                ? formatDiagnosisIemr(l.impression)
                : (l.impression || '');
            if (dx) txt += `    - Prov Dx: ${dx}\n`;
            if (l.macroscopic && !remote) txt += `    - Macroscopic: ${l.macroscopic}\n`;
            if (l.dermoscopy && !remote) txt += `    - Dermoscopic: ${l.dermoscopy}\n`;
            if (performedToday) {
                const pointer = typeof lesionProcedureTodayPointer === 'function'
                    ? lesionProcedureTodayPointer(l)
                    : ('Procedure today: ' + (l.biopsyType || l.plan || 'procedure') + ' — see operative note.');
                txt += `    ${pointer}\n`;
                const comms = typeof lesionIemrCommsLine === 'function' ? lesionIemrCommsLine(l) : '';
                if (comms) txt += `    - ${comms}\n`;
                txt += `\n`;
                return;
            }
            const planLabel = typeof formatLesionPlanIemr === 'function'
                ? formatLesionPlanIemr(l)
                : (isTopicalPlan(l.plan) ? 'Topical / Field Treatment' : (l.plan || ''));
            if (planLabel) txt += `    - Management Plan: ${planLabel}\n`;
            const comms = typeof lesionIemrCommsLine === 'function' ? lesionIemrCommsLine(l) : '';
            if (comms) txt += `    - ${comms}\n`;
            const consent = typeof lesionConsentLabel === 'function' ? lesionConsentLabel(l) : '';
            if (consent) txt += `    - Consent: ${consent}\n`;
            const priorCite = typeof formatPriorHistologyCitation === 'function' ? formatPriorHistologyCitation(l) : '';
            if (priorCite) txt += `    - ${priorCite}\n`;
            else if (typeof formatHistologyAccession === 'function' && formatHistologyAccession(l, 'own')) {
                txt += `    - Lab case: ${formatHistologyAccession(l, 'own')}\n`;
            }
            if (!remote) {
                const punchLike = (typeof lesionType === 'function' && lesionType(l) === 'punch') || !!l.punchSize;
                if (punchLike) {
                    if (l.punchSize) txt += `    - Punch size: ${l.punchSize}mm\n`;
                } else {
                    const sizeBits = [];
                    if (l.length && l.width) sizeBits.push(`${l.length}x${l.width}mm`);
                    else if (l.length) sizeBits.push(`${l.length}mm`);
                    else if (l.width) sizeBits.push(`${l.width}mm`);
                    if (l.margin) sizeBits.push(`margin ${typeof formatMarginCompact === 'function' ? formatMarginCompact(l.margin) : (parseMarginMm ? parseMarginMm(l.margin) + 'mm' : l.margin + 'mm')}`);
                    if (sizeBits.length) txt += `    - Size / margin: ${sizeBits.join(', ')}\n`;
                }
            }
            txt += formatTopicalEmrLines(l);
            if (typeof formatDeclineEmrLines === 'function') txt += formatDeclineEmrLines(l);
            txt += `\n`;
        });
    } else if (!remote && !examScope?.consentedPerformedLabel && !examScope?.performedLabel) {
        txt += `=== DOCUMENTED SKIN LESIONS & DERMOSCOPY ===\n\n`;
        txt += `- No dysplastic or suspicious lesions requiring biopsy or excision identified today.\n\n`;
    }

    const procedureWork = procedureSession.started || procedureSession.completedAt
        || (typeof chartLesions === 'function' ? chartLesions() : []).some((item) => typeof lesionPerformedToday === 'function' && lesionPerformedToday(item));
    if (procedureWork && !visitOperativeNoteText()) {
        const comp = typeof formatProcedureComplications === 'function' ? formatProcedureComplications() : '';
        if (comp) txt += `- Complications: ${comp}\n\n`;
    }

    if (!remote) txt += generateHistologyResultEmrSection();

    const biopsiesCount = typeof sessionBiopsyCount === 'function' ? sessionBiopsyCount() : getBiopsyLesions().length;
    if (biopsiesCount > 0) {
        txt += generateBiopsyFinancialEmrSection(biopsiesCount);
        const verbalShave = shaveConsentVerified
            || (typeof chartLesions === 'function' ? chartLesions() : (lesions || [])).some((item) => (typeof lesionConsentStatus === 'function' ? lesionConsentStatus(item) : '') === 'verbal');
        if (verbalShave) {
            txt += `- Procedure safety checklist verified for the consented biopsy or treatment.\n`;
        }
        txt += `\n`;
    }

    const pdtQuotes = lesions.filter(l => isTopicalPlan(l.plan) && l.topicalDecision === 'pdt');
    if (pdtQuotes.length > 0) {
        txt += `=== RED LIGHT PDT QUOTE & FINANCIAL DISCLOSURE ===\n\n`;
        pdtQuotes.forEach((l, idx) => {
            const regions = typeof normalizePdtRegions === 'function' ? normalizePdtRegions(l) : [];
            const summary = typeof summarizePdtRegions === 'function'
                ? summarizePdtRegions(regions)
                : { names: l.pdtAreaName || 'Body area not specified', total: Number(l.pdtQuotedPrice) || 0 };
            const fee = summary.total > 0
                ? formatPdtMoney(summary.total) + ' OOP'
                : 'Fee not yet set in the clinic PDT price list';
            txt += `- Lesion ${idx + 1} (${l.location}): Red Light PDT to ${summary.names || 'Body area not specified'}. Quoted fee: ${fee}.\n`;
            if (regions.length > 1) {
                regions.forEach((row) => {
                    txt += `  · ${row.area}: ${formatPdtMoney(row.price)} OOP\n`;
                });
            }
        });
        txt += `\n`;
    }

    if (typeof generateAkComparisonEmrSection === 'function') {
        txt += generateAkComparisonEmrSection();
    }

    if (typeof generateAftercareEmrSection === 'function') {
        txt += generateAftercareEmrSection();
    }

    const recallTitle = typeof computedRecallInterval === 'function' ? computedRecallInterval() : '';
    if (recallTitle && !remote) {
        const recallReason = (typeof computedRecallReason === 'function' && computedRecallReason())
            || document.getElementById('recallRecommendationReason')?.innerText
            || 'Standard annual recall.';
        txt += `=== RECOMMENDED RECALL SURVEILLANCE & CLINICAL RATIONALE ===\n\n`;
        txt += `- Recommended Repeat Skin Check Interval: ${recallTitle}\n`;
        txt += `- Clinical Rationale: ${recallReason} (Based on Cancer Council Australia clinical guidelines).\n`;
    }

    return remote ? clinicalNoteWithoutAreaPrep(txt) : txt;
}

function reviewEventIsToday(iso, now) {
    const at = Date.parse(iso);
    if (Number.isNaN(at)) return false;
    if (typeof isSameLocalDay === 'function' && now == null) return isSameLocalDay(iso);
    const ref = now ? new Date(now) : new Date();
    if (Number.isNaN(ref.getTime())) return false;
    const day = new Date(at);
    return day.getFullYear() === ref.getFullYear()
        && day.getMonth() === ref.getMonth()
        && day.getDate() === ref.getDate();
}

function chartReviewTodayNoteEvents(lesion, now) {
    const events = typeof lesionChainNoteEvents === 'function'
        ? lesionChainNoteEvents(lesion)
        : (Array.isArray(lesion?.timeline) ? lesion.timeline : []);
    const seen = new Set();
    const notes = [];
    events.forEach((event) => {
        if (String(event?.type || '') !== 'note') return;
        const text = String(event.note || '').trim();
        if (!text || !reviewEventIsToday(event.at, now)) return;
        if (seen.has(text)) return;
        seen.add(text);
        notes.push(event);
    });
    return notes;
}

function chartReviewTodayNotes(lesion, now) {
    return chartReviewTodayNoteEvents(lesion, now).map((event) => String(event.note || '').trim());
}

function chartReviewAddedNoteLines(events) {
    if (typeof formatLesionAddedNoteLines === 'function') return formatLesionAddedNoteLines(events);
    const lines = [];
    (events || []).forEach((event) => {
        const note = String(event?.note || '').replace(/\s+/g, ' ').trim();
        if (!note) return;
        const when = typeof formatLesionWhen === 'function' ? formatLesionWhen(event.at) : '';
        lines.push(when ? (when + ' — ' + note) : note);
    });
    return lines.length ? ['Notes'].concat(lines) : [];
}

function hasTodayReviewPlanEvent(lesion, now) {
    if (reviewEventIsToday(lesion?.clinicallyFinalisedAt, now) || reviewEventIsToday(lesion?.resultAdvisedAt, now)) {
        return true;
    }
    return (Array.isArray(lesion?.timeline) ? lesion.timeline : []).some((event) => {
        const type = String(event?.type || '');
        if (type !== 'plan' && type !== 'result_advised' && type !== 'histology') return false;
        return reviewEventIsToday(event.at, now);
    });
}

function specificClosurePlanText(lesion) {
    const text = String(lesion?.currentPlan || '').trim();
    if (!text || /^no follow-up\b/i.test(text)) return '';
    if (/episode complete|re-excision booked|further management open|closed without a result|planned procedure cancelled|cleared at topical review|cleared at review/i.test(text)) {
        return text;
    }
    return '';
}

function chartReviewDisposition(lesion) {
    const specific = specificClosurePlanText(lesion);
    if (specific) return specific;
    const resultPlan = String(lesion?.resultPlan || '');
    if (resultPlan === 'no_followup' || String(lesion?.managementStatus || '') === 'no_followup') {
        return 'No further action';
    }
    if (resultPlan === 'further_management' || resultPlan === 'plan_excision') {
        if (typeof formatProposedManagementPlan === 'function' && String(lesion?.proposedPlan || '').trim()) {
            return formatProposedManagementPlan(lesion);
        }
        return 'Needs further management';
    }
    if (String(lesion?.proposedPlan || '').trim() && typeof formatProposedManagementPlan === 'function') {
        return formatProposedManagementPlan(lesion);
    }
    if (typeof formatLesionPlanIemr === 'function') {
        const label = formatLesionPlanIemr(lesion);
        if (label) return label;
    }
    return String(lesion?.currentPlan || lesion?.plan || '').trim();
}

function chartReviewPlanLine(lesion, now) {
    if (hasTodayReviewPlanEvent(lesion, now)) return chartReviewDisposition(lesion);
    return '';
}

function formatChartReviewLesionLines(lesion, now) {
    if (!lesion) return [];
    const lines = [];
    const plan = chartReviewPlanLine(lesion, now);
    if (plan) lines.push('Plan: ' + plan);
    return lines;
}

function formatChartReviewIdentityLines(lesion) {
    if (!lesion) return [];
    const lines = [];
    const push = (label, value) => {
        const text = String(value || '').trim();
        if (text) lines.push(label + ': ' + text);
    };
    const impression = (typeof formatDiagnosisIemr === 'function'
        ? formatDiagnosisIemr(lesion.impression)
        : '') || lesion.impression;
    push('Provisional diagnosis', impression);
    push('Macroscopic', lesion.macroscopic);
    push('Dermoscopic', lesion.dermoscopy);
    const dims = typeof lesionExamDimensions === 'function' ? lesionExamDimensions(lesion) : '';
    push('Dimensions', dims);
    const margin = typeof lesionExamMargin === 'function' ? lesionExamMargin(lesion) : '';
    push('Margin', margin);
    const priorCite = typeof formatPriorHistologyCitation === 'function'
        ? formatPriorHistologyCitation(lesion)
        : '';
    if (priorCite) lines.push(priorCite);
    else {
        push('Prior histology', lesion.priorHistologyDiagnosis);
        push('Prior microscopy', lesion.priorHistologyResult);
    }
    push('Histology', lesion.histologyDiagnosis);
    push('Microscopy', lesion.histologyResult);
    return lines;
}

function formatChartReviewBackgroundBlock(lesion) {
    if (typeof formatLesionEpisodePlainText === 'function') {
        const episode = formatLesionEpisodePlainText(lesion, { backgroundOnly: true, indent: '    ' });
        if (episode) return episode;
    }
    const lines = formatChartReviewIdentityLines(lesion);
    return lines.map((line) => '    - ' + line).join('\n');
}

function reviewNoteLesionHeading(index, lesion) {
    const loc = String(lesion?.location || 'site').trim() || 'site';
    return 'Lesion #' + index + ': ' + loc;
}

function groupLesionsForReviewNote(list) {
    const items = (Array.isArray(list) ? list : []).filter((item) => item && item.id);
    const byId = new Map(items.map((item) => [String(item.id), item]));
    function keyOf(lesion) {
        let current = lesion;
        const seen = new Set();
        while (current && !seen.has(String(current.id))) {
            seen.add(String(current.id));
            const person = String(current.personId || '').trim();
            const spot = Number(current.spotNumber) || 0;
            if (person && spot > 0) return 'spot:' + person + ':' + spot;
            const priorId = String(current.priorLesionId || '').trim();
            if (!priorId || !byId.has(priorId)) break;
            current = byId.get(priorId);
        }
        return 'chain:' + String((current && current.id) || lesion.id);
    }
    const groups = new Map();
    const order = [];
    items.forEach((lesion) => {
        const key = keyOf(lesion);
        if (!groups.has(key)) {
            groups.set(key, []);
            order.push(key);
        }
        groups.get(key).push(lesion);
    });
    return order.map((key) => {
        const members = groups.get(key);
        const ranked = members.slice().sort((a, b) => {
            const episode = (Number(b.episodeNumber) || 0) - (Number(a.episodeNumber) || 0);
            if (episode) return episode;
            const created = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
            if (created) return created;
            return String(b.id).localeCompare(String(a.id));
        });
        return { key, latest: ranked[0], earlier: ranked.slice(1), members };
    });
}

function formatChartReviewLesionBlock(lesion, index, now) {
    return formatChartReviewLesionGroup({ latest: lesion, earlier: [] }, index, now);
}

function formatChartReviewLesionGroup(group, index, now) {
    const latest = group?.latest;
    if (!latest) return '';
    const lines = [];
    const seen = new Set();
    function addLines(lesion) {
        formatChartReviewLesionLines(lesion, now).forEach((line) => {
            if (!line || seen.has(line)) return;
            seen.add(line);
            lines.push(line);
        });
    }
    addLines(latest);
    (group.earlier || []).forEach(addLines);
    const noteEvents = [];
    const noteSeen = new Set();
    function addNotes(lesion) {
        chartReviewTodayNoteEvents(lesion, now).forEach((event) => {
            const key = String(event.note || '').trim();
            if (!key || noteSeen.has(key)) return;
            noteSeen.add(key);
            noteEvents.push(event);
        });
    }
    addNotes(latest);
    (group.earlier || []).forEach(addNotes);
    const noteLines = chartReviewAddedNoteLines(noteEvents);
    if (!lines.length && !noteLines.length) return '';
    const parts = [reviewNoteLesionHeading(index, latest)];
    const background = formatChartReviewBackgroundBlock(latest);
    if (background) parts.push(background);
    lines.forEach((line) => parts.push('    - ' + line));
    noteLines.forEach((line) => parts.push('    ' + line));
    return parts.join('\n');
}

function formatChartReviewLesionsSection(list, now) {
    const groups = groupLesionsForReviewNote(list);
    const rows = groups
        .map((group, idx) => formatChartReviewLesionGroup(group, idx + 1, now))
        .filter(Boolean);
    if (!rows.length) return '';
    return '=== LESIONS REVIEWED TODAY ===\n\n' + rows.join('\n\n') + '\n\n';
}

function visitNoteLesions() {
    if (Array.isArray(lesions) && lesions.length) return lesions;
    const ids = (typeof currentManagedChart === 'function' ? currentManagedChart()?.visitSession?.visitLesionIds : null) || [];
    if (!ids.length || typeof chartLesions !== 'function') return Array.isArray(lesions) ? lesions : [];
    const wanted = new Set(ids.map(String));
    return chartLesions().filter((item) => wanted.has(String(item.id)));
}

function copyEMRNotePlainText() {
    return copyTodaysClinicalNote();
}

function copyTodaysClinicalNote() {
    const text = typeof generateCompleteInteractionNote === 'function'
        ? generateCompleteInteractionNote()
        : generateEMRNotePlainText();
    if (!text) return;
    const chart = typeof currentManagedChart === 'function' ? currentManagedChart() : null;
    const alreadyCopied = (typeof chartExamAlreadyCopiedToday === 'function' && chartExamAlreadyCopiedToday(chart))
        || !!(typeof outputCopyState !== 'undefined' && outputCopyState.emr && outputCopyState.emr.copied);
    const toast = alreadyCopied
        ? 'Full visit note copied. It may duplicate content already in Best Practice — replace the note there rather than append.'
        : 'Today’s clinical note copied for Best Practice.';
    copyTextToClipboard(text, toast, () => {
        markOutputCopied('emr', text);
        if (typeof markChartIemrCopied === 'function') markChartIemrCopied(text);
        if (typeof persistCopiedIemrNote === 'function') persistCopiedIemrNote(text);
        else if (typeof scheduleVisitNoteSave === 'function') scheduleVisitNoteSave();
    });
}

function generateBiopsyFinancialEmrSection(biopsiesCount) {
    const count = Number(biopsiesCount);
    if (!count) return '';
    const bBilling = typeof currentBiopsyBilling === 'function'
        ? currentBiopsyBilling()
        : (document.getElementById('billingModalBiopsy')?.value
            || document.getElementById('modalBiopsyBilling')?.value
            || '$20 OOP per biopsy (Item 30071)');
    const cBilling = typeof currentConsultBilling === 'function'
        ? currentConsultBilling()
        : (document.getElementById('billingModalConsult')?.value
            || document.getElementById('modalConsultBilling')?.value
            || 'Private Bill');
    const oopUnit = typeof biopsyOopUnitAmount === 'function' ? biopsyOopUnitAmount(bBilling) : (bBilling.includes('$20') ? 20 : 0);
    const oopTotal = count * oopUnit;
    let txt = `=== PROCEDURAL CONSENT & INFORMED FINANCIAL DISCLOSURE ===\n\n`;
    txt += `- Informed Verbal Consent Obtained: YES\n`;
    txt += `- Specific Clinical Risks Discussed: Intraoperative & postoperative bleeding, local hematoma formation, wound infection, permanent scarring, keloid risk, dyspigmentation, incomplete excision risk, and potential need for further definitive surgical management.\n`;
    txt += `- Financial Consent & Billing Structure:\n`;
    txt += `    - Consultation Billing: ${cBilling}\n`;
    txt += `    - Biopsy Fee Option: ${bBilling}\n`;
    txt += `    - Total Out-of-Pocket Biopsy Cost: ${oopTotal > 0 ? '$' + oopTotal + ' Total' : '$0'} (${count} biopsy procedure${count === 1 ? '' : 's'} in this note).\n`;
    if (typeof smsNormalResultsConsentLabel === 'function') {
        txt += `- Normal results by text: ${smsNormalResultsConsentLabel() || 'Not recorded'}\n`;
    }
    return txt;
}

function visitOperativeNoteText() {
    if (typeof generateExEntryNote !== 'function') return '';
    if (!Array.isArray(exLesions) || !exLesions.length) return '';
    const op = generateExEntryNote(noteIsPhoneOrChartReview() ? { omitPrep: true } : undefined);
    if (!op || op.startsWith('Your')) return '';
    return op;
}

function generateProcedureIemrAddendum() {
    if (typeof ensureExLesionsFromOutputLesions === 'function') ensureExLesionsFromOutputLesions();
    const dateStr = new Date().toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    let txt = `=== PROCEDURE ADDENDUM (${dateStr}) ===\n\n`;
    txt += `- Examination / screening already copied to IEMR. This addendum is for today’s procedure only.\n\n`;
    const op = visitOperativeNoteText();
    if (op) txt += `=== OPERATIVE NOTE ===\n\n${op}\n`;
    else {
        const comp = typeof formatProcedureComplications === 'function' ? formatProcedureComplications() : '';
        if (comp) txt += `- Complications: ${comp}\n`;
    }
    const biopsiesCount = typeof sessionBiopsyCount === 'function' ? sessionBiopsyCount() : getBiopsyLesions().length;
    if (biopsiesCount > 0) txt += '\n' + generateBiopsyFinancialEmrSection(biopsiesCount);
    if (typeof generateAkComparisonEmrSection === 'function') txt += '\n' + generateAkComparisonEmrSection();
    if (typeof generateAftercareEmrSection === 'function') txt += '\n' + generateAftercareEmrSection();
    return txt.trim();
}

function visitProcedureWorkDone() {
    if (typeof procedureSession !== 'undefined' && (procedureSession.started || procedureSession.completedAt)) {
        if (typeof procedureOutputLesions === 'function') return procedureOutputLesions().length > 0;
        if (typeof procedureSelectedLesions === 'function') return procedureSelectedLesions().length > 0;
        return true;
    }
    const rows = typeof chartLesions === 'function'
        ? chartLesions()
        : (typeof lesions !== 'undefined' ? lesions : []);
    return (rows || []).some((item) => (typeof lesionPerformedToday === 'function'
        ? lesionPerformedToday(item)
        : !!item.procedureCompletedAt));
}

function generateCompleteInteractionNote() {
    const procedureDone = typeof visitProcedureWorkDone === 'function' && visitProcedureWorkDone();
    if (procedureDone && typeof ensureExLesionsFromOutputLesions === 'function') ensureExLesionsFromOutputLesions();
    // forceFull only when screening was completed this visit (avoids dumping prior-visit answers)
    const includeScreening = typeof screeningAskedThisVisit === 'function' && screeningAskedThisVisit();
    let txt = generateEMRNotePlainText({
        includeFullScreening: includeScreening,
        forceFull: includeScreening
    }) || '';
    if (procedureDone) {
        const op = visitOperativeNoteText();
        if (op) txt += `\n=== OPERATIVE NOTE ===\n\n${op}\n`;
    }
    return noteIsPhoneOrChartReview() ? clinicalNoteWithoutAreaPrep(txt) : txt.trim();
}

function histoClinicalDx(impression) {
    const formatted = typeof formatDiagnosisIemr === 'function' ? formatDiagnosisIemr(impression) : String(impression || '').trim();
    const raw = String(formatted || impression || '').trim();
    if (!raw) return '?Lesion';
    const first = raw.split(';')[0].trim()
        .replace(' (Suspected)', '')
        .replace(' / Bowen Disease', '');
    return first.startsWith('?') ? first : '?' + first;
}

function histoTechniqueLabel(l) {
    const raw = String(l?.biopsyType || l?.procedure || '');
    if (!raw) return 'Bx';
    if (/shave/i.test(raw)) return 'Shave Bx';
    if (/punch/i.test(raw)) return /excision/i.test(raw) ? 'Punch excision' : 'Punch Bx';
    if (/excision/i.test(raw)) return 'Excision';
    return raw;
}

function histoSizeSuffix(l) {
    const kind = String(l?.procedure || l?.biopsyType || '');
    const type = typeof lesionType === 'function' ? lesionType(l) : '';
    const isPunchBx = type === 'punch' || (/punch/i.test(kind) && !/excision/i.test(kind));
    if (isPunchBx) return l?.punchSize ? `, ${l.punchSize}mm punch` : '';
    const bits = [];
    if (l?.length && l?.width) bits.push(`${l.length}x${l.width}mm`);
    else if (l?.length) bits.push(`${l.length}mm`);
    else if (l?.width) bits.push(`${l.width}mm`);
    if (l?.margin) bits.push(`margin ${typeof formatMarginCompact === 'function' ? formatMarginCompact(l.margin) : (l.margin + 'mm')}`);
    return bits.length ? `, ${bits.join(', ')}` : '';
}

function histoSizeLine(l) {
    return histoSizeSuffix(l).replace(/^, /, '');
}

function histoFeatureHtml(l) {
    const esc = typeof escapeHtml === 'function' ? escapeHtml : (value) => String(value ?? '');
    const bits = [];
    const size = histoSizeLine(l);
    if (size) bits.push(`<strong>Size / margin:</strong> ${esc(size)}`);
    if (l.excisionClosureType) bits.push(`<strong>Closure:</strong> ${esc(l.excisionClosureType)}`);
    if (l.orientationType && l.orientationType !== 'None') {
        bits.push(`<strong>Orientation:</strong> ${esc(l.orientationType)}${l.orientationDescription ? ' at ' + esc(l.orientationDescription) : ''}`);
    }
    bits.push(`<strong>Macro:</strong> ${esc(l.macroscopic && l.macroscopic !== 'Unspecified' ? l.macroscopic : 'Unspecified')}`);
    bits.push(`<strong>Dermoscopy:</strong> ${esc(l.dermoscopy && l.dermoscopy !== 'Unspecified' ? l.dermoscopy : 'Unspecified')}`);
    const priorCite = typeof formatPriorHistologyCitation === 'function' ? formatPriorHistologyCitation(l) : '';
    if (priorCite) bits.push(`<strong>Previous histology:</strong> ${esc(priorCite.replace(/^Previous histology /i, ''))}`);
    return bits.join('<br>');
}

function histoSpecimenNo(l, idx) {
    const pot = String(l?.histologyPot || '').trim();
    return pot || String(idx + 1);
}

function histoRequestSentence(text) {
    const body = String(text || '').trim().replace(/\.{2,}/g, '.').replace(/\.+$/, '');
    return body ? body + '.' : '';
}

function joinHistologyRequest(lines) {
    return (lines || []).map(histoRequestSentence).filter(Boolean).join(' ');
}

function generatePathologyOutputs(lesionList) {
    const raw = Array.isArray(lesionList) ? lesionList : getBiopsyLesions();
    const biopsyLesions = raw.map((item) => (
        typeof lesionWithPriorHistologyCitation === 'function' ? lesionWithPriorHistologyCitation(item) : item
    ));
    
    if (biopsyLesions.length === 0) {
        return {
            slipText: "No biopsies documented for today's examination.",
            reportText: "",
            requiresAttachment: false
        };
    }

    let testDetailedLines = biopsyLesions.map((l, idx) => {
        let diag = histoClinicalDx(l.impression);
        let bType = histoTechniqueLabel(l);
        let macro = l.macroscopic && l.macroscopic !== 'Unspecified' ? `${l.macroscopic}` : '';
        let dermo = l.dermoscopy && l.dermoscopy !== 'Unspecified' ? `${l.dermoscopy}` : '';
        let details = [macro, dermo].filter(Boolean).join(', ');
        let detailsStr = details ? `. ${details}` : '';
        const priorCite = typeof formatPriorHistologyCitation === 'function' ? formatPriorHistologyCitation(l) : '';
        const priorStr = priorCite ? `. ${priorCite}` : '';
        return `${histoSpecimenNo(l, idx)}. ${(l.location || 'UNSPECIFIED SITE').toUpperCase()}: ${diag}, ${bType}${histoSizeSuffix(l)}${detailsStr}${priorStr}`;
    });

    let fullDetailedText = joinHistologyRequest(testDetailedLines);

    const requiresAttachment = biopsyLesions.length > 2 || fullDetailedText.length > 180;

    let slipText = "";
    let reportText = "";

    if (!requiresAttachment) {
        slipText = fullDetailedText;
    } else {
        slipText = `*** SEE ATTACHED ***\n`;
        slipText += joinHistologyRequest(biopsyLesions.map((l, idx) => {
            const diag = histoClinicalDx(l.impression);
            const bType = histoTechniqueLabel(l);
            const accession = typeof formatHistologyAccession === 'function' ? formatHistologyAccession(l, 'prior') : '';
            const prev = accession ? `; prev ${accession}` : '';
            return `${histoSpecimenNo(l, idx)}. ${(l.location || 'UNSPECIFIED SITE').toUpperCase()}: ${diag}, ${bType}${histoSizeSuffix(l)}${prev}`;
        }));

        const dateStr = new Date().toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric' });
        
        reportText = `==================================================\n`;
        reportText += `SUPPLEMENTARY PATHOLOGY CLINICAL REPORT (${dateStr})\n`;
        reportText += `[STAPLE TO MAIN PATHOLOGY REQUEST PAD]\n`;
        reportText += `==================================================\n\n`;
        
        reportText += biopsyLesions.map((l, idx) => {
            let text = `SPECIMEN #${histoSpecimenNo(l, idx)}: ${(l.location || 'UNSPECIFIED SITE').toUpperCase()}\n`;
            text += `  - Clinical Provisional Diagnosis: ${l.impression}\n`;
            text += `  - Technique: ${l.biopsyType || l.procedure || 'Biopsy'}\n`;
            if (l.excisionClosureType) text += `  - Closure: ${l.excisionClosureType}\n`;
            const sizeLine = histoSizeLine(l);
            if (sizeLine) text += `  - Size / margin: ${sizeLine}\n`;
            if (l.orientationType && l.orientationType !== 'None') {
                text += `  - Orientation: ${l.orientationType}${l.orientationDescription ? ' at ' + l.orientationDescription : ''}\n`;
            }
            text += `  - Macroscopic Description: ${l.macroscopic || 'Unspecified'}\n`;
            text += `  - Dermoscopic Features: ${l.dermoscopy || 'Unspecified'}\n`;
            const priorCite = typeof formatPriorHistologyCitation === 'function' ? formatPriorHistologyCitation(l) : '';
            if (priorCite) text += `  - ${priorCite}\n`;
            return text;
        }).join('\n');
    }

    return { slipText, reportText, requiresAttachment };
}

function currentHistologySpecimens() {
    if (typeof visitProcedureWorkDone === 'function' && !visitProcedureWorkDone()) return [];
    if (typeof procedureSession !== 'undefined' && (procedureSession.started || procedureSession.completedAt)
        && typeof procedurePathologyLesions === 'function') {
        const proc = procedurePathologyLesions();
        if (Array.isArray(proc) && proc.length) return proc;
    }
    const rows = typeof getBiopsyLesions === 'function' ? getBiopsyLesions() : [];
    return rows.filter((item) => (typeof lesionPerformedToday === 'function'
        ? lesionPerformedToday(item)
        : !!item.procedureCompletedAt));
}

function histologySlipIsSavable(slipText) {
    const slip = String(slipText || '').trim();
    if (!slip) return false;
    if (/^No biopsies documented/i.test(slip)) return false;
    if (/^Your (generated|clinical)/i.test(slip)) return false;
    return true;
}

function buildSupplementaryPathologyHtml(lesionList, options) {
    const biopsyLesions = Array.isArray(lesionList) ? lesionList : currentHistologySpecimens();
    if (!biopsyLesions.length) return '';
    options = options || {};
    const name = currentPatient?.name
        || document.getElementById('mainPatientName')?.value.trim()
        || document.getElementById('consentPatientName')?.value.trim()
        || "___________________________________";
    const dob = currentPatient?.dob
        || document.getElementById('mainPatientDOB')?.value.trim()
        || document.getElementById('consentPatientDOB')?.value.trim()
        || "____ / ____ / ________";
    const doctor = (typeof currentDoctorName === 'function' && currentDoctorName())
        || (typeof loggedInDoctorName === 'function' && loggedInDoctorName())
        || currentPatient?.clinician
        || "________________________";
    const esc = typeof escapeHtml === 'function' ? escapeHtml : (value) => String(value ?? '');
    const dateStr = new Date().toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const autoPrint = options.autoPrint
        ? `\n            \x3Cscript>\n                window.onload = function() { window.print(); }\n            \x3C/script>`
        : '';
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Supplementary Pathology Clinical Report - ${esc(dateStr)}</title>
            <style>
                body { font-family: Arial, Helvetica, sans-serif; font-size: 10pt; line-height: 1.4; color: #000; margin: 12mm; }
                .header { border-bottom: 2.5px solid #000; padding-bottom: 6px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-end; }
                .title { font-size: 13pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.02em; }
                .subtitle { font-size: 9pt; color: #333; font-weight: bold; }
                .patient-box { border: 1.5px solid #000; padding: 8px 12px; margin-bottom: 14px; background: #fafafa; }
                .patient-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 10px; font-size: 9.5pt; }
                .alert-banner { background-color: #fef3c7; border: 1px solid #f59e0b; color: #92400e; padding: 6px 10px; font-size: 8.5pt; font-weight: bold; margin-bottom: 12px; border-radius: 4px; text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 9.5pt; }
                th, td { border: 1px solid #000; padding: 6px 8px; text-align: left; vertical-align: top; }
                th { background-color: #f3f4f6; font-weight: bold; text-transform: uppercase; font-size: 8.5pt; }
                .sig-box { margin-top: 30px; border-top: 1.5px solid #000; padding-top: 8px; display: flex; justify-content: space-between; font-size: 9pt; }
                @media print { body { margin: 8mm; } }
            </style>
        </head>
        <body>
            <div class="header">
                <div>
                    <div class="title">SUPPLEMENTARY PATHOLOGY CLINICAL REPORT</div>
                    <div class="subtitle">Detailed clinical findings for laboratory histology</div>
                </div>
                <div style="font-size: 10pt; font-weight: bold;">Date: ${esc(dateStr)}</div>
            </div>

            <div class="alert-banner">
                📌 CLINICAL ACTION: STAPLE THIS SHEET TO THE PRIMARY PATHOLOGY REQUEST SLIP
            </div>

            <div class="patient-box">
                <div class="patient-grid">
                    <div><strong>Patient Full Name:</strong> ${esc(name)}</div>
                    <div><strong>DOB:</strong> ${esc(dob)}</div>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 5%; text-align: center;">#</th>
                        <th style="width: 25%;">Anatomical Location</th>
                        <th style="width: 20%;">Clinical Provisional Dx</th>
                        <th style="width: 15%;">Technique</th>
                        <th style="width: 35%;">Size, closure, macroscopic &amp; dermoscopic features</th>
                    </tr>
                </thead>
                <tbody>
                    ${biopsyLesions.map((l, idx) => `
                        <tr>
                            <td style="font-weight: bold; text-align: center;">${esc(typeof histoSpecimenNo === 'function' ? histoSpecimenNo(l, idx) : String(idx + 1))}</td>
                            <td style="font-weight: bold; text-transform: uppercase;">${esc(l.location || 'Unspecified site')}</td>
                            <td>${esc(l.impression)}</td>
                            <td>${esc(l.biopsyType || l.procedure || 'Biopsy')}</td>
                            <td>
                                ${typeof histoFeatureHtml === 'function' ? histoFeatureHtml(l) : `
                                <strong>Macro:</strong> ${esc(l.macroscopic || 'Unspecified')}<br>
                                <strong>Dermoscopy:</strong> ${esc(l.dermoscopy || 'Unspecified')}
                                `}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <div style="margin-top: 15px; font-size: 8.5pt; color: #444; font-style: italic;">
                * Note for Histopathology Laboratory: Specimen jar numbers correspond directly to the numbered table items above.
            </div>

            <div class="sig-box">
                <div><strong>Requesting Medical Practitioner Signature:</strong> ___________________________________</div>
                <div><strong>Provider / Dr Name:</strong> ${esc(doctor)}</div>
            </div>
            ${autoPrint}
        </body>
        </html>
    `;
}

function currentHistologyRequestBundle() {
    const specimens = currentHistologySpecimens();
    if (!specimens.length) return null;
    const data = generatePathologyOutputs(specimens);
    if (!histologySlipIsSavable(data.slipText)) return null;
    return {
        specimens,
        slipText: String(data.slipText || '').trim(),
        reportText: String(data.reportText || '').trim(),
        printHtml: buildSupplementaryPathologyHtml(specimens, { autoPrint: false }),
        requiresAttachment: !!data.requiresAttachment
    };
}

function persistVisitGeneratedDocuments() {
    if (typeof saveCurrentVisitNotes !== 'function') return;
    saveCurrentVisitNotes().catch((err) => {
        console.warn('Could not save generated visit documents', err);
    });
}

function ensurePathologyPrintFrame() {
    let frame = document.getElementById('pathologyPrintFrame');
    if (frame) return frame;
    frame = document.createElement('iframe');
    frame.id = 'pathologyPrintFrame';
    frame.title = 'Pathology print';
    frame.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frame);
    return frame;
}

function printSupplementaryReportSheet(lesionList) {
    const biopsyLesions = Array.isArray(lesionList) ? lesionList : currentHistologySpecimens();
    if (biopsyLesions.length === 0) {
        showToast('No attached pathology report to print yet.');
        return;
    }
    const printHtml = buildSupplementaryPathologyHtml(biopsyLesions, { autoPrint: false });
    const frame = ensurePathologyPrintFrame();
    const win = frame && frame.contentWindow;
    const doc = win && win.document;
    if (!win || !doc || typeof win.print !== 'function') {
        showToast('Could not open the print dialog.');
        return;
    }
    let started = false;
    const startPrint = () => {
        if (started) return;
        started = true;
        frame.onload = null;
        try {
            if (typeof win.focus === 'function') win.focus();
            win.print();
        } catch (err) {
            showToast('Could not open the print dialog.');
            return;
        }
        const suppText = document.getElementById('supplementaryReportText')?.value || '';
        if (typeof markOutputCopied === 'function') markOutputCopied('supp', suppText);
        persistVisitGeneratedDocuments();
        showToast('Supplementary pathology report sent to printer. Saved in generated documents.');
    };
    frame.onload = startPrint;
    doc.open();
    doc.write(printHtml);
    doc.close();
    if (doc.readyState === 'complete') startPrint();
    else if (typeof setTimeout === 'function') setTimeout(startPrint, 200);
}

function generateReceptionMessage() {
    const cBilling = typeof currentConsultBilling === 'function'
        ? currentConsultBilling()
        : (document.getElementById('billingModalConsult')?.value
            || document.getElementById('modalConsultBilling')?.value
            || 'Private Bill');
    const bBilling = typeof currentBiopsyBilling === 'function'
        ? currentBiopsyBilling()
        : (document.getElementById('billingModalBiopsy')?.value
            || document.getElementById('modalBiopsyBilling')?.value
            || '$20 OOP per biopsy (Item 30071)');

    const consultLesions = typeof lesions !== 'undefined' ? lesions : [];
    const biopsiesCount = typeof sessionBiopsyCount === 'function' ? sessionBiopsyCount() : getBiopsyLesions().length;
    const excisionsCount = getBookedExcisionLesions().length;
    const procedureLesions = typeof procedureOutputLesions === 'function'
        ? procedureOutputLesions()
        : ((typeof procedureSession !== 'undefined' && procedureSession.started && typeof procedureSelectedLesions === 'function')
            ? procedureSelectedLesions()
            : (typeof chartLesions === 'function' ? chartLesions() : consultLesions).filter((item) => {
                return typeof lesionPerformedToday === 'function' ? lesionPerformedToday(item) : !!item.procedureCompletedAt;
            }));
    const hasProcedure = procedureLesions.length > 0;
    const recallTitle = typeof computedRecallInterval === 'function' ? computedRecallInterval() : '';

    const parts = [];
    parts.push('Consult - ' + cBilling);

    const biopsyBit = typeof receptionBiopsyBillingBit === 'function'
        ? receptionBiopsyBillingBit(biopsiesCount, bBilling)
        : '';
    if (biopsyBit) parts.push(biopsyBit);

    if (hasProcedure) {
        const ros = typeof procedureRosReceptionSummary === 'function'
            ? procedureRosReceptionSummary(procedureLesions)
            : (typeof procedureRosSummary === 'function' ? procedureRosSummary(procedureLesions) : '');
        if (ros) parts.push(ros);
    } else if (excisionsCount > 0) {
        parts.push('Book excision - ' + excisionsCount);
    }

    const topicalBits = typeof getTopicalReceptionBits === 'function' ? getTopicalReceptionBits() : [];
    if (topicalBits.length) parts.push(topicalBits.join('; '));
    if (recallTitle) parts.push('Recall - ' + recallTitle);

    const followLesions = typeof chartLesions === 'function' ? chartLesions() : consultLesions;
    (followLesions || []).forEach((item) => {
        const status = typeof lesionLifecycleStatus === 'function' ? lesionLifecycleStatus(item) : item.managementStatus;
        const site = item.location || 'site';
        if (status === 'appointment_requested') parts.push('Appointment requested - discuss result ' + site);
        else if (status === 'needs_contact') {
            parts.push((item.contactUrgent ? 'Please phone today - discuss result ' : 'Please contact - discuss result ') + site);
        }
    });

    const billingLesions = typeof visitProcedureLesionsForFinalise === 'function'
        ? visitProcedureLesionsForFinalise()
        : procedureLesions;
    const unsentBilling = typeof visitUnsentBillingLesions === 'function'
        ? visitUnsentBillingLesions(billingLesions)
        : billingLesions;
    if (unsentBilling.length) {
        const summary = typeof procedureSessionBillingSummary === 'function'
            ? procedureSessionBillingSummary(unsentBilling)
            : null;
        const billingLine = typeof receptionBillingInstruction === 'function' ? receptionBillingInstruction(summary) : '';
        if (billingLine) parts.push(billingLine);
    } else if (billingLesions.length) {
        parts.push('Billing: billed today.');
    }

    let text = parts.filter(Boolean).join(' | ');
    if (!text) return 'Thanks.';
    if (!/\.$/.test(text)) text += '.';
    return text + ' Thanks.';
}

function isRecentHistologyForNote(lesion) {
    if (!lesion || !String(lesion.histologyResult || '').trim()) return false;
    if (typeof isSameLocalDay === 'function') {
        if (isSameLocalDay(lesion.histologyAt) || isSameLocalDay(lesion.resultAdvisedAt)) return true;
    }
    const status = typeof lesionLifecycleStatus === 'function' ? lesionLifecycleStatus(lesion) : lesion.managementStatus;
    return status === 'awaiting_plan' || status === 'needs_contact' || status === 'appointment_requested';
}

function generateResultIemrNote(lesion, draft) {
    if (!lesion && !draft) return '';
    const site = (lesion && (lesion.location || '')) || 'site';
    const result = (draft && draft.result) || (lesion && lesion.histologyResult) || '';
    if (!result) return '';
    const dx = (draft && draft.diagnosis) || (lesion && lesion.histologyDiagnosis) || '';
    const plan = (draft && draft.plan) || (lesion && lesion.resultPlan) || '';
    const contact = (draft && draft.contact) || (lesion && lesion.contactState) || '';
    const fileNoCall = !!(draft && draft.fileNoCall) || contact === 'file_no_call';
    const accession = lesion && typeof formatHistologyAccession === 'function' ? formatHistologyAccession(lesion, 'own') : '';
    const urgent = !!(lesion && lesion.contactUrgent) || !!(draft && draft.urgent);
    const callNote = (draft && draft.callNote) || '';
    const head = site + (dx ? ' — ' + dx : '') + ': ' + result + (accession ? ' (Lab case ' + accession + ')' : '') + '.';
    let management = '';
    if (!plan) {
        management = 'Plan not set.' + (urgent ? ' Urgent contact.' : '');
    } else {
        const planBit = (plan === 'further_management' || plan === 'plan_excision')
            ? 'Needs further management.'
            : (plan === 'no_followup' ? 'No further action.' : '');
        let contactBit = '';
        if (fileNoCall) contactBit = 'Filed. No call (call-if-anything).';
        else if (contact === 'advised_now') contactBit = 'Patient advised.';
        else if (contact === 'appointment_requested') contactBit = 'Appointment requested to discuss the result.';
        else if (contact === 'not_reached') contactBit = 'Not reached. Further contact attempts required.';
        else if (urgent) contactBit = 'Urgent contact.';
        else if (plan !== 'no_followup') contactBit = 'Patient to be contacted.';
        management = 'Reviewed. ' + [planBit, contactBit].filter(Boolean).join(' ');
    }
    return [head, management, callNote].filter(Boolean).join(' ');
}

function generateResultReceptionMessage(lesion, draft) {
    const site = (lesion && (lesion.location || '')) || 'site';
    const contact = (draft && draft.contact) || (lesion && lesion.contactState) || '';
    const status = lesion && (typeof lesionLifecycleStatus === 'function' ? lesionLifecycleStatus(lesion) : lesion.managementStatus);
    const urgent = !!(lesion && lesion.contactUrgent);
    if (contact === 'appointment_requested' || status === 'appointment_requested') {
        return 'Appointment requested - discuss result ' + site + '. Thanks.';
    }
    if (contact === 'not_reached' || (status === 'needs_contact' && typeof lastUnsuccessfulCall === 'function' && lastUnsuccessfulCall(lesion))) {
        return 'Please retry contact - discuss result ' + site + '. Thanks.';
    }
    if (contact === 'mark_for_contact' || status === 'needs_contact') {
        return (urgent ? 'Please phone today - discuss result ' : 'Please contact - discuss result ') + site + '. Thanks.';
    }
    return '';
}

function generateHistologyResultEmrSection() {
    const list = (typeof chartLesions === 'function' ? chartLesions() : (typeof managedLesions !== 'undefined' ? managedLesions : []))
        .filter((item) => isRecentHistologyForNote(item));
    if (!list.length) return '';
    let txt = '=== HISTOLOGY RESULTS ===\n\n';
    list.forEach((item) => {
        const line = generateResultIemrNote(item);
        if (line) txt += '- ' + line + '\n';
    });
    return txt + '\n';
}

function syncCopyFlag(key, currentText) {
    const state = outputCopyState[key];
    if (!state) return;
    if (state.lastCopiedText !== currentText) {
        state.copied = false;
    }
}

function markOutputCopied(key, text) {
    if (!outputCopyState[key]) return;
    outputCopyState[key].copied = true;
    outputCopyState[key].lastCopiedText = text || '';
    updateActionCardStatuses();
}

function setActionButtonState(btn, enabled) {
    if (!btn) return;
    btn.disabled = !enabled;
}

function applyStatusCard(cardId, theme) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const themeClass = {
        pending: 'is-pending',
        done: 'is-done',
        idle: 'is-idle',
        ready: 'is-pending',
        purpleIdle: 'is-idle'
    }[theme] || 'is-idle';
    card.className = `output-action-btn-wrap ${themeClass}`;
}

function setStatusBadge(badgeId, dotId, theme, label) {
    const badge = document.getElementById(badgeId);
    const dot = document.getElementById(dotId);
    if (badge) badge.textContent = label;
    if (dot) {
        const dotTheme = theme === 'pending' || theme === 'ready' ? 'is-pending' : (theme === 'done' ? 'is-done' : 'is-idle');
        dot.className = `output-action-dot ${dotTheme}`;
    }
}

function updateActionCardStatuses() {
    const biopsyLesions = getBiopsyLesions();
    const histoData = generatePathologyOutputs();
    const biopsyCount = biopsyLesions.length;

    const emrText = document.getElementById('emrNoteTextContainer')?.value || '';
    const pathText = document.getElementById('pathologyRequestText')?.value || '';
    const suppText = document.getElementById('supplementaryReportText')?.value || '';
    const recText = document.getElementById('receptionMessageText')?.value || '';

    const emrCopied = outputCopyState.emr.copied && outputCopyState.emr.lastCopiedText === emrText;
    const pathCopied = outputCopyState.path.copied && outputCopyState.path.lastCopiedText === pathText;
    const suppCopied = outputCopyState.supp.copied && outputCopyState.supp.lastCopiedText === suppText;
    const recCopied = outputCopyState.rec.copied && outputCopyState.rec.lastCopiedText === recText;
    const examCopiedToday = typeof chartExamCopyIsCurrent === 'function' && chartExamCopyIsCurrent();
    const emrTheme = (emrCopied || examCopiedToday) ? 'done' : 'pending';
    applyStatusCard('cardStatusEmr', emrTheme);
    setStatusBadge(
        'textEmrStatus',
        'dotEmr',
        emrTheme,
        (emrCopied || examCopiedToday) ? 'Copied — re-copy replaces in BP' : 'Pending copy'
    );
    setActionButtonState(document.getElementById('btnCopyEmr'), true);

    const pathNeeded = biopsyCount > 0;
    const pathTheme = !pathNeeded ? 'idle' : (pathCopied ? 'done' : 'pending');
    applyStatusCard('cardStatusPath', pathTheme);
    setStatusBadge(
        'textPathStatus',
        'dotPath',
        pathTheme,
        !pathNeeded ? 'Not required' : (pathCopied ? 'Copied' : 'Pending copy')
    );
    const descPath = document.getElementById('descPathStatus');
    if (descPath) {
        descPath.textContent = !pathNeeded
            ? 'No biopsies documented for today\'s session.'
            : `${biopsyCount} biopsy specimen${biopsyCount === 1 ? '' : 's'} ready to copy onto the pathology pad.`;
    }
    setActionButtonState(document.getElementById('btnCopyPath'), pathNeeded);

    const suppNeeded = pathNeeded && !!histoData.requiresAttachment;
    const suppTheme = !suppNeeded ? 'idle' : (suppCopied ? 'done' : 'pending');
    applyStatusCard('cardStatusSupp', suppTheme);
    setStatusBadge(
        'textSuppStatus',
        'dotSupp',
        suppTheme,
        !suppNeeded ? 'Not required' : (suppCopied ? 'Copied' : 'Pending copy')
    );
    const descSupp = document.getElementById('descSuppStatus');
    if (descSupp) {
        descSupp.textContent = !suppNeeded
            ? (pathNeeded ? 'Standard request fits directly on the pathology pad.' : 'No attached report required.')
            : 'Request exceeds pad space — copy or print and staple the attached report.';
    }
    const printBtn = document.getElementById('btnPrintSupp');
    if (printBtn) {
        printBtn.classList.toggle('hidden', !suppNeeded);
        printBtn.disabled = !suppNeeded;
    }
    setActionButtonState(document.getElementById('btnCopySupp'), suppNeeded);

    const recTheme = recCopied ? 'done' : 'pending';
    applyStatusCard('cardStatusRec', recTheme);
    setStatusBadge('textRecStatus', 'dotRec', recTheme, recCopied ? 'Copied' : 'Pending copy');
    setActionButtonState(document.getElementById('btnCopyRec'), true);
    if (typeof updateChartBillingButtonStatus === 'function') updateChartBillingButtonStatus();
    setActionButtonState(document.getElementById('btnChartBilling'), typeof hasCurrentPatient === 'function' && hasCurrentPatient());

    const aftercareGiven = typeof aftercareWasGivenToday === 'function' && aftercareWasGivenToday();
    const aftercareTheme = aftercareGiven ? 'done' : 'pending';
    applyStatusCard('cardStatusAftercare', aftercareTheme);
    const aftercareCard = document.getElementById('cardStatusAftercare');
    if (aftercareCard) {
        aftercareCard.classList.add('is-aftercare');
    }
    setStatusBadge(
        'textAftercareStatus',
        'dotAftercare',
        aftercareTheme,
        aftercareGiven ? 'Given to patient' : 'Give to patient'
    );
    const aftercareOn = typeof hasCurrentPatient === 'function' && hasCurrentPatient();
    setActionButtonState(document.getElementById('btnPrintAftercare'), aftercareOn);
    setActionButtonState(document.getElementById('btnDownloadAftercare'), aftercareOn);

    if (typeof updateAkComparisonControls === 'function') updateAkComparisonControls();
}

function updateOutput(options) {
    if (typeof updateExamRequiredFields === 'function') updateExamRequiredFields();
    const plainContainer = document.getElementById('emrNoteTextContainer');
    const pathEl = document.getElementById('pathologyRequestText');
    const suppTextEl = document.getElementById('supplementaryReportText');
    const recEl = document.getElementById('receptionMessageText');

    if (plainContainer) {
        plainContainer.value = typeof generateCompleteInteractionNote === 'function'
            ? generateCompleteInteractionNote()
            : generateEMRNotePlainText();
    }

    const histoData = generatePathologyOutputs();
    const biopsyCount = getBiopsyLesions().length;

    if (pathEl) {
        pathEl.value = biopsyCount > 0 ? histoData.slipText : '';
    }
    if (suppTextEl) suppTextEl.value = histoData.reportText;
    if (recEl) recEl.value = generateReceptionMessage();

    syncCopyFlag('emr', plainContainer?.value || '');
    syncCopyFlag('path', pathEl?.value || '');
    syncCopyFlag('supp', suppTextEl?.value || '');
    syncCopyFlag('rec', recEl?.value || '');

    updateActionCardStatuses();
    if (options?.skipSchedule) return;
    if (typeof scheduleChartSave === 'function') scheduleChartSave();
    if (typeof scheduleVisitNoteSave === 'function') scheduleVisitNoteSave();
}

function copyPathologyRequestAction() {
    const text = document.getElementById('pathologyRequestText')?.value;
    if (!text) {
        showToast('No biopsy pathology request to copy yet.');
        return;
    }
    copyTextToClipboard(text, 'Pathology request copied for BP Premier!', () => {
        markOutputCopied('path', text);
        persistVisitGeneratedDocuments();
    });
}

function copySupplementaryAction() {
    const text = document.getElementById('supplementaryReportText')?.value;
    if (!text) {
        showToast('No attached pathology report to copy yet.');
        return;
    }
    copyTextToClipboard(text, 'Attached Pathology Report copied!', () => {
        markOutputCopied('supp', text);
        persistVisitGeneratedDocuments();
    });
}

function copyReceptionAction() {
    const text = typeof generateReceptionMessage === 'function'
        ? generateReceptionMessage()
        : (document.getElementById('receptionMessageText')?.value || '');
    if (!text) return;
    copyTextToClipboard(text, 'Reception message copied!', () => markOutputCopied('rec', text));
}

function toggleNotePreviewModal() {
    const modal = document.getElementById('notePreviewModal');
    const view = document.getElementById('previewModalRtfView');
    if (!modal) return;
    if (modal.classList.contains('hidden')) {
        if (view) {
            view.innerText = typeof generateCompleteInteractionNote === 'function'
                ? generateCompleteInteractionNote()
                : generateEMRNotePlainText();
        }
        modal.classList.remove('hidden');
    } else {
        modal.classList.add('hidden');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        reviewEventIsToday,
        generateEMRNotePlainText,
        noteIsPhoneOrChartReview,
        clinicalNoteWithoutAreaPrep,
        chartReviewTodayNotes,
        hasTodayReviewPlanEvent,
        chartReviewDisposition,
        chartReviewPlanLine,
        formatChartReviewLesionLines,
        formatChartReviewIdentityLines,
        formatChartReviewBackgroundBlock,
        formatChartReviewLesionBlock,
        formatChartReviewLesionsSection,
        generateResultIemrNote,
        formatLesionPlanIemr,
        generatePathologyOutputs,
        printSupplementaryReportSheet
    };
}

