function processSketchPencil(img, blurKernelSize = 51, contrast = 1.2, edgeWeight = 0.4, grainAmount = 30) {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width; offscreen.height = img.height;
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });
    if (typeof cv === 'undefined' || !cv.Mat) { ctx.drawImage(img, 0, 0); return offscreen; }

    let src  = cv.imread(img);
    let gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
    let inv = new cv.Mat();
    cv.bitwise_not(gray, inv);
    blurKernelSize = blurKernelSize % 2 === 0 ? blurKernelSize + 1 : blurKernelSize;
    cv.GaussianBlur(inv, inv, new cv.Size(blurKernelSize, blurKernelSize), 0);

    const cGray = document.createElement('canvas'); cGray.width = img.width; cGray.height = img.height; cv.imshow(cGray, gray);
    const cBlur = document.createElement('canvas'); cBlur.width = img.width; cBlur.height = img.height; cv.imshow(cBlur, inv);
    const dG = cGray.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, img.width, img.height).data;
    const dB = cBlur.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, img.width, img.height).data;
    const dodgeData = new ImageData(img.width, img.height);

    for (let i = 0; i < dodgeData.data.length; i += 4) {
        let v = dB[i] === 255 ? 255 : Math.min(255, (dG[i] * 255) / (255 - dB[i]));
        v = 255 - (255 - v) * contrast;
        v = Math.max(0, Math.min(255, v));
        if (grainAmount > 0 && v < 250) {
            const noise = (Math.random() - 0.5) * grainAmount;
            const grainFactor = (255 - v) / 255;
            v += noise * grainFactor;
        }
        dodgeData.data[i] = dodgeData.data[i+1] = dodgeData.data[i+2] = v;
        dodgeData.data[i+3] = 255;
    }
    ctx.putImageData(dodgeData, 0, 0);

    if (edgeWeight > 0) {
        let edges = new cv.Mat();
        cv.adaptiveThreshold(gray, edges, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 9, 4);
        const edgeCanvas = document.createElement('canvas');
        edgeCanvas.width = img.width; edgeCanvas.height = img.height;
        cv.imshow(edgeCanvas, edges);
        ctx.globalAlpha = edgeWeight;
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(edgeCanvas, 0, 0);
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
        edges.delete();
    }

    const finalData = ctx.getImageData(0, 0, img.width, img.height);
    for (let i = 0; i < finalData.data.length; i += 4) {
        if (finalData.data[i] > 240 && finalData.data[i+1] > 240 && finalData.data[i+2] > 240)
            finalData.data[i+3] = 0;
    }
    ctx.putImageData(finalData, 0, 0);
    src.delete(); gray.delete(); inv.delete();
    return offscreen;
}
