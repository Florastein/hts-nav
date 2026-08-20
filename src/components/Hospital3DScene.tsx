import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  HospitalBuilding,
  HospitalCampusRoute,
  BuildingCategory,
  AtmosphereLightingMode,
  CameraViewAngle,
  UserLocation,
} from '../types';
import {
  HOSPITAL_INFO,
  HOSPITAL_BUILDINGS,
  CAMPUS_BOUNDARY,
  CAMPUS_WALKWAY_NODES,
  CAMPUS_WALKWAY_EDGES,
} from '../data/hospitalCampusData';
import { latLngToVector3, worldToScreenPosition } from '../utils/coordinate3d';
import {
  Activity,
  Stethoscope,
  Pill,
  Scan,
  TestTube2,
  Baby,
  Scissors,
  Bed,
  HeartPulse,
  Eye,
  Footprints,
  Building2,
  Coffee,
  DoorOpen,
  Car,
} from 'lucide-react';

interface Hospital3DSceneProps {
  buildings: HospitalBuilding[];
  selectedBuilding: HospitalBuilding | null;
  onSelectBuilding: (building: HospitalBuilding | null) => void;
  campusRoute: HospitalCampusRoute | null;
  lightingMode: AtmosphereLightingMode;
  cameraView: CameraViewAngle;
  showWalkways: boolean;
  showBuildingLabels: boolean;
  showTrees: boolean;
  floorExplodeLevel: number; // 0 = closed, 1 = expanded
  focusTarget: { lat: number; lng: number; zoom?: number; key: number } | null;
  userLocation: UserLocation | null;
}

// Category Icon Helper for floating 3D screen badges
const getCategoryIcon = (category: BuildingCategory) => {
  switch (category) {
    case 'emergency':
      return Activity;
    case 'opd':
      return Stethoscope;
    case 'pharmacy':
      return Pill;
    case 'diagnostics':
      return Scan;
    case 'laboratory':
      return TestTube2;
    case 'maternity':
      return Baby;
    case 'surgery':
      return Scissors;
    case 'inpatient':
      return Bed;
    case 'clinic':
      return Eye;
    case 'administration':
      return Building2;
    case 'services':
      return Coffee;
    case 'entrance':
      return DoorOpen;
    case 'parking':
      return Car;
    default:
      return Building2;
  }
};

/** Dispose GPU resources before replacing a procedural scene group. */
const disposeObjectGroup = (group: THREE.Group) => {
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => material.dispose());
  });
  group.clear();
};

