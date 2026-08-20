export type MapLayerId =
  | 'satellite-hybrid'
  | 'satellite-imagery'
  | 'google-satellite'
  | 'google-streets'
  | 'osm-standard'
  | 'osm-hot'
  | 'opentopomap'
  | 'carto-light'
  | 'carto-dark'
  | 'cyclosm';

export interface MapLayerConfig {
  id: MapLayerId;
  name: string;
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string[];
  description: string;
  category: 'Satellite' | 'Standard' | 'Topographic' | 'Minimalist' | 'Cycling';
}

export interface GeocodeResult {
  place_id: number;
  osm_id: number;
  osm_type: string;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  type?: string;
  category?: string;
  importance?: number;
  address?: {
    road?: string;
    suburb?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    postcode?: string;
    amenity?: string;
    building?: string;
    [key: string]: string | undefined;
  };
}

export type BuildingCategory =
  | 'emergency'
  | 'opd'
  | 'pharmacy'
  | 'diagnostics'
  | 'laboratory'
  | 'inpatient'
  | 'surgery'
  | 'maternity'
  | 'clinic'
  | 'administration'
  | 'services'
  | 'entrance'
  | 'parking';

export interface FloorUnit {
  floorNumber: number; // 0 = Ground, 1 = 1st floor, etc.
  floorName: string;
  rooms: string[];
  services: string[];
  wheelchairAccessible: boolean;
  restroomsAvailable: boolean;
  elevatorAvailable: boolean;
}

export interface HospitalBuilding {
  id: string;
  code: string; // e.g. "BLK-A", "EMERG", "RAD-1"
  name: string;
  shortName: string;
  category: BuildingCategory;
  description: string;
  lat: number;
  lng: number;
  polygon: [number, number][]; // footprint polygon [lat, lng]
  color: string;
  icon: string;
  is24Hours: boolean;
  operatingHours: string;
  contactPhone: string;
  extension: string;
  leadSpecialist?: string;
  floors: FloorUnit[];
  entrances: {
    name: string;
    lat: number;
    lng: number;
    isWheelchairAccessible: boolean;
    isEmergencyOnly?: boolean;
  }[];
  commonSymptoms: string[]; // For smart search e.g. ["chest pain", "fever", "x-ray", "prescription"]
  keyServices: string[];
  patientTips: string[];
}

export interface CampusWalkwayNode {
  id: string;
  lat: number;
  lng: number;
  isCovered: boolean; // Covered walkway shield from rain/sun
  isRamp: boolean;
  isStairs: boolean;
  isDoorway?: boolean;
  buildingId?: string;
  name?: string;
}

export interface CampusWalkwayEdge {
  from: string;
  to: string;
  distance: number; // meters
  isCovered: boolean;
  isAccessible: boolean; // Wheelchair friendly (no stairs)
  instruction?: string;
}

export interface HospitalCampusRoute {
  originBuilding: HospitalBuilding;
  destinationBuilding: HospitalBuilding;
  coordinates: [number, number][];
  totalDistanceMeters: number;
  estimatedWalkingMinutes: number;
  isWheelchairAccessible: boolean;
  isCoveredWalkway: boolean;
  steps: {
    instruction: string;
    distanceMeters: number;
    isCovered: boolean;
    landmark?: string;
    warning?: string;
  }[];
}

// Safety-first routing: never return a straight-line fallback across a hospital
// campus. If the walkway network cannot produce a valid path, report it as
// unavailable so users are pointed to staff rather than through restricted areas.
export type RouteUnavailableReason =
  | 'no-path' // No connection exists on the walkway network at all
  | 'no-accessible-path' // Only non-step-free routes exist (filtered out)
  | 'no-node-mapping'; // Building has no entry in BUILDING_NODE_MAP

export interface RouteUnavailableResult {
  status: 'unavailable';
  reason: RouteUnavailableReason;
  originBuilding: HospitalBuilding;
  destinationBuilding: HospitalBuilding;
}

export type CampusRouteResult =
  | { status: 'available'; route: HospitalCampusRoute }
  | RouteUnavailableResult;

export interface CustomMarker {
  id: string;
  title: string;
  description?: string;
  lat: number;
  lng: number;
  category: 'pin' | 'favorite' | 'camera' | 'restaurant' | 'hotel' | 'cafe' | 'park' | 'transit' | 'warning';
  color: string;
  createdAt: number;
}

export type RoutingProfile = 'driving' | 'cycling' | 'walking';

export interface RouteStep {
  instruction: string;
  distance: number; // in meters
  duration: number; // in seconds
  name: string;
  type?: string;
  modifier?: string;
}

export interface RouteData {
  coordinates: [number, number][]; // [lat, lng]
  distance: number; // total meters
  duration: number; // total seconds
  steps: RouteStep[];
  originName: string;
  destinationName: string;
  profile: RoutingProfile;
}

export interface MeasurePoint {
  lat: number;
  lng: number;
}

export interface POICategory {
  id: string;
  name: string;
  icon: string;
  osmTag: string; // e.g. amenity=restaurant
  color: string;
}

export interface POIItem {
  id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  distance?: number; // distance in meters from center
  address?: string;
  tags?: Record<string, string>;
}

export type AtmosphereLightingMode = 'day' | 'sunset' | 'night' | 'blueprint';
export type CameraViewAngle = 'perspective' | 'isometric' | 'topdown' | 'ground' | 'drone';

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
  timestamp: number;
}


