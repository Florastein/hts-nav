import React from 'react';
import {
  X,
  Printer,
  Navigation,
  Clock,
  Footprints,
  Accessibility,
  CheckCircle2,
  Building,
  Phone,
  Umbrella,
} from 'lucide-react';
import { HospitalCampusRoute } from '../types';
import { HOSPITAL_INFO } from '../data/hospitalCampusData';

interface HospitalPrintPassModalProps {
  route: HospitalCampusRoute;
  onClose: () => void;
}

export const HospitalPrintPassModal: React.FC<HospitalPrintPassModalProps> = ({
  route,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div
      id="hospital-print-pass-modal"
      className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90dvh] sm:max-h-[90vh] animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="p-3 sm:p-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white">
            <Printer className="w-3.5 h-3.5" />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider">Visitor Campus Pass</h2>
            <p className="text-[11px] text-slate-400">Print or save walking guide slip</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors touch-manipulation active:scale-95"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Printable Area */}
      <div id="printable-hospital-pass" className="p-5 overflow-y-auto space-y-3.5 text-slate-800 bg-white">
        {/* Hospital Card Header */}
        <div className="border-b-2 border-slate-900 pb-2.5 flex items-start justify-between">
          <div>
            <div className="text-[10px] font-bold tracking-wider text-blue-700 uppercase">
              {HOSPITAL_INFO.country} • Regional Teaching Hospital
            </div>
            <h1 className="text-sm font-bold text-slate-900">
              {HOSPITAL_INFO.name}
            </h1>
            <p className="text-xs text-slate-500 font-normal">{HOSPITAL_INFO.localName} - Campus Wayfinding</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Issued Date</div>
            <div className="text-xs font-mono font-semibold text-slate-800">{currentDate}</div>
          </div>
        </div>

        {/* Route Details Box */}
        <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-xs bg-emerald-700 text-white font-bold text-[10px] flex items-center justify-center">
                A
              </span>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">From</div>
                <div className="text-xs font-bold text-slate-800">{route.originBuilding.name}</div>
              </div>
            </div>
            <div className="text-slate-400 font-bold text-xs">→</div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-xs bg-red-700 text-white font-bold text-[10px] flex items-center justify-center">
                B
              </span>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">To Destination</div>
                <div className="text-xs font-bold text-slate-800">{route.destinationBuilding.name}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-700 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-blue-700" />
              <span>{route.totalDistanceMeters} m Total</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-700" />
              <span>~{route.estimatedWalkingMinutes} min walk</span>
            </div>
            {route.isCoveredWalkway && (
              <div className="flex items-center gap-1 text-emerald-700 font-medium">
                <Umbrella className="w-3.5 h-3.5" />
                <span>Covered Path</span>
              </div>
            )}
          </div>
        </div>

        {/* Turn-by-Turn Steps */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Step-by-Step Directions
          </h3>
          <div className="space-y-1.5">
            {route.steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs">
                <span className="w-4 h-4 rounded-xs bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div>
                  <span className="font-medium text-slate-800">{step.instruction}</span>
                  <span className="text-slate-400 ml-1.5 text-[10px]">({step.distanceMeters} m)</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Destination Details & Key Floors */}
        <div className="p-2.5 bg-blue-50 rounded border border-blue-200 text-xs space-y-0.5">
          <div className="font-bold text-blue-900 flex items-center gap-1.5">
            <Building className="w-3.5 h-3.5 text-blue-700" />
            Destination: {route.destinationBuilding.name} ({route.destinationBuilding.code})
          </div>
          <div className="text-[11px] text-blue-800">
            {route.destinationBuilding.operatingHours} • Ext: {route.destinationBuilding.extension}
          </div>
        </div>

        {/* Emergency Footer */}
        <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-200 flex items-center justify-between">
          <span>Hospital Switchboard: {HOSPITAL_INFO.mainSwitchboard}</span>
          <span className="text-red-700 font-bold">Emergency Hotline: {HOSPITAL_INFO.emergencyPhone}</span>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 rounded transition-colors"
        >
          Close
        </button>
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white text-xs font-semibold rounded shadow-xs transition-colors flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Visitor Slip</span>
        </button>
      </div>
    </div>
  );
};
