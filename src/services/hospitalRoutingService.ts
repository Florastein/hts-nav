import {
  HospitalBuilding,
  CampusWalkwayNode,
  HospitalCampusRoute,
} from '../types';
import {
  HOSPITAL_BUILDINGS,
  CAMPUS_WALKWAY_NODES,
  CAMPUS_WALKWAY_EDGES,
  BUILDING_NODE_MAP,
} from '../data/hospitalCampusData';
import { calculateDistance } from '../utils/geoUtils';

interface GraphNodeAdj {
  targetNodeId: string;
  distance: number;
  isCovered: boolean;
  isAccessible: boolean;
  instruction?: string;
}

// Build bidirectional graph adjacency list
const graph: Map<string, GraphNodeAdj[]> = new Map();
CAMPUS_WALKWAY_NODES.forEach((n) => graph.set(n.id, []));

CAMPUS_WALKWAY_EDGES.forEach((e) => {
  // Forward
  graph.get(e.from)?.push({
    targetNodeId: e.to,
    distance: e.distance,
    isCovered: e.isCovered,
    isAccessible: e.isAccessible,
    instruction: e.instruction,
  });

  // Reverse
  graph.get(e.to)?.push({
    targetNodeId: e.from,
    distance: e.distance,
    isCovered: e.isCovered,
    isAccessible: e.isAccessible,
    instruction: e.instruction ? `Return along path: ${e.instruction}` : undefined,
  });
});

const nodeMap = new Map<string, CampusWalkwayNode>();
CAMPUS_WALKWAY_NODES.forEach((n) => nodeMap.set(n.id, n));

const buildingMap = new Map<string, HospitalBuilding>();
HOSPITAL_BUILDINGS.forEach((b) => buildingMap.set(b.id, b));

/**
 * Compute optimal campus route between two hospital buildings using Dijkstra
 */
export function calculateCampusRoute(
  originBuildingId: string,
  destinationBuildingId: string,
  accessibleOnly: boolean = false
): HospitalCampusRoute | null {
  const originBuilding = buildingMap.get(originBuildingId);
  const destBuilding = buildingMap.get(destinationBuildingId);

  if (!originBuilding || !destBuilding) return null;

  if (originBuildingId === destinationBuildingId) {
    return {
      originBuilding,
      destinationBuilding: destBuilding,
      coordinates: [
        [originBuilding.lat, originBuilding.lng],
      ],
      totalDistanceMeters: 0,
      estimatedWalkingMinutes: 0,
      isWheelchairAccessible: true,
      isCoveredWalkway: true,
      steps: [
        {
          instruction: `You are already at ${originBuilding.name}`,
          distanceMeters: 0,
          isCovered: true,
          landmark: originBuilding.shortName,
        },
      ],
    };
  }

  const startNodeId = BUILDING_NODE_MAP[originBuildingId] || 'node-opd-front';
  const endNodeId = BUILDING_NODE_MAP[destinationBuildingId] || 'node-emergency-hub';

  // Dijkstra algorithm
  const distances = new Map<string, number>();
  const previous = new Map<string, { nodeId: string; edge: GraphNodeAdj } | null>();
  const unvisited = new Set<string>();

  CAMPUS_WALKWAY_NODES.forEach((node) => {
    distances.set(node.id, Infinity);
    previous.set(node.id, null);
    unvisited.add(node.id);
  });

  distances.set(startNodeId, 0);

  while (unvisited.size > 0) {
    // Find node with minimum distance
    let currentId: string | null = null;
    let minDistance = Infinity;

    unvisited.forEach((id) => {
      const d = distances.get(id) ?? Infinity;
      if (d < minDistance) {
        minDistance = d;
        currentId = id;
      }
    });

    if (!currentId || minDistance === Infinity || currentId === endNodeId) {
      break;
    }

    unvisited.delete(currentId);

    const neighbors = graph.get(currentId) || [];
    for (const edge of neighbors) {
      if (!unvisited.has(edge.targetNodeId)) continue;
      if (accessibleOnly && !edge.isAccessible) continue;

      const alt = minDistance + edge.distance;
      if (alt < (distances.get(edge.targetNodeId) ?? Infinity)) {
        distances.set(edge.targetNodeId, alt);
        previous.set(edge.targetNodeId, { nodeId: currentId, edge });
      }
    }
  }

  // Reconstruct path
  const pathNodeIds: string[] = [];
  let curr: string | null = endNodeId;

  while (curr) {
    pathNodeIds.unshift(curr);
    const prevItem = previous.get(curr);
    curr = prevItem ? prevItem.nodeId : null;
    if (curr === startNodeId) {
      pathNodeIds.unshift(startNodeId);
      break;
    }
  }

  if (pathNodeIds.length === 0 || pathNodeIds[0] !== startNodeId) {
    // Fallback direct line if disconnected
    const directDist = Math.round(calculateDistance(originBuilding.lat, originBuilding.lng, destBuilding.lat, destBuilding.lng));
    return {
      originBuilding,
      destinationBuilding: destBuilding,
      coordinates: [
        [originBuilding.lat, originBuilding.lng],
        [destBuilding.lat, destBuilding.lng],
      ],
      totalDistanceMeters: directDist,
      estimatedWalkingMinutes: Math.max(1, Math.round(directDist / 70)),
      isWheelchairAccessible: true,
      isCoveredWalkway: false,
      steps: [
        {
          instruction: `Walk from ${originBuilding.shortName} towards ${destBuilding.shortName}`,
          distanceMeters: directDist,
          isCovered: false,
          landmark: destBuilding.shortName,
        },
      ],
    };
  }

  // Coordinates array
  const coordinates: [number, number][] = [
    [originBuilding.lat, originBuilding.lng],
  ];

  let totalDistance = 0;
  let allCovered = true;
  let allAccessible = true;
  const steps: HospitalCampusRoute['steps'] = [];

  // Add first step leaving building
  steps.push({
    instruction: `Exit ${originBuilding.name} through main entrance`,
    distanceMeters: 10,
    isCovered: true,
    landmark: originBuilding.shortName,
  });

  for (let i = 0; i < pathNodeIds.length - 1; i++) {
    const fromId = pathNodeIds[i];
    const toId = pathNodeIds[i + 1];
    const fromNode = nodeMap.get(fromId)!;
    const toNode = nodeMap.get(toId)!;

    coordinates.push([fromNode.lat, fromNode.lng]);

    const edge = graph.get(fromId)?.find((e) => e.targetNodeId === toId);
    const dist = edge?.distance || Math.round(calculateDistance(fromNode.lat, fromNode.lng, toNode.lat, toNode.lng));
    totalDistance += dist;

    if (edge && !edge.isCovered) allCovered = false;
    if (edge && !edge.isAccessible) allAccessible = false;

    steps.push({
      instruction: edge?.instruction || `Continue towards ${toNode.name || 'walkway'}`,
      distanceMeters: dist,
      isCovered: edge?.isCovered ?? toNode.isCovered,
      landmark: toNode.name,
    });
  }

  // Add final destination node and entry step
  const lastNode = nodeMap.get(pathNodeIds[pathNodeIds.length - 1])!;
  coordinates.push([lastNode.lat, lastNode.lng]);
  coordinates.push([destBuilding.lat, destBuilding.lng]);

  steps.push({
    instruction: `Arrive at ${destBuilding.name}. Enter through ${destBuilding.entrances[0]?.name || 'main doors'}.`,
    distanceMeters: 10,
    isCovered: true,
    landmark: destBuilding.shortName,
  });

  totalDistance += 20; // building entry padding

  const estimatedMinutes = Math.max(1, Math.round(totalDistance / 65)); // ~65m per min average walking speed for patients

  return {
    originBuilding,
    destinationBuilding: destBuilding,
    coordinates,
    totalDistanceMeters: totalDistance,
    estimatedWalkingMinutes: estimatedMinutes,
    isWheelchairAccessible: allAccessible,
    isCoveredWalkway: allCovered,
    steps,
  };
}

