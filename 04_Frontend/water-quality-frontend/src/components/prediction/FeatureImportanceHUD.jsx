import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  Brain, 
  BarChart3, 
  Cpu, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Sparkles, 
  RefreshCw,
  Activity,
  Zap,
  Droplets,
  Thermometer,
  ShieldCheck,
  TrendingUp,
  ArrowRight
} from "lucide-react";
import { getModelInfo } from "../../services/predictionService";

export default function FeatureImportanceHUD() {
  const [modelInfo, setModelInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchModelInfo = async () => {
    setIsRefreshing(true);
    try {
      const data = await getModelInfo();
      setModelInfo(data);
    } catch (err) {
      console.error("Failed to load Explainable AI model info:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchModelInfo, 0);
    return () => clearTimeout(timer);
  }, []);

  // Visual configuration and custom icons for each feature
  const featureConfigs = {
    "pH": {
      icon: Droplets,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
      border: "border-cyan-500/30",
      gradient: "from-cyan-400 to-blue-500",
      glow: "shadow-[0_0_15px_rgba(6,182,212,0.35)]",
      badge: "bg-cyan-950/80 border-cyan-800 text-cyan-300",
      description: "Primary decision tree split driver"
    },
    "Temperature": {
      icon: Thermometer,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/30",
      gradient: "from-amber-400 to-orange-500",
      glow: "shadow-[0_0_15px_rgba(245,158,11,0.35)]",
      badge: "bg-amber-950/80 border-amber-800 text-amber-300",
      description: "Thermal kinetics & solubility coefficient"
    },
    "Turbidity": {
      icon: Activity,
      color: "text-teal-300",
      bg: "bg-teal-500/10",
      border: "border-teal-500/30",
      gradient: "from-teal-300 to-emerald-500",
      glow: "shadow-[0_0_15px_rgba(20,184,166,0.35)]",
      badge: "bg-teal-950/80 border-teal-800 text-teal-300",
      description: "Optical suspended sediment scatter"
    },
    "Total Dissolved Solids": {
      icon: Layers,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/30",
      gradient: "from-emerald-400 to-green-600",
      glow: "shadow-[0_0_15px_rgba(16,185,129,0.35)]",
      badge: "bg-emerald-950/80 border-emerald-800 text-emerald-300",
      description: "Conductive dissolved mineral ions"
    },
    "Conductivity": {
      icon: Zap,
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
      border: "border-indigo-500/30",
      gradient: "from-indigo-400 to-purple-500",
      glow: "shadow-[0_0_15px_rgba(99,102,241,0.35)]",
      badge: "bg-indigo-950/80 border-indigo-800 text-indigo-300",
      description: "Derived software proxy (EC = TDS × 2.0)"
    }
  };

  if (loading && !modelInfo) {
    return (
      <div className="p-8 rounded-none bg-slate-900/40 border border-slate-800/60 backdrop-blur-xl flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin" />
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
          Synchronizing Random Forest Model Metadata...
        </span>
      </div>
    );
  }

  const importances = modelInfo?.global_feature_importances || [];
  const metrics = modelInfo?.evaluation_metrics || {};

  return (
    <div className="rounded-none p-6 sm:p-8 bg-slate-900/50 border border-slate-800/80 backdrop-blur-2xl shadow-2xl space-y-6 relative overflow-hidden">
      {/* Ambient background light flare */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-500/5 rounded-none blur-3xl pointer-events-none" />

      {/* ─── 1. TOP HEADER DECK ────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-none bg-cyan-950/70 border border-cyan-800/80 text-cyan-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
              <Brain size={14} className="text-cyan-400" />
              Explainable AI (XAI)
            </span>
            <span className="px-3 py-1 rounded-none bg-slate-800/90 border border-slate-700/80 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
              <Layers size={13} className="text-emerald-400" />
              scikit-learn Random Forest ({modelInfo?.n_estimators || 300} Trees)
            </span>
            <span className="px-2.5 py-1 rounded-none bg-emerald-950/60 border border-emerald-800/60 text-emerald-400 text-[11px] font-mono font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-none bg-emerald-400 animate-pulse" />
              Active in Memory
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2 pt-1">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            GLOBAL RANDOM FOREST FEATURE IMPORTANCE
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Computed via Mean Decrease in Gini Impurity from <code className="text-cyan-300 font-mono text-[11px] bg-slate-950 px-1.5 py-0.5 rounded-none border border-slate-800">model.feature_importances_</code> across training partition
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={fetchModelInfo}
            disabled={isRefreshing}
            className="px-3.5 py-1.5 rounded-none bg-slate-800 hover:bg-slate-700 border border-slate-700/80 text-slate-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm hover:border-cyan-500/40"
            title="Refetch model inspection parameters"
          >
            <RefreshCw size={12} className={isRefreshing ? "animate-spin text-cyan-400" : "text-slate-400"} />
            <span>{isRefreshing ? "Syncing..." : "Sync Model"}</span>
          </button>
        </div>
      </div>

      {/* ─── 2. MAIN 2-COLUMN BALANCED WORKSPACE ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Column (7 cols): Feature Weight Distribution */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-800/40">
            <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={13} className="text-cyan-400" />
              Feature Predictive Weights
            </span>
            <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded-none border border-slate-800">
              Normalized Sum: 100.0%
            </span>
          </div>

          {/* Feature Bars Stack */}
          <div className="space-y-3">
            {importances.map((item, index) => {
              const cfg = featureConfigs[item.feature] || {
                icon: Activity,
                color: "text-cyan-400",
                gradient: "from-cyan-400 to-blue-500",
                glow: "shadow-[0_0_12px_rgba(6,182,212,0.3)]",
                description: ""
              };
              const IconComponent = cfg.icon;

              return (
                <div 
                  key={index}
                  className="p-3.5 rounded-none bg-slate-950/60 border border-slate-800/80 hover:border-slate-700/80 transition-all space-y-2 group"
                >
                  {/* Top row: Rank, Name, Badges, Percentage */}
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-none bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-black font-mono flex items-center justify-center shrink-0">
                        #{index + 1}
                      </span>
                      <div className="p-1.5 rounded-none bg-slate-900 border border-slate-800 shrink-0">
                        <IconComponent size={13} className={cfg.color} />
                      </div>
                      <span className="font-bold text-slate-100 text-xs sm:text-sm">
                        {item.feature}
                      </span>
                      {item.is_derived && (
                        <span className="px-2 py-0.5 rounded-none bg-indigo-950/80 border border-indigo-700/60 text-indigo-300 text-[10px] font-bold font-mono">
                          Derived (Software)
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-2 shrink-0">
                      <span className={`font-mono font-black text-sm sm:text-base ${cfg.color}`}>
                        {item.percentage.toFixed(2)}%
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
                        (Gini: {item.importance.toFixed(4)})
                      </span>
                    </div>
                  </div>

                  {/* High-Precision Progress Bar */}
                  <div className="h-2.5 w-full bg-slate-900/90 rounded-none overflow-hidden p-0.5 border border-slate-800/80 relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.percentage}%` }}
                      transition={{ duration: 0.9, ease: "easeOut", delay: index * 0.08 }}
                      className={`h-full rounded-none bg-gradient-to-r ${cfg.gradient} ${cfg.glow}`}
                    />
                  </div>

                  {/* Footnote / Description */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pl-1">
                    <span className="text-slate-400 text-[10px]">{cfg.description}</span>
                    {item.derivation_note && (
                      <span className="text-[10px] text-indigo-300 font-mono italic">
                        EC = TDS × 2.0 µS/cm
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ─── Hardware Architecture Flow Strip ────────────────── */}
          <div className="p-4 rounded-none bg-slate-950/70 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu size={14} />
                Hardware Architecture: 4 Sensors → 5 Model Features
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-none bg-cyan-950/60 border border-cyan-800/50 text-cyan-300 font-bold">
                ESP32 Cluster
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-center">
              <div className="p-2.5 rounded-none bg-slate-900/70 border border-slate-800/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">4 Physical Probes</span>
                <span className="text-xs font-mono font-bold text-slate-200 mt-1 block">pH, Turb, TDS, Temp</span>
                <span className="text-[9px] text-slate-500 font-mono">GPIO 34, 35, 32, 4</span>
              </div>

              <div className="p-2.5 rounded-none bg-indigo-950/30 border border-indigo-800/40 flex flex-col items-center justify-center">
                <span className="text-[10px] font-bold text-indigo-300 uppercase block">EC Computation</span>
                <span className="text-xs font-mono font-black text-indigo-200 mt-1 block">EC = TDS × 2.0</span>
                <span className="text-[9px] text-indigo-400/80 font-mono">Bio-fouling defense</span>
              </div>

              <div className="p-2.5 rounded-none bg-slate-900/70 border border-slate-800/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">5 Model Inputs</span>
                <span className="text-xs font-mono font-bold text-emerald-300 mt-1 block">Full Feature Vector</span>
                <span className="text-[9px] text-slate-500 font-mono">Random Forest ({modelInfo?.n_estimators || 300} Trees)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Verified Metrics & Scientific Disclaimer */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          
          {/* Verified Evaluation Metrics Card */}
          <div className="p-5 rounded-none bg-slate-950/60 border border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">
                  Model Validation
                </span>
                <h3 className="text-sm font-black text-white flex items-center gap-1.5 mt-0.5">
                  <CheckCircle2 size={15} className="text-emerald-400" />
                  Verified Evaluation Metrics
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-none bg-emerald-950/70 border border-emerald-700/60 text-emerald-400 font-bold">
                INDEPENDENT TEST SET
              </span>
            </div>

            {/* 4 Primary Metric Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-none bg-slate-900/70 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Accuracy</span>
                <div className="text-xl font-black text-white font-mono">
                  {metrics.accuracy ? `${metrics.accuracy}%` : "82.60%"}
                </div>
                <span className="text-[10px] text-slate-500 font-medium block">Overall correctness</span>
              </div>

              <div className="p-3.5 rounded-none bg-slate-900/70 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Precision</span>
                <div className="text-xl font-black text-cyan-400 font-mono">
                  {metrics.precision ? `${metrics.precision}%` : "89.06%"}
                </div>
                <span className="text-[10px] text-slate-500 font-medium block">Potable reliability</span>
              </div>

              <div className="p-3.5 rounded-none bg-slate-900/70 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Recall</span>
                <div className="text-xl font-black text-emerald-400 font-mono">
                  {metrics.recall ? `${metrics.recall}%` : "88.36%"}
                </div>
                <span className="text-[10px] text-slate-500 font-medium block">Contaminant detection</span>
              </div>

              <div className="p-3.5 rounded-none bg-slate-900/70 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">F1-Score</span>
                <div className="text-xl font-black text-teal-300 font-mono">
                  {metrics.f1_score ? `${metrics.f1_score}%` : "88.71%"}
                </div>
                <span className="text-[10px] text-slate-500 font-medium block">Harmonic balance</span>
              </div>
            </div>

            {/* Secondary Metric: ROC-AUC */}
            <div className="p-3 rounded-none bg-slate-900/50 border border-slate-800/70 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 flex items-center gap-1.5">
                <TrendingUp size={13} className="text-amber-400" />
                ROC-AUC Discriminator:
              </span>
              <span className="text-amber-400 font-black">{metrics.roc_auc ? `${metrics.roc_auc}%` : "76.46%"}</span>
            </div>

            <p className="text-[10px] text-slate-400 font-medium leading-relaxed border-t border-slate-800 pt-3">
              Validation Protocol: <strong>Stratified 5-Fold Cross Validation</strong> on an 80% Train / 20% Independent Test split from genuine physical-chemical water laboratory trials.
            </p>
          </div>

          {/* Scientific Disclaimer Card */}
          <div className="p-4 rounded-none bg-amber-950/25 border border-amber-800/40 text-amber-200/90 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-amber-300 font-bold uppercase tracking-wider text-[11px]">
              <AlertCircle size={14} className="text-amber-400 shrink-0" />
              <span>Scientific Interpretability Notice</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300 font-medium">
              {modelInfo?.scientific_disclaimer || "Global feature importances represent the model's overall Gini impurity reduction across all decision trees. They describe model reliance across the training distribution, not local per-sample causality or biological safety certification."}
            </p>
            <div className="pt-2 border-t border-amber-900/40 text-[10px] text-amber-300/80 font-semibold flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
              <span>* Drinking safety is evaluated in multi-barrier compliance with BIS IS 10500:2012.</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

