/* Cascading dermoscopy findings. Metaphor search auto-selects Martin's analytic mapping. */

const DERMOSCOPY_ELEMENTS = [
    { id: 'lines', label: 'Lines' },
    { id: 'pseudopods', label: 'Pseudopods' },
    { id: 'circles', label: 'Circles' },
    { id: 'clods', label: 'Clods' },
    { id: 'dots', label: 'Dots' },
    { id: 'structureless', label: 'Structureless' },
    { id: 'vessels', label: 'Vessels' }
];

const DERMOSCOPY_LINE_SUBTYPES = ['Reticular', 'Branched', 'Parallel', 'Radial', 'Curved', 'Angulated'];
const DERMOSCOPY_VESSEL_MORPH = ['Dots', 'Clods', 'Linear'];
const DERMOSCOPY_LINEAR_TYPES = ['Straight', 'Looped', 'Curved', 'Serpentine', 'Helical', 'Coiled'];
const DERMOSCOPY_VESSEL_ARRANGEMENTS = ['Random', 'Clustered', 'Serpiginous', 'Linear', 'Centered', 'Radial', 'Reticular', 'Branched'];
const DERMOSCOPY_COLOURS = [
    'Black', 'Dark Brown', 'Light Brown', 'Gray', 'Blue', 'Red', 'Purple',
    'Orange', 'Yellow', 'White', 'Skin-colored'
];
const DERMOSCOPY_DISTRIBUTIONS = [
    'Symmetrical', 'Asymmetrical', 'Focal', 'Multifocal', 'Diffuse', 'Peripheral', 'Central'
];

