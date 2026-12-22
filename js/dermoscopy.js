/* Cascading analytic dermoscopy: element, subtype and arrangement, colour, distribution.
   Metaphor search maps traditional terms onto that cascade (Kittler et al., JAAD 2016;
   dermoscopedia analytic approach). */

const DERMOSCOPY_ELEMENTS = [
    { id: 'lines', label: 'Lines' },
    { id: 'pseudopods', label: 'Pseudopods' },
    { id: 'circles', label: 'Circles' },
    { id: 'clods', label: 'Clods' },
    { id: 'dots', label: 'Dots' },
    { id: 'structureless', label: 'Structureless' },
    { id: 'vessels', label: 'Vessels' }
];

const DERMOSCOPY_SUBTYPES = {
    lines: ['reticular', 'branched', 'angulated', 'parallel', 'radial', 'curved', 'perpendicular'],
    pseudopods: ['circumferential', 'peripheral', 'focal'],
    circles: ['complete', 'incomplete', 'concentric', 'white'],
    clods: ['small round or oval', 'large', 'clustered', 'concentric', 'polygonal', 'within a clod'],
    dots: ['clustered', 'disseminated', 'peripheral', 'central', 'four in a square'],
    structureless: ['zone', 'homogeneous', 'interrupted by follicular openings', 'eccentric'],
    vessels: ['dots', 'clods', 'linear', 'coiled', 'looped', 'serpentine', 'helical', 'curved', 'branched', 'radial', 'clustered', 'serpiginous']
};

const DERMOSCOPY_COLOURS = [
    'light brown', 'brown', 'dark brown', 'black', 'blue', 'blue-gray', 'gray',
    'white', 'hypopigmented', 'red', 'pink', 'purple', 'yellow', 'orange',
    'skin-coloured', 'polychromatic'
];

const DERMOSCOPY_DISTRIBUTIONS = [
    'central', 'eccentric', 'peripheral', 'circumferential', 'focal',
    'multifocal', 'symmetrical', 'asymmetrical', 'whole lesion', 'facial', 'volar'
];

