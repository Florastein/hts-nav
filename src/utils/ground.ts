import * as THREE from 'three';
import {
  CAMPUS_WALKWAY_NODES,
  CAMPUS_WALKWAY_EDGES,
  CAMPUS_WIDTH_METERS,
  CAMPUS_DEPTH_METERS,
} from '../data/hospitalCampusData';
import { latLngToVector3 } from './coordinate3d';

/** Build the outer landscape, campus base slab, road network and crosswalk markings. */
export function buildMasterGroundAndDriveways(group: THREE.Group): void {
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
  const campusBaseGeo = new THREE.PlaneGeometry(CAMPUS_WIDTH_METERS, CAMPUS_DEPTH_METERS);
  const campusBaseMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, // Crisp off-white campus footprint matching image
    roughness: 0.85,
  });
  const campusBase = new THREE.Mesh(campusBaseGeo, campusBaseMat);
  campusBase.rotation.x = -Math.PI / 2;
  campusBase.position.set(5, -0.05, 5);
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
  addRoadSegment(280, 11, 5, -92);   // North
  addRoadSegment(280, 11, 5, 95);    // South
  addRoadSegment(11, 198, -135, 1.5); // West
  addRoadSegment(11, 198, 142, 1.5);  // East

  // Rounded Corner Fillers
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

  // 2. Middle-Lower Horizontal Cross Driveway
  addRoadSegment(280, 9.5, 5, 52);
  // 3. Dividing Driveway between 2 Bottom Long Pavilions
  addRoadSegment(9.5, 43, 28, 73.5);
  // 4. Bottom-Left Service Driveway Loop
  addRoadSegment(9.5, 43, -125, 73.5);
  addRoadSegment(9.5, 43, -75, 73.5);
  // 5. West Entrance Road Spur
  addRoadSegment(25, 10, -150, -5);
  // 6. South Main Gate Road Spur
  addRoadSegment(11, 35, -80, 112);
  // 7. Long East Exit Road
  addRoadSegment(65, 11, 172, 52);
  // 8. North-East Service Road Spur
  addRoadSegment(40, 9.5, 95, -15);
  addRoadSegment(9.5, 40, 105, -35);

  // D. Crisp White Road Markings
  const markingMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const addCrosswalk = (x: number, z: number, isHorizontalRoad: boolean) => {
    for (let s = -3; s <= 3; s++) {
      const stripeGeo = new THREE.PlaneGeometry(
        isHorizontalRoad ? 1.2 : 4.5,
        isHorizontalRoad ? 4.5 : 1.2
      );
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

  addCrosswalk(-60, 52, true);
  addCrosswalk(142, 52, false);
  addCrosswalk(-135, -10, false);

  // Dashed Center Lanes on East Exit Road
  for (let lx = 145; lx <= 200; lx += 6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.4), markingMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(lx, 0.07, 52);
    roadGroup.add(dash);
  }

  group.add(roadGroup);
}
