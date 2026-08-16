import { GeocodeResult } from '../types';

/**
 * Searches places via OpenStreetMap Nominatim API
 */
export async function searchOsmPlaces(
  query: string,
  limit: number = 8
): Promise<GeocodeResult[]> {
  if (!query || query.trim().length < 2) return [];

  const params = new URLSearchParams({
    format: 'json',
    q: query.trim(),
    addressdetails: '1',
    limit: limit.toString(),
    polygon_geojson: '0',
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      headers: {
        'Accept-Language': 'en',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Nominatim search failed: ${response.statusText}`);
  }

  const data: GeocodeResult[] = await response.json();
  return data;
}

/**
 * Reverse geocodes a latitude and longitude to get full OpenStreetMap address details
 */
export async function reverseGeocodeOsm(
  lat: number,
  lng: number
): Promise<GeocodeResult | null> {
  const params = new URLSearchParams({
    format: 'json',
    lat: lat.toString(),
    lon: lng.toString(),
    addressdetails: '1',
    zoom: '18',
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
    {
      headers: {
        'Accept-Language': 'en',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Reverse geocode failed: ${response.statusText}`);
  }

  const data: GeocodeResult = await response.json();
  return data;
}
