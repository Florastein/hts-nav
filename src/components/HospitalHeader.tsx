import React, { useState, useRef, useEffect } from 'react';
import {
  Building,
  Search,
  X,
  Navigation,
  Footprints,
  Layers,
  Activity,
  BookOpen,
  Box,
  Compass,
  Sparkles,
  Map,
} from 'lucide-react';
import { HospitalBuilding, BuildingCategory, AtmosphereLightingMode, CameraViewAngle } from '../types';
import { HOSPITAL_INFO } from '../data/hospitalCampusData';
import { searchHospitalServices } from '../services/hospitalRoutingService';

interface HospitalHeaderProps {
  onSelectBuilding: (building: HospitalBuilding) => void;
  onOpenStreetView: () => void;
  onOpenEmergencySOS: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeSidebarTab: 'directions' | 'directory';
  onSelectSidebarTab: (tab: 'directions' | 'directory') => void;
  viewMode: '3d' | '2d';
  onChangeViewMode: (mode: '3d' | '2d') => void;
  cameraView: CameraViewAngle;
  onChangeCameraView: (view: CameraViewAngle) => void;
  lightingMode: AtmosphereLightingMode;
  onChangeLightingMode: (mode: AtmosphereLightingMode) => void;
}

export const HospitalHeader: React.FC<HospitalHeaderProps> = ({
  onSelectBuilding,
  onOpenStreetView,
  onOpenEmergencySOS,
  isSidebarOpen,
  onToggleSidebar,
  activeSidebarTab,
  onSelectSidebarTab,
  viewMode,
  onChangeViewMode,
  cameraView,
  onChangeCameraView,
  lightingMode,
  onChangeLightingMode,
}) => {
  const [query, setQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const searchResults = searchHospitalServices(query);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header
      id="hospital-top-header"
      className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 z-30 flex items-center justify-between gap-2.5 bg-white/80 backdrop-blur-sm px-3.5 py-2.5 rounded-xl shadow-[0_8px_32px_rgba(15,23,42,0.08)] border border-white/70 ring-1 ring-slate-900/5 pointer-events-auto transition-all"
    >
      {/* 1. Left: Brand & Campus Status */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-xs ring-1 ring-blue-500/30">
          <Box className="w-4 h-4" />
        </div>
        <div className="hidden lg:block">
          <div className="flex items-center gap-2">
            <h1 className="text-xs font-bold text-slate-900 tracking-tight leading-none">
              {HOSPITAL_INFO.name}
            </h1>
            <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20 animate-pulse" title="Campus open & operational" />
          </div>
          <span className="text-[10px] font-semibold text-blue-600 tracking-wider uppercase mt-0.5 block">
            {viewMode === '3d' ? '3D Campus Wayfinding & Navigation' : '2D Campus Map & Navigation'}
          </span>
        </div>
      </div>

      {/* 2. Middle: Integrated Search Box */}
      <div ref={searchRef} className="relative flex-1 min-w-[120px] max-w-md mx-1 sm:mx-2">
        <div className="relative flex items-center bg-slate-100/70 hover:bg-slate-100/90 focus-within:bg-white/95 backdrop-blur-xs rounded-lg border border-slate-200/80 px-2.5 sm:px-3 py-1.5 transition-all focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 shadow-2xs">
          <Search className="w-3.5 h-3.5 text-slate-400 mr-1.5 sm:mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            placeholder="Search campus, clinic, ward..."
            className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-400 font-medium focus:outline-hidden"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setIsSearchOpen(false);
              }}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-md mr-0.5 transition-colors touch-manipulation"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Autocomplete Dropdown */}
        {isSearchOpen && query.trim().length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-white/95 backdrop-blur-sm rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.12)] border border-slate-200/80 ring-1 ring-slate-900/5 overflow-hidden z-50 max-h-64 sm:max-h-72 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
            {searchResults.length > 0 ? (
              <div className="p-1.5 divide-y divide-slate-100/80">
                {searchResults.map((res, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      onSelectBuilding(res.building);
                      setIsSearchOpen(false);
                      setQuery('');
                    }}
                    className="w-full p-2.5 sm:p-2 hover:bg-blue-50/70 active:bg-blue-100 rounded-lg text-left transition-all flex items-start justify-between gap-2 group touch-manipulation"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-xs mt-1 shrink-0 shadow-2xs"
                        style={{ backgroundColor: res.building.color }}
                      />
                      <div>
                        <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {res.building.name}
                        </div>
                        <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                          {res.matchDetail}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-semibold text-slate-400 group-hover:text-blue-500 uppercase shrink-0">
                      {res.building.code}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-3.5 text-center text-xs text-slate-500">
                No buildings matching &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Right: Action Toolset */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Directions Panel Toggle */}
        <button
          onClick={() => {
            if (!isSidebarOpen) {
              onToggleSidebar();
              onSelectSidebarTab('directions');
            } else if (activeSidebarTab === 'directions') {
              onToggleSidebar();
            } else {
              onSelectSidebarTab('directions');
            }
          }}
          className={`p-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all border touch-manipulation ${
            isSidebarOpen && activeSidebarTab === 'directions'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20'
              : 'bg-white/70 hover:bg-white text-slate-700 hover:text-slate-900 border-slate-200/80 shadow-2xs backdrop-blur-sm active:scale-[0.98]'
          }`}
          title="Open Walking Directions & Routes"
          aria-label="Directions"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Directions</span>
        </button>

        {/* Directory Panel Toggle */}
        <button
          onClick={() => {
            if (!isSidebarOpen) {
              onToggleSidebar();
              onSelectSidebarTab('directory');
            } else if (activeSidebarTab === 'directory') {
              onToggleSidebar();
            } else {
              onSelectSidebarTab('directory');
            }
          }}
          className={`p-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all border touch-manipulation ${
            isSidebarOpen && activeSidebarTab === 'directory'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20'
              : 'bg-white/70 hover:bg-white text-slate-700 hover:text-slate-900 border-slate-200/80 shadow-2xs backdrop-blur-sm active:scale-[0.98]'
          }`}
          title="Open Campus Building Directory"
          aria-label="Directory"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Directory</span>
        </button>

        {/* 3D / 2D View Mode Toggle */}
        <div className="flex items-center gap-0.5 bg-white/70 border border-slate-200/80 rounded-lg p-0.5 shadow-2xs backdrop-blur-sm">
          <button
            onClick={() => onChangeViewMode('3d')}
            className={`p-2 rounded-md text-xs font-semibold flex items-center gap-1 transition-all touch-manipulation ${
              viewMode === '3d'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-white active:scale-[0.98]'
            }`}
            title="Switch to 3D interactive campus view"
            aria-label="3D view"
          >
            <Box className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">3D</span>
          </button>
          <button
            onClick={() => onChangeViewMode('2d')}
            className={`p-2 rounded-md text-xs font-semibold flex items-center gap-1 transition-all touch-manipulation ${
              viewMode === '2d'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-white active:scale-[0.98]'
            }`}
            title="Switch to 2D campus map"
            aria-label="2D map"
          >
            <Map className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">2D</span>
          </button>
        </div>

        {/* 3D View Angle Switcher (Desktop / Tablet) */}
        {viewMode === '3d' && (
          <button
            onClick={() => {
              const views: CameraViewAngle[] = ['perspective', 'isometric', 'topdown', 'ground'];
              const nextIdx = (views.indexOf(cameraView) + 1) % views.length;
              onChangeCameraView(views[nextIdx]);
            }}
            className="hidden sm:flex px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-white/70 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-200/80 shadow-2xs backdrop-blur-sm items-center gap-1.5 transition-all active:scale-[0.98] touch-manipulation"
            title="Switch 3D Camera View (Orbit, 45°, Top-Down, Ground)"
          >
            <Compass className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden lg:inline">
              {cameraView === 'isometric'
                ? 'Isometric'
                : cameraView === 'topdown'
                ? 'Top-Down'
                : cameraView === 'ground'
                ? 'Ground'
                : '3D Orbit'}
            </span>
          </button>
        )}

        {/* Emergency SOS High-Priority Button */}
        <button
          id="hospital-sos-emergency-btn"
          onClick={onOpenEmergencySOS}
          className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-lg font-bold text-xs transition-all shadow-sm shadow-red-500/25 shrink-0 border border-red-500 active:scale-[0.98] touch-manipulation"
          title="Emergency (A&E) Fast-Track"
        >
          <Activity className="w-3.5 h-3.5 text-white animate-pulse" />
          <span className="uppercase tracking-wider text-[10px] sm:text-xs">
            <span className="sm:hidden">SOS</span>
            <span className="hidden sm:inline">Emergency</span>
          </span>
        </button>
      </div>
    </header>
  );
};
