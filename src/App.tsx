import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Navigation,
  MapPin,
  Building,
  Layers,
  Activity,
  Footprints,
  BookOpen,
  Box,
} from 'lucide-react';
import {
  HospitalBuilding,
  HospitalCampusRoute,
  BuildingCategory,
  AtmosphereLightingMode,
  CameraViewAngle,
  CampusRouteResult,
  RouteUnavailableResult,
  MapLayerId,
  UserLocation,
} from './types';
import { HOSPITAL_INFO, HOSPITAL_BUILDINGS, BUILDING_NODE_MAP } from './data/hospitalCampusData';
import { calculateCampusRoute, findClosestHospitalBuilding } from './services/hospitalRoutingService';
import { Hospital3DScene } from './components/Hospital3DScene';
import { Hospital3DControls } from './components/Hospital3DControls';
import { HospitalMapContainer } from './components/HospitalMapContainer';
import { HospitalMapFloatingControls } from './components/HospitalMapFloatingControls';
import { LayerSwitcher } from './components/LayerSwitcher';
import { HospitalHeader } from './components/HospitalHeader';
import { HospitalSidebar } from './components/HospitalSidebar';
import { HospitalBottomBar } from './components/HospitalBottomBar';
import { HospitalBuildingDirectoryModal } from './components/HospitalBuildingDirectoryModal';
import { HospitalEmergencySOSModal } from './components/HospitalEmergencySOSModal';
import { HospitalPrintPassModal } from './components/HospitalPrintPassModal';
import { HospitalStreetViewModal } from './components/HospitalStreetViewModal';

