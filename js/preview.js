function updateFilterPreview(sel) {
    const panel = document.getElementById('filter-preview-panel');
    const imgEl = document.getElementById('filter-preview-img');
    if (!sel || !sel.lineartCanvas) { panel.style.display = 'none'; return; }

    const crop = computeVisibleCrop(sel);
    const srcX = crop ? crop.srcX : 0;
    const srcY = crop ? crop.srcY : 0;
    const srcW = crop ? crop.srcW : sel.lineartCanvas.width;
    const srcH = crop ? crop.srcH : sel.lineartCanvas.height;

    const pv = document.createElement('canvas');
    pv.width  = Math.max(1, Math.round(srcW));
    pv.height = Math.max(1, Math.round(srcH));
    const pvCtx = pv.getContext('2d');

    pvCtx.fillStyle = '#ffffff';
    pvCtx.fillRect(0, 0, pv.width, pv.height);

    if (state.shape === 'round' && crop) {
        const sx = pv.width  / crop.visW;
        const sy = pv.height / crop.visH;
        pvCtx.save();
        pvCtx.beginPath();
        pvCtx.ellipse(
            (canvas.width  / 2 - Math.max(0, sel.x)) * sx,
            (canvas.height / 2 - Math.max(0, sel.y)) * sy,
            (canvas.width  / 2) * sx,
            (canvas.height / 2) * sy,
            0, 0, Math.PI * 2
        );
        pvCtx.clip();
    }
    pvCtx.drawImage(sel.lineartCanvas, srcX, srcY, srcW, srcH, 0, 0, pv.width, pv.height);
    if (state.shape === 'round' && crop) pvCtx.restore();

    imgEl.src = pv.toDataURL();
    panel.style.display = 'block';
}

function hideFilterPreview() {
    document.getElementById('filter-preview-panel').style.display = 'none';
}
