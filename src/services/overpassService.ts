import { POIItem, POICategory } from '../types';
import { calculateDistance } from '../utils/geoUtils';

export const POI_CATEGORIES: POICategory[] = [
  { id: 'restaurant', name: 'Restaurants & Food', icon: 'Utensils', osmTag: 'amenity=restaurant', color: '#EA580C' },
  { id: 'cafe', name: 'Cafes & Bakeries', icon: 'Coffee', osmTag: 'amenity=cafe', color: '#D97706' },
  { id: 'tourism', name: 'Attractions & Sights', icon: 'Landmark', osmTag: 'tourism=attraction', color: '#8B5CF6' },
  { id: 'lodging', name: 'Hotels & Lodging', icon: 'Hotel', osmTag: 'tourism=hotel', color: '#0284C7' },
  { id: 'transit', name: 'Public Transit', icon: 'Train', osmTag: 'highway=bus_stop', color: '#10B981' },
  { id: 'fuel', name: 'Fuel & EV Charging', icon: 'Fuel', osmTag: 'amenity=fuel', color: '#DC2626' },
  { id: 'hospital', name: 'Hospitals & Pharmacy', icon: 'Cross', osmTag: 'amenity=hospital', color: '#E11D48' },
  { id: 'park', name: 'Parks & Nature', icon: 'Trees', osmTag: 'leisure=park', color: '#16A34A' },
];

/**
 * Queries OpenStreetMap Overpass API for nearby POIs around center coordinates
 */
export async function fetchNearbyPOIs(
  lat: number,
  lng: number,
  categoryTag: string = 'amenity=restaurant',
  radiusMeters: number = 1500,
  limit: number = 25
): Promise<POIItem[]> {
  const [key, value] = categoryTag.split('=');
  
  // Overpass QL query
  const query = `
    [out:json][timeout:15];
    (
      node["${key}"="${value}"](around:${radiusMeters},${lat},${lng});
      way["${key}"="${value}"](around:${radiusMeters},${lat},${lng});
    );
    out center ${limit};
  `;

  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Overpass API responded with status ${response.status}`);
    }

    const data = await response.json();
    if (!data.elements) return [];

    const items: POIItem[] = data.elements
      .map((el: any) => {
        const itemLat = el.lat || (el.center && el.center.lat);
        const itemLng = el.lon || (el.center && el.center.lon);
        if (!itemLat || !itemLng) return null;

        const name = el.tags?.name || el.tags?.['name:en'] || el.tags?.brand || `Unnamed ${value}`;
        const dist = calculateDistance(lat, lng, itemLat, itemLng);

        return {
          id: `${el.type}-${el.id}`,
          name,
          category: value,
          lat: itemLat,
          lng: itemLng,
          distance: dist,
          address: el.tags?.['addr:street'] 
            ? `${el.tags['addr:housenumber'] || ''} ${el.tags['addr:street']}, ${el.tags['addr:city'] || ''}`.trim() 
            : undefined,
          tags: el.tags,
        };
      })
      .filter((item: POIItem | null): item is POIItem => item !== null)
      .sort((a: POIItem, b: POIItem) => (a.distance || 0) - (b.distance || 0));

    return items;
  } catch (err) {
    console.warn('Overpass API query failed, fallback or empty', err);
    return [];
  }
}
