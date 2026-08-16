import { RouteData, RoutingProfile, RouteStep } from '../types';

/**
 * Calculates a route between two points using OSRM (Open Source Routing Machine for OSM data)
 */
export async function calculateOsmRoute(
  origin: { lat: number; lng: number; name?: string },
  destination: { lat: number; lng: number; name?: string },
  profile: RoutingProfile = 'driving'
): Promise<RouteData> {
  // Map profile to OSRM service mode
  const osrmProfileMap: Record<RoutingProfile, string> = {
    driving: 'driving',
    cycling: 'bike',
    walking: 'foot',
  };

  const mode = osrmProfileMap[profile] || 'driving';
  const coordsString = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const url = `https://router.project-osrm.org/route/v1/${mode}/${coordsString}?overview=full&geometries=geojson&steps=true`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Routing calculation failed: ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.routes || data.routes.length === 0) {
    throw new Error('No route could be found between these locations.');
  }

  const route = data.routes[0];
  // OSRM returns GeoJSON coordinates as [lon, lat], convert to Leaflet [lat, lon]
  const coordinates: [number, number][] = route.geometry.coordinates.map(
    (coord: [number, number]) => [coord[1], coord[0]]
  );

  const steps: RouteStep[] = [];
  if (route.legs && route.legs.length > 0) {
    for (const leg of route.legs) {
      if (leg.steps) {
        for (const s of leg.steps) {
          const instruction = formatStepInstruction(s);
          steps.push({
            instruction,
            distance: s.distance || 0,
            duration: s.duration || 0,
            name: s.name || 'Unnamed street',
            type: s.maneuver?.type,
            modifier: s.maneuver?.modifier,
          });
        }
      }
    }
  }

  return {
    coordinates,
    distance: route.distance, // meters
    duration: route.duration, // seconds
    steps,
    originName: origin.name || `${origin.lat.toFixed(4)}, ${origin.lng.toFixed(4)}`,
    destinationName: destination.name || `${destination.lat.toFixed(4)}, ${destination.lng.toFixed(4)}`,
    profile,
  };
}

function formatStepInstruction(step: any): string {
  const maneuver = step.maneuver;
  if (!maneuver) return `Continue onto ${step.name || 'road'}`;

  const type = maneuver.type;
  const modifier = maneuver.modifier;
  const street = step.name ? ` onto ${step.name}` : '';

  switch (type) {
    case 'depart':
      return `Head ${modifier || 'forward'}${street}`;
    case 'turn':
      return `Turn ${modifier || 'around'}${street}`;
    case 'new name':
      return `Continue${street}`;
    case 'continue':
      return `Continue ${modifier || 'straight'}${street}`;
    case 'merge':
      return `Merge ${modifier || ''}${street}`;
    case 'on ramp':
      return `Take ramp ${modifier || ''}${street}`;
    case 'off ramp':
      return `Take exit ${modifier || ''}${street}`;
    case 'fork':
      return `Keep ${modifier || 'left'}${street}`;
    case 'roundabout':
      return `At the roundabout, take exit ${maneuver.exit || 1}${street}`;
    case 'arrive':
      return 'Arrive at your destination';
    default:
      return `${type ? type.charAt(0).toUpperCase() + type.slice(1) : 'Proceed'} ${modifier || ''}${street}`.trim();
  }
}
