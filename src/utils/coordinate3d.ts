import * as THREE from 'three';
import { HOSPITAL_INFO } from '../data/hospitalCampusData';

// Conversion scale: 1 meter = 1 3D scene unit
const METERS_PER_LAT_DEGREE = 111000;
const METERS_PER_LNG_DEGREE = 110260; // Adjusted for ~6.6 degrees latitude

/**
 * Converts GPS (lat, lng) to Three.js (x, y, z) 3D coordinate space centered at the hospital.
 */
export function latLngToVector3(lat: number, lng: number, y: number = 0): THREE.Vector3 {
  const deltaLat = lat - HOSPITAL_INFO.centerLat;
  const deltaLng = lng - HOSPITAL_INFO.centerLng;

  // X goes East-West (lng), Z goes North-South (negative deltaLat so North is -Z)
  const x = deltaLng * METERS_PER_LNG_DEGREE;
  const z = -deltaLat * METERS_PER_LAT_DEGREE;

  return new THREE.Vector3(x, y, z);
}

/**
 * Converts Three.js (x, z) coordinate back to GPS (lat, lng)
 */
export function vector3ToLatLng(x: number, z: number): { lat: number; lng: number } {
  const deltaLat = -z / METERS_PER_LAT_DEGREE;
  const deltaLng = x / METERS_PER_LNG_DEGREE;

  return {
    lat: HOSPITAL_INFO.centerLat + deltaLat,
    lng: HOSPITAL_INFO.centerLng + deltaLng,
  };
}

/**
 * Convert 3D world position to 2D screen coordinates
 */
export function worldToScreenPosition(
  pos: THREE.Vector3,
  camera: THREE.Camera,
  containerWidth: number,
  containerHeight: number
): { x: number; y: number; isVisible: boolean } {
  const vector = pos.clone().project(camera);

  const isVisible = vector.z < 1 && vector.z > -1;
  const x = ((vector.x + 1) * containerWidth) / 2;
  const y = ((-vector.y + 1) * containerHeight) / 2;

  return { x, y, isVisible };
}
