import React from 'react';
import { Ruler, Trash2, Undo2, X, Check } from 'lucide-react';
import { MeasurePoint } from '../types';
import { calculateDistance, formatDistance } from '../utils/geoUtils';

interface MeasurementToolProps {
  points: MeasurePoint[];
  isActive: boolean;
  onToggleActive: () => void;
  onClear: () => void;
  onUndo: () => void;
  onClose: () => void;
}

export const MeasurementTool: React.FC<MeasurementToolProps> = ({
  points,
  isActive,
  onToggleActive,
  onClear,
  onUndo,
  onClose,
}) => {
  // Calculate total distance
  let totalDistance = 0;
  for (let i = 1; i < points.length; i++) {
    totalDistance += calculateDistance(
      points[i - 1].lat,
      points[i - 1].lng,
      points[i].lat,
      points[i].lng
    );
  }

  return (
    <div
      id="measurement-tool-panel"
      className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 p-4 w-full max-w-sm"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <Ruler className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Measure Distance
            </h3>
            <p className="text-[11px] text-slate-500">
              {isActive ? 'Click on map to add points' : 'Measurement paused'}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Distance Display */}
      <div className="my-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
          Total Linear Distance
        </div>
        <div className="text-2xl font-black text-slate-900 mt-1">
          {formatDistance(totalDistance, 'metric')}
        </div>
        <div className="text-xs text-slate-500 font-medium mt-0.5">
          ({formatDistance(totalDistance, 'imperial')} / {points.length} points)
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2">
        <button
          id="toggle-measure-active-btn"
          onClick={onToggleActive}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            isActive
              ? 'bg-amber-500 text-white shadow-xs'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isActive ? 'Measuring Active (Click Map)' : 'Start Measuring'}
        </button>

        <button
          id="undo-measure-btn"
          onClick={onUndo}
          disabled={points.length === 0}
          className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 disabled:opacity-40 transition-colors"
          title="Undo last point"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          id="clear-measure-btn"
          onClick={onClear}
          disabled={points.length === 0}
          className="p-2 rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-600 disabled:opacity-40 transition-colors"
          title="Clear all points"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
