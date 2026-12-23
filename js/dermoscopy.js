/* Text-first dermoscopy findings. Recognised metaphors and analytic terms become chips.
   The cascade stays available to correct a mapping. The saved value is the readable text. */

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
        aliases: ['comma vessels', 'comma vessel'],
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
        aliases: ['crown vessels', 'crown vessel'],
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
        aliases: ['pigment network', 'typical pigment network'],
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
        elements: [],
        lineSubtypes: [],
        distributions: ['Peripheral'],
        choiceRequired: true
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

const DERMOSCOPY_BLOCKED_ALIASES = ['comma', 'network', 'crown'];

const dermoscopyEditors = {};

function normalizeDermoscopyQuery(text) {
    return String(text || '').trim().toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ');
}

function escapeDermoscopyRegExp(text) {
    return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function dermoscopyPhrasePattern(phrase) {
    const parts = normalizeDermoscopyQuery(phrase).split(' ').filter(Boolean).map(escapeDermoscopyRegExp);
    if (!parts.length) return null;
    return new RegExp('\\b' + parts.join('[\\s-]+') + '\\b', 'i');
}

function metaphorSearchPhrases() {
    const phrases = [];
    DERMOSCOPY_METAPHORS.forEach((item) => {
        [item.term].concat(item.aliases || []).forEach((alias) => {
            const norm = normalizeDermoscopyQuery(alias);
            if (!norm || DERMOSCOPY_BLOCKED_ALIASES.includes(norm)) return;
            phrases.push({ alias: norm, metaphor: item });
        });
    });
    phrases.sort((a, b) => b.alias.length - a.alias.length);
    return phrases;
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
    if (!q || DERMOSCOPY_BLOCKED_ALIASES.includes(q)) return null;
    return DERMOSCOPY_METAPHORS.find((item) => {
        if (normalizeDermoscopyQuery(item.term) === q) return true;
        return (item.aliases || []).some((alias) => normalizeDermoscopyQuery(alias) === q);
    }) || null;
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
        mapping: '',
        choiceRequired: false
    };
}

function listText(values) {
    return (values || []).filter(Boolean).join(', ');
}

function uniqueList(values) {
    const seen = new Set();
    const out = [];
    (values || []).forEach((value) => {
        if (!value || seen.has(value)) return;
        seen.add(value);
        out.push(value);
    });
    return out;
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
    if (f.metaphor) text += (text ? ' ' : '') + '(' + f.metaphor + ')';
    if (f.mapping) text += (text ? ' — ' : '') + f.mapping;
    return text;
}

function chipFromMetaphor(metaphor, source) {
    return {
        source: source || metaphor.term,
        metaphor: metaphor.term,
        mapping: metaphor.mapping,
        elements: (metaphor.elements || []).slice(),
        lineSubtypes: (metaphor.lineSubtypes || []).slice(),
        vesselMorph: (metaphor.vesselMorph || []).slice(),
        linearTypes: (metaphor.linearTypes || []).slice(),
        vesselArrangements: (metaphor.vesselArrangements || []).slice(),
        colours: (metaphor.colours || []).slice(),
        distributions: (metaphor.distributions || []).slice(),
        choiceRequired: !!metaphor.choiceRequired
    };
}

function colourFromToken(token) {
    const q = normalizeDermoscopyQuery(token);
    if (q === 'brown' || q === 'dark brown') return ['Dark Brown'];
    if (q === 'light brown') return ['Light Brown'];
    if (q === 'grey' || q === 'gray') return ['Gray'];
    if (q === 'blue grey' || q === 'blue gray' || q === 'blue-gray' || q === 'blue-grey') return ['Blue', 'Gray'];
    if (q === 'skin colored' || q === 'skin coloured' || q === 'skin-colored' || q === 'skin-coloured') return ['Skin-colored'];
    const hit = DERMOSCOPY_COLOURS.find((colour) => normalizeDermoscopyQuery(colour) === q);
    return hit ? [hit] : [];
}

