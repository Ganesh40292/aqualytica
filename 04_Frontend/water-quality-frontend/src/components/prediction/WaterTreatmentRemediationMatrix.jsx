import { useMemo } from "react";
import {
  Wrench,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Home,
  Sprout,
  Factory,
  Activity
} from "lucide-react";
import { evaluateWaterSuitability } from "../../utils/waterSuitabilityUtils";

const SECTOR_ICONS = {
  drinking: Droplets,
  domestic: Home,
  irrigation: Sprout,
  industrial: Factory
};

const LEVEL_STYLES = {
  safe: {
    badge: "bg-emerald-950/60 border-emerald-500/50 text-emerald-300",
    card: "border-emerald-500/30 bg-emerald-950/15",
    icon: "text-emerald-400"
  },
  caution: {
    badge: "bg-amber-950/60 border-amber-500/50 text-amber-300",
    card: "border-amber-500/30 bg-amber-950/15",
    icon: "text-amber-400"
  },
  unsafe: {
    badge: "bg-rose-950/60 border-rose-500/50 text-rose-300",
    card: "border-rose-500/40 bg-rose-950/20",
    icon: "text-rose-400"
  }
};

/**
 * Deterministic BIS IS 10500:2012 Water Usage Suitability Matrix & Engineering Remediation Panel.
 * Evaluates all 5 physicochemical measurements using explicit statutory thresholds with zero AI filler.
 */
