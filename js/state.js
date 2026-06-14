const DPI = 300;
const CM_TO_INCH = 2.54;
const HANDLE_SIZE = 40;

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let state = { widthCm: 10, heightCm: 10, shape: 'rect', elements: [], selectedId: null };
let isDragging = false, isResizing = false;
let dragOffsetX = 0, dragOffsetY = 0;

function cmToPx(cm) { return Math.round((cm / CM_TO_INCH) * DPI); }

function addDpiToPngDataUrl(dataUrl, dpi) {
    const base64Data = dataUrl.split(',')[1];
    const byteString = atob(base64Data);
    let data = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) { data[i] = byteString.charCodeAt(i); }
    let ppm = Math.round((dpi / 2.54) * 100);
    let physChunk = new Uint8Array(21);
    physChunk[0] = 0; physChunk[1] = 0; physChunk[2] = 0; physChunk[3] = 9;
    physChunk[4] = 112; physChunk[5] = 72; physChunk[6] = 89; physChunk[7] = 115;
    physChunk[8]  = (ppm >>> 24) & 255; physChunk[9]  = (ppm >>> 16) & 255;
    physChunk[10] = (ppm >>>  8) & 255; physChunk[11] =  ppm         & 255;
    physChunk[12] = (ppm >>> 24) & 255; physChunk[13] = (ppm >>> 16) & 255;
    physChunk[14] = (ppm >>>  8) & 255; physChunk[15] =  ppm         & 255;
    physChunk[16] = 1;
    let crc = -1;
    for (let i = 4; i < 17; i++) { crc ^= physChunk[i]; for (let j = 0; j < 8; j++) { crc = (crc & 1) ? (crc >>> 1) ^ 0xEDB88320 : crc >>> 1; } }
    crc ^= -1;
    physChunk[17] = (crc >>> 24) & 255; physChunk[18] = (crc >>> 16) & 255;
    physChunk[19] = (crc >>>  8) & 255; physChunk[20] =  crc         & 255;
    let newData = new Uint8Array(data.length + 21);
    newData.set(data.subarray(0, 33), 0);
    newData.set(physChunk, 33);
    newData.set(data.subarray(33), 54);
    let newBinary = '';
    for (let i = 0; i < newData.length; i++) { newBinary += String.fromCharCode(newData[i]); }
    return 'data:image/png;base64,' + window.btoa(newBinary);
}

function computeVisibleCrop(sel) {
    const visX  = Math.max(0, sel.x);
    const visY  = Math.max(0, sel.y);
    const visX2 = Math.min(canvas.width,  sel.x + sel.w);
    const visY2 = Math.min(canvas.height, sel.y + sel.h);
    const visW  = visX2 - visX;
    const visH  = visY2 - visY;
    if (visW <= 0 || visH <= 0) return null;
    const scaleX = sel.img.width  / sel.w;
    const scaleY = sel.img.height / sel.h;
    return {
        visW, visH,
        srcX: (visX - sel.x) * scaleX,
        srcY: (visY - sel.y) * scaleY,
        srcW: visW * scaleX,
        srcH: visH * scaleY,
    };
}

function getBrightenedSource(sel) {
    const b = sel.brightness ?? 100;
    const c = sel.contrast ?? 100;
    if (b === 100 && c === 100) return sel.img;
    const off = document.createElement('canvas');
    off.width = sel.img.width; off.height = sel.img.height;
    const offCtx = off.getContext('2d');
    offCtx.filter = `brightness(${b}%) contrast(${c}%)`;
    offCtx.drawImage(sel.img, 0, 0);
    offCtx.filter = 'none';
    return off;
}
