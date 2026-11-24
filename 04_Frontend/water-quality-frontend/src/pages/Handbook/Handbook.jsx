import { useState, useMemo } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import ParameterReferencePanel from "../../components/handbook/ParameterReferencePanel";
import {
  ChevronDown, Droplets, Wind, Layers, Zap, Thermometer,
  FlaskConical, AlertTriangle, ShieldCheck, CheckCircle2,
  BookOpen, Info, Compass, Shield
} from "lucide-react";

/* ─────────────────────────────────────────────────────────────────────────────
   ESSENTIAL SENSOR & PARAMETER DATA
   Clean, academically grounded explanations for evaluators.
   ───────────────────────────────────────────────────────────────────────────── */
const sensorData = [
  {
    id: "ph",
    name: "pH Level",
    tagline: "Negative logarithm of hydrogen-ion concentration: pH = −log₁₀[H⁺]",
    icon: FlaskConical,
    color: "cyan",
    colorClasses: {
      badge: "bg-cyan-950/60 border-cyan-700/50 text-cyan-300",
      icon: "text-cyan-400 bg-cyan-950/50",
      accent: "border-cyan-800/40",
      glow: "from-cyan-500/10",
      bar: "bg-cyan-500",
    },
    unit: "pH",
    sensor: "Analog Glass Electrode Probe",
    gpio: "GPIO 34 (ADC1_CH6)",
    safeRange: "6.5 – 8.5 pH (BIS IS 10500:2012)",
    idealRange: "7.0 – 7.5 pH",
    description:
      "pH measures whether water is acidic (pH < 7), neutral (pH = 7), or alkaline (pH > 7). It governs heavy metal solubility, pipe corrosion rate, and chlorine disinfection efficacy.",
    impactLow:
      "Acidic water (pH < 6.5) corrodes metallic pipelines, leaching harmful copper and lead into drinking supplies and producing a sour, metallic taste.",
    impactHigh:
      "Alkaline water (pH > 8.5) causes mineral scaling in water heaters and distribution networks, reduces chlorination efficiency, and yields an unpalatable soapy taste.",
    calibrationFormula:
      "Two-point linear calibration: pH = 7.00 + ((V_neutral − V_measured) / Sensitivity). An ESP32 moving average filter smooths high-frequency ADC noise."
  },
  {
    id: "turbidity",
    name: "Turbidity",
    tagline: "Scattering and absorption of light by suspended and colloidal solids",
    icon: Wind,
    color: "teal",
    colorClasses: {
      badge: "bg-teal-950/60 border-teal-700/50 text-teal-300",
      icon: "text-teal-400 bg-teal-950/50",
      accent: "border-teal-800/40",
      glow: "from-teal-500/10",
      bar: "bg-teal-500",
    },
    unit: "NTU",
    sensor: "Infrared Optical Turbidity Sensor",
    gpio: "GPIO 35 (ADC1_CH7)",
    safeRange: "< 1.0 NTU (Desirable) / < 5.0 NTU (Permissible)",
    idealRange: "< 0.5 NTU",
    description:
      "Turbidity quantifies cloudiness caused by silt, organic particles, and microorganisms. Elevated turbidity impairs water clarity and shields harmful pathogens from UV/chlorine disinfection.",
    impactLow:
      "Low turbidity (< 1.0 NTU) indicates clear, particulate-free water with effective coagulation and filtration.",
    impactHigh:
      "Turbidity exceeding 5.0 NTU indicates severe suspended particulate loading, potential microbial shielding, and high risk of waterborne illnesses.",
    calibrationFormula:
      "Polynomial regression: NTU = −1120.4·V² + 5742.3·V − 4352.9, clamped between 0 and 1000 NTU with 16-point trimmed mean filtering."
  },
  {
    id: "tds",
    name: "Total Dissolved Solids (TDS)",
    tagline: "Combined content of all inorganic mineral salts and organic matter dissolved in water",
    icon: Layers,
    color: "blue",
    colorClasses: {
      badge: "bg-blue-950/60 border-blue-700/50 text-blue-300",
      icon: "text-blue-400 bg-blue-950/50",
      accent: "border-blue-800/40",
      glow: "from-blue-500/10",
      bar: "bg-blue-500",
    },
    unit: "mg/L (ppm)",
    sensor: "Analog Conductive TDS Submersible Probe",
    gpio: "GPIO 32 (ADC1_CH4)",
    safeRange: "< 500 mg/L (Acceptable) / < 2000 mg/L (Max Permissible)",
    idealRange: "100 – 300 mg/L",
    description:
      "TDS comprises inorganic salts (principally calcium, magnesium, potassium, sodium, bicarbonates, chlorides, and sulfates). It directly impacts taste, mineral balance, and osmotic pressure.",
    impactLow:
      "Very low TDS (< 50 mg/L) results in flat, demineralized water that can be corrosive to plumbing fixtures and lacks beneficial dietary minerals.",
    impactHigh:
      "High TDS (> 1000 mg/L) causes brackish taste, severe pipe scaling, reduced soap lathering, and potential gastrointestinal disturbance.",
    calibrationFormula:
      "Thermal-compensated equation: TDS_raw = (133.42·V³ − 255.86·V² + 857.39·V) × 0.5. Standardized to 25°C: TDS = TDS_raw / (1 + 0.02·(T − 25))."
  },
  {
    id: "temperature",
    name: "Water Temperature",
    tagline: "Thermal state governing reaction kinetics, gas solubility, and microbial metabolism",
    icon: Thermometer,
    color: "rose",
    colorClasses: {
      badge: "bg-rose-950/60 border-rose-700/50 text-rose-300",
      icon: "text-rose-400 bg-rose-950/50",
      accent: "border-rose-800/40",
      glow: "from-rose-500/10",
      bar: "bg-rose-500",
    },
    unit: "°C",
    sensor: "DS18B20 Submersible Digital Thermometer",
    gpio: "GPIO 4 (OneWire Bus)",
    safeRange: "20.0°C – 30.0°C (Baseline 25.0°C)",
    idealRange: "20.0°C – 25.0°C",
    description:
      "Temperature influences biological activity, dissolved oxygen concentration, and chemical ionization rates. It is also required to temperature-compensate pH and TDS sensor readings.",
    impactLow:
      "Low water temperature slows chemical reactions, decreases pathogen growth, but can reduce the solubility of coagulant chemicals during treatment.",
    impactHigh:
      "Elevated temperature (> 30°C) accelerates bacterial growth, depletes dissolved oxygen, and intensifies taste and odor issues.",
    calibrationFormula:
      "Direct digital 12-bit readout over OneWire bus with 750ms non-blocking async conversion. Firmware checks reject disconnected fault readings (-127°C)."
  },
  {
    id: "conductivity",
    name: "Estimated Electrical Conductivity (EC)",
    tagline: "Capacity of water to conduct electrical current via dissolved ionic charges",
    icon: Zap,
    color: "amber",
    colorClasses: {
      badge: "bg-amber-950/60 border-amber-700/50 text-amber-300",
      icon: "text-amber-400 bg-amber-950/50",
      accent: "border-amber-800/40",
      glow: "from-amber-500/10",
      bar: "bg-amber-500",
    },
    unit: "µS/cm",
    sensor: "Calculated Parameter (Empirical Ionic Ratio)",
    gpio: "Derived (Correlated with TDS)",
    safeRange: "< 1000 µS/cm (Aesthetic Guideline)",
    idealRange: "200 – 600 µS/cm",
    description:
      "Electrical conductivity measures the total dissolved ion concentration in solution. Because electrical current is transported by dissolved ions, EC correlates directly with total dissolved solids.",
    impactLow:
      "Low EC indicates pure or rainwater with minimal dissolved mineral salts and low ionic conductance.",
    impactHigh:
      "High EC indicates heavy dissolved mineral content, agricultural fertilizer runoff, or saline intrusion.",
    calibrationFormula:
      "Standard empirical conversion: EC (µS/cm) = TDS (mg/L) × 2.0. Populated uniformly across ESP32 firmware, backend database, and frontend."
  }
];