export default function WaterTreatmentRemediationMatrix({ sampleData }) {
  const ph = Number(sampleData?.ph ?? 7.2);
  const turb = Number(sampleData?.turbidity ?? 0.85);
  const tds = Number(sampleData?.totalDissolvedSolids ?? sampleData?.tds ?? 180);
  const ec = Number(sampleData?.conductivity ?? sampleData?.ec ?? tds * 2.0);
  const temp = Number(sampleData?.temperature ?? 24.5);

  const suitability = useMemo(
    () =>
      evaluateWaterSuitability({
        ph,
        turbidity: turb,
        totalDissolvedSolids: tds,
        conductivity: ec
      }),
    [ph, turb, tds, ec]
  );

  const parameterActions = useMemo(() => {
    const actions = [];

    // 1. pH Value (BIS Acceptable: 6.5 - 8.5; No relaxation)
    if (ph < 6.5) {
      actions.push({
        id: "ph",
        parameter: "pH Level",
        observed: ph.toFixed(2),
        target: "6.5 – 8.5 (No relaxation)",
        priority: "Corrective",
        level: "unsafe",
        issue: "Acidic water accelerates corrosion and heavy-metal leaching in distribution lines.",
        treatment: "Pass through a Calcite (CaCO₃) / Corosex neutralizing media bed or apply food-grade soda ash dosing."
      });
    } else if (ph > 8.5) {
      actions.push({
        id: "ph",
        parameter: "pH Level",
        observed: ph.toFixed(2),
        target: "6.5 – 8.5 (No relaxation)",
        priority: "Corrective",
        level: "unsafe",
        issue: "Alkaline excess causes bitter taste, mineral scaling, and lowered chlorine disinfection efficacy.",
        treatment: "Apply proportional food-grade citric acid / sodium bisulfate dosing or CO₂ injection pH trim."
      });
    } else {
      actions.push({
        id: "ph",
        parameter: "pH Level",
        observed: ph.toFixed(2),
        target: "6.5 – 8.5 (No relaxation)",
        priority: "Compliant",
        level: "safe",
        issue: "Within BIS IS 10500:2012 neutral range.",
        treatment: "No chemical pH correction required."
      });
    }

    // 2. Turbidity (BIS Acceptable: 1.0 NTU; Permissible: 5.0 NTU)
    if (turb > 5.0) {
      actions.push({
        id: "turbidity",
        parameter: "Turbidity",
        observed: `${turb.toFixed(2)} NTU`,
        target: "≤ 1.0 Acceptable / ≤ 5.0 Permissible",
        priority: "Corrective",
        level: "unsafe",
        issue: "Suspended particulates exceed BIS permissible ceiling and shield microbes from disinfection.",
        treatment: "Alum / Poly-Aluminum Chloride (PAC) coagulation + sedimentation followed by dual-media sand and 1–5 µm filtration."
      });
    } else if (turb > 1.0) {
      actions.push({
        id: "turbidity",
        parameter: "Turbidity",
        observed: `${turb.toFixed(2)} NTU`,
        target: "≤ 1.0 Acceptable / ≤ 5.0 Permissible",
        priority: "Preventive",
        level: "caution",
        issue: "Exceeds 1.0 NTU desirable clarity target (within 5.0 NTU permissible ceiling).",
        treatment: "Install 5-micron sediment cartridge pre-filtration before downstream membranes or UV stage."
      });
    } else {
      actions.push({
        id: "turbidity",
        parameter: "Turbidity",
        observed: `${turb.toFixed(2)} NTU`,
        target: "≤ 1.0 Acceptable / ≤ 5.0 Permissible",
        priority: "Compliant",
        level: "safe",
        issue: "Water clarity complies with BIS acceptable limit.",
        treatment: "Routine coarse particulate screening only."
      });
    }

    // 3. Total Dissolved Solids (BIS Acceptable: 500 mg/L; Permissible: 2000 mg/L)
    if (tds > 2000) {
      actions.push({
        id: "tds",
        parameter: "Total Dissolved Solids",
        observed: `${Math.round(tds)} mg/L`,
        target: "≤ 500 Acceptable / ≤ 2000 Permissible",
        priority: "Corrective",
        level: "unsafe",
        issue: "Extreme dissolved mineral/salt load exceeds BIS permissible ceiling.",
        treatment: "High-rejection Thin-Film Composite Reverse Osmosis (TFC-RO) desalination with pre-carbon and remineralization bypass."
      });
    } else if (tds > 500) {
      actions.push({
        id: "tds",
        parameter: "Total Dissolved Solids",
        observed: `${Math.round(tds)} mg/L`,
        target: "≤ 500 Acceptable / ≤ 2000 Permissible",
        priority: "Preventive",
        level: "caution",
        issue: "Exceeds 500 mg/L acceptable taste/palatability threshold (within 2000 mg/L permissible ceiling).",
        treatment: "Partial Reverse Osmosis (RO) or Nanofiltration blending to lower TDS below 500 mg/L."
      });
    } else {
      actions.push({
        id: "tds",
        parameter: "Total Dissolved Solids",
        observed: `${Math.round(tds)} mg/L`,
        target: "≤ 500 Acceptable / ≤ 2000 Permissible",
        priority: "Compliant",
        level: "safe",
        issue: "Dissolved salt content within BIS desirable bound.",
        treatment: "No demineralization needed; preserve natural mineral balance."
      });
    }

    // 4. Electrical Conductivity (Derived EC = TDS * 2.0 µS/cm; Guideline <= 1000 acceptable / <= 1500 guardrail)
    if (ec > 1500) {
      actions.push({
        id: "conductivity",
        parameter: "Conductivity (EC)",
        observed: `${Math.round(ec)} µS/cm`,
        target: "≤ 1000 Routine / ≤ 1500 Guardrail",
        priority: "Corrective",
        level: "unsafe",
        issue: "High ionic conductance signals elevated dissolved electrolytes and scaling risk.",
        treatment: "Reverse Osmosis (RO) or mixed-bed ion-exchange demineralization prior to potable supply."
      });
    } else if (ec > 1000) {
      actions.push({
        id: "conductivity",
        parameter: "Conductivity (EC)",
        observed: `${Math.round(ec)} µS/cm`,
        target: "≤ 1000 Routine / ≤ 1500 Guardrail",
        priority: "Preventive",
        level: "caution",
        issue: "Moderate ionic strength; monitor salinity for corrosion or agricultural salt accumulation.",
        treatment: "Apply scale-inhibitor conditioning for utility lines or RO polishing for drinking taps."
      });
    } else {
      actions.push({
        id: "conductivity",
        parameter: "Conductivity (EC)",
        observed: `${Math.round(ec)} µS/cm`,
        target: "≤ 1000 Routine / ≤ 1500 Guardrail",
        priority: "Compliant",
        level: "safe",
        issue: "Ionic conductivity is within nominal low-salinity limits.",
        treatment: "No ionic treatment required."
      });
    }

    // 5. Temperature (Ambient Characterization: 5 - 35 °C)
    if (temp > 35.0 || temp < 5.0) {
      actions.push({
        id: "temperature",
        parameter: "Temperature",
        observed: `${temp.toFixed(1)} °C`,
        target: "5.0 – 35.0 °C (Ambient)",
        priority: "Preventive",
        level: "caution",
        issue:
          temp > 35.0
            ? "Elevated temperature lowers dissolved oxygen and accelerates bacterial growth in storage tanks."
            : "Near-freezing water reduces chemical coagulation rates and risks pipe freeze stress.",
        treatment:
          temp > 35.0
            ? "Insulate storage/pipelines against solar heat gain, aerate, and ensure active UV/chlorine residual."
            : "Extend coagulant mixing contact time and insulate exposed distribution lines."
      });
    } else {
      actions.push({
        id: "temperature",
        parameter: "Temperature",
        observed: `${temp.toFixed(1)} °C`,
        target: "5.0 – 35.0 °C (Ambient)",
        priority: "Compliant",
        level: "safe",
        issue: "Within normal ambient physicochemical operating window.",
        treatment: "No thermal conditioning required."
      });
    }

    return actions;
  }, [ph, turb, tds, ec, temp]);

  const correctiveCount = parameterActions.filter((a) => a.priority === "Corrective").length;
  const preventiveCount = parameterActions.filter((a) => a.priority === "Preventive").length;

  return (
    <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-none space-y-6 shadow-xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-wider">
              Water Suitability Matrix & Treatment Recommender
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Deterministic sector compatibility and parameter-specific treatment actions under BIS IS 10500:2012 &amp; FAO / IS 11624.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs shrink-0">
          <span
            className={`px-3 py-1.5 border font-bold uppercase ${
              correctiveCount > 0
                ? "bg-rose-950/60 border-rose-500/50 text-rose-300"
                : preventiveCount > 0
                ? "bg-amber-950/60 border-amber-500/50 text-amber-300"
                : "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
            }`}
          >
            {correctiveCount > 0
              ? `${correctiveCount} Corrective Action${correctiveCount > 1 ? "s" : ""}`
              : preventiveCount > 0
              ? `${preventiveCount} Preventive Check${preventiveCount > 1 ? "s" : ""}`
              : "All 5 Parameters Compliant"}
          </span>
        </div>
      </div>

      {/* Active Sample Baseline */}
      <div className="p-3.5 bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slate-300">
          <span>
            pH:{" "}
            <strong className={ph < 6.5 || ph > 8.5 ? "text-rose-400" : "text-white"}>
              {ph.toFixed(2)}
            </strong>
          </span>
          <span>
            Turbidity:{" "}
            <strong className={turb > 5 ? "text-rose-400" : turb > 1 ? "text-amber-400" : "text-white"}>
              {turb.toFixed(2)} NTU
            </strong>
          </span>
          <span>
            TDS:{" "}
            <strong className={tds > 2000 ? "text-rose-400" : tds > 500 ? "text-amber-400" : "text-white"}>
              {Math.round(tds)} mg/L
            </strong>
          </span>
          <span>
            Conductivity:{" "}
            <strong className={ec > 1500 ? "text-rose-400" : ec > 1000 ? "text-amber-400" : "text-white"}>
              {Math.round(ec)} µS/cm
            </strong>
          </span>
          <span>
            Temp: <strong className="text-white">{temp.toFixed(1)} °C</strong>
          </span>
        </div>

        <span className="text-[11px] font-bold uppercase text-cyan-300">
          Primary Recommendation: {suitability.bestSuitability}
        </span>
      </div>

      {/* Section 1: 4-Sector Water Usage Suitability Matrix */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <ShieldCheck size={14} className="text-cyan-400" />
            <span>1. Sector Usage Compatibility</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-500">4 Application Sectors</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {suitability.categories.map((cat) => {
            const Icon = SECTOR_ICONS[cat.id] || Droplets;
            const style = LEVEL_STYLES[cat.level] || LEVEL_STYLES.caution;
            return (
              <div
                key={cat.id}
                className={`p-4 border rounded-none space-y-2.5 flex flex-col justify-between ${style.card}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon size={15} className={style.icon} />
                      <span className="text-xs font-bold text-white uppercase tracking-wide">
                        {cat.label}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 border text-[10px] font-mono font-bold uppercase ${style.badge}`}>
                      {cat.status}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">{cat.standard}</div>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{cat.reason}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: 5-Parameter Treatment & Remediation Actions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Activity size={14} className="text-cyan-400" />
            <span>2. Parameter-Specific Treatment Actions</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-500">5 Physicochemical Checks</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {parameterActions.map((item) => {
            const style = LEVEL_STYLES[item.level] || LEVEL_STYLES.safe;
            return (
              <div
                key={item.id}
                className={`p-4 bg-slate-950/70 border rounded-none space-y-2.5 ${
                  item.level === "unsafe"
                    ? "border-l-4 border-l-rose-500 border-slate-800"
                    : item.level === "caution"
                    ? "border-l-4 border-l-amber-500 border-slate-800"
                    : "border-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <div>
                    <div className="text-xs font-bold text-white uppercase tracking-wide">
                      {item.parameter}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Observed: <span className="text-white font-bold">{item.observed}</span> &bull; Target: {item.target}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 border text-[10px] font-mono font-bold uppercase shrink-0 flex items-center gap-1 ${style.badge}`}>
                    {item.level === "safe" ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                    {item.priority}
                  </span>
                </div>

                <div className="text-xs text-slate-300 leading-relaxed">{item.issue}</div>
                <div className="p-2.5 bg-slate-900/70 border border-slate-800/80 text-xs">
                  <span className="text-[10px] font-mono font-bold uppercase text-cyan-400 block mb-0.5">
                    Recommended Treatment
                  </span>
                  <span className="text-slate-200">{item.treatment}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Statutory Note */}
      <div className="p-3.5 bg-slate-950/80 border border-slate-800 text-xs text-slate-400 leading-relaxed">
        <strong className="text-slate-200">Verification Note:</strong> Physicochemical remediation recommendations apply to pH, Turbidity, TDS, Conductivity, and Temperature under BIS IS 10500:2012. Microbiological safety for direct drinking requires active disinfection (e.g., UV-C / chlorination) and coliform assay verification.
      </div>
    </div>
  );
}