function parseAnalyticTerms(text) {
    const draft = emptyDermoscopyDraft();
    let rest = ' ' + String(text || '') + ' ';
    const take = (phrase) => {
        const pattern = dermoscopyPhrasePattern(phrase);
        if (!pattern || !pattern.test(rest)) return false;
        rest = rest.replace(pattern, ' ');
        return true;
    };
    ['dark brown', 'light brown', 'blue-gray', 'blue gray', 'blue-grey', 'blue grey', 'skin-colored', 'skin colored', 'skin-coloured', 'skin coloured'].forEach((phrase) => {
        if (take(phrase)) draft.colours = uniqueList(draft.colours.concat(colourFromToken(phrase)));
    });
    DERMOSCOPY_COLOURS.concat(['brown', 'grey']).forEach((phrase) => {
        if (take(phrase)) draft.colours = uniqueList(draft.colours.concat(colourFromToken(phrase)));
    });
    DERMOSCOPY_DISTRIBUTIONS.forEach((phrase) => {
        if (take(phrase)) draft.distributions.push(phrase);
    });
    const mentionsVessels = /\bvessels?\b/i.test(rest) || /\bvessel\b/i.test(text);
    DERMOSCOPY_LINEAR_TYPES.forEach((phrase) => {
        if (take(phrase)) {
            draft.linearTypes.push(phrase);
            draft.vesselMorph = uniqueList(draft.vesselMorph.concat(['Linear']));
            draft.elements = uniqueList(draft.elements.concat(['vessels']));
        }
    });
    DERMOSCOPY_LINE_SUBTYPES.forEach((phrase) => {
        if (!take(phrase)) return;
        if (mentionsVessels && !/\blines?\b/i.test(text)) draft.vesselArrangements.push(phrase);
        else {
            draft.lineSubtypes.push(phrase);
            draft.elements = uniqueList(draft.elements.concat(['lines']));
        }
    });
    DERMOSCOPY_VESSEL_ARRANGEMENTS.forEach((phrase) => {
        if (take(phrase)) {
            draft.vesselArrangements.push(phrase);
            draft.elements = uniqueList(draft.elements.concat(['vessels']));
        }
    });
    if (take('linear') || take('vessels') || take('vessel')) {
        draft.elements = uniqueList(draft.elements.concat(['vessels']));
        if (/\blinear\b/i.test(text)) draft.vesselMorph = uniqueList(draft.vesselMorph.concat(['Linear']));
    }
    DERMOSCOPY_ELEMENTS.forEach((item) => {
        if (item.id === 'vessels') return;
        if (take(item.label) || take(item.id)) draft.elements = uniqueList(draft.elements.concat([item.id]));
    });
    if (draft.elements.includes('vessels')) {
        if (draft.elements.includes('dots') && !/\bdots\b/i.test(text.replace(/vessel[s]?/ig, ''))) {
            /* keep dots as an element unless the clause is only about vessels */
        }
        if (/\bvessel/.test(normalizeDermoscopyQuery(text)) && /\bdots\b/i.test(text)) {
            draft.vesselMorph = uniqueList(draft.vesselMorph.concat(['Dots']));
            draft.elements = draft.elements.filter((id) => id !== 'dots');
        }
        if (/\bvessel/.test(normalizeDermoscopyQuery(text)) && /\bclods\b/i.test(text)) {
            draft.vesselMorph = uniqueList(draft.vesselMorph.concat(['Clods']));
            draft.elements = draft.elements.filter((id) => id !== 'clods');
        }
    }
    const leftover = rest.replace(/[^a-z0-9]+/gi, ' ').trim();
    const recognised = draft.elements.length || draft.lineSubtypes.length || draft.vesselMorph.length
        || draft.linearTypes.length || draft.vesselArrangements.length || draft.colours.length || draft.distributions.length;
    return { draft, leftover, recognised: !!recognised };
}

function splitDermoscopyClauses(text) {
    return String(text || '')
        .split(/\n+|;(?![^[]*\])|,(?![^[]*\])|\band\b|\bplus\b/i)
        .map((part) => part.trim())
        .filter(Boolean);
}

