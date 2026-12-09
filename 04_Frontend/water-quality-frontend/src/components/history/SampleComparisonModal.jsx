import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, ArrowLeftRight, GitCompare, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import { evaluateWaterSuitability } from "../../utils/waterSuitabilityUtils";

function getBisParamStatus(key, raw) {
  const v = Number(raw);
  if (isNaN(v)) return { label: "N/A", cls: "text-slate-400" };
  if (key === "ph") {
    return v >= 6.5 && v <= 8.5
      ? { label: "Compliant", cls: "text-emerald-400" }
      : { label: "Breach", cls: "text-rose-400" };
  }
  if (key === "turbidity") {
    if (v <= 1.0) return { label: "Compliant", cls: "text-emerald-400" };
    if (v <= 5.0) return { label: "Permissible", cls: "text-amber-400" };
    return { label: "Breach", cls: "text-rose-400" };
  }
  if (key === "totalDissolvedSolids") {
    if (v <= 500) return { label: "Compliant", cls: "text-emerald-400" };
    if (v <= 2000) return { label: "Permissible", cls: "text-amber-400" };
    return { label: "Breach", cls: "text-rose-400" };
  }
  return { label: "Recorded", cls: "text-slate-300" };
}

const PARAMETERS = [
  { key: "ph", label: "pH Level", unit: "pH", decimals: 2, limit: "6.5–8.5" },
  { key: "turbidity", label: "Turbidity", unit: "NTU", decimals: 2, limit: "≤ 1.0 (Max 5.0)" },
  { key: "totalDissolvedSolids", label: "Total Dissolved Solids", unit: "mg/L", decimals: 0, limit: "≤ 500 (Max 2000)" },
  { key: "conductivity", label: "Electrical Conductivity", unit: "µS/cm", decimals: 0, limit: "Informational" },
  { key: "temperature", label: "Water Temperature", unit: "°C", decimals: 1, limit: "Ambient" }
];

const LEVEL_BADGES = {
  safe: { icon: CheckCircle2, cls: "text-emerald-300 bg-emerald-950/60 border-emerald-700/60" },
  caution: { icon: AlertTriangle, cls: "text-amber-300 bg-amber-950/60 border-amber-700/60" },
  unsafe: { icon: XCircle, cls: "text-rose-300 bg-rose-950/60 border-rose-700/60" }
};

/**
 * Side-by-side comparison modal for any two water samples (e.g., Raw vs Treated).
 */
export default function SampleComparisonModal({ sampleA, sampleB, onClose }) {
  const [swapped, setSwapped] = useState(false);

  const ordered = useMemo(() => {
    if (!sampleA || !sampleB) return [sampleA, sampleB];
    const tA = new Date(sampleA.predictedAt || 0).getTime();
    const tB = new Date(sampleB.predictedAt || 0).getTime();
    const base = tA <= tB ? [sampleA, sampleB] : [sampleB, sampleA];
    return swapped ? [base[1], base[0]] : base;
  }, [sampleA, sampleB, swapped]);

  const [first, second] = ordered;
  const suitA = useMemo(() => evaluateWaterSuitability(first || {}), [first]);
  const suitB = useMemo(() => evaluateWaterSuitability(second || {}), [second]);

  if (!first || !second) return null;

  const fmtTime = (item) =>
    item.predictedAt
      ? new Date(item.predictedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
      : `Record #${item.id}`;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-[#08101f] border border-cyan-500/40 rounded-none max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-900/90 border-b border-slate-800 sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <GitCompare className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-wider">
                Side-by-Side Sample Comparison
              </h3>
              <p className="text-[11px] text-slate-400">
                Comparing Record #{first.id} vs Record #{second.id} across BIS IS 10500:2012 &amp; Secondary Usage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSwapped((s) => !s)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 hover:border-cyan-500/50 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight size={13} className="text-cyan-400" />
              <span>Swap Order</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close comparison"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Top Verdict Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: "Sample A (Baseline)", item: first, suit: suitA },
              { label: "Sample B (Comparison)", item: second, suit: suitB }
            ].map(({ label, item, suit }) => (
              <div key={`${label}-${item.id}`} className="p-4 bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">{label}</span>
                  <span className="text-[11px] font-mono text-slate-400">#{item.id} &bull; {fmtTime(item)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <StatusBadge prediction={item.prediction} />
                  <span className="text-xs font-mono text-slate-300">
                    Best Use: <strong className="text-white">{suit.bestSuitability}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Physicochemical Parameter Delta Table */}
          <div className="overflow-x-auto border border-slate-800 bg-slate-950/50">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-300 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <th className="px-4 py-3">Parameter (Limit)</th>
                  <th className="px-4 py-3 text-right">Sample A (#{first.id})</th>
                  <th className="px-4 py-3 text-right">Sample B (#{second.id})</th>
                  <th className="px-4 py-3 text-right">Delta (B &minus; A)</th>
                  <th className="px-4 py-3 text-right">% Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {PARAMETERS.map((p) => {
                  const valA = Number(first[p.key]);
                  const valB = Number(second[p.key]);
                  const valid = !isNaN(valA) && !isNaN(valB);
                  const diff = valid ? valB - valA : null;
                  const pct = valid && valA !== 0 ? ((diff / valA) * 100) : null;
                  const stA = getBisParamStatus(p.key, valA);
                  const stB = getBisParamStatus(p.key, valB);

                  return (
                    <tr key={p.key} className="hover:bg-slate-900/40">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-200">{p.label}</div>
                        <div className="text-[10px] text-slate-500">Ref: {p.limit}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        <div className="text-slate-100 font-bold">
                          {isNaN(valA) ? "—" : `${valA.toFixed(p.decimals)} ${p.unit}`}
                        </div>
                        <div className={`text-[10px] font-semibold ${stA.cls}`}>{stA.label}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        <div className="text-slate-100 font-bold">
                          {isNaN(valB) ? "—" : `${valB.toFixed(p.decimals)} ${p.unit}`}
                        </div>
                        <div className={`text-[10px] font-semibold ${stB.cls}`}>{stB.label}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-cyan-300">
                        {diff === null ? "—" : `${diff >= 0 ? "+" : ""}${diff.toFixed(p.decimals)} ${p.unit}`}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-300">
                        {pct === null ? "—" : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Usage Suitability Comparison */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Water Usage Suitability Shift
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {suitA.categories.map((catA, idx) => {
                const catB = suitB.categories[idx];
                const badgeA = LEVEL_BADGES[catA.level] || LEVEL_BADGES.caution;
                const badgeB = LEVEL_BADGES[catB.level] || LEVEL_BADGES.caution;
                return (
                  <div key={catA.id} className="p-3 bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="text-xs font-bold text-white">{catA.label}</div>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">#{first.id}:</span>
                      <span className={`px-1.5 py-0.5 border font-bold ${badgeA.cls}`}>{catA.status}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">#{second.id}:</span>
                      <span className={`px-1.5 py-0.5 border font-bold ${badgeB.cls}`}>{catB.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
