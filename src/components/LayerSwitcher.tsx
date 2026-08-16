import React from 'react';
import { Layers, Check, Info } from 'lucide-react';
import { MapLayerId } from '../types';
import { MAP_LAYERS } from '../services/layersConfig';

interface LayerSwitcherProps {
  currentLayerId: MapLayerId;
  onSelectLayer: (layerId: MapLayerId) => void;
  isOpen: boolean;
  onToggle: () => void;
  standalone?: boolean;
}

export const LayerSwitcher: React.FC<LayerSwitcherProps> = ({
  currentLayerId,
  onSelectLayer,
  isOpen,
  onToggle,
  standalone = false,
}) => {
  return (
    <div id="layer-switcher-wrapper" className="relative">
      {standalone && (
        <button
          id="layer-switcher-toggle-btn"
          onClick={onToggle}
          className={`px-3 py-2 rounded-md shadow-xs border transition-colors flex items-center gap-2 ${
            isOpen
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white/95 backdrop-blur-md text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
          title="Change map style / tile layer"
          aria-label="Map layers"
        >
          <Layers className="w-4 h-4" />
          <span className="hidden sm:inline text-xs font-semibold">Map Layers</span>
        </button>
      )}

      {isOpen && (
        <div
          id="layer-switcher-dropdown"
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-md shadow-xl border border-slate-300 p-3 z-50 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 px-1">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              Tile Layer Style
            </h3>
            <span className="text-[10px] text-slate-400 font-medium">OpenStreetMap</span>
          </div>

          <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
            {MAP_LAYERS.map((layer) => {
              const isSelected = layer.id === currentLayerId;
              return (
                <button
                  key={layer.id}
                  id={`layer-option-${layer.id}`}
                  onClick={() => {
                    onSelectLayer(layer.id);
                  }}
                  className={`w-full text-left p-2.5 rounded border transition-colors flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-blue-50 border-blue-600 text-blue-950 shadow-2xs'
                      : 'border-transparent hover:bg-slate-50 hover:border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{layer.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded font-medium bg-slate-100 text-slate-600">
                        {layer.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {layer.description}
                    </p>
                  </div>

                  <div className="mt-1">
                    {isSelected ? (
                      <div className="w-4 h-4 rounded-xs bg-blue-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-xs border border-slate-300" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 px-1 flex items-start gap-1.5 text-[10px] text-slate-400">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" />
            <span>Map tiles rendered from OpenStreetMap and respective tile providers.</span>
          </div>
        </div>
      )}
    </div>
  );
};
