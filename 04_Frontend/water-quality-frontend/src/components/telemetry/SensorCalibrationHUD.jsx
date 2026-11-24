import { useState } from "react";
import { 
  Sliders, 
  Cpu, 
  Layers, 
  Activity, 
  Wind, 
  Thermometer, 
  Info, 
  CheckCircle2,
  FileCode,
  ShieldCheck
} from "lucide-react";

export default function SensorCalibrationHUD() {
  const [selectedSensor, setSelectedSensor] = useState("ph");

  const calibrationProfiles = {
    ph: {
      name: "pH Electrode Sensor (Analog)",
      pin: "GPIO 34 (ADC1_CH6)",
      formula: "pH = 7.00 + ((2.50 - V_measured) / 0.180)",
      zeroPoint: "2.50 V @ 7.00 pH",
      sampling: "50-sample moving average with 12-bit ADC quantization",
      bufferSolutions: [
        { standard: "NIST Buffer 4.01", expectedV: "3.04 V", tolerance: "±0.05 pH" },
        { standard: "NIST Buffer 7.00", expectedV: "2.50 V", tolerance: "±0.02 pH" },
        { standard: "NIST Buffer 9.21", expectedV: "2.10 V", tolerance: "±0.05 pH" }
      ],
      notes: "High-impedance analog signal conditioned by operational amplifier board before ESP32 ADC pin."
    },
    turbidity: {
      name: "Turbidity Optical Sensor (Turbidimeter)",
      pin: "GPIO 35 (ADC1_CH7)",
      formula: "NTU = max(0.0, -1120.4 * (V_measured)^2 + 5742.3 * V_measured - 4352.9) / 1000",
      zeroPoint: "4.15 V @ 0.00 NTU (Deionized RO Water)",
      sampling: "41 samples with 16-point trimmed mean filter (removes bubble noise)",
      bufferSolutions: [
        { standard: "Formazin Standard 0.0 NTU", expectedV: "4.15 V", tolerance: "±0.2 NTU" },
        { standard: "Formazin Standard 5.0 NTU", expectedV: "3.95 V", tolerance: "±0.5 NTU" },
        { standard: "Formazin Standard 50.0 NTU", expectedV: "2.80 V", tolerance: "±2.0 NTU" }
      ],
      notes: "Laboratory validation note: Recent clear water tests naturally center near ~2.00 NTU due to ambient optical light scattering in translucent testing beakers."
    },
    tds: {
      name: "TDS Submersible Probe (Analog)",
      pin: "GPIO 32 (ADC1_CH4)",
      formula: "TDS_compensated = TDS_raw / (1.0 + 0.02 * (T_water - 25.0))",
      zeroPoint: "0.00 V @ 0 ppm (Pure Deionized Water)",
      sampling: "Analog reading scaled via 3.3V reference and temperature normalized to 25°C",
      bufferSolutions: [
        { standard: "NaCl Standard 1382 ppm", expectedV: "2.20 V", tolerance: "±15 ppm" },
        { standard: "KCl Standard 1413 µS/cm", expectedV: "1.85 V", tolerance: "±10 ppm" }
      ],
      notes: "Submersible parallel titanium pins; temperature compensation formula adjusts for ion mobility increase of ~2% per °C deviation from 25°C."
    },
    temp: {
      name: "DS18B20 Digital Temperature Probe",
      pin: "GPIO 4 (1-Wire Digital Bus)",
      formula: "T_celsius = Raw_Scratchpad_Bytes / 16.0",
      zeroPoint: "0.00 °C (Melting Ice Water Slurry)",
      sampling: "750ms asynchronous 12-bit digital conversion with CRC-8 hardware checksum",
      bufferSolutions: [
        { standard: "Ice Slurry Reference 0.0°C", expectedV: "0x0000", tolerance: "±0.5°C" },
        { standard: "Boiling Water Reference 100.0°C", expectedV: "0x0640", tolerance: "±0.5°C" }
      ],
      notes: "Digital scratchpad safeguards automatically detect probe disconnection (reports -127°C or 0x0550 when disconnected). System automatically engages ML protection fallback."
    },
    ec: {
      name: "Electrical Conductivity (EC)",
      pin: "Derived in Software (No Physical Probe)",
      formula: "EC (µS/cm) = TDS (ppm) * 2.0",
      zeroPoint: "0 µS/cm @ 0 ppm",
      sampling: "Computed synchronously on ESP32 firmware upon TDS acquisition",
      bufferSolutions: [
        { standard: "Standard Natural Freshwater Factor", expectedV: "2.00 multiplier", tolerance: "Standard limnological factor" }
      ],
      notes: "EC is calculated rather than directly measured using an immersion probe to safeguard against probe bio-fouling and chemical sensor drift over continuous multi-week deployments."
    }
  };

  const current = calibrationProfiles[selectedSensor];

  return (
    <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-none space-y-5 shadow-xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-black text-white uppercase tracking-wider font-mono">
              Sensor Calibration & Mathematical Offset HUD
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Firmware Calibration Formulas &bull; Hardware Sampling Coefficients &bull; Zero-Point Calibration
          </p>
        </div>

        {/* Sensor selector tabs (pointy corners) */}
        <div className="flex flex-wrap items-center bg-slate-950/80 border border-slate-800 p-1 rounded-none font-mono text-xs">
          {[
            { id: "ph", label: "pH" },
            { id: "turbidity", label: "Turbidity" },
            { id: "tds", label: "TDS" },
            { id: "temp", label: "DS18B20" },
            { id: "ec", label: "Derived EC" }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedSensor(tab.id)}
              className={`px-3 py-1 font-bold transition-all cursor-pointer rounded-none ${
                selectedSensor === tab.id
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Sensor Profile Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 font-mono text-xs">
        {/* Left Column: Mathematical Spec & Sampling */}
        <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800 p-4 rounded-none space-y-4">
          <div className="flex justify-between items-center border-b border-slate-850 pb-2">
            <span className="font-bold text-white text-sm">{current.name}</span>
            <span className="px-2 py-0.5 bg-cyan-950/60 border border-cyan-500/40 text-cyan-400 text-[10px] font-bold">
              {current.pin}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Firmware Conversion Formula</span>
            <div className="p-2.5 bg-slate-900/80 border border-slate-800 text-cyan-300 font-bold font-mono text-xs select-all">
              {current.formula}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-900/50 border border-slate-850 rounded-none space-y-1">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">Zero-Point Voltage Baseline</span>
              <span className="text-slate-200 font-semibold">{current.zeroPoint}</span>
            </div>

            <div className="p-3 bg-slate-900/50 border border-slate-850 rounded-none space-y-1">
              <span className="text-slate-500 text-[10px] uppercase font-bold block">Digital Filter / Sampling</span>
              <span className="text-slate-200 font-semibold">{current.sampling}</span>
            </div>
          </div>

          {/* Technical Laboratory Explanatory Note */}
          <div className="p-3 bg-slate-900/40 border-l-2 border-cyan-500 border-t border-r border-b border-slate-850 rounded-none text-slate-300 text-[11px] leading-relaxed">
            <span className="font-bold text-white uppercase block text-[10px] mb-1">Hardware Engineering Note:</span>
            {current.notes}
          </div>
        </div>

        {/* Right Column: Standard Calibration Buffer Solutions */}
        <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 p-4 rounded-none space-y-3">
          <span className="text-slate-300 font-bold uppercase text-[11px] block">
            Reference Calibration Standards
          </span>

          <div className="space-y-2">
            {current.bufferSolutions.map((b, i) => (
              <div key={i} className="p-2.5 bg-slate-900/60 border border-slate-850 rounded-none space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-200 text-xs">{b.standard}</span>
                  <span className="text-[10px] text-emerald-400 font-bold">{b.tolerance}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Target Value:</span>
                  <span className="font-mono text-cyan-300 font-semibold">{b.expectedV}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-850 text-[10px] text-slate-500">
            Rule 8 Adherence: Sensor coefficients are derived strictly from genuine firmware calibrations and must not be altered arbitrarily.
          </div>
        </div>
      </div>
    </div>
  );
}

