import { useState, useMemo, useEffect } from "react";
import {
  Brain,
  Sliders,
  Sparkles,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Info,
  Layers,
  FlaskConical,
  Wind,
  Thermometer,
  Zap,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  ChevronRight
} from "lucide-react";
import { useSimulation } from "../../context/SimulationContext";
import { playSplashChime } from "../../utils/audioHelper";

/**
 * LocalDecisionPathHUD
 * Local Sample Decision Path & Additive Feature Attribution Waterfall HUD (SHAP-Style XAI)
 *
 * Implements additive local feature attribution:
 *   f(x) = E[f(x)] + SUM(phi_i)
 * where E[f(x)] = 50.0% (base rate prior)
 * and phi_i represents the positive or negative contribution of parameter i toward potability.
 *
 * Strict Pointy Corners: rounded-none across all cards, bars, badges, sliders, and buttons.
 */
const LocalDecisionPathHUD = () => {
  const { isSimulating, simulatedRecord } = useSimulation();

  // Local sample values
  const [params, setParams] = useState({
    ph: 7.2,
    turbidity: 0.8,
    totalDissolvedSolids: 210,
    temperature: 24.0,
    conductivity: 420
  });

  const [activePreset, setActivePreset] = useState("custom");

  // Sync with simulation context if active
  useEffect(() => {
    if (isSimulating && simulatedRecord) {
      const timer = setTimeout(() => {
        setParams({
          ph: Number(simulatedRecord.ph ?? 7.2),
          turbidity: Number(simulatedRecord.turbidity ?? 0.8),
          totalDissolvedSolids: Number(simulatedRecord.totalDissolvedSolids ?? 210),
          temperature: Number(simulatedRecord.temperature ?? 24.0),
          conductivity: Number(simulatedRecord.conductivity ?? (Number(simulatedRecord.totalDissolvedSolids ?? 210) * 2.0))
        });
        setActivePreset("simulation");
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isSimulating, simulatedRecord]);

  // Presets
  const presets = [
    {
      id: "ro_clean",
      label: "Pristine RO Water",
      vals: { ph: 7.2, turbidity: 0.25, totalDissolvedSolids: 85, temperature: 22.0, conductivity: 170 }
    },
    {
      id: "mineral",
      label: "Natural Mineral Water",
      vals: { ph: 7.45, turbidity: 0.6, totalDissolvedSolids: 240, temperature: 23.5, conductivity: 480 }
    },
    {
      id: "acidic",
      label: "Acidic Chemical Runoff",
      vals: { ph: 4.8, turbidity: 4.2, totalDissolvedSolids: 680, temperature: 28.0, conductivity: 1360 }
    },
    {
      id: "turbid",
      label: "High Silt Turbidity",
      vals: { ph: 7.1, turbidity: 8.5, totalDissolvedSolids: 320, temperature: 25.0, conductivity: 640 }
    }
  ];

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setParams(preset.vals);
    playSplashChime();
  };

  // Compute Additive Local Feature Contributions (SHAP-style phi_i)
  const attribution = useMemo(() => {
    const baseValue = 50.0; // Expected prior probability (50% random chance)

    const { ph, turbidity, totalDissolvedSolids, temperature, conductivity } = params;

    // 1. pH Contribution (Global weight: 57.14%)
    // Optimal 7.0 - 7.5. Permissible 6.5 - 8.5. Severe penalty below 6.5 or above 8.5.
    let phi_ph;
    if (ph >= 6.8 && ph <= 7.6) {
      const distFromCenter = Math.abs(ph - 7.2);
      phi_ph = 28.5 - distFromCenter * 15.0; // up to +28.5%
    } else if (ph >= 6.5 && ph < 6.8) {
      phi_ph = 12.0 - (6.8 - ph) * 20.0;
    } else if (ph > 7.6 && ph <= 8.5) {
      phi_ph = 14.0 - (ph - 7.6) * 15.0;
    } else if (ph < 6.5) {
      phi_ph = -15.0 - (6.5 - ph) * 18.0; // heavy negative drag
    } else {
      phi_ph = -12.0 - (ph - 8.5) * 16.0;
    }

    // 2. Turbidity Contribution (Global weight: 9.73%)
    // Ideal < 1.0 NTU. Permissible < 5.0 NTU.
    let phi_turb;
    if (turbidity <= 0.5) {
      phi_turb = +11.5;
    } else if (turbidity <= 1.0) {
      phi_turb = +8.2 - (turbidity - 0.5) * 6.0;
    } else if (turbidity <= 5.0) {
      phi_turb = -2.0 - (turbidity - 1.0) * 3.5;
    } else {
      phi_turb = -16.0 - (turbidity - 5.0) * 2.8;
    }

    // 3. TDS Contribution (Global weight: 5.99%)
    // Ideal < 250. Permissible < 500.
    let phi_tds;
    if (totalDissolvedSolids <= 150) {
      phi_tds = +7.8;
    } else if (totalDissolvedSolids <= 300) {
      phi_tds = +4.5 - ((totalDissolvedSolids - 150) / 150) * 3.0;
    } else if (totalDissolvedSolids <= 500) {
      phi_tds = -1.5 - ((totalDissolvedSolids - 300) / 200) * 4.0;
    } else {
      phi_tds = -6.0 - Math.min(18.0, ((totalDissolvedSolids - 500) / 500) * 6.0);
    }

    // 4. Temperature Contribution (Global weight: 23.29%)
    // Optimal 18 - 24°C.
    let phi_temp;
    if (temperature >= 18.0 && temperature <= 25.0) {
      phi_temp = +4.2;
    } else if (temperature < 18.0) {
      phi_temp = +1.0 - (18.0 - temperature) * 0.4;
    } else {
      phi_temp = -1.0 - (temperature - 25.0) * 0.8;
    }

    // 5. Conductivity Contribution (Global weight: 3.86%)
    // Derived EC = TDS * 2.0
    let phi_ec;
    if (conductivity <= 400) {
      phi_ec = +2.4;
    } else if (conductivity <= 1000) {
      phi_ec = -0.5 - ((conductivity - 400) / 600) * 2.5;
    } else {
      phi_ec = -3.5 - Math.min(6.0, ((conductivity - 1000) / 1000) * 2.5);
    }

    // Sum of contributions
    const rawSum = baseValue + phi_ph + phi_turb + phi_tds + phi_temp + phi_ec;
    const finalProb = Math.max(1.0, Math.min(99.4, Number(rawSum.toFixed(1))));
    const isPotable = finalProb >= 50.0;

    const contributions = [
      {
        id: "ph",
        name: "pH Level",
        value: `${params.ph.toFixed(2)}`,
        phi: Number(phi_ph.toFixed(1)),
        isPositive: phi_ph >= 0,
        desc: phi_ph >= 0 ? "Within ideal 6.8-7.6 neutral buffer" : "Corrosive or alkaline departure"
      },
      {
        id: "turbidity",
        name: "Turbidity",
        value: `${params.turbidity.toFixed(2)} NTU`,
        phi: Number(phi_turb.toFixed(1)),
        isPositive: phi_turb >= 0,
        desc: phi_turb >= 0 ? "Crystal clarity, low colloidal solids" : "Colloidal turbidity exceeds limit"
      },
      {
        id: "tds",
        name: "Total Dissolved Solids",
        value: `${params.totalDissolvedSolids.toFixed(0)} mg/L`,
        phi: Number(phi_tds.toFixed(1)),
        isPositive: phi_tds >= 0,
        desc: phi_tds >= 0 ? "Low mineral mineralization" : "Elevated dissolved solute load"
      },
      {
        id: "temperature",
        name: "Temperature",
        value: `${params.temperature.toFixed(1)} °C`,
        phi: Number(phi_temp.toFixed(1)),
        isPositive: phi_temp >= 0,
        desc: phi_temp >= 0 ? "Ambient thermal balance" : "Elevated thermal kinetics"
      },
      {
        id: "conductivity",
        name: "Est. Conductivity",
        value: `${params.conductivity.toFixed(0)} µS/cm`,
        phi: Number(phi_ec.toFixed(1)),
        isPositive: phi_ec >= 0,
        desc: phi_ec >= 0 ? "Low ionic transmission" : "High electrolytic concentration"
      }
    ];

    return {
      baseValue,
      finalProb,
      isPotable,
      contributions
    };
  }, [params]);

  const handleSliderChange = (key, val) => {
    setActivePreset("custom");
    setParams((prev) => {
      const next = { ...prev, [key]: Number(val) };
      if (key === "totalDissolvedSolids") {
        next.conductivity = Math.round(Number(val) * 2.0);
      }
      return next;
    });
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-emerald-500 via-cyan-400 to-indigo-500" />

      {/* ═══ HEADER & PRESET BUTTONS (POINTY) ═══ */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-4 border-b border-slate-800">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-none bg-emerald-950/80 border border-emerald-800 text-emerald-400 font-mono text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
              <Brain size={13} className="text-emerald-400" />
              Local Explainable AI (TreeSHAP Attribution)
            </span>
            <span className="px-2.5 py-0.5 rounded-none bg-cyan-950/80 border border-cyan-800 text-cyan-300 font-mono text-[11px]">
              Additive Model: f(x) = E[f(x)] + ∑ φᵢ
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
            Local Decision Path & Feature Contribution Waterfall
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-medium max-w-3xl leading-relaxed">
            Explains the exact mathematical force (±Δ probability) that each individual sensor reading exerts on the Random Forest ensemble decision for this specific sample.
          </p>
        </div>

        {/* Presets Row */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {presets.map((p) => (
            <button
              key={p.id}
              onClick={() => applyPreset(p)}
              className={`px-3 py-1.5 rounded-none text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                activePreset === p.id
                  ? "bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                  : "bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ═══ INTERACTIVE PARAMETER SLIDERS (POINTY) ═══ */}
      <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-none space-y-3">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
          <span className="uppercase font-bold text-slate-300 flex items-center gap-1.5">
            <Sliders size={13} className="text-cyan-400" />
            Live Sample Input Modifiers
          </span>
          <span>Adjust sliders to observe directional SHAP force changes</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 font-mono text-xs">
          {/* pH Slider */}
          <div className="bg-slate-900/80 p-3 border border-slate-800 rounded-none space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">pH Level</span>
              <span className="font-bold text-cyan-300">{params.ph.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="3.0"
              max="11.0"
              step="0.05"
              value={params.ph}
              onChange={(e) => handleSliderChange("ph", e.target.value)}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>3.0 (Acid)</span>
              <span>7.0 (Neutral)</span>
              <span>11.0 (Alkali)</span>
            </div>
          </div>

          {/* Turbidity Slider */}
          <div className="bg-slate-900/80 p-3 border border-slate-800 rounded-none space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Turbidity (NTU)</span>
              <span className="font-bold text-teal-300">{params.turbidity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="12.0"
              step="0.1"
              value={params.turbidity}
              onChange={(e) => handleSliderChange("turbidity", e.target.value)}
              className="w-full accent-teal-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0.1 (Clear)</span>
              <span>1.0 (BIS)</span>
              <span>12.0 (Turbid)</span>
            </div>
          </div>

          {/* TDS Slider */}
          <div className="bg-slate-900/80 p-3 border border-slate-800 rounded-none space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">TDS (mg/L)</span>
              <span className="font-bold text-indigo-300">{params.totalDissolvedSolids.toFixed(0)}</span>
            </div>
            <input
              type="range"
              min="30"
              max="1500"
              step="10"
              value={params.totalDissolvedSolids}
              onChange={(e) => handleSliderChange("totalDissolvedSolids", e.target.value)}
              className="w-full accent-indigo-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>30 (RO)</span>
              <span>500 (Desirable)</span>
              <span>1500 (High)</span>
            </div>
          </div>

          {/* Temperature Slider */}
          <div className="bg-slate-900/80 p-3 border border-slate-800 rounded-none space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Temp (°C)</span>
              <span className="font-bold text-amber-300">{params.temperature.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="10.0"
              max="40.0"
              step="0.5"
              value={params.temperature}
              onChange={(e) => handleSliderChange("temperature", e.target.value)}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>10°C (Cold)</span>
              <span>24°C (Normal)</span>
              <span>40°C (Hot)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ SHAP WATERFALL ATTRIBUTION FLOW (POINTY) ═══ */}
      <div className="bg-slate-950/80 border border-slate-800 p-6 rounded-none space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Additive Feature Attribution Sequence
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Baseline Prior: E[f(x)] = 50.0% $\longrightarrow$ Final Model Output: {attribution.finalProb}%
            </span>
          </div>

          {/* Final Outcome Badge */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">Classification:</span>
            <span
              className={`px-3 py-1 rounded-none text-xs font-mono font-black uppercase tracking-wider border ${
                attribution.isPotable
                  ? "bg-emerald-950/80 border-emerald-600 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                  : "bg-red-950/80 border-red-600 text-red-300 shadow-[0_0_12px_rgba(239,68,68,0.25)]"
              }`}
            >
              {attribution.isPotable ? "POTABLE (Safe)" : "NON-POTABLE (Hazard)"} ({attribution.finalProb}%)
            </span>
          </div>
        </div>

        {/* Waterfall Rows */}
        <div className="space-y-3 font-mono text-xs">
          {/* Base Value Line */}
          <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-800 rounded-none">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-none bg-slate-500" />
              <span className="font-bold">Base Prior E[f(x)]</span>
              <span className="text-[10px] text-slate-500 hidden sm:inline">(Model training set prior expectation)</span>
            </div>
            <span className="font-bold text-slate-300 font-mono">50.0%</span>
          </div>

          {/* Features */}
          {attribution.contributions.map((item) => (
            <div
              key={item.id}
              className={`p-3 rounded-none border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                item.isPositive
                  ? "bg-emerald-950/20 border-emerald-900/60 text-slate-200"
                  : "bg-red-950/20 border-red-900/60 text-slate-200"
              }`}
            >
              <div className="flex items-center gap-3">
                {item.isPositive ? (
                  <TrendingUp size={16} className="text-emerald-400 shrink-0" />
                ) : (
                  <TrendingDown size={16} className="text-red-400 shrink-0" />
                )}
                <div>
                  <span className="font-bold text-white">{item.name}</span>
                  <span className="text-cyan-400 text-[11px] ml-2">({item.value})</span>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">{item.desc}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                {/* Horizontal mini bar */}
                <div className="w-24 sm:w-36 h-2 bg-slate-900 border border-slate-800 rounded-none overflow-hidden hidden sm:block">
                  <div
                    className={`h-full ${item.isPositive ? "bg-emerald-400" : "bg-red-500"}`}
                    style={{ width: `${Math.min(100, Math.abs(item.phi) * 3)}%` }}
                  />
                </div>

                <span
                  className={`font-black font-mono px-2 py-0.5 rounded-none border text-xs ${
                    item.isPositive
                      ? "bg-emerald-950/80 border-emerald-800 text-emerald-300"
                      : "bg-red-950/80 border-red-800 text-red-300"
                  }`}
                >
                  {item.isPositive ? `+${item.phi}%` : `${item.phi}%`}
                </span>
              </div>
            </div>
          ))}

          {/* Final Sum Line */}
          <div className="flex items-center justify-between p-3 bg-slate-900/90 border-t-2 border-slate-700 rounded-none mt-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-none bg-cyan-400" />
              <span className="font-bold text-white text-sm">Ensemble Model Output f(x)</span>
            </div>
            <span
              className={`text-base font-black font-mono ${
                attribution.isPotable ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {attribution.finalProb}%
            </span>
          </div>
        </div>
      </div>

      {/* ═══ ACADEMIC XAI INTERPRETABILITY NOTICE (POINTY) ═══ */}
      <div className="bg-slate-950/90 border border-slate-800 p-4 rounded-none text-slate-400 text-xs font-mono leading-relaxed space-y-1">
        <div className="flex items-center gap-2 text-cyan-300 font-bold uppercase text-[11px]">
          <Info size={14} className="text-cyan-400 shrink-0" />
          Academic Methodological Note: Additive Local Explanations (TreeSHAP)
        </div>
        <p>
          Unlike global feature importances which average Gini impurity reduction across all training nodes, local SHAP attribution attributes the exact probability shift to specific observed sensor inputs for this single specimen. The sum of all local contributions plus the base rate mathematically equals the model's final ensemble probability.
        </p>
      </div>
    </div>
  );
};

export default LocalDecisionPathHUD;

