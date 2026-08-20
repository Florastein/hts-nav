import {
  HospitalBuilding,
  CampusWalkwayNode,
  HospitalCampusRoute,
  CampusRouteResult,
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

// ---------------------------------------------------------------------------
// Lightweight binary min-heap priority queue for Dijkstra.
// This gives O((V + E) log V) complexity vs the previous O(V²) linear scan.
// ---------------------------------------------------------------------------
class MinHeap {
  private data: { id: string; dist: number }[] = [];

  get size() {
    return this.data.length;
  }

  push(item: { id: string; dist: number }) {
    this.data.push(item);
    this._bubbleUp(this.data.length - 1);
  }

  pop(): { id: string; dist: number } | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      this._siftDown(0);
    }
    return top;
  }

  private _bubbleUp(i: number) {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.data[parent].dist <= this.data[i].dist) break;
      [this.data[parent], this.data[i]] = [this.data[i], this.data[parent]];
      i = parent;
    }
  }

  private _siftDown(i: number) {
    const n = this.data.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && this.data[l].dist < this.data[smallest].dist) smallest = l;
      if (r < n && this.data[r].dist < this.data[smallest].dist) smallest = r;
      if (smallest === i) break;
      [this.data[smallest], this.data[i]] = [this.data[i], this.data[smallest]];
      i = smallest;
    }
  }
}

/**
 * Compute optimal campus route between two hospital buildings using Dijkstra
 * with a binary min-heap priority queue (O((V+E) log V)).
 *
 * Safety-first: if no valid path exists on the walkway network, this returns a
 * "unavailable" result instead of falling back to a straight-line shortcut,
 * which could route people through restricted or inaccessible areas.
 */
export function calculateCampusRoute(
  originBuildingId: string,
  destinationBuildingId: string,
  accessibleOnly: boolean = false
): CampusRouteResult | null {
  const originBuilding = buildingMap.get(originBuildingId);
  const destBuilding = buildingMap.get(destinationBuildingId);

  if (!originBuilding || !destBuilding) return null;

  if (originBuildingId === destinationBuildingId) {
    return {
      status: 'available',
      route: {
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
      },
    };
  }

  // Explicitly guard missing node mappings rather than silently using a wrong node.
  const startNodeId = BUILDING_NODE_MAP[originBuildingId];
  const endNodeId = BUILDING_NODE_MAP[destinationBuildingId];

  if (!startNodeId) {
    return {
      status: 'unavailable',
      reason: 'no-node-mapping',
      originBuilding,
      destinationBuilding: destBuilding,
    };
  }
  if (!endNodeId) {
    return {
      status: 'unavailable',
      reason: 'no-node-mapping',
      originBuilding,
      destinationBuilding: destBuilding,
    };
  }

  // --- Dijkstra with binary min-heap ---
  const distances = new Map<string, number>();
  const previous = new Map<string, { nodeId: string; edge: GraphNodeAdj } | null>();
  const visited = new Set<string>();

  CAMPUS_WALKWAY_NODES.forEach((node) => {
    distances.set(node.id, Infinity);
    previous.set(node.id, null);
  });

  distances.set(startNodeId, 0);

  const pq = new MinHeap();
  pq.push({ id: startNodeId, dist: 0 });

  while (pq.size > 0) {
    const current = pq.pop()!;
    const { id: currentId, dist: currentDist } = current;

    if (visited.has(currentId)) continue;
    visited.add(currentId);

    if (currentId === endNodeId) break;

    const neighbors = graph.get(currentId) || [];
    for (const edge of neighbors) {
      if (visited.has(edge.targetNodeId)) continue;
      if (accessibleOnly && !edge.isAccessible) continue;

      const alt = currentDist + edge.distance;
      if (alt < (distances.get(edge.targetNodeId) ?? Infinity)) {
        distances.set(edge.targetNodeId, alt);
        previous.set(edge.targetNodeId, { nodeId: currentId, edge });
        pq.push({ id: edge.targetNodeId, dist: alt });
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
    // Safety-first: no valid path on the walkway network. Never fall back to a
    // straight-line shortcut, which could cross restricted or inaccessible areas.
    if (accessibleOnly) {
      // A step-free route was requested but blocked. Check whether any
      // (non-step-free) path exists so we can give a precise reason to staff.
      const unrestricted = calculateCampusRoute(originBuildingId, destinationBuildingId, false);
      if (unrestricted?.status === 'available') {
        return {
          status: 'unavailable',
          reason: 'no-accessible-path',
          originBuilding,
          destinationBuilding: destBuilding,
        };
      }
    }

    return {
      status: 'unavailable',
      reason: 'no-path',
      originBuilding,
      destinationBuilding: destBuilding,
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
    status: 'available',
    route: {
      originBuilding,
      destinationBuilding: destBuilding,
      coordinates,
      totalDistanceMeters: totalDistance,
      estimatedWalkingMinutes: estimatedMinutes,
      isWheelchairAccessible: allAccessible,
      isCoveredWalkway: allCovered,
      steps,
    },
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
