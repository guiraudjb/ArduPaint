function processPopArt(img, paletteIndex = 0, smooth = 5, dotSize = 3, shadowThresh = 60) {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width; offscreen.height = img.height;
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });
    if (typeof cv === 'undefined' || !cv.Mat) { ctx.drawImage(img, 0, 0); return offscreen; }

    let src  = cv.imread(img);
    let blur = new cv.Mat();
    smooth = smooth % 2 === 0 ? smooth + 1 : smooth;
    cv.medianBlur(src, blur, smooth);
    cv.imshow(offscreen, blur);
    src.delete(); blur.delete();

    const imgData = ctx.getImageData(0, 0, img.width, img.height);
    const data = imgData.data;

    // [Encre, Couleur Base, Couleur Lumière, Fond, Utilise_Points_BenDay, Couleur_Fond_Points]
    const palettes = [
        { c1: [0,0,0],     c2: [236,0,140],   c3: [255,242,0],   c4: [0,174,239],   dots: false },
        { c1: [0,0,0],     c2: [255,0,0],     c3: [255,242,0],   c4: [255,255,255], dots: true,  dotBg: [255,255,255] },
        { c1: [20,20,50],  c2: [255,0,128],   c3: [155,0,255],   c4: [0,255,255],   dots: false },
        { c1: [0,49,83],   c2: [215,26,33],   c3: [110,164,180], c4: [252,228,168], dots: true,  dotBg: [252,228,168] }
    ];

    const pal      = palettes[paletteIndex];
    const space    = dotSize * 2;
    const radiusSq = dotSize * dotSize;
    const midThresh   = 130;
    const lightThresh = 190;

    for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < img.width; x++) {
            const i   = (y * img.width + x) * 4;
            const lum = data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114;
            let outColor;

            if (lum < shadowThresh) {
                outColor = pal.c1;
            } else if (lum < midThresh) {
                if (pal.dots) {
                    const isEvenRow = Math.floor(y / space) % 2 === 0;
                    const offsetX   = isEvenRow ? 0 : dotSize;
                    const dx = ((x + offsetX) % space) - space / 2;
                    const dy = (y % space) - space / 2;
                    outColor = (dx * dx + dy * dy < radiusSq) ? pal.c2 : pal.dotBg;
                } else {
                    outColor = pal.c2;
                }
            } else if (lum < lightThresh) {
                outColor = pal.c3;
            } else {
                outColor = pal.c4;
            }

            data[i] = outColor[0]; data[i+1] = outColor[1]; data[i+2] = outColor[2]; data[i+3] = 255;
        }
    }
    ctx.putImageData(imgData, 0, 0);

    let src2  = cv.imread(img);
    let gray  = new cv.Mat();
    cv.cvtColor(src2, gray, cv.COLOR_RGBA2GRAY, 0);
    cv.medianBlur(gray, gray, 5);
    let edges = new cv.Mat();
    cv.adaptiveThreshold(gray, edges, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY, 9, 5);
    const edgeCanvas = document.createElement('canvas');
    edgeCanvas.width = img.width; edgeCanvas.height = img.height;
    cv.imshow(edgeCanvas, edges);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(edgeCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    src2.delete(); gray.delete(); edges.delete();

    const finalData = ctx.getImageData(0, 0, img.width, img.height);
    for (let i = 0; i < finalData.data.length; i += 4) {
        if (finalData.data[i] > 240 && finalData.data[i+1] > 240 && finalData.data[i+2] > 240)
            finalData.data[i+3] = 0;
    }
    ctx.putImageData(finalData, 0, 0);
    return offscreen;
}