const DERMOSCOPY_METAPHORS = [
    {
        term: 'arborising',
        aliases: ['arborizing', 'arborising vessels', 'arborizing vessels'],
        element: 'vessels', subtype: 'branched', colour: 'red', distribution: '',
        arrangement: '',
        descriptive: 'Vessels, branched',
        definition: 'Bright-red, sharply in focus, large vessels dividing into smaller vessels.'
    },
    {
        term: 'comma',
        aliases: ['comma vessels', 'comma vessel'],
        element: 'vessels', subtype: 'curved', colour: '', distribution: '',
        arrangement: '',
        descriptive: 'Vessels, curved',
        definition: 'Linear, curved, short vessels.'
    },
    {
        term: 'hairpin',
        aliases: ['hairpin vessels', 'looped vessels'],
        element: 'vessels', subtype: 'looped', colour: '', distribution: '',
        arrangement: '',
        descriptive: 'Vessels, looped',
        definition: 'Two parallel linear vessels forming a half-loop.'
    },
    {
        term: 'glomerular',
        aliases: ['glomerular vessels', 'coiled vessels'],
        element: 'vessels', subtype: 'coiled', colour: '', distribution: '',
        arrangement: '',
        descriptive: 'Vessels, coiled',
        definition: 'Tightly coiled vessels.'
    },
    {
        term: 'crown',
        aliases: ['crown vessels'],
        element: 'vessels', subtype: 'radial', colour: '', distribution: 'peripheral',
        arrangement: 'radiating toward the centre without crossing the midline',
        descriptive: 'Vessels, radial, peripheral',
        definition: 'Radial vessels at the periphery that radiate toward the centre and do not cross the midline.'
    },
    {
        term: 'strawberry',
        aliases: ['strawberry pattern'],
        element: 'structureless', subtype: 'interrupted by follicular openings', colour: 'red', distribution: 'facial',
        arrangement: '',
        descriptive: 'Structureless, red, interrupted by follicular openings',
        definition: 'Red structureless background interrupted by follicular openings.'
    },
    {
        term: 'leaf-like',
        aliases: ['leaflike', 'leaf like', 'leaflike areas', 'leaf-like areas'],
        element: 'lines', subtype: 'radial', colour: '', distribution: 'peripheral',
        arrangement: 'connected to a common base',
        descriptive: 'Lines, radial, connected to a common base',
        definition: 'Radial lines connected to a common off-centre base. Large clods have also been called leaf-like areas.'
    },
    {
        term: 'spoke-wheel',
        aliases: ['spoke wheel', 'spoke-wheel area', 'spoke wheel area'],
        element: 'lines', subtype: 'radial', colour: '', distribution: '',
        arrangement: 'converging to a central dot or clod',
        descriptive: 'Lines, radial, converging to a central dot or clod',
        definition: 'Radial lines converging to a central dot or clod. A clod within a clod has also been called a spoke-wheel area.'
    },
    {
        term: 'blue-gray ovoid nests',
        aliases: ['blue grey ovoid nests', 'blue-gray ovoid nest', 'ovoid nests'],
        element: 'clods', subtype: 'large', colour: 'blue-gray', distribution: '',
        arrangement: 'clustered',
        descriptive: 'Clods, blue-gray, large, clustered',
        definition: 'Well-circumscribed ovoid clods with confluent or near-confluent blue-gray pigment.'
    },
    {
        term: 'milia-like cysts',
        aliases: ['milia like cysts', 'milia-like cyst'],
        element: 'dots', subtype: 'clustered', colour: 'white', distribution: '',
        arrangement: 'clustered or disseminated; may also be clods',
        descriptive: 'Dots or clods, white, clustered or disseminated',
        definition: 'White to yellowish round structures. Small bright ones are starry; larger duller ones are cloudy.'
    },
    {
        term: 'comedo-like openings',
        aliases: ['comedo like openings', 'comedo-like opening'],
        element: 'clods', subtype: 'small round or oval', colour: 'brown', distribution: '',
        arrangement: '',
        descriptive: 'Clods, brown, yellow, or orange',
        definition: 'Round to oval keratin-filled clefts, usually brown, yellow, or orange.'
    },
    {
        term: 'pigment network',
        aliases: ['network', 'typical pigment network'],
        element: 'lines', subtype: 'reticular', colour: 'brown', distribution: '',
        arrangement: '',
        descriptive: 'Lines, reticular',
        definition: 'Reticular lines forming a network.'
    },
    {
        term: 'negative pigment network',
        aliases: ['inverse network', 'reticular depigmentation', 'negative network'],
        element: 'lines', subtype: 'reticular', colour: 'hypopigmented', distribution: '',
        arrangement: 'around brown clods',
        descriptive: 'Lines, reticular, hypopigmented, around brown clods',
        definition: 'Hypopigmented reticular lines around brown clods.'
    },
    {
        term: 'starburst',
        aliases: ['starburst pattern'],
        element: 'pseudopods', subtype: 'circumferential', colour: '', distribution: 'circumferential',
        arrangement: 'or radial lines, circumferential',
        descriptive: 'Pseudopods, circumferential, or lines, radial, circumferential',
        definition: 'Peripheral pseudopods, globules, or streaks around the whole perimeter.'
    },
    {
        term: 'blue-white veil',
        aliases: ['blue-whitish veil', 'blue white veil', 'blue whitish veil'],
        element: 'structureless', subtype: 'zone', colour: 'blue', distribution: '',
        arrangement: '',
        descriptive: 'Structureless zone, blue',
        definition: 'Blue structureless zone, often with a white haze.'
    },
    {
        term: 'pepper-like granules',
        aliases: ['peppering', 'pepper like granules', 'granularity'],
        element: 'dots', subtype: 'disseminated', colour: 'gray', distribution: '',
        arrangement: '',
        descriptive: 'Dots, gray',
        definition: 'Fine gray dots.'
    },
    {
        term: 'chrysalis',
        aliases: ['chrysalides', 'crystalline', 'shiny white streaks', 'shiny white lines'],
        element: 'lines', subtype: 'perpendicular', colour: 'white', distribution: '',
        arrangement: '',
        descriptive: 'Lines, white, perpendicular',
        definition: 'White lines seen only with polarised dermoscopy. Shiny white streaks is the preferred synonym.'
    }
];

const dermoscopyEditors = {};

function normalizeDermoscopyQuery(text) {
    return String(text || '').trim().toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ');
}

function searchDermoscopyMetaphors(query) {
    const q = normalizeDermoscopyQuery(query);
    if (!q) return DERMOSCOPY_METAPHORS.slice();
    return DERMOSCOPY_METAPHORS.filter((item) => {
        const hay = [item.term].concat(item.aliases || []).concat([item.descriptive]).join(' ').toLowerCase();
        return hay.includes(q);
    });
}

