import React, { useState } from 'react';
import {
  X,
  Navigation,
  MapPin,
  Clock,
  Phone,
  Layers,
  CheckCircle2,
  AlertCircle,
  Accessibility,
  ArrowRight,
  Stethoscope,
  Info,
  Footprints,
  ExternalLink,
} from 'lucide-react';
import { HospitalBuilding } from '../types';

interface HospitalBuildingDirectoryModalProps {
  building: HospitalBuilding;
  onClose: () => void;
  onNavigateTo: (building: HospitalBuilding) => void;
  onNavigateFrom: (building: HospitalBuilding) => void;
  onOpenStreetView?: (building: HospitalBuilding) => void;
}

export const HospitalBuildingDirectoryModal: React.FC<HospitalBuildingDirectoryModalProps> = ({
  building,
  onClose,
  onNavigateTo,
  onNavigateFrom,
  onOpenStreetView,
}) => {
  const [activeFloorIdx, setActiveFloorIdx] = useState<number>(0);
  const activeFloor = building.floors[activeFloorIdx] || building.floors[0];

  return (
    <div
      id="hospital-building-details-modal"
      className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90dvh] sm:max-h-[85vh] animate-in fade-in duration-150"
    >
      {/* Header with Category Color Accent */}
      <div
        className="p-3.5 sm:p-4 text-white flex items-start justify-between relative overflow-hidden"
        style={{ backgroundColor: building.color }}
      >
        <div className="relative z-10 flex-1 pr-3">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-black/20">
              {building.code}
            </span>
            {building.is24Hours ? (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-emerald-700 text-white flex items-center gap-1">
                24/7 Open
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-black/20 text-white">
                Outpatient Hours
              </span>
            )}
          </div>
          <h2 className="text-sm sm:text-base font-bold tracking-tight leading-snug">
            {building.name}
          </h2>
          <p className="text-xs text-white/90 mt-0.5 leading-relaxed line-clamp-2">
            {building.description}
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-2 rounded-lg bg-black/20 hover:bg-black/30 text-white transition-colors shrink-0 touch-manipulation active:scale-95"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Navigation Action Banner */}
      <div className="bg-slate-50 border-b border-slate-200 px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
        {onOpenStreetView ? (
          <button
            onClick={() => onOpenStreetView(building)}
            className="px-2.5 py-1.5 sm:py-1 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 active:bg-amber-300 border border-amber-300 rounded-lg transition-colors shadow-2xs flex items-center gap-1.5 touch-manipulation"
            title="View 360° simulated ground & entrance street view"
          >
            <Footprints className="w-3.5 h-3.5 text-amber-700" />
            <span>Street View</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>{building.lat.toFixed(5)}, {building.lng.toFixed(5)}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onNavigateFrom(building)}
            className="px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 rounded-lg transition-colors touch-manipulation"
          >
            Start Here
          </button>
          <button
            onClick={() => onNavigateTo(building)}
            className="px-3 py-1.5 sm:py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg transition-colors flex items-center gap-1 shadow-2xs touch-manipulation"
          >
            <Navigation className="w-3 h-3" />
            <span>Navigate Here</span>
          </button>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-4 overflow-y-auto space-y-4 flex-1 text-slate-800">
        {/* Contact & Hours Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex items-start gap-2">
            <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-700">Operating Hours</div>
              <div className="text-slate-600 font-normal mt-0.5">{building.operatingHours}</div>
            </div>
          </div>
          <div className="p-2.5 bg-slate-50 rounded border border-slate-200 flex items-start gap-2">
            <Phone className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-700">Phone & Extension</div>
              <a href={`tel:${building.contactPhone}`} className="text-blue-700 font-medium hover:underline block">
                {building.contactPhone}
              </a>
              <span className="text-[10px] text-slate-500 font-mono">Extension: {building.extension}</span>
            </div>
          </div>
        </div>

        {/* Floor Directory Tabs */}
        {building.floors.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                Floor & Room Directory
              </h3>
              {activeFloor?.wheelchairAccessible && (
                <span className="text-[11px] font-medium text-emerald-800 flex items-center gap-1">
                  <Accessibility className="w-3.5 h-3.5" />
                  Wheelchair Accessible
                </span>
              )}
            </div>

            {/* Floor Tabs if multiple floors */}
            {building.floors.length > 1 && (
              <div className="flex items-center gap-1 mb-2 overflow-x-auto pb-0.5">
                {building.floors.map((floor, idx) => (
                  <button
                    key={floor.floorNumber}
                    onClick={() => setActiveFloorIdx(idx)}
                    className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors border ${
                      activeFloorIdx === idx
                        ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {floor.floorName}
                  </button>
                ))}
              </div>
            )}

            {/* Selected Floor Rooms */}
            <div className="bg-slate-50 rounded p-3 border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-slate-800">
                {activeFloor.floorName}
              </div>
              <div className="grid grid-cols-1 gap-1">
                {activeFloor.rooms.map((room, i) => (
                  <div
                    key={i}
                    className="p-2 bg-white rounded border border-slate-200 text-xs text-slate-700 flex items-center justify-between"
                  >
                    <span className="font-normal">{room}</span>
                    <span className="text-[10px] font-medium text-slate-400 font-mono">Room {i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Key Services Offered */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5 text-purple-600" />
            Key Services & Clinics
          </h3>
          <div className="flex flex-wrap gap-1">
            {building.keyServices.map((srv, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-800 text-xs font-medium rounded"
              >
                {srv}
              </span>
            ))}
          </div>
        </div>

        {/* Patient Instructions & Tips */}
        {building.patientTips.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-900">
            <div className="font-bold flex items-center gap-1.5 mb-1 text-amber-800">
              <Info className="w-3.5 h-3.5 text-amber-600" />
              Patient & Visitor Guidelines
            </div>
            <ul className="space-y-1 list-disc list-inside text-slate-700 text-[11px] leading-relaxed">
              {building.patientTips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Footer Navigate Button */}
      <div className="p-3 bg-slate-50 border-t border-slate-200">
        <button
          onClick={() => onNavigateTo(building)}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-semibold text-xs rounded shadow-xs transition-colors flex items-center justify-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Get Walking Directions to {building.shortName}</span>
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </button>
      </div>
    </div>
  );
};
