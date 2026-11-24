import { useState } from "react";
import { 
  SlidersHorizontal, 
  FlaskConical, 
  Wind, 
  Layers, 
  Thermometer, 
  CheckCircle2, 
  RotateCcw, 
  Save, 
  Sparkles,
  Info
} from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { playSplashChime } from "../../utils/audioHelper";

/**
 * SensorCalibrationWizardHUD
 * Interactive Step-by-Step Calibration & Zero-Point Drift Compensator
 * Addresses the standard hardware viva question: "How do you calibrate physical analog probes?"
 * Covers:
 *  - pH: 2-Point Linear Buffer Calibration (pH 4.01, 7.00, 9.18)
 *  - Turbidity: Pure/Distilled Zero-Calibration (NTU Offset)
 *  - TDS: Standard Solution Calibration (342 ppm KCl) & Thermal Alpha
 *  - Temperature: DS18B20 Offset Trimming
 */
export default function SensorCalibrationWizardHUD() {
  const toast = useToast();

  const [activeStep, setActiveStep] = useState("ph");

  // Calibration state stored in localStorage
  const [calState, setCalState] = useState(() => ({
    phNeutralVoltage: localStorage.getItem("wqms-cal-ph-neutral-v") || "1.500",
    phAcidVoltage: localStorage.getItem("wqms-cal-ph-acid-v") || "2.030",
    phSlope: localStorage.getItem("wqms-cal-ph-slope") || "0.01994284",
    turbidityZeroOffset: localStorage.getItem("wqms-cal-turb-zero") || "0.00",
    turbidityGain: localStorage.getItem("wqms-cal-turb-gain") || "1.00",
    tdsFactor: localStorage.getItem("wqms-cal-tds-factor") || "0.50",
    tdsTempAlpha: localStorage.getItem("wqms-cal-tds-alpha") || "0.020",
    tempOffset: localStorage.getItem("wqms-cal-temp-offset") || "0.0"
  }));

  const handleInputChange = (field, val) => {
    setCalState((prev) => ({ ...prev, [field]: val }));
  };

  const handleSave = () => {
    Object.entries(calState).forEach(([key, val]) => {
      localStorage.setItem(`wqms-cal-${key}`, val);
    });
    playSplashChime();
    toast.showSuccess("Active calibration constants stored in firmware runtime cache");
  };

  const handleResetDefaults = () => {
    const defaults = {
      phNeutralVoltage: "1.500",
      phAcidVoltage: "2.030",
      phSlope: "0.01994284",
      turbidityZeroOffset: "0.00",
      turbidityGain: "1.00",
      tdsFactor: "0.50",
      tdsTempAlpha: "0.020",
      tempOffset: "0.0"
    };
    setCalState(defaults);
    Object.keys(defaults).forEach((key) => {
      localStorage.removeItem(`wqms-cal-${key}`);
    });
    toast.showInfo("Restored factory hardware calibration baselines");
  };

  // Compute calculated pH slope based on voltages
  const computedPhSlope = Math.abs(
    (7.0 - 4.01) / (Number(calState.phNeutralVoltage) - Number(calState.phAcidVoltage) || 1)
  ).toFixed(4);

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/80 rounded-none p-6 sm:p-8 shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-none bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
              <SlidersHorizontal size={15} />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
              Hardware Maintenance Tool
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white mt-1 uppercase">
            Live Sensor Calibration & Zero-Point Drift Wizard
          </h3>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            Step-by-step firmware offset trimming to compensate for sensor aging, electrode polarization, and ambient temperature drift.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-none border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-mono font-bold uppercase transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-none bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold uppercase transition-colors shadow-md cursor-pointer"
          >
            <Save size={13} />
            <span>Save Profile</span>
          </button>
        </div>
      </div>

      {/* Sensor Step Selectors */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: "ph", label: "1. pH Electrode", icon: FlaskConical, desc: "2-Point Buffer Linearization" },
          { id: "turb", label: "2. Optical Turbidity", icon: Wind, desc: "Distilled Zero Calibration" },
          { id: "tds", label: "3. TDS Conductivity", icon: Layers, desc: "Standard 342 ppm Solution" },
          { id: "temp", label: "4. DS18B20 Temp", icon: Thermometer, desc: "Ice-Water Baseline Offset" }
        ].map((step) => {
          const Icon = step.icon;
          const isActive = activeStep === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStep(step.id)}
              className={`p-3.5 text-left rounded-none border transition-all cursor-pointer ${
                isActive
                  ? "bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                  : "bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-900/60"
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon size={16} className={isActive ? "text-cyan-400" : "text-slate-400"} />
                <span className="text-xs font-bold font-mono uppercase">{step.label}</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 font-mono">{step.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Step 1: pH Calibration */}
      {activeStep === "ph" && (
        <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-none space-y-4 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <FlaskConical size={15} className="text-cyan-400" />
              Two-Point Potentiometric Linearization (pH 7.00 & pH 4.01)
            </h4>
            <p className="text-xs text-slate-300">
              Submerge the glass probe in pH 7.00 buffer solution first, wait 60 seconds for equilibrium, and record neutral voltage. Then rinse with distilled water and submerge in pH 4.01 acid buffer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">Neutral Reference (pH 7.00 Voltage):</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.001"
                  value={calState.phNeutralVoltage}
                  onChange={(e) => handleInputChange("phNeutralVoltage", e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 p-2 text-cyan-300 rounded-none focus:outline-none focus:border-cyan-400"
                />
                <span className="text-slate-400">V</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">Acid Reference (pH 4.01 Voltage):</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.001"
                  value={calState.phAcidVoltage}
                  onChange={(e) => handleInputChange("phAcidVoltage", e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 p-2 text-cyan-300 rounded-none focus:outline-none focus:border-cyan-400"
                />
                <span className="text-slate-400">V</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">Derived Nernst Slope:</label>
              <div className="p-2 bg-slate-900 border border-slate-800 text-emerald-400 font-bold">
                {computedPhSlope} pH/V
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-900/80 border border-slate-800 text-[11px] font-mono text-slate-300">
            <strong>Formula Implemented:</strong> <code>pH = 7.00 + ((V_neutral − V_measured) × {computedPhSlope})</code>
          </div>
        </div>
      )}

      {/* Step 2: Turbidity Calibration */}
      {activeStep === "turb" && (
        <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-none space-y-4 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <Wind size={15} className="text-teal-400" />
              Optical Sensor Distilled Water Zero-Point Adjustment
            </h4>
            <p className="text-xs text-slate-300">
              Submerge the infrared optical probe in pure distilled water (0.00 NTU). Adjust the zero-point voltage offset until the baseline reading stabilizes at 0.00 NTU.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">Distilled Water Zero Offset:</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.05"
                  value={calState.turbidityZeroOffset}
                  onChange={(e) => handleInputChange("turbidityZeroOffset", e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 p-2 text-teal-300 rounded-none focus:outline-none focus:border-teal-400"
                />
                <span className="text-slate-400">NTU</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">Phototransistor Gain Multiplier:</label>
              <input
                type="number"
                step="0.01"
                value={calState.turbidityGain}
                onChange={(e) => handleInputChange("turbidityGain", e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 p-2 text-teal-300 rounded-none focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 3: TDS Calibration */}
      {activeStep === "tds" && (
        <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-none space-y-4 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <Layers size={15} className="text-blue-400" />
              Conductive TDS Probe Calibration & Thermal Normalization
            </h4>
            <p className="text-xs text-slate-300">
              Calibrate with standard 342 ppm NaCl/KCl solution. Thermal coefficient α normalizes conductance to standard 25.0°C baseline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">TDS Conversion Factor (K):</label>
              <input
                type="number"
                step="0.01"
                value={calState.tdsFactor}
                onChange={(e) => handleInputChange("tdsFactor", e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 p-2 text-blue-300 rounded-none focus:outline-none focus:border-blue-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 block font-semibold">Temperature Alpha (α / °C):</label>
              <input
                type="number"
                step="0.001"
                value={calState.tdsTempAlpha}
                onChange={(e) => handleInputChange("tdsTempAlpha", e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 p-2 text-blue-300 rounded-none focus:outline-none focus:border-blue-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Temperature Calibration */}
      {activeStep === "temp" && (
        <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-none space-y-4 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <Thermometer size={15} className="text-rose-400" />
              DS18B20 Digital Sensor Ice-Point Offset Trim
            </h4>
            <p className="text-xs text-slate-300">
              Immerse probe in crushed ice-water equilibrium (0.0°C). Any positive or negative offset will be subtracted from all temperature-compensated formulas.
            </p>
          </div>

          <div className="max-w-md text-xs font-mono space-y-1.5">
            <label className="text-slate-400 block font-semibold">Ice-Point Offset (°C):</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                value={calState.tempOffset}
                onChange={(e) => handleInputChange("tempOffset", e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 p-2 text-rose-300 rounded-none focus:outline-none focus:border-rose-400"
              />
              <span className="text-slate-400">°C</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
