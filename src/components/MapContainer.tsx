import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  MapLayerId,
  CustomMarker,
  RouteData,
  MeasurePoint,
  POIItem,
  GeocodeResult,
} from '../types';
import { MAP_LAYERS } from '../services/layersConfig';
import {
  createCustomMarkerIcon,
  createRoutePinIcon,
  formatDistance,
} from '../utils/geoUtils';

interface MapContainerProps {
  currentLayerId: MapLayerId;
  markers: CustomMarker[];
  selectedMarker: CustomMarker | null;
  onSelectMarker: (marker: CustomMarker | null) => void;
  routeData: RouteData | null;
  measurePoints: MeasurePoint[];
  isMeasuring: boolean;
  onAddMeasurePoint: (point: MeasurePoint) => void;
  isDroppingPin: boolean;
  onDropPinAt: (lat: number, lng: number) => void;
  pickingRouteType: 'origin' | 'destination' | null;
  onPickRouteCoord: (lat: number, lng: number) => void;
  onMapClick: (lat: number, lng: number) => void;
  onCursorMove: (coords: { lat: number; lng: number } | null) => void;
  onCenterChange: (center: { lat: number; lng: number }, zoom: number) => void;
  pois: POIItem[];
  selectedPoi: POIItem | null;
  userLocation: { lat: number; lng: number; accuracy: number } | null;
  focusLocationTrigger?: { lat: number; lng: number; zoom?: number; key: number } | null;
}

