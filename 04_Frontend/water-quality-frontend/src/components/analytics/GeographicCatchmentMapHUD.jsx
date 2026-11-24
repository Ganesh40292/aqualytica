import { useState, useMemo, useEffect } from "react";
import {
  MapPin,
  Radio,
  Activity,
  Layers,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Play,
  RotateCcw,
  Info,
  Droplets,
  Gauge,
  Sliders,
  CheckCircle2,
  XCircle,
  Clock,
  Compass
} from "lucide-react";
import { useSimulation } from "../../context/SimulationContext";
import { useToast } from "../../context/ToastContext";
import { playSplashChime, playWarningChime } from "../../utils/audioHelper";

/**
 * GeographicCatchmentMapHUD
 * Multi-Station Geographic Catchment & Water Distribution GIS Grid HUD
 *
 * Simulates a municipal water district network with 5 spatial monitoring stations:
 *  - Station 1: Central Water Treatment Plant (Primary ESP32 Node - Live Telemetry)
 *  - Station 2: North Ridge Municipal Reservoir
 *  - Station 3: Industrial Catchment Downstream Outfall
 *  - Station 4: Community Distribution Terminal (Sector 12)
 *  - Station 5: Raw River Intake Basin (Upstream Source)
 *
 * Includes:
 *  - Real-time station telemetry inspection
 *  - Hydraulic transit pipeline delays
 *  - Upstream Chemical Spill Plume Propagation Simulator (Early automated SCADA shutoff valve)
 *  - 100% Pointy Corners (rounded-none)
 */
