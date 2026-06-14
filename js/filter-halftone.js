function processHalftone(img, dotSize = 6, shadowThreshold = 60, highlightThreshold = 200, lineartBlockSize = 9) {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width; offscreen.height = img.height;
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, img.width, img.height);
    const data = imgData.data;

    const toneCanvas = document.createElement('canvas');
    toneCanvas.width = img.width; toneCanvas.height = img.height;
    const toneCtx = toneCanvas.getContext('2d');
    toneCtx.fillStyle = 'white';
    toneCtx.fillRect(0, 0, img.width, img.height);
    toneCtx.fillStyle = 'black';

    for (let y = 0; y < img.height; y += dotSize) {
        const isEvenRow = Math.floor(y / dotSize) % 2 === 0;
        const rowOffset = isEvenRow ? 0 : (dotSize / 2);
        for (let x = -dotSize; x < img.width + dotSize; x += dotSize) {
            const cx = Math.floor(x + rowOffset);
            const cy = Math.floor(y);
            if (cx >= 0 && cx < img.width && cy >= 0 && cy < img.height) {
                const i = (cy * img.width + cx) * 4;
                const brightness = data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114;
                if (brightness >= highlightThreshold) continue;
                if (brightness <= shadowThreshold) {
                    toneCtx.fillRect(cx - dotSize, cy - dotSize, dotSize * 2, dotSize * 2);
                    continue;
                }
                const range = highlightThreshold - shadowThreshold;
                const normalizedBrightness = (brightness - shadowThreshold) / range;
                const radius = (1 - normalizedBrightness) * (dotSize / 1.3);
                if (radius > 0.5) {
                    toneCtx.beginPath();
                    toneCtx.arc(cx, cy, radius, 0, Math.PI * 2);
                    toneCtx.fill();
                }
            }
        }
    }

    ctx.clearRect(0, 0, img.width, img.height);
    ctx.drawImage(toneCanvas, 0, 0);

    if (typeof cv !== 'undefined' && cv.Mat) {
        let src = cv.imread(img);
        let gray = new cv.Mat();
        cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
        cv.medianBlur(gray, gray, 3);
        let edges = new cv.Mat();
        lineartBlockSize = lineartBlockSize % 2 === 0 ? lineartBlockSize + 1 : lineartBlockSize;
        cv.adaptiveThreshold(gray, edges, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, lineartBlockSize, 5);
        const edgeCanvas = document.createElement('canvas');
        edgeCanvas.width = img.width; edgeCanvas.height = img.height;
        cv.imshow(edgeCanvas, edges);
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(edgeCanvas, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        src.delete(); gray.delete(); edges.delete();
    }

    const finalData = ctx.getImageData(0, 0, img.width, img.height);
    for (let i = 0; i < finalData.data.length; i += 4) {
        if (finalData.data[i] > 240 && finalData.data[i+1] > 240 && finalData.data[i+2] > 240)
            finalData.data[i+3] = 0;
    }
    ctx.putImageData(finalData, 0, 0);
    return offscreen;
}
