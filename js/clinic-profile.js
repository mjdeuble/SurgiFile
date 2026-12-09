/* Clinic-wide settings: contact profile + procedure supplies. Stored in the clinic folder root. */

const DEFAULT_HISTO_WAIT_GREEN_DAYS = 7;
const DEFAULT_HISTO_WAIT_ORANGE_DAYS = 10;

function normalizeHistoWaitDays(value, fallback) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n) || n < 1) return fallback;
    return Math.min(90, n);
}

function clinicHistoWaitThresholds(src) {
    const p = src || (typeof clinicProfile !== 'undefined' ? clinicProfile : null) || {};
    let green = normalizeHistoWaitDays(p.histoWaitGreenDays, DEFAULT_HISTO_WAIT_GREEN_DAYS);
    let orange = normalizeHistoWaitDays(p.histoWaitOrangeDays, DEFAULT_HISTO_WAIT_ORANGE_DAYS);
    if (orange <= green) orange = green + 1;
    return { green, orange };
}

function emptyClinicProfile() {
    return {
        clinicName: '',
        address: '',
        phone: '',
        afterHoursPhone: '',
        email: '',
        smsInfo: '',
        website: '',
        urgentAdvice: 'If you have heavy bleeding that will not stop, rapidly spreading infection, shortness of breath, or feel severely unwell, seek urgent care (this clinic if open, your GP, or a hospital emergency department). Take this sheet with you.',
        histoWaitGreenDays: DEFAULT_HISTO_WAIT_GREEN_DAYS,
        histoWaitOrangeDays: DEFAULT_HISTO_WAIT_ORANGE_DAYS,
        idleLockEnabled: true,
        idleLockMinutes: DEFAULT_IDLE_LOCK_MINUTES,
        dataKeepDays: DEFAULT_DATA_KEEP_DAYS,
        timeZone: 'Australia/Brisbane',
        updatedAt: ''
    };
}

const DEFAULT_IDLE_LOCK_MINUTES = 15;
const MAX_IDLE_LOCK_MINUTES = 240;
const DEFAULT_DATA_KEEP_DAYS = 14;
const MAX_DATA_KEEP_DAYS = 365;

function clinicDataKeepSettings(src) {
    const p = src || (typeof clinicProfile !== 'undefined' ? clinicProfile : null) || {};
    let days = Math.round(Number(p.dataKeepDays));
    if (!Number.isFinite(days)) days = DEFAULT_DATA_KEEP_DAYS;
    days = Math.min(MAX_DATA_KEEP_DAYS, Math.max(1, days));
    return {
        days,
        ms: days * 24 * 60 * 60 * 1000
    };
}

function clinicDataKeepPhrase(src) {
    const days = clinicDataKeepSettings(src).days;
    return days + (days === 1 ? ' day' : ' days');
}

function clinicIdleLockSettings(src) {
    const p = src || (typeof clinicProfile !== 'undefined' ? clinicProfile : null) || {};
    const enabled = p.idleLockEnabled !== false && p.idleLockEnabled !== 'false' && p.idleLockEnabled !== 0;
    let minutes = Math.round(Number(p.idleLockMinutes));
    if (!Number.isFinite(minutes)) minutes = DEFAULT_IDLE_LOCK_MINUTES;
    minutes = Math.min(MAX_IDLE_LOCK_MINUTES, Math.max(1, minutes));
    return {
        enabled,
        minutes,
        ms: enabled ? minutes * 60 * 1000 : 0
    };
}

function clinicTimeZone(src) {
    const p = src || (typeof clinicProfile !== 'undefined' ? clinicProfile : null) || {};
    if (typeof normalizeClinicTimeZone === 'function') return normalizeClinicTimeZone(p.timeZone);
    const name = String(p.timeZone || '').trim();
    return name || 'Australia/Brisbane';
}

let clinicProfile = emptyClinicProfile();

function clinicProfileFileName() {
    return 'clinic-profile.json';
}

