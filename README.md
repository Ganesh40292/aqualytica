# Aqualytica – AI-Powered Water Quality Intelligence Platform

Aqualytica is an enterprise-grade, cyber-themed, end-to-end water quality assessment platform. The system fuses multi-probe IoT hardware telemetry, an Eclipse Mosquitto MQTT message broker, a high-performance Java Spring Boot 3 REST middleware, a Python Flask Machine Learning microservice, and a glassmorphic React 19 analytical web dashboard with interactive 3D WebGL visualizations to provide real-time water safety monitoring, ML BIS limit compliance classification, and automated laboratory certification.

---

## 🌌 Platform Overview & Abstract

Access to safe, potable drinking water is a fundamental public health requirement. Conventional laboratory water testing protocols require hours or days of physical transit and incubation. Aqualytica overcomes these delays through an integrated hardware sensing node that continuously streams critical physical-chemical parameters—pH, Total Dissolved Solids (TDS), Turbidity, Temperature, and Electrical Conductivity—over both MQTT and HTTP REST channels.

Incoming telemetry is evaluated in real-time by a Scikit-Learn Random Forest Classifier backed by a deterministic WHO/BIS-10500 hybrid safety guardrail engine. Safety verdicts, predictive confidence scores, and calculated secondary metrics (Salinity, Hardness, and Carbonates) are rendered through an interactive cybernetic web dashboard featuring a 3D hydrodynamic WebGL entry animation, live hardware test triggers, real-time charts, and printable laboratory certificates.

---

## 🛠️ System Architecture

```mermaid
graph TD
    ESP32[ESP32 Hardware Sensing Node] -->|MQTT Publish :1883| Mosquitto[Eclipse Mosquitto MQTT Broker]
    ESP32 -->|HTTP REST Fallback :8080| SpringBoot[Spring Boot Backend API :8080]
    Mosquitto -->|Paho MQTT Client| SpringBoot
    SpringBoot -->|Hibernate JPA / HikariCP| Database[(Supabase PostgreSQL / MySQL)]
    SpringBoot -->|HTTP POST /predict| Flask[Flask ML API :5000]
    Flask -->|300-Tree RF + BIS/WHO Rules| SpringBoot
    React[React 19 + Vite Frontend :5200] -->|REST, Realtime & OAuth| SpringBoot
    SpringBoot -->|MQTT Command Publish| Mosquitto
    Mosquitto -->|MQTT Command Subscription| ESP32
```

The Aqualytica architecture operates across five synchronized subsystems:
1. **Hardware Layer (IoT & Embedded Firmware)**: An ESP32 microcontroller interfaces with diagnostic analog and digital water probes. Sensor signals undergo rolling-average digital noise filtering and outlier rejection before dispatching JSON payloads over MQTT (`aqualytica/sensors`) and HTTP REST.
2. **Message Broker Layer (MQTT)**: An Eclipse Mosquitto broker facilitates bidirectional, low-latency communication between the physical hardware and the backend, supporting instantaneous hardware trigger commands (`aqualytica/device/command`).
3. **Middleware Layer (Java Spring Boot 3)**: Coordinates data ingestion, OAuth2 authentication, rate limiting (1200ms throttle), PostgreSQL persistence via HikariCP, bidirectional MQTT bridging (`MqttHardwareService`), and inter-service dispatch to the ML engine.
4. **Machine Learning Layer (Python Flask)**: Executes a 300-tree Random Forest classifier (`max_depth=16`) paired with a deterministic domain safety guardrail engine when chemical or physical limits violate WHO or BIS 10500 standards (classifying water as `Within BIS Limit` or `Above BIS Limit`).
5. **Presentation Layer (React 19 + Vite)**: A clean glassmorphic user interface featuring a 3D Three.js WebGL entry screen, email/username and Google OAuth authentication with profile persistence, Supabase Realtime WebSocket streaming, live hardware test triggers, BIS-threshold-driven alerts, side-by-side sample comparison, and single-page print-ready Lab Test Certificates (`BIS IS 10500:2012`).

---

## 📂 Codebase Repository Structure