function findMetaphorSpans(text) {
    const spans = [];
    metaphorSearchPhrases().forEach((phrase) => {
        const pattern = dermoscopyPhrasePattern(phrase.alias);
        if (!pattern) return;
        const global = new RegExp(pattern.source, 'gi');
        let match = global.exec(text);
        while (match) {
            const start = match.index;
            const end = start + match[0].length;
            const overlaps = spans.some((span) => start < span.end && end > span.start);
            if (!overlaps) spans.push({ start, end, source: match[0], metaphor: phrase.metaphor });
            match = global.exec(text);
        }
    });
    spans.sort((a, b) => a.start - b.start);
    return spans;
}

function parseDermoscopyText(text) {
    const raw = String(text || '').trim();
    if (!raw || raw === 'Unspecified') return { chips: [], unmatched: '' };
    const chips = [];
    const unmatched = [];
    splitDermoscopyClauses(raw).forEach((clause) => {
        const spans = findMetaphorSpans(clause);
        let remainder = clause;
        spans.slice().reverse().forEach((span) => {
            remainder = remainder.slice(0, span.start) + ' ' + remainder.slice(span.end);
        });
        spans.forEach((span) => chips.push(chipFromMetaphor(span.metaphor, span.source)));
        const analytic = parseAnalyticTerms(remainder);
        if (analytic.recognised && !spans.length) {
            chips.push({
                source: clause,
                metaphor: '',
                mapping: composeDermoscopyFinding(analytic.draft),
                elements: analytic.draft.elements,
                lineSubtypes: analytic.draft.lineSubtypes,
                vesselMorph: analytic.draft.vesselMorph,
                linearTypes: analytic.draft.linearTypes,
                vesselArrangements: analytic.draft.vesselArrangements,
                colours: analytic.draft.colours,
                distributions: analytic.draft.distributions,
                choiceRequired: false
            });
        } else if (analytic.recognised && spans.length === 1) {
            const chip = chips[chips.length - 1];
            chip.elements = uniqueList(chip.elements.concat(analytic.draft.elements));
            chip.lineSubtypes = uniqueList(chip.lineSubtypes.concat(analytic.draft.lineSubtypes));
            chip.vesselMorph = uniqueList(chip.vesselMorph.concat(analytic.draft.vesselMorph));
            chip.linearTypes = uniqueList(chip.linearTypes.concat(analytic.draft.linearTypes));
            chip.vesselArrangements = uniqueList(chip.vesselArrangements.concat(analytic.draft.vesselArrangements));
            chip.colours = uniqueList(chip.colours.concat(analytic.draft.colours));
            chip.distributions = uniqueList(chip.distributions.concat(analytic.draft.distributions));
        }
        const leftover = (analytic.recognised ? analytic.leftover : remainder).replace(/\s+/g, ' ').trim();
        if (leftover && !analytic.recognised && !spans.length) unmatched.push(clause);
        else if (leftover) unmatched.push(leftover);
    });
    return { chips, unmatched: unmatched.join('; ') };
}

function dermoscopyEditorState(hostId) {
    if (!dermoscopyEditors[hostId]) {
        dermoscopyEditors[hostId] = {
            text: '',
            chips: [],
            unmatched: '',
            selected: -1,
            draft: emptyDermoscopyDraft(),
            cascadeOpen: false
        };
    }
    return dermoscopyEditors[hostId];
}

function applyParsedText(state, text) {
    const parsed = parseDermoscopyText(text);
    state.text = String(text || '');
    state.chips = parsed.chips;
    state.unmatched = parsed.unmatched;
    if (state.selected >= state.chips.length) state.selected = -1;
}

