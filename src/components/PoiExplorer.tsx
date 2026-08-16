import React, { useState, useEffect } from 'react';
import {
  Compass,
  Utensils,
  Coffee,
  Landmark,
  Hotel,
  Train,
  Fuel,
  Cross,
  Trees,
  X,
  Loader2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { POIItem } from '../types';
import { POI_CATEGORIES, fetchNearbyPOIs } from '../services/overpassService';
import { formatDistance } from '../utils/geoUtils';

interface PoiExplorerProps {
  currentCenter: { lat: number; lng: number };
  onSelectPoi: (poi: POIItem) => void;
  onClose: () => void;
}

const ICON_MAP: Record<string, any> = {
  Utensils,
  Coffee,
  Landmark,
  Hotel,
  Train,
  Fuel,
  Cross,
  Trees,
};

export const PoiExplorer: React.FC<PoiExplorerProps> = ({
  currentCenter,
  onSelectPoi,
  onClose,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(POI_CATEGORIES[0]);
  const [pois, setPois] = useState<POIItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [radius, setRadius] = useState(1500); // 1.5km

  const loadPois = async () => {
    setIsLoading(true);
    try {
      const data = await fetchNearbyPOIs(
        currentCenter.lat,
        currentCenter.lng,
        selectedCategory.osmTag,
        radius,
        30
      );
      setPois(data);
    } catch (err) {
      console.error('Error fetching POIs:', err);
      setPois([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPois();
  }, [selectedCategory, currentCenter.lat, currentCenter.lng, radius]);

  return (
    <div
      id="poi-explorer-panel"
      className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 p-4 w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Explore Nearby Places</h2>
            <p className="text-[11px] text-slate-500">Live OpenStreetMap POI data</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={loadPois}
            disabled={isLoading}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            title="Refresh POIs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-purple-600' : ''}`} />
          </button>
          <button
            id="close-poi-explorer-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 scrollbar-none">
        {POI_CATEGORIES.map((cat) => {
          const Icon = ICON_MAP[cat.icon] || MapPin;
          const isSelected = selectedCategory.id === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                isSelected
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Radius selector */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 mb-2">
        <span>Search within:</span>
        <div className="flex items-center gap-1">
          {[500, 1500, 3000, 5000].map((r) => (
            <button
              key={r}
              onClick={() => setRadius(r)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                radius === r
                  ? 'bg-purple-100 text-purple-700 font-bold'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {r >= 1000 ? `${r / 1000}km` : `${r}m`}
            </button>
          ))}
        </div>
      </div>

      {/* POI List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pr-1 min-h-0">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-purple-600 mx-auto mb-2" />
            <p>Querying OpenStreetMap Overpass...</p>
          </div>
        ) : pois.length > 0 ? (
          pois.map((poi) => (
            <button
              key={poi.id}
              onClick={() => onSelectPoi(poi)}
              className="w-full py-2.5 px-2 hover:bg-purple-50/60 rounded-xl flex items-start gap-3 text-left transition-colors group cursor-pointer"
            >
              <div
                style={{ backgroundColor: selectedCategory.color }}
                className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs"
              >
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-purple-700 transition-colors">
                    {poi.name}
                  </h4>
                  {poi.distance !== undefined && (
                    <span className="text-[10px] font-semibold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded shrink-0">
                      {formatDistance(poi.distance)}
                    </span>
                  )}
                </div>
                {poi.address && (
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{poi.address}</p>
                )}
                {poi.tags?.opening_hours && (
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">
                    Hours: {poi.tags.opening_hours}
                  </p>
                )}
              </div>
            </button>
          ))
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            <p className="font-medium text-slate-600">No {selectedCategory.name.toLowerCase()} found</p>
            <p className="mt-0.5">Try expanding the search radius or panning the map.</p>
          </div>
        )}
      </div>
    </div>
  );
};