```
Major Project/
├── 01_Datasets/
│   └── README.md                # Water quality parameters dataset documentation
├── 02_Machine Learning/
│   ├── Notebooks/               # Model training notebooks & retrain scripts
│   ├── Saved Models/            # Production Random Forest model & Feature Scaler (.pkl)
│   ├── Training/                # Dataset sampling & ground-truth validation scripts
│   └── README.md                # ML evaluation metrics, cross-validation & comparative reports
├── 03_Backend/
│   ├── springboot-api/          # Java Spring Boot 3 CRUD, MQTT Service & Security Gateway
│   ├── python-ml-api/           # Flask ML inference microservice & WHO rule engine
│   └── README.md                # Backend architecture, gateways, and port mappings
├── 04_Frontend/
│   ├── water-quality-frontend/  # React 19 / Vite / TailwindCSS / Three.js client application
│   └── README.md                # Component documentation, UI themes, and assets
├── 05_ESP32/
│   ├── aqualytica_esp32_firmware/ # Production ESP32 Arduino firmware (.ino)
│   ├── firmware/                # Config headers and modular firmware stubs
│   ├── mosquitto.conf           # Eclipse Mosquitto LAN broker configuration
│   ├── start_mosquitto.bat      # Dedicated Mosquitto runner script
│   └── README.md                # Hardware pinouts, wiring diagrams, and calibration procedures
├── 06_Database/
│   └── README.md                # PostgreSQL / MySQL schemas, tables, and indices
├── 07_Research Papers/
│   └── README.md                # WHO & BIS reference standards, citations, and literature
├── 08_Documentation/
│   ├── Figures/                 # High-resolution architecture charts and comparison plots
│   ├── Screenshots/             # UI, ML service, and model artifact documentation figures
│   ├── Tables/                  # Evaluation metrics and model benchmark tables
│   └── README.md                # Project reports, block diagrams, and system specs
├── 09_Presentation/
│   └── README.md                # Project slide decks, presentation outlines, and review notes
├── 10_Utilities/
│   ├── mock_telemetry_sender.py # Hardware simulation and stress-testing utility
│   └── README.md                # Utility documentation and diagnostics guide
├── start_aqualytica.bat         # Master 1-click startup script for all 4 microservices
└── README.md                    # Root Documentation (This File)
```

---

## 🔌 Hardware Setup & Sensor Calibration

The Aqualytica sensing node is built around an ESP32 microcontroller interfacing with analog and digital sensor probes.

### Sensor Specifications & Calibration Math

#### 1. Analog pH Sensor Probe
- **Range**: `0.0 - 14.0 pH`
- **Output Voltage**: `0.0V - 3.3V` (scaled via voltage divider)
- **Calibration Protocol**:
  $$\text{pH} = 7.0 + \frac{V_{\text{neutral}} - V_{\text{read}}}{\text{slope}}$$
  Zero-point offset is tuned using standard calibration buffer solutions at `pH 4.01` and `pH 6.86`.

#### 2. Total Dissolved Solids (TDS) Probe
- **Range**: `0 - 1000 mg/L (ppm)`
- **Output Voltage**: `0.0V - 2.3V`
- **Temperature Compensation Protocol**:
  $$EC_{\text{compensated}} = \frac{EC_{\text{raw}}}{1 + 0.02 \times (T - 25.0)}$$
  $$\text{TDS} = 0.5 \times EC_{\text{compensated}}$$

#### 3. Optical Infrared Turbidity Sensor
- **Range**: `0 - 100 NTU`
- **Output Voltage**: `5.0V` to `3.3V` (inverse relationship: higher clarity yields higher light reception and voltage).
- **Polynomial Mapping Equation**:
  $$\text{Turbidity} = -1120.4 \times V_{\text{read}}^2 + 5742.3 \times V_{\text{read}} - 4352.9$$
  *(Clamped at $\ge 0.0\text{ NTU}$)*

#### 4. DS18B20 Digital Temperature Probe
- **Range**: `-55°C to +125°C`
- **Protocol**: Dallas 1-Wire serial communication via digital GPIO.
- **Accuracy**: $\pm 0.5^\circ\text{C}$ across active drinking water ranges.

### Hardware Connection & Pinout Table

