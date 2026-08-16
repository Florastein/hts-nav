import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Compass,
  Navigation,
  ArrowUp,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  ExternalLink,
  MapPin,
  Building,
  Footprints,
  Umbrella,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Layers,
  ChevronRight,
  Sparkles,
  Info,
} from 'lucide-react';
import { CAMPUS_STREET_VIEW_SCENES, CampusPanoramaScene, getCampusStreetViewScene } from '../data/streetViewPanoramas';
import { HOSPITAL_BUILDINGS, BUILDING_NODE_MAP } from '../data/hospitalCampusData';
import { HospitalBuilding } from '../types';

interface HospitalStreetViewModalProps {
  initialNodeId: string;
  onClose: () => void;
  onSelectBuilding: (building: HospitalBuilding) => void;
}

export const HospitalStreetViewModal: React.FC<HospitalStreetViewModalProps> = ({
  initialNodeId,
  onClose,
  onSelectBuilding,
}) => {
  const [currentNodeId, setCurrentNodeId] = useState<string>(initialNodeId);
  const scene: CampusPanoramaScene = getCampusStreetViewScene(currentNodeId);

  // Viewing angles (Heading 0-360, Pitch -30 to +30)
  const [heading, setHeading] = useState<number>(scene.initialHeading || 0);
  const [pitch, setPitch] = useState<number>(0);
  const [fov, setFov] = useState<number>(85); // Field of view in degrees
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStartX, setDragStartX] = useState<number>(0);
  const [dragStartY, setDragStartY] = useState<number>(0);
  const [startHeading, setStartHeading] = useState<number>(0);
  const [startPitch, setStartPitch] = useState<number>(0);

  // Sync heading when switching scenes
  useEffect(() => {
    const s = getCampusStreetViewScene(currentNodeId);
    setHeading(s.initialHeading || 0);
    setPitch(0);
  }, [currentNodeId]);

  // Mouse Drag handlers for 360 panoramic look
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStartX(e.clientX);
    setDragStartY(e.clientY);
    setStartHeading(heading);
    setStartPitch(pitch);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartX;
    const deltaY = e.clientY - dragStartY;

    // Sensitivity factor
    const newHeading = (startHeading - deltaX * 0.35 + 3600) % 360;
    const newPitch = Math.max(-25, Math.min(25, startPitch + deltaY * 0.25));

    setHeading(newHeading);
    setPitch(newPitch);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStartX(e.touches[0].clientX);
      setDragStartY(e.touches[0].clientY);
      setStartHeading(heading);
      setStartPitch(pitch);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const deltaX = e.touches[0].clientX - dragStartX;
    const deltaY = e.touches[0].clientY - dragStartY;

    const newHeading = (startHeading - deltaX * 0.4 + 3600) % 360;
    const newPitch = Math.max(-25, Math.min(25, startPitch + deltaY * 0.3));

    setHeading(newHeading);
    setPitch(newPitch);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Calculate screen position for building or signpost based on relative bearing
  const getObjectScreenX = (targetBearing: number) => {
    let diff = (targetBearing - heading + 540) % 360 - 180; // -180 to +180
    // Normalize to percentage across the FOV (0% = left edge, 50% = center, 100% = right edge)
    const halfFov = fov / 2;
    const percent = 50 + (diff / halfFov) * 50;
    return percent;
  };

  // Cardinal direction helper
  const getCompassString = (deg: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
    return directions[idx];
  };

  const googleMapsUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${scene.lat},${scene.lng}`;
  const googleEarthUrl = `https://earth.google.com/web/@${scene.lat},${scene.lng},150a,600d,35y,${Math.round(heading)}h,60t,0r`;

  return (
    <div
      id="hospital-street-view-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-1 sm:p-4 bg-black/85 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-5xl h-[92dvh] sm:h-[88vh] bg-slate-950 rounded-2xl overflow-hidden shadow-2xl border border-slate-700/80 flex flex-col">
        {/* Top Floating Control Bar */}
        <div className="absolute top-2 sm:top-3 left-2 sm:left-3 right-2 sm:right-3 z-30 flex items-center justify-between pointer-events-none gap-2">
          {/* Scene Title & Location Badge */}
          <div className="bg-slate-900/90 backdrop-blur-xs px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-slate-700/80 shadow-lg flex items-center gap-2 pointer-events-auto text-white max-w-[65%] sm:max-w-none">
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-2xs">
              <Footprints className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] sm:text-[10px] font-bold tracking-wider uppercase text-blue-400 bg-blue-950/80 px-1.5 py-0.2 rounded border border-blue-800 shrink-0">
                  Street View 360°
                </span>
                <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                  {scene.lat.toFixed(5)}, {scene.lng.toFixed(5)}
                </span>
              </div>
              <h2 className="text-xs sm:text-sm font-bold tracking-tight text-white leading-snug truncate">
                {scene.title}
              </h2>
            </div>
          </div>

          {/* Action Tools (Compass, Google Maps External, Close) */}
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
            {/* Compass Heading Widget */}
            <div className="bg-slate-900/90 backdrop-blur-xs px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-700/80 text-white flex items-center gap-1 sm:gap-1.5 shadow-md">
              <Compass
                className="w-3.5 h-3.5 text-amber-400 transition-transform"
                style={{ transform: `rotate(${-heading}deg)` }}
              />
              <span className="text-xs font-mono font-bold">
                {Math.round(heading)}° {getCompassString(heading)}
              </span>
            </div>

            {/* Google Maps Real-World View Link */}
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 sm:px-2.5 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-xs font-medium rounded-lg border border-slate-700/80 shadow-md flex items-center gap-1.5 transition-colors touch-manipulation"
              title="Open real coordinates in Google Maps Street View"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">Google Maps</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 bg-slate-900/90 hover:bg-red-700 active:bg-red-800 text-white rounded-lg border border-slate-700/80 transition-colors shadow-md touch-manipulation active:scale-95"
              title="Exit Street View"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 360 Panoramic Virtual Canvas Viewport */}
        <div
          id="panorama-viewport"
          className="relative flex-1 w-full h-full overflow-hidden cursor-grab active:cursor-grabbing select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            background: `linear-gradient(to bottom, ${scene.skyGradient[0]} 0%, ${scene.skyGradient[1]} 55%, ${scene.groundColor} 55.1%, #0F172A 100%)`,
          }}
        >
          {/* Horizon & Sky Clouds */}
          <div
            className="absolute inset-0 pointer-events-none transition-transform ease-out"
            style={{
              transform: `translateY(${pitch * 4}px)`,
            }}
          >
            {/* Sun Glow */}
            <div
              className="absolute top-12 w-28 h-28 rounded-full bg-amber-200/40 blur-xl pointer-events-none transition-all"
              style={{
                left: `${((60 - heading + 360) % 360 / 360) * 100}%`,
              }}
            />

            {/* Trees & Landscaping Horizon */}
            <div className="absolute top-[48%] left-0 right-0 h-16 opacity-75 flex justify-between pointer-events-none overflow-hidden">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="w-12 h-14 bg-emerald-800/80 rounded-t-sm -mb-3 transform scale-90"
                />
              ))}
            </div>

            {/* Paved Walkway Texture & Guiding Lines */}
            <div className="absolute top-[55%] left-0 right-0 bottom-0 bg-slate-800/90 flex flex-col items-center justify-start pointer-events-none">
              <div className="w-1 bg-yellow-400/80 h-full shadow-lg" />
              <div className="w-full h-px bg-slate-700/60 my-auto" />
            </div>
          </div>

          {/* Building Facades & Physical Landmarks */}
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            style={{
              transform: `translateY(${pitch * 4}px)`,
            }}
          >
            {scene.buildingBackdrop.map((bldg, idx) => {
              const screenX = getObjectScreenX(bldg.heading);
              const isVisible = screenX > -25 && screenX < 125;
              if (!isVisible) return null;

              return (
                <div
                  key={idx}
                  className="absolute top-[28%] -translate-x-1/2 flex flex-col items-center transition-all duration-75"
                  style={{
                    left: `${screenX}%`,
                    width: `${Math.max(160, bldg.widthDeg * 7)}px`,
                  }}
                >
                  {/* Building Structure Mock */}
                  <div
                    className="w-full h-44 rounded-t shadow-lg border border-white/20 p-2.5 flex flex-col justify-between backdrop-blur-xs relative overflow-hidden"
                    style={{
                      backgroundColor: bldg.color,
                      opacity: 0.92,
                    }}
                  >
                    {/* Architectural Facade Style */}
                    <div className="flex items-center justify-between text-white/90">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-black/30 px-1.5 py-0.2 rounded">
                        {bldg.code}
                      </span>
                      <span className="text-[10px] font-medium text-white/80">
                        {bldg.facadeType}
                      </span>
                    </div>

                    {/* Window Grid Pattern */}
                    <div className="grid grid-cols-4 gap-1.5 my-auto opacity-70">
                      {Array.from({ length: 8 }).map((_, wIdx) => (
                        <div
                          key={wIdx}
                          className="h-5 bg-sky-200/40 rounded-xs border border-white/30"
                        />
                      ))}
                    </div>

                    <div className="text-center font-bold text-white text-xs tracking-tight bg-black/40 py-0.5 px-1.5 rounded truncate">
                      {bldg.name}
                    </div>
                  </div>

                  {/* Entrance Doorway at Ground Level */}
                  <div className="w-16 h-10 bg-slate-900 border border-slate-600 rounded-t flex items-center justify-center text-[9px] font-bold text-amber-300">
                    ENTRANCE
                  </div>
                </div>
              );
            })}
          </div>

          {/* Directional 3D Floating Hospital Signposts */}
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            style={{
              transform: `translateY(${pitch * 4}px)`,
            }}
          >
            {scene.signposts.map((sign, idx) => {
              const screenX = getObjectScreenX(sign.heading);
              const isVisible = screenX > -15 && screenX < 115;
              if (!isVisible) return null;

              return (
                <div
                  key={idx}
                  className="absolute top-[22%] -translate-x-1/2 pointer-events-auto transition-transform hover:scale-105 cursor-pointer"
                  style={{
                    left: `${screenX}%`,
                  }}
                  onClick={() => {
                    if (sign.buildingId) {
                      const b = HOSPITAL_BUILDINGS.find((item) => item.id === sign.buildingId);
                      if (b) onSelectBuilding(b);
                    }
                  }}
                >
                  <div
                    className="px-3 py-1.5 rounded shadow-lg text-white border border-white/80 flex flex-col items-center gap-0.5"
                    style={{ backgroundColor: sign.color }}
                  >
                    <div className="text-xs font-bold tracking-tight whitespace-nowrap">
                      {sign.title}
                    </div>
                    {sign.subtitle && (
                      <div className="text-[10px] text-white/90 font-normal whitespace-nowrap">
                        {sign.subtitle}
                      </div>
                    )}
                  </div>
                  {/* Post Stand */}
                  <div className="w-1 h-20 bg-slate-300 mx-auto shadow-sm" />
                </div>
              );
            })}
          </div>

          {/* Interactive Walkway Hotspot Arrows (Ground navigation) */}
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            style={{
              transform: `translateY(${pitch * 4}px)`,
            }}
          >
            {scene.hotspots.map((hotspot, idx) => {
              const screenX = getObjectScreenX(hotspot.heading);
              const isVisible = screenX > 0 && screenX < 100;
              if (!isVisible) return null;

              return (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentNodeId(hotspot.targetNodeId);
                  }}
                  className="absolute top-[68%] -translate-x-1/2 pointer-events-auto group p-2 flex flex-col items-center transition-all hover:scale-110 active:scale-95"
                  style={{
                    left: `${screenX}%`,
                  }}
                >
                  {/* Destination Label Bubble */}
                  <div className="mb-1.5 px-2.5 py-1 bg-slate-900/90 text-white rounded text-xs font-semibold shadow-md border border-blue-400/60 group-hover:bg-blue-600 transition-colors flex items-center gap-1.5 whitespace-nowrap">
                    <Footprints className="w-3.5 h-3.5 text-blue-400 group-hover:text-white" />
                    <span>{hotspot.targetName}</span>
                    <span className="text-[10px] text-blue-300 font-mono">({hotspot.distanceMeters}m)</span>
                  </div>

                  {/* 3D Direction Chevron Circle */}
                  <div className="w-10 h-10 rounded-full bg-blue-600 group-hover:bg-blue-500 text-white flex items-center justify-center shadow-lg border border-white transition-all">
                    <ArrowUp className="w-5 h-5 stroke-[2.5] group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Drag Hint Overlay */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/70 backdrop-blur-xs rounded text-slate-200 text-xs font-normal flex items-center gap-1.5 pointer-events-none shadow-md border border-white/10">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Click & drag to look 360° • Click arrows on pathway to walk</span>
          </div>
        </div>

        {/* Bottom Fast Travel Node Switcher Bar */}
        <div className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2 overflow-x-auto text-white">
          <div className="flex items-center gap-1.5 shrink-0 text-xs font-semibold text-slate-400">
            <Building className="w-4 h-4 text-blue-400" />
            <span>Viewpoints:</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {Object.values(CAMPUS_STREET_VIEW_SCENES).map((s) => {
              const isCurrent = s.nodeId === currentNodeId;
              return (
                <button
                  key={s.nodeId}
                  onClick={() => setCurrentNodeId(s.nodeId)}
                  className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-blue-600 text-white shadow-xs font-semibold'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  <Footprints className="w-3 h-3" />
                  <span>{s.title.split('(')[0]}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                setHeading(scene.initialHeading || 0);
                setPitch(0);
              }}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition-colors"
              title="Reset Horizon Angle"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
