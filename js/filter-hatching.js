function processHatching(img, spacing = 4, thickness = 1, roughness = 0.5) {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width; offscreen.height = img.height;
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });

    const temp = document.createElement('canvas');
    temp.width = img.width; temp.height = img.height;
    const tCtx = temp.getContext('2d', { willReadFrequently: true });
    tCtx.drawImage(img, 0, 0);
    const data = tCtx.getImageData(0, 0, img.width, img.height).data;

    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, img.width, img.height);
    ctx.strokeStyle = 'black';
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';

    const getLum = (x, y) => {
        if (x < 0 || x >= img.width || y < 0 || y >= img.height) return 255;
        const i = (Math.floor(y) * img.width + Math.floor(x)) * 4;
        return data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114;
    };

    const layers = [
        { angle: 45,  threshold: 180 },
        { angle: -45, threshold: 120 },
        { angle: 0,   threshold: 70  },
        { angle: 90,  threshold: 30  }
    ];
    const diag = Math.sqrt(img.width * img.width + img.height * img.height);

    layers.forEach(layer => {
        const rad = layer.angle * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        for (let offset = -diag; offset < diag; offset += spacing) {
            let isDrawing = false;
            ctx.beginPath();
            for (let t = -diag; t < diag; t += 2) {
                let x = (cos * t) - (sin * offset) + img.width  / 2;
                let y = (sin * t) + (cos * offset) + img.height / 2;
                if (roughness > 0) {
                    x += (Math.random() - 0.5) * roughness;
                    y += (Math.random() - 0.5) * roughness;
                }
                if (x >= 0 && x < img.width && y >= 0 && y < img.height) {
                    if (getLum(x, y) < layer.threshold) {
                        if (!isDrawing) { ctx.moveTo(x, y); isDrawing = true; }
                        else { ctx.lineTo(x, y); }
                    } else { isDrawing = false; }
                } else { isDrawing = false; }
            }
            ctx.stroke();
        }
    });

    if (typeof cv !== 'undefined' && cv.Mat) {
        let src  = cv.imread(img);
        let gray = new cv.Mat();
        cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
        cv.medianBlur(gray, gray, 3);
        let edges = new cv.Mat();
        cv.adaptiveThreshold(gray, edges, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY, 9, 5);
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