export const MapContainer: React.FC<MapContainerProps> = ({
  currentLayerId,
  markers,
  selectedMarker,
  onSelectMarker,
  routeData,
  measurePoints,
  isMeasuring,
  onAddMeasurePoint,
  isDroppingPin,
  onDropPinAt,
  pickingRouteType,
  onPickRouteCoord,
  onMapClick,
  onCursorMove,
  onCenterChange,
  pois,
  selectedPoi,
  userLocation,
  focusLocationTrigger,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  
  // Layer groups for dynamic elements
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);
  const poisLayerRef = useRef<L.LayerGroup | null>(null);
  const userLocationLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Map focused on 6.602224, 0.484823
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialMap = L.map(mapContainerRef.current, {
      center: [6.602224, 0.484823],
      zoom: 16,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(initialMap);
    L.control.scale({ imperial: true, metric: true, position: 'bottomleft' }).addTo(initialMap);

    // Create Layer Groups
    markersLayerRef.current = L.layerGroup().addTo(initialMap);
    routeLayerRef.current = L.layerGroup().addTo(initialMap);
    measureLayerRef.current = L.layerGroup().addTo(initialMap);
    poisLayerRef.current = L.layerGroup().addTo(initialMap);
    userLocationLayerRef.current = L.layerGroup().addTo(initialMap);

    // Center change events
    initialMap.on('moveend', () => {
      const center = initialMap.getCenter();
      onCenterChange({ lat: center.lat, lng: center.lng }, initialMap.getZoom());
    });

    // Mouse move for coordinates
    initialMap.on('mousemove', (e: L.LeafletMouseEvent) => {
      onCursorMove({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    initialMap.on('mouseout', () => {
      onCursorMove(null);
    });

    mapInstanceRef.current = initialMap;

    return () => {
      initialMap.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Tile Layer when layer changes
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

  // Handle Map Clicks according to active modes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;

      if (isDroppingPin) {
        onDropPinAt(lat, lng);
      } else if (isMeasuring) {
        onAddMeasurePoint({ lat, lng });
      } else if (pickingRouteType) {
        onPickRouteCoord(lat, lng);
      } else {
        onMapClick(lat, lng);
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [isDroppingPin, isMeasuring, pickingRouteType, onDropPinAt, onAddMeasurePoint, onPickRouteCoord, onMapClick]);

  // Cursor style indicator
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (isDroppingPin || pickingRouteType) {
      container.style.cursor = 'crosshair';
    } else if (isMeasuring) {
      container.style.cursor = 'cell';
    } else {
      container.style.cursor = '';
    }
  }, [isDroppingPin, isMeasuring, pickingRouteType]);

  // Render Custom Markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    markers.forEach((m) => {
      const isSelected = selectedMarker?.id === m.id;
      const icon = createCustomMarkerIcon(m.color, m.category, isSelected);

      const marker = L.marker([m.lat, m.lng], { icon });

      const popupContent = document.createElement('div');
      popupContent.className = 'p-3 max-w-xs';
      popupContent.innerHTML = `
        <div class="flex items-center gap-2 mb-1">
          <span class="w-3 h-3 rounded-full" style="background-color: ${m.color}"></span>
          <strong class="text-sm font-bold text-slate-800">${m.title}</strong>
        </div>
        ${m.description ? `<p class="text-xs text-slate-600 mb-2 leading-relaxed">${m.description}</p>` : ''}
        <div class="text-[10px] text-slate-400 font-mono">${m.lat.toFixed(5)}, ${m.lng.toFixed(5)}</div>
      `;

      marker.bindPopup(popupContent);
      marker.on('click', () => {
        onSelectMarker(m);
      });

      marker.addTo(layer);
    });
  }, [markers, selectedMarker, onSelectMarker]);

  // Render Route Polyline & Pins
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    if (!routeData || routeData.coordinates.length === 0) return;

    // Polyline
    const polyline = L.polyline(routeData.coordinates, {
      color: '#2563EB',
      weight: 6,
      opacity: 0.85,
      lineCap: 'round',
      lineJoin: 'round',
    });

    polyline.addTo(layer);

    // Start Pin (A)
    const startCoord = routeData.coordinates[0];
    const startMarker = L.marker(startCoord, {
      icon: createRoutePinIcon('start'),
    }).bindPopup(`<div class="p-2 text-xs font-bold text-slate-800">Start: ${routeData.originName}</div>`);
    startMarker.addTo(layer);

    // End Pin (B)
    const endCoord = routeData.coordinates[routeData.coordinates.length - 1];
    const endMarker = L.marker(endCoord, {
      icon: createRoutePinIcon('end'),
    }).bindPopup(`<div class="p-2 text-xs font-bold text-slate-800">Destination: ${routeData.destinationName}</div>`);
    endMarker.addTo(layer);

    // Fit map bounds to show whole route
    map.fitBounds(polyline.getBounds(), { padding: [60, 60], maxZoom: 16 });
  }, [routeData]);

  // Render Measurement Tool Polyline & Points
  useEffect(() => {
    const layer = measureLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    if (measurePoints.length === 0) return;

    const latLngs = measurePoints.map((p) => [p.lat, p.lng] as [number, number]);

    // Line
    if (measurePoints.length > 1) {
      const line = L.polyline(latLngs, {
        color: '#F59E0B',
        weight: 4,
        dashArray: '6, 8',
      });
      line.addTo(layer);
    }

    // Measure Markers at each node
    measurePoints.forEach((point, index) => {
      const marker = L.circleMarker([point.lat, point.lng], {
        radius: 6,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#F59E0B',
        fillOpacity: 1,
      });

      marker.bindTooltip(`Point ${index + 1}`, { permanent: false, direction: 'top' });
      marker.addTo(layer);
    });
  }, [measurePoints]);

  // Render POIs
  useEffect(() => {
    const layer = poisLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    pois.forEach((poi) => {
      const isSelected = selectedPoi?.id === poi.id;
      const marker = L.circleMarker([poi.lat, poi.lng], {
        radius: isSelected ? 8 : 6,
        color: isSelected ? '#1E1B4B' : '#FFFFFF',
        weight: 2,
        fillColor: '#9333EA',
        fillOpacity: 0.9,
      });

      marker.bindPopup(`
        <div class="p-2 text-xs">
          <strong class="text-slate-900 block font-bold">${poi.name}</strong>
          ${poi.address ? `<span class="text-slate-500 text-[11px] block mt-0.5">${poi.address}</span>` : ''}
          ${poi.distance ? `<span class="text-purple-600 text-[10px] font-semibold block mt-1">${formatDistance(poi.distance)} away</span>` : ''}
        </div>
      `);

      marker.addTo(layer);
    });
  }, [pois, selectedPoi]);

  // Render User Location
  useEffect(() => {
    const layer = userLocationLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    if (!userLocation) return;

    // Accuracy Circle
    const circle = L.circle([userLocation.lat, userLocation.lng], {
      radius: userLocation.accuracy,
      color: '#3B82F6',
      fillColor: '#93C5FD',
      fillOpacity: 0.2,
      weight: 1,
    });
    circle.addTo(layer);

    // Current location pulsating pulse dot
    const userMarker = L.circleMarker([userLocation.lat, userLocation.lng], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#2563EB',
      fillOpacity: 1,
    });
    userMarker.bindPopup('<div class="p-2 text-xs font-bold text-slate-800">Your Current Location</div>');
    userMarker.addTo(layer);

    map.flyTo([userLocation.lat, userLocation.lng], 15, { animate: true, duration: 1.2 });
  }, [userLocation]);

  // Handle programmatic focus/fly-to trigger
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focusLocationTrigger) return;

    map.flyTo(
      [focusLocationTrigger.lat, focusLocationTrigger.lng],
      focusLocationTrigger.zoom || 16,
      { animate: true, duration: 1.0 }
    );
  }, [focusLocationTrigger]);

  return (
    <div className="relative w-full h-full">
      <div id="osm-leaflet-map" ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};
