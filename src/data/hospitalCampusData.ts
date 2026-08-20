import { HospitalBuilding, CampusWalkwayNode, CampusWalkwayEdge } from '../types';

export const CAMPUS_BOUNDARY = [
  [6.5997448, 0.4828218],
  [6.5992919, 0.4847878],
  [6.6005348, 0.4849957],
  [6.6004123, 0.4858097],
  [6.6027303, 0.4862040],
  [6.6031420, 0.4833689],
] as const;

const CAMPUS_METERS_PER_LATITUDE = 111000;
const CAMPUS_METERS_PER_LONGITUDE = 110260;
const CAMPUS_BOUNDARY_METERS = CAMPUS_BOUNDARY.map(([lat, lng]) => ({
  x: lng * CAMPUS_METERS_PER_LONGITUDE,
  z: lat * CAMPUS_METERS_PER_LATITUDE,
}));

export const CAMPUS_WIDTH_METERS = Math.max(...CAMPUS_BOUNDARY_METERS.map(({ x }) => x)) - Math.min(...CAMPUS_BOUNDARY_METERS.map(({ x }) => x));
export const CAMPUS_DEPTH_METERS = Math.max(...CAMPUS_BOUNDARY_METERS.map(({ z }) => z)) - Math.min(...CAMPUS_BOUNDARY_METERS.map(({ z }) => z));
export const CAMPUS_AREA_SQUARE_METERS = Math.abs(
  CAMPUS_BOUNDARY_METERS.reduce((area, point, index) => {
    const nextPoint = CAMPUS_BOUNDARY_METERS[(index + 1) % CAMPUS_BOUNDARY_METERS.length];
    return area + point.x * nextPoint.z - nextPoint.x * point.z;
  }, 0) / 2,
);

const CAMPUS_BOUNDARY_LAT_MIN = Math.min(...CAMPUS_BOUNDARY.map(([lat]) => lat));
const CAMPUS_BOUNDARY_LAT_MAX = Math.max(...CAMPUS_BOUNDARY.map(([lat]) => lat));
const CAMPUS_BOUNDARY_LNG_MIN = Math.min(...CAMPUS_BOUNDARY.map(([, lng]) => lng));
const CAMPUS_BOUNDARY_LNG_MAX = Math.max(...CAMPUS_BOUNDARY.map(([, lng]) => lng));
const CAMPUS_ORIGIN_LAT = (CAMPUS_BOUNDARY_LAT_MIN + CAMPUS_BOUNDARY_LAT_MAX) / 2;
const CAMPUS_ORIGIN_LNG = (CAMPUS_BOUNDARY_LNG_MIN + CAMPUS_BOUNDARY_LNG_MAX) / 2;

export const HOSPITAL_INFO = {
  name: 'Ho Teaching Hospital (HTH)',
  localName: 'Trafalgar Regional Medical & Teaching Centre',
  city: 'Ho, Volta Region',
  country: 'Ghana',
  // Shared GPS origin at the center of the supplied campus boundary.
  centerLat: CAMPUS_ORIGIN_LAT,
  centerLng: CAMPUS_ORIGIN_LNG,
  zoomLevel: 18,
  emergencyPhone: '+233 362 026 312',
  ambulanceDirect: '112 / 193',
  mainSwitchboard: '+233 362 026 311',
  receptionDesk: 'Ext. 101',
  triageDesk: 'Ext. 102',
};

// Help/desk fallback used when a route is unavailable so visitors are directed
// to staff instead of being sent across restricted or inaccessible areas.
export const HOSPITAL_HELP_DESKS = {
  mainReception: {
    id: 'b-opd',
    name: 'Main Reception & Information Desk',
    location: 'Central Hospital Complex — Main OPD Lobby',
    phone: '+233 362 026 311',
    extension: 'Ext. 101',
    hours: 'OPD hours: Mon–Sat 7 AM – 5 PM',
  },
  visitorInformation: {
    id: 'b-main-gate',
    name: 'Visitor Information Desk',
    location: 'South Main Campus Entrance Gate',
    phone: '+233 362 026 311',
    extension: 'Ext. 100',
    hours: 'Open 24/7',
  },
  triage: {
    id: 'b-emergency',
    name: 'Triage / Emergency Reception',
    location: 'Accident & Emergency Pavilion (A&E)',
    phone: '+233 362 026 312',
    extension: 'Ext. 102',
    hours: 'Open 24/7',
  },
} as const;

// Helper to convert 3D meter offsets (X, Z) into GPS Lat/Lng
// X is West (-) to East (+)
// Z is North (-) to South (+)
export function offsetToLatLng(xMeters: number, zMeters: number): { lat: number; lng: number } {
  const centerLat = HOSPITAL_INFO.centerLat;
  const centerLng = HOSPITAL_INFO.centerLng;
  const lat = centerLat - zMeters / CAMPUS_METERS_PER_LATITUDE;
  const lng = centerLng + xMeters / CAMPUS_METERS_PER_LONGITUDE;
  return { lat, lng };
}

export function makeBoxPolygon(x: number, z: number, width: number, depth: number): [number, number][] {
  const halfW = width / 2;
  const halfD = depth / 2;
  const p1 = offsetToLatLng(x - halfW, z - halfD);
  const p2 = offsetToLatLng(x + halfW, z - halfD);
  const p3 = offsetToLatLng(x + halfW, z + halfD);
  const p4 = offsetToLatLng(x - halfW, z + halfD);
  return [
    [p1.lat, p1.lng],
    [p2.lat, p2.lng],
    [p3.lat, p3.lng],
    [p4.lat, p4.lng],
  ];
}

function makeGpsBoxPolygon(lat: number, lng: number, width: number, depth: number): [number, number][] {
  const latOffset = depth / 2 / 111000;
  const lngOffset = width / 2 / 110260;
  return [
    [lat + latOffset, lng - lngOffset],
    [lat + latOffset, lng + lngOffset],
    [lat - latOffset, lng + lngOffset],
    [lat - latOffset, lng - lngOffset],
  ];
}

function makePlottedBuilding(
  id: string,
  code: string,
  name: string,
  shortName: string,
  category: HospitalBuilding['category'],
  lat: number,
  lng: number,
  color: string,
  description: string,
  keyServices: string[],
  polygon?: [number, number][],
): HospitalBuilding {
  return {
    id,
    code,
    name,
    shortName,
    category,
    description,
    lat,
    lng,
    polygon: polygon ?? makeGpsBoxPolygon(lat, lng, 24, 18),
    color,
    icon: 'Building2',
    is24Hours: false,
    operatingHours: 'Contact hospital reception for current hours',
    contactPhone: HOSPITAL_INFO.mainSwitchboard,
    extension: HOSPITAL_INFO.receptionDesk.replace('Ext. ', ''),
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: [],
        services: keyServices,
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: `${shortName} entrance`,
        lat,
        lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: [name.toLowerCase(), shortName.toLowerCase()],
    keyServices,
    patientTips: ['Use the plotted GPS point as the building reference. Ask the information desk for access directions.'],
  };
}

const RETAINED_BUILDING_IDS = new Set([
  'b-main-gate',
  'b-pharmacy-gps',
  'b-admin',
  'b-block-e',
  'b-ct-scan',
  'b-uhas-medicine-secretariat',
  'b-psychological-medicine',
  'b-laundry',
  'b-ict',
  'b-estate',
  'b-canteen',
  'b-kitchen',
  'b-maternity-ward',
  'b-mothers-clinic',
  'b-nicu',
  'b-delivery-suite',
  'b-obstetric-theatre',
  'b-cwc',
]);

