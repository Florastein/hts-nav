import React, { useState } from 'react';
import {
  Navigation,
  BookOpen,
  ArrowUpDown,
  Accessibility,
  Clock,
  Footprints,
  Umbrella,
  Printer,
  Share2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  MapPin,
  Stethoscope,
  Activity,
  Pill,
  Scan,
  TestTube2,
  Baby,
  Bed,
  Coffee,
  Car,
  Building,
  AlertTriangle,
  Phone,
} from 'lucide-react';
import { HospitalBuilding, HospitalCampusRoute, BuildingCategory, RouteUnavailableResult } from '../types';
import { HOSPITAL_BUILDINGS, HOSPITAL_HELP_DESKS } from '../data/hospitalCampusData';

interface HospitalSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'directions' | 'directory';
  onSelectTab: (tab: 'directions' | 'directory') => void;
  // Directions props
  originBuilding: HospitalBuilding | null;
  destinationBuilding: HospitalBuilding | null;
  onSelectOrigin: (building: HospitalBuilding) => void;
  onSelectDestination: (building: HospitalBuilding) => void;
  onSwapPoints: () => void;
  campusRoute: HospitalCampusRoute | null;
  routeUnavailable: RouteUnavailableResult | null;
  isAccessibleOnly: boolean;
  onToggleAccessibleOnly: (val: boolean) => void;
  onOpenPrintPass: () => void;
  // Directory props
  onSelectBuildingDetails: (building: HospitalBuilding) => void;
  onNavigateToBuilding: (building: HospitalBuilding) => void;
  onOpenStreetViewForBuilding: (building: HospitalBuilding) => void;
  selectedCategory: BuildingCategory | 'all';
  onSelectCategory: (cat: BuildingCategory | 'all') => void;
}

const CATEGORY_CHIPS: { id: BuildingCategory | 'all'; label: string; icon: any }[] = [
  { id: 'all', label: 'All', icon: Building },
  { id: 'emergency', label: 'Emergency', icon: Activity },
  { id: 'opd', label: 'OPD / Clinics', icon: Stethoscope },
  { id: 'pharmacy', label: 'Pharmacy', icon: Pill },
  { id: 'diagnostics', label: 'Radiology', icon: Scan },
  { id: 'laboratory', label: 'Labs', icon: TestTube2 },
  { id: 'maternity', label: 'Maternity', icon: Baby },
  { id: 'inpatient', label: 'Wards', icon: Bed },
  { id: 'services', label: 'Rehab/Food', icon: Coffee },
  { id: 'parking', label: 'Gates & Parking', icon: Car },
];