function findDermoscopyMetaphor(query) {
    const q = normalizeDermoscopyQuery(query);
    if (!q) return null;
    return DERMOSCOPY_METAPHORS.find((item) => {
        if (normalizeDermoscopyQuery(item.term) === q) return true;
        return (item.aliases || []).some((alias) => normalizeDermoscopyQuery(alias) === q);
    }) || searchDermoscopyMetaphors(q)[0] || null;
}

function composeDermoscopyFinding(finding) {
    const f = finding || {};
    const bits = [];
    if (f.element) bits.push(f.element.charAt(0).toUpperCase() + f.element.slice(1));
    if (f.subtype) bits.push(f.subtype);
    if (f.arrangement) bits.push(f.arrangement);
    if (f.colour) bits.push('colour ' + f.colour);
    if (f.distribution) bits.push(f.distribution);
    let text = bits.join(', ');
    if (f.metaphor) text += ' (' + f.metaphor + ')';
    return text;
}

function dermoscopyEditorState(hostId) {
    if (!dermoscopyEditors[hostId]) {
        dermoscopyEditors[hostId] = { findings: [], note: '', draft: emptyDermoscopyDraft() };
    }
    return dermoscopyEditors[hostId];
}

function emptyDermoscopyDraft() {
    return { element: '', subtype: '', arrangement: '', colour: '', distribution: '', metaphor: '' };
}

function parseSavedDermoscopy(text) {
    const raw = String(text || '').trim();
    if (!raw || raw === 'Unspecified') return { findings: [], note: '' };
    const parts = raw.split(/\s*;\s*/).map((part) => part.trim()).filter(Boolean);
    const findings = [];
    const leftover = [];
    parts.forEach((part) => {
        const metaphor = DERMOSCOPY_METAPHORS.find((item) => part.toLowerCase().includes('(' + item.term + ')'));
        const element = DERMOSCOPY_ELEMENTS.find((item) => part.toLowerCase().startsWith(item.label.toLowerCase() + ','));
        if (element || metaphor) {
            findings.push({
                element: element ? element.id : (metaphor ? metaphor.element : ''),
                subtype: '',
                arrangement: '',
                colour: '',
                distribution: '',
                metaphor: metaphor ? metaphor.term : '',
                text: part
            });
        } else leftover.push(part);
    });
    return { findings, note: leftover.join('; ') };
}

function dermoscopySavedText(state) {
    const lines = (state.findings || []).map((item) => item.text || composeDermoscopyFinding(item)).filter(Boolean);
    if (state.note) lines.push(state.note);
    return lines.join('; ');
}

function syncDermoscopyHidden(hostId, hiddenId) {
    const hidden = document.getElementById(hiddenId);
    if (!hidden) return;
    hidden.value = dermoscopySavedText(dermoscopyEditorState(hostId));
}

function optionHtml(values, selected, blank) {
    const opts = ['<option value="">' + blank + '</option>'];
    values.forEach((value) => {
        const label = typeof value === 'string' ? value : value.label;
        const id = typeof value === 'string' ? value : value.id;
        opts.push('<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' + label + '</option>');
    });
    return opts.join('');
}

