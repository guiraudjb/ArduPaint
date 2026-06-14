function processWithOpenCV(img, blockSize = 9, cValue = 5) {
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width; offscreen.height = img.height;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (typeof cv === 'undefined' || !cv.Mat) { offCtx.drawImage(img, 0, 0); return offscreen; }

    let src = cv.imread(img);
    let gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
    cv.medianBlur(gray, gray, 3);
    let dst = new cv.Mat();
    blockSize = blockSize % 2 === 0 ? blockSize + 1 : blockSize;
    cv.adaptiveThreshold(gray, dst, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, blockSize, cValue);
    cv.imshow(offscreen, dst);
    src.delete(); gray.delete(); dst.delete();

    const imgData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i] > 200 && data[i+1] > 200 && data[i+2] > 200) data[i+3] = 0;
    }
    offCtx.putImageData(imgData, 0, 0);
    return offscreen;
}
