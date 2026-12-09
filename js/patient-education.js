/* Patient education sheets printed from the open chart.
   Sun protection and nicotinamide, the depth of AK / IEC / SCC, and field damage. */

const PATIENT_EDUCATION_SHEETS = {
    sun: {
        id: 'sun',
        title: 'Nicotinamide and sun protection',
        shortTitle: 'Sun & nicotinamide'
    },
    depth: {
        id: 'depth',
        title: 'Actinic keratosis, IEC, and squamous cell carcinoma',
        shortTitle: 'AK, IEC and SCC'
    },
    field: {
        id: 'field',
        title: 'Field damage and topical treatment',
        shortTitle: 'Field damage'
    }
};

function patientEducationEsc(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function patientEducationContext() {
    const identity = typeof aftercareIdentity === 'function' ? aftercareIdentity() : {};
    const dateStr = new Date().toLocaleDateString('en-AU', { day: '2-digit', month: 'long', year: 'numeric' });
    const clinicLines = typeof clinicProfileContactLines === 'function' ? clinicProfileContactLines() : [];
    return {
        name: identity.name || '',
        dob: identity.dob || '',
        doctorLine: identity.doctorLine || '',
        dateStr,
        clinicLines: Array.isArray(clinicLines) ? clinicLines : []
    };
}

function patientEducationDepthSvg() {
    const column = (x, title, cells, crosses) => {
        const dots = cells.map((cell) => {
            return `<circle cx="${x + cell[0]}" cy="${cell[1]}" r="5.5" fill="#9f1239"/>`;
        }).join('');
        const invasion = crosses
            ? `<path d="M${x + 28} 118 C${x + 46} 132, ${x + 40} 148, ${x + 62} 156" fill="none" stroke="#9f1239" stroke-width="3"/>
               <circle cx="${x + 70}" cy="162" r="6" fill="#9f1239"/>
               <circle cx="${x + 96}" cy="148" r="5.5" fill="#9f1239"/>
               <circle cx="${x + 118}" cy="170" r="5" fill="#9f1239"/>`
            : '';
        return `
            <text x="${x + 80}" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">${title}</text>
            <rect x="${x}" y="28" width="160" height="22" fill="#e7e5e4" stroke="#78716c"/>
            <text x="${x + 80}" y="43" text-anchor="middle" font-size="10" fill="#44403c">Surface scale</text>
            <rect x="${x}" y="50" width="160" height="78" fill="#fef3c7" stroke="#0f172a"/>
            <text x="${x + 8}" y="64" font-size="10" fill="#92400e">Epidermis</text>
            <line x1="${x}" y1="128" x2="${x + 160}" y2="128" stroke="#0f172a" stroke-width="2.5"/>
            <rect x="${x}" y="128" width="160" height="78" fill="#ffe4e6" stroke="#0f172a"/>
            <text x="${x + 8}" y="198" font-size="10" fill="#9f1239">Dermis</text>
            ${dots}
            ${invasion}`;
    };
    const ak = [[40, 108], [62, 96], [84, 112], [108, 100], [128, 110]];
    const iec = [];
    for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 5; col += 1) {
            iec.push([36 + col * 24, 74 + row * 12]);
        }
    }
    const scc = iec.slice();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 230" role="img" aria-label="Cross section of skin showing actinic keratosis in the lower epidermis, intraepidermal carcinoma through the epidermis, and squamous cell carcinoma crossing into the dermis.">
        <rect width="560" height="230" fill="#ffffff"/>
        ${column(16, 'AK', ak, false)}
        ${column(196, 'IEC', iec, false)}
        ${column(376, 'SCC', scc, true)}
    </svg>`;
}

function patientEducationFieldSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 250" role="img" aria-label="Two cross sections. Dabbing cream on visible spots leaves abnormal cells between them. Spreading cream across the whole field reaches those cells too.">
        <rect width="640" height="250" fill="#ffffff"/>
        <text x="160" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Spots only</text>
        <text x="480" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">The whole field</text>
        <rect x="24" y="36" width="272" height="150" fill="#fff7ed" stroke="#0f172a"/>
        <rect x="344" y="36" width="272" height="150" fill="#fff7ed" stroke="#0f172a"/>
        <line x1="24" y1="150" x2="296" y2="150" stroke="#0f172a" stroke-width="2"/>
        <line x1="344" y1="150" x2="616" y2="150" stroke="#0f172a" stroke-width="2"/>
        <text x="32" y="146" font-size="10" fill="#92400e">Epidermis</text>
        <text x="352" y="146" font-size="10" fill="#92400e">Epidermis</text>
        <text x="32" y="176" font-size="10" fill="#9f1239">Dermis</text>
        <text x="352" y="176" font-size="10" fill="#9f1239">Dermis</text>
        <rect x="70" y="28" width="36" height="14" fill="#44403c"/>
        <rect x="168" y="28" width="42" height="14" fill="#44403c"/>
        <rect x="390" y="28" width="36" height="14" fill="#44403c"/>
        <rect x="500" y="28" width="42" height="14" fill="#44403c"/>
        <circle cx="88" cy="90" r="6" fill="#9f1239"/>
        <circle cx="96" cy="112" r="5" fill="#9f1239"/>
        <circle cx="140" cy="100" r="5" fill="#9f1239"/>
        <circle cx="188" cy="86" r="6" fill="#9f1239"/>
        <circle cx="200" cy="108" r="5" fill="#9f1239"/>
        <circle cx="250" cy="96" r="5" fill="#9f1239"/>
        <circle cx="408" cy="90" r="6" fill="#9f1239"/>
        <circle cx="430" cy="112" r="5" fill="#9f1239"/>
        <circle cx="470" cy="100" r="5" fill="#9f1239"/>
        <circle cx="520" cy="86" r="6" fill="#9f1239"/>
        <circle cx="548" cy="110" r="5" fill="#9f1239"/>
        <circle cx="360" cy="104" r="5" fill="#9f1239"/>
        <rect x="78" y="40" width="28" height="18" fill="#38bdf8" opacity="0.85"/>
        <rect x="176" y="40" width="28" height="18" fill="#38bdf8" opacity="0.85"/>
        <rect x="352" y="40" width="256" height="22" fill="#38bdf8" opacity="0.55"/>
        <text x="160" y="214" text-anchor="middle" font-size="11" fill="#0f172a">Cream sits on the spots you can see.</text>
        <text x="160" y="230" text-anchor="middle" font-size="11" fill="#0f172a">Cells between them are missed.</text>
        <text x="480" y="214" text-anchor="middle" font-size="11" fill="#0f172a">Cream covers the marked area.</text>
        <text x="480" y="230" text-anchor="middle" font-size="11" fill="#0f172a">Hidden cells are treated too.</text>
    </svg>`;
}

