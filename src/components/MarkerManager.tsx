import React, { useState, useRef } from 'react';
import {
  MapPin,
  Plus,
  Trash2,
  Download,
  Upload,
  X,
  Tag,
  Star,
  Camera,
  Utensils,
  Hotel,
  Coffee,
  Trees,
  Train,
  AlertTriangle,
} from 'lucide-react';
import { CustomMarker } from '../types';
import { markersToGeoJson } from '../utils/geoUtils';

interface MarkerManagerProps {
  markers: CustomMarker[];
  onAddMarker: (marker: CustomMarker) => void;
  onDeleteMarker: (id: string) => void;
  onSelectMarker: (marker: CustomMarker) => void;
  onImportMarkers: (markers: CustomMarker[]) => void;
  onClose: () => void;
  currentCenter: { lat: number; lng: number };
  isDroppingPin: boolean;
  onToggleDropPin: () => void;
}

const CATEGORY_OPTIONS: { id: CustomMarker['category']; label: string; icon: string; defaultColor: string }[] = [
  { id: 'pin', label: 'General Pin', icon: '📍', defaultColor: '#3B82F6' },
  { id: 'favorite', label: 'Favorite', icon: '⭐', defaultColor: '#F59E0B' },
  { id: 'camera', label: 'Photo Spot', icon: '📷', defaultColor: '#8B5CF6' },
  { id: 'restaurant', label: 'Restaurant', icon: '🍴', defaultColor: '#EA580C' },
  { id: 'hotel', label: 'Hotel / Stay', icon: '🏨', defaultColor: '#0284C7' },
  { id: 'cafe', label: 'Cafe / Coffee', icon: '☕', defaultColor: '#D97706' },
  { id: 'park', label: 'Park / Nature', icon: '🌲', defaultColor: '#10B981' },
  { id: 'transit', label: 'Transit Station', icon: '🚆', defaultColor: '#6366F1' },
  { id: 'warning', label: 'Alert / Note', icon: '⚠️', defaultColor: '#EF4444' },
];

const COLOR_PRESETS = [
  '#3B82F6', // Blue
  '#EF4444', // Red
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#475569', // Slate
];

