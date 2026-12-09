import { useMemo } from "react";
import { Droplets, Home, Sprout, Factory, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { evaluateWaterSuitability } from "../../utils/waterSuitabilityUtils";

const CATEGORY_ICONS = {
  drinking: Droplets,
  domestic: Home,
  irrigation: Sprout,
  industrial: Factory
};

const LEVEL_STYLES = {
  safe: {
    badge: "bg-emerald-950/70 border-emerald-700/70 text-emerald-300",
    border: "border-emerald-800/40",
    icon: CheckCircle2,
    iconColor: "text-emerald-400"
  },
  caution: {
    badge: "bg-amber-950/70 border-amber-700/70 text-amber-300",
    border: "border-amber-800/40",
    icon: AlertTriangle,
    iconColor: "text-amber-400"
  },
  unsafe: {
    badge: "bg-rose-950/70 border-rose-700/70 text-rose-300",
    border: "border-rose-800/40",
    icon: XCircle,
    iconColor: "text-rose-400"
  }
};

/**
 * WaterUsageSuitabilityCard
 * Classifies alternative safe uses when water does or does not meet drinking thresholds.
 */
export default function WaterUsageSuitabilityCard({ parameters }) {
  const { categories, bestSuitability } = useMemo(
    () => evaluateWaterSuitability(parameters || {}),
    [parameters]
  );

  if (!parameters) return null;

  return (
    <div className="rounded-none border border-slate-800 bg-slate-950/45 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sprout size={15} className="text-cyan-400" />
          <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            Secondary Water Usage Suitability
          </h4>
        </div>
        <span className="text-xs font-mono font-bold text-cyan-300 bg-cyan-950/50 border border-cyan-800/50 px-2.5 py-0.5 rounded-none">
          Best Use: {bestSuitability}
        </span>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {categories.map((cat) => {
          const CatIcon = CATEGORY_ICONS[cat.id] || Droplets;
          const style = LEVEL_STYLES[cat.level] || LEVEL_STYLES.caution;
          const StatusIcon = style.icon;

          return (
            <div
              key={cat.id}
              className={`p-4 rounded-none bg-slate-900/60 border ${style.border} flex flex-col justify-between gap-2.5`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-none bg-slate-950 border border-slate-800 text-cyan-400 shrink-0">
                    <CatIcon size={15} />
                  </div>
                  <div>
                    <h5 className="text-xs sm:text-sm font-bold text-white leading-tight">{cat.label}</h5>
                    <span className="text-[11px] font-mono text-slate-400">{cat.standard}</span>
                  </div>
                </div>

                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-none border text-[11px] font-bold uppercase shrink-0 ${style.badge}`}>
                  <StatusIcon size={12} className={style.iconColor} />
                  {cat.status}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {cat.reason}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
