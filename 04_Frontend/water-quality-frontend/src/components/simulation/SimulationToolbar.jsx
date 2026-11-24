import { motion } from "framer-motion";
import { Beaker, Radio, RotateCcw, AlertTriangle, ShieldCheck, Sparkles, Droplets, Factory, Mountain, Waves } from "lucide-react";
import { useSimulation } from "../../context/SimulationContext";

const PRESET_ICONS = {
  pristine_ro: Droplets,
  mineral_spring: Mountain,
  industrial_effluent: Factory,
  borewell_water: Waves
};

const SimulationToolbar = () => {
  const { isSimulating, activePresetId, activePreset, presets, activatePreset, returnToLiveHardware } = useSimulation();

  return (
    <div className="w-full bg-slate-900/50 backdrop-blur-2xl border border-white/10 rounded-none p-4 sm:p-5 shadow-2xl relative overflow-hidden transition-all duration-300 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-none border transition-colors ${
            isSimulating 
              ? "bg-amber-950/60 border-amber-600/40 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]" 
              : "bg-cyan-950/60 border-cyan-800/40 text-cyan-400"
          }`}>
            <Beaker className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-black text-slate-100 uppercase tracking-wider">
                Live Water Sample Simulator
              </h3>
              {isSimulating ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none text-[10px] font-black uppercase tracking-wider bg-amber-950/80 border border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)] animate-pulse">
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  SIMULATION MODE ACTIVE
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none text-[10px] font-bold uppercase tracking-wider bg-emerald-950/60 border border-emerald-600/40 text-emerald-400">
                  <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                  Live Hardware Mode
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Instant scenario evaluation across BIS IS 10500 limits without altering physical telemetry
            </p>
          </div>
        </div>

        {/* Action: Return to Live Hardware Button */}
        {isSimulating && (
          <motion.button
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={returnToLiveHardware}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-none bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-400/40 text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer transition-all"
            title="Restore real-time ESP32 hardware telemetry stream"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-200" />
            <span>Return to Live Hardware</span>
          </motion.button>
        )}
      </div>

      {/* Preset Scenarios Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3">
        {presets.map((preset) => {
          const isSelected = isSimulating && activePresetId === preset.id;
          const Icon = PRESET_ICONS[preset.id] || Sparkles;

          return (
            <button
              key={preset.id}
              onClick={() => activatePreset(preset.id)}
              className={`p-3 rounded-none border text-left transition-all duration-200 cursor-pointer relative group flex flex-col justify-between min-h-[92px] ${
                isSelected
                  ? preset.isSafe
                    ? "bg-emerald-950/50 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.2)] ring-1 ring-emerald-400/40"
                    : "bg-red-950/50 border-red-500/60 shadow-[0_0_20px_rgba(239,68,68,0.2)] ring-1 ring-red-400/40"
                  : "bg-slate-950/40 border-white/5 hover:border-cyan-500/30 hover:bg-slate-900/60"
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 shrink-0 ${
                    isSelected
                      ? preset.isSafe ? "text-emerald-300" : "text-red-300"
                      : "text-slate-400 group-hover:text-cyan-300"
                  }`} />
                  <span className="text-xs font-bold text-slate-100 line-clamp-1">{preset.name}</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-none border shrink-0 ${
                  preset.isSafe
                    ? "bg-emerald-950/80 border-emerald-800 text-emerald-300"
                    : "bg-red-950/80 border-red-800 text-red-300"
                }`}>
                  {preset.isSafe ? "Within BIS" : "Above BIS"}
                </span>
              </div>

              {/* Metric Quick Stats */}
              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                <span>pH {preset.ph.toFixed(1)}</span>
                <span>•</span>
                <span>{preset.turbidity.toFixed(1)} NTU</span>
                <span>•</span>
                <span>{preset.totalDissolvedSolids} ppm</span>
              </div>

              {/* Selected Marker */}
              {isSelected && (
                <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-300 font-medium">
                  <span className="flex items-center gap-1 text-cyan-300">
                    <ShieldCheck className="w-3 h-3 text-cyan-400" />
                    Simulating Scenario
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Click to toggle</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Simulation Active Disclaimer Notice */}
      {isSimulating && activePreset && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-3 p-3 rounded-none bg-amber-950/30 border border-amber-800/40 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold text-amber-300 uppercase tracking-wide">
                Simulating: {activePreset.name} — {activePreset.statusSummary}
              </span>
              <p className="text-slate-300 text-[11px] mt-0.5">
                {activePreset.description} (Readings held in frontend memory. Physical hardware telemetry and Supabase database are isolated and unaffected.)
              </p>
            </div>
          </div>
          <button
            onClick={returnToLiveHardware}
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Exit Simulation
          </button>
        </motion.div>
      )}
    </div>
  );
};

export default SimulationToolbar;
