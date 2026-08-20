import React, { useState } from 'react';
import {
  Compass,
  Sun,
  Sunset,
  Moon,
  Box,
  Layers,
  Tag,
  Footprints,
  RotateCw,
  Eye,
  MapPin,
  Sliders,
  Sparkles,
  Radar,
} from 'lucide-react';
import { AtmosphereLightingMode, CameraViewAngle } from '../types';

interface Hospital3DControlsProps {
  lightingMode: AtmosphereLightingMode;
  onChangeLightingMode: (mode: AtmosphereLightingMode) => void;
  cameraView: CameraViewAngle;
  onChangeCameraView: (view: CameraViewAngle) => void;
  showWalkways: boolean;
  onToggleWalkways: () => void;
  showBuildingLabels: boolean;
  onToggleBuildingLabels: () => void;
  floorExplodeLevel: number;
  onChangeFloorExplodeLevel: (level: number) => void;
  onResetFocus: () => void;
  onLocateMe: () => void;
  isLocating: boolean;
}

export const Hospital3DControls: React.FC<Hospital3DControlsProps> = ({
  lightingMode,
  onChangeLightingMode,
  cameraView,
  onChangeCameraView,
  showWalkways,
  onToggleWalkways,
  showBuildingLabels,
  onToggleBuildingLabels,
  floorExplodeLevel,
  onChangeFloorExplodeLevel,
  onResetFocus,
  onLocateMe,
  isLocating,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <aside
      id="hospital-3d-controls-panel"
      className="absolute bottom-12 sm:bottom-16 right-2 sm:right-4 z-20 flex flex-col items-end gap-2 pointer-events-auto"
    >
      {/* Expanded 3D Settings Palette */}
      {isExpanded && (
        <div className="bg-white/95 backdrop-blur-sm p-3 rounded-xl shadow-[0_12px_40px_rgba(15,23,42,0.14)] border border-white/70 ring-1 ring-slate-900/5 w-[calc(100vw-2rem)] max-w-[280px] sm:max-w-xs sm:w-72 space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-150 text-slate-800">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-blue-600" />
              <span>3D Camera & Visuals</span>
            </span>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 p-1 rounded-md touch-manipulation"
            >
              Close
            </button>
          </div>

          {/* 1. Camera View Angle Presets */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Camera View Angle
            </label>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button
                onClick={() => onChangeCameraView('perspective')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  cameraView === 'perspective'
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>3D Orbit</span>
              </button>

              <button
                onClick={() => onChangeCameraView('isometric')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  cameraView === 'isometric'
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>Isometric 45°</span>
              </button>

              <button
                onClick={() => onChangeCameraView('topdown')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  cameraView === 'topdown'
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Top-Down</span>
              </button>

              <button
                onClick={() => onChangeCameraView('ground')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  cameraView === 'ground'
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ground</span>
              </button>
            </div>

            <button
              onClick={() => onChangeCameraView(cameraView === 'drone' ? 'perspective' : 'drone')}
              className={`w-full mt-1.5 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                cameraView === 'drone'
                  ? 'bg-amber-600 text-white border-amber-600 font-semibold shadow-2xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${cameraView === 'drone' ? 'animate-spin' : ''}`} />
              <span>{cameraView === 'drone' ? 'Stop Drone Tour' : 'Drone Auto-Tour Orbit'}</span>
            </button>
          </div>

          {/* 2. Atmosphere Lighting Mode */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Lighting & Atmosphere
            </label>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button
                onClick={() => onChangeLightingMode('day')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  lightingMode === 'day'
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Daylight</span>
              </button>

              <button
                onClick={() => onChangeLightingMode('sunset')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  lightingMode === 'sunset'
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Sunset className="w-3.5 h-3.5 text-orange-500" />
                <span>Sunset</span>
              </button>

              <button
                onClick={() => onChangeLightingMode('night')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  lightingMode === 'night'
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-blue-400" />
                <span>Night Shift</span>
              </button>

              <button
                onClick={() => onChangeLightingMode('blueprint')}
                className={`px-2.5 py-2 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all border touch-manipulation active:scale-98 ${
                  lightingMode === 'blueprint'
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>Blueprint</span>
              </button>
            </div>
          </div>

          {/* 3. 3D Floor Explode / Slice View Slider */}
          <div className="pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Floor Slice / Explode View
              </label>
              <span className="text-[10px] font-mono font-bold text-blue-600">
                {Math.round(floorExplodeLevel * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={floorExplodeLevel}
              onChange={(e) => onChangeFloorExplodeLevel(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 touch-manipulation"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>Stacked</span>
              <span>Sliced Floors</span>
            </div>
          </div>

          {/* 4. Layer Visibility Toggles */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-1.5 text-xs">
            <button
              onClick={onToggleBuildingLabels}
              className={`flex-1 py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-all touch-manipulation active:scale-98 ${
                showBuildingLabels
                  ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <Tag className="w-3 h-3" />
              <span>Labels</span>
            </button>

            <button
              onClick={onToggleWalkways}
              className={`flex-1 py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-all touch-manipulation active:scale-98 ${
                showWalkways
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <Footprints className="w-3 h-3" />
              <span>Paths</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Vertical Quick Bar */}
      <div className="flex flex-col gap-1 bg-white/90 backdrop-blur-sm p-1.5 rounded-xl shadow-[0_8px_30px_rgba(15,23,42,0.08)] border border-white/70 ring-1 ring-slate-900/5">
        {/* Reset / Center Campus */}
        <button
          onClick={onResetFocus}
          className="p-2.5 sm:p-2 rounded-lg hover:bg-slate-100 active:bg-slate-200 text-slate-700 transition-colors touch-manipulation"
          title="Re-center 3D Campus"
          aria-label="Center campus"
        >
          <MapPin className="w-4 h-4 text-red-600" />
        </button>

        {/* Locate Me (GPS) */}
        <button
          onClick={onLocateMe}
          className={`p-2.5 sm:p-2 rounded-lg transition-colors touch-manipulation ${
            isLocating
              ? 'bg-blue-100 text-blue-700 animate-pulse'
              : 'hover:bg-slate-100 active:bg-slate-200 text-slate-700'
          }`}
          title="Show my GPS location on 3D map"
          aria-label="Locate me"
        >
          <Radar className="w-4 h-4 text-blue-600" />
        </button>

        {/* 3D View Angle Cycle */}
        <button
          onClick={() => {
            const views: CameraViewAngle[] = ['perspective', 'isometric', 'topdown', 'ground'];
            const nextIdx = (views.indexOf(cameraView) + 1) % views.length;
            onChangeCameraView(views[nextIdx]);
          }}
          className="p-2.5 sm:p-2 rounded-lg hover:bg-slate-100 active:bg-slate-200 text-slate-700 transition-colors touch-manipulation"
          title="Cycle Camera View (Orbit, 45°, Top-Down, Ground)"
          aria-label="Change camera view"
        >
          <Compass className="w-4 h-4 text-blue-600" />
        </button>

        {/* Quick Lighting Mode Cycle */}
        <button
          onClick={() => {
            const modes: AtmosphereLightingMode[] = ['day', 'sunset', 'night', 'blueprint'];
            const nextIdx = (modes.indexOf(lightingMode) + 1) % modes.length;
            onChangeLightingMode(modes[nextIdx]);
          }}
          className="p-2.5 sm:p-2 rounded-lg hover:bg-slate-100 active:bg-slate-200 text-slate-700 transition-colors touch-manipulation"
          title="Cycle Lighting (Day, Sunset, Night, Blueprint)"
          aria-label="Change lighting mode"
        >
          {lightingMode === 'day' && <Sun className="w-4 h-4 text-amber-500" />}
          {lightingMode === 'sunset' && <Sunset className="w-4 h-4 text-orange-500" />}
          {lightingMode === 'night' && <Moon className="w-4 h-4 text-blue-400" />}
          {lightingMode === 'blueprint' && <Sparkles className="w-4 h-4 text-sky-500" />}
        </button>

        <div className="h-px w-full bg-slate-200 my-0.5" />

        {/* Toggle Expand 3D Palette */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={`p-2.5 sm:p-2 rounded-lg transition-colors touch-manipulation ${
            isExpanded
              ? 'bg-slate-900 text-white'
              : 'hover:bg-slate-100 active:bg-slate-200 text-slate-700'
          }`}
          title="3D Visual Options & Explode View"
          aria-label="3D settings"
        >
          <Sliders className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
