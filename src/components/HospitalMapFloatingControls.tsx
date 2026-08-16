import React from 'react';
import {
  Locate,
  MapPin,
  Footprints,
  Tag,
} from 'lucide-react';

interface HospitalMapFloatingControlsProps {
  onLocateMe: () => void;
  isLocating: boolean;
  onResetFocus: () => void;
  showWalkways: boolean;
  onToggleWalkways: () => void;
  showBuildingLabels: boolean;
  onToggleBuildingLabels: () => void;
}

export const HospitalMapFloatingControls: React.FC<HospitalMapFloatingControlsProps> = ({
  onLocateMe,
  isLocating,
  onResetFocus,
  showWalkways,
  onToggleWalkways,
  showBuildingLabels,
  onToggleBuildingLabels,
}) => {
  return (
    <div
      id="hospital-map-floating-controls"
      className="absolute bottom-14 right-3 sm:right-4 z-20 flex flex-col gap-1 bg-white/80 backdrop-blur-sm p-1.5 rounded-xl shadow-[0_8px_30px_rgba(15,23,42,0.08)] border border-white/70 ring-1 ring-slate-900/5 pointer-events-auto"
    >
      {/* 1. Locate Me */}
      <button
        onClick={onLocateMe}
        disabled={isLocating}
        className={`p-2 rounded-lg text-slate-700 hover:bg-white transition-all flex items-center justify-center shadow-2xs ${
          isLocating ? 'bg-blue-50 text-blue-600 animate-spin' : 'hover:shadow-xs'
        }`}
        title="Locate my current position"
        aria-label="Locate me"
      >
        <Locate className="w-4 h-4 text-blue-600" />
      </button>

      {/* 2. Re-center Campus */}
      <button
        onClick={onResetFocus}
        className="p-2 rounded-lg text-slate-700 hover:bg-white hover:shadow-xs transition-all flex items-center justify-center shadow-2xs"
        title="Re-center Hospital Campus"
        aria-label="Re-center campus"
      >
        <MapPin className="w-4 h-4 text-red-600" />
      </button>

      <div className="h-px w-full bg-slate-200/70 my-0.5" />

      {/* 3. Walkways Paths Toggle */}
      <button
        onClick={onToggleWalkways}
        className={`p-2 rounded-lg transition-all flex items-center justify-center ${
          showWalkways
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs'
            : 'text-slate-500 hover:bg-white hover:text-slate-800'
        }`}
        title="Toggle Walkway Pathways"
        aria-label="Toggle walkways"
      >
        <Footprints className="w-4 h-4" />
      </button>

      {/* 4. Building Labels Toggle */}
      <button
        onClick={onToggleBuildingLabels}
        className={`p-2 rounded-lg transition-all flex items-center justify-center ${
          showBuildingLabels
            ? 'bg-blue-50 text-blue-800 border border-blue-300 shadow-2xs'
            : 'text-slate-500 hover:bg-white hover:text-slate-800'
        }`}
        title="Toggle Building Labels on Map"
        aria-label="Toggle building labels"
      >
        <Tag className="w-4 h-4" />
      </button>
    </div>
  );
};
