function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (state.shape === 'round') {
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2, 0, Math.PI * 2);
        ctx.clip();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    state.elements.forEach(el => {
        if (el.type === 'image') {
            const source = el.useLineart ? el.lineartCanvas : el.img;
            if (source) {
                ctx.save();
                if (!el.useLineart) {
                    const b = el.brightness ?? 100;
                    const c = el.contrast ?? 100;
                    if (b !== 100 || c !== 100)
                        ctx.filter = `brightness(${b}%) contrast(${c}%)`;
                }
                ctx.drawImage(source, el.x, el.y, el.w, el.h);
                ctx.restore();
            }
        } else if (el.type === 'text') {
            ctx.save();
            ctx.font = `${el.fontSize}px "${el.font}"`;
            ctx.fillStyle = el.color;
            el.w = ctx.measureText(el.text).width;
            el.h = el.fontSize;
            let renderX = el.textAlign === 'center' ? el.x + el.w / 2 : (el.textAlign === 'right' ? el.x + el.w : el.x);
            let renderY = el.textBaseline === 'middle' ? el.y + el.h / 2 : (el.textBaseline === 'bottom' ? el.y + el.h : el.y);
            ctx.textAlign    = el.textAlign;
            ctx.textBaseline = el.textBaseline;
            ctx.fillText(el.text, renderX, renderY);
            ctx.restore();
        }
    });
    ctx.restore();

    const selected = state.elements.find(e => e.id === state.selectedId);
    if (selected) {
        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth   = 4;
        ctx.setLineDash([10, 10]);
        ctx.strokeRect(selected.x, selected.y, selected.w, selected.h);
        ctx.setLineDash([]);
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(selected.x + selected.w - HANDLE_SIZE / 2, selected.y + selected.h - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
    }
}

function getMousePos(e) {
    const rect   = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
}