const DERMOSCOPY_METAPHORS = [
    {
        term: 'Arborising vessels',
        aliases: ['arborising', 'arborizing', 'arborising vessels', 'arborizing vessels'],
        mapping: 'Vessels: Linear, serpentine, branched (red)',
        elements: ['vessels'],
        vesselMorph: ['Linear'],
        linearTypes: ['Serpentine'],
        vesselArrangements: ['Branched'],
        colours: ['Red']
    },
    {
        term: 'Comma vessels',
        aliases: ['comma', 'comma vessels', 'comma vessel'],
        mapping: 'Vessels: Linear, curved (red)',
        elements: ['vessels'],
        vesselMorph: ['Linear'],
        linearTypes: ['Curved'],
        colours: ['Red']
    },
    {
        term: 'Hairpin vessels',
        aliases: ['hairpin', 'hairpin vessels'],
        mapping: 'Vessels: Linear, looped (red)',
        elements: ['vessels'],
        vesselMorph: ['Linear'],
        linearTypes: ['Looped'],
        colours: ['Red']
    },
    {
        term: 'Glomerular vessels',
        aliases: ['glomerular', 'glomerular vessels'],
        mapping: 'Vessels: Linear, coiled, clustered (red)',
        elements: ['vessels'],
        vesselMorph: ['Linear'],
        linearTypes: ['Coiled'],
        vesselArrangements: ['Clustered'],
        colours: ['Red']
    },
    {
        term: 'Crown vessels',
        aliases: ['crown', 'crown vessels'],
        mapping: 'Vessels: Linear, curved, radial (peripheral)',
        elements: ['vessels'],
        vesselMorph: ['Linear'],
        linearTypes: ['Curved'],
        vesselArrangements: ['Radial'],
        distributions: ['Peripheral']
    },
    {
        term: 'Strawberry pattern',
        aliases: ['strawberry', 'strawberry pattern'],
        mapping: 'Structureless (red) interrupted by follicular openings / white circles',
        elements: ['structureless', 'circles'],
        colours: ['Red', 'White']
    },
    {
        term: 'Leaf-like areas',
        aliases: ['leaf-like', 'leaflike', 'leaf like', 'leaf-like areas', 'leaflike areas'],
        mapping: 'Lines: Radial, connected to a common base (brown/gray)',
        elements: ['lines'],
        lineSubtypes: ['Radial'],
        colours: ['Dark Brown', 'Gray']
    },
    {
        term: 'Spoke-wheel areas',
        aliases: ['spoke-wheel', 'spoke wheel', 'spoke-wheel areas', 'spoke wheel areas'],
        mapping: 'Lines: Radial, converging to a central dot/clod (brown/gray)',
        elements: ['lines'],
        lineSubtypes: ['Radial'],
        colours: ['Dark Brown', 'Gray']
    },
    {
        term: 'Blue-gray ovoid nests',
        aliases: ['blue-gray ovoid nests', 'blue grey ovoid nests', 'blue-gray ovoid nest', 'ovoid nests'],
        mapping: 'Clods: Large, well-circumscribed (blue or gray)',
        elements: ['clods'],
        colours: ['Blue', 'Gray']
    },
    {
        term: 'Milia-like cysts',
        aliases: ['milia-like cysts', 'milia like cysts', 'milia-like cyst'],
        mapping: 'Clods: Small, round (white or yellow)',
        elements: ['clods'],
        colours: ['White', 'Yellow']
    },
    {
        term: 'Comedo-like openings',
        aliases: ['comedo-like openings', 'comedo like openings', 'comedo-like opening'],
        mapping: 'Clods: Well-circumscribed (yellow, orange, or brown)',
        elements: ['clods'],
        colours: ['Yellow', 'Orange', 'Dark Brown']
    },
    {
        term: 'Pigment network',
        aliases: ['pigment network', 'network', 'typical pigment network'],
        mapping: 'Lines: Reticular (brown)',
        elements: ['lines'],
        lineSubtypes: ['Reticular'],
        colours: ['Dark Brown']
    },
    {
        term: 'Negative pigment network',
        aliases: ['negative pigment network', 'inverse network', 'reticular depigmentation', 'negative network'],
        mapping: 'Lines: Reticular (white/hypopigmented) surrounding brown clods',
        elements: ['lines', 'clods'],
        lineSubtypes: ['Reticular'],
        colours: ['White', 'Dark Brown']
    },
    {
        term: 'Starburst pattern',
        aliases: ['starburst', 'starburst pattern'],
        mapping: 'Lines: Radial OR Pseudopods, circumferential (peripheral)',
        elements: ['lines', 'pseudopods'],
        lineSubtypes: ['Radial'],
        distributions: ['Peripheral']
    },
    {
        term: 'Blue-white veil',
        aliases: ['blue-white veil', 'blue-whitish veil', 'blue white veil', 'blue whitish veil'],
        mapping: 'Structureless (blue) overlying clinically raised area',
        elements: ['structureless'],
        colours: ['Blue']
    },
    {
        term: 'Pepper-like granules',
        aliases: ['pepper-like granules', 'peppering', 'pepper like granules', 'granularity'],
        mapping: 'Dots: Multiple, clustered (gray)',
        elements: ['dots'],
        colours: ['Gray'],
        distributions: ['Multifocal']
    },
    {
        term: 'Chrysalis / Shiny white streaks',
        aliases: ['chrysalis', 'chrysalides', 'crystalline', 'shiny white streaks', 'shiny white lines'],
        mapping: 'Lines: Short, straight, orthogonal/perpendicular (white, polarized)',
        elements: ['lines'],
        colours: ['White']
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
        const hay = [item.term].concat(item.aliases || []).concat([item.mapping]).join(' ').toLowerCase();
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

function emptyDermoscopyDraft() {
    return {
        elements: [],
        lineSubtypes: [],
        vesselMorph: [],
        linearTypes: [],
        vesselArrangements: [],
        colours: [],
        distributions: [],
        metaphor: '',
        mapping: ''
    };
}

function listText(values) {
    return (values || []).filter(Boolean).join(', ');
}

function composeDermoscopyFinding(finding) {
    const f = finding || {};
    const bits = [];
    const elements = f.elements || (f.element ? [f.element] : []);
    elements.forEach((id) => {
        const item = DERMOSCOPY_ELEMENTS.find((entry) => entry.id === id);
        bits.push(item ? item.label : id);
    });
    if (f.lineSubtypes && f.lineSubtypes.length) bits.push('Lines: ' + listText(f.lineSubtypes));
    if (f.vesselMorph && f.vesselMorph.length) bits.push('Vessels: ' + listText(f.vesselMorph));
    if (f.linearTypes && f.linearTypes.length) bits.push(listText(f.linearTypes));
    if (f.vesselArrangements && f.vesselArrangements.length) bits.push('Arrangement: ' + listText(f.vesselArrangements));
    if (f.colours && f.colours.length) bits.push('Colour: ' + listText(f.colours));
    else if (f.colour) bits.push('Colour: ' + f.colour);
    if (f.distributions && f.distributions.length) bits.push(listText(f.distributions));
    else if (f.distribution) bits.push(f.distribution);
    let text = bits.join('; ');
    if (f.metaphor) text += ' (' + f.metaphor + ')';
    if (f.mapping) text += ' — ' + f.mapping;
    return text;
}

function dermoscopyEditorState(hostId) {
    if (!dermoscopyEditors[hostId]) {
        dermoscopyEditors[hostId] = { findings: [], note: '', draft: emptyDermoscopyDraft() };
    }
    return dermoscopyEditors[hostId];
}

function parseSavedDermoscopy(text) {
    const raw = String(text || '').trim();
    if (!raw || raw === 'Unspecified') return { findings: [], note: '' };
    const parts = raw.split(/\s*;\s*/).map((part) => part.trim()).filter(Boolean);
    const findings = [];
    const leftover = [];
    parts.forEach((part) => {
        const metaphor = DERMOSCOPY_METAPHORS.find((item) => part.toLowerCase().includes(item.term.toLowerCase()));
        const known = DERMOSCOPY_ELEMENTS.some((item) => part.toLowerCase().includes(item.label.toLowerCase()));
        if (metaphor || known) {
            findings.push({ text: part, metaphor: metaphor ? metaphor.term : '' });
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

function escapeDermoscopy(value) {
    return String(value || '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function checkGroupHtml(name, values, selected, disabled) {
    const chosen = new Set(selected || []);
    return '<div class="dermoscopy-checks">' + values.map((value) => {
        const id = typeof value === 'string' ? value : value.id;
        const label = typeof value === 'string' ? value : value.label;
        return '<label class="dermoscopy-check"><input type="checkbox" data-dermoscopy-' + name + ' value="'
            + escapeDermoscopy(id) + '"' + (chosen.has(id) ? ' checked' : '') + disabled + '> '
            + escapeDermoscopy(label) + '</label>';
    }).join('') + '</div>';
}

function checkedValues(host, name) {
    return Array.from(host.querySelectorAll('[data-dermoscopy-' + name + ']:checked')).map((input) => input.value);
}

function renderDermoscopyEditor(hostId, hiddenId, options) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const state = dermoscopyEditorState(hostId);
    const disabled = options && options.disabled ? ' disabled' : '';
    const draft = state.draft;
    const hasElement = (draft.elements || []).length > 0;
    const showLines = (draft.elements || []).includes('lines');
    const showVessels = (draft.elements || []).includes('vessels');
    const showLinear = showVessels && (draft.vesselMorph || []).includes('Linear');
    const chips = (state.findings || []).map((item, index) => (
        '<span class="dermoscopy-chip">' + escapeDermoscopy(item.text || composeDermoscopyFinding(item))
        + (disabled ? '' : '<button type="button" data-dermoscopy-remove="' + index + '" aria-label="Remove finding">×</button>')
        + '</span>'
    )).join('');
    host.innerHTML = `
        <div class="dermoscopy-editor">
            <p class="text-[11px] text-slate-500">Select one or more primary elements. Lines and vessels then open their subtype and arrangement. Colour and distribution follow. Search a traditional term to fill the cascade.</p>
            <label class="dermoscopy-step"><span>Metaphor search</span>
                <input type="search" class="w-full text-sm p-2 border border-slate-300 rounded-lg" data-dermoscopy-search placeholder="e.g. arborising vessels, spoke-wheel areas, chrysalis"${disabled} autocomplete="off">
            </label>
            <div class="dermoscopy-suggest hidden" data-dermoscopy-suggest></div>
            <div class="dermoscopy-map hidden" data-dermoscopy-map></div>
            <div class="dermoscopy-step"><span>1. Primary element</span>${checkGroupHtml('element', DERMOSCOPY_ELEMENTS, draft.elements, disabled)}</div>
            ${showLines ? '<div class="dermoscopy-step"><span>2. Lines subtype</span>' + checkGroupHtml('line', DERMOSCOPY_LINE_SUBTYPES, draft.lineSubtypes, disabled) + '</div>' : ''}
            ${showVessels ? '<div class="dermoscopy-step"><span>2. Vessels</span>' + checkGroupHtml('vessel', DERMOSCOPY_VESSEL_MORPH, draft.vesselMorph, disabled) + '</div>' : ''}
            ${showLinear ? '<div class="dermoscopy-step"><span>Linear vessels</span>' + checkGroupHtml('linear', DERMOSCOPY_LINEAR_TYPES, draft.linearTypes, disabled) + '</div>' : ''}
            ${showVessels ? '<div class="dermoscopy-step"><span>Vessel arrangement</span>' + checkGroupHtml('arrangement', DERMOSCOPY_VESSEL_ARRANGEMENTS, draft.vesselArrangements, disabled) + '</div>' : ''}
            ${hasElement ? '<div class="dermoscopy-step"><span>3. Colour</span>' + checkGroupHtml('colour', DERMOSCOPY_COLOURS, draft.colours, disabled) + '</div>' : ''}
            ${hasElement ? '<div class="dermoscopy-step"><span>4. Distribution</span>' + checkGroupHtml('distribution', DERMOSCOPY_DISTRIBUTIONS, draft.distributions, disabled) + '</div>' : ''}
            ${disabled ? '' : '<button type="button" class="self-start px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-white" data-dermoscopy-add>Add finding</button>'}
            <div class="dermoscopy-findings" data-dermoscopy-findings>${chips}</div>
            <label class="dermoscopy-step"><span>Additional note</span>
                <input type="text" class="w-full text-sm p-2 border border-slate-300 rounded-lg" data-dermoscopy-note value="${escapeDermoscopy(state.note)}" placeholder="Optional extra description"${disabled}>
            </label>
        </div>`;
    bindDermoscopyEditor(hostId, hiddenId, options);
    syncDermoscopyHidden(hostId, hiddenId);
}

function applyMetaphorToDraft(state, metaphor) {
    if (!metaphor) return;
    state.draft = {
        elements: (metaphor.elements || []).slice(),
        lineSubtypes: (metaphor.lineSubtypes || []).slice(),
        vesselMorph: (metaphor.vesselMorph || []).slice(),
        linearTypes: (metaphor.linearTypes || []).slice(),
        vesselArrangements: (metaphor.vesselArrangements || []).slice(),
        colours: (metaphor.colours || []).slice(),
        distributions: (metaphor.distributions || []).slice(),
        metaphor: metaphor.term,
        mapping: metaphor.mapping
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
        map.textContent = metaphor.term + ' → ' + metaphor.mapping;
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
            + escapeDermoscopy(item.term) + '</strong> → ' + escapeDermoscopy(item.mapping) + '</button>'
        )).join('');
    };
    const chooseMetaphor = (query) => {
        const hit = findDermoscopyMetaphor(query);
        if (!hit) return;
        applyMetaphorToDraft(state, hit);
        renderDermoscopyEditor(hostId, hiddenId, options);
        const nextMap = document.getElementById(hostId)?.querySelector('[data-dermoscopy-map]');
        if (nextMap) {
            nextMap.classList.remove('hidden');
            nextMap.textContent = hit.term + ' → ' + hit.mapping;
        }
    };
    if (search) {
        search.addEventListener('input', () => paintSuggest(search.value));
        search.addEventListener('focus', () => paintSuggest(search.value));
        search.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            chooseMetaphor(search.value);
        });
    }
    if (suggest) {
        suggest.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-dermoscopy-metaphor]');
            if (!btn) return;
            chooseMetaphor(btn.getAttribute('data-dermoscopy-metaphor'));
        });
    }
    const refreshDraft = () => {
        state.draft.elements = checkedValues(host, 'element');
        state.draft.lineSubtypes = checkedValues(host, 'line');
        state.draft.vesselMorph = checkedValues(host, 'vessel');
        state.draft.linearTypes = checkedValues(host, 'linear');
        state.draft.vesselArrangements = checkedValues(host, 'arrangement');
        state.draft.colours = checkedValues(host, 'colour');
        state.draft.distributions = checkedValues(host, 'distribution');
        if (!state.draft.elements.includes('lines')) state.draft.lineSubtypes = [];
        if (!state.draft.elements.includes('vessels')) {
            state.draft.vesselMorph = [];
            state.draft.linearTypes = [];
            state.draft.vesselArrangements = [];
        } else if (!state.draft.vesselMorph.includes('Linear')) {
            state.draft.linearTypes = [];
        }
    };
    host.querySelectorAll('[data-dermoscopy-element], [data-dermoscopy-vessel]').forEach((input) => {
        input.addEventListener('change', () => {
            refreshDraft();
            state.draft.metaphor = '';
            state.draft.mapping = '';
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    });
    host.querySelectorAll('[data-dermoscopy-line], [data-dermoscopy-linear], [data-dermoscopy-arrangement], [data-dermoscopy-colour], [data-dermoscopy-distribution]').forEach((input) => {
        input.addEventListener('change', refreshDraft);
    });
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
            refreshDraft();
            if (!(state.draft.elements || []).length) {
                if (typeof showToast === 'function') showToast('Choose at least one primary element.');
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
    const host = document.getElementById(hostId);
    if (state && host) {
        state.draft.elements = checkedValues(host, 'element');
        state.draft.lineSubtypes = checkedValues(host, 'line');
        state.draft.vesselMorph = checkedValues(host, 'vessel');
        state.draft.linearTypes = checkedValues(host, 'linear');
        state.draft.vesselArrangements = checkedValues(host, 'arrangement');
        state.draft.colours = checkedValues(host, 'colour');
        state.draft.distributions = checkedValues(host, 'distribution');
    }
    if (state && state.draft && (state.draft.elements || []).length) {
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
        DERMOSCOPY_LINE_SUBTYPES,
        DERMOSCOPY_VESSEL_MORPH,
        DERMOSCOPY_LINEAR_TYPES,
        DERMOSCOPY_VESSEL_ARRANGEMENTS,
        DERMOSCOPY_COLOURS,
        DERMOSCOPY_DISTRIBUTIONS,
        DERMOSCOPY_METAPHORS,
        searchDermoscopyMetaphors,
        findDermoscopyMetaphor,
        composeDermoscopyFinding,
        applyMetaphorToDraft,
        emptyDermoscopyDraft
    };
}
