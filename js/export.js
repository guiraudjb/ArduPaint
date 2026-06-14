// --- EXPORT PNG HD ---
document.getElementById('btn-export').addEventListener('click', () => {
    const prevSelected = state.selectedId;
    state.selectedId = null;
    render();

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width  = canvas.width;
    exportCanvas.height = canvas.height;
    const eCtx     = exportCanvas.getContext('2d', { willReadFrequently: true });
    const isMirror = document.getElementById('export-mirror').checked;

    if (isMirror) { eCtx.translate(exportCanvas.width, 0); eCtx.scale(-1, 1); }
    eCtx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
    eCtx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `transfert_vernis_${isMirror ? 'miroir_' : ''}${state.widthCm}x${state.heightCm}cm.png`;
    const rawDataUrl = exportCanvas.toDataURL('image/png');
    link.href = addDpiToPngDataUrl(rawDataUrl, DPI);
    link.click();

    state.selectedId = prevSelected;
    render();
});

// --- EXPORT SVG BRODERIE BROTHER / INK/STITCH ---
document.getElementById('btn-export-svg').addEventListener('click', () => {
    const sel = state.elements.find(e => e.id === state.selectedId);
    if (!sel || sel.type !== 'image' || !sel.useLineart || sel.activeFilter !== 'tracer') {
        alert("Pour l'export Broderie, sélectionnez une image et appliquez le filtre 'Vectorisation (ImageTracer)'.");
        return;
    }

    const crop = computeVisibleCrop(sel);
    if (!crop) {
        alert("L'image est entièrement hors du canvas — repositionnez-la avant d'exporter.");
        return;
    }

    const mode      = document.getElementById('tr-mode').value;
    const pathOmit  = parseInt(document.getElementById('tr-omit').value);
    const simplify  = parseFloat(document.getElementById('tr-simple').value);
    const blurRadius = parseInt(document.getElementById('tr-blur').value);
    const numColors = parseInt(document.getElementById('tr-colors').value);

    const visX = Math.max(0, sel.x);
    const visY = Math.max(0, sel.y);
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width  = Math.round(crop.srcW);
    srcCanvas.height = Math.round(crop.srcH);
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });

    const sx = srcCanvas.width  / crop.visW;
    const sy = srcCanvas.height / crop.visH;
    const cx_clip = (canvas.width  / 2 - visX) * sx;
    const cy_clip = (canvas.height / 2 - visY) * sy;
    const rx_clip = (canvas.width  / 2) * sx;
    const ry_clip = (canvas.height / 2) * sy;

    const b = sel.brightness ?? 100;
    if (b !== 100) srcCtx.filter = `brightness(${b}%)`;

    if (state.shape === 'round') {
        srcCtx.fillStyle = '#ffffff';
        srcCtx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
        srcCtx.save();
        srcCtx.beginPath();
        srcCtx.ellipse(cx_clip, cy_clip, rx_clip, ry_clip, 0, 0, Math.PI * 2);
        srcCtx.clip();
    }
    srcCtx.drawImage(sel.img, crop.srcX, crop.srcY, crop.srcW, crop.srcH, 0, 0, srcCanvas.width, srcCanvas.height);
    if (state.shape === 'round') srcCtx.restore();
    srcCtx.filter = 'none';

    const options  = buildTracerOptions(mode, pathOmit, simplify, blurRadius, numColors);
    const imgData  = srcCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    let svgString  = ImageTracer.imagedataToSVG(imgData, options);

    // Réappliquer les couleurs éditées par l'utilisateur (swatches)
    if (sel.lineartSVGOriginal && sel.lineartSVG !== sel.lineartSVGOriginal) {
        const origColors = extractSVGColors(sel.lineartSVGOriginal);
        const currColors = extractSVGColors(sel.lineartSVG);
        origColors.forEach((orig, i) => {
            if (currColors[i] && currColors[i] !== orig)
                svgString = svgString.replaceAll(orig, currColors[i]);
        });
    }

    const widthMm  = (crop.visW * 25.4 / DPI).toFixed(2);
    const heightMm = (crop.visH * 25.4 / DPI).toFixed(2);

    svgString = svgString
        .replace('<svg ', '<svg xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.0.dtd" ')
        .replace(/width="[^"]*"/,  `width="${widthMm}mm"`)
        .replace(/height="[^"]*"/, `height="${heightMm}mm"`);

    let layerIndex = 0;
    svgString = svgString.replace(/<g /g, () => {
        layerIndex++;
        return `<g inkscape:label="Couleur ${layerIndex}" inkscape:groupmode="layer" `;
    });

    if (state.shape === 'round') {
        const clipDef = `<defs><clipPath id="rc">`
            + `<ellipse cx="${cx_clip.toFixed(1)}" cy="${cy_clip.toFixed(1)}" rx="${rx_clip.toFixed(1)}" ry="${ry_clip.toFixed(1)}"/>`
            + `</clipPath></defs>`;
        svgString = svgString
            .replace(/(<svg[^>]*>)/, `$1${clipDef}<g clip-path="url(#rc)">`)
            .replace('</svg>', '</g></svg>');
    }

    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `broderie_${widthMm}x${heightMm}mm_${mode}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
});
