import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapLayerId,
  HospitalBuilding,
  HospitalCampusRoute,
  CustomMarker,
} from '../types';
import { MAP_LAYERS } from '../services/layersConfig';
import {
  HOSPITAL_BUILDINGS,
  CAMPUS_WALKWAY_NODES,
  CAMPUS_WALKWAY_EDGES,
} from '../data/hospitalCampusData';
import {
  createHospitalBuildingIcon,
  createRoutePinIcon,
  createCustomMarkerIcon,
} from '../utils/geoUtils';

interface HospitalMapContainerProps {
  currentLayerId: MapLayerId;
  buildings: HospitalBuilding[];
  selectedBuilding: HospitalBuilding | null;
  onSelectBuilding: (building: HospitalBuilding | null) => void;
  campusRoute: HospitalCampusRoute | null;
  userLocation: { lat: number; lng: number; accuracy: number } | null;
  customMarkers: CustomMarker[];
  onMapClick: (lat: number, lng: number) => void;
  focusTarget: { lat: number; lng: number; zoom?: number; key: number } | null;
  showWalkways: boolean;
  showBuildingLabels: boolean;
  showStreetViewNodes?: boolean;
  onOpenStreetView?: (nodeId: string) => void;
}

export const HospitalMapContainer: React.FC<HospitalMapContainerProps> = ({
  currentLayerId,
  buildings,
  selectedBuilding,
  onSelectBuilding,
  campusRoute,
  userLocation,
  customMarkers,
  onMapClick,
  focusTarget,
  showWalkways,
  showBuildingLabels,
  showStreetViewNodes = true,
  onOpenStreetView,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Dedicated Leaflet layer groups
  const buildingsFootprintLayerRef = useRef<L.LayerGroup | null>(null);
  const buildingsMarkerLayerRef = useRef<L.LayerGroup | null>(null);
  const walkwaysLayerRef = useRef<L.LayerGroup | null>(null);
  const streetViewNodesLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const userLocationLayerRef = useRef<L.LayerGroup | null>(null);
  const customMarkersLayerRef = useRef<L.LayerGroup | null>(null);

  // 1. Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialMap = L.map(mapContainerRef.current, {
      center: [6.602224, 0.484823],
      zoom: 18,
      minZoom: 15,
      maxZoom: 20,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(initialMap);
    L.control.scale({ imperial: false, metric: true, position: 'bottomleft' }).addTo(initialMap);

    // Initialize layer groups
    walkwaysLayerRef.current = L.layerGroup().addTo(initialMap);
    streetViewNodesLayerRef.current = L.layerGroup().addTo(initialMap);
    buildingsFootprintLayerRef.current = L.layerGroup().addTo(initialMap);
    buildingsMarkerLayerRef.current = L.layerGroup().addTo(initialMap);
    routeLayerRef.current = L.layerGroup().addTo(initialMap);
    customMarkersLayerRef.current = L.layerGroup().addTo(initialMap);
    userLocationLayerRef.current = L.layerGroup().addTo(initialMap);

    initialMap.on('click', (e: L.LeafletMouseEvent) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    });

    mapInstanceRef.current = initialMap;

    return () => {
      initialMap.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Tile Layer handling
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const layerConfig = MAP_LAYERS.find((l) => l.id === currentLayerId) || MAP_LAYERS[0];

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    tileLayerRef.current = L.tileLayer(layerConfig.url, {
      attribution: layerConfig.attribution,
      maxZoom: layerConfig.maxZoom,
      subdomains: layerConfig.subdomains || ['a', 'b', 'c'],
    }).addTo(map);
  }, [currentLayerId]);

  // 3. Render Walkways Network
  useEffect(() => {
    const layer = walkwaysLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    if (!showWalkways) return;

    const nodeMap = new Map(CAMPUS_WALKWAY_NODES.map((n) => [n.id, n]));

    CAMPUS_WALKWAY_EDGES.forEach((edge) => {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (!fromNode || !toNode) return;

      const isCovered = edge.isCovered;
      const polyline = L.polyline(
        [
          [fromNode.lat, fromNode.lng],
          [toNode.lat, toNode.lng],
        ],
        {
          color: isCovered ? '#059669' : '#94A3B8',
          weight: isCovered ? 4 : 3,
          dashArray: isCovered ? undefined : '5, 6',
          opacity: isCovered ? 0.75 : 0.6,
        }
      );

      polyline.bindTooltip(
        `<div class="text-[11px] font-semibold">${isCovered ? '☂️ Covered Walkway' : '🚶 Paved Pathway'}</div>`,
        { sticky: true }
      );

      polyline.addTo(layer);
    });
  }, [showWalkways]);

  // 3b. Render Street View / Ground 360° Viewpoints on Walkway Nodes
  useEffect(() => {
    const layer = streetViewNodesLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    if (!showStreetViewNodes) return;

    CAMPUS_WALKWAY_NODES.forEach((node) => {
      const svIcon = L.divIcon({
        html: `
          <div class="group relative flex items-center justify-center cursor-pointer transition-transform hover:scale-125">
            <div class="w-6 h-6 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg ring-2 ring-white border border-amber-600">
              <span class="text-[11px]">🚶</span>
            </div>
          </div>
        `,
        className: 'streetview-node-icon',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([node.lat, node.lng], {
        icon: svIcon,
        zIndexOffset: 300,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (onOpenStreetView) {
          onOpenStreetView(node.id);
        }
      });

      marker.bindTooltip(
        `
        <div class="p-1 text-xs">
          <div class="font-bold text-amber-900 flex items-center gap-1">
            <span>🚶 360° Street View</span>
          </div>
          <div class="text-[11px] text-slate-700 font-semibold">${node.name || 'Campus Walkway Point'}</div>
          <div class="text-[10px] text-blue-600 mt-0.5">Click to view ground panorama</div>
        </div>
        `,
        { sticky: true }
      );

      marker.addTo(layer);
    });
  }, [showStreetViewNodes, onOpenStreetView]);

  // 4. Render Building Polygons & Building Badges
  useEffect(() => {
    const fpLayer = buildingsFootprintLayerRef.current;
    const mkLayer = buildingsMarkerLayerRef.current;
    if (!fpLayer || !mkLayer) return;

    fpLayer.clearLayers();
    mkLayer.clearLayers();

    buildings.forEach((b) => {
      const isSelected = selectedBuilding?.id === b.id;
      const isEmergency = b.category === 'emergency';

      // 4a. Building Footprint Polygon
      const polygon = L.polygon(b.polygon, {
        color: isSelected ? '#F59E0B' : b.color,
        weight: isSelected ? 3.5 : 2,
        fillColor: b.color,
        fillOpacity: isSelected ? 0.55 : 0.35,
        className: 'hospital-building-polygon transition-all cursor-pointer',
      });

      polygon.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectBuilding(b);
      });

      polygon.bindTooltip(
        `
        <div class="p-1 max-w-[200px]">
          <div class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${b.color}"></span>
            ${b.shortName}
          </div>
          <div class="text-[10px] text-slate-500 mt-0.5">${b.code} • ${b.is24Hours ? '24/7' : b.operatingHours.split('(')[0]}</div>
          <div class="text-[9px] text-blue-600 font-semibold mt-1">Click to view departments & floors</div>
        </div>
        `,
        { sticky: true, opacity: 0.95 }
      );

      polygon.addTo(fpLayer);

      // 4b. Building Center Marker Pin / Label
      if (showBuildingLabels || isSelected || isEmergency) {
        const icon = createHospitalBuildingIcon(b.color, b.shortName, isSelected, isEmergency);
        const marker = L.marker([b.lat, b.lng], { icon, zIndexOffset: isSelected ? 1000 : 100 });

        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectBuilding(b);
        });

        marker.addTo(mkLayer);
      }
    });
  }, [buildings, selectedBuilding, showBuildingLabels]);

  // 5. Render Active Campus Route
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    if (!campusRoute) return;

    // Route Outer Glow / Shadow
    const shadowPolyline = L.polyline(campusRoute.coordinates, {
      color: '#1E40AF',
      weight: 9,
      opacity: 0.3,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    // Active Route Polyline
    const mainPolyline = L.polyline(campusRoute.coordinates, {
      color: '#3B82F6',
      weight: 5,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: '8, 8',
    }).addTo(layer);

    // Start Pin (A)
    const startCoord = campusRoute.coordinates[0];
    const startMarker = L.marker(startCoord, {
      icon: createRoutePinIcon('start'),
      zIndexOffset: 1000,
    }).addTo(layer);
    startMarker.bindPopup(`
      <div class="p-2 text-xs">
        <strong class="text-emerald-700">Start (A):</strong>
        <div class="font-bold text-slate-800">${campusRoute.originBuilding.name}</div>
      </div>
    `);

    // End Pin (B)
    const endCoord = campusRoute.coordinates[campusRoute.coordinates.length - 1];
    const endMarker = L.marker(endCoord, {
      icon: createRoutePinIcon('end'),
      zIndexOffset: 1000,
    }).addTo(layer);
    endMarker.bindPopup(`
      <div class="p-2 text-xs">
        <strong class="text-red-700">Destination (B):</strong>
        <div class="font-bold text-slate-800">${campusRoute.destinationBuilding.name}</div>
        <div class="text-[11px] text-slate-500 mt-1">${campusRoute.totalDistanceMeters}m (~${campusRoute.estimatedWalkingMinutes} min walk)</div>
      </div>
    `);

    // Zoom map smoothly to encompass the full route
    const bounds = L.latLngBounds(campusRoute.coordinates);
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 19, animate: true });
  }, [campusRoute]);

  // 6. Render Custom User Markers
  useEffect(() => {
    const layer = customMarkersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    customMarkers.forEach((m) => {
      const icon = createCustomMarkerIcon(m.color, m.category, false);
      const marker = L.marker([m.lat, m.lng], { icon });
      marker.bindPopup(`
        <div class="p-2 text-xs">
          <strong>${m.title}</strong>
          ${m.description ? `<p class="text-slate-600 mt-1">${m.description}</p>` : ''}
        </div>
      `);
      marker.addTo(layer);
    });
  }, [customMarkers]);

  // 8. User Geolocation rendering
  useEffect(() => {
    const layer = userLocationLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map || !userLocation) return;

    layer.clearLayers();

    const circle = L.circle([userLocation.lat, userLocation.lng], {
      radius: userLocation.accuracy,
      color: '#2563EB',
      fillColor: '#60A5FA',
      fillOpacity: 0.2,
      weight: 1.5,
    }).addTo(layer);

    const userMarker = L.circleMarker([userLocation.lat, userLocation.lng], {
      radius: 9,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#2563EB',
      fillOpacity: 1,
    }).addTo(layer);

    userMarker.bindPopup('<div class="p-2 text-xs font-bold text-slate-800">📍 You are here</div>');
  }, [userLocation]);

  // 9. Focus Trigger
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focusTarget) return;

    map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom || 18, {
      animate: true,
      duration: 1.0,
    });
  }, [focusTarget]);

  return (
    <div className="relative w-full h-full">
      <div id="hospital-leaflet-map" ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};
