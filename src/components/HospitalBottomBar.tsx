import React from 'react';
import { Crosshair, Phone, Activity } from 'lucide-react';
import { BuildingCategory } from '../types';
import { HOSPITAL_INFO } from '../data/hospitalCampusData';

interface HospitalBottomBarProps {
  selectedCategory?: BuildingCategory | 'all';
  onSelectCategory?: (cat: BuildingCategory | 'all') => void;
  cursorCoords: { lat: number; lng: number } | null;
  centerCoords: { lat: number; lng: number };
  zoom: number;
}

export const HospitalBottomBar: React.FC<HospitalBottomBarProps> = ({
  cursorCoords,
  centerCoords,
  zoom,
}) => {
  const displayLat = cursorCoords ? cursorCoords.lat : centerCoords.lat;
  const displayLng = cursorCoords ? cursorCoords.lng : centerCoords.lng;

  return (
    <footer
      id="hospital-bottom-bar"
      className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 z-10 flex items-center justify-end gap-2 pointer-events-none"
    >
      {/* Coordinates & Emergency Contact Phone Info */}
      <div className="flex items-center gap-2 bg-white/85 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-[0_8px_30px_rgba(15,23,42,0.08)] border border-white/70 ring-1 ring-slate-900/5 text-xs text-slate-700 pointer-events-auto ml-auto">
        <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px]">
          <Crosshair className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span className="text-slate-700 font-medium">{displayLat.toFixed(5)}, {displayLng.toFixed(5)}</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500 font-medium">Z:{zoom}</span>
        </div>

        <a
          href={`tel:${HOSPITAL_INFO.mainSwitchboard}`}
          className="hidden lg:flex items-center gap-1.5 pl-2.5 border-l border-slate-200/80 text-[11px] hover:text-blue-700 transition-colors"
          title="Call Helpdesk Switchboard"
        >
          <Phone className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-500">Helpdesk:</span>
          <span className="font-semibold text-slate-800">{HOSPITAL_INFO.mainSwitchboard}</span>
        </a>

        <a
          href={`tel:${HOSPITAL_INFO.emergencyPhone}`}
          className="flex items-center gap-1.5 sm:pl-2.5 sm:border-l sm:border-slate-200/80 text-[11px] hover:opacity-80 active:scale-95 transition-all touch-manipulation"
          title="Tap to Call Hospital Emergency Line"
        >
          <Activity className="w-3.5 h-3.5 text-red-600 shrink-0 animate-pulse" />
          <span className="font-bold text-red-700">{HOSPITAL_INFO.emergencyPhone}</span>
        </a>
      </div>
    </footer>
  );
};
