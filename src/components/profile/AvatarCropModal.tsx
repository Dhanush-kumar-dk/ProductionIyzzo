import React, { useState, useRef, useEffect } from "react";
import { XMarkIcon, MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon, CheckIcon } from "@heroicons/react/24/outline";

interface AvatarCropModalProps {
  imageSrc: string;
  onCropComplete: (croppedDataUrl: string) => void;
  onClose: () => void;
}

export default function AvatarCropModal({ imageSrc, onCropComplete, onClose }: AvatarCropModalProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      imgRef.current = img;
      draw();
    };
  }, [imageSrc]);

  useEffect(() => {
    draw();
  }, [zoom, pan]);

  const draw = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);

    // Save context for circular clipping
    ctx.save();

    // Scale calculation
    const aspect = img.width / img.height;
    let baseW = size;
    let baseH = size;
    if (aspect > 1) {
      baseW = size * aspect;
    } else {
      baseH = size / aspect;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const drawX = (size - drawW) / 2 + pan.x;
    const drawY = (size - drawH) / 2 + pan.y;

    // Draw Image
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    // Dark overlay outside circle
    ctx.fillStyle = "rgba(11, 19, 43, 0.55)";
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2, true);
    ctx.fill();

    // Circle border
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleCrop = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    // Render final 300x300 circular icon onto a clean export canvas
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = 320;
    exportCanvas.height = 320;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    const size = exportCanvas.width;
    const scale = size / canvas.width;

    const aspect = img.width / img.height;
    let baseW = size;
    let baseH = size;
    if (aspect > 1) {
      baseW = size * aspect;
    } else {
      baseH = size / aspect;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const drawX = (size - drawW) / 2 + pan.x * scale;
    const drawY = (size - drawH) / 2 + pan.y * scale;

    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();

    const dataUrl = exportCanvas.toDataURL("image/jpeg", 0.92);
    onCropComplete(dataUrl);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-overlay backdrop-blur-sm animate-fade-in">
      <div className="bg-surface rounded-xl shadow-xl max-w-sm w-full overflow-hidden border border-border font-sans">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-h3 font-bold text-ink">Crop &amp; position avatar</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-sunken transition"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Canvas Area */}
        <div className="p-6 flex flex-col items-center bg-surface-sunken">
          <div
            className="relative cursor-move rounded-xl overflow-hidden shadow-xs border border-border bg-surface-inverse select-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <canvas ref={canvasRef} width={280} height={280} className="block" />
          </div>
          <span className="text-caption text-ink-subtle mt-3 font-medium">
            Drag image to position · Adjust zoom below
          </span>
        </div>

        {/* Zoom Controls */}
        <div className="px-6 py-3 border-t border-border bg-surface flex items-center gap-3">
          <MagnifyingGlassMinusIcon className="w-4 h-4 text-ink-subtle flex-shrink-0" />
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-surface-sunken rounded-lg appearance-none cursor-pointer accent-action"
          />
          <MagnifyingGlassPlusIcon className="w-4 h-4 text-ink-subtle flex-shrink-0" />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-surface-sunken border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[44px] text-label font-semibold text-ink-muted hover:bg-surface rounded-lg transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCrop}
            className="yn-btn yn-btn--action inline-flex items-center gap-1.5"
          >
            <CheckIcon className="w-4 h-4" />
            Apply avatar
          </button>
        </div>
      </div>
    </div>
  );
}