const GeographicCatchmentMapHUD = () => {
  const toast = useToast();
  const { isSimulating, simulatedRecord } = useSimulation();

  const [selectedStationId, setSelectedStationId] = useState("st_01");
  const [plumeSimActive, setPlumeSimActive] = useState(false);
  const [plumeStage, setPlumeStage] = useState(0); // 0 = idle, 1 = River Basin breach, 2 = Intake reached, 3 = Treatment Plant SCADA valve isolated

  // Station 1 parameters linked to live/simulation
  const st01Params = useMemo(() => {
    if (isSimulating && simulatedRecord) {
      return {
        ph: Number(simulatedRecord.ph ?? 7.2),
        turbidity: Number(simulatedRecord.turbidity ?? 0.8),
        tds: Number(simulatedRecord.totalDissolvedSolids ?? 210),
        temp: Number(simulatedRecord.temperature ?? 24.0),
        ec: Number(simulatedRecord.conductivity ?? (Number(simulatedRecord.totalDissolvedSolids ?? 210) * 2.0)),
        status: simulatedRecord.isSafe ? "POTABLE" : "BREACH"
      };
    }
    return {
      ph: 7.20,
      turbidity: 0.80,
      tds: 210,
      temp: 24.0,
      ec: 420,
      status: "POTABLE"
    };
  }, [isSimulating, simulatedRecord]);

  // Stations definitions
  const stations = useMemo(() => [
    {
      id: "st_01",
      code: "ST-01",
      name: "Central Water Treatment Plant",
      type: "Primary IoT Hardware Hub",
      coords: "28.6139° N, 77.2090° E",
      elevation: "216 m",
      distance: "0.0 km (Reference Datum)",
      flowRate: "1,420 L/min",
      pressure: "4.2 bar",
      ph: st01Params.ph,
      turbidity: st01Params.turbidity,
      tds: st01Params.tds,
      temp: st01Params.temp,
      ec: st01Params.ec,
      status: st01Params.status === "POTABLE" ? "OPTIMAL" : "CRITICAL",
      valve: plumeStage >= 3 ? "AUTO-ISOLATED (CLOSED)" : "NORMAL (OPEN)",
      classGrade: st01Params.status === "POTABLE" ? "Class A (Drinking)" : "Class D (Non-Potable)",
      isLiveHardware: true
    },
    {
      id: "st_02",
      code: "ST-02",
      name: "North Ridge Elevated Reservoir",
      type: "Municipal Gravity Storage",
      coords: "28.6412° N, 77.1950° E",
      elevation: "248 m",
      distance: "4.2 km North",
      flowRate: "850 L/min",
      pressure: "5.1 bar",
      ph: 7.35,
      turbidity: 0.45,
      tds: 185,
      temp: 22.8,
      ec: 370,
      status: "OPTIMAL",
      valve: "NORMAL (OPEN)",
      classGrade: "Class A (Drinking)",
      isLiveHardware: false
    },
    {
      id: "st_03",
      code: "ST-03",
      name: "Downstream Industrial Outfall",
      type: "Effluent Boundary Station",
      coords: "28.5820° N, 77.2410° E",
      elevation: "198 m",
      distance: "7.8 km South-East",
      flowRate: "620 L/min",
      pressure: "3.6 bar",
      ph: 6.20,
      turbidity: 3.40,
      tds: 640,
      temp: 27.5,
      ec: 1280,
      status: "WARNING",
      valve: "MONITORED (THROTTLED 40%)",
      classGrade: "Class C (Industrial Irrigation)",
      isLiveHardware: false
    },
    {
      id: "st_04",
      code: "ST-04",
      name: "Community Terminal (Sector 12)",
      type: "Municipal Residential End-Point",
      coords: "28.6290° N, 77.2650° E",
      elevation: "205 m",
      distance: "9.4 km East",
      flowRate: "1,100 L/min",
      pressure: "3.2 bar",
      ph: 7.25,
      turbidity: 0.65,
      tds: 225,
      temp: 23.5,
      ec: 450,
      status: "OPTIMAL",
      valve: "NORMAL (OPEN)",
      classGrade: "Class A (Drinking)",
      isLiveHardware: false
    },
    {
      id: "st_05",
      code: "ST-05",
      name: "Raw River Intake Basin",
      type: "Surface Source Inflow",
      coords: "28.6850° N, 77.1680° E",
      elevation: "235 m",
      distance: "12.1 km Upstream",
      flowRate: "2,800 L/min",
      pressure: "2.1 bar",
      ph: plumeStage >= 1 ? 4.10 : 7.60,
      turbidity: plumeStage >= 1 ? 14.5 : 2.80,
      tds: plumeStage >= 1 ? 1450 : 340,
      temp: 25.2,
      ec: plumeStage >= 1 ? 2900 : 680,
      status: plumeStage >= 1 ? "CRITICAL BREACH" : "NOMINAL RUNOFF",
      valve: "RAW INTAKE (OPEN)",
      classGrade: plumeStage >= 1 ? "Class E (Toxic Breach)" : "Class B (Conventional Raw)",
      isLiveHardware: false
    }
  ], [st01Params, plumeStage]);

  const activeStation = useMemo(() => {
    return stations.find((s) => s.id === selectedStationId) || stations[0];
  }, [stations, selectedStationId]);

  // Contaminant plume simulation runner
  const runPlumeSimulation = () => {
    if (plumeSimActive) return;
    setPlumeSimActive(true);
    setPlumeStage(1);
    playWarningChime();
    toast.showWarning("SIMULATION: Chemical contaminant spill detected at Station 05 (Raw River Basin)");

    // Stage 2: Plume travels down river
    setTimeout(() => {
      setPlumeStage(2);
      toast.showWarning("SIMULATION: Contaminant plume approaching Station 01 Intake (Transit: 38 min)");
    }, 2500);

    // Stage 3: SCADA Early Automated Valve Isolation
    setTimeout(() => {
      setPlumeStage(3);
      playSplashChime();
      toast.showSuccess("SCADA AUTOMATION: Intake Valve 01 closed. Contamination successfully isolated!");
    }, 5000);

    // Reset after demonstration
    setTimeout(() => {
      setPlumeStage(0);
      setPlumeSimActive(false);
      toast.showInfo("Plume simulation concluded. Normal hydraulic telemetry restored.");
    }, 10000);
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-500" />

      {/* ═══ HEADER & SIMULATOR BUTTON (POINTY) ═══ */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-4 border-b border-slate-800">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-none bg-blue-950/80 border border-blue-800 text-blue-400 font-mono text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
              <Compass size={13} className="text-blue-400" />
              Catchment Hydrology & GIS Grid
            </span>
            <span className="px-2.5 py-0.5 rounded-none bg-emerald-950/80 border border-emerald-800 text-emerald-400 font-mono text-[11px]">
              5 Distributed SCADA Monitoring Stations
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
            Multi-Station Geographic Catchment & Water Distribution GIS Grid
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-medium max-w-3xl leading-relaxed">
            Geospatial hydraulic network tracking water quality transitions, transit delays, and pressure contours across municipal river intakes, gravity reservoirs, and distribution terminals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={runPlumeSimulation}
            disabled={plumeSimActive}
            className="flex items-center gap-2 px-4 py-2.5 rounded-none bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-mono font-black uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(245,158,11,0.25)] border border-amber-400/50 cursor-pointer disabled:opacity-50"
          >
            <Play size={14} className={plumeSimActive ? "animate-spin" : ""} />
            <span>{plumeSimActive ? `Simulating Plume (Stage ${plumeStage}/3)...` : "Simulate Chemical Spill Plume"}</span>
          </button>
        </div>
      </div>

      {/* ═══ GEOSPATIAL VECTOR MAP & STATIONS GRID (POINTY) ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Vector Topological Catchment Canvas */}
        <div className="lg:col-span-2 bg-slate-950/80 border border-slate-800 p-5 rounded-none space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-850 pb-2">
            <span className="uppercase font-bold text-slate-300 flex items-center gap-1.5">
              <MapPin size={13} className="text-cyan-400" />
              Catchment Topological Network Schematic
            </span>
            <span>Click any station marker to inspect live telemetry</span>
          </div>

          {/* SVG Network Schematic */}
          <div className="relative w-full h-[320px] bg-slate-900/50 border border-slate-850 rounded-none overflow-hidden flex items-center justify-center">
            {/* Grid background lines */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:24px_24px]" />

            {/* SVG Connecting Flow Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {/* ST-05 -> ST-01 (River inflow) */}
              <line x1="20%" y1="25%" x2="50%" y2="50%" stroke="#0284c7" strokeWidth="3" strokeDasharray="6,4" className="animate-pulse" />
              {/* ST-01 -> ST-02 (Plant to Reservoir) */}
              <line x1="50%" y1="50%" x2="75%" y2="25%" stroke="#06b6d4" strokeWidth="2.5" />
              {/* ST-01 -> ST-03 (Plant to Industrial Outfall) */}
              <line x1="50%" y1="50%" x2="35%" y2="80%" stroke="#f59e0b" strokeWidth="2" strokeDasharray="4,4" />
              {/* ST-02 -> ST-04 (Reservoir to Residential Terminal) */}
              <line x1="75%" y1="25%" x2="80%" y2="75%" stroke="#10b981" strokeWidth="3" />
            </svg>

            {/* Station 05: Raw River Intake (Top Left) */}
            <div
              onClick={() => setSelectedStationId("st_05")}
              className={`absolute top-[20%] left-[16%] cursor-pointer p-2 rounded-none border transition-all text-center ${
                selectedStationId === "st_05"
                  ? "bg-slate-900 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.4)] scale-105 z-20"
                  : "bg-slate-950/90 border-slate-700 hover:border-slate-500 z-10"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                <span className={`w-2 h-2 rounded-none ${plumeStage >= 1 ? "bg-red-500 animate-ping" : "bg-blue-400"}`} />
                <span className="text-white">ST-05 (River Intake)</span>
              </div>
              <span className="text-[9px] font-mono text-slate-400 block mt-0.5">Elev: 235m • 2800 L/m</span>
            </div>

            {/* Station 01: Central Water Treatment Plant (Center) */}
            <div
              onClick={() => setSelectedStationId("st_01")}
              className={`absolute top-[44%] left-[42%] cursor-pointer p-2.5 rounded-none border transition-all text-center ${
                selectedStationId === "st_01"
                  ? "bg-slate-900 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)] scale-110 z-20"
                  : "bg-slate-950/90 border-cyan-700 hover:border-cyan-400 z-10"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-xs font-black">
                <span className="w-2.5 h-2.5 rounded-none bg-emerald-400 animate-pulse" />
                <span className="text-cyan-300">ST-01 (WTP Hub) [LIVE ESP32]</span>
              </div>
              <span className="text-[10px] font-mono text-slate-300 block mt-0.5">Primary SCADA Datum • 4.2 bar</span>
            </div>

            {/* Station 02: North Ridge Reservoir (Top Right) */}
            <div
              onClick={() => setSelectedStationId("st_02")}
              className={`absolute top-[18%] left-[70%] cursor-pointer p-2 rounded-none border transition-all text-center ${
                selectedStationId === "st_02"
                  ? "bg-slate-900 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.4)] scale-105 z-20"
                  : "bg-slate-950/90 border-slate-700 hover:border-slate-500 z-10"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                <span className="w-2 h-2 rounded-none bg-cyan-400" />
                <span className="text-white">ST-02 (Ridge Reservoir)</span>
              </div>
              <span className="text-[9px] font-mono text-slate-400 block mt-0.5">Elev: 248m • +4.2 km</span>
            </div>

            {/* Station 03: Industrial Outfall (Bottom Left) */}
            <div
              onClick={() => setSelectedStationId("st_03")}
              className={`absolute top-[72%] left-[28%] cursor-pointer p-2 rounded-none border transition-all text-center ${
                selectedStationId === "st_03"
                  ? "bg-slate-900 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.4)] scale-105 z-20"
                  : "bg-slate-950/90 border-slate-700 hover:border-slate-500 z-10"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                <span className="w-2 h-2 rounded-none bg-amber-400" />
                <span className="text-white">ST-03 (Industrial Outfall)</span>
              </div>
              <span className="text-[9px] font-mono text-slate-400 block mt-0.5">Elev: 198m • TDS: 640</span>
            </div>

            {/* Station 04: Community Terminal (Bottom Right) */}
            <div
              onClick={() => setSelectedStationId("st_04")}
              className={`absolute top-[68%] left-[72%] cursor-pointer p-2 rounded-none border transition-all text-center ${
                selectedStationId === "st_04"
                  ? "bg-slate-900 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)] scale-105 z-20"
                  : "bg-slate-950/90 border-slate-700 hover:border-slate-500 z-10"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                <span className="w-2 h-2 rounded-none bg-emerald-400" />
                <span className="text-white">ST-04 (Sector 12 Terminal)</span>
              </div>
              <span className="text-[9px] font-mono text-slate-400 block mt-0.5">Elev: 205m • 1100 L/m</span>
            </div>
          </div>

          {/* Network Transit Schedule */}
          <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
            <div className="bg-slate-900/80 p-2 border border-slate-850">
              <span className="text-[10px] text-slate-500 block">Intake $\to$ WTP Transit</span>
              <span className="text-cyan-300 font-bold">38 min (Hydraulic delay)</span>
            </div>
            <div className="bg-slate-900/80 p-2 border border-slate-850">
              <span className="text-[10px] text-slate-500 block">WTP $\to$ Ridge Reservoir</span>
              <span className="text-teal-300 font-bold">18 min (Pumping main)</span>
            </div>
            <div className="bg-slate-900/80 p-2 border border-slate-850">
              <span className="text-[10px] text-slate-500 block">Ridge $\to$ Sector 12</span>
              <span className="text-emerald-300 font-bold">25 min (Gravity flow)</span>
            </div>
          </div>
        </div>

        {/* Right Col: Selected Station SCADA Telemetry Inspector */}
        <div className="bg-slate-950/90 border border-slate-800 p-5 rounded-none space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono font-black text-cyan-400 bg-cyan-950/60 border border-cyan-800 px-2 py-0.5 uppercase">
                  {activeStation.code} • {activeStation.type}
                </span>
                <h3 className="text-base font-black text-white mt-1.5 font-mono">
                  {activeStation.name}
                </h3>
                <span className="text-[11px] font-mono text-slate-400 block">{activeStation.coords}</span>
              </div>

              <span
                className={`px-2.5 py-1 text-[10px] font-mono font-black uppercase rounded-none border ${
                  activeStation.status === "OPTIMAL"
                    ? "bg-emerald-950/80 border-emerald-800 text-emerald-300"
                    : activeStation.status === "WARNING"
                    ? "bg-amber-950/80 border-amber-800 text-amber-300"
                    : "bg-red-950/80 border-red-800 text-red-300 animate-pulse"
                }`}
              >
                {activeStation.status}
              </span>
            </div>

            {/* Hydraulic Parameters Strip */}
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="bg-slate-900/90 p-2.5 border border-slate-850">
                <span className="text-[10px] text-slate-500 block uppercase">Hydraulic Elevation</span>
                <span className="font-bold text-slate-200">{activeStation.elevation}</span>
              </div>
              <div className="bg-slate-900/90 p-2.5 border border-slate-850">
                <span className="text-[10px] text-slate-500 block uppercase">Network Distance</span>
                <span className="font-bold text-slate-200">{activeStation.distance}</span>
              </div>
              <div className="bg-slate-900/90 p-2.5 border border-slate-850">
                <span className="text-[10px] text-slate-500 block uppercase">Network Line Flow</span>
                <span className="font-bold text-cyan-300">{activeStation.flowRate}</span>
              </div>
              <div className="bg-slate-900/90 p-2.5 border border-slate-850">
                <span className="text-[10px] text-slate-500 block uppercase">Mains Pressure</span>
                <span className="font-bold text-teal-300">{activeStation.pressure}</span>
              </div>
            </div>

            {/* Water Quality Telemetry Values */}
            <div className="bg-slate-900/90 border border-slate-850 p-3 space-y-2 font-mono text-xs">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">
                Water Quality Telemetry Profile
              </span>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">pH Level:</span>
                <span className="font-bold text-cyan-300">{activeStation.ph.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Turbidity:</span>
                <span className="font-bold text-teal-300">{activeStation.turbidity.toFixed(2)} NTU</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Total Dissolved Solids:</span>
                <span className="font-bold text-indigo-300">{activeStation.tds.toFixed(0)} mg/L</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-400">Water Temperature:</span>
                <span className="font-bold text-amber-300">{activeStation.temp.toFixed(1)} °C</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Est. Conductivity:</span>
                <span className="font-bold text-purple-300">{activeStation.ec.toFixed(0)} µS/cm</span>
              </div>
            </div>
          </div>

          {/* Statutory Valve Control State */}
          <div className="bg-slate-900/90 border border-slate-800 p-3 space-y-1 font-mono text-xs">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Automated Valve State:</span>
              <span className={`font-black ${activeStation.valve.includes("CLOSED") ? "text-red-400" : "text-emerald-400"}`}>
                {activeStation.valve}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">CPCB Statutory Grade:</span>
              <span className="font-black text-slate-200">{activeStation.classGrade}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeographicCatchmentMapHUD;

