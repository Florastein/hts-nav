export interface StreetViewHotspot {
  targetNodeId: string;
  targetName: string;
  heading: number; // 0 to 360 degrees
  distanceMeters: number;
  icon?: string;
  isCovered?: boolean;
}

export interface StreetViewSignpost {
  title: string;
  subtitle?: string;
  heading: number;
  color: string;
  buildingId?: string;
}

export interface CampusPanoramaScene {
  nodeId: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  initialHeading: number;
  skyGradient: [string, string];
  groundColor: string;
  buildingBackdrop: {
    name: string;
    code: string;
    color: string;
    heading: number; // center position on horizon
    widthDeg: number;
    facadeType: 'modern-glass' | 'hospital-brick' | 'trauma-bay' | 'portico-columns' | 'covered-walkway' | 'gate-arch';
  }[];
  signposts: StreetViewSignpost[];
  hotspots: StreetViewHotspot[];
}

export const CAMPUS_STREET_VIEW_SCENES: Record<string, CampusPanoramaScene> = {
  'node-main-gate': {
    nodeId: 'node-main-gate',
    title: 'South Main Campus Entrance Gate',
    subtitle: 'Security Post, Taxi Drop-Off & Pedestrian Turnstiles',
    lat: 6.60123,
    lng: 0.48428,
    initialHeading: 0, // Facing North into campus
    skyGradient: ['#38BDF8', '#BAE6FD'],
    groundColor: '#1E293B',
    buildingBackdrop: [
      {
        name: 'South Security Gatehouse & Visitor Kiosk',
        code: 'GATE-01',
        color: '#475569',
        heading: 0,
        widthDeg: 40,
        facadeType: 'gate-arch',
      },
      {
        name: 'Diagnostics & Physiotherapy Wing',
        code: 'DIAG-01',
        color: '#1D4ED8',
        heading: 320,
        widthDeg: 35,
        facadeType: 'modern-glass',
      },
      {
        name: 'Outpatient Annex & Eye Care Complex',
        code: 'OPD-ANNEX',
        color: '#0891B2',
        heading: 45,
        widthDeg: 45,
        facadeType: 'portico-columns',
      },
    ],
    signposts: [
      { title: 'WELCOME TO HO TEACHING HOSPITAL', subtitle: 'Regional Medical & Trauma Centre', heading: 0, color: '#1E3A8A' },
      { title: '⬆️ GRAND COVERED ARTERY TO OPD & WARDS', subtitle: 'Straight ahead 80m', heading: 355, color: '#0284C7' },
      { title: '➡️ EYE CLINIC & OUTPATIENT ANNEX', subtitle: 'Turn Right 45m', heading: 45, color: '#0891B2', buildingId: 'b-outpatient-annex' },
      { title: '⬅️ DIAGNOSTICS & PHYSIOTHERAPY', subtitle: 'Turn Left 30m', heading: 315, color: '#1D4ED8', buildingId: 'b-diagnostics' },
    ],
    hotspots: [
      { targetNodeId: 'node-south-artery-1', targetName: 'Grand Covered Artery', heading: 0, distanceMeters: 35, isCovered: true },
      { targetNodeId: 'node-diagnostics-entry', targetName: 'Diagnostics & Physio Entry', heading: 315, distanceMeters: 30, isCovered: true },
      { targetNodeId: 'node-opd-annex-entry', targetName: 'Outpatient Annex & Eye Clinic', heading: 45, distanceMeters: 50, isCovered: true },
    ],
  },
  'node-spine-opd': {
    nodeId: 'node-spine-opd',
    title: 'Main OPD Central Portico & Atrium',
    subtitle: 'Primary Consultation, Biometrics & Central Surgical Hub',
    lat: 6.60231,
    lng: 0.48464,
    initialHeading: 180, // Facing South towards central atrium
    skyGradient: ['#0284C7', '#7DD3FC'],
    groundColor: '#334155',
    buildingBackdrop: [
      {
        name: 'Main OPD & Central Surgical Theatres Hub',
        code: 'MAIN-HUB',
        color: '#EF4444',
        heading: 180,
        widthDeg: 65,
        facadeType: 'portico-columns',
      },
      {
        name: 'Block F Medical & Children Wards',
        code: 'BLK-F',
        color: '#DC2626',
        heading: 0,
        widthDeg: 45,
        facadeType: 'covered-walkway',
      },
      {
        name: 'Block H Maternity & Neonatal Wing',
        code: 'BLK-H',
        color: '#D97706',
        heading: 270,
        widthDeg: 40,
        facadeType: 'modern-glass',
      },
    ],
    signposts: [
      { title: 'MAIN OPD ATRIUM & CONSULTATION ROOMS', subtitle: 'Ground Floor Entry • Rooms 1-12', heading: 180, color: '#EF4444', buildingId: 'b-opd' },
      { title: '⬆️ BLOCK F MEDICAL & PAEDIATRIC WARDS', subtitle: '40m North via Courtyard Spur', heading: 0, color: '#DC2626', buildingId: 'b-block-f' },
      { title: '⬅️ BLOCK H MATERNITY & DELIVERY SUITES', subtitle: 'Turn West along covered spine', heading: 270, color: '#D97706', buildingId: 'b-block-h' },
      { title: '➡️ EMERGENCY & CENTRAL LABS', subtitle: 'Follow blue line East', heading: 90, color: '#166534' },
    ],
    hotspots: [
      { targetNodeId: 'node-spur-block-f', targetName: 'Block F Medical Courtyard', heading: 0, distanceMeters: 40, isCovered: true },
      { targetNodeId: 'node-spine-center-cross', targetName: 'Grand Central Junction', heading: 270, distanceMeters: 40, isCovered: true },
      { targetNodeId: 'node-spine-east-1', targetName: 'East Corridor to Labs & Admin', heading: 90, distanceMeters: 60, isCovered: true },
      { targetNodeId: 'node-opd-south', targetName: 'Main OPD South Plaza', heading: 180, distanceMeters: 40, isCovered: true },
    ],
  },
  'node-emergency-walkin': {
    nodeId: 'node-emergency-walkin',
    title: 'Accident & Emergency (A&E) & Trauma Center',
    subtitle: '24/7 Red Triage, Resuscitation & East Ambulance Access',
    lat: 6.60209,
    lng: 0.48576,
    initialHeading: 90, // Facing East towards ambulance ramp
    skyGradient: ['#166534', '#86EFAC'],
    groundColor: '#1E293B',
    buildingBackdrop: [
      {
        name: 'Accident & Emergency (A&E) Pavilion',
        code: 'A&E-TRAUMA',
        color: '#166534',
        heading: 90,
        widthDeg: 60,
        facadeType: 'trauma-bay',
      },
      {
        name: 'Administration & Central Pharmacy Block',
        code: 'ADMIN-DIR',
        color: '#6366F1',
        heading: 340,
        widthDeg: 40,
        facadeType: 'modern-glass',
      },
      {
        name: 'East Campus Gatehouse & Promenade',
        code: 'EAST-GATE',
        color: '#475569',
        heading: 120,
        widthDeg: 35,
        facadeType: 'covered-walkway',
      },
    ],
    signposts: [
      { title: 'ACCIDENT & EMERGENCY (A&E) TRIAGE', subtitle: '24/7 IMMEDIATE RESUSCITATION & SHOCK BAYS', heading: 90, color: '#166534', buildingId: 'b-emergency' },
      { title: '🚑 DIRECT AMBULANCE RAMP (EAST DRIVEWAY)', subtitle: 'Priority Emergency Access', heading: 85, color: '#DC2626' },
      { title: '⬆️ ADMINISTRATION & 24/7 PHARMACY', subtitle: 'North along covered hub 35m', heading: 340, color: '#6366F1', buildingId: 'b-admin' },
      { title: '➡️ EAST CAMPUS GATE', subtitle: '75m along covered promenade', heading: 120, color: '#475569', buildingId: 'b-east-gate' },
    ],
    hotspots: [
      { targetNodeId: 'node-emergency-ambulance', targetName: 'Ambulance Resuscitation Bay', heading: 85, distanceMeters: 28, isCovered: false },
      { targetNodeId: 'node-spine-east-3', targetName: 'Admin & Emergency Walkway Hub', heading: 320, distanceMeters: 25, isCovered: true },
      { targetNodeId: 'node-east-promenade-1', targetName: 'East Campus Promenade', heading: 120, distanceMeters: 35, isCovered: true },
    ],
  },
  'node-spur-block-g': {
    nodeId: 'node-spur-block-g',
    title: 'Block G: Surgical Quadrangle Courtyard',
    subtitle: 'Male & Female Surgical, Orthopaedic & Gynaecology Wards',
    lat: 6.60267,
    lng: 0.48392,
    initialHeading: 0,
    skyGradient: ['#2563EB', '#93C5FD'],
    groundColor: '#334155',
    buildingBackdrop: [
      {
        name: 'Block G Surgical Ward Pavilion',
        code: 'BLK-G',
        color: '#2563EB',
        heading: 0,
        widthDeg: 60,
        facadeType: 'modern-glass',
      },
      {
        name: 'Central Walkway Spine',
        code: 'SPINE-W',
        color: '#059669',
        heading: 180,
        widthDeg: 40,
        facadeType: 'covered-walkway',
      },
    ],
    signposts: [
      { title: 'BLOCK G SURGICAL & ORTHOPAEDIC WARDS', subtitle: 'G1 Male Surgical • G3 Orthopaedic • G4 Gynae', heading: 0, color: '#2563EB', buildingId: 'b-block-g' },
      { title: '⬇️ TO MAIN OPD & MATERNITY', subtitle: 'South along covered corridor', heading: 180, color: '#0284C7' },
    ],
    hotspots: [
      { targetNodeId: 'node-spine-west-1', targetName: 'Central Walkway Spine', heading: 180, distanceMeters: 40, isCovered: true },
    ],
  },
  'node-spur-block-f': {
    nodeId: 'node-spur-block-f',
    title: "Block F: Medical & Children's Quadrangle",
    subtitle: 'Adult Medical Wards & 24/7 Paediatric Emergency',
    lat: 6.60267,
    lng: 0.48459,
    initialHeading: 0,
    skyGradient: ['#DC2626', '#FCA5A5'],
    groundColor: '#334155',
    buildingBackdrop: [
      {
        name: "Block F Medical & Children's Ward Complex",
        code: 'BLK-F',
        color: '#DC2626',
        heading: 0,
        widthDeg: 60,
        facadeType: 'modern-glass',
      },
    ],
    signposts: [
      { title: "BLOCK F MEDICAL & CHILDREN'S WARDS", subtitle: 'F1/F3 Adult Medical • F4 Paediatric Emergency', heading: 0, color: '#DC2626', buildingId: 'b-block-f' },
      { title: '⬇️ MAIN OPD ATRIUM & THEATRES', subtitle: 'South via covered walkway', heading: 180, color: '#EF4444', buildingId: 'b-opd' },
    ],
    hotspots: [
      { targetNodeId: 'node-spine-opd', targetName: 'Main OPD Central Portal', heading: 180, distanceMeters: 40, isCovered: true },
    ],
  },
  'node-spur-block-e': {
    nodeId: 'node-spur-block-e',
    title: 'Block E: Clinical Laboratories & Dialysis Complex',
    subtitle: 'Diagnostic Biochemistry, Blood Bank & Haemodialysis Unit',
    lat: 6.60267,
    lng: 0.48518,
    initialHeading: 0,
    skyGradient: ['#9D174D', '#F472B6'],
    groundColor: '#334155',
    buildingBackdrop: [
      {
        name: 'Block E Clinical Laboratory & Blood Centre',
        code: 'BLK-E',
        color: '#9D174D',
        heading: 0,
        widthDeg: 55,
        facadeType: 'modern-glass',
      },
    ],
    signposts: [
      { title: 'BLOCK E CLINICAL LABS & BLOOD BANK', subtitle: 'Phlebotomy, FBC, Biochemistry & Dialysis', heading: 0, color: '#9D174D', buildingId: 'b-block-e' },
      { title: '⬇️ CENTRAL WALKWAY SPINE', subtitle: 'Direct covered link', heading: 180, color: '#0284C7' },
    ],
    hotspots: [
      { targetNodeId: 'node-spine-east-1', targetName: 'Central Walkway Spine', heading: 180, distanceMeters: 40, isCovered: true },
    ],
  },
  'node-maternity-portal': {
    nodeId: 'node-maternity-portal',
    title: 'Block H: Maternity & Neonatal Complex',
    subtitle: '24/7 Delivery Suites, Obstetric Theatre & NICU Incubators',
    lat: 6.60213,
    lng: 0.48392,
    initialHeading: 180,
    skyGradient: ['#D97706', '#FDE68A'],
    groundColor: '#334155',
    buildingBackdrop: [
      {
        name: 'Block H Maternity & Neonatal Centre',
        code: 'BLK-H',
        color: '#D97706',
        heading: 180,
        widthDeg: 60,
        facadeType: 'modern-glass',
      },
    ],
    signposts: [
      { title: 'BLOCK H MATERNITY & DELIVERY SUITES', subtitle: '24/7 Labour Ward • NICU • Obstetric Theatre', heading: 180, color: '#D97706', buildingId: 'b-block-h' },
      { title: '⬆️ CENTRAL WALKWAY SPINE', subtitle: 'North to Main OPD and Surgical Blocks', heading: 0, color: '#0284C7' },
    ],
    hotspots: [
      { targetNodeId: 'node-spine-west-1', targetName: 'Central Walkway Spine', heading: 0, distanceMeters: 20, isCovered: true },
    ],
  },
  'node-east-gate': {
    nodeId: 'node-east-gate',
    title: 'East Campus Gate & Checkpoint',
    subtitle: 'Secondary Gate, Ambulance Access & East Promenade',
    lat: 6.60184,
    lng: 0.48647,
    initialHeading: 270, // Facing West towards hospital core
    skyGradient: ['#0284C7', '#BAE6FD'],
    groundColor: '#1E293B',
    buildingBackdrop: [
      {
        name: 'East Campus Security Gatehouse',
        code: 'EAST-GATE',
        color: '#475569',
        heading: 90,
        widthDeg: 40,
        facadeType: 'gate-arch',
      },
      {
        name: 'Accident & Emergency Trauma Wing',
        code: 'A&E-TRAUMA',
        color: '#166534',
        heading: 270,
        widthDeg: 45,
        facadeType: 'trauma-bay',
      },
    ],
    signposts: [
      { title: 'EAST CAMPUS GATE & TRIAGE CHECKPOINT', subtitle: 'Guarded Access • Pedestrian Turnstiles', heading: 90, color: '#475569', buildingId: 'b-east-gate' },
      { title: '⬅️ COVERED PROMENADE TO HOSPITAL CORE', subtitle: 'Straight ahead to A&E and OPD', heading: 270, color: '#0284C7' },
    ],
    hotspots: [
      { targetNodeId: 'node-east-promenade-1', targetName: 'East Campus Promenade', heading: 270, distanceMeters: 42, isCovered: true },
    ],
  },
};

export const getCampusStreetViewScene = (nodeId: string): CampusPanoramaScene => {
  if (CAMPUS_STREET_VIEW_SCENES[nodeId]) {
    return CAMPUS_STREET_VIEW_SCENES[nodeId];
  }
  // Return main gate or first available scene as fallback
  return (
    CAMPUS_STREET_VIEW_SCENES['node-main-gate'] ||
    CAMPUS_STREET_VIEW_SCENES[Object.keys(CAMPUS_STREET_VIEW_SCENES)[0]]
  );
};
