# Rural Transport Vehicle Trip & Fuel Log
**SIH 2026 Internal Practical Assessment**
**Student:** SAHANA B · **Reg No:** 411723104038 · **Branch:** CSE PSVPEC (Year IV)

👉 **🌐 Live Web Application Link:** [https://sahana19110.github.io/rural-vehicle-fuel-log/](https://sahana19110.github.io/rural-vehicle-fuel-log/)

---

## 📌 Problem Overview
In small rural panchayats, transport vehicles (tractors, mini-vans, water tankers, pickup trucks) are operated daily with trip journeys and fuel purchases recorded by hand in paper diaries. Because fuel efficiency per vehicle is **never calculated or compared over time**, mechanical faults (such as clogged fuel injectors, bad clutch plates, or leaks) and fuel theft go unnoticed for months.

This project delivers a responsive, zero-backend web dashboard and interactive 3D WebXR visualizer that automatically computes running fuel efficiency, detects deterioration compared to a vehicle's early performance baseline, and alerts the transport manager immediately.

---

## 🚀 Quick Start Instructions

### Running Locally in Browser (No Server / No Database Needed)
1. Clone or navigate to the project directory:
   ```bash
   cd C:\Users\sahana\.gemini\antigravity\scratch\rural-vehicle-fuel-log
   ```
2. Open `index.html` directly in any web browser (Chrome, Edge, Firefox, Safari), or serve locally:
   ```bash
   npx serve . -p 8080
   ```
3. Open `http://localhost:8080` in your web browser.

### Running with Docker (Task 3)
1. Build the lightweight production Docker image:
   ```bash
   docker build -t rural-fuel-log .
   ```
2. Run the container mapping port 80:
   ```bash
   docker run -d -p 8080:80 --env-file .env.example --name rural-log-app rural-fuel-log
   ```
3. Access the containerized web app at `http://localhost:8080`.

---

## 📖 Field Dictionary & Data Schema (`data/trips.json`)

The dataset contains **40 realistic trip and fuel records** across 5 rural transport vehicles.

| Field Name | Type | Description | Example / Range |
| :--- | :--- | :--- | :--- |
| `record_id` | String | Unique record identifier | `"TRIP-1001"`, `"TRIP-AWK-001"` |
| `vehicle_no` | String | Panchayat vehicle registration number | `"TN-45-A-1024"`, `"TN-45-B-3001"` |
| `trip_date` | String (ISO) | Date of trip entry | `"2026-06-01"` |
| `start_km` | Number | Odometer reading at trip start (km) | `12000` |
| `end_km` | Number | Odometer reading at trip end (km) | `12150` |
| `distance` | Number | Distance traveled (`end_km - start_km`) | `150` |
| `fuel_litres` | Number / Null | Fuel purchased or consumed (Litres) | `12.50` (or `null` if receipt lost) |
| `driver` | String | Name of assigned driver | `"Raju Kumar"`, `"Raju Kumarr"` |
| `efficiency` | Number / Null | Distance divided by Fuel (`km/L`) | `12.0` (or `null` if uncomputable) |
| `notes` | String | Route & diagnostic observation notes | `"Grain transport to central warehouse"` |

---

## 🧮 Derived Figures & Calculation Logic

### 1. Trip Distance
$$\text{Distance (km)} = \text{end\_km} - \text{start\_km}$$

### 2. Fuel Efficiency
$$\text{Efficiency (km/L)} = \frac{\text{Distance (km)}}{\text{Fuel Litres (L)}}$$
*Note: If `fuel_litres` is missing (`null`) or `distance == 0`, efficiency is marked as `null` / uncomputable rather than returning `NaN`.*

### 3. Baseline & Deterioration Detection Algorithm
1. **Baseline Efficiency ($\text{Eff}_{\text{base}}$):** Mean efficiency of the first 2 chronological valid trips for a specific vehicle.
2. **Recent Efficiency ($\text{Eff}_{\text{recent}}$):** Mean efficiency of the latest 2 chronological valid trips for the vehicle.
3. **Deterioration Drop Percentage:**
   $$\text{Drop \%} = \frac{\text{Eff}_{\text{base}} - \text{Eff}_{\text{recent}}}{\text{Eff}_{\text{base}}} \times 100$$
4. **Alert Rule:** If $\text{Drop \%} \ge 10.0\%$, the vehicle status is flagged as **`DETERIORATED`** with a red pulsing badge.

---

## ✍️ Hand-Calculated Verification Proof (Task 5 Audit)

To prove mathematical accuracy:
- **Sample Record Tested:** `TRIP-1001` (Vehicle `TN-45-A-1024`)
- **Start Odometer:** `12,000 km`
- **End Odometer:** `12,150 km`
- **Distance Calculation:** $12,150 - 12,000 = 150\text{ km}$
- **Fuel Purchased:** $12.50\text{ Litres}$
- **Efficiency Calculation:**
  $$\text{Efficiency} = \frac{150\text{ km}}{12.50\text{ L}} = 12.00\text{ km/L}$$
- **Verification Verdict:** System dashboard displays **`12.0 km/L`**, matching manual hand calculation exactly.

---

## 🛠️ Step-by-Step Task Compliance Summary

- **Task 1 (Prepare Sample Data):** Created `data/trips.json` with 40 records, including awkward cases (`TRIP-AWK-001` missing fuel, similar driver names `Raju Kumar` / `Raju Kumarr`, and `TRIP-AWK-002` orphan zero-distance fuel log).
- **Task 2 (Build Main Screen):** Responsive dashboard with instant search, vehicle filter, status filter, and an explicit **`Showing X of 40 records`** counter badge.
- **Task 3 (Containerisation):** Optimized multi-stage `Dockerfile` (installing dependencies before copying source for docker build caching) and `.env.example`.
- **Task 4 (3D / WebXR Scene):** Three.js visualizer with display objects created **once** during startup, background 5-second interval data refresh, and telemetry billboards floating over vehicle markers.
- **Task 5 (Integration & Verification):** 2D HUD Fallback mode for non-XR devices, live FPS / object count performance overlay, and hand calculation proof.
- **Task 6 (Presentation & Submission):** Auto-generated 7-slide `presentation.pdf` saved in root directory.

---

## ⚡ SIH 2026 Level 2 - On-Spot Changes

### Change 1 — Environment Variable Read at Startup (8 Marks)
- **Setting Extracted:** `PANCHAYAT_NAME`
- **Implementation:** Container startup script (`docker-entrypoint.sh`) extracts `PANCHAYAT_NAME` from runtime environment variables at container boot and injects it into `env-config.js` prior to starting Nginx.
- **Verification Command:**
  ```bash
  docker build -t rural-fuel-log .
  docker run -d -p 8080:80 -e PANCHAYAT_NAME="Thanjavur District Panchayat Central" --name level2-q1 rural-fuel-log
  ```
- **Result:** Accessing `http://localhost:8080` displays `PANCHAYAT_NAME = "Thanjavur District Panchayat Central"` in the app header and Level 2 status banner at startup.

### Change 2 — Mounted Configuration Change without Image Rebuild (12 Marks)
- **Setting Extracted:** Mounted `config.json` containing `fuelPricePerLiter`, `deteriorationThresholdPercent`, and `maintenanceNotice`.
- **Implementation:** The application fetches `config.json` at runtime. Updating `config.json` on the host system or container volume immediately updates calculations live **WITHOUT rebuilding the Docker image**.
- **Verification Command:**
  ```bash
  # Run container with volume-mounted config.json
  docker run -d -p 8080:80 -v ${PWD}/config.json:/usr/share/nginx/html/config.json -e PANCHAYAT_NAME="Madurai Block" --name level2-q2 rural-fuel-log
  ```
- **Live Test:** Edit `"fuelPricePerLiter": 120.00` in `config.json` and refresh or click **"🔄 Reload Runtime Config"**. Fleet fuel cost metrics recalculate instantly without an image rebuild!


---

## 📄 Saved Slide Deck
The 7-slide PDF presentation is pre-compiled in the repository root as `presentation.pdf`. You can view or download it directly from the dashboard or repository.
