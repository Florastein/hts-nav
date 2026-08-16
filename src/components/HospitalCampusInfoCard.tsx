import React from 'react';
import {
  Hospital,
  Layers,
  MapPin,
  Compass,
  Footprints,
  Tag,
  RotateCcw,
  Globe,
  Camera,
  Eye,
} from 'lucide-react';
import { HOSPITAL_INFO } from '../data/hospitalCampusData';

interface HospitalCampusInfoCardProps {
  onResetFocus: () => void;
  showWalkways: boolean;
  onToggleWalkways: () => void;
  showBuildingLabels: boolean;
  onToggleBuildingLabels: () => void;
  onOpenLayers: () => void;
  isSatellite: boolean;
  onToggleSatellite: () => void;
  onOpenStreetView: () => void;
}

export const HospitalCampusInfoCard: React.FC<HospitalCampusInfoCardProps> = ({
  onResetFocus,
  showWalkways,
  onToggleWalkways,
  showBuildingLabels,
  onToggleBuildingLabels,
  onOpenLayers,
  isSatellite,
  onToggleSatellite,
  onOpenStreetView,
}) => {
  return (
    <div
      id="hospital-campus-quick-controls"
      className="bg-white/90 backdrop-blur-sm rounded-lg shadow-xs border border-slate-200 p-1 sm:p-1.5 flex items-center gap-1 pointer-events-auto"
    >
      {/* 1. Quick Satellite Toggle Button */}
      <button
        id="quick-toggle-satellite-btn"
        onClick={onToggleSatellite}
        className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors ${
          isSatellite
            ? 'bg-slate-900 text-white shadow-xs'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
        }`}
        title="Toggle Satellite Imagery"
      >
        <Globe className="w-3.5 h-3.5" />
        <span>{isSatellite ? 'Satellite ON' : 'Satellite'}</span>
      </button>

      {/* 2. Street View & Ground 360° Panorama Launcher */}
      <button
        id="quick-launch-streetview-btn"
        onClick={onOpenStreetView}
        className="px-2.5 py-1 rounded text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 transition-colors shadow-xs active:scale-98"
        title="Open Eye-Level Ground Street View"
      >
        <Footprints className="w-3.5 h-3.5" />
        <span className="hidden xs:inline">Street View</span>
      </button>

      <div className="h-4 w-px bg-slate-200" />

      {/* 3. Re-center / Focus Campus */}
      <button
        onClick={onResetFocus}
        className="px-2 py-1 rounded hover:bg-slate-100 text-slate-700 text-xs font-medium flex items-center gap-1 transition-colors"
        title="Reset map view to Hospital Campus Center"
      >
        <MapPin className="w-3.5 h-3.5 text-red-600" />
        <span className="hidden md:inline">Center</span>
      </button>

      {/* 4. Walkways Layer Toggle */}
      <button
        onClick={onToggleWalkways}
        className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors border ${
          showWalkways
            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold'
            : 'text-slate-600 hover:bg-slate-100 border-transparent'
        }`}
        title="Toggle Walkway Pathways"
      >
        <Footprints className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">Walkways</span>
      </button>

      {/* 5. Building Labels Toggle */}
      <button
        onClick={onToggleBuildingLabels}
        className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors border ${
          showBuildingLabels
            ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold'
            : 'text-slate-600 hover:bg-slate-100 border-transparent'
        }`}
        title="Toggle Building Labels"
      >
        <Tag className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">Labels</span>
      </button>

      <div className="h-4 w-px bg-slate-200" />

      {/* 6. All Layers Switcher Trigger */}
      <button
        onClick={onOpenLayers}
        className="p-1 rounded hover:bg-slate-100 text-slate-700 transition-colors flex items-center gap-1 text-xs font-medium"
        title="Browse Map Tile Styles"
      >
        <Layers className="w-4 h-4 text-slate-600" />
        <span className="hidden sm:inline">Layers</span>
      </button>
    </div>
  );
};

