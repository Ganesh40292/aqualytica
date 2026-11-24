import { Sparkles } from "lucide-react";
import { EVALUATOR_PRESETS } from "../../constants/evaluatorPresets";
import { useToast } from "../../context/ToastContext";
import { playSplashChime, playWarningChime } from "../../utils/audioHelper";

/**
 * EvaluatorScenarioBar
 * One-click evaluator demonstration toolbar for live presentation.
 * Allows instant sample switching without typing or struggling with cups during viva.
 */
export default function EvaluatorScenarioBar({ onSelectScenario, activeScenarioId = null }) {
  const toast = useToast();

  const handleSelect = (scenario) => {
    if (scenario.id === "acidic_industrial") {
      playWarningChime();
    } else {
      playSplashChime();
    }
    toast.showInfo(`Loaded scenario: ${scenario.label}`);
    if (onSelectScenario) {
      onSelectScenario(scenario.data, scenario);
    }
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/80 rounded-none p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-cyan-400" />
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            Viva Evaluator Demo Toolbar &bull; One-Click Test Scenarios
          </h4>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Click any preset to simulate instant laboratory water profiles
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {EVALUATOR_PRESETS.map((scenario) => {
          const Icon = scenario.icon;
          const isSelected = activeScenarioId === scenario.id;

          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => handleSelect(scenario)}
              className={`p-3 text-left rounded-none border transition-all cursor-pointer ${
                isSelected
                  ? "bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                  : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-mono uppercase truncate text-white">
                  {scenario.label}
                </span>
                <Icon size={14} className={isSelected ? "text-cyan-400" : "text-slate-400"} />
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded-none text-[10px] font-mono font-bold uppercase border ${scenario.badgeColor}`}>
                  {scenario.category}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  pH {scenario.data.ph} &bull; {scenario.data.totalDissolvedSolids} ppm
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