function patientEducationSunBody() {
    return `
        <div class="callout">
            <strong>North Queensland.</strong> In Queensland the UV index reaches 3 or higher on every day of the year, including winter and cloudy days. Heat is not a guide. In North Queensland the sun is high for more of the year than in southern Australia, and water, sand, and a car window add exposure. On a summer day, unprotected skin can burn in about 10 to 15 minutes.
        </div>
        <h2>Sun protection still does the main work</h2>
        <p>Use all five steps whenever the UV index is 3 or higher. In North Queensland that is part of an ordinary day: fishing, gardening, driving, walking, and sport.</p>
        <ul>
            <li><strong>Slip</strong> on clothing that covers skin. A collar and long sleeves protect more than a singlet. A cap leaves the ears and neck bare. A broad-brim, bucket, or legionnaire hat covers them.</li>
            <li><strong>Slop</strong> on sunscreen, as below.</li>
            <li><strong>Slap</strong> on that hat.</li>
            <li><strong>Seek</strong> shade. Shade cuts UV a great deal, and UV still bounces in from the side and from water, so keep the hat and sunscreen on.</li>
            <li><strong>Slide</strong> on close-fitting sunglasses that meet the Australian sunglass standard.</li>
        </ul>
        <p>Check the UV for your town on the SunSmart app or the Bureau of Meteorology. Clothing protects more reliably than sunscreen alone, because sunscreen is easy to put on too thin.</p>
        <h2>UPF 50+ clothing</h2>
        <p>UPF is the ultraviolet protection on a garment tag, under Australian Standard AS 4399. UPF 50 and UPF 50+ are the excellent ratings. They block about 98 of every 100 units of UV through dry, unstretched fabric. UPF 30 is good. UPF 15 is only a minimum.</p>
        <ul>
            <li>Look for a UPF 50 or UPF 50+ tag on shirts you wear outdoors, including rash vests for the boat.</li>
            <li>Long sleeves, a collar, and long trousers cover more skin than the rating of the cloth alone.</li>
            <li>Wet fabric and stretched fabric let more UV through. Take a dry shirt if you are in and out of the water.</li>
            <li>A tight weave protects more than an open weave. If a shirt has no tag, hold it up to the light. If you can see through it, it is a weak sun shield.</li>
        </ul>
        <h2>Sunscreen types</h2>
        <p>Choose SPF 50 or SPF 50+, broad spectrum, and water resistant, with an AUST L number on the label so it is listed for sale in Australia. No sunscreen blocks every ray, and none is waterproof. The one you will put on thickly, every day, is the right one.</p>
        <table>
            <thead><tr><th>Type</th><th>What it is</th><th>How it behaves</th></tr></thead>
            <tbody>
                <tr>
                    <td><strong>Chemical</strong></td>
                    <td>Organic filters that absorb UV and release it as a little heat.</td>
                    <td>Usually clear on the skin. Useful when you want a lotion you will wear every morning.</td>
                </tr>
                <tr>
                    <td><strong>Mineral</strong></td>
                    <td>Zinc oxide, titanium dioxide, or both. These filters absorb UV and also reflect some of it.</td>
                    <td>Can look white or grey on the skin. A sound choice if other sunscreens sting, and the same SPF rules apply. A mineral SPF 50+ used thickly matches a chemical SPF 50+ used thickly.</td>
                </tr>
                <tr>
                    <td><strong>Combination</strong></td>
                    <td>Mineral and chemical filters in one product.</td>
                    <td>Often a middle ground between a white cast and filters that have irritated you before.</td>
                </tr>
            </tbody>
        </table>
        <ul>
            <li>Use a lotion or cream. Sprays and mists are easy to put on too thinly. Foundation and tinted moisturiser do not replace a measured coat of sunscreen.</li>
            <li>Put it on clean, dry skin 20 minutes before you go out.</li>
            <li>An adult needs about seven teaspoons (35 mL) for the whole body: one teaspoon for the face, neck, and ears, and one each for each arm, each leg, the front, and the back.</li>
            <li>Put it on again every two hours, and after swimming, sweating, or towel drying.</li>
            <li>If a product stings, try a different filter, including a mineral one. Test a new sunscreen on a small patch of the forearm first.</li>
        </ul>
        <h2>Nicotinamide (vitamin B3)</h2>
        <p>Nicotinamide, also called niacinamide, is a form of vitamin B3. It is a different tablet from niacin (nicotinic acid), which can cause flushing. It is an extra step for some people who have already had keratinocyte skin cancers. It does not take the place of the sun protection above, and it does not stop sunburn.</p>
        <p>The main trial (ONTRAC, published in 2015) enrolled 386 people who had already had at least two basal cell or squamous cell skin cancers in the previous five years. They were not immune-suppressed. For one year they took nicotinamide 500 mg twice a day, or a dummy tablet. The nicotinamide group had about 23% fewer new cancers of those types. Actinic keratoses, the rough sun spots, also settled while they took it. After they stopped, the benefit stopped. Later reviews of medical records have pointed the same way for squamous cell cancer, but those reviews cannot prove the tablet was the cause.</p>
        <ul>
            <li>The dose used in that trial is 500 mg twice a day. Take it only if this clinic or your doctor has recommended it.</li>
            <li>It is for people who keep growing basal cell cancers, squamous cell cancers, or squamous cell cancer still confined to the top layer of the skin. It is not a treatment for a spot that is already there. Those spots still need the plan from today.</li>
            <li>It has not been shown to prevent melanoma.</li>
            <li>A separate trial in organ-transplant recipients did not show the same benefit. If your immune system is suppressed, ask before you take it.</li>
            <li>Buy a product that says nicotinamide or niacinamide 500 mg. A general multivitamin may not contain that dose. Check other medicines with your doctor or pharmacist, and say if you are pregnant or planning pregnancy.</li>
        </ul>
        <p class="sources">Sources for this sheet: Cancer Council Queensland and Cancer Council Australia sun-protection advice (UV of 3 or higher every day in Queensland; SPF 50 or 50+, broad spectrum, water resistant; about 35 mL per adult application; UPF ratings in AS 4399). Chen and colleagues, New England Journal of Medicine, 2015 (ONTRAC). Australian Journal of General Practice review of skin cancer prevention, 2024.</p>`;
}

