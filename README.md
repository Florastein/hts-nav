# Hospital Campus Navigator

An interactive hospital campus wayfinding and navigation system designed for patients, visitors, and hospital staff. The platform provides step-by-step walking directions, 3D architectural exploration, floor-by-floor department directories, street-level views, and emergency access tools.

---

## Key Features

- **Interactive 2D & 3D Campus Maps**
  - Switch smoothly between standard 2D top-down maps and interactive 3D architectural perspectives.
  - Multi-angle camera presets: 3D Orbit, 45° Isometric, Top-Down Plan, and Ground Level.
  - Atmosphere and lighting modes including Daylight, Sunset, Night Shift, and Blueprint.
  - Exploded floor diagram view to inspect multi-story building layouts and clinics.

- **Smart Walking Navigation & Turn-by-Turn Guidance**
  - Point-to-point walking route calculation connecting campus buildings, entrances, wards, and diagnostic facilities.
  - Step-free accessibility filter for wheelchair users and strollers, prioritizing ramps and elevators.
  - Estimated walking times, distances, and elevation changes.
  - Shareable route links and printable visitor appointment passes.

- **Campus Building & Department Directory**
  - Search by building name, medical department, clinic, or service (e.g. OPD, Radiology, Pediatrics, Pharmacy, Cafeteria).
  - Filter buildings by category: Emergency, Inpatient Wards, Outpatient Clinics, Diagnostic Services, Administration, and Parking.
  - Detailed directory cards listing operating hours, contact extensions, key services, and floor directories.

- **360° Ground & Street View Simulation**
  - Virtual street-level panoramas of main entrances, building drop-offs, and critical campus intersections.
  - Integrated compass heading indicator and direct link to real-world coordinates on Google Maps.

- **Emergency (A&E) Fast-Track**
  - Instant one-tap emergency routing to the Accident & Emergency entrance and trauma bays.
  - Direct dial links for the hospital hotline and national emergency services.

- **Mobile & Touch Friendly**
  - Fully responsive design tailored for smartphones, tablets, and desktop workstations.
  - Tactile, accessible tap targets and smooth gesture support for zooming, panning, and rotating.

---

## Tech Stack

- **Frontend Framework**: React 18+ (Vite)
- **Styling**: Tailwind CSS with custom glassmorphic styling
- **3D Graphics & Rendering**: Three.js / Canvas 3D rendering
- **2D Mapping & Geospatial**: Leaflet & React-Leaflet
- **Icons**: Lucide React

---

## Getting Started

### Prerequisites

- Node.js (version 18 or newer)
- npm or yarn

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Build for production:
   ```bash
   npm run build
   ```

4. Preview production build:
   ```bash
   npm run preview
   ```

---

## Project Structure

```
├── src/
│   ├── components/       # UI components (Header, Sidebar, 3D Scene, Modals, Map Controls)
│   ├── data/             # Hospital buildings, campus paths, POIs, and department data
│   ├── utils/            # Pathfinding algorithms, spatial calculators, and formatting
│   ├── types.ts          # TypeScript type definitions
│   ├── App.tsx           # Main application entry
│   ├── main.tsx          # React application root
│   └── index.css         # Tailwind CSS styling and theme configuration
├── index.html            # HTML entry point
├── package.json          # Dependencies and scripts
└── vite.config.ts        # Vite build configuration
```
