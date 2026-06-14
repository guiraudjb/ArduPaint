// --- VECTORISATION IMAGETRACER ---

function buildTracerOptions(mode, pathOmit, simplify, blurRadius, numColors) {
    const base = {
        ltres: 1, qtres: 1, pathomit: pathOmit, simplifytolerance: simplify,
        roundcoords: 2, blurradius: blurRadius, blurdelta: 20, viewbox: true
    };
    if (mode === 'bw') {
        return { ...base, colorsampling: 0, numberofcolors: 2,
            pal: [{ r:0, g:0, b:0, a:255 }, { r:255, g:255, b:255, a:255 }] };
    }
    return { ...base, colorsampling: 2, numberofcolors: numColors, mincolorratio: 0.01, colorquantcycles: 5 };
}

function processWithImageTracer(img, mode = 'bw', pathOmit = 16, simplify = 1, blurRadius = 0, numColors = 6) {
    return new Promise((resolve) => {
        const offscreen = document.createElement('canvas');
        offscreen.width = img.width; offscreen.height = img.height;
        const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
        if (typeof ImageTracer === 'undefined') {
            offCtx.drawImage(img, 0, 0);
            return resolve({ canvas: offscreen, svg: '' });
        }
        offCtx.drawImage(img, 0, 0);
        const options = buildTracerOptions(mode, pathOmit, simplify, blurRadius, numColors);
        const imgData = offCtx.getImageData(0, 0, img.width, img.height);
        const svgString = ImageTracer.imagedataToSVG(imgData, options);
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        const newImg = new Image();
        newImg.onload = () => {
            offCtx.clearRect(0, 0, offscreen.width, offscreen.height);
            offCtx.drawImage(newImg, 0, 0);
            const finalData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
            for (let i = 0; i < finalData.data.length; i += 4) {
                if (finalData.data[i] > 240 && finalData.data[i+1] > 240 && finalData.data[i+2] > 240)
                    finalData.data[i+3] = 0;
            }
            offCtx.putImageData(finalData, 0, 0);
            URL.revokeObjectURL(url);
            resolve({ canvas: offscreen, svg: svgString });
        };
        newImg.src = url;
    });
}

// --- PALETTE DE COULEURS SVG ---

function rgbToHex(rgb) {
    const m = rgb.match(/\d+/g);
    return '#' + m.map(n => parseInt(n).toString(16).padStart(2, '0')).join('');
}

function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return `rgb(${r},${g},${b})`;
}

function extractSVGColors(svgString) {
    const seen = new Set(), colors = [];
    for (const m of svgString.matchAll(/fill="(rgb\(\d+,\d+,\d+\))"/g)) {
        if (!seen.has(m[1])) { seen.add(m[1]); colors.push(m[1]); }
    }
    return colors;
}