export const MarkerManager: React.FC<MarkerManagerProps> = ({
  markers,
  onAddMarker,
  onDeleteMarker,
  onSelectMarker,
  onImportMarkers,
  onClose,
  currentCenter,
  isDroppingPin,
  onToggleDropPin,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CustomMarker['category']>('pin');
  const [color, setColor] = useState('#3B82F6');
  const [isAdding, setIsAdding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveMarker = () => {
    if (!title.trim()) return;

    const newMarker: CustomMarker = {
      id: `marker-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || undefined,
      lat: currentCenter.lat,
      lng: currentCenter.lng,
      category,
      color,
      createdAt: Date.now(),
    };

    onAddMarker(newMarker);
    setTitle('');
    setDescription('');
    setIsAdding(false);
  };

  const handleExportGeoJson = () => {
    if (markers.length === 0) return;
    const jsonString = markersToGeoJson(markers);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `osm-custom-pins-${Date.now()}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);

        const imported: CustomMarker[] = [];

        if (parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
          for (const feature of parsed.features) {
            if (feature.geometry?.type === 'Point' && Array.isArray(feature.geometry.coordinates)) {
              const [lng, lat] = feature.geometry.coordinates;
              const props = feature.properties || {};
              imported.push({
                id: props.id || `marker-${Date.now()}-${Math.random()}`,
                title: props.title || props.name || 'Imported Location',
                description: props.description,
                lat,
                lng,
                category: props.category || 'pin',
                color: props.color || '#3B82F6',
                createdAt: props.createdAt || Date.now(),
              });
            }
          }
        }

        if (imported.length > 0) {
          onImportMarkers(imported);
        } else {
          alert('No point features found in GeoJSON.');
        }
      } catch (err) {
        console.error('GeoJSON parse error', err);
        alert('Invalid GeoJSON file. Please check format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      id="marker-manager-panel"
      className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 p-4 w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Saved Places & Waypoints</h2>
            <p className="text-[11px] text-slate-500">{markers.length} markers on map</p>
          </div>
        </div>
        <button
          id="close-marker-manager-btn"
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Top Action Toolbar */}
      <div className="flex items-center gap-2 my-3">
        <button
          id="toggle-drop-pin-btn"
          onClick={onToggleDropPin}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            isDroppingPin
              ? 'bg-amber-500 text-white shadow-xs animate-pulse'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>{isDroppingPin ? 'Click Map to Place' : 'Click Map to Pin'}</span>
        </button>

        <button
          id="add-pin-center-btn"
          onClick={() => setIsAdding(!isAdding)}
          className="py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add at Center</span>
        </button>
      </div>

      {/* Add New Marker Form */}
      {isAdding && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3 space-y-2.5 animate-in fade-in duration-150">
          <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
            <span>New Pin at Center Coordinates</span>
            <span className="text-[10px] text-slate-400 font-mono">
              {currentCenter.lat.toFixed(4)}, {currentCenter.lng.toFixed(4)}
            </span>
          </div>

          <input
            id="marker-title-input"
            type="text"
            placeholder="Place title / name (e.g. My Favorite Cafe)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />

          <input
            id="marker-desc-input"
            type="text"
            placeholder="Notes or description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />

          {/* Category Picker */}
          <div>
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Category
            </label>
            <div className="grid grid-cols-3 gap-1 max-h-24 overflow-y-auto pr-1">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setColor(cat.defaultColor);
                  }}
                  className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1 border transition-all ${
                    category === cat.id
                      ? 'bg-blue-100/80 border-blue-500 text-blue-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span className="truncate">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Color Presets */}
          <div>
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Marker Color
            </label>
            <div className="flex items-center gap-1.5">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    color === c ? 'scale-115 border-white ring-2 ring-blue-500 shadow-sm' : 'border-white hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              id="save-custom-marker-btn"
              type="button"
              onClick={handleSaveMarker}
              disabled={!title.trim()}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
            >
              Save Pin
            </button>
          </div>
        </div>
      )}

      {/* Markers List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pr-1 min-h-0">
        {markers.length > 0 ? (
          markers.map((marker) => {
            const catObj = CATEGORY_OPTIONS.find((c) => c.id === marker.category);
            return (
              <div
                key={marker.id}
                id={`marker-item-${marker.id}`}
                className="py-2.5 px-2 hover:bg-slate-50 rounded-xl flex items-center justify-between gap-3 group transition-colors"
              >
                <button
                  onClick={() => onSelectMarker(marker)}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                >
                  <div
                    style={{ backgroundColor: marker.color }}
                    className="w-7 h-7 rounded-lg text-white flex items-center justify-center text-xs shrink-0 shadow-xs mt-0.5"
                  >
                    <span>{catObj?.icon || '📍'}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                      {marker.title}
                    </h4>
                    {marker.description && (
                      <p className="text-[11px] text-slate-500 truncate">{marker.description}</p>
                    )}
                    <span className="text-[10px] text-slate-400 font-mono">
                      {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => onDeleteMarker(marker.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                  title="Delete marker"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            <MapPin className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-1" />
            <p className="font-medium text-slate-600">No saved pins yet</p>
            <p className="mt-0.5">Click &ldquo;Add at Center&rdquo; or click anywhere on the map.</p>
          </div>
        )}
      </div>

      {/* Footer GeoJSON Import/Export */}
      <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".geojson,.json"
          onChange={handleFileImport}
          className="hidden"
        />

        <button
          id="import-geojson-btn"
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <Upload className="w-3.5 h-3.5 text-slate-500" />
          <span>Import GeoJSON</span>
        </button>

        <button
          id="export-geojson-btn"
          onClick={handleExportGeoJson}
          disabled={markers.length === 0}
          className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Export ({markers.length})</span>
        </button>
      </div>
    </div>
  );
};
