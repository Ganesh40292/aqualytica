import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { 
  SlidersHorizontal, 
  RotateCcw, 
  Sparkles, 
  ShieldCheck, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Info, 
  Layers, 
  Droplet, 
  Thermometer, 
  Zap, 
  Activity,
  ArrowRight
} from "lucide-react";
import { 
  evaluatePh, 
  evaluateTurbidity, 
  evaluateTds, 
  evaluateTemperature, 
  evaluateEc, 
  evaluateOverallBisStatus 
} from "../../utils/bisComparisonUtils";

export default function WhatIfSimulator({ initialTelemetry = null }) {
  // Default baseline values derived from live telemetry or nominal standards
  const defaultValues = useMemo(() => ({
    ph: Number(initialTelemetry?.ph ?? 7.20),
    turbidity: Number(initialTelemetry?.turbidity ?? 0.80),
    tds: Number(initialTelemetry?.totalDissolvedSolids ?? 180),
    temperature: Number(initialTelemetry?.temperature ?? initialTelemetry?.temp ?? 25.0)
  }), [initialTelemetry]);

  const [params, setParams] = useState(defaultValues);

  // Derived Electrical Conductivity (EPA formula: EC = TDS * 2.0 uS/cm)
  const conductivity = useMemo(() => Number((params.tds * 2.0).toFixed(1)), [params.tds]);

  // Handle slider adjustments
  const handleSliderChange = (key, value) => {
    setParams((prev) => ({
      ...prev,
      [key]: Number(value)
    }));
  };

  // Reset to initial baseline
  const handleReset = () => {
    setParams(defaultValues);
  };

  // Scenario quick-fill presets
  const applyPreset = (preset) => {
    setParams(preset);
  };

  // ─── BIS EVALUATION ENGINE ──────────────────────────────────────────
  const phEval = useMemo(() => evaluatePh(params.ph), [params.ph]);
  const turbEval = useMemo(() => evaluateTurbidity(params.turbidity), [params.turbidity]);
  const tdsEval = useMemo(() => evaluateTds(params.tds), [params.tds]);
  const tempEval = useMemo(() => evaluateTemperature(params.temperature), [params.temperature]);
  const ecEval = useMemo(() => evaluateEc(conductivity), [conductivity]);
  const overallEval = useMemo(() => evaluateOverallBisStatus(phEval, turbEval, tdsEval), [phEval, turbEval, tdsEval]);

  // Estimated in-memory potability verdict (strictly for simulation demonstration)
  const isCompliant = overallEval.level === "success";
  const isPermissibleOnly = overallEval.level === "warning";
  const isCriticalBreach = overallEval.level === "danger";

  return (
    <section className="rounded-none p-6 sm:p-8 bg-slate-900/50 border border-slate-800/80 backdrop-blur-2xl shadow-2xl space-y-6 relative overflow-hidden">
      {/* Background ambient decorative glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 blur-3xl pointer-events-none" />

      {/* Header Deck */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 bg-cyan-950/70 border border-cyan-800/80 text-cyan-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
              <SlidersHorizontal size={14} className="text-cyan-400" />
              What-If Scenario Sandbox
            </span>
            <span className="px-3 py-1 bg-slate-800/80 border border-slate-700/80 text-slate-300 text-xs font-bold font-mono">
              BIS IS 10500:2012 Engine
            </span>
            <span className="px-2.5 py-1 bg-amber-950/50 border border-amber-800/50 text-amber-300 text-[11px] font-mono font-bold">
              In-Memory Demonstration
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2 pt-1">
            WHAT-IF WATER QUALITY THRESHOLD SIMULATOR
          </h2>
          <p className="text-xs text-slate-400 font-medium max-w-3xl">
            Simulate physical-chemical parameter variations via dynamic sliders. Evaluates immediate parameter-level compliance, threshold crossing alerts, and overall BIS drinking-water acceptability.
          </p>
        </div>

        {/* Preset scenario shortcuts & reset */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => applyPreset({ ph: 7.20, turbidity: 0.35, tds: 160, temperature: 21.0 })}
            className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-750 border border-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer"
          >
            Safe Tap
          </button>
          <button
            type="button"
            onClick={() => applyPreset({ ph: 5.40, turbidity: 0.80, tds: 240, temperature: 23.0 })}
            className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 text-red-300 text-xs font-bold transition-all cursor-pointer"
          >
            Acidic Runoff
          </button>
          <button
            type="button"
            onClick={() => applyPreset({ ph: 7.50, turbidity: 7.80, tds: 420, temperature: 25.5 })}
            className="px-3 py-1.5 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/60 text-amber-300 text-xs font-bold transition-all cursor-pointer"
          >
            Silty Flood
          </button>
          <button
            type="button"
            onClick={() => applyPreset({ ph: 7.90, turbidity: 0.85, tds: 1450, temperature: 24.0 })}
            className="px-3 py-1.5 bg-purple-950/40 hover:bg-purple-900/60 border border-purple-800/60 text-purple-300 text-xs font-bold transition-all cursor-pointer"
          >
            High Saline
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-650 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            title="Reset sliders to baseline telemetry"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* ─── OVERALL SIMULATED ASSESSMENT BANNER ────────────────────── */}
      <div className={`p-4 sm:p-5 border transition-all ${
        isCriticalBreach 
          ? "bg-red-950/40 border-red-700/70 text-red-200 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
          : isPermissibleOnly
            ? "bg-amber-950/40 border-amber-700/70 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.15)]"
            : "bg-emerald-950/40 border-emerald-700/70 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            {isCriticalBreach ? (
              <AlertOctagon className="w-6 h-6 text-red-400 shrink-0 mt-0.5 sm:mt-0 animate-bounce" />
            ) : isPermissibleOnly ? (
              <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5 sm:mt-0 animate-pulse" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            )}

            <div>
              <span className={`text-[11px] font-black uppercase tracking-widest block ${
                isCriticalBreach ? "text-red-300" : isPermissibleOnly ? "text-amber-300" : "text-emerald-300"
              }`}>
                {overallEval.title}
              </span>
              <p className="text-xs text-slate-300 mt-0.5">
                {isCriticalBreach
                  ? "One or more simulated parameters exceed BIS IS 10500:2012 maximum limits. Treatment is mandatory."
                  : isPermissibleOnly
                    ? "Parameters exceed recommended acceptable target; permitted only in absence of alternative source."
                    : "All 5 tested physical-chemical parameters comply with BIS IS 10500:2012 acceptable drinking specifications."}
              </p>
            </div>
          </div>

          <span className={`px-3 py-1 border text-xs font-mono font-black uppercase shrink-0 self-start sm:self-auto ${
            isCriticalBreach 
              ? "bg-red-900/60 border-red-600 text-red-200" 
              : isPermissibleOnly 
                ? "bg-amber-900/60 border-amber-600 text-amber-200" 
                : "bg-emerald-900/60 border-emerald-600 text-emerald-200"
          }`}>
            {isCriticalBreach ? "CRITICAL BREACH" : isPermissibleOnly ? "PERMISSIBLE ONLY" : "FULLY COMPLIANT"}
          </span>
        </div>

        {/* Active Violations List */}
        {overallEval.violations.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-800/60 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Active Threshold Crossings ({overallEval.violations.length}):
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {overallEval.violations.map((v, i) => (
                <div key={i} className="text-xs flex items-center gap-2 p-2 bg-slate-950/60 border border-slate-850">
                  <span className={`w-2 h-2 shrink-0 ${v.severity === "danger" ? "bg-red-400" : "bg-amber-400"}`} />
                  <span className="font-bold text-slate-200">{v.parameter}:</span>
                  <span className="text-slate-300 text-[11px] truncate">{v.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ─── 4 INTERACTIVE SLIDER MODULES ──────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Slider 1: pH Level */}
        <div className="p-4 sm:p-5 bg-slate-950/60 border border-slate-850/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet size={15} className="text-cyan-400" />
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">pH Concentration</span>
            </div>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-lg font-black text-cyan-400">{params.ph.toFixed(2)}</span>
              <span className="text-xs text-slate-500">pH</span>
            </div>
          </div>

          {/* Slider input */}
          <input
            type="range"
            min="2.00"
            max="12.00"
            step="0.05"
            value={params.ph}
            onChange={(e) => handleSliderChange("ph", e.target.value)}
            className="w-full h-2 bg-slate-900 rounded-none appearance-none cursor-pointer accent-cyan-400"
          />

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>Acidic (2.0)</span>
            <span className="text-emerald-400 font-bold">Acceptable: 6.5 – 8.5</span>
            <span>Alkaline (12.0)</span>
          </div>

          {/* Parameter Status Pill */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-850">
            <span className="text-slate-400 text-[11px]">BIS Status:</span>
            <span className={`px-2 py-0.5 border text-[10px] font-mono font-bold uppercase ${
              phEval.level === "success" 
                ? "bg-emerald-950/70 border-emerald-700 text-emerald-300" 
                : "bg-red-950/70 border-red-700 text-red-300"
            }`}>
              {phEval.label}
            </span>
          </div>
        </div>

        {/* Slider 2: Turbidity */}
        <div className="p-4 sm:p-5 bg-slate-950/60 border border-slate-850/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={15} className="text-teal-400" />
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Turbidity (Suspended Sediment)</span>
            </div>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-lg font-black text-teal-400">{params.turbidity.toFixed(2)}</span>
              <span className="text-xs text-slate-500">NTU</span>
            </div>
          </div>

          {/* Slider input */}
          <input
            type="range"
            min="0.00"
            max="15.00"
            step="0.10"
            value={params.turbidity}
            onChange={(e) => handleSliderChange("turbidity", e.target.value)}
            className="w-full h-2 bg-slate-900 rounded-none appearance-none cursor-pointer accent-teal-400"
          />

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>0.0 NTU</span>
            <span className="text-emerald-400 font-bold">&le; 1.0 Target</span>
            <span className="text-amber-400 font-bold">&le; 5.0 Permissible</span>
            <span>15.0 NTU</span>
          </div>

          {/* Parameter Status Pill */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-850">
            <span className="text-slate-400 text-[11px]">BIS Status:</span>
            <span className={`px-2 py-0.5 border text-[10px] font-mono font-bold uppercase ${
              turbEval.level === "success" 
                ? "bg-emerald-950/70 border-emerald-700 text-emerald-300" 
                : turbEval.level === "warning"
                  ? "bg-amber-950/70 border-amber-700 text-amber-300"
                  : "bg-red-950/70 border-red-700 text-red-300"
            }`}>
              {turbEval.label}
            </span>
          </div>
        </div>

        {/* Slider 3: Total Dissolved Solids (TDS) */}
        <div className="p-4 sm:p-5 bg-slate-950/60 border border-slate-850/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers size={15} className="text-emerald-400" />
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Total Dissolved Solids</span>
            </div>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-lg font-black text-emerald-400">{params.tds}</span>
              <span className="text-xs text-slate-500">mg/L</span>
            </div>
          </div>

          {/* Slider input */}
          <input
            type="range"
            min="20"
            max="2500"
            step="10"
            value={params.tds}
            onChange={(e) => handleSliderChange("tds", e.target.value)}
            className="w-full h-2 bg-slate-900 rounded-none appearance-none cursor-pointer accent-emerald-400"
          />

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>20 mg/L</span>
            <span className="text-emerald-400 font-bold">&le; 500 Target</span>
            <span className="text-amber-400 font-bold">&le; 2000 Permissible</span>
            <span>2500 mg/L</span>
          </div>

          {/* Parameter Status Pill */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-850">
            <span className="text-slate-400 text-[11px]">BIS Status:</span>
            <span className={`px-2 py-0.5 border text-[10px] font-mono font-bold uppercase ${
              tdsEval.level === "success" 
                ? "bg-emerald-950/70 border-emerald-700 text-emerald-300" 
                : tdsEval.level === "warning"
                  ? "bg-amber-950/70 border-amber-700 text-amber-300"
                  : "bg-red-950/70 border-red-700 text-red-300"
            }`}>
              {tdsEval.label}
            </span>
          </div>
        </div>

        {/* Slider 4: Water Temperature */}
        <div className="p-4 sm:p-5 bg-slate-950/60 border border-slate-850/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Thermometer size={15} className="text-orange-400" />
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Water Temperature</span>
            </div>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-lg font-black text-orange-400">{params.temperature.toFixed(1)}</span>
              <span className="text-xs text-slate-500">°C</span>
            </div>
          </div>

          {/* Slider input */}
          <input
            type="range"
            min="5.0"
            max="45.0"
            step="0.5"
            value={params.temperature}
            onChange={(e) => handleSliderChange("temperature", e.target.value)}
            className="w-full h-2 bg-slate-900 rounded-none appearance-none cursor-pointer accent-orange-400"
          />

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>5.0°C</span>
            <span className="text-slate-300">Room Temp: ~25.0°C</span>
            <span>45.0°C</span>
          </div>

          {/* Parameter Status Pill & Derived EC */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-850">
            <span className="text-slate-400 text-[11px]">Derived Conductivity:</span>
            <span className="px-2 py-0.5 border bg-indigo-950/60 border-indigo-700 text-indigo-300 text-[10px] font-mono font-bold">
              {conductivity} µS/cm (EC = TDS × 2.0)
            </span>
          </div>
        </div>

      </div>

      {/* Scientific Regulatory Notice Footnote */}
      <div className="p-3.5 bg-slate-950/50 border border-slate-800/70 text-slate-400 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Info size={14} className="text-cyan-400 shrink-0" />
          <span className="text-[11px] leading-relaxed">
            The What-If scenario sandbox is completely isolated in client memory. Slider interactions do not write to the database or send telemetry to MQTT.
          </span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-850 border border-slate-700 text-slate-300 shrink-0">
          ZERO HARDWARE OVERWRITE
        </span>
      </div>

    </section>
  );
}