function applyRecoloredSVG(sel) {
    if (!sel || !sel.lineartSVG) return;
    const blob = new Blob([sel.lineartSVG], { type: 'image/svg+xml;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const img  = new Image();
    img.onload = () => {
        const off = document.createElement('canvas');
        off.width = sel.img.width; off.height = sel.img.height;
        off.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, off.width, off.height);
        sel.lineartCanvas = off;
        URL.revokeObjectURL(url);
        updateTracerPreview(sel);
        render();
    };
    img.src = url;
}

function renderColorSwatches(sel) {
    const container = document.getElementById('tracer-color-swatches');
    const row = document.getElementById('tracer-swatches-row');
    if (!sel || !sel.lineartSVG) { container.style.display = 'none'; return; }
    const colors = extractSVGColors(sel.lineartSVG);
    if (colors.length === 0) { container.style.display = 'none'; return; }

    row.innerHTML = '';
    colors.forEach((color, i) => {
        const hex  = rgbToHex(color);
        const wrap = document.createElement('div');
        wrap.style.cssText = `position:relative;width:34px;height:34px;border-radius:5px;border:2px solid #555;background:${color};cursor:pointer;flex-shrink:0;`;
        wrap.title = `Fil ${i + 1} — ${hex} (cliquer pour changer)`;

        const input = document.createElement('input');
        input.type  = 'color';
        input.value = hex;
        input.dataset.currentRgb = color;
        input.style.cssText = 'position:absolute;opacity:0;width:100%;height:100%;top:0;left:0;padding:0;border:none;cursor:pointer;';

        let debounce = null;
        input.addEventListener('input', (e) => {
            const oldRgb = e.target.dataset.currentRgb;
            const newRgb = hexToRgb(e.target.value);
            sel.lineartSVG = sel.lineartSVG.replaceAll(oldRgb, newRgb);
            e.target.dataset.currentRgb = newRgb;
            wrap.style.background = newRgb;
            clearTimeout(debounce);
            debounce = setTimeout(() => applyRecoloredSVG(sel), 80);
        });

        wrap.appendChild(input);
        row.appendChild(wrap);
    });
    container.style.display = 'block';
}

// --- APERÇU SVG TEMPS RÉEL ---

function showTracerSpinner() {
    const panel   = document.getElementById('tracer-preview-panel');
    const spinner = document.getElementById('tracer-preview-spinner');
    spinner.innerHTML = '<span class="spinning">↻</span> Calcul…';
    spinner.style.display = 'inline';
    panel.style.display = 'block';
}

function updateTracerPreview(sel) {
    const panel   = document.getElementById('tracer-preview-panel');
    const imgEl   = document.getElementById('tracer-preview-img');
    const stats   = document.getElementById('tracer-preview-stats');
    const spinner = document.getElementById('tracer-preview-spinner');
    if (!sel || !sel.lineartCanvas) { panel.style.display = 'none'; return; }

    spinner.style.display = 'none';

    const crop = computeVisibleCrop(sel);
    const srcX = crop ? crop.srcX : 0;
    const srcY = crop ? crop.srcY : 0;
    const srcW = crop ? crop.srcW : sel.lineartCanvas.width;
    const srcH = crop ? crop.srcH : sel.lineartCanvas.height;

    const pv = document.createElement('canvas');
    pv.width  = Math.max(1, Math.round(srcW));
    pv.height = Math.max(1, Math.round(srcH));
    pv.getContext('2d').drawImage(sel.lineartCanvas, srcX, srcY, srcW, srcH, 0, 0, pv.width, pv.height);
    imgEl.src = pv.toDataURL();

    const pathCount  = sel.lineartSVG ? (sel.lineartSVG.match(/<path/g)  || []).length : '–';
    const groupCount = sel.lineartSVG ? (sel.lineartSVG.match(/<g /g)    || []).length : '–';
    const visW    = crop ? crop.visW : sel.w;
    const visH    = crop ? crop.visH : sel.h;
    const widthMm  = (visW * 25.4 / DPI).toFixed(1);
    const heightMm = (visH * 25.4 / DPI).toFixed(1);
    const kb   = sel.lineartSVG ? (sel.lineartSVG.length / 1024).toFixed(1) : '–';
    const mode = document.getElementById('tr-mode').value === 'bw' ? 'Monochrome' : 'Couleurs';
    const isCropped = crop && (crop.visW < sel.w - 1 || crop.visH < sel.h - 1);

    stats.innerHTML = `${pathCount} chemins · ${groupCount} couleur(s) · ${mode}<br>`
        + `${widthMm} × ${heightMm} mm · ${kb} Ko`
        + (isCropped ? `<br><span style="color:var(--accent);font-size:0.7rem">⚠ Zone tronquée au canvas</span>` : '');

    panel.style.display = 'block';
    renderColorSwatches(sel);
}

function hideTracerPreview() {
    document.getElementById('tracer-preview-panel').style.display = 'none';
    document.getElementById('tracer-preview-img').src = '';
    document.getElementById('tracer-color-swatches').style.display = 'none';
}