function renderDermoscopyEditor(hostId, hiddenId, options) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const state = dermoscopyEditorState(hostId);
    const disabled = options && options.disabled ? ' disabled' : '';
    const draft = state.draft;
    const subtypes = DERMOSCOPY_SUBTYPES[draft.element] || [];
    const chips = (state.findings || []).map((item, index) => (
        '<span class="dermoscopy-chip">' + escapeDermoscopy(item.text || composeDermoscopyFinding(item))
        + (disabled ? '' : '<button type="button" data-dermoscopy-remove="' + index + '" aria-label="Remove finding">×</button>')
        + '</span>'
    )).join('');
    host.innerHTML = `
        <div class="dermoscopy-editor">
            <p class="text-[11px] text-slate-500">Describe the lesion in order: primary element, then subtype and arrangement, then colour, then distribution. Search a traditional term to fill that cascade.</p>
            <label class="dermoscopy-step"><span>Metaphor search</span>
                <input type="search" class="w-full text-sm p-2 border border-slate-300 rounded-lg" data-dermoscopy-search placeholder="e.g. arborising, spoke-wheel, chrysalis"${disabled} autocomplete="off">
            </label>
            <div class="dermoscopy-suggest hidden" data-dermoscopy-suggest></div>
            <div class="dermoscopy-map hidden" data-dermoscopy-map></div>
            <div class="dermoscopy-cascade">
                <label class="dermoscopy-step"><span>1. Primary element</span>
                    <select class="w-full text-sm p-2 border border-slate-300 rounded-lg bg-white" data-dermoscopy-element${disabled}>${optionHtml(DERMOSCOPY_ELEMENTS, draft.element, 'Choose element')}</select>
                </label>
                <label class="dermoscopy-step"><span>2. Subtype and arrangement</span>
                    <select class="w-full text-sm p-2 border border-slate-300 rounded-lg bg-white" data-dermoscopy-subtype${disabled}>${optionHtml(subtypes, draft.subtype, draft.element ? 'Choose subtype' : 'Choose an element first')}</select>
                </label>
                <label class="dermoscopy-step"><span>Arrangement detail</span>
                    <input type="text" class="w-full text-sm p-2 border border-slate-300 rounded-lg" data-dermoscopy-arrangement value="${escapeDermoscopy(draft.arrangement)}" placeholder="e.g. connected to a common base"${disabled}>
                </label>
                <label class="dermoscopy-step"><span>3. Colour</span>
                    <select class="w-full text-sm p-2 border border-slate-300 rounded-lg bg-white" data-dermoscopy-colour${disabled}>${optionHtml(DERMOSCOPY_COLOURS, draft.colour, 'Choose colour')}</select>
                </label>
                <label class="dermoscopy-step"><span>4. Distribution</span>
                    <select class="w-full text-sm p-2 border border-slate-300 rounded-lg bg-white" data-dermoscopy-distribution${disabled}>${optionHtml(DERMOSCOPY_DISTRIBUTIONS, draft.distribution, 'Choose distribution')}</select>
                </label>
            </div>
            ${disabled ? '' : '<button type="button" class="self-start px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-white" data-dermoscopy-add>Add finding</button>'}
            <div class="dermoscopy-findings" data-dermoscopy-findings>${chips}</div>
            <label class="dermoscopy-step"><span>Additional note</span>
                <input type="text" class="w-full text-sm p-2 border border-slate-300 rounded-lg" data-dermoscopy-note value="${escapeDermoscopy(state.note)}" placeholder="Optional extra description"${disabled}>
            </label>
        </div>`;
    bindDermoscopyEditor(hostId, hiddenId, options);
    syncDermoscopyHidden(hostId, hiddenId);
}