export const Hospital3DScene: React.FC<Hospital3DSceneProps> = ({
  buildings,
  selectedBuilding,
  onSelectBuilding,
  campusRoute,
  lightingMode,
  cameraView,
  showWalkways,
  showBuildingLabels,
  showTrees,
  floorExplodeLevel,
  focusTarget,
  userLocation,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Screen label projections state
  const [screenLabels, setScreenLabels] = useState<
    {
      building: HospitalBuilding;
      x: number;
      y: number;
      isVisible: boolean;
    }[]
  >([]);

  // Hover state
  const [hoveredBuilding, setHoveredBuilding] = useState<HospitalBuilding | null>(null);

  // References to mutable Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const buildingMeshGroupRef = useRef<THREE.Group | null>(null);
  const walkwayGroupRef = useRef<THREE.Group | null>(null);
  const treesGroupRef = useRef<THREE.Group | null>(null);
  const routeGroupRef = useRef<THREE.Group | null>(null);
  const lightingGroupRef = useRef<THREE.Group | null>(null);
  const groundGroupRef = useRef<THREE.Group | null>(null);
  const gpsMarkerGroupRef = useRef<THREE.Group | null>(null);
  const animatedObjectsRef = useRef<{
    pedestrianAvatar?: THREE.Mesh;
    beaconA?: THREE.Mesh;
    beaconB?: THREE.Mesh;
    ambulanceFlashingLight?: THREE.PointLight;
    ambulanceFlashingLight2?: THREE.PointLight;
    gpsPulseRing?: THREE.Mesh;
    gpsPulseRing2?: THREE.Mesh;
  }>({});
  const routeCurveRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const pointerRef = useRef(new THREE.Vector2());

  // The render loop is created once. Keep its inputs in refs so it never needs
  // to be recreated when controls, filters, or routes change.
  const runtimeStateRef = useRef({
    buildings,
    campusRoute,
    cameraView,
    showBuildingLabels,
  });
  runtimeStateRef.current = { buildings, campusRoute, cameraView, showBuildingLabels };

  // Camera animation target
  const cameraTargetRef = useRef<{
    targetPos: THREE.Vector3;
    targetLookAt: THREE.Vector3;
    isAnimating: boolean;
  }>({
    targetPos: new THREE.Vector3(0, 240, 260),
    targetLookAt: new THREE.Vector3(0, 0, 0),
    isAnimating: false,
  });

  // Current camera lookAt vector
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  // Mouse interaction variables
  const mouseStateRef = useRef<{
    isDragging: boolean;
    button: number; // 0 = left, 2 = right
    prevX: number;
    prevY: number;
    spherical: { radius: number; theta: number; phi: number };
  }>({
    isDragging: false,
    button: 0,
    prevX: 0,
    prevY: 0,
    spherical: { radius: 360, theta: 0.05, phi: Math.PI / 3.4 },
  });

  // 1. Initial Three.js Scene Setup
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // A. Create Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');
    scene.fog = new THREE.FogExp2('#0f172a', 0.0010);
    sceneRef.current = scene;

    // B. Create Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 1, 3500);
    camera.position.set(0, 260, 310);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // C. Create Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    // A 2x render target is needlessly expensive on high-density mobile screens.
    // 1.5x retains crisp building edges while substantially reducing fill rate.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    rendererRef.current = renderer;

    // D. Create Component Groups
    const lightingGroup = new THREE.Group();
    scene.add(lightingGroup);
    lightingGroupRef.current = lightingGroup;

    const groundGroup = new THREE.Group();
    scene.add(groundGroup);
    groundGroupRef.current = groundGroup;

    const buildingMeshGroup = new THREE.Group();
    scene.add(buildingMeshGroup);
    buildingMeshGroupRef.current = buildingMeshGroup;

    const walkwayGroup = new THREE.Group();
    scene.add(walkwayGroup);
    walkwayGroupRef.current = walkwayGroup;

    const treesGroup = new THREE.Group();
    scene.add(treesGroup);
    treesGroupRef.current = treesGroup;

    const routeGroup = new THREE.Group();
    scene.add(routeGroup);
    routeGroupRef.current = routeGroup;

    const gpsMarkerGroup = new THREE.Group();
    scene.add(gpsMarkerGroup);
    gpsMarkerGroupRef.current = gpsMarkerGroup;

    // E. Build Grounds & Driveways matching layout blueprint
    buildMasterGroundAndDriveways(groundGroup);

    // F. Build Campus Walkways & Covered Canopies
    buildWalkwaysAndCanopies(walkwayGroup);
    walkwayGroup.visible = false;

    // G. Build Campus Greenery
    buildCampusTrees(treesGroup);

    // H. Build Vehicles & Campus Details
    buildCampusDetails(scene);

    // I. Setup Lighting
    updateSceneLighting(lightingGroup, scene, 'day');

    // J. Start Animation Loop
    let animationFrameId: number;
    const startTimestamp = performance.now();
    let lastLabelUpdate = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = (performance.now() - startTimestamp) / 1000;

      // Camera Smooth Interpolation
      if (cameraTargetRef.current.isAnimating) {
        camera.position.lerp(cameraTargetRef.current.targetPos, 0.05);
        currentLookAtRef.current.lerp(cameraTargetRef.current.targetLookAt, 0.05);
        camera.lookAt(currentLookAtRef.current);

        if (
          camera.position.distanceTo(cameraTargetRef.current.targetPos) < 0.5 &&
          currentLookAtRef.current.distanceTo(cameraTargetRef.current.targetLookAt) < 0.5
        ) {
          cameraTargetRef.current.isAnimating = false;
        }
      }

      // Drone auto-rotate
      if (runtimeStateRef.current.cameraView === 'drone' && !mouseStateRef.current.isDragging) {
        mouseStateRef.current.spherical.theta += 0.002;
        updateCameraFromSpherical();
      }

      // Route animated pedestrian avatar movement
      if (animatedObjectsRef.current.pedestrianAvatar && routeCurveRef.current) {
        const curve = routeCurveRef.current;
        if (curve.points.length >= 2) {
          const t = (elapsedTime * 0.15) % 1;
          const pos = curve.getPointAt(t);
          animatedObjectsRef.current.pedestrianAvatar.position.copy(pos);
        }
      }

      // Pulsing route beacons
      if (animatedObjectsRef.current.beaconA) {
        const scale = 1 + Math.sin(elapsedTime * 4) * 0.15;
        animatedObjectsRef.current.beaconA.scale.set(scale, 1, scale);
      }
      if (animatedObjectsRef.current.beaconB) {
        const scale = 1 + Math.sin(elapsedTime * 4 + Math.PI) * 0.15;
        animatedObjectsRef.current.beaconB.scale.set(scale, 1, scale);
      }

      // Emergency ambulance flashing lights
      if (animatedObjectsRef.current.ambulanceFlashingLight) {
        const intensity = Math.sin(elapsedTime * 9) > 0 ? 3.5 : 0.1;
        animatedObjectsRef.current.ambulanceFlashingLight.intensity = intensity;
      }
      if (animatedObjectsRef.current.ambulanceFlashingLight2) {
        const intensity = Math.cos(elapsedTime * 9) > 0 ? 3.5 : 0.1;
        animatedObjectsRef.current.ambulanceFlashingLight2.intensity = intensity;
      }

      // GPS user marker pulse rings
      if (animatedObjectsRef.current.gpsPulseRing) {
        const s = 1 + ((elapsedTime * 1.5) % 2) * 1.8;
        animatedObjectsRef.current.gpsPulseRing.scale.set(s, s, 1);
        (animatedObjectsRef.current.gpsPulseRing.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, 0.6 - ((elapsedTime * 1.5) % 2) * 0.3);
      }
      if (animatedObjectsRef.current.gpsPulseRing2) {
        const s = 1 + (((elapsedTime * 1.5) + 1) % 2) * 1.8;
        animatedObjectsRef.current.gpsPulseRing2.scale.set(s, s, 1);
        (animatedObjectsRef.current.gpsPulseRing2.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, 0.6 - (((elapsedTime * 1.5) + 1) % 2) * 0.3);
      }

      // Render 3D frame
      renderer.render(scene, camera);

      // Project floating screen tags
      // Labels are DOM, so projecting and reconciling them at 60fps steals time
      // from WebGL. 12fps remains responsive while reducing React work by ~80%.
      if (
        containerRef.current &&
        runtimeStateRef.current.showBuildingLabels &&
        elapsedTime - lastLabelUpdate >= 1 / 12
      ) {
        lastLabelUpdate = elapsedTime;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        const updatedLabels = runtimeStateRef.current.buildings.map((b) => {
          const basePos = latLngToVector3(b.lat, b.lng, 18);
          const screen = worldToScreenPosition(basePos, camera, w, h);
          return {
            building: b,
            x: screen.x,
            y: screen.y,
            isVisible: screen.isVisible,
          };
        });
        setScreenLabels(updatedLabels);
      }
    };

    animate();

    // Resize Listener
    const handleResize = () => {
      if (!containerRef.current || !renderer || !camera) return;
      const newWidth = containerRef.current.clientWidth;
      const newHeight = containerRef.current.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update Camera based on spherical coords
  const updateCameraFromSpherical = useCallback(() => {
    if (!cameraRef.current) return;
    const { radius, theta, phi } = mouseStateRef.current.spherical;
    const target = currentLookAtRef.current;

    const x = target.x + radius * Math.sin(phi) * Math.sin(theta);
    const y = target.y + radius * Math.cos(phi);
    const z = target.z + radius * Math.sin(phi) * Math.cos(theta);

    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(target);
  }, []);

  // 2. Build Procedural Ground & Master Driveways (Black roads matching layout guide image)
  const buildMasterGroundAndDriveways = (group: THREE.Group) => {
    group.clear();

    // A. Outer Surrounding Landscape / Terrain (Soft grey-green buffer)
    const worldGeo = new THREE.PlaneGeometry(850, 850);
    const worldMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1, // Light warm grey matching blueprint background
      roughness: 0.95,
      metalness: 0.02,
    });
    const worldGround = new THREE.Mesh(worldGeo, worldMat);
    worldGround.rotation.x = -Math.PI / 2;
    worldGround.position.y = -0.25;
    worldGround.receiveShadow = true;
    group.add(worldGround);

    // B. Internal Campus Ground Base (Clean off-white architectural floor)
    const campusShape = new THREE.Shape();
    CAMPUS_BOUNDARY.forEach(([lat, lng], index) => {
      const point = latLngToVector3(lat, lng);
      if (index === 0) {
        campusShape.moveTo(point.x, -point.z);
      } else {
        campusShape.lineTo(point.x, -point.z);
      }
    });
    campusShape.closePath();
    const campusBaseGeo = new THREE.ShapeGeometry(campusShape);
    const campusBaseMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc, // Crisp off-white campus footprint matching image
      roughness: 0.85,
    });
    const campusBase = new THREE.Mesh(campusBaseGeo, campusBaseMat);
    campusBase.rotation.x = -Math.PI / 2;
    campusBase.position.set(0, -0.05, 0);
    campusBase.receiveShadow = true;
    group.add(campusBase);

    // C. Black Driveway Network Group
    const roadGroup = new THREE.Group();
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a, // Solid black asphalt as in layout guide
      roughness: 0.55,
      metalness: 0.05,
    });

    const addRoadSegment = (w: number, d: number, x: number, z: number) => {
      const geo = new THREE.PlaneGeometry(w, d);
      const mesh = new THREE.Mesh(geo, roadMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.05, z);
      mesh.receiveShadow = true;
      roadGroup.add(mesh);
    };

    // 1. Outer Perimeter Ring Road (Black)
    // North Road (top)
    addRoadSegment(280, 11, 5, -92);
    // South Road (bottom)
    addRoadSegment(280, 11, 5, 95);
    // West Road (left)
    addRoadSegment(11, 198, -135, 1.5);
    // East Road (right)
    addRoadSegment(11, 198, 142, 1.5);

    // Rounded Corner Fillers for Outer Perimeter
    const cornerRadius = 9;
    const cornerGeo = new THREE.CylinderGeometry(cornerRadius, cornerRadius, 0.08, 24);
    const cornerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    
    [
      [-135 + cornerRadius, -92 + cornerRadius],
      [142 - cornerRadius, -92 + cornerRadius],
      [-135 + cornerRadius, 95 - cornerRadius],
      [142 - cornerRadius, 95 - cornerRadius],
    ].forEach(([cx, cz]) => {
      const cornerMesh = new THREE.Mesh(cornerGeo, cornerMat);
      cornerMesh.position.set(cx, 0.04, cz);
      roadGroup.add(cornerMesh);
    });

    // 2. Middle-Lower Horizontal Cross Driveway (separating central quad from bottom 2 pavilions)
    addRoadSegment(280, 9.5, 5, 52);

    // 3. Dividing Driveway between the 2 Bottom Long Pavilions
    addRoadSegment(9.5, 43, 28, 73.5);

    // 4. Bottom-Left Service Driveway Loop
    addRoadSegment(9.5, 43, -125, 73.5);
    addRoadSegment(9.5, 43, -75, 73.5);

    // 5. West Entrance Road Spur
    addRoadSegment(25, 10, -150, -5);

    // 6. South Main Gate Road Spur
    addRoadSegment(11, 35, -80, 112);

    // 7. Long East Exit Road (running past East fence to East Gatehouse)
    addRoadSegment(65, 11, 172, 52);

    // 8. North-East Service Road Spur
    addRoadSegment(40, 9.5, 95, -15);
    addRoadSegment(9.5, 40, 105, -35);

    // D. Crisp White Road Markings (Perimeter curbs, lane dashes & zebra crosswalks)
    const markingMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Zebra Crosswalks at Pedestrian Walkway Crossing points
    const addCrosswalk = (x: number, z: number, isHorizontalRoad: boolean) => {
      for (let s = -3; s <= 3; s++) {
        const stripeGeo = new THREE.PlaneGeometry(isHorizontalRoad ? 1.2 : 4.5, isHorizontalRoad ? 4.5 : 1.2);
        const stripe = new THREE.Mesh(stripeGeo, markingMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(
          isHorizontalRoad ? x + s * 1.8 : x,
          0.07,
          isHorizontalRoad ? z : z + s * 1.8
        );
        roadGroup.add(stripe);
      }
    };

    // Main South Artery crosswalk across the internal cross road at z=52, x=-60
    addCrosswalk(-60, 52, true);
    // East promenade crosswalk at x=142, z=52
    addCrosswalk(142, 52, false);
    // West corridor crosswalk at x=-135, z=-10
    addCrosswalk(-135, -10, false);

    // Dashed Center Lanes on East Exit Road
    for (let lx = 145; lx <= 200; lx += 6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.4), markingMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.07, 52);
      roadGroup.add(dash);
    }

    roadGroup.visible = false;
    group.add(roadGroup);
  };

  // 3. Build Campus Walkways & Blue Covered Canopies (Matching blue lines in layout guide)
  const buildWalkwaysAndCanopies = (group: THREE.Group) => {
    group.clear();

    CAMPUS_WALKWAY_EDGES.forEach((edge) => {
      const nodeA = CAMPUS_WALKWAY_NODES.find((n) => n.id === edge.from);
      const nodeB = CAMPUS_WALKWAY_NODES.find((n) => n.id === edge.to);
      if (!nodeA || !nodeB) return;

      const posA = latLngToVector3(nodeA.lat, nodeA.lng, 0.1);
      const posB = latLngToVector3(nodeB.lat, nodeB.lng, 0.1);

      const distance = posA.distanceTo(posB);
      const midPoint = new THREE.Vector3().addVectors(posA, posB).multiplyScalar(0.5);

      // Walkway Pavement Slab (Warm architectural stone paving)
      const pathGeo = new THREE.PlaneGeometry(edge.isCovered ? 5.8 : 3.8, distance);
      const pathMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7, // Vibrant architectural blue pavement matching the layout guide!
        roughness: 0.6,
      });
      const pathMesh = new THREE.Mesh(pathGeo, pathMat);
      pathMesh.position.copy(midPoint);
      pathMesh.position.y = 0.08;
      pathMesh.rotation.x = -Math.PI / 2;

      // Orient path along the direction vector
      const dir = new THREE.Vector3().subVectors(posB, posA).normalize();
      const angle = Math.atan2(dir.x, dir.z);
      pathMesh.rotation.z = -angle;
      pathMesh.receiveShadow = true;
      group.add(pathMesh);

      // Covered Canopy Structure (Glass / Steel Pergola Roof)
      if (edge.isCovered) {
        const canopyGroup = new THREE.Group();
        canopyGroup.position.copy(midPoint);
        canopyGroup.rotation.y = angle;

        // Translucent Blue Roof Canopy
        const roofGeo = new THREE.BoxGeometry(6.2, 0.25, distance);
        const roofMat = new THREE.MeshStandardMaterial({
          color: 0x0284c7, // Distinctive blue canopy as in layout guide
          roughness: 0.2,
          metalness: 0.4,
          transparent: true,
          opacity: 0.88,
        });
        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.position.y = 4.2;
        roofMesh.castShadow = true;
        canopyGroup.add(roofMesh);

        // Support Columns along the edges of the walkway
        const colGeo = new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8);
        const colMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 });

        const numCols = Math.max(2, Math.floor(distance / 9));
        for (let c = 0; c <= numCols; c++) {
          const zOffset = -distance / 2 + (c * distance) / numCols;
          
          // Left Column
          const colL = new THREE.Mesh(colGeo, colMat);
          colL.position.set(-2.8, 2.1, zOffset);
          colL.castShadow = true;
          canopyGroup.add(colL);

          // Right Column
          const colR = new THREE.Mesh(colGeo, colMat);
          colR.position.set(2.8, 2.1, zOffset);
          colR.castShadow = true;
          canopyGroup.add(colR);
        }

        group.add(canopyGroup);
      }
    });
  };

  // 4. Build Campus Landscaping & Courtyard Greenery
  const buildCampusTrees = (group: THREE.Group) => {
    group.clear();
    if (!showTrees) return;

    const treePositions = [
      // Courtyard internal trees (Block G, F, H, D)
      [-100, -70],
      [-25, -70],
      [40, -70],
      [-100, 10],
      [65, 10],
      // Perimeter trees & buffer
      [-120, -80],
      [-60, -80],
      [15, -80],
      [80, -80],
      [-120, 40],
      [130, 40],
      [-120, 85],
      [15, 85],
      [110, 85],
      // South Forecourt Boulevard
      [-70, 120],
      [-50, 120],
      [-70, 135],
      [-50, 135],
    ];

    const vegetationPolygon = [
      [6.602910642356798, 0.48492519338877066],
      [6.602835848765804, 0.48535800543673013],
      [6.602022796185818, 0.4852978310610363],
      [6.602103376487597, 0.4848239953182048],
    ];
    const vegetationVectors = vegetationPolygon.map(([lat, lng]) => latLngToVector3(lat, lng));
    const minX = Math.min(...vegetationVectors.map(({ x }) => x));
    const maxX = Math.max(...vegetationVectors.map(({ x }) => x));
    const minZ = Math.min(...vegetationVectors.map(({ z }) => z));
    const maxZ = Math.max(...vegetationVectors.map(({ z }) => z));
    const isInsideVegetation = (x: number, z: number) => {
      let inside = false;
      for (let i = 0, j = vegetationVectors.length - 1; i < vegetationVectors.length; j = i++) {
        const current = vegetationVectors[i];
        const previous = vegetationVectors[j];
        const crossesEdge = (current.z > z) !== (previous.z > z);
        if (crossesEdge && x < ((previous.x - current.x) * (z - current.z)) / (previous.z - current.z) + current.x) {
          inside = !inside;
        }
      }
      return inside;
    };

    for (let x = minX + 6; x <= maxX; x += 12) {
      for (let z = minZ + 6; z <= maxZ; z += 12) {
        if (isInsideVegetation(x, z)) treePositions.push([x, z]);
      }
    }

    treePositions.forEach(([tx, tz], i) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);

      // Trunk
      const trunkGeo = new THREE.CylinderGeometry(0.4, 0.6, 3.2, 8);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      tree.add(trunk);

      // Foliage Canopies
      const foliageColors = [0x15803d, 0x166534, 0x22c55e];
      const foliageGeo = new THREE.DodecahedronGeometry(2.4 + (i % 3) * 0.4, 1);
      const foliageMat = new THREE.MeshStandardMaterial({
        color: foliageColors[i % foliageColors.length],
        roughness: 0.8,
        flatShading: true,
      });
      const foliage = new THREE.Mesh(foliageGeo, foliageMat);
      foliage.position.y = 4.2;
      foliage.castShadow = true;
      tree.add(foliage);

      group.add(tree);
    });
  };

  // 5. Build Campus Details & Vehicles
  const buildCampusDetails = (scene: THREE.Scene) => {
    // A. Parked Ambulances at A&E Drop-off Bay (East Road)
    const ambuColors = [0xffffff, 0xdc2626];
    for (let a = 0; a < 2; a++) {
      const ambulanceGroup = new THREE.Group();
      ambulanceGroup.position.set(132, 0, 10 + a * 12);
      ambulanceGroup.rotation.y = 0;

      const bodyGeo = new THREE.BoxGeometry(3.5, 2.4, 7.5);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
      const ambulanceBody = new THREE.Mesh(bodyGeo, bodyMat);
      ambulanceBody.position.y = 1.7;
      ambulanceBody.castShadow = true;
      ambulanceGroup.add(ambulanceBody);

      const stripeGeo = new THREE.BoxGeometry(3.6, 0.5, 7.6);
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.y = 1.7;
      ambulanceGroup.add(stripe);

      // Strobe beacon light
      const ambulanceLight = new THREE.PointLight(0xef4444, 2.5, 25);
      ambulanceLight.position.set(0, 3.4, 0.5);
      ambulanceGroup.add(ambulanceLight);
      
      if (a === 0) animatedObjectsRef.current.ambulanceFlashingLight = ambulanceLight;
      if (a === 1) animatedObjectsRef.current.ambulanceFlashingLight2 = ambulanceLight;

      scene.add(ambulanceGroup);
    }

    // B. Parked Cars in Parking Pavilion Bay
    const carColors = [0x2563eb, 0x475569, 0xdc2626, 0x0f172a, 0xf8fafc];
    for (let c = 0; c < 8; c++) {
      const carGroup = new THREE.Group();
      carGroup.position.set(50 + (c % 4) * 11, 0, 75 + (c < 4 ? -5 : 5));
      const carBodyGeo = new THREE.BoxGeometry(2.3, 1.5, 4.6);
      const carMat = new THREE.MeshStandardMaterial({ color: carColors[c % carColors.length], roughness: 0.4 });
      const carMesh = new THREE.Mesh(carBodyGeo, carMat);
      carMesh.position.y = 0.95;
      carMesh.castShadow = true;
      carGroup.add(carMesh);
      scene.add(carGroup);
    }
  };

  // 6. Update Lighting & Atmosphere
  const updateSceneLighting = (
    group: THREE.Group,
    scene: THREE.Scene,
    mode: AtmosphereLightingMode
  ) => {
    group.clear();

    if (mode === 'day') {
      scene.background = new THREE.Color('#e0f2fe');
      scene.fog = new THREE.FogExp2('#e0f2fe', 0.0008);

      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.85);
      group.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfffaed, 1.5);
      sunLight.position.set(160, 240, 120);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 900;
      sunLight.shadow.camera.left = -300;
      sunLight.shadow.camera.right = 300;
      sunLight.shadow.camera.top = 300;
      sunLight.shadow.camera.bottom = -300;
      group.add(sunLight);
    } else if (mode === 'sunset') {
      scene.background = new THREE.Color('#fed7aa');
      scene.fog = new THREE.FogExp2('#fed7aa', 0.0011);

      const hemiLight = new THREE.HemisphereLight(0xffedd5, 0x431407, 0.65);
      group.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xf97316, 1.8);
      sunLight.position.set(-180, 80, -60);
      sunLight.castShadow = true;
      group.add(sunLight);
    } else if (mode === 'night') {
      scene.background = new THREE.Color('#020617');
      scene.fog = new THREE.FogExp2('#020617', 0.0015);

      const hemiLight = new THREE.HemisphereLight(0x1e293b, 0x020617, 0.35);
      group.add(hemiLight);

      const moonLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
      moonLight.position.set(90, 180, 90);
      group.add(moonLight);

      CAMPUS_WALKWAY_NODES.forEach((node, i) => {
        if (i % 2 === 0) {
          const pos = latLngToVector3(node.lat, node.lng, 4.5);
          const lampLight = new THREE.PointLight(0xfef08a, 2.0, 35);
          lampLight.position.copy(pos);
          group.add(lampLight);
        }
      });
    } else if (mode === 'blueprint') {
      scene.background = new THREE.Color('#0f172a');
      scene.fog = new THREE.FogExp2('#0f172a', 0.0008);

      const ambientLight = new THREE.AmbientLight(0x38bdf8, 1.3);
      group.add(ambientLight);

      const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
      dirLight.position.set(0, 160, 0);
      group.add(dirLight);
    }
  };

  useEffect(() => {
    if (lightingGroupRef.current && sceneRef.current) {
      updateSceneLighting(lightingGroupRef.current, sceneRef.current, lightingMode);
    }
  }, [lightingMode]);

  // 7. Build Volumetric 3D Buildings (Yellow architectural styling matching the layout guide)
  useEffect(() => {
    if (!buildingMeshGroupRef.current) return;
    const group = buildingMeshGroupRef.current;
    disposeObjectGroup(group);

    buildings.forEach((building) => {
      const isSelected = selectedBuilding?.id === building.id;

      const centerPos = latLngToVector3(building.lat, building.lng, 0);

      // Determine dimensions
      let width = 36;
      let depth = 28;

      if (building.polygon && building.polygon.length >= 4) {
        const polyVectors = building.polygon.map((p) => latLngToVector3(p[0], p[1]));
        const minX = Math.min(...polyVectors.map((v) => v.x));
        const maxX = Math.max(...polyVectors.map((v) => v.x));
        const minZ = Math.min(...polyVectors.map((v) => v.z));
        const maxZ = Math.max(...polyVectors.map((v) => v.z));
        width = Math.max(16, maxX - minX);
        depth = Math.max(16, maxZ - minZ);
      }

      const isCourtyardWard =
        building.id === 'b-block-g' ||
        building.id === 'b-block-f' ||
        building.id === 'b-block-h' ||
        building.id === 'b-block-d';

      // Yellow architectural tone matching layout guide
      const baseBuildingColor = lightingMode === 'blueprint' 
        ? 0x0369a1 
        : isSelected 
          ? 0xffffff 
          : 0xfde047; // Bright warm yellow matching the layout image!

      const hexColor = parseInt(building.color.replace('#', '0x'), 16) || 0x2563eb;
      const buildingRoot = new THREE.Group();
      buildingRoot.position.set(centerPos.x, 0, centerPos.z);
      buildingRoot.userData = { buildingId: building.id, building };

      const floorHeight = 6.2;
      const numFloors = Math.max(1, building.floors?.length || 1);

      // =========================================================================
      // CASE A: QUADRANGLE COURTYARD BUILDINGS (Blocks G, F, H, D)
      // =========================================================================
      if (isCourtyardWard) {
        const wingThick = 11;
        const wingLen = depth;
        const crossLen = width;

        for (let f = 0; f < numFloors; f++) {
          const floorGroup = new THREE.Group();
          const explodeOffset = f * floorExplodeLevel * 8.5;
          floorGroup.position.y = f * floorHeight + explodeOffset;

          const wallMat = new THREE.MeshStandardMaterial({
            color: baseBuildingColor,
            roughness: 0.35,
            metalness: 0.05,
            wireframe: lightingMode === 'blueprint',
          });

          // North Wing
          const northWingGeo = new THREE.BoxGeometry(crossLen, floorHeight - 0.4, wingThick);
          const northWing = new THREE.Mesh(northWingGeo, wallMat);
          northWing.position.set(0, (floorHeight - 0.4) / 2, -wingLen / 2 + wingThick / 2);
          northWing.castShadow = true;
          northWing.receiveShadow = true;
          northWing.userData = { buildingId: building.id, building };
          floorGroup.add(northWing);

          // West Wing
          const westWingGeo = new THREE.BoxGeometry(wingThick, floorHeight - 0.4, wingLen);
          const westWing = new THREE.Mesh(westWingGeo, wallMat);
          westWing.position.set(-crossLen / 2 + wingThick / 2, (floorHeight - 0.4) / 2, 0);
          westWing.castShadow = true;
          westWing.receiveShadow = true;
          westWing.userData = { buildingId: building.id, building };
          floorGroup.add(westWing);

          // East Wing
          const eastWingGeo = new THREE.BoxGeometry(wingThick, floorHeight - 0.4, wingLen);
          const eastWing = new THREE.Mesh(eastWingGeo, wallMat);
          eastWing.position.set(crossLen / 2 - wingThick / 2, (floorHeight - 0.4) / 2, 0);
          eastWing.castShadow = true;
          eastWing.receiveShadow = true;
          eastWing.userData = { buildingId: building.id, building };
          floorGroup.add(eastWing);

          // Facade Windows (Architectural ribbon glazing)
          const windowMat = new THREE.MeshStandardMaterial({
            color: lightingMode === 'night' ? 0xfef08a : 0x0284c7,
            emissive: lightingMode === 'night' ? 0xfef08a : 0x000000,
            emissiveIntensity: lightingMode === 'night' ? 0.7 : 0,
            roughness: 0.1,
            metalness: 0.8,
          });

          // North windows
          const winN = new THREE.Mesh(new THREE.PlaneGeometry(crossLen - 6, 1.8), windowMat);
          winN.position.set(0, (floorHeight - 0.4) / 2, -wingLen / 2 - 0.05);
          winN.rotation.y = Math.PI;
          floorGroup.add(winN);

          buildingRoot.add(floorGroup);
        }

        // Rooftop Parapet with Department Color Trim
        const totalH = numFloors * floorHeight + (numFloors - 1) * floorExplodeLevel * 8.5;
        const roofGroup = new THREE.Group();
        roofGroup.position.y = totalH;

        const roofTrimGeo = new THREE.BoxGeometry(crossLen + 0.5, 0.8, wingThick + 0.5);
        const roofMat = new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.3 });

        const roofN = new THREE.Mesh(roofTrimGeo, roofMat);
        roofN.position.set(0, 0.4, -wingLen / 2 + wingThick / 2);
        roofGroup.add(roofN);

        const roofW = new THREE.Mesh(new THREE.BoxGeometry(wingThick + 0.5, 0.8, wingLen + 0.5), roofMat);
        roofW.position.set(-crossLen / 2 + wingThick / 2, 0.4, 0);
        roofGroup.add(roofW);

        const roofE = new THREE.Mesh(new THREE.BoxGeometry(wingThick + 0.5, 0.8, wingLen + 0.5), roofMat);
        roofE.position.set(crossLen / 2 - wingThick / 2, 0.4, 0);
        roofGroup.add(roofE);

        // Rooftop HVAC chillers
        const hvacGeo = new THREE.BoxGeometry(4.5, 1.6, 4.5);
        const hvacMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
        const hvac = new THREE.Mesh(hvacGeo, hvacMat);
        hvac.position.set(0, 1.2, -wingLen / 2 + wingThick / 2);
        roofGroup.add(hvac);

        buildingRoot.add(roofGroup);

        // Internal Landscaped Courtyard Lawn
        const gardenGeo = new THREE.PlaneGeometry(crossLen - wingThick * 2, wingLen - wingThick);
        const gardenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 });
        const garden = new THREE.Mesh(gardenGeo, gardenMat);
        garden.rotation.x = -Math.PI / 2;
        garden.position.set(0, 0.08, 0);
        buildingRoot.add(garden);
      } 
      // =========================================================================
      // CASE B: STANDARD & SPECIALIZED VOLUMETRIC BUILDINGS (OPD Hub, Emergency, Annexes)
      // =========================================================================
      else {
        for (let f = 0; f < numFloors; f++) {
          const floorGroup = new THREE.Group();
          const explodeOffset = f * floorExplodeLevel * 8.5;
          floorGroup.position.y = f * floorHeight + explodeOffset;

          const wallMat = new THREE.MeshStandardMaterial({
            color: baseBuildingColor,
            roughness: 0.35,
            metalness: 0.05,
            wireframe: lightingMode === 'blueprint',
          });

          const floorGeo = new THREE.BoxGeometry(width, floorHeight - 0.4, depth);
          const floorMesh = new THREE.Mesh(floorGeo, wallMat);
          floorMesh.position.y = (floorHeight - 0.4) / 2;
          floorMesh.castShadow = true;
          floorMesh.receiveShadow = true;
          floorMesh.userData = { buildingId: building.id, building };
          floorGroup.add(floorMesh);

          // Facade Ribbon Windows
          const windowMat = new THREE.MeshStandardMaterial({
            color: lightingMode === 'night' ? 0xfef08a : 0x0284c7,
            emissive: lightingMode === 'night' ? 0xfef08a : 0x000000,
            emissiveIntensity: lightingMode === 'night' ? 0.7 : 0,
            roughness: 0.1,
            metalness: 0.8,
          });

          // Front Window
          const winFront = new THREE.Mesh(new THREE.PlaneGeometry(width - 4, 1.8), windowMat);
          winFront.position.set(0, (floorHeight - 0.4) / 2, depth / 2 + 0.05);
          floorGroup.add(winFront);

          // Back Window
          const winBack = new THREE.Mesh(new THREE.PlaneGeometry(width - 4, 1.8), windowMat);
          winBack.position.set(0, (floorHeight - 0.4) / 2, -depth / 2 - 0.05);
          winBack.rotation.y = Math.PI;
          floorGroup.add(winBack);

          buildingRoot.add(floorGroup);
        }

        // Rooftop Structure
        const totalH = numFloors * floorHeight + (numFloors - 1) * floorExplodeLevel * 8.5;
        const roofGroup = new THREE.Group();
        roofGroup.position.y = totalH;

        // Roof Cap with Department Accent Color
        const roofCapGeo = new THREE.BoxGeometry(width + 0.4, 0.8, depth + 0.4);
        const roofMat = new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.3 });
        const roofCap = new THREE.Mesh(roofCapGeo, roofMat);
        roofCap.position.y = 0.4;
        roofCap.castShadow = true;
        roofGroup.add(roofCap);

        // Helipad for Emergency & Trauma Center
        if (building.id === 'b-emergency') {
          const helipadGeo = new THREE.CylinderGeometry(7.5, 7.5, 0.25, 32);
          const helipadMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
          const helipad = new THREE.Mesh(helipadGeo, helipadMat);
          helipad.position.set(0, 0.9, 0);
          roofGroup.add(helipad);

          const circleGeo = new THREE.RingGeometry(5.0, 5.8, 32);
          const circleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
          const circle = new THREE.Mesh(circleGeo, circleMat);
          circle.rotation.x = -Math.PI / 2;
          circle.position.set(0, 1.05, 0);
          roofGroup.add(circle);
        }

        // Solar panels on long pavilions
        if (building.id === 'b-outpatient-annex' || building.id === 'b-parking-pavilion') {
          const numPanels = Math.floor(width / 8);
          for (let p = 0; p < numPanels; p++) {
            const panelGeo = new THREE.BoxGeometry(5.5, 0.2, depth - 6);
            const panelMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.8, roughness: 0.2 });
            const panel = new THREE.Mesh(panelGeo, panelMat);
            panel.position.set(-width / 2 + 5 + p * 7.5, 0.9, 0);
            roofGroup.add(panel);
          }
        }

        // Beacon Needle
        const beaconGeo = new THREE.CylinderGeometry(0.3, 0.3, 3.5, 12);
        const beaconMat = new THREE.MeshBasicMaterial({ color: hexColor });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.set(0, 3.5, 0);
        roofGroup.add(beacon);

        buildingRoot.add(roofGroup);
      }

      // Selection Ring Marker
      if (isSelected) {
        const ringGeo = new THREE.RingGeometry(
          Math.max(width, depth) * 0.72,
          Math.max(width, depth) * 0.72 + 1.6,
          36
        );
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x2563eb,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.15;
        buildingRoot.add(ring);
      }

      group.add(buildingRoot);
    });
  }, [buildings, selectedBuilding, lightingMode, floorExplodeLevel]);

  // 8. Build 3D Route Path Ribbon
  useEffect(() => {
    if (!routeGroupRef.current) return;
    const group = routeGroupRef.current;
    disposeObjectGroup(group);
    animatedObjectsRef.current.beaconA = undefined;
    animatedObjectsRef.current.beaconB = undefined;
    animatedObjectsRef.current.pedestrianAvatar = undefined;
    routeCurveRef.current = null;

    if (!campusRoute || campusRoute.coordinates.length < 2) return;

    const routePoints = campusRoute.coordinates.map((coord) =>
      latLngToVector3(coord[0], coord[1], 1.0)
    );

    const curve = new THREE.CatmullRomCurve3(routePoints, false, 'centripetal', 0.2);
    routeCurveRef.current = curve;

    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.8, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    group.add(tubeMesh);

    // Start Beacon (Point A)
    const startPos = routePoints[0];
    const beaconAGeo = new THREE.CylinderGeometry(1.2, 1.2, 12, 10);
    const beaconAMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.75 });
    const beaconA = new THREE.Mesh(beaconAGeo, beaconAMat);
    beaconA.position.set(startPos.x, 6, startPos.z);
    group.add(beaconA);
    animatedObjectsRef.current.beaconA = beaconA;

    // End Beacon (Point B)
    const endPos = routePoints[routePoints.length - 1];
    const beaconBGeo = new THREE.CylinderGeometry(1.2, 1.2, 12, 10);
    const beaconBMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.75 });
    const beaconB = new THREE.Mesh(beaconBGeo, beaconBMat);
    beaconB.position.set(endPos.x, 6, endPos.z);
    group.add(beaconB);
    animatedObjectsRef.current.beaconB = beaconB;

    // Pedestrian Marker
    const avatarGeo = new THREE.SphereGeometry(1.4, 10, 8);
    const avatarMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.6 });
    const avatar = new THREE.Mesh(avatarGeo, avatarMat);
    avatar.position.copy(startPos);
    group.add(avatar);
    animatedObjectsRef.current.pedestrianAvatar = avatar;
  }, [campusRoute]);

  // 9. Camera View Angle Presets
  useEffect(() => {
    if (!cameraRef.current) return;

    if (cameraView === 'isometric') {
      cameraTargetRef.current = {
        targetPos: new THREE.Vector3(190, 230, 190),
        targetLookAt: new THREE.Vector3(0, 0, 0),
        isAnimating: true,
      };
    } else if (cameraView === 'topdown') {
      cameraTargetRef.current = {
        targetPos: new THREE.Vector3(0, 380, 1),
        targetLookAt: new THREE.Vector3(0, 0, 0),
        isAnimating: true,
      };
    } else if (cameraView === 'ground') {
      cameraTargetRef.current = {
        targetPos: new THREE.Vector3(-60, 12, 140),
        targetLookAt: new THREE.Vector3(-60, 6, 0),
        isAnimating: true,
      };
    } else if (cameraView === 'perspective') {
      cameraTargetRef.current = {
        targetPos: new THREE.Vector3(0, 250, 290),
        targetLookAt: new THREE.Vector3(0, 0, 0),
        isAnimating: true,
      };
    }
  }, [cameraView]);

  // 10. Focus Target handling
  useEffect(() => {
    if (!focusTarget || !cameraRef.current) return;
    const target3D = latLngToVector3(focusTarget.lat, focusTarget.lng, 0);

    cameraTargetRef.current = {
      targetPos: new THREE.Vector3(target3D.x, 90, target3D.z + 100),
      targetLookAt: new THREE.Vector3(target3D.x, 5, target3D.z),
      isAnimating: true,
    };
  }, [focusTarget]);

  // 10b. GPS User Location Marker in 3D scene
  useEffect(() => {
    if (!gpsMarkerGroupRef.current) return;
    const group = gpsMarkerGroupRef.current;
    disposeObjectGroup(group);
    animatedObjectsRef.current.gpsPulseRing = undefined;
    animatedObjectsRef.current.gpsPulseRing2 = undefined;

    if (!userLocation) return;

    const pos = latLngToVector3(userLocation.lat, userLocation.lng, 0);

    // A. Core position sphere (bright blue dot)
    const coreGeo = new THREE.SphereGeometry(2.2, 16, 12);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(pos.x, 3, pos.z);
    group.add(core);

    // B. White inner ring
    const innerRingGeo = new THREE.RingGeometry(2.8, 3.8, 32);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.set(pos.x, 0.2, pos.z);
    group.add(innerRing);

    // C. Pulse ring 1 (animated in render loop)
    const pulseGeo = new THREE.RingGeometry(3.5, 4.2, 32);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.set(pos.x, 0.15, pos.z);
    group.add(pulseRing);
    animatedObjectsRef.current.gpsPulseRing = pulseRing;

    // D. Pulse ring 2 (offset phase, animated in render loop)
    const pulse2Geo = new THREE.RingGeometry(3.5, 4.2, 32);
    const pulse2Mat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4,
    });
    const pulseRing2 = new THREE.Mesh(pulse2Geo, pulse2Mat);
    pulseRing2.rotation.x = -Math.PI / 2;
    pulseRing2.position.set(pos.x, 0.12, pos.z);
    group.add(pulseRing2);
    animatedObjectsRef.current.gpsPulseRing2 = pulseRing2;

    // E. Vertical light beam
    const beamGeo = new THREE.CylinderGeometry(0.15, 0.6, 20, 8);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.35,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(pos.x, 13, pos.z);
    group.add(beam);

    // F. Point light glow
    const glow = new THREE.PointLight(0x3b82f6, 2.5, 30);
    glow.position.set(pos.x, 5, pos.z);
    group.add(glow);
  }, [userLocation]);

  // 11. Mouse & Pointer Interaction Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    mouseStateRef.current.isDragging = true;
    mouseStateRef.current.button = e.button;
    mouseStateRef.current.prevX = e.clientX;
    mouseStateRef.current.prevY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!cameraRef.current || !containerRef.current) return;

    if (mouseStateRef.current.isDragging) {
      const deltaX = e.clientX - mouseStateRef.current.prevX;
      const deltaY = e.clientY - mouseStateRef.current.prevY;
      mouseStateRef.current.prevX = e.clientX;
      mouseStateRef.current.prevY = e.clientY;

      if (mouseStateRef.current.button === 0) {
        // Left drag -> Orbit
        mouseStateRef.current.spherical.theta -= deltaX * 0.005;
        mouseStateRef.current.spherical.phi = Math.max(
          0.1,
          Math.min(Math.PI / 2.05, mouseStateRef.current.spherical.phi - deltaY * 0.005)
        );
        updateCameraFromSpherical();
      } else if (mouseStateRef.current.button === 2) {
        // Right drag -> Pan
        const panSpeed = mouseStateRef.current.spherical.radius * 0.001;
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cameraRef.current.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cameraRef.current.quaternion);

        currentLookAtRef.current.addScaledVector(right, -deltaX * panSpeed);
        currentLookAtRef.current.addScaledVector(up, deltaY * panSpeed);
        updateCameraFromSpherical();
      }
      return;
    }

    // Raycast hover detection
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    pointerRef.current.set(x, y);
    raycasterRef.current.setFromCamera(pointerRef.current, cameraRef.current);

    if (buildingMeshGroupRef.current) {
      const intersects = raycasterRef.current.intersectObjects(buildingMeshGroupRef.current.children, true);
      if (intersects.length > 0) {
        let currentObj: THREE.Object3D | null = intersects[0].object;
        while (currentObj && !currentObj.userData?.building) {
          currentObj = currentObj.parent;
        }
        if (currentObj && currentObj.userData?.building) {
          setHoveredBuilding(currentObj.userData.building);
          if (containerRef.current) containerRef.current.style.cursor = 'pointer';
          return;
        }
      }
    }

    setHoveredBuilding(null);
    if (containerRef.current) containerRef.current.style.cursor = 'default';
  };

  const handlePointerUp = () => {
    mouseStateRef.current.isDragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    mouseStateRef.current.spherical.radius = Math.max(
      40,
      Math.min(650, mouseStateRef.current.spherical.radius + e.deltaY * 0.25)
    );
    updateCameraFromSpherical();
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!cameraRef.current || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    pointerRef.current.set(x, y);
    raycasterRef.current.setFromCamera(pointerRef.current, cameraRef.current);

    if (buildingMeshGroupRef.current) {
      const intersects = raycasterRef.current.intersectObjects(buildingMeshGroupRef.current.children, true);
      if (intersects.length > 0) {
        let currentObj: THREE.Object3D | null = intersects[0].object;
        while (currentObj && !currentObj.userData?.building) {
          currentObj = currentObj.parent;
        }
        if (currentObj && currentObj.userData?.building) {
          const clickedBldg = currentObj.userData.building as HospitalBuilding;
          onSelectBuilding(clickedBldg);
          return;
        }
      }
    }
  };

  return (
    <div
      ref={containerRef}
      id="hospital-3d-viewport"
      className="relative w-full h-full overflow-hidden select-none bg-slate-950"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onClick={handleClick}
        className="w-full h-full block touch-none"
      />

      {/* Floating 3D Building Label Badges Overlay */}
      {showBuildingLabels && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {screenLabels.map((lbl) => {
            if (!lbl.isVisible) return null;
            const isSelected = selectedBuilding?.id === lbl.building.id;
            const isHovered = hoveredBuilding?.id === lbl.building.id;
            if (!isSelected && !isHovered) return null;
            const Icon = getCategoryIcon(lbl.building.category);

            return (
              <div
                key={lbl.building.id}
                style={{
                  transform: `translate(-50%, -100%) translate(${lbl.x}px, ${lbl.y}px)`,
                }}
                className={`absolute transition-transform duration-75 pointer-events-auto cursor-pointer group ${
                  isSelected ? 'z-30 scale-110' : isHovered ? 'z-20 scale-105' : 'z-10'
                }`}
                onClick={() => onSelectBuilding(lbl.building)}
              >
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg shadow-lg border backdrop-blur-md transition-all ${
                    isSelected
                      ? 'bg-blue-600 text-white border-white ring-2 ring-blue-400 font-bold shadow-blue-500/30'
                      : 'bg-slate-900/90 text-white border-slate-700/80 hover:bg-blue-900/95 hover:border-blue-500'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: lbl.building.color }}
                  />
                  <Icon className="w-3.5 h-3.5 text-slate-200" />
                  <span className="text-[10px] font-mono tracking-wider uppercase font-semibold">
                    {lbl.building.code}
                  </span>
                  <span className="text-[11px] font-medium hidden sm:inline text-slate-200">
                    {lbl.building.shortName}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3D Hover Tooltip */}
      {hoveredBuilding && !selectedBuilding && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-slate-900/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-slate-700/80 text-xs flex items-center gap-3 animate-in fade-in duration-100">
          <span
            className="w-3.5 h-3.5 rounded-sm shrink-0"
            style={{ backgroundColor: hoveredBuilding.color }}
          />
          <div>
            <div className="font-bold text-slate-100 flex items-center gap-1.5">
              <span>{hoveredBuilding.name}</span>
              <span className="text-[10px] font-mono font-normal text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                {hoveredBuilding.code}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {hoveredBuilding.floors.length} Floors • Click to inspect floorplan & routes
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
