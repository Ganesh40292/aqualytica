import { CheckCircle2, AlertTriangle } from "lucide-react";

/**
 * Concise BIS IS 10500:2012 Acceptable vs Permissible threshold definitions.
 */
const BisIntroSection = () => {
  return (
    <section className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/60 rounded-none p-6 sm:p-8 shadow-xl space-y-5">
      <p className="text-slate-300 text-sm leading-relaxed">
        The <strong className="text-white">Bureau of Indian Standards (BIS)</strong> specifies drinking water quality benchmarks under <strong className="text-cyan-300">IS 10500:2012</strong> using two threshold tiers:
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-none bg-slate-950/60 border border-emerald-900/40 border-l-4 border-l-emerald-500 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-sm font-bold text-emerald-300 uppercase tracking-wide">
              Acceptable Limit (Target)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Recommended limit for safe, palatable, long-term drinking water without adverse health effects.
          </p>
        </div>

        <div className="p-5 rounded-none bg-slate-950/60 border border-amber-900/40 border-l-4 border-l-amber-500 space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm font-bold text-amber-300 uppercase tracking-wide">
              Permissible Limit (Relaxed Max)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Maximum allowed only when no alternative source is available. Exceeding this limit renders water unsafe for consumption.
          </p>
        </div>
      </div>
    </section>
  );
};

export default BisIntroSection;