/**
 * Find closest hospital building to given coordinates
 */
export function findClosestHospitalBuilding(lat: number, lng: number): { building: HospitalBuilding; distance: number } {
  let closest = HOSPITAL_BUILDINGS[0];
  let minDistance = Infinity;

  HOSPITAL_BUILDINGS.forEach((b) => {
    const d = calculateDistance(lat, lng, b.lat, b.lng);
    if (d < minDistance) {
      minDistance = d;
      closest = b;
    }
  });

  return { building: closest, distance: minDistance };
}

/**
 * Smart Search: Search by symptoms, clinic name, specialist, services, or room number
 */
export function searchHospitalServices(query: string): {
  building: HospitalBuilding;
  matchType: 'name' | 'symptom' | 'service' | 'room' | 'doctor';
  matchDetail: string;
}[] {
  if (!query || query.trim().length === 0) return [];

  const q = query.toLowerCase().trim();
  const results: {
    building: HospitalBuilding;
    matchType: 'name' | 'symptom' | 'service' | 'room' | 'doctor';
    matchDetail: string;
  }[] = [];

  HOSPITAL_BUILDINGS.forEach((b) => {
    // 1. Check Name / ShortName
    if (b.name.toLowerCase().includes(q) || b.shortName.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)) {
      results.push({ building: b, matchType: 'name', matchDetail: b.name });
      return;
    }

    // 2. Check Symptoms
    const matchedSymptom = b.commonSymptoms.find((s) => s.toLowerCase().includes(q) || q.includes(s.toLowerCase()));
    if (matchedSymptom) {
      results.push({ building: b, matchType: 'symptom', matchDetail: `Treats: "${matchedSymptom}"` });
      return;
    }

    // 3. Check Key Services
    const matchedService = b.keyServices.find((s) => s.toLowerCase().includes(q));
    if (matchedService) {
      results.push({ building: b, matchType: 'service', matchDetail: `Service: ${matchedService}` });
      return;
    }

    // 4. Check Rooms in floors
    for (const floor of b.floors) {
      const matchedRoom = floor.rooms.find((r) => r.toLowerCase().includes(q));
      if (matchedRoom) {
        results.push({ building: b, matchType: 'room', matchDetail: `${floor.floorName} - ${matchedRoom}` });
        return;
      }
    }

    // 5. Check Doctors/Specialists
    if (b.leadSpecialist && b.leadSpecialist.toLowerCase().includes(q)) {
      results.push({ building: b, matchType: 'doctor', matchDetail: b.leadSpecialist });
      return;
    }
  });

  return results;
}
