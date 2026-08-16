import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Loader2, Compass, Navigation } from 'lucide-react';
import { GeocodeResult } from '../types';
import { searchOsmPlaces } from '../services/nominatimService';

interface SearchBarProps {
  onSelectPlace: (place: GeocodeResult) => void;
  onLocateMe: () => void;
  isLocating?: boolean;
}

const QUICK_PRESETS = [
  { name: 'Paris', lat: '48.8566', lon: '2.3522', type: 'city', display_name: 'Paris, Île-de-France, France' },
  { name: 'Tokyo', lat: '35.6762', lon: '139.6503', type: 'city', display_name: 'Tokyo, Japan' },
  { name: 'New York', lat: '40.7128', lon: '-74.0060', type: 'city', display_name: 'New York, NY, United States' },
  { name: 'London', lat: '51.5074', lon: '-0.1278', type: 'city', display_name: 'London, Greater London, England, United Kingdom' },
  { name: 'Sydney', lat: '-33.8688', lon: '151.2093', type: 'city', display_name: 'Sydney, New South Wales, Australia' },
];

export const SearchBar: React.FC<SearchBarProps> = ({
  onSelectPlace,
  onLocateMe,
  isLocating = false,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await searchOsmPlaces(query);
        setResults(data);
        setIsOpen(true);
      } catch (err) {
        console.error('Search error:', err);
        setError('Could not connect to Nominatim search. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (place: GeocodeResult) => {
    onSelectPlace(place);
    setQuery(place.display_name.split(',')[0]);
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div id="search-bar-container" ref={containerRef} className="relative w-full max-w-lg z-30">
      <div className="relative flex items-center bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80 transition-all focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
        <div className="pl-4 text-slate-400">
          <Search className="w-5 h-5" />
        </div>
        
        <input
          id="osm-search-input"
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen && e.target.value.length >= 2) setIsOpen(true);
          }}
          onFocus={() => {
            if (results.length > 0 || query.length >= 2) setIsOpen(true);
          }}
          placeholder="Search places, streets, landmarks in OpenStreetMap..."
          className="w-full py-3.5 pl-3 pr-20 text-sm text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none font-medium"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {query && (
            <button
              id="clear-search-btn"
              onClick={handleClear}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              title="Clear search"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {isLoading ? (
            <div className="p-1.5 text-blue-600">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
          ) : (
            <button
              id="locate-me-search-btn"
              onClick={onLocateMe}
              disabled={isLocating}
              className={`p-2 rounded-xl transition-all ${
                isLocating
                  ? 'bg-blue-100 text-blue-600 animate-pulse'
                  : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'
              }`}
              title="Locate my position (GPS)"
              aria-label="Locate my position"
            >
              <Navigation className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Dropdown Suggestions */}
      {isOpen && (
        <div
          id="search-results-dropdown"
          className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 max-h-96 overflow-y-auto"
        >
          {error && (
            <div className="p-4 text-xs text-red-600 bg-red-50 border-b border-red-100">
              {error}
            </div>
          )}

          {results.length > 0 ? (
            <div className="divide-y divide-slate-100">
              <div className="px-4 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50">
                OpenStreetMap Results ({results.length})
              </div>
              {results.map((place) => {
                const parts = place.display_name.split(',');
                const title = parts[0];
                const subtitle = parts.slice(1).join(',').trim();

                return (
                  <button
                    key={place.place_id}
                    id={`search-result-${place.place_id}`}
                    onClick={() => handleSelect(place)}
                    className="w-full px-4 py-3 text-left hover:bg-blue-50/70 flex items-start gap-3 transition-colors group cursor-pointer"
                  >
                    <div className="mt-0.5 p-2 rounded-xl bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                      <MapPin className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {title}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {subtitle || place.display_name}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 capitalize">
                          {place.type || place.osm_type}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          OSM ID: {place.osm_id}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : query.length >= 2 && !isLoading ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No matching locations found on OpenStreetMap for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="p-3">
              <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Popular Destinations
              </div>
              <div className="grid grid-cols-2 gap-1.5 mt-1">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    id={`preset-${preset.name.toLowerCase()}`}
                    onClick={() =>
                      handleSelect({
                        place_id: Math.random(),
                        osm_id: 0,
                        osm_type: 'relation',
                        lat: preset.lat,
                        lon: preset.lon,
                        display_name: preset.display_name,
                        type: preset.type,
                      })
                    }
                    className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 rounded-xl hover:bg-slate-100 transition-colors text-left"
                  >
                    <Compass className="w-3.5 h-3.5 text-blue-500" />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
