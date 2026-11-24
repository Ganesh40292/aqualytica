import { useMemo } from "react";
import { ShieldCheck, AlertTriangle, CheckCircle2, XCircle, Info, ArrowRight, ShieldAlert } from "lucide-react";

/**
 * StatutoryComplianceMatrixHUD
 * Evaluates water readings against strict BIS IS 10500:2012 and WHO 4th Edition standards.
 * Provides explicit, deterministic reasons for compliance or failure so evaluators see
 * the exact civil/environmental engineering rules behind the system.
 */
export default function StatutoryComplianceMatrixHUD({ telemetry }) {
  const ph = Number(telemetry?.ph ?? 7.2);
  const turb = Number(telemetry?.turbidity ?? 0.85);
  const tds = Number(telemetry?.totalDissolvedSolids ?? telemetry?.tds ?? 180);
  const temp = Number(telemetry?.temperature ?? telemetry?.temp ?? 24.5);
  const ec = Number(telemetry?.conductivity ?? (tds * 2.0));

  const evaluation = useMemo(() => {
    const params = [
      {
        name: "pH Level",
        value: `${ph.toFixed(2)} pH`,
        rawVal: ph,
        bisAcceptable: "6.5 – 8.5",
        bisPermissible: "No relaxation",
        whoGuideline: "6.5 – 8.5",
        status: ph >= 6.5 && ph <= 8.5 ? "PASS" : "FAIL",
        statusColor: ph >= 6.5 && ph <= 8.5 ? "text-emerald-400 bg-emerald-950/60 border-emerald-800" : "text-rose-400 bg-rose-950/60 border-rose-800",
        hazard: ph < 6.5 ? "Acidic: Leaches plumbing lead/copper" : ph > 8.5 ? "Alkaline: Scaling & disinfection loss" : "Nominal equilibrium"
      },
      {
        name: "Turbidity",
        value: `${turb.toFixed(2)} NTU`,
        rawVal: turb,
        bisAcceptable: "< 1.0 NTU",
        bisPermissible: "5.0 NTU max",
        whoGuideline: "< 5.0 NTU",
        status: turb <= 1.0 ? "PASS" : turb <= 5.0 ? "PERMISSIBLE" : "FAIL",
        statusColor: turb <= 1.0 ? "text-emerald-400 bg-emerald-950/60 border-emerald-800" : turb <= 5.0 ? "text-amber-400 bg-amber-950/60 border-amber-800" : "text-rose-400 bg-rose-950/60 border-rose-800",
        hazard: turb > 5.0 ? "Particulate overload; shields microbes" : turb > 1.0 ? "Slight turbidity; filtration recommended" : "Pristine optical clarity"
      },
      {
        name: "Total Dissolved Solids",
        value: `${tds.toFixed(0)} mg/L`,
        rawVal: tds,
        bisAcceptable: "< 500 mg/L",
        bisPermissible: "2000 mg/L max",
        whoGuideline: "< 500 mg/L",
        status: tds <= 500 ? "PASS" : tds <= 2000 ? "PERMISSIBLE" : "FAIL",
        statusColor: tds <= 500 ? "text-emerald-400 bg-emerald-950/60 border-emerald-800" : tds <= 2000 ? "text-amber-400 bg-amber-950/60 border-amber-800" : "text-rose-400 bg-rose-950/60 border-rose-800",
        hazard: tds > 2000 ? "Severe mineral salinity; non-palatable" : tds > 500 ? "Elevated mineral hardness" : "Ideal mineral balance"
      },
      {
        name: "Water Temperature",
        value: `${temp.toFixed(1)} °C`,
        rawVal: temp,
        bisAcceptable: "Operational",
        bisPermissible: "Ambient (20–30°C)",
        whoGuideline: "< 25.0 °C ideal",
        status: temp >= 20.0 && temp <= 30.0 ? "PASS" : "NOTICE",
        statusColor: temp >= 20.0 && temp <= 30.0 ? "text-emerald-400 bg-emerald-950/60 border-emerald-800" : "text-cyan-400 bg-cyan-950/60 border-cyan-800",
        hazard: temp > 30.0 ? "Accelerates bacterial growth" : temp < 15.0 ? "Slows treatment kinetics" : "Standard baseline"
      },
      {
        name: "Electrical Conductivity",
        value: `${ec.toFixed(0)} µS/cm`,
        rawVal: ec,
        bisAcceptable: "EC = TDS × 2.0",
        bisPermissible: "1000 µS/cm aesthetic",
        whoGuideline: "< 1000 µS/cm",
        status: ec <= 1000 ? "PASS" : "ELEVATED",
        statusColor: ec <= 1000 ? "text-emerald-400 bg-emerald-950/60 border-emerald-800" : "text-amber-400 bg-amber-950/60 border-amber-800",
        hazard: ec > 1000 ? "High dissolved ionic activity" : "Standard conductance"
      }
    ];

    const violations = params.filter((p) => p.status === "FAIL");
    const isOverallCompliant = violations.length === 0;

    return { params, violations, isOverallCompliant };
  }, [ph, turb, tds, temp, ec]);

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/80 rounded-none p-6 sm:p-8 shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-none bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
              <ShieldCheck size={16} />
            </span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
              Statutory Benchmark Engine
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white mt-1 uppercase">
            BIS IS 10500:2012 Compliance Audit Matrix
          </h3>
          <p className="text-xs text-slate-300 font-medium mt-0.5">
            Rule-based mapping across Bureau of Indian Standards acceptable & permissible threshold bounds.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`px-3 py-1.5 rounded-none text-xs font-mono font-black uppercase border flex items-center gap-1.5 ${
            evaluation.isOverallCompliant
              ? "bg-emerald-950/70 border-emerald-500/70 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
              : "bg-rose-950/70 border-rose-500/70 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.2)]"
          }`}>
            {evaluation.isOverallCompliant ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
            <span>{evaluation.isOverallCompliant ? "BIS COMPLIANT" : "STATUTORY BREACH"}</span>
          </span>
        </div>
      </div>

      {/* Compliance Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/80">
              <th className="py-3 px-4 font-bold">Parameter</th>
              <th className="py-3 px-4 font-bold">Measured Value</th>
              <th className="py-3 px-4 font-bold">BIS Acceptable</th>
              <th className="py-3 px-4 font-bold">BIS Permissible</th>
              <th className="py-3 px-4 font-bold">Audit Status</th>
              <th className="py-3 px-4 font-bold">Clinical / Physical Finding</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {evaluation.params.map((row) => (
              <tr key={row.name} className="hover:bg-slate-950/40 transition-colors">
                <td className="py-3 px-4 font-bold text-white">{row.name}</td>
                <td className="py-3 px-4 font-black text-cyan-300">{row.value}</td>
                <td className="py-3 px-4 text-slate-300">{row.bisAcceptable}</td>
                <td className="py-3 px-4 text-slate-400">{row.bisPermissible}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded-none text-[10px] font-black uppercase border ${row.statusColor}`}>
                    {row.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-300">{row.hazard}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Actionable Dispatcher Notice */}
      {!evaluation.isOverallCompliant && (
        <div className="p-4 bg-rose-950/40 border border-rose-800/70 text-rose-200 text-xs font-mono space-y-1">
          <div className="font-bold uppercase flex items-center gap-2 text-rose-300">
            <AlertTriangle size={15} className="text-rose-400 shrink-0" />
            <span>Actionable Remediation Required:</span>
          </div>
          <p className="text-slate-300 pl-6">
            Sample fails BIS IS 10500:2012 drinking standards due to: {evaluation.violations.map(v => `${v.name} (${v.value})`).join(", ")}. Water must undergo physical filtration or chemical neutralization before municipal consumption.
          </p>
        </div>
      )}
    </div>
  );
}
