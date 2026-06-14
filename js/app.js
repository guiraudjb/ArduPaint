function initCanvas() {
    state.widthCm  = parseFloat(document.getElementById('doc-w').value);
    state.heightCm = parseFloat(document.getElementById('doc-h').value);
    state.shape    = document.getElementById('doc-shape').value;
    canvas.width   = cmToPx(state.widthCm);
    canvas.height  = cmToPx(state.heightCm);
    if (state.shape === 'round' && state.widthCm !== state.heightCm) {
        const max = Math.max(state.widthCm, state.heightCm);
        document.getElementById('doc-w').value = max;
        document.getElementById('doc-h').value = max;
        state.widthCm = state.heightCm = max;
        canvas.width  = canvas.height  = cmToPx(max);
    }
    render();
}

// --- ÉVÉNEMENTS CANVAS (souris) ---
canvas.addEventListener('mousedown', (e) => {
    const pos      = getMousePos(e);
    const selected = state.elements.find(el => el.id === state.selectedId);
    if (selected) {
        const hx = selected.x + selected.w - HANDLE_SIZE / 2;
        const hy = selected.y + selected.h - HANDLE_SIZE / 2;
        if (pos.x >= hx && pos.x <= hx + HANDLE_SIZE && pos.y >= hy && pos.y <= hy + HANDLE_SIZE) {
            isResizing = true; return;
        }
    }
    let clicked = null;
    for (let i = state.elements.length - 1; i >= 0; i--) {
        const el = state.elements[i];
        if (pos.x >= el.x && pos.x <= el.x + el.w && pos.y >= el.y && pos.y <= el.y + el.h) {
            clicked = el; break;
        }
    }
    if (clicked) {
        state.selectedId = clicked.id;
        isDragging   = true;
        dragOffsetX  = pos.x - clicked.x;
        dragOffsetY  = pos.y - clicked.y;
    } else { state.selectedId = null; }
    updatePropsPanel();
    render();
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging && !isResizing) return;
    const pos      = getMousePos(e);
    const selected = state.elements.find(el => el.id === state.selectedId);
    if (isDragging && selected) {
        selected.x = pos.x - dragOffsetX;
        selected.y = pos.y - dragOffsetY;
    } else if (isResizing && selected) {
        if (selected.type === 'image') {
            selected.w = Math.max(10, pos.x - selected.x);
            const ratio = selected.img.width / selected.img.height;
            selected.h  = selected.w / ratio;
        } else if (selected.type === 'text') {
            const newH = pos.y - selected.y;
            if (newH > 10) {
                selected.fontSize = selected.h = Math.round(newH);
                document.getElementById('prop-text-size').value = selected.fontSize;
            }
        }
    }
    render();
});

window.addEventListener('mouseup', () => { isDragging = isResizing = false; });

// --- DOCUMENT ---
document.getElementById('btn-update-doc').addEventListener('click', initCanvas);

// --- AJOUT D'ÉLÉMENTS ---
document.getElementById('btn-add-text').addEventListener('click', () => {
    const size = cmToPx(1.2);
    state.elements.push({
        id: Date.now(), type: 'text', text: 'MON TEXTE',
        x: canvas.width / 4, y: canvas.height / 4,
        w: 150, h: size, fontSize: size, font: 'Montserrat',
        color: '#000000', textAlign: 'left', textBaseline: 'top'
    });
    state.selectedId = state.elements[state.elements.length - 1].id;
    updatePropsPanel(); render();
});

document.getElementById('file-image').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
        const img = new Image();
        img.onload = () => {
            const w = canvas.width * 0.5;
            const h = w / (img.width / img.height);
            state.elements.push({
                id: Date.now(), type: 'image', img,
                x: (canvas.width  - w) / 2,
                y: (canvas.height - h) / 2,
                w, h, brightness: 100, contrast: 100, useLineart: false, activeFilter: null, lineartCanvas: null
            });
            state.selectedId = state.elements[state.elements.length - 1].id;
            updatePropsPanel(); render();
        };
        img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
});

// --- LUMINOSITÉ & CONTRASTE ---
document.getElementById('prop-img-brightness').addEventListener('input', (e) => {
    const sel = state.elements.find(el => el.id === state.selectedId);
    if (!sel || sel.type !== 'image') return;
    sel.brightness = parseInt(e.target.value);
    document.getElementById('val-img-brightness').textContent = sel.brightness;
    render();
});
document.getElementById('prop-img-brightness').addEventListener('change', () => {
    const sel = state.elements.find(el => el.id === state.selectedId);
    if (sel && sel.useLineart && sel.activeFilter) applyFilterToSelected(sel.activeFilter);
});
document.getElementById('prop-img-contrast').addEventListener('input', (e) => {
    const sel = state.elements.find(el => el.id === state.selectedId);
    if (!sel || sel.type !== 'image') return;
    sel.contrast = parseInt(e.target.value);
    document.getElementById('val-img-contrast').textContent = sel.contrast;
    render();
});
document.getElementById('prop-img-contrast').addEventListener('change', () => {
    const sel = state.elements.find(el => el.id === state.selectedId);
    if (sel && sel.useLineart && sel.activeFilter) applyFilterToSelected(sel.activeFilter);
});

// --- PROPRIÉTÉS TEXTE ---
['val', 'size', 'color', 'align', 'baseline'].forEach(prop => {
    document.getElementById(`prop-text-${prop}`).addEventListener('input', (e) => {
        const sel = state.elements.find(el => el.id === state.selectedId);
        if (sel && sel.type === 'text') {
            if      (prop === 'val')      sel.text      = e.target.value;
            else if (prop === 'size')     { sel.fontSize = sel.h = parseInt(e.target.value) || 10; }
            else if (prop === 'color')    sel.color     = e.target.value;
            else if (prop === 'align')    sel.textAlign    = e.target.value;
            else if (prop === 'baseline') sel.textBaseline = e.target.value;
            render();
        }
    });
});

// --- CALQUES ---
const moveLayer = (dir) => {
    const idx = state.elements.findIndex(e => e.id === state.selectedId);
    if (idx === -1) return;
    if (dir === 1  && idx < state.elements.length - 1)
        [state.elements[idx], state.elements[idx + 1]] = [state.elements[idx + 1], state.elements[idx]];
    else if (dir === -1 && idx > 0)
        [state.elements[idx], state.elements[idx - 1]] = [state.elements[idx - 1], state.elements[idx]];
    render();
};
document.getElementById('btn-layer-up').addEventListener('click',   () => moveLayer(1));
document.getElementById('btn-layer-down').addEventListener('click', () => moveLayer(-1));

// --- SUPPRESSION ---
document.getElementById('btn-delete').addEventListener('click', () => {
    state.elements  = state.elements.filter(e => e.id !== state.selectedId);
    state.selectedId = null;
    updatePropsPanel(); render();
});

// --- INITIALISATION ---
async function initApp() {
    await Promise.all(
        fontsCatalogue.flatMap(cat => cat.fonts.map(f =>
            document.fonts.load(`400 16px "${f}"`).catch(() => {})
        ))
    );
    initFontDropdown();
    initCanvas();
}

initApp();