export const HOSPITAL_BUILDINGS: HospitalBuilding[] = ([
  // ==========================================
  // ROW 1: TOP / NORTH ROW (Left to Right)
  // ==========================================

  // 1. BLOCK G: SURGICAL, ORTHOPAEDIC & SPECIALTY WARDS (Top-Left Quadrangle)
  {
    id: 'b-block-g',
    code: 'BLK-G',
    name: 'Block G: Surgical & Specialty Wards',
    shortName: 'Block G (Surgical Wards)',
    category: 'surgery',
    description: 'Inpatient surgical complex with 4 ward wings (G1 Male Surgical, G2 Female Surgical, G3 Orthopaedic & Trauma, G4 Gynaecology) centered around an open landscaped healing courtyard.',
    lat: offsetToLatLng(-100, -70).lat,
    lng: offsetToLatLng(-100, -70).lng,
    polygon: makeBoxPolygon(-100, -70, 52, 38),
    color: '#2563EB', // Blue accent
    icon: 'Scissors',
    is24Hours: true,
    operatingHours: '24/7 Inpatient Care | Visiting: 6-7 AM, 12-1 PM, 4-6 PM',
    contactPhone: '+233 362 026 320',
    extension: '120',
    leadSpecialist: 'Dr. A. Ofori (Head of Surgery)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor Wings',
        rooms: [
          'G1: General Male Surgical Ward (24 Beds)',
          'G3: Orthopaedic, Trauma & Urology Ward',
          'G4: Gynaecology Inpatient Ward',
          'G2: Female Surgical Ward',
          'Oncology / Chemotherapy Day Unit',
          'Nurses Duty Stations & Doctor Call Rooms',
        ],
        services: [
          'Post-operative Surgical Nursing',
          'Orthopaedic Bone Traction & Plaster Care',
          'Urology Catheter & Bladder Management',
          'Gynaecological Post-Op Recovery',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
      {
        floorNumber: 1,
        floorName: 'First Floor Specialty Suites',
        rooms: [
          'Specialist Surgical Step-down Ward',
          'Surgical Clinical Conference Room',
          'Doctor On-Duty Overnight Dormitory',
        ],
        services: [
          'Step-Down High Dependency Recovery',
          'Surgical Subspecialty Rounds',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: true,
      },
    ],
    entrances: [
      {
        name: 'Block G South Courtyard Walkway Portal',
        lat: offsetToLatLng(-100, -50).lat,
        lng: offsetToLatLng(-100, -50).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['surgery', 'fracture', 'admission', 'surgical ward', 'bone', 'urology', 'prostate', 'fibroid'],
    keyServices: ['Surgical Inpatient Care', 'Orthopaedics & Trauma', 'Gynaecology Surgery', 'Urology'],
    patientTips: ['Direct covered walkway access from the central spine', 'One designated caregiver bedside pass per patient'],
  },

  // 2. BLOCK F: MEDICAL & PAEDIATRIC WARDS (Top-Center-Left Quadrangle)
  {
    id: 'b-block-f',
    code: 'BLK-F',
    name: "Block F: Medical & Children's Wards",
    shortName: 'Block F (Medical/Kids)',
    category: 'inpatient',
    description: 'Internal medicine and child healthcare quadrangle featuring F1 Male Medical, F3 Female Medical, F4 Paediatric Emergency, and F2 Children Ward around a central garden.',
    lat: offsetToLatLng(-25, -70).lat,
    lng: offsetToLatLng(-25, -70).lng,
    polygon: makeBoxPolygon(-25, -70, 52, 38),
    color: '#DC2626', // Red accent
    icon: 'Bed',
    is24Hours: true,
    operatingHours: '24/7 Inpatient Care | Visiting: 6-7 AM, 12-1 PM, 4-6 PM',
    contactPhone: '+233 362 026 322',
    extension: '122',
    leadSpecialist: 'Dr. M. Akuffo (Head of Paediatrics)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor Wings',
        rooms: [
          'F1: Male Medical Ward (26 Beds)',
          'F3: Female Medical Ward (26 Beds)',
          'F4: Paediatric OPD & Paediatric Emergency',
          'F2: Children’s Ward & Play Area',
          'Nurses Central Hub & Medication Station',
        ],
        services: [
          'Acute & Chronic Adult Medical Care',
          'Paediatric Emergency & Intensive Fluid Therapy',
          'Childhood Infection & Malnutrition Care',
          'Specialist Physician Ward Rounds',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
      {
        floorNumber: 1,
        floorName: 'First Floor Observation',
        rooms: [
          'Paediatric High Dependency Unit (HDU)',
          'Infectious Disease Isolation Rooms',
          'Clinical Seminar Room',
        ],
        services: [
          'Paediatric HDU Critical Monitoring',
          'Isolation Ward Nursing',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: true,
      },
    ],
    entrances: [
      {
        name: 'Block F South Courtyard Portal',
        lat: offsetToLatLng(-25, -50).lat,
        lng: offsetToLatLng(-25, -50).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['child sick', 'baby fever', 'severe malaria', 'convulsion', 'pneumonia', 'medical ward admission', 'asthma attack'],
    keyServices: ['Paediatric Emergency', 'Children Ward', 'Adult Medical Wards', 'Isolation Care'],
    patientTips: ['Child emergency triage is available 24/7 at F4', 'Keep child health record cards accessible'],
  },

  // 3. BLOCK E: CLINICAL SCIENCES, LABS & DIALYSIS (Top-Center-Right L-Complex)
  {
    id: 'b-block-e',
    code: 'BLK-E',
    name: 'Block E: K1 Pharmacy, K2 Stores, K3 Laboratory & K4 Blood Centre',
    shortName: 'Block E (Labs & Dialysis)',
    category: 'laboratory',
    description: 'Specialized clinical sciences complex housing fully automated diagnostic biochemistry, blood transfusion service, and renal haemodialysis unit.',
    lat: 6.601703403200751,
    lng: 0.4842420842140319,
    polygon: [
      [6.602006371983202, 0.4840409980158198],
      [6.6019263549151175, 0.4845271052250065],
      [6.601399389576437, 0.48444549329642805],
      [6.601481496328249, 0.4839547392188736],
    ],
    color: '#9D174D', // Magenta/Maroon
    icon: 'TestTube2',
    is24Hours: true,
    operatingHours: '24/7 Diagnostic & Blood Services',
    contactPhone: '+233 362 026 315',
    extension: '105',
    leadSpecialist: 'Mr. S. Agbeko (Principal Biomedical Scientist)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: [
          'Sample Phlebotomy & Blood Drawing Bay',
          'Haematology & Full Blood Count (FBC)',
          'Clinical Biochemistry & Organ Profile',
          'Blood Bank & Transfusion Service',
          'Renal Haemodialysis Unit (8 Stations)',
          'Results Dispatch Desk & Cashier',
        ],
        services: [
          'Routine & Stat Blood Testing',
          'Blood Grouping & Cross-Matching',
          'Haemodialysis & Renal Care',
          'Voluntary Blood Donor Room',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Blood Center Entrance',
        lat: 6.601886118813474,
        lng: 0.48447388724377594,
        isWheelchairAccessible: true,
      },
      {
        name: 'Laboratory Reception',
        lat: 6.6015130944487135,
        lng: 0.48438570916512885,
        isWheelchairAccessible: true,
      },
      {
        name: 'Block E South Walkway Entrance',
        lat: offsetToLatLng(40, -50).lat,
        lng: offsetToLatLng(40, -50).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['blood test', 'lab', 'malaria test', 'fbc', 'kidney dialysis', 'blood donor', 'transfusion'],
    keyServices: ['Comprehensive Clinical Labs', 'Blood Bank', 'Haemodialysis', 'Rapid Stat Testing'],
    patientTips: ['Fasting required for blood glucose and lipid profile tests', 'Bring lab request forms'],
  },

  // 4. ADMINISTRATION, PHARMACY & EXECUTIVE DIRECTORATE (Top-Right Modular Cluster)
  {
    id: 'b-admin',
    code: 'ADMIN-DIR',
    name: 'Hospital Administration',
    shortName: 'Administration',
    category: 'administration',
    description: 'Directorate offices of the Chief Executive Officer, Medical Director, Central Pharmacy Dispensary, and Conference Auditorium.',
    lat: 6.602287258105182,
    lng: 0.4844186897822108,
    polygon: [
      [6.602314975791647, 0.4845931579675128],
      [6.602191472872127, 0.4845744158920016],
      [6.602254189787664, 0.48424126831325714],
      [6.60238839396929, 0.48426591695606863],
    ],
    color: '#6366F1', // Indigo / Purple
    icon: 'Building2',
    is24Hours: true,
    operatingHours: 'Admin: Mon-Fri 8 AM - 5 PM | Pharmacy: 24/7 Dispensary',
    contactPhone: '+233 362 026 310',
    extension: '100',
    leadSpecialist: 'Dr. J. Tampuori (Chief Executive Officer)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: [
          'Central Outpatient Pharmacy & NHIS Verification',
          'Bulk Medical Consumables Store',
          'General Administration & Reception',
          'Finance, Billing & NHIS Claims Office',
          'Human Resources Department',
        ],
        services: [
          '24/7 Prescription Drug Dispensing',
          'NHIS Verification & Medication Dispensing',
          'Hospital Administration & Policy',
          'Public Relations & Complaints',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: true,
      },
      {
        floorNumber: 1,
        floorName: 'Executive Directorate',
        rooms: [
          'CEO Directorate Suite',
          'Director of Medical Affairs Office',
          'Director of Nursing Services Office',
          'Executive Boardroom & Conference Hall',
        ],
        services: [
          'Hospital Management & Strategic Governance',
          'Clinical Staff Leadership',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: true,
      },
    ],
    entrances: [
      {
        name: 'Administration Main Foyer',
        lat: 6.602281739993593,
        lng: 0.48443956503295643,
        isWheelchairAccessible: true,
      },
      {
        name: 'Central Pharmacy Counter',
        lat: 6.601574421949174,
        lng: 0.484068237624431,
        isWheelchairAccessible: true,
      },
      {
        name: 'Medical Store',
        lat: 6.601928386392517,
        lng: 0.48417924689271524,
        isWheelchairAccessible: true,
      },
      {
        name: 'Administration Main Foyer & Pharmacy Portal',
        lat: offsetToLatLng(105, -50).lat,
        lng: offsetToLatLng(105, -50).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['admin', 'ceo', 'pharmacy', 'medicine', 'prescription', 'hr', 'finance', 'official letter'],
    keyServices: ['Central Pharmacy 24/7', 'Executive Administration', 'NHIS Vetting', 'HR & Finance'],
    patientTips: ['Central pharmacy dispenses NHIS and private prescriptions 24/7'],
  },

  // ==========================================
  // ROW 2: MIDDLE ROW (Left to Right)
  // ==========================================

  // 5. BLOCK H: MATERNITY, DELIVERY SUITE & NICU (Middle-Left Quadrangle)
  {
    id: 'b-block-h',
    code: 'BLK-H',
    name: 'Block H: Maternity, Delivery Suite & NICU',
    shortName: 'Block H (Maternity/NICU)',
    category: 'maternity',
    description: 'Comprehensive maternal, obstetric theatre, delivery suites, antenatal clinic, and Neonatal Intensive Care Unit (NICU).',
    lat: offsetToLatLng(-100, 10).lat,
    lng: offsetToLatLng(-100, 10).lng,
    polygon: makeBoxPolygon(-100, 10, 54, 40),
    color: '#D97706', // Warm Amber
    icon: 'Baby',
    is24Hours: true,
    operatingHours: '24/7 Labour & Emergency Delivery | ANC: 8:00 AM - 3:00 PM',
    contactPhone: '+233 362 026 325',
    extension: '125',
    leadSpecialist: 'Dr. C. Banini (Head of Obstetrics & Gynaecology)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor Wings',
        rooms: [
          'Labour & Delivery Suites (10 Delivery Beds)',
          'Dedicated Obstetric Operating Theatre & PACU',
          'Neonatal Intensive Care Unit (NICU - 20 Incubators)',
          'Antenatal & Postnatal Maternity Ward (30 Beds)',
          'Mothers Clinic (ANC) & Kangaroo Mother Care (KMC)',
        ],
        services: [
          '24/7 Normal & Caesarean Deliveries',
          'Premature Baby Incubator & Phototherapy',
          'Routine Antenatal & Postnatal Care',
          'Obstetric Resuscitation',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Maternity Labour Emergency Entry',
        lat: offsetToLatLng(-100, -10).lat,
        lng: offsetToLatLng(-100, -10).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['labour pain', 'pregnancy', 'delivery', 'baby', 'antenatal', 'premature baby', 'nicu', 'water break'],
    keyServices: ['24/7 Delivery & Labour', 'Neonatal ICU (NICU)', 'Obstetric Theatre', 'Antenatal Care'],
    patientTips: ['Direct covered corridor connection from Main OPD and central walkway spine'],
  },

  // 6. CENTRAL MAIN HOSPITAL COMPLEX: MAIN OPD, THEATRES & ICU (Middle-Center Hub)
  {
    id: 'b-opd',
    code: 'MAIN-HUB',
    name: 'Central Hospital Complex: Main OPD, Theatres & ICU',
    shortName: 'Main Hospital Hub (OPD & ICU)',
    category: 'opd',
    description: 'Central nerve center of Ho Teaching Hospital: Main OPD triage, medical records, specialist clinics, 4 major laminar flow surgical theatres, and central ICU.',
    lat: offsetToLatLng(-20, 10).lat,
    lng: offsetToLatLng(-20, 10).lng,
    polygon: makeBoxPolygon(-20, 10, 68, 42),
    color: '#EF4444', // Red Core Hub
    icon: 'Stethoscope',
    is24Hours: true,
    operatingHours: 'OPD: 7 AM - 5 PM | Major Theatres & ICU: 24/7 Non-Stop',
    contactPhone: '+233 362 026 311',
    extension: '101',
    leadSpecialist: 'Dr. E. Quaye (Head of Clinical Care)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor Central Hub',
        rooms: [
          'Main OPD Waiting Atrium & Folder Retrieval',
          'Specialist Consulting Suites 1-8',
          'Dental Clinic & Maxillofacial Suite',
          'Chronic Disease & Hypertension Clinic',
          'Cashier & NHIS Biometric Verification',
        ],
        services: [
          'General & Specialist Medical Consultations',
          'Dental Care, Scaling & Extractions',
          'Vital Signs & Clinical Triage',
          'NHIS Verification',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: true,
      },
      {
        floorNumber: 1,
        floorName: 'First Floor Surgical Suites & ICU',
        rooms: [
          'Main Operating Theatres 1-4 (Laminar Flow)',
          'Intensive Care Unit (ICU - 8 Ventilator Beds)',
          'Post-Anaesthesia Care Unit (PACU)',
          'Sterile Scrub & Anaesthetic Prep Rooms',
        ],
        services: [
          'Major Elective & Emergency Surgeries',
          'Critical Life Support & Mechanical Ventilation',
          'Post-Op Recovery Nursing',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: true,
      },
    ],
    entrances: [
      {
        name: 'Main OPD Central Portal (North Front)',
        lat: offsetToLatLng(-20, -10).lat,
        lng: offsetToLatLng(-20, -10).lng,
        isWheelchairAccessible: true,
      },
      {
        name: 'Main OPD South Entrance',
        lat: offsetToLatLng(-20, 30).lat,
        lng: offsetToLatLng(-20, 30).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['fever', 'headache', 'checkup', 'malaria', 'teeth', 'general sickness', 'icu', 'major surgery', 'consultation'],
    keyServices: ['General Consultation', 'Specialist Clinics', 'Dental Suite', 'Major Theatres & ICU'],
    patientTips: ['Take a queue ticket at the main lobby screen', 'Direct corridor links to all inpatient blocks'],
  },

  // 7. BLOCK D: INPATIENT SPECIALTY, ONCOLOGY & PRIVATE WARDS (Middle-Right Quadrangle)
  {
    id: 'b-block-d',
    code: 'BLK-D',
    name: 'Block D: Specialty Wards & Private Suites',
    shortName: 'Block D (Specialty/Private)',
    category: 'inpatient',
    description: 'Specialty medical inpatient quadrangle featuring private executive suites, oncology day chemotherapy, stroke unit, and palliative care.',
    lat: offsetToLatLng(65, 10).lat,
    lng: offsetToLatLng(65, 10).lng,
    polygon: makeBoxPolygon(65, 10, 48, 38),
    color: '#0D9488', // Teal accent
    icon: 'Bed',
    is24Hours: true,
    operatingHours: '24/7 Inpatient Service',
    contactPhone: '+233 362 026 326',
    extension: '126',
    leadSpecialist: 'Dr. F. Kudzo (Consultant Neurologist)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: [
          'Executive Private Suites 1-12 (En-suite, A/C)',
          'Stroke Care & Neuro-Rehabilitation Unit',
          'Oncology Chemotherapy Day Suite',
          'Private Lounge & Visitor Reception',
        ],
        services: [
          'VIP & Executive Patient Care',
          'Post-Stroke Rehabilitation',
          'Chemotherapy Infusion Nursing',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Block D North Walkway Portal',
        lat: offsetToLatLng(65, -10).lat,
        lng: offsetToLatLng(65, -10).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['private room', 'vip admission', 'stroke', 'oncology', 'chemotherapy', 'neuro rehab'],
    keyServices: ['Private Suites', 'Stroke Unit', 'Oncology Day Care'],
    patientTips: ['Private room reservations managed via Admissions Office'],
  },

  // 8. ACCIDENT & EMERGENCY (A&E) & TRAUMA PAVILION (Middle-Far-Right Pavilion)
  {
    id: 'b-emergency',
    code: 'A&E-TRAUMA',
    name: 'Accident & Emergency (A&E) & Trauma Centre',
    shortName: 'Accident & Emergency',
    category: 'emergency',
    description: '24/7 Acute trauma, resuscitation, red triage bay, minor theatre, and emergency observation with direct driveway ambulance access.',
    lat: offsetToLatLng(118, 15).lat,
    lng: offsetToLatLng(118, 15).lng,
    polygon: makeBoxPolygon(118, 15, 28, 40),
    color: '#166534', // Dark Emerald Green
    icon: 'Activity',
    is24Hours: true,
    operatingHours: '24/7 Open Non-Stop',
    contactPhone: '+233 362 026 312',
    extension: '102',
    leadSpecialist: 'Dr. K. Mensah (Emergency Medicine Head)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Level Trauma Floor',
        rooms: [
          'Red Triage & Resuscitation Suite (6 Shock Bays)',
          'Yellow / Green Triage Observation Ward',
          'Emergency Minor Operating Theatre',
          'Stat Emergency Radiology & Lab',
          'Emergency Pharmacy Counter & Cashier',
        ],
        services: [
          'Acute Trauma Resuscitation',
          'Wound Suture & Orthopaedic Splinting',
          'Snakebite & Poison Antidote Therapy',
          'Immediate Defibrillation & Stat Lab',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Ambulance Direct Drop-off Bay (East Road)',
        lat: offsetToLatLng(132, 15).lat,
        lng: offsetToLatLng(132, 15).lng,
        isWheelchairAccessible: true,
        isEmergencyOnly: true,
      },
      {
        name: 'A&E Walk-in Patient Portal',
        lat: offsetToLatLng(104, 15).lat,
        lng: offsetToLatLng(104, 15).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['accident', 'chest pain', 'unconscious', 'bleeding', 'fracture', 'burns', 'snakebite', 'shortness of breath', 'trauma', 'emergency'],
    keyServices: ['24/7 Acute Trauma Care', 'Emergency Resuscitation', 'Minor Surgery', 'Stat Lab'],
    patientTips: ['Direct vehicle access from East Driveway', 'Priority clinical triage without queue tickets'],
  },

  // ==========================================
  // ROW 3: BOTTOM / SOUTH ROW (Left to Right)
  // ==========================================

  // 9. DIAGNOSTIC IMAGING, PHYSIOTHERAPY & SUPPORT (Bottom-Left Complex)
  {
    id: 'b-diagnostics',
    code: 'DIAG-PHYSIO',
    name: 'Diagnostic Imaging, Physiotherapy & Support',
    shortName: 'Diagnostics & Physio',
    category: 'diagnostics',
    description: 'Digital X-Ray, ultrasound scanning, cardiothoracic unit, physiotherapy rehabilitation gymnasium, and hospital support.',
    lat: offsetToLatLng(-105, 75).lat,
    lng: offsetToLatLng(-105, 75).lng,
    polygon: makeBoxPolygon(-105, 75, 36, 28),
    color: '#1D4ED8', // Blue
    icon: 'Scan',
    is24Hours: true,
    operatingHours: '24/7 Emergency Imaging | Routine: 8:00 AM - 4:00 PM',
    contactPhone: '+233 362 026 314',
    extension: '104',
    leadSpecialist: 'Dr. G. Dzreke (Chief Radiologist)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: [
          'Digital X-Ray Suites 1 & 2',
          'Ultrasound Scanning Bay & Doppler',
          'Cardiothoracic Diagnostic Unit',
          'Physiotherapy Gymnasium & Stroke Rehab',
          'Radiology Reporting Desk',
        ],
        services: [
          'Digital Chest & Skeletal X-Rays',
          'Abdominal & Pelvic Ultrasound',
          'Stroke & Sports Injury Physical Therapy',
          'Electrocardiogram (ECG) & Echo',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Diagnostics & Physio Main Entrance',
        lat: offsetToLatLng(-90, 75).lat,
        lng: offsetToLatLng(-90, 75).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['x-ray', 'scan', 'broken bone', 'joint pain', 'ultrasound', 'back pain', 'stroke rehab', 'physiotherapy'],
    keyServices: ['Digital X-Ray', 'Ultrasound Scan', 'Physiotherapy Rehab', 'ECG & Echo'],
    patientTips: ['Bring doctor imaging request forms', 'Drink plenty of water before pelvic scans'],
  },

  // 10. MODERN OUTPATIENT ANNEX & EYE CARE PAVILION (Bottom-Center-Left Long Pavilion)
  {
    id: 'b-outpatient-annex',
    code: 'OPD-ANNEX',
    name: 'Modern Outpatient Annex & Eye Care Pavilion',
    shortName: 'Outpatient Annex (Eye/ENT)',
    category: 'clinic',
    description: 'Modern long pavilion featuring comprehensive Eye Care (Ophthalmology & Optometry), ENT Clinic, Dietetics, and Chronic Care refill.',
    lat: offsetToLatLng(-10, 75).lat,
    lng: offsetToLatLng(-10, 75).lng,
    polygon: makeBoxPolygon(-10, 75, 52, 20),
    color: '#0891B2', // Cyan
    icon: 'Eye',
    is24Hours: false,
    operatingHours: 'Monday - Friday: 7:30 AM - 4:30 PM',
    contactPhone: '+233 362 026 333',
    extension: '133',
    leadSpecialist: 'Dr. S. Kpordze (Consultant Ophthalmologist)',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: [
          'Eye Care Clinic (Visual Acuity & Slit Lamp)',
          'Optical Dispensary & Spectacle Workshop',
          'Ear, Nose & Throat (ENT) Consultation',
          'Clinical Dietetics & Nutrition Clinic',
          'Chronic Disease Patient Counselling',
        ],
        services: [
          'Comprehensive Eye Exams & Glaucoma Screening',
          'Prescription Eyeglasses & Frames',
          'ENT Diagnostic Procedures',
          'Diabetic & Cardiac Nutrition Planning',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Outpatient Annex North Walkway Portal',
        lat: offsetToLatLng(-10, 65).lat,
        lng: offsetToLatLng(-10, 65).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['eye', 'glasses', 'blurry vision', 'ear', 'nose', 'throat', 'dietetics', 'nutrition', 'glaucoma'],
    keyServices: ['Eye Care & Optics', 'ENT Clinic', 'Dietetics & Nutrition', 'Spectacles'],
    patientTips: ['Direct walkway branch from the central corridor spine'],
  },

  // 11. MULTI-LEVEL PARKING & CONVENIENCE CENTRE (Bottom-Center-Right Long Pavilion)
  {
    id: 'b-parking-pavilion',
    code: 'PARK-PAVILION',
    name: 'Multi-Level Parking & Conference Pavilion',
    shortName: 'Parking & Conference Pavilion',
    category: 'parking',
    description: 'Long modern parking and conference facility featuring shaded vehicle stalls, campus cafeteria, ATMs, and staff seminar hall.',
    lat: offsetToLatLng(68, 75).lat,
    lng: offsetToLatLng(68, 75).lng,
    polygon: makeBoxPolygon(68, 75, 52, 20),
    color: '#334155', // Slate
    icon: 'Car',
    is24Hours: true,
    operatingHours: '24/7 Monitored Parking | Canteen: 6:30 AM - 8:30 PM',
    contactPhone: '+233 362 026 311',
    extension: '101',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Level',
        rooms: [
          'Covered Visitor Vehicle Bays (100 Slots)',
          'Hospital Staff & Visitor Canteen',
          'Banking ATMs & Mobile Money Kiosk',
          'Pharmacy Retail Annex',
        ],
        services: [
          '24/7 Monitored Vehicle Parking',
          'Hot Meals, Snacks & Refreshments',
          'ATM Cash & Mobile Banking',
        ],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'Parking Pavilion Driveway Entry',
        lat: offsetToLatLng(68, 65).lat,
        lng: offsetToLatLng(68, 65).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['parking', 'car', 'canteen', 'food', 'atm', 'cash', 'lunch', 'eat'],
    keyServices: ['Vehicle Parking', 'Campus Canteen', 'Banking ATMs', 'Retail Pharmacy'],
    patientTips: ['Dedicated accessible parking bays available right at the entrance'],
  },

  // ==========================================
  // PERIPHERAL / OUTLYING AUXILIARY BUILDINGS
  // ==========================================

  // 12. NURSING TRAINING COLLEGE & RESIDENCE (Top-Far-Right Outside Fence)
  {
    id: 'b-nursing-college',
    code: 'NURSING-COLLEGE',
    name: 'Nursing Training College & Staff Residence',
    shortName: 'Nursing College Annex',
    category: 'services',
    description: 'Academic lecture halls, clinical simulation skills labs, and residential staff quarters situated on the northern perimeter.',
    lat: offsetToLatLng(115, -115).lat,
    lng: offsetToLatLng(115, -115).lng,
    polygon: makeBoxPolygon(115, -115, 36, 14),
    color: '#EAB308',
    icon: 'Building2',
    is24Hours: false,
    operatingHours: 'Mon - Fri: 8:00 AM - 5:00 PM',
    contactPhone: '+233 362 026 336',
    extension: '136',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Floor',
        rooms: ['Lecture Aplotuditoriums A & B', 'Clinical Skills Simulation Ward', 'Faculty Offices'],
        services: ['Nursing & Midwifery Education', 'Clinical Practicals'],
        wheelchairAccessible: true,
        restroomsAvailable: true,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'College Main Gate',
        lat: offsetToLatLng(115, -105).lat,
        lng: offsetToLatLng(115, -105).lng,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['nursing', 'student', 'lecture', 'college', 'school'],
    keyServices: ['Academic Training', 'Clinical Simulation', 'Staff Quarters'],
    patientTips: ['Located via the north perimeter service road'],
  },

  // 14. SOUTH MAIN CAMPUS ENTRANCE GATE & SECURITY POST
  {
    id: 'b-main-gate',
    code: 'MAIN-GATE',
    name: 'South Main Campus Entrance Gate & Security',
    shortName: 'Main Entrance Gate',
    category: 'entrance',
    description: 'Primary vehicular barrier, visitor information centre, and pedestrian turnstiles at the southern gateway.',
    lat: 6.602897850988375,
    lng: 0.48478864039110575,
    polygon: [
      [6.602922214064769, 0.4848526812430958],
      [6.602940867767568, 0.48473242189354365],
      [6.602872938398885, 0.484726643647202],
      [6.602855383722279, 0.48484281478058167],
    ],
    color: '#475569',
    icon: 'DoorOpen',
    is24Hours: true,
    operatingHours: '24/7 Guarded Entrance',
    contactPhone: '+233 362 026 311',
    extension: '100',
    floors: [
      {
        floorNumber: 0,
        floorName: 'Ground Level',
        rooms: ['Main Security Checkpoint Booth', 'Visitor Information Desk', 'Pedestrian Walkway Turnstiles'],
        services: ['Campus Security Clearance', 'Directions & Information', 'Vehicle Access Control'],
        wheelchairAccessible: true,
        restroomsAvailable: false,
        elevatorAvailable: false,
      },
    ],
    entrances: [
      {
        name: 'South Main Campus Gate',
        lat: 6.602897850988375,
        lng: 0.48478864039110575,
        isWheelchairAccessible: true,
      },
    ],
    commonSymptoms: ['entrance', 'gate', 'security', 'main gate', 'exit', 'way in'],
    keyServices: ['Campus Security', 'Information Desk', 'Wheelchair Access'],
    patientTips: ['Start of the covered central north-south walkway artery'],
  },

  makePlottedBuilding(
    'b-opd-gps',
    'OPD-GPS',
    'Outpatient Department (OPD)',
    'Outpatient Department',
    'opd',
    offsetToLatLng(-20, 10).lat,
    offsetToLatLng(-20, 10).lng,
    '#F97316',
    'GPS reference point for the outpatient department.',
    ['Outpatient consultations', 'Patient registration', 'Clinical triage'],
  ),
  makePlottedBuilding(
    'b-pharmacy-gps',
    'PHARMACY-GPS',
    'Pharmacy Annex',
    'Pharmacy Annex',
    'pharmacy',
    6.602762597938106,
    0.48459014876349105,
    '#7C3AED',
    'GPS reference point for the pharmacy building.',
    ['Prescription dispensing', 'Medication counselling', 'Pharmacy services'],
    [
      [6.602861566046225, 0.4846651742684079],
      [6.602887388203462, 0.4845426595746256],
      [6.602656905975237, 0.4845143617986859],
      [6.602644531527499, 0.4846383994122448],
    ],
  ),
  makePlottedBuilding(
    'b-mortuary',
    'MORTUARY',
    'Mortuary & Histopathology Section',
    'Mortuary & Histopathology',
    'services',
    offsetToLatLng(-115, -70).lat,
    offsetToLatLng(-115, -70).lng,
    '#64748B',
    'Mortuary and histopathology support section plotted from the supplied GPS reference.',
    ['Mortuary services', 'Histopathology support'],
  ),
  makePlottedBuilding(
    'b-ct-scan',
    'CT-SCAN',
    'CT Scan Unit',
    'CT Scan',
    'diagnostics',
    6.602826984112445,
    0.4841101050172707,
    '#2563EB',
    'Dedicated computed tomography imaging unit plotted from the supplied GPS footprint.',
    ['CT imaging', 'Computed tomography', 'Diagnostic imaging'],
    [
      [6.602928147200904, 0.48418235751803196],
      [6.602703845119683, 0.48414319759224256],
      [6.602723235131278, 0.48403922976063685],
      [6.602952708997915, 0.4840756351981714],
    ],
  ),
  makePlottedBuilding(
    'b-mri',
    'MRI',
    'MRI Unit',
    'MRI',
    'diagnostics',
    6.602859738878867,
    0.4839488455532196,
    '#0EA5E9',
    'Magnetic resonance imaging unit plotted from the supplied GPS footprint.',
    ['MRI imaging', 'Magnetic resonance imaging', 'Diagnostic imaging'],
    [
      [6.602961026790954, 0.4840364025924691],
      [6.602732984231614, 0.48399854144431276],
      [6.6029912008449525, 0.48390064337655453],
      [6.602753743647948, 0.4838597947995419],
    ],
  ),
  makePlottedBuilding(
    'b-uhas-medicine-secretariat',
    'UHAS-MED-SEC',
    'UHAS School of Medicine Secretariat',
    'UHAS Medicine Secretariat',
    'services',
    6.602423597348671,
    0.4838865705093444,
    '#0891B2',
    'Administrative secretariat for the UHAS School of Medicine plotted from the supplied GPS footprint.',
    ['School administration', 'Academic coordination', 'Medical education support'],
    [
      [6.602522597542916, 0.4839971598558808],
      [6.602291787292553, 0.48396498358564527],
      [6.602322573911869, 0.483778919110861],
      [6.602557430647344, 0.4838052194849906],
    ],
  ),
  makePlottedBuilding(
    'b-psychological-medicine',
    'PSYCH-MED',
    'Psychological Medicine Department',
    'Psychological Medicine',
    'services',
    6.602452542693299,
    0.4835788718131087,
    '#D946EF',
    'Psychological medicine department plotted from the supplied GPS footprint.',
    ['Psychiatric assessment', 'Mental health consultations', 'Psychological medicine support'],
    [
      [6.602563054438359, 0.4834460934556233],
      [6.602535176984981, 0.48373383506116696],
      [6.602335011054976, 0.48370466941100315],
      [6.60237692829488, 0.4834308893246415],
    ],
  ),
  makePlottedBuilding(
    'b-laundry',
    'LAUNDRY',
    'Laundry',
    'Laundry',
    'services',
    6.6021709283962196,
    0.4838540685719549,
    '#64748B',
    'Hospital laundry and linen services plotted from the supplied GPS footprint.',
    ['Laundry services', 'Linen processing', 'Clinical linen support'],
    [
      [6.602219497023678, 0.48394986225151015],
      [6.602237553519028, 0.4837806695779874],
      [6.602129279293103, 0.4837569516191596],
      [6.6020973837490695, 0.4839287908391625],
    ],
  ),
  makePlottedBuilding(
    'b-ict',
    'ICT',
    'ICT Department',
    'ICT Department',
    'services',
    6.602196255899078,
    0.4837125614858101,
    '#0F766E',
    'Hospital information and communications technology department plotted from the supplied GPS footprint.',
    ['Information technology support', 'Network services', 'Digital hospital systems'],
    [
      [6.6022431064961395, 0.48376389942498205],
      [6.602130665374366, 0.48375555278260945],
      [6.602145932328087, 0.48365774076825413],
      [6.602265319397721, 0.4836730529673947],
    ],
  ),
  makePlottedBuilding(
    'b-estate',
    'ESTATE',
    'Estate Department',
    'Estate Department',
    'services',
    6.602209095908692,
    0.48361019287400453,
    '#A16207',
    'Hospital estate and facilities department plotted from the supplied GPS footprint.',
    ['Estate management', 'Facilities coordination', 'Campus maintenance'],
    [
      [6.60227364985342, 0.4835668230127907],
      [6.602158423236029, 0.4835473481823256],
      [6.602141768232731, 0.48365774076999535],
      [6.6022625423125865, 0.48366885953090655],
    ],
  ),
  makePlottedBuilding(
    'b-canteen',
    'CANTEEN',
    'Canteen',
    'Canteen',
    'services',
    6.601919264544756,
    0.4838151412215271,
    '#EA580C',
    'Hospital canteen plotted from the supplied GPS footprint.',
    ['Meals and refreshments', 'Staff dining', 'Visitor dining'],
    [
      [6.601965562603118, 0.4839092316001312],
      [6.601844955464385, 0.48389244986429],
      [6.601876877998041, 0.4837192946279866],
      [6.60198966211348, 0.48373958879370055],
    ],
  ),
  makePlottedBuilding(
    'b-kitchen',
    'KITCHEN',
    'Kitchen',
    'Kitchen',
    'services',
    6.601952009844405,
    0.4836114013482937,
    '#B45309',
    'Hospital kitchen plotted from the supplied GPS footprint.',
    ['Food preparation', 'Meal services', 'Catering support'],
    [
      [6.601884498745061, 0.4836950918863718],
      [6.601995785634096, 0.48371347938092746],
      [6.6020232698166765, 0.48352914627021004],
      [6.601904485181786, 0.48350788785566556],
    ],
  ),
  makePlottedBuilding(
    'b-maternity-ward',
    'MAT-WARD',
    'Maternity Ward',
    'Maternity Ward',
    'maternity',
    6.60160838038793,
    0.4836986757937082,
    '#DB2777',
    'Maternity ward plotted from the supplied GPS footprint.',
    ['Maternity inpatient care', 'Postnatal care', 'Maternal nursing'],
    [
      [6.601770036018231, 0.4835427866216544],
      [6.601641685138137, 0.4835198588805763],
      [6.601608101367935, 0.4837211752389889],
      [6.6014615270314, 0.4837011828333144],
      [6.601452272388314, 0.48383037511544974],
      [6.601716660383556, 0.4838766760722655],
    ],
  ),
  makePlottedBuilding(
    'b-mothers-clinic',
    'MOTHERS-CLINIC',
    "Mother's Clinic",
    "Mother's Clinic",
    'maternity',
    6.601326553226691,
    0.4836902272631912,
    '#EC4899',
    "Mother's clinic plotted from the supplied GPS footprint.",
    ['Antenatal care', 'Postnatal follow-up', 'Maternal counselling'],
    [
      [6.6014432163808, 0.48369810822478526],
      [6.601432424671154, 0.4838211382553453],
      [6.601185896493658, 0.48379359948357187],
      [6.6012156916303955, 0.483567457231431],
      [6.601344210747054, 0.48358293178073697],
      [6.601337879437089, 0.4836781286032767],
    ],
  ),
  makePlottedBuilding(
    'b-nicu',
    'NICU',
    'Neonatal Intensive Care Unit',
    'NICU',
    'maternity',
    6.601667327814633,
    0.48343360831403276,
    '#BE185D',
    'Neonatal intensive care unit plotted from the supplied GPS footprint.',
    ['Neonatal intensive care', 'Premature infant care', 'Newborn monitoring'],
    [
      [6.601788247755521, 0.4833876660513553],
      [6.601763925238509, 0.4835166424812522],
      [6.601545582023309, 0.48347703220415644],
      [6.6015715562411925, 0.48335309251936714],
    ],
  ),
  makePlottedBuilding(
    'b-delivery-suite',
    'DELIVERY',
    'Delivery Suite',
    'Delivery Suite',
    'maternity',
    6.601380293969776,
    0.4833886769510323,
    '#F43F5E',
    'Maternity delivery suite plotted from the supplied GPS footprint.',
    ['Labour and delivery', 'Birth support', 'Maternal emergency care'],
    [
      [6.601524377348277, 0.4833471107901942],
      [6.6015013686173045, 0.48347705480610065],
      [6.601235954050821, 0.48342633494585463],
      [6.601259475862701, 0.4833042072619798],
    ],
  ),
  makePlottedBuilding(
    'b-obstetric-theatre',
    'OBSTETRIC-THEATRE',
    'Obstetric Theatre & Recovery',
    'Obstetric Theatre',
    'maternity',
    6.601290040314488,
    0.4834888975298094,
    '#E11D48',
    'Obstetric theatre and recovery unit plotted from the supplied GPS footprint.',
    ['Obstetric surgery', 'Post-anaesthesia recovery', 'Emergency delivery support'],
    [
      [6.601358124414796, 0.48345257960981336],
      [6.60134109590015, 0.4835583313199879],
      [6.601221934495487, 0.48353523210602845],
      [6.601239006447523, 0.48340944708340783],
    ],
  ),
  makePlottedBuilding(
    'b-cwc',
    'CWC',
    'CWC',
    'CWC',
    'maternity',
    6.601276009358731,
    0.4836228184763326,
    '#FB7185',
    'CWC maternity care facility plotted from the supplied GPS footprint.',
    ['Maternal and child welfare', 'Routine maternal care', 'Child welfare clinic'],
    [
      [6.6013457386377326, 0.48358293277597125],
      [6.601330243896637, 0.48367812851733843],
      [6.60120621320139, 0.48367042663546567],
      [6.601221841699165, 0.48355978597655513],
    ],
  ),
  makePlottedBuilding(
    'b-staff-quarters',
    'STAFF-QUARTERS',
    'Staff Quarters & Residential Area',
    'Staff Quarters',
    'services',
    offsetToLatLng(-125, -105).lat,
    offsetToLatLng(-125, -105).lng,
    '#CA8A04',
    'Northwest staff quarters and residential area plotted from the supplied GPS reference.',
    ['Staff accommodation', 'Residential services'],
  ),
 ] as HospitalBuilding[]).filter((building) => RETAINED_BUILDING_IDS.has(building.id));

// =========================================================================
// CAMPUS WALKWAY NETWORK NODES (Matching the Blue Corridors in the Layout)
// =========================================================================
export const CAMPUS_WALKWAY_NODES: CampusWalkwayNode[] = [
  // 1. South Main Gate & Arterial Boulevard
  { id: 'node-main-gate', lat: 6.602897850988375, lng: 0.48478864039110575, isCovered: true, isRamp: true, isStairs: false, name: 'South Main Gate', buildingId: 'b-main-gate' },
  { id: 'node-south-artery-1', lat: offsetToLatLng(-60, 75).lat, lng: offsetToLatLng(-60, 75).lng, isCovered: true, isRamp: false, isStairs: false, name: 'South Walkway Artery (Lower Quad)' },
  { id: 'node-south-artery-2', lat: offsetToLatLng(-60, 52).lat, lng: offsetToLatLng(-60, 52).lng, isCovered: true, isRamp: true, isStairs: false, name: 'Driveway Crossing Portal' },
  
  // 2. Central Walkway Junction (Intersection of Horizontal & Vertical Spines)
  { id: 'node-spine-center-cross', lat: offsetToLatLng(-60, -10).lat, lng: offsetToLatLng(-60, -10).lng, isCovered: true, isRamp: false, isStairs: false, name: 'Grand Central Walkway Junction' },
  
  // 3. Central Horizontal Corridor Spine (West to East)
  { id: 'node-spine-west-1', lat: offsetToLatLng(-100, -10).lat, lng: offsetToLatLng(-100, -10).lng, isCovered: true, isRamp: false, isStairs: false, name: 'West Corridor Junction (Block H)' },
  { id: 'node-spine-west-2', lat: offsetToLatLng(-120, -10).lat, lng: offsetToLatLng(-120, -10).lng, isCovered: true, isRamp: false, isStairs: false, name: 'Far-West Corridor End' },
  { id: 'node-spine-opd', lat: offsetToLatLng(-20, -10).lat, lng: offsetToLatLng(-20, -10).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-opd', name: 'Main OPD Central Portal' },
  { id: 'node-spine-east-1', lat: offsetToLatLng(40, -10).lat, lng: offsetToLatLng(40, -10).lng, isCovered: true, isRamp: false, isStairs: false, name: 'East Central Corridor Junction' },
  { id: 'node-spine-east-2', lat: offsetToLatLng(65, -10).lat, lng: offsetToLatLng(65, -10).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-block-d', name: 'Block D Specialty Portal' },
  { id: 'node-spine-east-3', lat: offsetToLatLng(105, -10).lat, lng: offsetToLatLng(105, -10).lng, isCovered: true, isRamp: false, isStairs: false, name: 'Admin & Emergency Walkway Hub' },
  
  // 4. North Spurs (Leading into Courtyards of Top-Row Blocks)
  { id: 'node-spur-block-g', lat: offsetToLatLng(-100, -50).lat, lng: offsetToLatLng(-100, -50).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-block-g', name: 'Block G Courtyard Entry' },
  { id: 'node-spur-block-f', lat: offsetToLatLng(-25, -50).lat, lng: offsetToLatLng(-25, -50).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-block-f', name: 'Block F Courtyard Entry' },
  { id: 'node-spur-block-e', lat: offsetToLatLng(40, -50).lat, lng: offsetToLatLng(40, -50).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-block-e', name: 'Block E Lab Walkway Portal' },
  { id: 'node-spur-admin', lat: offsetToLatLng(105, -50).lat, lng: offsetToLatLng(105, -50).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-admin', name: 'Administration & Pharmacy Portal' },

  // 5. Middle-Row Specific Building Entrances
  { id: 'node-maternity-portal', lat: offsetToLatLng(-100, 10).lat, lng: offsetToLatLng(-100, 10).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-block-h', name: 'Block H Maternity Portal' },
  { id: 'node-opd-south', lat: offsetToLatLng(-20, 30).lat, lng: offsetToLatLng(-20, 30).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-opd', name: 'Main OPD South Entry' },
  { id: 'node-emergency-walkin', lat: offsetToLatLng(104, 15).lat, lng: offsetToLatLng(104, 15).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-emergency', name: 'A&E Walk-in Entrance' },
  { id: 'node-emergency-ambulance', lat: offsetToLatLng(132, 15).lat, lng: offsetToLatLng(132, 15).lng, isCovered: false, isRamp: true, isStairs: false, buildingId: 'b-emergency', name: 'A&E Ambulance Bay' },

  // 6. Bottom-Row Specific Building Nodes
  { id: 'node-diagnostics-entry', lat: offsetToLatLng(-90, 75).lat, lng: offsetToLatLng(-90, 75).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-diagnostics', name: 'Diagnostics & Physio Entry' },
  { id: 'node-opd-annex-entry', lat: offsetToLatLng(-10, 65).lat, lng: offsetToLatLng(-10, 65).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-outpatient-annex', name: 'Outpatient Annex Portal' },
  { id: 'node-parking-pavilion-entry', lat: offsetToLatLng(68, 65).lat, lng: offsetToLatLng(68, 65).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-parking-pavilion', name: 'Parking Pavilion Entry' },

  // 7. Long East Promenade (Leading all the way to East Gate)
  { id: 'node-east-promenade-1', lat: offsetToLatLng(140, 42).lat, lng: offsetToLatLng(140, 42).lng, isCovered: true, isRamp: true, isStairs: false, name: 'East Campus Promenade' },
  { id: 'node-east-gate', lat: offsetToLatLng(182, 42).lat, lng: offsetToLatLng(182, 42).lng, isCovered: true, isRamp: true, isStairs: false, buildingId: 'b-east-gate', name: 'East Gate Checkpoint' },
];

// =========================================================================
// CAMPUS WALKWAY EDGES GRAPH (Exact Blue Network in Layout Guide)
// =========================================================================
export const CAMPUS_WALKWAY_EDGES: CampusWalkwayEdge[] = [
  // 1. South Main Gate upward via the Grand Artery
  { from: 'node-main-gate', to: 'node-south-artery-1', distance: 35, isCovered: true, isAccessible: true, instruction: 'Head straight north along the covered entrance boulevard' },
  { from: 'node-south-artery-1', to: 'node-south-artery-2', distance: 23, isCovered: true, isAccessible: true, instruction: 'Continue north towards the central driveway crossing' },
  { from: 'node-south-artery-2', to: 'node-spine-center-cross', distance: 62, isCovered: true, isAccessible: true, instruction: 'Walk north along the main covered pedestrian avenue into the Grand Central Junction' },

  // 2. Connections to Bottom-Row Pavilions from the South Artery
  { from: 'node-south-artery-1', to: 'node-diagnostics-entry', distance: 30, isCovered: true, isAccessible: true, instruction: 'Turn left along covered walkway to Diagnostics & Physiotherapy' },
  { from: 'node-south-artery-1', to: 'node-opd-annex-entry', distance: 50, isCovered: true, isAccessible: true, instruction: 'Turn right along covered walkway to Outpatient Annex & Eye Care' },
  { from: 'node-opd-annex-entry', to: 'node-parking-pavilion-entry', distance: 78, isCovered: true, isAccessible: true, instruction: 'Follow covered walkway east to Parking & Conference Pavilion' },

  // 3. Central Horizontal Spine Walkways
  { from: 'node-spine-center-cross', to: 'node-spine-west-1', distance: 40, isCovered: true, isAccessible: true, instruction: 'Walk west along the central covered corridor spine' },
  { from: 'node-spine-west-1', to: 'node-spine-west-2', distance: 20, isCovered: true, isAccessible: true, instruction: 'Continue west along the covered corridor' },
  { from: 'node-spine-center-cross', to: 'node-spine-opd', distance: 40, isCovered: true, isAccessible: true, instruction: 'Walk east along central spine to Main OPD Central Portal' },
  { from: 'node-spine-opd', to: 'node-spine-east-1', distance: 60, isCovered: true, isAccessible: true, instruction: 'Continue east past Main OPD along the covered avenue' },
  { from: 'node-spine-east-1', to: 'node-spine-east-2', distance: 25, isCovered: true, isAccessible: true, instruction: 'Continue east towards Block D Specialty Wards' },
  { from: 'node-spine-east-2', to: 'node-spine-east-3', distance: 40, isCovered: true, isAccessible: true, instruction: 'Walk east towards Administration & Emergency Walkway Hub' },

  // 4. North Spurs into Top-Row Courtyards
  { from: 'node-spine-west-1', to: 'node-spur-block-g', distance: 40, isCovered: true, isAccessible: true, instruction: 'Head north along the covered spur into Block G Surgical Courtyard' },
  { from: 'node-spine-opd', to: 'node-spur-block-f', distance: 40, isCovered: true, isAccessible: true, instruction: 'Head north along the covered spur into Block F Medical/Paediatric Courtyard' },
  { from: 'node-spine-east-1', to: 'node-spur-block-e', distance: 40, isCovered: true, isAccessible: true, instruction: 'Head north along the covered spur into Block E Clinical Labs & Dialysis' },
  { from: 'node-spine-east-3', to: 'node-spur-admin', distance: 40, isCovered: true, isAccessible: true, instruction: 'Head north into the Administration & Central Pharmacy Foyer' },

  // 5. Middle-Row Connections
  { from: 'node-spine-west-1', to: 'node-maternity-portal', distance: 20, isCovered: true, isAccessible: true, instruction: 'Walk south into Block H Maternity & Delivery Suites' },
  { from: 'node-spine-opd', to: 'node-opd-south', distance: 40, isCovered: true, isAccessible: true, instruction: 'Walk south through the central atrium to the South OPD Exit' },
  { from: 'node-spine-east-3', to: 'node-emergency-walkin', distance: 25, isCovered: true, isAccessible: true, instruction: 'Follow covered walkway south-east directly to Accident & Emergency (A&E)' },
  { from: 'node-emergency-walkin', to: 'node-emergency-ambulance', distance: 28, isCovered: false, isAccessible: true, instruction: 'Step out to the East Ambulance Resuscitation Bay' },

  // 6. Long East Promenade to East Gate
  { from: 'node-spine-east-3', to: 'node-east-promenade-1', distance: 35, isCovered: true, isAccessible: true, instruction: 'Follow the covered eastern promenade towards the East Campus Gate' },
  { from: 'node-east-promenade-1', to: 'node-east-gate', distance: 42, isCovered: true, isAccessible: true, instruction: 'Continue straight along the covered walkway to the East Gate Checkpoint' },
];

export const BUILDING_NODE_MAP: Record<string, string> = {
  'b-block-e': 'node-spur-block-e',
  'b-admin': 'node-spur-admin',
  'b-main-gate': 'node-main-gate',
};