| Sensor / Peripheral | Pin Name | ESP32 GPIO Port | Supply Voltage | Signal Type |
| :--- | :--- | :--- | :--- | :--- |
| **Analog pH Sensor** | Signal Out | `GPIO 34` (ADC1) | `3.3V` | Analog (0–3.3V) |
| **Turbidity Sensor** | Signal Out | `GPIO 35` (ADC1) | `5.0V` / Level Shifted | Analog (3.3–5.0V) |
| **Analog TDS Probe** | Signal Out | `GPIO 32` (ADC1) | `3.3V` | Analog (0–2.3V; `EC = TDS × 2.0 µS/cm`) |
| **DS18B20 Temp** | Data Out | `GPIO 4` (1-Wire + 4.7kΩ Pullup) | `3.3V` | Digital (1-Wire) |
| **16×2 I2C LCD (`0x27`)** | SDA / SCL | `GPIO 21` / `GPIO 22` | `5.0V` / `3.3V` | Digital (I2C) |
| **Status Indicator LEDs** | pH / Turb / Temp / TDS / Sys | `GPIO 12, 13, 14, 26, 27` | `3.3V` | Digital Out |

---

### ESP32 Firmware Execution Flow & Architecture

The production firmware located at [`05_ESP32/aqualytica_esp32_firmware/aqualytica_esp32_firmware.ino`](file:///d:/Projects/Major%20Project(Google%20Login)/Major%20Project/05_ESP32/aqualytica_esp32_firmware/aqualytica_esp32_firmware.ino) supports dual connectivity:
- **MQTT Connectivity**: Subscribes to `aqualytica/device/command` to receive on-demand live test triggers (`{"command":"TRIGGER_HARDWARE_TEST","requestId":"..."}`) and publishes reading frames to `aqualytica/sensors`.
- **HTTP REST Fallback**: Automatically posts periodic sensor packets to `http://<BACKEND_HOST>:8080/api/telemetry` if MQTT is unavailable.
- **Multi-Sample Smoothing**: Takes 20 consecutive ADC samples per pin with 10ms sampling delays, discards outliers, and computes the trimmed mean to prevent electrical noise spikes.

---

## 💾 Database Architecture

Aqualytica supports both **Supabase PostgreSQL** and **MySQL 8.0** via Spring Data JPA and Hibernate ORM.

### Entity Schemas

#### 1. Sensor Data Table (`sensor_data`)
Stores telemetry measurements streamed from the physical sensing node or simulated testing interfaces.
- `id` (BIGINT, Primary Key, Auto Increment)
- `ph` (DOUBLE PRECISION, Not Null)
- `temperature` (DOUBLE PRECISION, Not Null)
- `turbidity` (DOUBLE PRECISION, Not Null)
- `total_dissolved_solids` (DOUBLE PRECISION, Not Null)
- `conductivity` (DOUBLE PRECISION, Not Null)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default CURRENT_TIMESTAMP)

#### 2. Prediction History Table (`prediction_history`)
Logs inference records generated by the Random Forest Classifier and hybrid safety engine.
- `id` (BIGINT, Primary Key, Auto Increment)
- `sensor_data_id` (BIGINT, Foreign Key referencing `sensor_data.id`, ON DELETE CASCADE)
- `prediction` (VARCHAR(50), Safety status: `Within BIS Limit` or `Above BIS Limit`)
- `confidence` (DOUBLE PRECISION, Model probability confidence: `0.0` to `100.0`)
- `predicted_at` (TIMESTAMP WITH TIME ZONE, Default CURRENT_TIMESTAMP)

#### 3. Users Table (`users`)
Stores registered application accounts with BCrypt-hashed passwords.
- `id` (BIGINT, Primary Key, Auto Increment)
- `username` (VARCHAR(50), Not Null, Unique)
- `email` (VARCHAR(100), Not Null, Unique)
- `password` (VARCHAR(100), Not Null, BCrypt hash)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default CURRENT_TIMESTAMP)

### DDL Schema Initialization (PostgreSQL / Supabase)
```sql
CREATE TABLE IF NOT EXISTS sensor_data (
    id BIGSERIAL PRIMARY KEY,
    ph DOUBLE PRECISION NOT NULL,
    temperature DOUBLE PRECISION NOT NULL,
    turbidity DOUBLE PRECISION NOT NULL,
    total_dissolved_solids DOUBLE PRECISION NOT NULL,
    conductivity DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS prediction_history (
    id BIGSERIAL PRIMARY KEY,
    sensor_data_id BIGINT UNIQUE REFERENCES sensor_data(id) ON DELETE CASCADE,
    prediction VARCHAR(50) NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    predicted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

ALTER PUBLICATION supabase_realtime ADD TABLE sensor_data;
ALTER PUBLICATION supabase_realtime ADD TABLE prediction_history;
```

---

## 🧠 Machine Learning Engine & Model Comparative Study

The potability classification core utilizes a high-precision Random Forest ensemble combined with domain-specific drinking water guardrails.

