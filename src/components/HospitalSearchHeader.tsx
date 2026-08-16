import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  X,
  Building,
  Activity,
  Stethoscope,
  Pill,
  Scan,
  TestTube2,
  Baby,
  Bed,
  Coffee,
  Car,
  Locate,
  AlertTriangle,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { HospitalBuilding, BuildingCategory } from '../types';
import { searchHospitalServices } from '../services/hospitalRoutingService';
import { HOSPITAL_BUILDINGS } from '../data/hospitalCampusData';

interface HospitalSearchHeaderProps {
  onSelectBuilding: (building: HospitalBuilding) => void;
  onOpenEmergencySOS: () => void;
  onLocateMe: () => void;
  isLocating: boolean;
  selectedCategory: BuildingCategory | 'all';
  onSelectCategory: (cat: BuildingCategory | 'all') => void;
}

const CATEGORY_CHIPS: { id: BuildingCategory | 'all'; label: string; icon: any; color: string }[] = [
  { id: 'all', label: 'All Buildings', icon: Building, color: 'bg-slate-800 text-white' },
  { id: 'emergency', label: 'Emergency (A&E)', icon: Activity, color: 'bg-red-600 text-white' },
  { id: 'opd', label: 'OPD & Clinics', icon: Stethoscope, color: 'bg-blue-600 text-white' },
  { id: 'pharmacy', label: 'Pharmacy', icon: Pill, color: 'bg-teal-600 text-white' },
  { id: 'diagnostics', label: 'Radiology / X-Ray', icon: Scan, color: 'bg-purple-600 text-white' },
  { id: 'laboratory', label: 'Labs & Blood Bank', icon: TestTube2, color: 'bg-indigo-600 text-white' },
  { id: 'maternity', label: 'Maternity & Child', icon: Baby, color: 'bg-pink-600 text-white' },
  { id: 'inpatient', label: 'Inpatient Wards', icon: Bed, color: 'bg-emerald-600 text-white' },
  { id: 'services', label: 'Cafeteria & Rehab', icon: Coffee, color: 'bg-amber-600 text-white' },
  { id: 'parking', label: 'Parking & Gate', icon: Car, color: 'bg-slate-700 text-white' },
];

export const HospitalSearchHeader: React.FC<HospitalSearchHeaderProps> = ({
  onSelectBuilding,
  onOpenEmergencySOS,
  onLocateMe,
  isLocating,
  selectedCategory,
  onSelectCategory,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const searchResults = searchHospitalServices(query);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="w-full flex flex-col gap-1.5 pointer-events-auto">
      {/* Top Bar Row */}
      <div className="flex items-center gap-2">
        {/* Search Input Box */}
        <div ref={searchContainerRef} className="relative flex-1 max-w-xl">
          <div className="relative flex items-center bg-white/95 backdrop-blur-md rounded-md shadow-xs border border-slate-300 px-3 py-2 transition-all focus-within:ring-1 focus-within:ring-blue-600 focus-within:border-blue-600">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              placeholder="Search building, symptom (e.g., fever, X-ray, blood test, Ward A)..."
              className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder-slate-400 font-medium focus:outline-hidden"
            />
            {query && (
              <button
                onClick={() => {
                  setQuery('');
                  setIsOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={onLocateMe}
              disabled={isLocating}
              className={`ml-1.5 p-1.5 rounded border border-slate-200 transition-all ${
                isLocating ? 'bg-blue-50 text-blue-600 animate-spin' : 'hover:bg-slate-100 text-slate-600'
              }`}
              title="Locate my position on campus"
            >
              <Locate className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Autocomplete Results Dropdown */}
          {isOpen && query.trim().length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-md shadow-lg border border-slate-300 overflow-hidden z-50 max-h-72 overflow-y-auto">
              {searchResults.length > 0 ? (
                <div className="p-1 divide-y divide-slate-100">
                  {searchResults.map((res, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        onSelectBuilding(res.building);
                        setIsOpen(false);
                        setQuery('');
                      }}
                      className="w-full p-2.5 hover:bg-slate-50 rounded text-left transition-colors flex items-start justify-between gap-2 group"
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs mt-1 shrink-0"
                          style={{ backgroundColor: res.building.color }}
                        />
                        <div>
                          <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-600">
                            {res.building.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                            {res.matchDetail}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase shrink-0">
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

        {/* Emergency SOS Quick Button */}
        <button
          id="hospital-sos-emergency-btn"
          onClick={onOpenEmergencySOS}
          className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md shadow-xs font-bold text-xs transition-colors active:scale-98 shrink-0 border border-red-700"
          title="Urgent Emergency Assistance (A&E)"
        >
          <Activity className="w-4 h-4 text-white" />
          <span className="hidden sm:inline uppercase tracking-wider text-[11px]">Emergency (A&E)</span>
          <span className="sm:hidden">Emergency</span>
        </button>
      </div>

      {/* Category Filter Chips Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar max-w-full">
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = selectedCategory === chip.id;
          const Icon = chip.icon;

          return (
            <button
              key={chip.id}
              onClick={() => onSelectCategory(chip.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors shrink-0 border ${
                isSelected
                  ? `${chip.color} border-slate-900 shadow-xs font-semibold`
                  : 'bg-white/95 backdrop-blur-xs text-slate-700 border-slate-300 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
