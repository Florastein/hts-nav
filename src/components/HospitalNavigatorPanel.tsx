import React, { useState } from 'react';
import {
  Navigation,
  ArrowUpDown,
  Accessibility,
  Clock,
  Footprints,
  Umbrella,
  Printer,
  Share2,
  Check,
  X,
} from 'lucide-react';
import { HospitalBuilding, HospitalCampusRoute } from '../types';
import { HOSPITAL_BUILDINGS } from '../data/hospitalCampusData';

interface HospitalNavigatorPanelProps {
  originBuilding: HospitalBuilding | null;
  destinationBuilding: HospitalBuilding | null;
  onSelectOrigin: (building: HospitalBuilding) => void;
  onSelectDestination: (building: HospitalBuilding) => void;
  onSwapPoints: () => void;
  campusRoute: HospitalCampusRoute | null;
  isAccessibleOnly: boolean;
  onToggleAccessibleOnly: (val: boolean) => void;
  onClose: () => void;
  onOpenPrintPass: () => void;
}

export const HospitalNavigatorPanel: React.FC<HospitalNavigatorPanelProps> = ({
  originBuilding,
  destinationBuilding,
  onSelectOrigin,
  onSelectDestination,
  onSwapPoints,
  campusRoute,
  isAccessibleOnly,
  onToggleAccessibleOnly,
  onClose,
  onOpenPrintPass,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = () => {
    if (!originBuilding || !destinationBuilding) return;
    const url = `${window.location.origin}${window.location.pathname}?from=${originBuilding.id}&to=${destinationBuilding.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div
      id="hospital-navigator-panel"
      className="bg-white rounded-md shadow-md border border-slate-300 w-full sm:w-[380px] overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="p-3 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center text-white">
            <Navigation className="w-3.5 h-3.5" />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider">Campus Wayfinding</h2>
            <p className="text-[11px] text-slate-400">Walking directions between buildings</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Building Pickers */}
      <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-2">
        {/* Origin */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-xs bg-emerald-700 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
            A
          </div>
          <div className="flex-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
              Starting Building
            </label>
            <select
              value={originBuilding?.id || ''}
              onChange={(e) => {
                const b = HOSPITAL_BUILDINGS.find((item) => item.id === e.target.value);
                if (b) onSelectOrigin(b);
              }}
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
            >
              <option value="" disabled>Select Starting Point...</option>
              {HOSPITAL_BUILDINGS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortName} ({b.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Swap Button */}
        <div className="flex justify-center -my-1">
          <button
            onClick={onSwapPoints}
            className="p-1 bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-600 shadow-2xs transition-transform active:scale-95"
            title="Swap Origin and Destination"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Destination */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-xs bg-red-700 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
            B
          </div>
          <div className="flex-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
              Destination Department
            </label>
            <select
              value={destinationBuilding?.id || ''}
              onChange={(e) => {
                const b = HOSPITAL_BUILDINGS.find((item) => item.id === e.target.value);
                if (b) onSelectDestination(b);
              }}
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
            >
              <option value="" disabled>Select Destination...</option>
              {HOSPITAL_BUILDINGS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortName} ({b.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Accessibility Filter Toggle */}
        <div className="pt-1 flex items-center justify-between gap-2">
          <button
            onClick={() => onToggleAccessibleOnly(!isAccessibleOnly)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors border ${
              isAccessibleOnly
                ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Accessibility className="w-3.5 h-3.5 text-blue-600" />
            <span>Wheelchair / Step-Free</span>
          </button>

          <button
            onClick={onOpenPrintPass}
            className="flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
            title="Generate printable visitor slip"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Pass Slip</span>
          </button>
        </div>
      </div>

      {/* Calculated Route Summary Banner */}
      {campusRoute && (
        <div className="p-3 bg-blue-700 text-white space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs font-bold">
                <Footprints className="w-3.5 h-3.5" />
                <span>{campusRoute.totalDistanceMeters} m Total</span>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold bg-blue-800 px-2 py-0.5 rounded">
                <Clock className="w-3 h-3" />
                <span>~{campusRoute.estimatedWalkingMinutes} min</span>
              </div>
            </div>

            {/* Walkway Weather Protection */}
            {campusRoute.isCoveredWalkway && (
              <span className="text-[10px] font-semibold bg-emerald-600 text-white px-2 py-0.5 rounded flex items-center gap-1">
                <Umbrella className="w-3 h-3" />
                Covered Path
              </span>
            )}
          </div>

          {/* Route Sharing Action */}
          <div className="pt-0.5 flex items-center justify-end">
            <button
              onClick={handleCopyShareLink}
              className="px-2.5 py-1 bg-blue-800 hover:bg-blue-900 text-white text-[11px] font-medium rounded transition-colors flex items-center gap-1.5"
              title="Share route link"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3 h-3 text-emerald-300" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3" />
                  <span>Share Directions</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step-by-Step Directions */}
      <div className="p-3.5 overflow-y-auto space-y-2.5 flex-1 text-slate-800">
        {campusRoute ? (
          <div>
            <div className="flex items-center justify-between mb-2 pb-1 border-b border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Walking Directions
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">{campusRoute.steps.length} Steps</span>
            </div>

            <div className="relative pl-5 space-y-2.5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {campusRoute.steps.map((step, idx) => (
                <div key={idx} className="relative group">
                  {/* Step Marker Dot */}
                  <div
                    className={`absolute -left-5 top-0.5 w-4 h-4 rounded-xs flex items-center justify-center text-[9px] font-bold text-white shadow-2xs ${
                      idx === 0
                        ? 'bg-emerald-700'
                        : idx === campusRoute.steps.length - 1
                        ? 'bg-red-700'
                        : 'bg-slate-800'
                    }`}
                  >
                    {idx + 1}
                  </div>

                  <div className="bg-slate-50 p-2 rounded border border-slate-200 text-xs">
                    <p className="font-medium text-slate-800 leading-snug">
                      {step.instruction}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                      <span>{step.distanceMeters} m</span>
                      {step.isCovered && (
                        <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                          <Umbrella className="w-2.5 h-2.5" /> Covered
                        </span>
                      )}
                      {step.landmark && (
                        <span className="text-slate-400">• Near {step.landmark}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-slate-400">
            <Footprints className="w-6 h-6 mx-auto mb-1.5 text-slate-300 stroke-[1.5]" />
            <p className="text-xs font-medium">Select starting point and destination above to compute walking route.</p>
          </div>
        )}
      </div>
    </div>
  );
};