function dermoscopySavedText(state) {
    return String(state.text || '').trim();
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

function chipLabel(chip) {
    const mapped = chip.mapping || composeDermoscopyFinding(chip);
    const name = chip.metaphor || chip.source || 'Finding';
    return name + (mapped ? ' → ' + mapped : '');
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
    const chips = (state.chips || []).map((chip, index) => (
        '<button type="button" class="dermoscopy-chip' + (state.selected === index ? ' is-selected' : '') + '" data-dermoscopy-chip="' + index + '">'
        + escapeDermoscopy(chipLabel(chip)) + '</button>'
    )).join('');
    const selected = state.selected >= 0 ? state.chips[state.selected] : null;
    host.innerHTML = `
        <div class="dermoscopy-editor">
            <p class="text-[11px] text-slate-500">Type the findings. Recognised metaphors and analytic terms become chips. Other words stay as written. Select a chip to correct its mapping.</p>
            <label class="dermoscopy-step"><span>Findings</span>
                <textarea class="w-full text-sm p-2 border border-slate-300 rounded-lg" rows="3" data-dermoscopy-text placeholder="e.g. arborising vessels, pigment network, ulcerated"${disabled}>${escapeDermoscopy(state.text)}</textarea>
            </label>
            <div class="dermoscopy-findings" data-dermoscopy-findings>${chips}</div>
            ${state.unmatched ? '<p class="dermoscopy-unmatched">Kept as written: ' + escapeDermoscopy(state.unmatched) + '</p>' : ''}
            ${selected && selected.choiceRequired && !(selected.elements || []).length ? '<p class="dermoscopy-map">Starburst can be radial lines or pseudopods. Choose the one seen, then apply the correction.</p>' : ''}
            ${disabled || !selected ? '' : '<button type="button" class="self-start px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-white" data-dermoscopy-correct>Correct mapping</button>'}
            <div class="dermoscopy-cascade-panel${state.cascadeOpen && selected ? '' : ' hidden'}">
                <div class="dermoscopy-step"><span>1. Primary element</span>${checkGroupHtml('element', DERMOSCOPY_ELEMENTS, draft.elements, disabled)}</div>
                ${showLines ? '<div class="dermoscopy-step"><span>2. Lines subtype</span>' + checkGroupHtml('line', DERMOSCOPY_LINE_SUBTYPES, draft.lineSubtypes, disabled) + '</div>' : ''}
                ${showVessels ? '<div class="dermoscopy-step"><span>2. Vessels</span>' + checkGroupHtml('vessel', DERMOSCOPY_VESSEL_MORPH, draft.vesselMorph, disabled) + '</div>' : ''}
                ${showLinear ? '<div class="dermoscopy-step"><span>Linear vessels</span>' + checkGroupHtml('linear', DERMOSCOPY_LINEAR_TYPES, draft.linearTypes, disabled) + '</div>' : ''}
                ${showVessels ? '<div class="dermoscopy-step"><span>Vessel arrangement</span>' + checkGroupHtml('arrangement', DERMOSCOPY_VESSEL_ARRANGEMENTS, draft.vesselArrangements, disabled) + '</div>' : ''}
                ${hasElement || (draft.colours || []).length ? '<div class="dermoscopy-step"><span>3. Colour</span>' + checkGroupHtml('colour', DERMOSCOPY_COLOURS, draft.colours, disabled) + '</div>' : ''}
                ${hasElement || (draft.distributions || []).length ? '<div class="dermoscopy-step"><span>4. Distribution</span>' + checkGroupHtml('distribution', DERMOSCOPY_DISTRIBUTIONS, draft.distributions, disabled) + '</div>' : ''}
                ${disabled ? '' : '<button type="button" class="self-start px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-white" data-dermoscopy-apply>Apply correction</button>'}
            </div>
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
        mapping: metaphor.mapping,
        choiceRequired: !!metaphor.choiceRequired
    };
}

function draftFromChip(chip) {
    return {
        elements: (chip.elements || []).slice(),
        lineSubtypes: (chip.lineSubtypes || []).slice(),
        vesselMorph: (chip.vesselMorph || []).slice(),
        linearTypes: (chip.linearTypes || []).slice(),
        vesselArrangements: (chip.vesselArrangements || []).slice(),
        colours: (chip.colours || []).slice(),
        distributions: (chip.distributions || []).slice(),
        metaphor: chip.metaphor || '',
        mapping: chip.mapping || '',
        choiceRequired: !!chip.choiceRequired
    };
}

function readCascadeDraft(host, state) {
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
}

function applyCascadeCorrection(state) {
    if (state.selected < 0 || !state.chips[state.selected]) return;
    const chip = state.chips[state.selected];
    const summary = composeDermoscopyFinding({
        ...state.draft,
        metaphor: chip.metaphor,
        mapping: ''
    });
    chip.elements = state.draft.elements.slice();
    chip.lineSubtypes = state.draft.lineSubtypes.slice();
    chip.vesselMorph = state.draft.vesselMorph.slice();
    chip.linearTypes = state.draft.linearTypes.slice();
    chip.vesselArrangements = state.draft.vesselArrangements.slice();
    chip.colours = state.draft.colours.slice();
    chip.distributions = state.draft.distributions.slice();
    chip.choiceRequired = false;
    chip.mapping = summary || chip.mapping;
    if (summary && chip.source && !state.text.includes(chip.source + ' [')) {
        state.text = state.text.replace(chip.source, chip.source + ' [' + summary + ']');
    }
}

function bindDermoscopyEditor(hostId, hiddenId, options) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const state = dermoscopyEditorState(hostId);
    const text = host.querySelector('[data-dermoscopy-text]');
    if (text) {
        text.addEventListener('input', () => {
            const start = text.selectionStart;
            const end = text.selectionEnd;
            applyParsedText(state, text.value);
            state.selected = -1;
            state.cascadeOpen = false;
            state.draft = emptyDermoscopyDraft();
            renderDermoscopyEditor(hostId, hiddenId, options);
            const next = document.getElementById(hostId)?.querySelector('[data-dermoscopy-text]');
            if (next) {
                next.focus();
                next.setSelectionRange(start, end);
            }
        });
    }
    host.querySelectorAll('[data-dermoscopy-chip]').forEach((btn) => {
        btn.addEventListener('click', () => {
            state.selected = Number(btn.getAttribute('data-dermoscopy-chip'));
            state.draft = draftFromChip(state.chips[state.selected]);
            state.cascadeOpen = false;
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    });
    const correct = host.querySelector('[data-dermoscopy-correct]');
    if (correct) {
        correct.addEventListener('click', () => {
            if (state.selected < 0) return;
            state.draft = draftFromChip(state.chips[state.selected]);
            state.cascadeOpen = true;
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    }
    host.querySelectorAll('[data-dermoscopy-element], [data-dermoscopy-vessel]').forEach((input) => {
        input.addEventListener('change', () => {
            readCascadeDraft(host, state);
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    });
    host.querySelectorAll('[data-dermoscopy-line], [data-dermoscopy-linear], [data-dermoscopy-arrangement], [data-dermoscopy-colour], [data-dermoscopy-distribution]').forEach((input) => {
        input.addEventListener('change', () => readCascadeDraft(host, state));
    });
    const apply = host.querySelector('[data-dermoscopy-apply]');
    if (apply) {
        apply.addEventListener('click', () => {
            readCascadeDraft(host, state);
            applyCascadeCorrection(state);
            state.cascadeOpen = false;
            renderDermoscopyEditor(hostId, hiddenId, options);
        });
    }
}

function mountDermoscopyEditor(hostId, hiddenId, savedText, options) {
    const text = String(savedText || '').trim();
    const state = {
        text: !text || text === 'Unspecified' ? '' : text,
        chips: [],
        unmatched: '',
        selected: -1,
        draft: emptyDermoscopyDraft(),
        cascadeOpen: false
    };
    applyParsedText(state, state.text);
    dermoscopyEditors[hostId] = state;
    renderDermoscopyEditor(hostId, hiddenId, options || {});
}

function collectDermoscopyText(hiddenId) {
    const hidden = document.getElementById(hiddenId);
    const hostId = hiddenId === 'inspLesionDermoscopy' ? 'inspLesionDermoscopyEditor' : 'lesionDermoscopyEditor';
    const state = dermoscopyEditors[hostId];
    const host = document.getElementById(hostId);
    const text = host && host.querySelector('[data-dermoscopy-text]');
    if (state && text) applyParsedText(state, text.value);
    if (state && host && state.cascadeOpen && state.selected >= 0) {
        readCascadeDraft(host, state);
        applyCascadeCorrection(state);
    }
    syncDermoscopyHidden(hostId, hiddenId);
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
        emptyDermoscopyDraft,
        parseDermoscopyText
    };
}