function clinicSuppliesFileName() {
    return 'clinic-supplies.json';
}

function clinicPdtPricesFileName() {
    return 'clinic-pdt-prices.json';
}

function normalizeProcSuppliesData(data) {
    const src = data && typeof data === 'object' ? data : {};
    const list = (arr, fallback) => {
        if (Array.isArray(arr) && arr.length) {
            return arr.map((item) => String(item || '').trim()).filter(Boolean);
        }
        return fallback.slice();
    };
    return {
        anesthetics: list(src.anesthetics, DEFAULT_PROC_SUPPLIES.anesthetics),
        sutures: list(src.sutures, DEFAULT_PROC_SUPPLIES.sutures),
        preps: list(src.preps, DEFAULT_PROC_SUPPLIES.preps),
        updatedAt: String(src.updatedAt || '')
    };
}

function readLocalProcSuppliesFallback() {
    try {
        const raw = localStorage.getItem(PROC_SUPPLIES_STORAGE_KEY);
        if (!raw) return null;
        return normalizeProcSuppliesData(JSON.parse(raw));
    } catch (err) {
        return null;
    }
}

function clearLocalProcSuppliesFallback() {
    try {
        localStorage.removeItem(PROC_SUPPLIES_STORAGE_KEY);
    } catch (err) {
        /* ignore */
    }
}

async function loadClinicProfile() {
    clinicProfile = emptyClinicProfile();
    if (!vaultRootHandle) return clinicProfile;
    if (typeof recoverIncompleteVaultWrites === 'function') {
        try { await recoverIncompleteVaultWrites(vaultRootHandle); } catch (err) { /* continue load */ }
    }
    try {
        const text = await readTextFile(vaultRootHandle, clinicProfileFileName());
        const data = JSON.parse(text);
        const wait = clinicHistoWaitThresholds(data);
        clinicProfile = {
            ...emptyClinicProfile(),
            ...data,
            clinicName: String(data.clinicName || '').trim(),
            address: String(data.address || '').trim(),
            phone: String(data.phone || '').trim(),
            afterHoursPhone: String(data.afterHoursPhone || '').trim(),
            email: String(data.email || '').trim(),
            smsInfo: String(data.smsInfo || '').trim(),
            website: String(data.website || '').trim(),
            urgentAdvice: String(data.urgentAdvice || emptyClinicProfile().urgentAdvice).trim(),
            histoWaitGreenDays: wait.green,
            histoWaitOrangeDays: wait.orange,
            idleLockEnabled: clinicIdleLockSettings(data).enabled,
            idleLockMinutes: clinicIdleLockSettings(data).minutes,
            dataKeepDays: clinicDataKeepSettings(data).days,
            timeZone: clinicTimeZone(data)
        };
    } catch (err) {
        /* File may not exist yet. */
    }
    return clinicProfile;
}

async function saveClinicProfile(profile) {
    if (!vaultRootHandle) throw new Error('Connect the clinic folder first.');
    const next = {
        ...emptyClinicProfile(),
        ...clinicProfile,
        ...profile,
        updatedAt: new Date().toISOString()
    };
    next.clinicName = String(next.clinicName || '').trim();
    next.address = String(next.address || '').trim();
    next.phone = String(next.phone || '').trim();
    next.afterHoursPhone = String(next.afterHoursPhone || '').trim();
    next.email = String(next.email || '').trim();
    next.smsInfo = String(next.smsInfo || '').trim();
    next.website = String(next.website || '').trim();
    next.urgentAdvice = String(next.urgentAdvice || emptyClinicProfile().urgentAdvice).trim();
    const wait = clinicHistoWaitThresholds(next);
    next.histoWaitGreenDays = wait.green;
    next.histoWaitOrangeDays = wait.orange;
    const idle = clinicIdleLockSettings(next);
    next.idleLockEnabled = idle.enabled;
    next.idleLockMinutes = idle.minutes;
    next.dataKeepDays = clinicDataKeepSettings(next).days;
    next.timeZone = clinicTimeZone(next);
    await writeTextFile(vaultRootHandle, clinicProfileFileName(), JSON.stringify(next, null, 2));
    clinicProfile = next;
    return clinicProfile;
}