### Model Evaluation Benchmark Matrix
Models were trained and evaluated on 10,000 stratified ground-truth samples (`80% Train / 20% Independent Test`, Stratified 5-Fold Cross Validation) calibrated against WHO and Indian Standard BIS IS 10500:2012 limits:

| Model Candidate | Accuracy | F1-Score | Selection Status |
| :--- | :--- | :--- | :--- |
| **Decision Tree (CART)** | `75.30%` | `0.820` | Rejected (Higher variance) |
| **Logistic Regression** | `78.40%` | `0.852` | Rejected (Linear boundary underfitting) |
| **Gaussian Naive Bayes** | `80.40%` | `0.865` | Rejected (Feature independence assumption) |
| **K-Nearest Neighbors (KNN)** | `81.05%` | `0.871` | Rejected (Distance scaling latency) |
| **Random Forest (Production)** | **82.60%** | **0.887** | **Approved (89.06% Precision, 88.36% Recall, 76.46% ROC-AUC)** |

### Production Random Forest Hyperparameters
- **Estimators (`n_estimators`)**: `300` decision trees
- **Maximum Depth (`max_depth`)**: `16` levels
- **Split Quality Criterion**: `gini` impurity
- **Class Weighting (`class_weight`)**: `balanced`
- **Random Seed (`random_state`)**: `42`
- **Scaled Features (5 parameters)**: `pH`, `Temperature`, `Turbidity`, `Total Dissolved Solids`, `Conductivity` (derived via `EC = TDS × 2.0 µS/cm`)

### 🛡️ Hybrid Safety Guardrail Engine
To prevent false-positive classifications on hazardous samples, incoming vectors pass through a deterministic two-stage evaluation pipeline:
1. **Machine Learning Classifier**: Generates statistical classification probabilities from the 300-tree Random Forest ensemble.
2. **Domain-Rule Safety Overrides**: Hard physical-chemical thresholds enforced in `app.py`:
   - Hazardous pH: $\text{pH} < 6.5$ or $\text{pH} > 8.5$
   - Critical Turbidity: $\text{Turbidity} > 5.0\text{ NTU}$
   - Excessive Dissolved Solids: $\text{TDS} > 1000.0\text{ mg/L}$
   - High Electrical Conductivity: $\text{Conductivity} > 1500.0\text{ µS/cm}$
   - Out-of-Range Temperature: $T < 0.0^\circ\text{C}$ or $T > 50.0^\circ\text{C}$

Any critical threshold breach overrides the verdict to **Above BIS Limit** with confidence $\ge 96.0\%$.

---

## 🖥️ Web Dashboard Client Portal

Built with React 19, Vite, and TailwindCSS, the Aqualytica portal offers a cybersecurity-inspired glassmorphic interface with high-performance real-time analytics.

### 🌟 Interactive Front-End Features

#### 1. 3D Hydrodynamic Entry Animation (`InitialLoader.jsx`)
- Built using Three.js and custom GLSL vertex shaders with centered Aqualytica vector branding and dual orbiting telemetry rings.
- Routes unauthenticated visitors via **`Enter Sign In / Workspace`** to `/login` (and authenticated users directly to the Workspace Dashboard).

#### 2. Authentication, Google OAuth & Profile Persistence (`AuthPage.jsx`, `SocialButtons.jsx`, `Profile.jsx`)
- Database-backed email/username login (`POST /api/auth/login`) and user registration (`POST /api/auth/register`) with BCrypt password hashing.
- Google Identity Services Sign-In (`POST /api/auth/google`) with automatic origin check and contextual whitelisting notice when `window.location.origin` is unauthorized.
- Dedicated Profile management (`PUT /api/auth/profile` & `PUT /api/auth/password`) for updating account username and changing passwords.

#### 3. Settings-Driven BIS Threshold Alerts & Live Stream (`Navbar.jsx`, `RegulatoryThresholdsTab.jsx`, `Telemetry.jsx`)
- Evaluates incoming Supabase Realtime rows (`useSupabaseRealtime.js` with unique per-instance channels) and recent records against active `Strict Acceptable Limit Only` or `Dual-Tier BIS Limit` rules configured in Settings.
- Surfaces live alerts inside the Navbar Notification Bell with severity indicators, optional Web Audio alert chimes, and Browser Notification support.
- Live Telemetry (`/telemetry`) displays real-time Recharts stream graphs with `10px` axis ticks, calculated parameters, and hardware status.

