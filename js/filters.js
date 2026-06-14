const applyFilterToSelected = async (filterType) => {
    const sel = state.elements.find(el => el.id === state.selectedId);
    if (!sel || sel.type !== 'image') return;
    sel.useLineart       = true;
    sel.activeFilter     = filterType;
    sel.lineartSVGOriginal = null;
    const src = getBrightenedSource(sel);

    if (filterType === 'opencv') {
        const bs = parseInt(document.getElementById('cv-blocksize').value);
        const c  = parseInt(document.getElementById('cv-c').value);
        sel.lineartCanvas = processWithOpenCV(src, bs, c);
    } else if (filterType === 'tracer') {
        showTracerSpinner();
        const mode   = document.getElementById('tr-mode').value;
        const omit   = parseInt(document.getElementById('tr-omit').value);
        const simple = parseFloat(document.getElementById('tr-simple').value);
        const blur   = parseInt(document.getElementById('tr-blur').value);
        const colors = parseInt(document.getElementById('tr-colors').value);
        const result = await processWithImageTracer(src, mode, omit, simple, blur, colors);
        sel.lineartCanvas      = result.canvas;
        sel.lineartSVG         = result.svg;
        sel.lineartSVGOriginal = result.svg;
        updateTracerPreview(sel);
    } else if (filterType === 'pencil') {
        const blur  = parseInt(document.getElementById('pn-blur').value);
        const cont  = parseFloat(document.getElementById('pn-cont').value);
        const edge  = parseFloat(document.getElementById('pn-edge').value);
        const grain = parseInt(document.getElementById('pn-grain').value);
        sel.lineartCanvas = processSketchPencil(src, blur, cont, edge, grain);
    } else if (filterType === 'halftone') {
        const size      = parseInt(document.getElementById('hf-size').value);
        const shadow    = parseInt(document.getElementById('hf-shadow').value);
        const highlight = parseInt(document.getElementById('hf-highlight').value);
        const line      = parseInt(document.getElementById('hf-line').value);
        sel.lineartCanvas = processHalftone(src, size, shadow, highlight, line);
    } else if (filterType === 'comic') {
        const isColor = document.getElementById('cm-mode').value === 'color';
        const ink     = parseInt(document.getElementById('cm-ink').value);
        const levels  = parseInt(document.getElementById('cm-levels').value);
        const edges   = parseInt(document.getElementById('cm-edge').value);
        sel.lineartCanvas = processComic(src, isColor, ink, levels, edges);
    } else if (filterType === 'hatching') {
        const space = parseInt(document.getElementById('ht-space').value);
        const thick = parseFloat(document.getElementById('ht-thick').value);
        const rough = parseFloat(document.getElementById('ht-rough').value);
        sel.lineartCanvas = processHatching(src, space, thick, rough);
    } else if (filterType === 'popart') {
        const palIndex = parseInt(document.getElementById('pa-palette').value);
        const smooth   = parseInt(document.getElementById('pa-smooth').value);
        const dots     = parseInt(document.getElementById('pa-dots').value);
        const shadow   = parseInt(document.getElementById('pa-shadow').value);
        sel.lineartCanvas = processPopArt(src, palIndex, smooth, dots, shadow);
    }

    updateFilterUI(filterType);
    render();
    updateFilterPreview(sel);
};

// Boutons de filtres
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => { applyFilterToSelected(e.target.getAttribute('data-filter')); });
});

// Paramètres temps-réel
document.querySelectorAll('.live-setting').forEach(input => {
    input.addEventListener('input', (e) => {
        const idMap = {
            'cv-blocksize': 'val-cv-block', 'cv-c': 'val-cv-c',
            'tr-omit': 'val-tr-omit', 'tr-simple': 'val-tr-simple', 'tr-blur': 'val-tr-blur', 'tr-colors': 'val-tr-colors',
            'pn-blur': 'val-pn-blur', 'pn-cont': 'val-pn-cont', 'pn-edge': 'val-pn-edge', 'pn-grain': 'val-pn-grain',
            'hf-size': 'val-hf-size', 'hf-shadow': 'val-hf-shadow', 'hf-highlight': 'val-hf-highlight', 'hf-line': 'val-hf-line',
            'cm-levels': 'val-cm-levels', 'cm-edge': 'val-cm-edge', 'cm-ink': 'val-cm-ink',
            'ht-space': 'val-ht-space', 'ht-thick': 'val-ht-thick', 'ht-rough': 'val-ht-rough',
            'pa-smooth': 'val-pa-smooth', 'pa-dots': 'val-pa-dots', 'pa-shadow': 'val-pa-shadow'
        };
        if (idMap[e.target.id]) document.getElementById(idMap[e.target.id]).textContent = e.target.value;

        if (e.target.id === 'tr-mode') {
            document.getElementById('tr-color-opts').style.display = e.target.value === 'color' ? 'block' : 'none';
        }
        if (e.target.id === 'cm-mode') {
            document.getElementById('cm-levels').parentElement.style.opacity = e.target.value === 'bw' ? '0.2' : '1';
        }
    });
    input.addEventListener('change', () => {
        const sel = state.elements.find(el => el.id === state.selectedId);
        if (sel && sel.useLineart && sel.activeFilter) applyFilterToSelected(sel.activeFilter);
    });
});

// Réinitialisation des paramètres par défaut
document.querySelectorAll('.btn-reset-defaults').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const target = e.target.getAttribute('data-target');
        const panel  = document.getElementById(`settings-${target}`);
        if (!panel) return;
        panel.querySelectorAll('input, select').forEach(input => {
            if (input.tagName === 'SELECT') {
                input.value = input.querySelector('option[selected]')
                    ? input.querySelector('option[selected]').value
                    : input.options[0].value;
            } else {
                input.value = input.defaultValue;
                input.dispatchEvent(new Event('input'));
            }
        });
        const sel = state.elements.find(el => el.id === state.selectedId);
        if (sel && sel.useLineart && sel.activeFilter === target) applyFilterToSelected(target);
    });
});

// Désactivation du filtre
document.getElementById('btn-filter-reset').addEventListener('click', () => {
    const sel = state.elements.find(el => el.id === state.selectedId);
    if (sel && sel.type === 'image') {
        sel.useLineart   = false;
        sel.activeFilter = null;
        sel.lineartSVG         = null;
        sel.lineartSVGOriginal = null;
        updateFilterUI(null);
        hideTracerPreview();
        hideFilterPreview();
        render();
    }
});