function escapeDermoscopy(value) {
    return String(value || '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function applyMetaphorToDraft(state, metaphor) {
    if (!metaphor) return;
    state.draft = {
        element: metaphor.element,
        subtype: metaphor.subtype,
        arrangement: metaphor.arrangement || '',
        colour: metaphor.colour || '',
        distribution: metaphor.distribution || '',
        metaphor: metaphor.term
    };
}

function bindDermoscopyEditor(hostId, hiddenId, options) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const state = dermoscopyEditorState(hostId);
    const search = host.querySelector('[data-dermoscopy-search]');
    const suggest = host.querySelector('[data-dermoscopy-suggest]');
    const map = host.querySelector('[data-dermoscopy-map]');
    const showMap = (metaphor) => {
        if (!map) return;
        if (!metaphor) {
            map.classList.add('hidden');
            map.textContent = '';
            return;
        }
        map.classList.remove('hidden');
        map.textContent = metaphor.term + ' → ' + metaphor.descriptive + '. ' + metaphor.definition;
    };
    const paintSuggest = (query) => {
        if (!suggest) return;
        const hits = searchDermoscopyMetaphors(query).slice(0, 8);
        if (!hits.length) {
            suggest.classList.add('hidden');
            suggest.innerHTML = '';
            return;
        }
        suggest.classList.remove('hidden');
        suggest.innerHTML = hits.map((item) => (
            '<button type="button" data-dermoscopy-metaphor="' + escapeDermoscopy(item.term) + '"><strong>'
            + escapeDermoscopy(item.term) + '</strong> → ' + escapeDermoscopy(item.descriptive) + '</button>'
        )).join('');
    };
    if (search) {
        search.addEventListener('input', () => paintSuggest(search.value));
        search.addEventListener('focus', () => paintSuggest(search.value));
        search.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            const hit = findDermoscopyMetaphor(search.value);
            if (!hit) return;
            applyMetaphorToDraft(state, hit);
            renderDermoscopyEditor(hostId, hiddenId, options);
            const nextMap = document.getElementById(hostId)?.querySelector('[data-dermoscopy-map]');
            if (nextMap) {
                nextMap.classList.remove('hidden');
                nextMap.textContent = hit.term + ' → ' + hit.descriptive + '. ' + hit.definition;
            }
        });
    }
    if (suggest) {
        suggest.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-dermoscopy-metaphor]');
            if (!btn) return;
            const hit = findDermoscopyMetaphor(btn.getAttribute('data-dermoscopy-metaphor'));
            applyMetaphorToDraft(state, hit);
            renderDermoscopyEditor(hostId, hiddenId, options);
            const nextMap = document.getElementById(hostId)?.querySelector('[data-dermoscopy-map]');
            if (nextMap && hit) {
                nextMap.classList.remove('hidden');
                nextMap.textContent = hit.term + ' → ' + hit.descriptive + '. ' + hit.definition;
            }
        });
    }
    const element = host.querySelector('[data-dermoscopy-element]');
    if (element) {
        element.addEventListener('change', () => {
            state.draft.element = element.value;
            state.draft.subtype = '';
            state.draft.metaphor = '';
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    }
    const subtype = host.querySelector('[data-dermoscopy-subtype]');
    if (subtype) subtype.addEventListener('change', () => { state.draft.subtype = subtype.value; });
    const arrangement = host.querySelector('[data-dermoscopy-arrangement]');
    if (arrangement) arrangement.addEventListener('input', () => { state.draft.arrangement = arrangement.value.trim(); });
    const colour = host.querySelector('[data-dermoscopy-colour]');
    if (colour) colour.addEventListener('change', () => { state.draft.colour = colour.value; });
    const distribution = host.querySelector('[data-dermoscopy-distribution]');
    if (distribution) distribution.addEventListener('change', () => { state.draft.distribution = distribution.value; });
    const note = host.querySelector('[data-dermoscopy-note]');
    if (note) {
        note.addEventListener('input', () => {
            state.note = note.value.trim();
            syncDermoscopyHidden(hostId, hiddenId);
        });
    }
    const add = host.querySelector('[data-dermoscopy-add]');
    if (add) {
        add.addEventListener('click', () => {
            if (!state.draft.element) {
                if (typeof showToast === 'function') showToast('Choose the primary element first.');
                return;
            }
            state.findings.push({
                ...state.draft,
                text: composeDermoscopyFinding(state.draft)
            });
            state.draft = emptyDermoscopyDraft();
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    }
    host.querySelectorAll('[data-dermoscopy-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const index = Number(btn.getAttribute('data-dermoscopy-remove'));
            state.findings.splice(index, 1);
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    });
    if (state.draft.metaphor) showMap(findDermoscopyMetaphor(state.draft.metaphor));
}

function mountDermoscopyEditor(hostId, hiddenId, savedText, options) {
    const parsed = parseSavedDermoscopy(savedText);
    dermoscopyEditors[hostId] = {
        findings: parsed.findings,
        note: parsed.note,
        draft: emptyDermoscopyDraft()
    };
    renderDermoscopyEditor(hostId, hiddenId, options || {});
}

function collectDermoscopyText(hiddenId) {
    const hidden = document.getElementById(hiddenId);
    const hostId = hiddenId === 'inspLesionDermoscopy' ? 'inspLesionDermoscopyEditor' : 'lesionDermoscopyEditor';
    const state = dermoscopyEditors[hostId];
    if (state && state.draft && state.draft.element) {
        const text = composeDermoscopyFinding(state.draft);
        if (text && !(state.findings || []).some((item) => item.text === text)) {
            state.findings.push({ ...state.draft, text });
            state.draft = emptyDermoscopyDraft();
        }
        syncDermoscopyHidden(hostId, hiddenId);
    }
    return hidden ? String(hidden.value || '').trim() : '';
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        DERMOSCOPY_ELEMENTS,
        DERMOSCOPY_METAPHORS,
        searchDermoscopyMetaphors,
        findDermoscopyMetaphor,
        composeDermoscopyFinding
    };
}