function patientEducationDepthBody() {
    return `
        <p>These three names describe how far sun-damaged cells have grown through the skin. The picture is a slice through the skin, as if we had cut a tiny block and looked at the edge. The top band is loose scale. The middle band is the epidermis, the outer living layer. The line under it is the base of that layer. The pink band is the dermis, the deeper layer that holds blood vessels and nerves.</p>
        <div class="figure">${patientEducationDepthSvg()}</div>
        <table>
            <thead><tr><th></th><th>Actinic keratosis (AK)</th><th>Intraepidermal carcinoma (IEC)</th><th>Squamous cell carcinoma (SCC)</th></tr></thead>
            <tbody>
                <tr>
                    <td><strong>Also called</strong></td>
                    <td>Solar keratosis, sun spot</td>
                    <td>Bowen’s disease, squamous cell carcinoma in situ</td>
                    <td>Invasive squamous cell carcinoma, once it has entered the dermis</td>
                </tr>
                <tr>
                    <td><strong>Where the abnormal cells sit</strong></td>
                    <td>In the lower part of the epidermis. They have not filled the whole thickness, and they have not crossed into the dermis.</td>
                    <td>Through the full thickness of the epidermis. They stop at the base. They are not in the dermis.</td>
                    <td>They have crossed the base into the dermis. That is what “invasive” means on a report.</td>
                </tr>
                <tr>
                    <td><strong>What you may see</strong></td>
                    <td>A rough, scaly, or gritty patch on sun-exposed skin. It can feel like sandpaper. Colour varies.</td>
                    <td>A persistent red, scaly patch or plaque. It may be flat. The eye cannot always tell it from an actinic keratosis, so some are confirmed with a biopsy.</td>
                    <td>A thickening, tender, crusted, or growing lump, often over weeks or months. It may bleed.</td>
                </tr>
                <tr>
                    <td><strong>What it means</strong></td>
                    <td>A precancer and a marker of sun damage. Any one spot has a very small chance of becoming an invasive squamous cell cancer in a given year, about 1 in 1,000. Many spots, and the skin between them, are the larger issue.</td>
                    <td>A skin cancer that is still confined to the epidermis. If it is left untreated, a small share — studies often put this around 2 to 5 in 100 — may later grow into the dermis.</td>
                    <td>A skin cancer in the deeper layer. It needs treatment. Left alone, some can spread to lymph nodes or beyond. Spots on the ear, lip, and scalp, and cancers in people with a suppressed immune system, need particular care.</td>
                </tr>
            </tbody>
        </table>
        <p>Your doctor decides which of these fits from the look of the spot and, when it matters, from a biopsy. A report that says “intraepidermal” or “in situ” means the sample stayed in the epidermis. A report that says “invasive” means cells were in the dermis. This picture is a guide for that conversation. It is not a diagnosis of your spot.</p>
        <p class="sources">Depth and rates used here follow published descriptions of keratinocyte lesions: actinic keratosis atypia in the lower epidermis and a progression of about 0.1% per lesion per year; intraepidermal carcinoma as full-thickness epidermal atypia with about 2–5% later becoming invasive if untreated; invasive squamous cell carcinoma once the dermis is involved. Cancer Council Australia describes the epidermis and dermis in the same way.</p>`;
}

