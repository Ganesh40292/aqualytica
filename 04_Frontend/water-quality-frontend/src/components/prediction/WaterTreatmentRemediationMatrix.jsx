import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Wrench, 
  Droplets, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Wind, 
  Activity, 
  Thermometer, 
  Zap, 
  Flame, 
  Cpu, 
  ArrowRight,
  Filter,
  Sparkles
} from "lucide-react";

export default function WaterTreatmentRemediationMatrix({ sampleData }) {
  const [selectedStage, setSelectedStage] = useState("all");

  // Fallback nominal or active values
  const ph = Number(sampleData?.ph ?? 7.2);
  const turb = Number(sampleData?.turbidity ?? 1.2);
  const tds = Number(sampleData?.totalDissolvedSolids ?? sampleData?.tds ?? 240);
  const temp = Number(sampleData?.temperature ?? 25.0);

  // Remediation stage evaluations based on actual physical values
  const stages = useMemo(() => {
    const isPhLow = ph < 6.5;
    const isPhHigh = ph > 8.5;
    const isTurbHigh = turb > 1.0;
    const isTdsHigh = tds > 500;

    return [
      {
        id: "sediment",
        stepNumber: "01",
        title: "Sediment & Flocculation Pre-Treatment",
        target: "Turbidity & Suspended Solids",
        icon: Wind,
        status: isTurbHigh ? "URGENT ACTION" : "ROUTINE",
        statusColor: isTurbHigh ? "text-amber-400 bg-amber-950/60 border-amber-500/60" : "text-emerald-400 bg-emerald-950/40 border-emerald-500/40",
        required: isTurbHigh,
        method: isTurbHigh ? "Alum/Poly-aluminum chloride (PAC) dosing + 5-micron spun polypropylene depth filter" : "Standard 10-micron mechanical cartridge",
        impact: `Current turbidity is ${turb.toFixed(2)} NTU. ${isTurbHigh ? 'Exceeds ideal target (1.0 NTU). Pre-filtration required to prevent downstream RO membrane fouling.' : 'Clarity is within acceptable range; routine coarse filtration sufficient.'}`,
        specs: {
          recoveryRate: "95% - 98%",
          powerDraw: "0.25 kW (Centrifugal booster)",
          flowRate: "250 - 500 LPH"
        }
      },
      {
        id: "neutralization",
        stepNumber: "02",
        title: "pH Balancing & Chemical Neutralization",
        target: "Acidity / Alkalinity Balance",
        icon: Activity,
        status: (isPhLow || isPhHigh) ? "URGENT ACTION" : "PASS-THROUGH",
        statusColor: (isPhLow || isPhHigh) ? "text-red-400 bg-red-950/60 border-red-500/60" : "text-emerald-400 bg-emerald-950/40 border-emerald-500/40",
        required: isPhLow || isPhHigh,
        method: isPhLow 
          ? "Calcite (Calcium Carbonate) / Corosex neutralizing filter bed with automatic backwash" 
          : isPhHigh 
          ? "Food-grade citric acid / sodium bisulfate chemical metering pump" 
          : "Natural buffering equilibrium (No chemical reagent injection needed)",
        impact: `Current pH is ${ph.toFixed(2)}. ${isPhLow ? 'Acidic: High risk of copper/lead pipe leaching. Calcite mineralization required.' : isPhHigh ? 'Alkaline: Risk of bitter taste and scale formation. Mild acid injection required.' : 'Balanced neutral condition (6.5 - 8.5 pH compliant).' }`,
        specs: {
          recoveryRate: "99%",
          powerDraw: "0.05 kW (Chemical dosing pump)",
          flowRate: "Variable proportional injection"
        }
      },
      {
        id: "ro",
        stepNumber: "03",
        title: "Thin-Film Composite Reverse Osmosis (TFC-RO)",
        target: "Total Dissolved Solids & Heavy Ions",
        icon: Layers,
        status: isTdsHigh ? "URGENT ACTION" : (tds > 300 ? "RECOMMENDED" : "PASS-THROUGH"),
        statusColor: isTdsHigh ? "text-red-400 bg-red-950/60 border-red-500/60" : tds > 300 ? "text-amber-400 bg-amber-950/40 border-amber-500/40" : "text-emerald-400 bg-emerald-950/40 border-emerald-500/40",
        required: isTdsHigh || tds > 300,
        method: isTdsHigh
          ? "High-pressure spiral-wound polyamide TFC-RO membrane (0.0001 micron pores) @ 150 PSI"
          : "Nanofiltration / Activated carbon demineralization polishing stage",
        impact: `Current TDS is ${tds.toFixed(0)} ppm. ${isTdsHigh ? 'Exceeds WHO 500 ppm desirable bound. Full RO membrane demineralization necessary.' : 'Within desirable bounds. Micro-filtration or partial bypass blending acceptable.'}`,
        specs: {
          recoveryRate: isTdsHigh ? "45% - 55% (Standard RO)" : "75% (High efficiency)",
          powerDraw: "0.75 - 1.20 kW (High pressure vane pump)",
          flowRate: "100 - 250 LPH permeate"
        }
      },
      {
        id: "disinfection",
        stepNumber: "04",
        title: "Germicidal UV-C & Catalytic Carbon Polishing",
        target: "Microbial Pathogens & Organic Volatiles",
        icon: Zap,
        status: "MANDATORY BARRIER",
        statusColor: "text-cyan-400 bg-cyan-950/60 border-cyan-500/60",
        required: true,
        method: "Continuous ultraviolet UV-C irradiation (254 nm wavelength @ 40 mJ/cm²) + Coconut-shell GAC post-filter",
        impact: "Vital multi-barrier safeguard: Destroys bacterial DNA/RNA (E. coli, coliforms, cysts) and removes residual chlorine or VOC odors without altering mineral balance.",
        specs: {
          recoveryRate: "100% (No reject stream)",
          powerDraw: "16 W - 35 W (Low-pressure mercury lamp)",
          flowRate: "Up to 600 LPH continuous"
        }
      }
    ];
  }, [ph, turb, tds]);

  const urgentCount = stages.filter(s => s.required && s.status === "URGENT ACTION").length;

  return (
    <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-none space-y-6 shadow-xl backdrop-blur-xl font-mono">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-black text-white uppercase tracking-wider">
              Multi-Stage Water Treatment & Remediation Matrix
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            SCADA Multi-Barrier Engineering Actions &bull; Dynamically Calibrated to Measured Contaminants
          </p>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-slate-500 font-bold uppercase">Engineering Status:</span>
          <span className={`px-2.5 py-1 text-[11px] font-bold border rounded-none ${
            urgentCount > 0 
              ? "bg-red-950/60 border-red-500/60 text-red-300 animate-pulse" 
              : "bg-emerald-950/60 border-emerald-500/60 text-emerald-300"
          }`}>
            {urgentCount > 0 ? `${urgentCount} Treatment Stages Triggered` : "All Stages Nominal"}
          </span>
        </div>
      </div>

      {/* Measured Sample Parameters Reference Strip */}
      <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-none flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-400 uppercase font-bold text-[10px]">Active Sample Baseline:</span>
        <div className="flex items-center gap-4 text-[11px]">
          <span>pH: <strong className={ph < 6.5 || ph > 8.5 ? "text-amber-400" : "text-white"}>{ph.toFixed(2)}</strong></span>
          <span>Turbidity: <strong className={turb > 1.0 ? "text-amber-400" : "text-white"}>{turb.toFixed(2)} NTU</strong></span>
          <span>TDS: <strong className={tds > 500 ? "text-amber-400" : "text-white"}>{tds.toFixed(0)} ppm</strong></span>
          <span>Temp: <strong className="text-white">{temp.toFixed(1)}°C</strong></span>
        </div>
        <span className="text-[10px] text-cyan-400 uppercase font-bold">Auto-Tuned Pipeline</span>
      </div>

      {/* 4-Stage Multi-Barrier Flow Grid (Pointy Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stages.map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.id}
              className={`p-5 bg-slate-950/80 border rounded-none space-y-3 transition-all ${
                stage.status === "URGENT ACTION" 
                  ? "border-l-4 border-amber-500 border-t border-r border-b border-slate-800 hover:border-amber-400" 
                  : "border-slate-800 hover:border-cyan-500/40"
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-black text-cyan-400 font-mono">
                    STAGE {stage.stepNumber}
                  </span>
                  <span className="text-xs font-bold text-white uppercase">
                    {stage.title}
                  </span>
                </div>
                <span className={`px-2 py-0.5 border text-[9px] font-black uppercase rounded-none ${stage.statusColor}`}>
                  {stage.status}
                </span>
              </div>

              {/* Target & Method Description */}
              <div className="space-y-1.5 text-xs">
                <div className="text-[11px] text-slate-400">
                  <span className="text-slate-500 uppercase text-[10px] block font-bold">Recommended Treatment Method:</span>
                  <span className="text-slate-200 font-semibold">{stage.method}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                  {stage.impact}
                </p>
              </div>

              {/* Engineering Operating Specifications */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[10px]">
                <div className="p-1.5 bg-slate-900/60 border border-slate-800 rounded-none">
                  <span className="text-slate-500 block uppercase">Recovery</span>
                  <span className="text-cyan-300 font-bold">{stage.specs.recoveryRate}</span>
                </div>
                <div className="p-1.5 bg-slate-900/60 border border-slate-800 rounded-none">
                  <span className="text-slate-500 block uppercase">Power Draw</span>
                  <span className="text-amber-300 font-bold">{stage.specs.powerDraw}</span>
                </div>
                <div className="p-1.5 bg-slate-900/60 border border-slate-800 rounded-none">
                  <span className="text-slate-500 block uppercase">Throughput</span>
                  <span className="text-emerald-300 font-bold">{stage.specs.flowRate}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Engineering Scientific Notice (Strict Pointy Box) */}
      <div className="p-4 bg-slate-950/90 border-l-4 border-cyan-500 border-t border-r border-b border-slate-800 rounded-none text-xs text-slate-300 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-white uppercase tracking-wider block font-mono text-[11px]">
            SCADA Multi-Barrier Principle & Drinking Water Certification
          </span>
          <p className="mt-1 text-slate-400 text-[11px] leading-relaxed">
            The World Health Organization (WHO) Guidelines for Drinking-water Quality advocate the Multiple-Barrier Concept: no single treatment stage provides total safety against biological, chemical, and physical pollutants. Physical monitoring metrics (pH, Turbidity, TDS, Temp, EC) guide chemical dosing and membrane cycles, but statutory compliance requires certified laboratory biological assay verification.
          </p>
        </div>
      </div>
    </div>
  );
}