export const HospitalSidebar: React.FC<HospitalSidebarProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  originBuilding,
  destinationBuilding,
  onSelectOrigin,
  onSelectDestination,
  onSwapPoints,
  campusRoute,
  routeUnavailable,
  isAccessibleOnly,
  onToggleAccessibleOnly,
  onOpenPrintPass,
  onSelectBuildingDetails,
  onNavigateToBuilding,
  onOpenStreetViewForBuilding,
  selectedCategory,
  onSelectCategory,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [directorySearch, setDirectorySearch] = useState('');
  const [isStepsCollapsed, setIsStepsCollapsed] = useState(true);

  if (!isOpen) return null;

  const handleCopyShareLink = () => {
    if (!originBuilding || !destinationBuilding) return;
    const url = `${window.location.origin}${window.location.pathname}?from=${originBuilding.id}&to=${destinationBuilding.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const filteredBuildings = HOSPITAL_BUILDINGS.filter((b) => {
    const matchesCat = selectedCategory === 'all' || b.category === selectedCategory;
    const matchesSearch =
      directorySearch.trim() === '' ||
      b.name.toLowerCase().includes(directorySearch.toLowerCase()) ||
      b.code.toLowerCase().includes(directorySearch.toLowerCase()) ||
      b.keyServices.some((d) => d.toLowerCase().includes(directorySearch.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <aside
      id="hospital-sidebar"
      className="absolute top-14 sm:top-16 left-2 sm:left-3 max-h-[calc(100dvh-4.2rem)] sm:max-h-[calc(100%-4.5rem)] z-20 w-[calc(100vw-1rem)] max-w-sm sm:max-w-md sm:w-96 bg-white/90 backdrop-blur-sm rounded-2xl shadow-[0_16px_50px_rgba(15,23,42,0.12)] border border-white/70 ring-1 ring-slate-900/5 flex flex-col overflow-hidden animate-in fade-in slide-in-from-left-2 duration-150 pointer-events-auto"
    >
      {/* 1. Sidebar Top Header & Tab Navigation */}
      <div className="bg-slate-900/90 backdrop-blur-sm text-white p-2.5 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60">
          <button
            onClick={() => onSelectTab('directions')}
            className={`px-3 py-1.5 sm:py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all touch-manipulation ${
              activeTab === 'directions'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Directions</span>
          </button>
          <button
            onClick={() => onSelectTab('directory')}
            className={`px-3 py-1.5 sm:py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all touch-manipulation ${
              activeTab === 'directory'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Campus Directory</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="p-2 sm:p-1.5 rounded-lg hover:bg-slate-800 active:bg-slate-700 text-slate-400 hover:text-white transition-colors touch-manipulation"
          title="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2. TAB CONTENT */}
      {activeTab === 'directions' ? (
        /* ================= DIRECTIONS TAB ================= */
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Building Selectors Box */}
          <div className="p-3 sm:p-3.5 bg-slate-50/70 backdrop-blur-md border-b border-slate-200/70 space-y-2 sm:space-y-2.5 shrink-0">
            {/* Origin (A) */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                A
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                  Starting Point
                </label>
                <select
                  value={originBuilding?.id || ''}
                  onChange={(e) => {
                    const b = HOSPITAL_BUILDINGS.find((item) => item.id === e.target.value);
                    if (b) onSelectOrigin(b);
                  }}
                  className="w-full text-xs font-medium bg-white/90 backdrop-blur-sm border border-slate-200/90 rounded-lg px-2.5 py-2 sm:py-1.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition-all touch-manipulation"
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
                className="p-1.5 bg-white/90 backdrop-blur-sm border border-slate-200 hover:bg-white active:bg-slate-100 rounded-lg text-slate-600 shadow-2xs hover:shadow-xs transition-all active:scale-95 touch-manipulation"
                title="Swap Starting Point & Destination"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Destination (B) */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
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
                  className="w-full text-xs font-medium bg-white/90 backdrop-blur-sm border border-slate-200/90 rounded-lg px-2.5 py-2 sm:py-1.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition-all touch-manipulation"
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

            {/* Route Options Toolbar */}
            <div className="pt-1.5 flex items-center justify-between gap-1.5 sm:gap-2 border-t border-slate-200/60 flex-wrap">
              <button
                onClick={() => onToggleAccessibleOnly(!isAccessibleOnly)}
                className={`flex items-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium transition-all border touch-manipulation ${
                  isAccessibleOnly
                    ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold shadow-2xs'
                    : 'bg-white/80 backdrop-blur-sm text-slate-700 border-slate-200 hover:bg-white shadow-2xs'
                }`}
                title="Only step-free and elevator pathways"
              >
                <Accessibility className="w-3.5 h-3.5 text-blue-600" />
                <span>Step-Free</span>
              </button>

              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  onClick={handleCopyShareLink}
                  className="flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white/80 backdrop-blur-sm border border-slate-200 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg hover:bg-white active:bg-slate-100 transition-colors shadow-2xs touch-manipulation"
                  title="Share directions link"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Share</span>
                    </>
                  )}
                </button>

                <button
                  onClick={onOpenPrintPass}
                  disabled={!!routeUnavailable}
                  className="flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white/80 backdrop-blur-sm border border-slate-200 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg hover:bg-white active:bg-slate-100 transition-colors shadow-2xs touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed"
                  title={routeUnavailable ? 'A pass slip requires a valid route' : 'Print visitor pass slip'}
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>Pass</span>
                </button>
              </div>
            </div>
          </div>

          {/* Route Summary Banner */}
          {campusRoute && (
            <div className="p-2.5 bg-blue-700 text-white shrink-0 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs font-bold">
                  <Footprints className="w-3.5 h-3.5" />
                  <span>{campusRoute.totalDistanceMeters} m Total</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold bg-blue-800 px-2 py-0.5 rounded">
                  <Clock className="w-3 h-3" />
                  <span>~{campusRoute.estimatedWalkingMinutes} min walk</span>
                </div>
              </div>

              {campusRoute.isCoveredWalkway && (
                <span className="text-[10px] font-semibold bg-emerald-600 text-white px-1.5 py-0.5 rounded flex items-center gap-1">
                  <Umbrella className="w-3 h-3" />
                  Covered Path
                </span>
              )}
            </div>
          )}

          {/* Route Unavailable Notice + Help Desk Fallback */}
          {routeUnavailable && (
            <div className="p-3 bg-amber-50 border-b border-amber-200/80 shrink-0 space-y-2 animate-in fade-in duration-150">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                    {routeUnavailable.reason === 'no-accessible-path' ? 'No Step-Free Route' : 'Route Unavailable'}
                  </p>
                  <p className="text-[11px] text-amber-800 mt-1 leading-snug">
                    {routeUnavailable.reason === 'no-accessible-path'
                      ? `No step-free path connects ${routeUnavailable.originBuilding.shortName} to ${routeUnavailable.destinationBuilding.shortName}.`
                      : `No safe walking path connects ${routeUnavailable.originBuilding.shortName} to ${routeUnavailable.destinationBuilding.shortName} on the walkway network.`}
                    {' '}Do not attempt to cross restricted or inaccessible areas.
                  </p>
                </div>
              </div>

              {/* Help Desk Fallback */}
              <div className="p-2.5 bg-white rounded-lg border border-amber-200 text-[11px] text-slate-700">
                <p className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                  <Info className="w-3.5 h-3.5 text-blue-600" />
                  Ask staff at {HOSPITAL_HELP_DESKS.mainReception.name}
                </p>
                <p className="text-slate-600">{HOSPITAL_HELP_DESKS.mainReception.location}</p>
                <p className="flex items-center gap-1 mt-0.5 font-medium text-slate-700">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {HOSPITAL_HELP_DESKS.mainReception.phone} • {HOSPITAL_HELP_DESKS.mainReception.extension}
                </p>
                <p className="text-slate-500 mt-1">
                  Staff will provide guidance or escort you to {routeUnavailable.destinationBuilding.shortName}.
                </p>
              </div>
            </div>
          )}

          {/* Turn-by-Turn Steps */}
          <div className={`p-3 overflow-y-auto space-y-2 ${isStepsCollapsed ? 'shrink-0' : 'flex-1'} text-slate-800`}>
            {campusRoute ? (
              <div>
                <button
                  type="button"
                  onClick={() => setIsStepsCollapsed(!isStepsCollapsed)}
                  className="w-full flex items-center justify-between mb-2 pb-1.5 border-b border-slate-200 text-left hover:text-blue-700 transition-colors group cursor-pointer"
                  title={isStepsCollapsed ? 'Click to show steps' : 'Click to hide steps'}
                >
                  <div className="flex items-center gap-1.5">
                    {isStepsCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-transform" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-transform" />
                    )}
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 group-hover:text-blue-700">
                      Step-by-Step Guidance
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {campusRoute.steps.length} Steps {isStepsCollapsed ? '(Show)' : '(Hide)'}
                  </span>
                </button>

                {!isStepsCollapsed && (
                  <div className="relative pl-5 space-y-2 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {campusRoute.steps.map((step, idx) => (
                      <div key={idx} className="relative group">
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
                )}
              </div>
            ) : routeUnavailable ? (
              <div className="text-center py-8 text-slate-400">
                <AlertTriangle className="w-6 h-6 mx-auto mb-1.5 text-amber-300 stroke-[1.5]" />
                <p className="text-xs font-medium text-slate-500">
                  {routeUnavailable.reason === 'no-accessible-path'
                    ? 'No step-free route found. Ask staff at Main Reception (Ext. 101) for wheelchair assistance or an escort.'
                    : 'No safe route found. Ask staff at Main Reception (Ext. 101) for guidance.'}
                </p>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400">
                <Footprints className="w-6 h-6 mx-auto mb-1.5 text-slate-300 stroke-[1.5]" />
                <p className="text-xs font-medium">Select points above to compute route.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ================= DIRECTORY TAB ================= */
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Category Filter Chips Bar */}
          <div className="p-3 bg-slate-50/70 backdrop-blur-md border-b border-slate-200/70 space-y-2.5 shrink-0">
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
              placeholder="Filter buildings by name or clinic..."
              className="w-full text-xs bg-white/90 backdrop-blur-sm border border-slate-200/90 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition-all"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {CATEGORY_CHIPS.map((chip) => {
                const isSelected = selectedCategory === chip.id;
                const Icon = chip.icon;
                return (
                  <button
                    key={chip.id}
                    onClick={() => onSelectCategory(chip.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-xs'
                        : 'bg-white/80 backdrop-blur-sm hover:bg-white text-slate-700 border-slate-200 shadow-2xs'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Buildings List */}
          <div className="p-3 overflow-y-auto space-y-2.5 flex-1 text-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 pb-1 border-b border-slate-200/50 flex items-center justify-between">
              <span>{filteredBuildings.length} Campus Buildings</span>
              <span>Click for details or directions</span>
            </div>

            {filteredBuildings.map((building) => (
              <div
                key={building.id}
                className="p-3 bg-white/80 hover:bg-white backdrop-blur-sm rounded-xl border border-slate-200/80 hover:border-slate-300 hover:shadow-sm transition-all space-y-2 group shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs mt-1 shrink-0 shadow-2xs"
                      style={{ backgroundColor: building.color }}
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {building.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                        {building.keyServices.slice(0, 3).join(' • ')}
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100/90 px-1.5 py-0.5 rounded-md border border-slate-200 uppercase shrink-0">
                    {building.code}
                  </span>
                </div>

                {/* Building Actions */}
                <div className="pt-2 flex items-center justify-between gap-1.5 border-t border-slate-100 text-xs">
                  <button
                    onClick={() => onSelectBuildingDetails(building)}
                    className="text-[11px] font-medium text-slate-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                  >
                    <Info className="w-3 h-3" />
                    <span>Details & Floors</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onOpenStreetViewForBuilding(building)}
                      className="px-2 py-0.5 bg-amber-50/80 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors shadow-2xs"
                      title="360° Street View"
                    >
                      <Footprints className="w-3 h-3 text-amber-700" />
                      <span>360°</span>
                    </button>

                    <button
                      onClick={() => onNavigateToBuilding(building)}
                      className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-semibold flex items-center gap-1 transition-all shadow-xs shadow-blue-500/20"
                      title="Set as route destination"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Directions</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