function patientEducationFieldBody() {
    return `
        <p>Actinic keratoses rarely sit as a single rough spot on otherwise fresh skin. Years of ultraviolet light change a whole area: the scalp, the forehead, the ears, the backs of the hands, or the forearms. Doctors call that area a field. Some of the damage you can see and feel. A lot of it is still flat, between the rough spots.</p>
        <div class="figure">${patientEducationFieldSvg()}</div>
        <h2>Why the cream is spread over an area</h2>
        <p>Freezing or cutting treats a spot you can point to. A topical treatment is different. The cream is spread over the whole area your doctor marks, because abnormal cells sit in the epidermis between the visible spots. Skin that looked normal can turn red. That reaction is the field declaring itself. It is the reason for using a cream rather than dabbing only the sandpaper spots.</p>
        <ul>
            <li>The blue band in the picture is the cream. On the left it sits on two visible spots, and abnormal cells between them remain. On the right it covers the marked field, so those cells are included.</li>
            <li>The dark flecks are abnormal cells in the epidermis. They have not been drawn in the dermis. Field treatment is aimed at that outer layer.</li>
            <li>Redness, itch, scale, and then crusting are the usual reaction while the cream is finding those cells. Your doctor sets the cream and the number of days. This sheet explains the idea. It is not the prescription, and it does not replace the instructions on the tube.</li>
            <li>Stopping at the first pink day, before the reaction your doctor described, leaves more of the field behind.</li>
            <li>Use it only on the area you were shown. Keep it out of the eyes, nostrils, and mouth. Wash it off your fingers.</li>
            <li>Some of these creams must not be used in pregnancy or while breastfeeding. Follow the warning you were given with the tube.</li>
        </ul>
        <h2>What to expect, and when to call</h2>
        <p>The treated skin often looks worse before it looks better. After the course, the redness fades over weeks. A spot that remains thick, sore, or ulcerated after the field has settled still needs a look. It may need a biopsy.</p>
        <p>Telephone the clinic if pain is severe, the reaction spreads outside the marked area, cream gets into an eye, you feel unwell in yourself, or you are unsure whether to pause. Photographs in good light are often enough for the first reply.</p>
        <p>Sun protection continues. A field returns if the same skin keeps collecting UV. The sun-protection sheet from this clinic covers clothing, UPF 50+ ratings, mineral and other sunscreens, and nicotinamide where that tablet is suitable.</p>
        <p class="sources">This picture follows the description of field cancerisation used in Australian primary-care guidance: in heavily sun-damaged skin, treating only the visible actinic keratoses leaves abnormal cells in the surrounding field, and a topical course is judged by the reaction across that area (Australian Journal of General Practice, 2024).</p>`;
}

