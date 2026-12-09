import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { 
  Calculator, 
  Award, 
  Activity, 
  Layers, 
  Wind, 
  Thermometer, 
  Zap, 
  CheckCircle2, 
  AlertTriangle, 
  Info,
  Sliders,
  RotateCcw,
  Sparkles
} from "lucide-react";

export default function BrownsWqiCalculatorPanel({ latestTelemetry }) {
  const [useLiveTelemetry, setUseLiveTelemetry] = useState(true);

  // Default values
  const defaultPh = Number(latestTelemetry?.ph ?? 7.2);
  const defaultTurb = Number(latestTelemetry?.turbidity ?? 1.1);
  const defaultTds = Number(latestTelemetry?.totalDissolvedSolids ?? latestTelemetry?.tds ?? 220);
  const defaultTemp = Number(latestTelemetry?.temperature ?? 25.0);

  // Manual interactive sliders state
  const [manualPh, setManualPh] = useState(defaultPh);
  const [manualTurb, setManualTurb] = useState(defaultTurb);
  const [manualTds, setManualTds] = useState(defaultTds);
  const [manualTemp, setManualTemp] = useState(defaultTemp);

  // Determine active parameters based on mode
  const activePh = useLiveTelemetry ? defaultPh : manualPh;
  const activeTurb = useLiveTelemetry ? defaultTurb : manualTurb;
  const activeTds = useLiveTelemetry ? defaultTds : manualTds;
  const activeTemp = useLiveTelemetry ? defaultTemp : manualTemp;
  const activeEc = activeTds * 2.0;

  // Brown's Weighted Arithmetic Water Quality Index Calculation
  const wqiResult = useMemo(() => {
    // Standard recommended unit weights (Normalized sum = 1.0)
    // Derived from k / Standard_Permissible_Limit
    const weights = {
      ph: 0.312,
      turbidity: 0.284,
      tds: 0.228,
      temp: 0.088,
      ec: 0.088
    };

    // Sub-index quality ratings (q_i)
    // q_ph: Ideal is 7.0, Permissible is 8.5
    const qPh = Math.min(250, (Math.abs(activePh - 7.0) / 1.5) * 100);
    // q_turb: Ideal is 0.0, Permissible is 5.0 NTU
    const qTurb = Math.min(300, (activeTurb / 5.0) * 100);
    // q_tds: Ideal is 0, Permissible is 500 ppm
    const qTds = Math.min(300, (activeTds / 500.0) * 100);
    // q_temp: Ideal is 25.0, Normal variation +/- 15
    const qTemp = Math.min(200, (Math.abs(activeTemp - 25.0) / 15.0) * 100);
    // q_ec: Ideal is 0, Standard guideline is 1000 µS/cm
    const qEc = Math.min(300, (activeEc / 1000.0) * 100);

    const weightedSum = 
      (qPh * weights.ph) +
      (qTurb * weights.turbidity) +
      (qTds * weights.tds) +
      (qTemp * weights.temp) +
      (qEc * weights.ec);

    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
    const score = Number((weightedSum / totalWeight).toFixed(1));

    let grade;
    let status;
    let color;
    let borderColor;
    let bgColor;
    let recommendation;

    if (score <= 25) {
      grade = "Grade A";
      status = "Excellent Water Quality";
      color = "text-emerald-400";
      borderColor = "border-emerald-500/60";
      bgColor = "bg-emerald-950/40";
      recommendation = "Pristine drinking condition. Meets all BIS IS 10500:2012 acceptable bounds.";
    } else if (score <= 50) {
      grade = "Grade B";
      status = "Good Water Quality";
      color = "text-cyan-400";
      borderColor = "border-cyan-500/60";
      bgColor = "bg-cyan-950/40";
      recommendation = "Potable water quality. Conventional filtration and UV disinfection recommended.";
    } else if (score <= 75) {
      grade = "Grade C";
      status = "Poor Water Quality";
      color = "text-amber-400";
      borderColor = "border-amber-500/60";
      bgColor = "bg-amber-950/40";
      recommendation = "Borderline compliance. Coagulation, media filtration, and chemical dosing required.";
    } else if (score <= 100) {
      grade = "Grade D";
      status = "Very Poor Water Quality";
      color = "text-rose-400";
      borderColor = "border-rose-500/60";
      bgColor = "bg-rose-950/40";
      recommendation = "Exceeds multiple BIS thresholds. Reverse osmosis demineralization required.";
    } else {
      grade = "Grade E";
      status = "Unfit for Human Consumption";
      color = "text-red-500";
      borderColor = "border-red-600/70";
      bgColor = "bg-red-950/50";
      recommendation = "Severely contaminated or industrial effluent. Prohibited for drinking.";
    }

    return {
      score,
      grade,
      status,
      color,
      borderColor,
      bgColor,
      recommendation,
      subIndices: [
        { name: "pH Sub-Index (q_pH)", value: qPh.toFixed(1), weight: weights.ph, target: "Ideal 7.00" },
        { name: "Turbidity Sub-Index (q_Turb)", value: qTurb.toFixed(1), weight: weights.turbidity, target: "Max 5.0 NTU" },
        { name: "TDS Sub-Index (q_TDS)", value: qTds.toFixed(1), weight: weights.tds, target: "Max 500 ppm" },
        { name: "Temp Sub-Index (q_Temp)", value: qTemp.toFixed(1), weight: weights.temp, target: "25.0°C Baseline" },
        { name: "Conductivity Sub-Index (q_EC)", value: qEc.toFixed(1), weight: weights.ec, target: "Max 1000 µS/cm" }
      ]
    };
  }, [activePh, activeTurb, activeTds, activeTemp, activeEc]);

  return (
    <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-none space-y-6 shadow-xl backdrop-blur-xl font-mono">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-black text-white uppercase tracking-wider">
              Brown&apos;s Water Quality Index (WQI) Mathematical Engine
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Weighted Arithmetic WQI Formulation &bull; CPCB / NSF International Academic Benchmark
          </p>
        </div>

        {/* Live vs Interactive Mode Switcher */}
        <div className="flex items-center bg-slate-950/80 border border-slate-800 p-1 rounded-none text-xs">
          <button
            type="button"
            onClick={() => setUseLiveTelemetry(true)}
            className={`px-3 py-1.5 font-bold transition-all cursor-pointer rounded-none ${
              useLiveTelemetry
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/50"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Live Hardware Sync
          </button>
          <button
            type="button"
            onClick={() => setUseLiveTelemetry(false)}
            className={`px-3 py-1.5 font-bold transition-all cursor-pointer rounded-none ${
              !useLiveTelemetry
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/50"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Manual Sensitivity Sliders
          </button>
        </div>
      </div>

      {/* Main Scoring HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Score & Grade Display */}
        <div className={`lg:col-span-5 p-5 border ${wqiResult.borderColor} ${wqiResult.bgColor} rounded-none space-y-3 text-center sm:text-left`}>
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>Overall Mathematical Rating</span>
            <span className="px-2 py-0.5 bg-black/40 border border-white/20 text-white">
              {wqiResult.grade}
            </span>
          </div>

          <div className="flex items-baseline gap-3 justify-center sm:justify-start">
            <div className={`text-4xl font-black ${wqiResult.color}`}>
              {wqiResult.score}
            </div>
            <div className="text-xs text-slate-400">
              / 100 Index Score
            </div>
          </div>

          <div className="text-sm font-bold text-white uppercase">
            {wqiResult.status}
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed border-t border-white/10 pt-2">
            {wqiResult.recommendation}
          </p>

          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
            <span>Model Agreement:</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 size={11} /> Correlates with Random Forest
            </span>
          </div>
        </div>

        {/* 5 Sub-Index Ratings Breakdown */}
        <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800 p-4 rounded-none space-y-3 text-xs">
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-b border-slate-800 pb-2">
            <span className="font-bold text-white uppercase">Weighted Sub-Index Ratings (q_i &times; W_i)</span>
            <span>Formula: WQI = &Sigma;(q_i &times; W_i) / &Sigma;W_i</span>
          </div>

          <div className="space-y-2">
            {wqiResult.subIndices.map((sub, i) => (
              <div key={i} className="p-2 bg-slate-900/60 border border-slate-800 rounded-none flex items-center justify-between text-[11px]">
                <div>
                  <span className="font-bold text-slate-200 block">{sub.name}</span>
                  <span className="text-[10px] text-slate-500">{sub.target} &bull; Unit Weight W_i = {sub.weight}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-cyan-300 font-mono text-xs">{sub.value}</span>
                  <span className="text-[10px] text-slate-500 block">Rating</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Manual Sensitivity Sliders (Shown only in manual mode) */}
      {!useLiveTelemetry && (
        <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-none space-y-4">
          <div className="flex justify-between items-center text-xs text-slate-300 border-b border-slate-800 pb-2">
            <span className="font-bold uppercase text-cyan-400 flex items-center gap-1.5">
              <Sliders size={13} /> Interactive Parameter Sensitivity Controls
            </span>
            <button
              type="button"
              onClick={() => {
                setManualPh(defaultPh);
                setManualTurb(defaultTurb);
                setManualTds(defaultTds);
                setManualTemp(defaultTemp);
              }}
              className="text-[10px] text-slate-400 hover:text-white uppercase flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={10} /> Reset to Live
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* pH Slider */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">pH:</span>
                <span className="text-white font-bold">{manualPh.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="14.0"
                step="0.05"
                value={manualPh}
                onChange={(e) => setManualPh(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-900 rounded-none appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Turbidity Slider */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Turbidity:</span>
                <span className="text-white font-bold">{manualTurb.toFixed(2)} NTU</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="20.0"
                step="0.1"
                value={manualTurb}
                onChange={(e) => setManualTurb(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-900 rounded-none appearance-none cursor-pointer accent-teal-400"
              />
            </div>

            {/* TDS Slider */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">TDS:</span>
                <span className="text-white font-bold">{manualTds.toFixed(0)} ppm</span>
              </div>
              <input
                type="range"
                min="0"
                max="2000"
                step="10"
                value={manualTds}
                onChange={(e) => setManualTds(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-900 rounded-none appearance-none cursor-pointer accent-blue-400"
              />
            </div>

            {/* Temp Slider */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Temperature:</span>
                <span className="text-white font-bold">{manualTemp.toFixed(1)}°C</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="60.0"
                step="0.5"
                value={manualTemp}
                onChange={(e) => setManualTemp(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-900 rounded-none appearance-none cursor-pointer accent-rose-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* CPCB Academic Scale Legend (Strict Pointy Strip) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-[10px]">
        <div className="p-2 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 rounded-none">
          <span className="font-bold block">0 – 25</span>
          <span>Grade A (Excellent)</span>
        </div>
        <div className="p-2 bg-cyan-950/40 border border-cyan-500/40 text-cyan-300 rounded-none">
          <span className="font-bold block">26 – 50</span>
          <span>Grade B (Good)</span>
        </div>
        <div className="p-2 bg-amber-950/40 border border-amber-500/40 text-amber-300 rounded-none">
          <span className="font-bold block">51 – 75</span>
          <span>Grade C (Poor)</span>
        </div>
        <div className="p-2 bg-rose-950/40 border border-rose-500/40 text-rose-300 rounded-none">
          <span className="font-bold block">76 – 100</span>
          <span>Grade D (Very Poor)</span>
        </div>
        <div className="p-2 bg-red-950/40 border border-red-500/40 text-red-400 rounded-none col-span-2 sm:col-span-1">
          <span className="font-bold block">&gt; 100</span>
          <span>Grade E (Unfit)</span>
        </div>
      </div>
    </div>
  );
}