async function loadClinicSupplies() {
    let fromVault = null;
    if (vaultRootHandle) {
        try {
            const text = await readTextFile(vaultRootHandle, clinicSuppliesFileName());
            fromVault = normalizeProcSuppliesData(JSON.parse(text));
        } catch (err) {
            /* File may not exist yet. */
        }
    }

    if (fromVault) {
        procSupplies = {
            anesthetics: fromVault.anesthetics.slice(),
            sutures: fromVault.sutures.slice(),
            preps: fromVault.preps.slice()
        };
        clearLocalProcSuppliesFallback();
        return procSupplies;
    }

    const fromLocal = readLocalProcSuppliesFallback();
    if (fromLocal) {
        procSupplies = {
            anesthetics: fromLocal.anesthetics.slice(),
            sutures: fromLocal.sutures.slice(),
            preps: fromLocal.preps.slice()
        };
        if (vaultRootHandle) {
            try {
                await saveClinicSupplies();
                clearLocalProcSuppliesFallback();
            } catch (err) {
                /* Keep using in-memory / local until write succeeds. */
            }
        }
        return procSupplies;
    }

    procSupplies = {
        anesthetics: DEFAULT_PROC_SUPPLIES.anesthetics.slice(),
        sutures: DEFAULT_PROC_SUPPLIES.sutures.slice(),
        preps: DEFAULT_PROC_SUPPLIES.preps.slice()
    };
    if (vaultRootHandle) {
        try {
            await saveClinicSupplies();
        } catch (err) {
            /* Defaults stay in memory. */
        }
    }
    return procSupplies;
}

async function saveClinicSupplies() {
    if (!vaultRootHandle) {
        try {
            localStorage.setItem(PROC_SUPPLIES_STORAGE_KEY, JSON.stringify({
                anesthetics: procSupplies.anesthetics,
                sutures: procSupplies.sutures,
                preps: procSupplies.preps
            }));
        } catch (err) {
            throw new Error('Connect the clinic folder to save supplies, or allow local storage.');
        }
        return procSupplies;
    }
    const payload = {
        anesthetics: (procSupplies.anesthetics || []).map((item) => String(item || '').trim()).filter(Boolean),
        sutures: (procSupplies.sutures || []).map((item) => String(item || '').trim()).filter(Boolean),
        preps: (procSupplies.preps || []).map((item) => String(item || '').trim()).filter(Boolean),
        updatedAt: new Date().toISOString()
    };
    await writeTextFile(vaultRootHandle, clinicSuppliesFileName(), JSON.stringify(payload, null, 2));
    procSupplies = {
        anesthetics: payload.anesthetics.slice(),
        sutures: payload.sutures.slice(),
        preps: payload.preps.slice()
    };
    clearLocalProcSuppliesFallback();
    return procSupplies;
}