function patientEducationBody(id) {
    if (id === 'sun') return patientEducationSunBody();
    if (id === 'depth') return patientEducationDepthBody();
    if (id === 'field') return patientEducationFieldBody();
    return '';
}

function patientEducationHtml(id, context) {
    const sheet = PATIENT_EDUCATION_SHEETS[id];
    if (!sheet) return '';
    const ctx = context || {};
    const name = ctx.name || '________________________';
    const dob = ctx.dob || '____ / ____ / ________';
    const doctor = ctx.doctorLine || '________________________';
    const dateStr = ctx.dateStr || '';
    const clinic = Array.isArray(ctx.clinicLines) && ctx.clinicLines.length
        ? `<div class="clinic"><strong>Clinic</strong><ul>${ctx.clinicLines.map((line) => `<li>${patientEducationEsc(line)}</li>`).join('')}</ul></div>`
        : '';
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${patientEducationEsc(sheet.title)}</title>
    <style>
        body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; line-height: 1.45; color: #0f172a; margin: 12mm; }
        h1 { font-size: 16pt; margin: 0 0 4px; }
        h2 { font-size: 12.5pt; margin: 16px 0 6px; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; }
        p { margin: 0 0 8px; }
        ul { margin: 4px 0 10px 18px; padding: 0; }
        li { margin-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 10pt; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; }
        .meta { display: grid; grid-template-columns: 2fr 1fr 1.4fr; gap: 6px 12px; border: 1.5px solid #0f172a; padding: 8px 10px; margin: 10px 0 14px; font-size: 10.5pt; }
        .callout { background: #fff7ed; border: 1px solid #fdba74; padding: 8px 10px; margin: 0 0 12px; }
        .figure { margin: 8px 0 12px; }
        .figure svg { width: 100%; height: auto; }
        .clinic { background: #eff6ff; border: 1px solid #93c5fd; padding: 8px 10px; margin-top: 12px; }
        .sources { font-size: 8.5pt; color: #475569; margin-top: 14px; }
        .actions { margin: 0 0 12px; }
        .actions button { margin-right: 8px; padding: 8px 14px; font-weight: bold; cursor: pointer; }
        @media print {
            .actions { display: none; }
            body { margin: 8mm; }
            .figure, table, .callout { break-inside: avoid; }
            svg { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
    </style>
</head>
<body>
    <div class="actions">
        <button type="button" onclick="window.print()">Print / Save as PDF</button>
        <button type="button" onclick="window.close()">Close</button>
    </div>
    <h1>${patientEducationEsc(sheet.title)}</h1>
    <p>Patient information from this clinic. Take this page home.</p>
    <div class="meta">
        <div><strong>Patient:</strong> ${patientEducationEsc(name)}</div>
        <div><strong>DOB:</strong> ${patientEducationEsc(dob)}</div>
        <div><strong>Doctor:</strong> ${patientEducationEsc(doctor)}</div>
        <div><strong>Date:</strong> ${patientEducationEsc(dateStr)}</div>
    </div>
    ${patientEducationBody(id)}
    ${clinic}
</body>
</html>`;
}

function printPatientEducation(id) {
    if (!PATIENT_EDUCATION_SHEETS[id]) return false;
    if (typeof requireCurrentPatient === 'function' && !requireCurrentPatient('Open a patient chart before printing this sheet.')) {
        return false;
    }
    const html = patientEducationHtml(id, patientEducationContext());
    const opened = typeof openAftercarePrintWindow === 'function'
        ? openAftercarePrintWindow(html)
        : false;
    if (opened) {
        if (typeof showToast === 'function') showToast('Handout ready to print or save as PDF.');
        return true;
    }
    if (typeof document !== 'undefined') {
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const slug = PATIENT_EDUCATION_SHEETS[id].shortTitle.replace(/[^\w]+/g, '-');
        link.href = url;
        link.download = slug + '.html';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        if (typeof showToast === 'function') showToast('Pop-up blocked. A copy of the handout was downloaded.');
        return true;
    }
    return false;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PATIENT_EDUCATION_SHEETS,
        patientEducationHtml,
        patientEducationEsc
    };
}
