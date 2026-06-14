function processComic(img, isColor = true, inkWeight = 80, levels = 5, edgeThickness = 5) {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width; offscreen.height = img.height;
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });
    if (typeof cv === 'undefined' || !cv.Mat) { ctx.drawImage(img, 0, 0); return offscreen; }

    let src  = cv.imread(img);
    let gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
    let edges = new cv.Mat();
    let blurSize = edgeThickness % 2 === 0 ? edgeThickness + 1 : edgeThickness;
    cv.medianBlur(gray, gray, blurSize);
    cv.adaptiveThreshold(gray, edges, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY, 9, 5);
    let shadows = new cv.Mat();
    cv.threshold(gray, shadows, inkWeight, 255, cv.THRESH_BINARY);
    let combinedInk = new cv.Mat();
    cv.bitwise_and(edges, shadows, combinedInk);
    const inkCanvas = document.createElement('canvas');
    inkCanvas.width = img.width; inkCanvas.height = img.height;
    cv.imshow(inkCanvas, combinedInk);

    if (isColor) {
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, img.width, img.height);
        const data = imgData.data;
        const factor = 255 / (levels - 1);
        for (let i = 0; i < data.length; i += 4) {
            let r = data[i], g = data[i+1], b = data[i+2];
            let max = Math.max(r, g, b);
            if (max > 0) {
                data[i]   = Math.min(255, r + (max - r) * 0.4);
                data[i+1] = Math.min(255, g + (max - g) * 0.4);
                data[i+2] = Math.min(255, b + (max - b) * 0.4);
            }
            data[i]   = Math.round(data[i]   / factor) * factor;
            data[i+1] = Math.round(data[i+1] / factor) * factor;
            data[i+2] = Math.round(data[i+2] / factor) * factor;
        }
        ctx.putImageData(imgData, 0, 0);
    } else {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, img.width, img.height);
    }

    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(inkCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    const finalData = ctx.getImageData(0, 0, img.width, img.height);
    for (let i = 0; i < finalData.data.length; i += 4) {
        if (finalData.data[i] > 240 && finalData.data[i+1] > 240 && finalData.data[i+2] > 240)
            finalData.data[i+3] = 0;
    }
    ctx.putImageData(finalData, 0, 0);
    src.delete(); gray.delete(); edges.delete(); shadows.delete(); combinedInk.delete();
    return offscreen;
}
