import React, { useState } from 'react';
import {
  Navigation,
  Car,
  Bike,
  Footprints,
  ArrowRightLeft,
  X,
  Loader2,
  Share2,
  ChevronRight,
  Download,
  AlertCircle,
  Clock,
  Milestone,
} from 'lucide-react';
import { RouteData, RoutingProfile } from '../types';
import { calculateOsmRoute } from '../services/routingService';
import { formatDistance, formatDuration, routeToGeoJson } from '../utils/geoUtils';

interface RoutePlannerProps {
  origin: { lat: number; lng: number; name?: string } | null;
  destination: { lat: number; lng: number; name?: string } | null;
  onSetOrigin: (point: { lat: number; lng: number; name?: string } | null) => void;
  onSetDestination: (point: { lat: number; lng: number; name?: string } | null) => void;
  routeData: RouteData | null;
  onRouteCalculated: (route: RouteData | null) => void;
  onClose: () => void;
  onStartMapPick: (type: 'origin' | 'destination') => void;
  pickingType: 'origin' | 'destination' | null;
}

export const RoutePlanner: React.FC<RoutePlannerProps> = ({
  origin,
  destination,
  onSetOrigin,
  onSetDestination,
  routeData,
  onRouteCalculated,
  onClose,
  onStartMapPick,
  pickingType,
}) => {
  const [profile, setProfile] = useState<RoutingProfile>('driving');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSteps, setShowSteps] = useState(true);

  const handleCalculateRoute = async () => {
    if (!origin || !destination) {
      setError('Please choose both start and destination points.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await calculateOsmRoute(origin, destination, profile);
      onRouteCalculated(res);
    } catch (err: any) {
      setError(err.message || 'Failed to calculate route on OpenStreetMap network.');
      onRouteCalculated(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwap = () => {
    const temp = origin;
    onSetOrigin(destination);
    onSetDestination(temp);
    if (routeData) {
      onRouteCalculated(null);
    }
  };

  const handleExportGeoJson = () => {
    if (!routeData) return;
    const jsonStr = routeToGeoJson(routeData);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `osm-route-${profile}-${Date.now()}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      id="route-planner-panel"
      className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 p-4 w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">OSM Directions & Routing</h2>
            <p className="text-[11px] text-slate-500">Open Source Routing Machine (OSRM)</p>
          </div>
        </div>
        <button
          id="close-route-planner-btn"
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-3 gap-2 my-3">
        {[
          { id: 'driving' as RoutingProfile, label: 'Drive', icon: Car },
          { id: 'cycling' as RoutingProfile, label: 'Bicycle', icon: Bike },
          { id: 'walking' as RoutingProfile, label: 'Walk', icon: Footprints },
        ].map((m) => {
          const Icon = m.icon;
          const isActive = profile === m.id;
          return (
            <button
              key={m.id}
              id={`route-mode-${m.id}`}
              onClick={() => {
                setProfile(m.id);
                if (origin && destination) {
                  // Re-calculate if points already exist
                  setTimeout(() => handleCalculateRoute(), 50);
                }
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Origin & Destination Inputs */}
      <div className="space-y-2 relative">
        {/* Origin */}
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100 shrink-0 ml-1" />
          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs flex items-center justify-between">
            <span className="truncate text-slate-700 font-medium">
              {origin ? origin.name || `${origin.lat.toFixed(4)}, ${origin.lng.toFixed(4)}` : 'Choose start point...'}
            </span>
            <div className="flex items-center gap-1 shrink-0 ml-2">
              <button
                id="pick-origin-map-btn"
                onClick={() => onStartMapPick('origin')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  pickingType === 'origin'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {pickingType === 'origin' ? 'Click Map...' : 'Pick on Map'}
              </button>
              {origin && (
                <button
                  onClick={() => {
                    onSetOrigin(null);
                    onRouteCalculated(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Swap Button */}
        <div className="absolute right-12 top-1/2 -translate-y-1/2 z-10">
          <button
            id="swap-route-points-btn"
            onClick={handleSwap}
            disabled={!origin && !destination}
            className="p-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-300 transition-colors disabled:opacity-40"
            title="Swap start and destination"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 rotate-90" />
          </button>
        </div>

        {/* Destination */}
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500 ring-4 ring-rose-100 shrink-0 ml-1" />
          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs flex items-center justify-between">
            <span className="truncate text-slate-700 font-medium">
              {destination ? destination.name || `${destination.lat.toFixed(4)}, ${destination.lng.toFixed(4)}` : 'Choose destination...'}
            </span>
            <div className="flex items-center gap-1 shrink-0 ml-2">
              <button
                id="pick-dest-map-btn"
                onClick={() => onStartMapPick('destination')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  pickingType === 'destination'
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {pickingType === 'destination' ? 'Click Map...' : 'Pick on Map'}
              </button>
              {destination && (
                <button
                  onClick={() => {
                    onSetDestination(null);
                    onRouteCalculated(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-3">
        <button
          id="get-route-btn"
          onClick={handleCalculateRoute}
          disabled={isLoading || !origin || !destination}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Calculating OpenStreetMap Route...</span>
            </>
          ) : (
            <>
              <Navigation className="w-4 h-4" />
              <span>Get Route & Directions</span>
            </>
          )}
        </button>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="mt-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Route Results */}
      {routeData && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Summary Badge */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-slate-800 font-bold text-base">
                  <Milestone className="w-4 h-4 text-blue-600" />
                  <span>{formatDistance(routeData.distance)}</span>
                </div>
                <div className="flex items-center gap-1 text-slate-600 font-semibold text-xs bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>{formatDuration(routeData.duration)}</span>
                </div>
              </div>

              <button
                id="export-route-geojson-btn"
                onClick={handleExportGeoJson}
                className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-white border border-transparent hover:border-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                title="Export Route GeoJSON"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="text-[11px]">GeoJSON</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              Via {routeData.steps[0]?.name || 'public roads'}
            </p>
          </div>

          {/* Turn-by-Turn List */}
          <div className="flex items-center justify-between mb-1 px-1">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Step-by-Step Directions ({routeData.steps.length})
            </span>
            <button
              onClick={() => setShowSteps(!showSteps)}
              className="text-[11px] text-blue-600 hover:underline font-medium"
            >
              {showSteps ? 'Hide steps' : 'Show steps'}
            </button>
          </div>

          {showSteps && (
            <div className="overflow-y-auto space-y-1.5 pr-1 flex-1">
              {routeData.steps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-2 bg-white rounded-lg border border-slate-100 flex items-start gap-2.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900">{step.instruction}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                      <span>{formatDistance(step.distance)}</span>
                      <span>•</span>
                      <span>{formatDuration(step.duration)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
