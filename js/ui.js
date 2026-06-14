const fontsCatalogue = [
    { group: 'Manuscrit',  fonts: ['Pacifico', 'Caveat', 'Sacramento', 'Great Vibes', 'Dancing Script', 'Parisienne', 'Alex Brush'] },
    { group: 'Classique',  fonts: ['Cinzel', 'Playfair Display', 'Merriweather', 'Cormorant Garamond', 'Lora'] },
    { group: 'Moderne',    fonts: ['Montserrat', 'Oswald', 'Roboto', 'Open Sans', 'Poppins', 'Bebas Neue'] },
    { group: 'Thématique', fonts: ['Lobster', 'Special Elite', 'Rye', 'Abril Fatface', 'Monoton'] }
];

function initFontDropdown() {
    const container = document.getElementById('font-select-options');
    const display   = document.getElementById('font-select-display');
    const hidden    = document.getElementById('prop-text-font');

    fontsCatalogue.forEach(cat => {
        const label = document.createElement('div');
        label.className   = 'optgroup-label';
        label.textContent = cat.group;
        container.appendChild(label);

        cat.fonts.forEach(font => {
            const item = document.createElement('div');
            item.className        = 'select-item';
            item.textContent      = font;
            item.style.fontFamily = `"${font}", sans-serif`;
            item.addEventListener('click', () => {
                display.textContent      = font;
                display.style.fontFamily = `"${font}", sans-serif`;
                hidden.value             = font;
                container.classList.remove('show');
                const sel = state.elements.find(el => el.id === state.selectedId);
                if (sel && sel.type === 'text') { sel.font = font; render(); }
            });
            container.appendChild(item);
        });
    });

    display.addEventListener('click', (e) => { e.stopPropagation(); container.classList.toggle('show'); });
    window.addEventListener('click', () => container.classList.remove('show'));
}

function updateFilterUI(activeFilterName) {
    document.querySelectorAll('.filter-settings').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active-filter'));
    if (activeFilterName) {
        const settingsPanel = document.getElementById(`settings-${activeFilterName}`);
        if (settingsPanel) settingsPanel.style.display = 'block';
        const btn = document.querySelector(`.filter-btn[data-filter="${activeFilterName}"]`);
        if (btn) btn.classList.add('active-filter');
    }
}

function updatePropsPanel() {
    const panel     = document.getElementById('props-panel');
    const panelText = document.getElementById('props-text');
    const panelImg  = document.getElementById('props-image');
    const selected  = state.elements.find(e => e.id === state.selectedId);

    if (!selected) { panel.style.display = 'none'; hideTracerPreview(); hideFilterPreview(); return; }
    panel.style.display = 'block';

    if (selected.type === 'text') {
        panelText.style.display = 'block';
        panelImg.style.display  = 'none';
        hideTracerPreview();
        hideFilterPreview();
        document.getElementById('prop-text-val').value      = selected.text;
        document.getElementById('prop-text-size').value     = selected.fontSize;
        document.getElementById('prop-text-color').value    = selected.color;
        document.getElementById('prop-text-align').value    = selected.textAlign;
        document.getElementById('prop-text-baseline').value = selected.textBaseline;
        document.getElementById('prop-text-font').value     = selected.font;
        const display = document.getElementById('font-select-display');
        display.textContent      = selected.font;
        display.style.fontFamily = `"${selected.font}", sans-serif`;
    } else {
        panelText.style.display = 'none';
        panelImg.style.display  = 'block';
        const bVal = selected.brightness ?? 100;
        document.getElementById('prop-img-brightness').value      = bVal;
        document.getElementById('val-img-brightness').textContent = bVal;
        const cVal = selected.contrast ?? 100;
        document.getElementById('prop-img-contrast').value        = cVal;
        document.getElementById('val-img-contrast').textContent   = cVal;
        updateFilterUI(selected.useLineart ? selected.activeFilter : null);
        if (selected.activeFilter === 'tracer' && selected.lineartSVG) updateTracerPreview(selected);
        else hideTracerPreview();
        if (selected.useLineart && selected.lineartCanvas) updateFilterPreview(selected);
        else hideFilterPreview();
    }
}
