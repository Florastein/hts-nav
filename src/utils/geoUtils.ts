import L from 'leaflet';
import { CustomMarker, RouteData } from '../types';

/**
 * Calculates distance in meters between two lat/lng points using the Haversine formula.
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Format distance in meters to clean readable text (e.g. 850 m, 4.2 km).
 */
export function formatDistance(meters: number, unit: 'metric' | 'imperial' = 'metric'): string {
  if (unit === 'imperial') {
    const miles = meters / 1609.344;
    if (miles < 0.1) {
      const feet = Math.round(meters * 3.28084);
      return `${feet} ft`;
    }
    return `${miles.toFixed(2)} mi`;
  }

  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

/**
 * Format duration in seconds to clean readable text (e.g. 14 min, 1h 25m).
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)} sec`;
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return `${hours} hr`;
  }
  return `${hours}h ${remainingMinutes}m`;
}

/**
 * Generate OpenStreetMap permalink
 */
export function getOsmPermalink(lat: number, lng: number, zoom: number): string {
  return `https://www.openstreetmap.org/#map=${zoom}/${lat.toFixed(5)}/${lng.toFixed(5)}`;
}

/**
 * Generate OpenStreetMap node/way/relation link
 */
export function getOsmEntityUrl(type: string, id: number | string): string {
  const t = type.toLowerCase();
  return `https://www.openstreetmap.org/${t}/${id}`;
}

/**
 * Create Hospital Building Map Marker Icon
 */
export function createHospitalBuildingIcon(
  color: string = '#2563EB',
  shortName: string = '',
  isSelected: boolean = false,
  isEmergency: boolean = false
): L.DivIcon {
  const borderRing = isSelected ? 'ring-2 ring-amber-500 shadow-lg z-50' : 'shadow-xs';
  const pulseEffect = isEmergency ? 'animate-pulse' : '';

  const html = `
    <div class="flex flex-col items-center justify-center -translate-y-2 cursor-pointer group transition-transform ${isSelected ? 'scale-105' : ''}">
      <div 
        style="background-color: ${color};" 
        class="h-7 px-2.5 rounded-sm flex items-center justify-center gap-1.5 text-white font-bold text-[11px] border border-white/80 tracking-normal whitespace-nowrap ${borderRing} ${pulseEffect}">
        <span class="w-1.5 h-1.5 rounded-full bg-white ${isEmergency ? 'inline-block' : 'hidden'}"></span>
        <span>${shortName}</span>
      </div>
      <div 
        style="border-top-color: ${color};" 
        class="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] -mt-px">
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'hospital-building-marker',
    iconSize: [110, 32],
    iconAnchor: [55, 32],
    popupAnchor: [0, -28],
  });
}

/**
 * Create custom marker icon
 */
export function createCustomMarkerIcon(
  color: string = '#3B82F6',
  category: string = 'pin',
  selected: boolean = false
): L.DivIcon {
  const scaleClass = selected ? 'scale-110 ring-2 ring-blue-500' : 'scale-100';

  const html = `
    <div class="relative flex flex-col items-center justify-center transition-transform ${scaleClass}">
      <div 
        style="background-color: ${color};" 
        class="w-7 h-7 rounded-sm shadow-sm flex items-center justify-center text-white text-xs font-bold border border-white cursor-pointer hover:scale-105 transition-transform">
        <span>●</span>
      </div>
      <div 
        style="border-top-color: ${color};" 
        class="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] -mt-px">
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: [28, 34],
    iconAnchor: [14, 34],
    popupAnchor: [0, -30],
  });
}

/**
 * Create start/end flags for route
 */
export function createRoutePinIcon(type: 'start' | 'end'): L.DivIcon {
  const isStart = type === 'start';
  const color = isStart ? '#059669' : '#DC2626';
  const label = isStart ? 'A' : 'B';

  const html = `
    <div class="relative flex flex-col items-center justify-center">
      <div 
        style="background-color: ${color};" 
        class="w-6 h-6 rounded-sm shadow-md flex items-center justify-center text-white font-bold text-[11px] border border-white cursor-pointer">
        ${label}
      </div>
      <div 
        style="border-top-color: ${color};" 
        class="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] -mt-px">
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'route-pin-marker',
    iconSize: [26, 32],
    iconAnchor: [13, 32],
    popupAnchor: [0, -28],
  });
}

/**
 * Convert Custom Markers to standard GeoJSON FeatureCollection
 */
export function markersToGeoJson(markers: CustomMarker[]): string {
  const geojson = {
    type: 'FeatureCollection',
    features: markers.map((m) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [m.lng, m.lat],
      },
      properties: {
        id: m.id,
        title: m.title,
        description: m.description || '',
        category: m.category,
        color: m.color,
        createdAt: m.createdAt,
      },
    })),
  };
  return JSON.stringify(geojson, null, 2);
}

/**
 * Convert Route Data to GeoJSON LineString
 */
export function routeToGeoJson(route: RouteData): string {
  const geojson = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: route.coordinates.map(([lat, lng]) => [lng, lat]),
        },
        properties: {
          origin: route.originName,
          destination: route.destinationName,
          distanceMeters: route.distance,
          durationSeconds: route.duration,
          profile: route.profile,
          stepsCount: route.steps.length,
        },
      },
    ],
  };
  return JSON.stringify(geojson, null, 2);
}