function normalizePdtPriceListData(data) {
    const rows = Array.isArray(data) ? data : (Array.isArray(data?.areas) ? data.areas : []);
    return rows.map((item) => ({
        id: String(item.id || ('pdt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7))),
        area: String(item.area || '').trim() || 'Unnamed area',
        price: Math.max(0, Number(item.price) || 0)
    })).filter((item) => item.area);
}

function readLocalPdtPricesFallback() {
    try {
        const raw = localStorage.getItem(PDT_PRICE_STORAGE_KEY);
        if (!raw) return null;
        const normalized = normalizePdtPriceListData(JSON.parse(raw));
        return normalized.length ? normalized : null;
    } catch (err) {
        return null;
    }
}

function clearLocalPdtPricesFallback() {
    try {
        localStorage.removeItem(PDT_PRICE_STORAGE_KEY);
    } catch (err) {
        /* ignore */
    }
}

async function loadClinicPdtPrices() {
    let fromVault = null;
    if (vaultRootHandle) {
        try {
            const text = await readTextFile(vaultRootHandle, clinicPdtPricesFileName());
            fromVault = normalizePdtPriceListData(JSON.parse(text));
        } catch (err) {
            /* File may not exist yet. */
        }
    }

    if (fromVault && fromVault.length) {
        pdtPriceList = fromVault.map((item) => ({ ...item }));
        clearLocalPdtPricesFallback();
        return pdtPriceList;
    }

    const fromLocal = readLocalPdtPricesFallback();
    if (fromLocal) {
        pdtPriceList = fromLocal.map((item) => ({ ...item }));
        if (vaultRootHandle) {
            try {
                await saveClinicPdtPrices();
                clearLocalPdtPricesFallback();
            } catch (err) {
                /* Keep local until vault write works. */
            }
        }
        return pdtPriceList;
    }

    pdtPriceList = DEFAULT_PDT_PRICE_LIST.map((item) => ({ ...item }));
    if (vaultRootHandle) {
        try {
            await saveClinicPdtPrices();
        } catch (err) {
            /* Defaults stay in memory. */
        }
    }
    return pdtPriceList;
}

async function saveClinicPdtPrices() {
    const payload = {
        areas: (pdtPriceList || []).map((item) => ({
            id: item.id,
            area: String(item.area || '').trim() || 'Unnamed area',
            price: Math.max(0, Number(item.price) || 0)
        })),
        updatedAt: new Date().toISOString()
    };
    if (!vaultRootHandle) {
        try {
            localStorage.setItem(PDT_PRICE_STORAGE_KEY, JSON.stringify(payload.areas));
        } catch (err) {
            throw new Error('Connect the clinic folder to save PDT prices, or allow local storage.');
        }
        pdtPriceList = payload.areas.map((item) => ({ ...item }));
        return pdtPriceList;
    }
    await writeTextFile(vaultRootHandle, clinicPdtPricesFileName(), JSON.stringify(payload, null, 2));
    pdtPriceList = payload.areas.map((item) => ({ ...item }));
    clearLocalPdtPricesFallback();
    return pdtPriceList;
}

function fillClinicProfileSettingsFields() {
    const fill = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value || '';
    };
    fill('clinicProfileName', clinicProfile.clinicName);
    fill('clinicProfileAddress', clinicProfile.address);
    fill('clinicProfilePhone', clinicProfile.phone);
    fill('clinicProfileAfterHours', clinicProfile.afterHoursPhone);
    fill('clinicProfileEmail', clinicProfile.email);
    fill('clinicProfileSms', clinicProfile.smsInfo);
    fill('clinicProfileWebsite', clinicProfile.website);
    fill('clinicProfileUrgent', clinicProfile.urgentAdvice || emptyClinicProfile().urgentAdvice);
    const wait = clinicHistoWaitThresholds();
    fill('clinicHistoWaitGreenDays', String(wait.green));
    fill('clinicHistoWaitOrangeDays', String(wait.orange));
    const idle = clinicIdleLockSettings();
    const lock = document.getElementById('clinicIdleLockEnabled');
    if (lock) lock.checked = idle.enabled;
    fill('clinicIdleLockMinutes', String(idle.minutes));
    fill('clinicDataKeepDays', String(clinicDataKeepSettings().days));
    if (typeof syncIdleLockMinutesField === 'function') syncIdleLockMinutesField();
    const zone = clinicTimeZone();
    const select = document.getElementById('clinicTimeZone');
    const custom = document.getElementById('clinicTimeZoneCustom');
    const wrap = document.getElementById('clinicTimeZoneCustomWrap');
    const known = select && Array.from(select.options).some((opt) => opt.value === zone);
    if (select) select.value = known ? zone : '__other__';
    if (custom) custom.value = known ? '' : zone;
    if (wrap) wrap.classList.toggle('hidden', !!known);
}

function syncIdleLockMinutesField() {
    const enabled = document.getElementById('clinicIdleLockEnabled');
    const minutes = document.getElementById('clinicIdleLockMinutes');
    if (minutes) minutes.disabled = !(enabled && enabled.checked);
}

function syncClinicTimeZoneCustomField() {
    const select = document.getElementById('clinicTimeZone');
    const wrap = document.getElementById('clinicTimeZoneCustomWrap');
    if (!wrap) return;
    wrap.classList.toggle('hidden', !select || select.value !== '__other__');
}

function clinicTimeZoneFromModal() {
    let zone = document.getElementById('clinicTimeZone')?.value || '';
    if (zone === '__other__') zone = document.getElementById('clinicTimeZoneCustom')?.value || '';
    const trimmed = String(zone || '').trim();
    if (trimmed && typeof isValidIanaTimeZone === 'function' && !isValidIanaTimeZone(trimmed)) {
        return { ok: false, zone: trimmed };
    }
    return { ok: true, zone: clinicTimeZone({ timeZone: trimmed }) };
}

function switchClinicSettingsTab(tab) {
    const details = document.getElementById('clinicSettingsPanelDetails');
    const supplies = document.getElementById('clinicSettingsPanelSupplies');
    const pdt = document.getElementById('clinicSettingsPanelPdt');
    const checker = document.getElementById('clinicSettingsPanelChecker');
    const btnDetails = document.getElementById('clinicSettingsTabDetails');
    const btnSupplies = document.getElementById('clinicSettingsTabSupplies');
    const btnPdt = document.getElementById('clinicSettingsTabPdt');
    const btnChecker = document.getElementById('clinicSettingsTabChecker');
    const active = tab === 'supplies' ? 'supplies' : (tab === 'pdt' ? 'pdt' : (tab === 'checker' ? 'checker' : 'details'));
    if (details) details.classList.toggle('hidden', active !== 'details');
    if (supplies) supplies.classList.toggle('hidden', active !== 'supplies');
    if (pdt) pdt.classList.toggle('hidden', active !== 'pdt');
    if (checker) checker.classList.toggle('hidden', active !== 'checker');
    const styleTab = (btn, on) => {
        if (!btn) return;
        btn.classList.toggle('bg-slate-900', on);
        btn.classList.toggle('text-white', on);
        btn.classList.toggle('bg-white', !on);
        btn.classList.toggle('text-slate-700', !on);
        btn.classList.toggle('border', !on);
        btn.classList.toggle('border-slate-300', !on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
    };
    styleTab(btnDetails, active === 'details');
    styleTab(btnSupplies, active === 'supplies');
    styleTab(btnPdt, active === 'pdt');
    styleTab(btnChecker, active === 'checker');
    const saveClinic = document.getElementById('clinicSettingsSaveClinicBtn');
    if (saveClinic) saveClinic.classList.toggle('hidden', active !== 'details');
    if (active === 'pdt' && typeof renderPdtPriceEditor === 'function') renderPdtPriceEditor();
    if (active === 'checker' && typeof bindLesionCheckerActions === 'function') bindLesionCheckerActions();
}

function openClinicSettingsModal(tab) {
    if (!vaultRootHandle) {
        showToast('Connect the clinic folder first.');
        if (typeof openAuthModal === 'function') openAuthModal();
        return;
    }
    if (!isVaultLoggedIn || !isVaultLoggedIn()) {
        showToast('Sign in to edit clinic settings.');
        if (typeof openAuthModal === 'function') openAuthModal();
        return;
    }
    const modal = document.getElementById('clinicSettingsModal');
    if (!modal) return;
    fillClinicProfileSettingsFields();
    if (typeof renderProcSupplyEditors === 'function') renderProcSupplyEditors();
    if (typeof renderPdtPriceEditor === 'function') renderPdtPriceEditor();
    const nextTab = (tab === 'supplies' || tab === 'pdt' || tab === 'checker') ? tab : 'details';
    switchClinicSettingsTab(nextTab);
    modal.classList.remove('hidden');
}

function closeClinicSettingsModal() {
    const modal = document.getElementById('clinicSettingsModal');
    if (modal) modal.classList.add('hidden');
}

function openClinicProfileModal() {
    openClinicSettingsModal('details');
}

function closeClinicProfileModal() {
    closeClinicSettingsModal();
}

async function saveClinicProfileFromModal() {
    const save = async ({ progress }) => {
        if (progress) progress('Saving clinic details…', 0.3);
        const zonePick = clinicTimeZoneFromModal();
        if (!zonePick.ok) {
            showToast('That time zone was not recognised. Choose Brisbane, or enter a valid IANA name such as Pacific/Auckland.');
            return;
        }
        try {
            await saveClinicProfile({
                clinicName: document.getElementById('clinicProfileName')?.value,
                address: document.getElementById('clinicProfileAddress')?.value,
                phone: document.getElementById('clinicProfilePhone')?.value,
                afterHoursPhone: document.getElementById('clinicProfileAfterHours')?.value,
                email: document.getElementById('clinicProfileEmail')?.value,
                smsInfo: document.getElementById('clinicProfileSms')?.value,
                website: document.getElementById('clinicProfileWebsite')?.value,
                urgentAdvice: document.getElementById('clinicProfileUrgent')?.value,
                histoWaitGreenDays: document.getElementById('clinicHistoWaitGreenDays')?.value,
                histoWaitOrangeDays: document.getElementById('clinicHistoWaitOrangeDays')?.value,
                idleLockEnabled: !!document.getElementById('clinicIdleLockEnabled')?.checked,
                idleLockMinutes: document.getElementById('clinicIdleLockMinutes')?.value,
                dataKeepDays: document.getElementById('clinicDataKeepDays')?.value,
                timeZone: zonePick.zone
            });
            if (typeof fillClinicProfileSettingsFields === 'function') fillClinicProfileSettingsFields();
            if (typeof startVaultIdleLock === 'function' && typeof isVaultLoggedIn === 'function' && isVaultLoggedIn()) {
                startVaultIdleLock();
            }
            if (typeof updateChartChrome === 'function') updateChartChrome();
            if (typeof renderManagedLesions === 'function') renderManagedLesions();
            if (typeof renderChartLesionTree === 'function') renderChartLesionTree();
            if (typeof renderPracticeTree === 'function') renderPracticeTree();
            if (progress) progress('Clinic details saved', 1);
            showToast('Clinic settings saved.');
        } catch (err) {
            showToast(err.message || 'Could not save clinic profile.');
        }
    };
    if (typeof runBusyAction === 'function') {
        return runBusyAction('Saving clinic details…', save, {
            button: document.getElementById('clinicSettingsSaveClinicBtn'),
            buttonText: 'Saving…'
        });
    }
    return save({});
}

function clinicProfileContactLines() {
    const p = clinicProfile || emptyClinicProfile();
    const lines = [];
    if (p.clinicName) lines.push(p.clinicName);
    if (p.address) lines.push(p.address);
    if (p.phone) lines.push('Phone: ' + p.phone);
    if (p.afterHoursPhone) lines.push('After hours: ' + p.afterHoursPhone);
    if (p.email) lines.push('Email: ' + p.email);
    if (p.smsInfo) lines.push(p.smsInfo);
    if (p.website) lines.push(p.website);
    return lines;
}

function clinicProfileHasContacts() {
    return clinicProfileContactLines().length > 0;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        emptyClinicProfile,
        clinicTimeZone,
        clinicIdleLockSettings,
        clinicDataKeepSettings,
        clinicDataKeepPhrase,
        DEFAULT_IDLE_LOCK_MINUTES,
        MAX_IDLE_LOCK_MINUTES,
        DEFAULT_DATA_KEEP_DAYS,
        MAX_DATA_KEEP_DAYS
    };
}
