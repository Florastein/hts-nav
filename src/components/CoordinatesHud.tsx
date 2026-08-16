import React, { useState } from 'react';
import { Copy, Check, Crosshair } from 'lucide-react';

interface CoordinatesHudProps {
  cursorCoords: { lat: number; lng: number } | null;
  centerCoords: { lat: number; lng: number };
  zoom: number;
}

export const CoordinatesHud: React.FC<CoordinatesHudProps> = ({
  cursorCoords,
  centerCoords,
  zoom,
}) => {
  const [copied, setCopied] = useState(false);

  const displayLat = cursorCoords ? cursorCoords.lat : centerCoords.lat;
  const displayLng = cursorCoords ? cursorCoords.lng : centerCoords.lng;

  const handleCopy = () => {
    navigator.clipboard.writeText(`${displayLat.toFixed(5)}, ${displayLng.toFixed(5)}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="coordinates-hud"
      className="hidden md:flex items-center gap-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-md shadow-xs border border-slate-300 text-xs text-slate-700"
    >
      <div className="flex items-center gap-1.5 font-mono">
        <Crosshair className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="font-semibold text-slate-900">
          {displayLat.toFixed(4)}°, {displayLng.toFixed(4)}°
        </span>
      </div>

      <div className="h-3.5 w-px bg-slate-200" />

      <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
        <span>Zoom:</span>
        <span className="font-bold text-slate-800">{zoom}</span>
      </div>

      <div className="h-3.5 w-px bg-slate-200" />

      <button
        onClick={handleCopy}
        className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600 transition-colors"
        title="Copy coordinates"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-emerald-600" />
            <span className="text-emerald-600 font-semibold">Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
};