export default function App() {
  // 3D Scene Controls & Overlays
  const [lightingMode, setLightingMode] = useState<AtmosphereLightingMode>('day');
  const [cameraView, setCameraView] = useState<CameraViewAngle>('perspective');
  const [showWalkways, setShowWalkways] = useState(true);
  const [showBuildingLabels, setShowBuildingLabels] = useState(true);
  const [showTrees, setShowTrees] = useState(true);
  const [floorExplodeLevel, setFloorExplodeLevel] = useState(0);

  // Sidebar Drawer state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeSidebarTab, setActiveSidebarTab] = useState<'directions' | 'directory'>('directions');

  // Street View State
  const [isStreetViewOpen, setIsStreetViewOpen] = useState(false);
  const [streetViewNodeId, setStreetViewNodeId] = useState<string>('node-opd-front');

  // View Mode: 3D interactive scene or 2D Leaflet campus map
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('2d');

  // 2D Map tile layer + layer switcher state
  const [currentLayerId, setCurrentLayerId] = useState<MapLayerId>('osm-standard');
  const [isLayerSwitcherOpen, setIsLayerSwitcherOpen] = useState(false);

  // 2D Map Geolocation
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const gpsWatchIdRef = useRef<number | null>(null);

  // Focus trigger for 3D Camera Target
  const [focusTrigger, setFocusTrigger] = useState<{ lat: number; lng: number; zoom?: number; key: number } | null>({
    lat: HOSPITAL_INFO.centerLat,
    lng: HOSPITAL_INFO.centerLng,
    zoom: HOSPITAL_INFO.zoomLevel,
    key: Date.now(),
  });

  // Selected Category filter
  const [selectedCategory, setSelectedCategory] = useState<BuildingCategory | 'all'>('all');

  // Filtered buildings list
  const filteredBuildings = useMemo(() => {
    if (selectedCategory === 'all') return HOSPITAL_BUILDINGS;
    return HOSPITAL_BUILDINGS.filter((b) => b.category === selectedCategory);
  }, [selectedCategory]);

  // Selected Building Modal / Inspector
  const [selectedBuilding, setSelectedBuilding] = useState<HospitalBuilding | null>(null);

  // Campus Wayfinding State
  const [originBuilding, setOriginBuilding] = useState<HospitalBuilding | null>(
    HOSPITAL_BUILDINGS.find((b) => b.id === 'b-main-gate') || HOSPITAL_BUILDINGS[0]
  );
  const [destinationBuilding, setDestinationBuilding] = useState<HospitalBuilding | null>(
    HOSPITAL_BUILDINGS.find((b) => b.id === 'b-opd') || HOSPITAL_BUILDINGS[1]
  );
  const [isAccessibleOnly, setIsAccessibleOnly] = useState(false);

  // Active Modals
  const [isEmergencySOSOpen, setIsEmergencySOSOpen] = useState(false);
  const [isPrintPassOpen, setIsPrintPassOpen] = useState(false);

  // Calculate Campus Route
  const campusRouteResult: CampusRouteResult | null = useMemo(() => {
    if (!originBuilding || !destinationBuilding) return null;
    return calculateCampusRoute(originBuilding.id, destinationBuilding.id, isAccessibleOnly);
  }, [originBuilding, destinationBuilding, isAccessibleOnly]);

  const campusRoute: HospitalCampusRoute | null =
    campusRouteResult?.status === 'available' ? campusRouteResult.route : null;

  const routeUnavailable: RouteUnavailableResult | null =
    campusRouteResult?.status === 'unavailable' ? campusRouteResult : null;

  // Handle URL Query Params for deep-linked shared route
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromId = params.get('from');
    const toId = params.get('to');

    if (fromId) {
      const bFrom = HOSPITAL_BUILDINGS.find((b) => b.id === fromId);
      if (bFrom) setOriginBuilding(bFrom);
    }
    if (toId) {
      const bTo = HOSPITAL_BUILDINGS.find((b) => b.id === toId);
      if (bTo) setDestinationBuilding(bTo);
    }
  }, []);

  // Handle Center Reset
  const handleResetCenter = useCallback(() => {
    setCameraView('perspective');
    setFocusTrigger({
      lat: HOSPITAL_INFO.centerLat,
      lng: HOSPITAL_INFO.centerLng,
      zoom: HOSPITAL_INFO.zoomLevel,
      key: Date.now(),
    });
  }, []);

  // Shared building selection (3D scene + 2D map)
  const handleSelectBuilding = useCallback((building: HospitalBuilding | null) => {
    setSelectedBuilding(building);
    if (building) {
      setFocusTrigger({ lat: building.lat, lng: building.lng, zoom: 19, key: Date.now() });
    }
  }, []);

  // Handle 2D Map Click (deselect building)
  const handleMapClick = useCallback(() => {
    setSelectedBuilding(null);
  }, []);

  // Handle Locate Me — continuous GPS tracking via watchPosition
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) return;
    setIsLocating(true);

    // Clear any existing watch
    if (gpsWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }

    const onSuccess = (pos: GeolocationPosition) => {
      const loc: UserLocation = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        heading: pos.coords.heading,
        timestamp: pos.timestamp,
      };
      setUserLocation(loc);
      setFocusTrigger({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        zoom: 18,
        key: Date.now(),
      });
      setIsLocating(false);
    };

    const onError = () => {
      setIsLocating(false);
    };

    // Start continuous tracking
    gpsWatchIdRef.current = navigator.geolocation.watchPosition(
      onSuccess,
      onError,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    // Also fire an immediate read for instant feedback
    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000,
    });
  }, []);

  // Stop GPS tracking on unmount
  useEffect(() => {
    return () => {
      if (gpsWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }
    };
  }, []);

  // Handle Emergency SOS Trigger
  const handleOpenEmergencySOS = () => {
    const emergencyBldg = HOSPITAL_BUILDINGS.find((b) => b.category === 'emergency') || HOSPITAL_BUILDINGS[0];
    setDestinationBuilding(emergencyBldg);
    setIsEmergencySOSOpen(true);
  };

  // Handle Navigate to Building
  const handleNavigateToBuilding = (building: HospitalBuilding) => {
    setDestinationBuilding(building);
    setIsSidebarOpen(true);
    setActiveSidebarTab('directions');
    setSelectedBuilding(null);
    setFocusTrigger({ lat: building.lat, lng: building.lng, zoom: 18, key: Date.now() });
  };

  // Handle Navigate from Building
  const handleNavigateFromBuilding = (building: HospitalBuilding) => {
    setOriginBuilding(building);
    setIsSidebarOpen(true);
    setActiveSidebarTab('directions');
    setSelectedBuilding(null);
  };

  // Emergency building reference
  const emergencyBuilding = HOSPITAL_BUILDINGS.find((b) => b.category === 'emergency') || HOSPITAL_BUILDINGS[0];

  const handleOpenStreetView = useCallback((nodeId?: string) => {
    if (nodeId) {
      setStreetViewNodeId(nodeId);
    }
    setIsStreetViewOpen(true);
  }, []);

  return (
    <div id="hospital-app-root" className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* 1. Full-Screen Campus View (3D Interactive Scene or 2D Leaflet Map) */}
      {viewMode === '3d' ? (
        <Hospital3DScene
          buildings={filteredBuildings}
          selectedBuilding={selectedBuilding}
          onSelectBuilding={handleSelectBuilding}
          campusRoute={campusRoute}
          lightingMode={lightingMode}
          cameraView={cameraView}
          showWalkways={showWalkways}
          showBuildingLabels={showBuildingLabels}
          showTrees={showTrees}
          floorExplodeLevel={floorExplodeLevel}
          focusTarget={focusTrigger}
          userLocation={userLocation}
        />
      ) : (
        <div className="relative w-full h-full bg-slate-100">
          <HospitalMapContainer
            currentLayerId={currentLayerId}
            buildings={filteredBuildings}
            selectedBuilding={selectedBuilding}
            onSelectBuilding={handleSelectBuilding}
            campusRoute={campusRoute}
            userLocation={userLocation}
            customMarkers={[]}
            onMapClick={handleMapClick}
            focusTarget={focusTrigger}
            showWalkways={showWalkways}
            showBuildingLabels={showBuildingLabels}
            showStreetViewNodes
            onOpenStreetView={handleOpenStreetView}
          />
        </div>
      )}

      {/* 2. Top Application Header Toolbar */}
      <HospitalHeader
        onSelectBuilding={handleSelectBuilding}
        onOpenStreetView={() => handleOpenStreetView('node-opd-front')}
        onOpenEmergencySOS={handleOpenEmergencySOS}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        activeSidebarTab={activeSidebarTab}
        onSelectSidebarTab={setActiveSidebarTab}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        cameraView={cameraView}
        onChangeCameraView={setCameraView}
        lightingMode={lightingMode}
        onChangeLightingMode={setLightingMode}
      />

      {/* 3. Left Docked Sidebar (Directions & Campus Directory Tabs) */}
      <HospitalSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeTab={activeSidebarTab}
        onSelectTab={setActiveSidebarTab}
        originBuilding={originBuilding}
        destinationBuilding={destinationBuilding}
        onSelectOrigin={setOriginBuilding}
        onSelectDestination={setDestinationBuilding}
        onSwapPoints={() => {
          const prevOrigin = originBuilding;
          setOriginBuilding(destinationBuilding);
          setDestinationBuilding(prevOrigin);
        }}
        campusRoute={campusRoute}
        routeUnavailable={routeUnavailable}
        isAccessibleOnly={isAccessibleOnly}
        onToggleAccessibleOnly={setIsAccessibleOnly}
        onOpenPrintPass={() => setIsPrintPassOpen(true)}
        onSelectBuildingDetails={(b) => {
          setSelectedBuilding(b);
          setFocusTrigger({ lat: b.lat, lng: b.lng, zoom: 19, key: Date.now() });
        }}
        onNavigateToBuilding={handleNavigateToBuilding}
        onOpenStreetViewForBuilding={(b) => {
          const targetNode = BUILDING_NODE_MAP[b.id] || 'node-opd-front';
          handleOpenStreetView(targetNode);
        }}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* 4. Minimized Sidebar Launcher Pill (when sidebar is closed) */}
      {!isSidebarOpen && (
        <div className="absolute top-14 sm:top-16 left-2 sm:left-3 z-20 pointer-events-auto flex items-center gap-1.5 animate-in fade-in duration-150">
          <button
            onClick={() => {
              setIsSidebarOpen(true);
              setActiveSidebarTab('directions');
            }}
            className="px-3 py-2 bg-blue-700 hover:bg-blue-800 active:scale-98 text-white rounded-md shadow-md font-semibold text-xs flex items-center gap-1.5 transition-colors border border-blue-800"
            title="Open Walking Directions"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Directions</span>
            {campusRoute && (
              <span className="text-[10px] bg-blue-900 px-1.5 py-0.2 rounded font-mono">
                {campusRoute.totalDistanceMeters}m
              </span>
            )}
            {routeUnavailable && (
              <span className="text-[10px] bg-amber-500 px-1.5 py-0.2 rounded font-bold">
                No Route
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setIsSidebarOpen(true);
              setActiveSidebarTab('directory');
            }}
            className="px-3 py-2 bg-white/95 hover:bg-slate-50 text-slate-800 rounded-md shadow-md font-semibold text-xs flex items-center gap-1.5 transition-colors border border-slate-300"
            title="Open Campus Directory"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-600" />
            <span>Directory</span>
          </button>
        </div>
      )}

      {/* 5. View-Specific Controls (Bottom-Right) */}
      {viewMode === '3d' ? (
        <Hospital3DControls
          lightingMode={lightingMode}
          onChangeLightingMode={setLightingMode}
          cameraView={cameraView}
          onChangeCameraView={setCameraView}
          showWalkways={showWalkways}
          onToggleWalkways={() => setShowWalkways(!showWalkways)}
          showBuildingLabels={showBuildingLabels}
          onToggleBuildingLabels={() => setShowBuildingLabels(!showBuildingLabels)}
          floorExplodeLevel={floorExplodeLevel}
          onChangeFloorExplodeLevel={setFloorExplodeLevel}
          onResetFocus={handleResetCenter}
          onLocateMe={handleLocateMe}
          isLocating={isLocating}
        />
      ) : (
        <>
          <HospitalMapFloatingControls
            onLocateMe={handleLocateMe}
            isLocating={isLocating}
            onResetFocus={handleResetCenter}
            showWalkways={showWalkways}
            onToggleWalkways={() => setShowWalkways(!showWalkways)}
            showBuildingLabels={showBuildingLabels}
            onToggleBuildingLabels={() => setShowBuildingLabels(!showBuildingLabels)}
          />

          {/* 2D Map Tile Layer Switcher */}
          <div className="absolute top-14 sm:top-16 right-2 sm:right-3 z-20 pointer-events-auto">
            <LayerSwitcher
              currentLayerId={currentLayerId}
              onSelectLayer={setCurrentLayerId}
              isOpen={isLayerSwitcherOpen}
              onToggle={() => setIsLayerSwitcherOpen(!isLayerSwitcherOpen)}
              standalone
            />
          </div>
        </>
      )}

      {/* 6. Bottom Campus Legend & Category Filter Bar */}
      <HospitalBottomBar
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        cursorCoords={null}
        centerCoords={{ lat: HOSPITAL_INFO.centerLat, lng: HOSPITAL_INFO.centerLng }}
        zoom={HOSPITAL_INFO.zoomLevel}
      />

      {/* 7. Building Details & Floor Directory Modal */}
      {selectedBuilding && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs pointer-events-auto">
          <HospitalBuildingDirectoryModal
            building={selectedBuilding}
            onClose={() => setSelectedBuilding(null)}
            onNavigateTo={handleNavigateToBuilding}
            onNavigateFrom={handleNavigateFromBuilding}
            onOpenStreetView={(b) => {
              const targetNode = BUILDING_NODE_MAP[b.id] || 'node-opd-front';
              setSelectedBuilding(null);
              handleOpenStreetView(targetNode);
            }}
          />
        </div>
      )}

      {/* 8. Emergency SOS Fast-Track Modal */}
      {isEmergencySOSOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-red-950/45 backdrop-blur-xs pointer-events-auto">
          <HospitalEmergencySOSModal
            emergencyBuilding={emergencyBuilding}
            onClose={() => setIsEmergencySOSOpen(false)}
            onNavigateToEmergency={() => {
              setDestinationBuilding(emergencyBuilding);
              setIsSidebarOpen(true);
              setActiveSidebarTab('directions');
              setFocusTrigger({ lat: emergencyBuilding.lat, lng: emergencyBuilding.lng, zoom: 19, key: Date.now() });
            }}
          />
        </div>
      )}

      {/* 9. Printable Visitor Campus Pass Slip */}
      {isPrintPassOpen && campusRoute && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs pointer-events-auto">
          <HospitalPrintPassModal
            route={campusRoute}
            onClose={() => setIsPrintPassOpen(false)}
          />
        </div>
      )}

      {/* 10. Interactive Street View & 360° Ground Panorama Modal */}
      {isStreetViewOpen && (
        <HospitalStreetViewModal
          initialNodeId={streetViewNodeId}
          onClose={() => setIsStreetViewOpen(false)}
          onSelectBuilding={(b) => {
            setIsStreetViewOpen(false);
            setSelectedBuilding(b);
          }}
        />
      )}
    </div>
  );
}
