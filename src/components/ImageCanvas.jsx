import React, { useRef, useState, useEffect, useCallback } from 'react';

const CORNER = 14; // corner accent length in px

/**
 * ImageCanvas
 * ──────────────────────────────────────────────────────────────────────────────
 * Renders an image on a <canvas> and lets the user draw a single bounding box.
 * Reports the box as percentages (0–100) so it is resolution-independent.
 *
 * Props
 *   imageSrc   : string   — data-URI of the uploaded image
 *   onBoxDrawn : fn(box: { x, y, width, height }, imageBase64: string)
 *   isAnalyzing: bool     — shows an overlay while the API is running
 *   onClear    : fn()     — called when the user clicks "Clear"
 */
const ImageCanvas = ({ imageSrc, onBoxDrawn, isAnalyzing, onClear }) => {
  const canvasRef   = useRef(null);
  const imgRef      = useRef(new Image());
  const [drag, setDrag]       = useState(false);
  const [start, setStart]     = useState(null);
  const [liveBox, setLiveBox] = useState(null);   // while dragging
  const [doneBox, setDoneBox] = useState(null);   // committed box

  // ── Draw everything on the canvas ──────────────────────────────────────
  const paint = useCallback((live, done) => {
    const canvas = canvasRef.current;
    const img    = imgRef.current;
    if (!canvas || !img.complete || !img.naturalWidth) return;

    canvas.width  = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    // committed box (cyan)
    if (done) drawBox(ctx, done, '#00e5ff', 'rgba(0,229,255,0.06)', false);
    // live drag box (orange dashed)
    if (live) drawBox(ctx, live, '#ff7043', 'rgba(255,112,67,0.04)', true);
  }, []);

  function drawBox(ctx, b, stroke, fill, dashed) {
    ctx.save();
    if (dashed) ctx.setLineDash([8, 4]);
    ctx.lineWidth   = 2.5;
    ctx.strokeStyle = stroke;
    ctx.fillStyle   = fill;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.setLineDash([]);

    if (!dashed) {
      // Corner accents
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth   = 3.5;
      const corners = [
        [[b.x, b.y + CORNER], [b.x, b.y], [b.x + CORNER, b.y]],
        [[b.x + b.w - CORNER, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + CORNER]],
        [[b.x, b.y + b.h - CORNER], [b.x, b.y + b.h], [b.x + CORNER, b.y + b.h]],
        [[b.x + b.w - CORNER, b.y + b.h], [b.x + b.w, b.y + b.h], [b.x + b.w, b.y + b.h - CORNER]],
      ];
      corners.forEach(pts => {
        ctx.beginPath();
        ctx.moveTo(...pts[0]);
        ctx.lineTo(...pts[1]);
        ctx.lineTo(...pts[2]);
        ctx.stroke();
      });

      // Size label
      const label = `${Math.round(b.w)}×${Math.round(b.h)}px`;
      ctx.font      = 'bold 11px DM Sans, sans-serif';
      ctx.fillStyle = stroke;
      ctx.fillText(label, b.x + 4, b.y - 5 > 0 ? b.y - 5 : b.y + 14);
    }
    ctx.restore();
  }

  // Load image into ref and paint
  useEffect(() => {
    const img = imgRef.current;
    img.onload = () => paint(null, null);
    img.src = imageSrc;
  }, [imageSrc, paint]);

  useEffect(() => { paint(liveBox, doneBox); }, [liveBox, doneBox, paint]);

  // ── Pointer position relative to canvas pixel space ───────────────────
  const canvasXY = e => {
    const canvas = canvasRef.current;
    const rect   = canvas.getBoundingClientRect();
    const sx     = canvas.width  / rect.width;
    const sy     = canvas.height / rect.height;
    const cx     = e.touches ? e.touches[0].clientX : e.clientX;
    const cy     = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - rect.left) * sx, y: (cy - rect.top) * sy };
  };

  // ── Event handlers ─────────────────────────────────────────────────────
  const onDown = e => {
    if (isAnalyzing) return;
    e.preventDefault();
    setStart(canvasXY(e));
    setDrag(true);
    setDoneBox(null);
    setLiveBox(null);
  };
//Save starting point
//Enable dragging
//Reset old box
  const onMove = e => {
    if (!drag || !start) return;
    e.preventDefault();
    const p = canvasXY(e);
    setLiveBox({ x: Math.min(start.x, p.x), y: Math.min(start.y, p.y),
                 w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) });
  };
//Top-left corner using Math.min
//Width/height using Math.abs
  const onUp = e => {
    if (!drag || !start) return;
    e.preventDefault();
    const p = canvasXY(e);
    const b = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y),
                w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) };

    setDrag(false);
    setLiveBox(null);

    if (b.w < 12 || b.h < 12) return; // too small — ignore

    setDoneBox(b);

    //Same calculation as move — but now:

//Stored as final box (doneBox)
//liveBox is cleared
   
    const canvas  = canvasRef.current;
    const pctBox  = {
      x:      (b.x / canvas.width)  * 100,
      y:      (b.y / canvas.height) * 100,
      width:  (b.w / canvas.width)  * 100,
      height: (b.h / canvas.height) * 100,
    };
    onBoxDrawn(pctBox, imageSrc);
  };
//Convert to percentage (VERY IMPORTANT)
//This makes your system scalable
  const handleClear = () => {
    setDoneBox(null);
    setLiveBox(null);
    paint(null, null);
    onClear?.();
  };

  if (!imageSrc) return null;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <canvas
        ref={canvasRef}
        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp}
        onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}
        style={{
          width: '100%', display: 'block', borderRadius: 10,
          cursor: isAnalyzing ? 'wait' : 'crosshair', userSelect: 'none',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      />

      {/* Hint */}
      {!doneBox && !drag && !isAnalyzing && (
        <div style={{
          position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.7)', color: '#ccc', fontSize: 11,
          borderRadius: 20, padding: '4px 14px', whiteSpace: 'nowrap', pointerEvents: 'none',
          backdropFilter: 'blur(4px)',
        }}>
          ✦ Drag to select an object
        </div>
      )}

      {/* Analysing overlay */}
      {isAnalyzing && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)',
          borderRadius: 10, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 10,
        }}>
          <div className="spin" />
          <span style={{ color: '#00e5ff', fontSize: 13, fontWeight: 600, letterSpacing: '0.5px' }}>
            Analysing region…
          </span>
        </div>
      )}

      {/* Clear */}
      {doneBox && !isAnalyzing && (
        <button onClick={handleClear} className="canvas-clear-btn">
          ✕ Clear
        </button>
      )}
    </div>
  );
};

export default ImageCanvas;
