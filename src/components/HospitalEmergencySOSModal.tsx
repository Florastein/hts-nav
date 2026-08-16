import React from 'react';
import {
  AlertTriangle,
  PhoneCall,
  Navigation,
  X,
  Activity,
  ArrowRight,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import { HospitalBuilding } from '../types';
import { HOSPITAL_INFO } from '../data/hospitalCampusData';

interface HospitalEmergencySOSModalProps {
  emergencyBuilding: HospitalBuilding;
  onClose: () => void;
  onNavigateToEmergency: () => void;
}

export const HospitalEmergencySOSModal: React.FC<HospitalEmergencySOSModalProps> = ({
  emergencyBuilding,
  onClose,
  onNavigateToEmergency,
}) => {
  return (
    <div
      id="hospital-emergency-sos-modal"
      className="bg-white rounded-2xl shadow-2xl border border-red-500/80 w-full max-w-md overflow-hidden flex flex-col animate-in fade-in duration-150"
    >
      {/* Emergency Alert Header */}
      <div className="p-3.5 sm:p-4 bg-red-700 text-white flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[10px] font-bold tracking-wider uppercase bg-red-800 px-1.5 py-0.5 rounded">
              Emergency Fast Track
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold tracking-tight flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-white" />
            Accident & Emergency (A&E)
          </h2>
          <p className="text-xs text-red-100 mt-0.5">
            24/7 Resuscitation & Urgent Trauma Bay
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-2 rounded-lg bg-red-800 hover:bg-red-900 active:bg-red-950 text-white transition-colors touch-manipulation active:scale-95"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Direct Call Section */}
      <div className="p-3.5 sm:p-4 space-y-3 text-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <a
            href={`tel:${HOSPITAL_INFO.emergencyPhone}`}
            className="p-3 bg-red-50 hover:bg-red-100 active:bg-red-200 border border-red-200 rounded-xl flex items-center gap-2.5 transition-all group touch-manipulation"
          >
            <div className="w-9 h-9 rounded-lg bg-red-700 text-white flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-red-700 uppercase">Emergency Hotline</div>
              <div className="text-xs font-bold text-slate-900">{HOSPITAL_INFO.emergencyPhone}</div>
            </div>
          </a>

          <a
            href="tel:112"
            className="p-3 bg-slate-900 hover:bg-slate-800 active:bg-black text-white rounded-xl flex items-center gap-2.5 transition-all group touch-manipulation"
          >
            <div className="w-9 h-9 rounded-lg bg-red-700 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">National Ambulance</div>
              <div className="text-xs font-bold">Call 112 / 193</div>
            </div>
          </a>
        </div>

        {/* Immediate Priority Notice */}
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-amber-800">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Immediate Action for Critical Cases
          </div>
          <p className="text-[11px] leading-relaxed text-slate-700">
            Proceed directly to the North-West Ambulance Ramp. Triage nurses assess severe trauma, chest pain, stroke symptoms, and breathing distress immediately.
          </p>
        </div>

        {/* Navigate to Emergency Action */}
        <button
          onClick={() => {
            onNavigateToEmergency();
            onClose();
          }}
          className="w-full py-3 bg-red-700 hover:bg-red-800 active:bg-red-900 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 touch-manipulation active:scale-98"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Show Fastest Walking Route to A&E</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