#### 4. Side-by-Side Sample Comparison & Modern Laboratory Test Certificate (`HistoryTable.jsx`, `SampleComparisonModal.jsx`, `exportUtils.js`)
- Filterable Record Ledger (`/history`) allows selecting up to 2 samples to open an interactive comparison modal showing absolute delta (`B - A`), percentage change, BIS status checks, and water usage suitability shifts.
- One-click **TEST CERTIFICATE** print export conforms to `BIS IS 10500:2012` with standardized `IS 3025` test protocols, single-page tabular layout, and laboratory sign-off blocks.

#### 5. Interactive Water Analysis, BIS Reference & Liquid Wave Cards (`Prediction.jsx`, `BisStandards.jsx`, `LiquidWaveCard.jsx`)
- Dual-layered canvas sine wave cards dynamically reflect normalized sensor readings with status-based color transitions.
- Live hardware trigger (`POST /api/telemetry/trigger-test`), `/model-info` 300-tree Random Forest diagnostics, and concise `BIS Standards`, `Analytics`, `Error Console`, `About System`, and `Handbook` pages.

---

## 📡 REST & MQTT API Documentation

### 1. Spring Boot API Gateway (`springboot-api`, Port `8080`)

#### Trigger Live Hardware Sensor Test
- **Endpoint**: `POST /api/telemetry/trigger-test`
- **Description**: Publishes an immediate test command over MQTT to the connected ESP32, captures the telemetry response, runs ML inference, saves the record, and returns full test results.
- **Response**:
  ```json
  {
    "success": true,
    "source": "HARDWARE_ESP32",
    "reading": {
      "ph": 7.35,
      "temperature": 24.1,
      "turbidity": 1.20,
      "totalDissolvedSolids": 185.0,
      "conductivity": 370.0
    },
    "prediction": "Within BIS Limit",
    "confidence": 98.4,
    "calculatedParameters": {
      "salinity": 0.09,
      "hardness": 125.0,
      "carbonates": 45.0
    },
    "timestamp": "2026-11-17T14:30:00.000Z"
  }
  ```

#### Post Sensor Telemetry Packet
- **Endpoint**: `POST /api/telemetry`
- **Request Body**:
  ```json
  {
    "ph": 7.35,
    "temperature": 23.4,
    "turbidity": 1.45,
    "totalDissolvedSolids": 210.0,
    "conductivity": 420.0
  }
  ```
- **Response**: `200 OK` (Saved entity with database ID and timestamp)

#### Authentication & Profile Endpoints (`AuthController`)
- `POST /api/auth/register` — Register a new user with username, email, and BCrypt-hashed password.
- `POST /api/auth/login` — Authenticate via email or username and password.
- `POST /api/auth/google` — Authenticate using Google Identity ID tokens.
- `PUT /api/auth/profile` — Persist updated username for an existing account.
- `PUT /api/auth/password` — Verify current password and update password hash.

#### Batch Ingestion & Paginated History (`PredictionController`, `HistoryController`, `DashboardController`, `HealthController`)
- `POST /api/telemetry/batch` — Ingest an array of telemetry readings in one call.
- `GET /api/dashboard` — Fetch aggregated summary statistics and recent classifications.
- `GET /api/history` / `GET /api/history/recent` / `GET /api/history/page` — Retrieve full, recent, or paginated history records.
- `GET /api/health` — Backend API readiness check.

#### Fetch ESP32 Hardware Status
- **Endpoint**: `GET /api/esp32/status`
- **Response**:
  ```json
  {
    "isOnline": true,
    "lastSeenSecondsAgo": 4,
    "lastReading": {
      "ph": 7.35,
      "temperature": 23.4,
      "turbidity": 1.45,
      "totalDissolvedSolids": 210.0,
      "conductivity": 420.0
    }
  }
  ```

---

### 2. Eclipse Mosquitto MQTT Broker (Port `1883`)

| Topic | Publisher | Subscriber | Payload Format | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `aqualytica/sensors` | ESP32 Hardware | Spring Boot Backend | JSON Object | Continuous multi-sensor telemetry stream |
| `aqualytica/device/command` | Spring Boot Backend | ESP32 Hardware | JSON Command | Remote hardware test dispatch (`TRIGGER_HARDWARE_TEST`) |

---

### 3. Python ML Microservice Gateway (`python-ml-api`, Port `5000`)

