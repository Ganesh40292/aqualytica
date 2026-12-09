import { ExternalLink } from "lucide-react";
import { BIS_STANDARD_META } from "../../constants/bisStandardsConfig";

/**
 * Compact BIS IS 10500:2012 official documentation citation bar.
 */
const BisConclusionSection = () => {
  return (
    <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-none bg-slate-900/45 border border-slate-800/80 backdrop-blur-xl">
      <div className="space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 block">
          Official Reference Standard
        </span>
        <span className="text-sm font-bold text-slate-200">
          Bureau of Indian Standards &mdash; Drinking Water Specification (IS 10500:2012)
        </span>
      </div>

      <a
        href={BIS_STANDARD_META.officialUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-none bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/40 text-xs font-bold uppercase tracking-wider transition-all shrink-0 self-start sm:self-auto"
      >
        <span>Official BIS Portal</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </section>
  );
};

export default BisConclusionSection;