const Handbook = () => {
  const [openSections, setOpenSections] = useState({ ph: true, turbidity: false, tds: false, temperature: false, conductivity: false });

  const toggle = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    setOpenSections({ ph: true, turbidity: true, tds: true, temperature: true, conductivity: true });
  };

  const collapseAll = () => {
    setOpenSections({ ph: false, turbidity: false, tds: false, temperature: false, conductivity: false });
  };

  const allOpen = Object.values(openSections).every(Boolean);

  return (
    <PageWrapper className="space-y-8 sm:space-y-10 max-w-6xl mx-auto pb-20">
      {/* Header Banner */}
      <div className="bg-slate-900/40 backdrop-blur-3xl border border-slate-800/50 rounded-none p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-none blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />

        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-none bg-cyan-950/60 border border-cyan-800/50 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen size={13} /> Technical Handbook
            </span>
            <span className="px-3 py-1 rounded-none bg-slate-800/60 border border-slate-700/50 text-slate-300 text-xs font-bold uppercase tracking-wider">
              BIS IS 10500:2012 Compliance
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight pt-1 uppercase">
            Water Quality Parameter Handbook
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed font-normal">
            Comprehensive reference detailing the physical significance, health implications, statutory benchmarks, and hardware calibration equations for all 5 monitored parameters.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
            {sensorData.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.id} className="flex items-center gap-2 p-2.5 rounded-none bg-slate-950/50 border border-slate-800/50">
                  <div className={`p-1.5 rounded-none ${s.colorClasses.icon}`}>
                    <Icon size={14} />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase leading-none">{s.name.split("(")[0].trim()}</p>
                    <p className="text-xs text-slate-200 font-semibold mt-0.5">{s.unit}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Statutory Benchmark Reference & Parameter Target Ranges */}
      <ParameterReferencePanel />

      {/* Sensor Deep Dive Section Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight uppercase">
            Parameter Analysis & Calibration Details
          </h2>
          <p className="text-xs text-slate-400">
            Click any parameter to inspect signal acquisition, WHO/BIS limits, and health significance.
          </p>
        </div>
        <button
          type="button"
          onClick={allOpen ? collapseAll : expandAll}
          className="px-4 py-2 rounded-none bg-slate-900/60 hover:bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-2 self-start sm:self-auto shrink-0"
        >
          <ChevronDown size={14} className={`transition-transform ${allOpen ? "rotate-180" : ""}`} />
          {allOpen ? "Collapse All" : "Expand All"}
        </button>
      </div>

      {/* Accordion Sensor Cards */}
      <div className="space-y-4">
        {sensorData.map((sensor) => {
          const isOpen = !!openSections[sensor.id];
          const Icon = sensor.icon;

          return (
            <div
              key={sensor.id}
              className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-none overflow-hidden shadow-xl transition-all duration-300 hover:border-slate-700/80"
            >
              <button
                type="button"
                onClick={() => toggle(sensor.id)}
                className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-900/40 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-11 h-11 rounded-none border flex items-center justify-center shrink-0 ${sensor.colorClasses.icon} ${sensor.colorClasses.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                        {sensor.sensor}
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="text-xs font-mono text-cyan-400 font-semibold">
                        {sensor.gpio}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                      {sensor.name}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className={`hidden sm:inline-flex items-center px-3 py-1 rounded-none text-xs font-bold uppercase tracking-wider border ${sensor.colorClasses.badge}`}>
                    {sensor.safeRange}
                  </span>
                  <div className="w-8 h-8 rounded-none bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-400">
                    <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isOpen ? "rotate-180 text-cyan-400" : ""}`} />
                  </div>
                </div>
              </button>

              {isOpen && (
                <div className="p-6 sm:p-8 space-y-6 border-t border-slate-800/60 bg-slate-950/30">
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
                    {sensor.description}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-5 rounded-none bg-slate-950/60 border border-slate-800 space-y-2">
                      <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-widest block flex items-center gap-1.5">
                        <AlertTriangle size={14} /> Sub-Optimal Health Impact
                      </span>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {sensor.impactLow}
                      </p>
                    </div>

                    <div className="p-5 rounded-none bg-slate-950/60 border border-slate-800 space-y-2">
                      <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest block flex items-center gap-1.5">
                        <AlertTriangle size={14} /> High Concentration Hazards
                      </span>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {sensor.impactHigh}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-none bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <span className="text-[11px] font-mono font-bold text-cyan-400 uppercase tracking-wider block">
                      Hardware Calibration & Signal Conversion
                    </span>
                    <p className="text-xs font-mono text-slate-300 leading-relaxed">
                      {sensor.calibrationFormula}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PageWrapper>
  );
};

export default Handbook;