#### Run Potability Inference
- **Endpoint**: `POST /predict`
- **Request Body**:
  ```json
  {
    "ph": 7.20,
    "temperature": 22.5,
    "turbidity": 0.80,
    "totalDissolvedSolids": 180.0,
    "conductivity": 350.0
  }
  ```
- **Response**:
  ```json
  {
    "prediction": "Within BIS Limit",
    "confidence": 98.2,
    "guardrail_applied": false
  }
  ```

#### Model Info & Feature Importance Check
- **Endpoint**: `GET /model-info`
- **Response**: Active `RandomForestClassifier` metadata (`300` trees), live `feature_importances_`, evaluation metrics (`82.60%` accuracy), and hardware derivation notes (`EC = TDS * 2.0 uS/cm`).

#### Health Status Check
- **Endpoint**: `GET /health`
- **Response**: `{"status": "UP", "model_loaded": true, "scaler_loaded": true, "service": "Aqualytica-ML-Engine"}`

---

## 🚀 Installation & Rapid Deployment Guide

### Prerequisites
- **Java Platform**: OpenJDK 21 or higher
- **Python Runtime**: Python 3.10+ (with `pip`)
- **Node.js Environment**: Node 18+ (with `npm`)
- **MQTT Broker**: Eclipse Mosquitto 2.x
- **Database Engine**: PostgreSQL (Supabase) or MySQL 8.0+

---

### ⚡ Quick Start: 1-Click Launch All Services

A master execution batch script is provided at the root of the project to dispatch all four microservices in designated terminal sessions:

```bat
start_aqualytica.bat
```

This launches:
1. **Eclipse Mosquitto Broker** on `0.0.0.0:1883`
2. **Python Flask ML API** on `127.0.0.1:5000`
3. **Java Spring Boot API** on `0.0.0.0:8080`
4. **React Development Client** on `http://localhost:5200/`

---

### Manual Step-by-Step Setup

#### 1. Start the Mosquitto MQTT Broker
```bash
"C:\Program Files\mosquitto\mosquitto.exe" -c "05_ESP32\mosquitto.conf" -v
```

#### 2. Start the Python ML API Server
```bash
cd "03_Backend/python-ml-api"
pip install -r requirements.txt
python app.py
```

#### 3. Start the Spring Boot API Server
```bash
cd "03_Backend/springboot-api"
./mvnw spring-boot:run
```

#### 4. Start the React Frontend Portal
```bash
cd "04_Frontend/water-quality-frontend"
npm install
npm run dev
```
Open **`http://localhost:5200/`** in your browser.

---

## 🧪 Testing Verification Protocol

The platform has been validated end-to-end using representative ground-truth scenarios:

### 1. Test Case: Safe Municipal Drinking Water
- **Input Telemetry**: pH: `7.20`, Temp: `22.5°C`, Turbidity: `0.80 NTU`, TDS: `180.0 mg/L`, Conductivity: `350.0 µS/cm`
- **Result**: **WITHIN BIS LIMIT** (WQS: 100/100, "Extremely Good", ~98.4% Confidence)

### 2. Test Case: Acidic / Industrial Contamination
- **Input Telemetry**: pH: `5.20`, Temp: `27.4°C`, Turbidity: `7.20 NTU`, TDS: `680.0 mg/L`, Conductivity: `1250.0 µS/cm`
- **Result**: **ABOVE BIS LIMIT** (Deterministic WHO/BIS safety override, 99.8% Confidence)

---

## 🔄 Recent Upgrades & Platform Enhancements

Aqualytica has recently received major structural, regulatory, and performance improvements:
1. **BIS IS 10500:2012 Compliance Terminology Transition**:
   - Replaced binary "Potable / Not Potable" labels across all four tiers (Flask ML API, Spring Boot JPA queries, React UX, and Lab Certificates) with scientifically accurate, defensible **"Within BIS Limit"** and **"Above BIS Limit"** classifications. This accurately reflects the scope of 5 physicochemical measuring parameters without overreaching into unmeasured microbiological claims.
2. **SI Units Typographic Precision & Calibration**:
   - Standardized scientific SI unit formatting across all dashboard wave cards, badges, and analytical tooltips (`pH`, `NTU`, `mg/L`, `°C`, `µS/cm`), eliminating CSS case distortion that previously displayed units in awkward all-caps.
3. **MQTT Hardware Bridge & Live Testing Pipeline**:
   - Integrated Eclipse Mosquitto broker configuration (`05_ESP32/mosquitto.conf`) and created `MqttHardwareService` in Spring Boot for bidirectional pub/sub communication with the ESP32 node on LAN IP (`10.46.212.112:1883`).
   - Built the `POST /api/telemetry/trigger-test` endpoint and `HardwareTestResult` React interface for instant on-demand hardware testing with automatic retry, timeout protection, and hardware fault isolation.
4. **Interactive 3D WebGL Hydrodynamic Entry Animation**:
   - Built a Three.js WebGL canvas featuring fluid particle displacement, dual orbiting telemetry rings, centered Aqualytica logo badge, and direct Sign-In / Workspace entry routing.
5. **WHO/BIS-10500 Ground-Truth Model Retraining & Hybrid Safety Engine**:
   - Calibrated 10,000 stratified ground-truth samples (`80% Train / 20% Independent Test`), achieving `82.60%` test accuracy (`89.06%` precision, `88.71%` F1-score) with a 300-tree `RandomForestClassifier` (`max_depth=16`).
   - Implemented deterministic domain-rule safety overrides enforcing WHO and BIS IS 10500:2012 limits.
6. **Real Backend Authentication, Google OAuth Fallback & Profile Persistence**:
   - Connected `LoginForm.jsx`, `RegisterForm.jsx`, and `Profile.jsx` to Spring Boot `/api/auth/*` endpoints (`login`, `register`, `google`, `profile`, `password`) and added automatic `window.location.origin` fallback notices on Google OAuth errors.
7. **BIS Threshold-Driven Alert Bell & Supabase Realtime Isolation**:
   - Replaced static mock navbar logs with live BIS rule evaluation linked to Settings (`Strict Acceptable Limit Only` vs `Dual-Tier BIS Limit`) and isolated `useSupabaseRealtime.js` WebSocket channels per component instance using `useId()`.
8. **Side-by-Side Sample Comparison & Modern Lab Test Certificate**:
   - Added `SampleComparisonModal.jsx` in the Record Ledger to compare any two samples (`Delta (B - A)`, `% Change`, BIS compliance, suitability shift) and redesigned the print certificate as a crisp single-page `BIS IS 10500:2012` / `IS 3025` laboratory test report.
9. **UI Decluttering, 3D Entry Refresh & Codebase Cleanup**:
   - Streamlined Dashboard, BIS Standards, Settings, Water Analysis, Analytics, and 3D WebGL Intro (`Enter Sign In / Workspace`), upgraded Telemetry Recharts axis legibility (`10px`), and removed unreferenced frontend modules, starter template files, and temporary test artifacts.
10. **Master 1-Click Launch Orchestration & Security Hygiene**:
    - Provided `start_aqualytica.bat` for simultaneous microservice startup alongside repository-wide `.gitignore` protections for local `.env` files, credentials, and cache directories.

---

## 👥 Developer Contribution Guidelines

### Branching Policy
- **main**: Production-ready, verified codebase.
- **development**: Feature staging and integration branch.
- **feature/**: Isolated task branches (e.g., `feature/mqtt-qos-tuning`).

### Local Verification Checklist
Before submitting a pull request:
1. Build the React frontend: `npm run build` (verify zero syntax or packaging errors).
2. Compile the backend: `./mvnw compile` (verify zero Java compiler errors).
3. Test ML inference: `python -m unittest` or test endpoint execution on port 5000.

---

## 🔮 Future Roadmap & Scalability
- **LoRaWAN Integration**: Extending physical sensor range up to 10 kilometers for rural watershed monitoring.
- **Edge ML Deployment**: Compiling lightweight TensorFlow Lite models directly onto ESP32-S3 microcontrollers for edge classification.
- **Mobile Companion App**: React Native client with push notifications for critical contamination alerts.

---

<p align="center">
  <img src="https://img.shields.io/badge/Aqualytica-Water_Quality_Intelligence-00f0ff?style=for-the-badge&logo=water&logoColor=white" alt="Aqualytica Badge" />
  <img src="https://img.shields.io/badge/Built_With-Spring_Boot_3_%7C_React_19_%7C_MQTT_%7C_Python_ML-00e676?style=for-the-badge" alt="Tech Stack Badge" />
</p>

<p align="center">
  Developed with ❤️ for the Major Engineering Project. <br />
  <strong>Aqualytica Portal © 2026</strong>. All Rights Reserved.
</p>
