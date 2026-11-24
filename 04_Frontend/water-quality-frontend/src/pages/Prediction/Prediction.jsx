import { useState } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import PredictionForm from "../../components/prediction/PredictionForm";
import FeatureImportanceHUD from "../../components/prediction/FeatureImportanceHUD";
import WaterTreatmentRemediationMatrix from "../../components/prediction/WaterTreatmentRemediationMatrix";
import EvaluatorScenarioBar from "../../components/common/EvaluatorScenarioBar";
import StatutoryComplianceMatrixHUD from "../../components/common/StatutoryComplianceMatrixHUD";
import OfflineTelemetrySyncManager from "../../components/common/OfflineTelemetrySyncManager";
import LabCertificateButton from "../../components/common/LabCertificateButton";
import ExportButton from "../../components/common/ExportButton";
import { exportExactPageToPDF } from "../../utils/exportUtils";
import { Sparkles, Brain, Layers, SlidersHorizontal, ShieldCheck } from "lucide-react";

/**
 * Water Quality Prediction & Machine Learning Analysis Node
 * Upgraded with:
 *  1. One-Click Lab Quality Certificate (PDF)
 *  2. Evaluator Quick-Demo Scenario Bar
 *  3. Statutory BIS IS 10500:2012 Compliance Matrix
 *  4. Offline Telemetry Cache & Resilience Buffer
 */
const Prediction = () => {
  const [activeAnalysisView, setActiveAnalysisView] = useState("analysis"); // "analysis" | "compliance" | "explainability" | "remediation"
  const [currentSample, setCurrentSample] = useState({
    ph: 7.20,
    turbidity: 0.85,
    totalDissolvedSolids: 180,
    temperature: 24.5,
    conductivity: 360
  });
  const [activeScenarioId, setActiveScenarioId] = useState(null);

  const handleExportPDF = () => {
    exportExactPageToPDF();
  };

  const handleSelectScenario = (data, scenario) => {
    setCurrentSample(data);
    setActiveScenarioId(scenario.id);
  };

  return (
    <PageWrapper className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-20">
      {/* Console Header */}
      <header className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/60 rounded-none p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 no-print">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-none blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />

        <div className="space-y-2 relative z-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-none bg-cyan-950/60 border border-cyan-800/60 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.15)]">
              <Sparkles size={13} className="text-cyan-400" />
              Potability Classifier
            </span>
            <span className="px-3 py-1 rounded-none bg-emerald-950/50 border border-emerald-800/60 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-none bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse" />
              <Brain size={13} />
              Random Forest Model (100 Trees)
            </span>
            <span className="px-3 py-1 rounded-none bg-slate-800/60 border border-slate-700/60 text-slate-300 text-xs font-mono">
              Accuracy: 82.60%
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight pt-1 uppercase">
            Water Quality Prediction & Analysis
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-3xl leading-relaxed">
            Perform instant laboratory potability inference using 5 standardized physicochemical parameters, or run live sensor acquisition directly from the ESP32 hardware cluster.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 self-start md:self-auto shrink-0">
          <LabCertificateButton telemetry={currentSample} />
          <ExportButton onExportPDF={handleExportPDF} label="Export Page" />
        </div>
      </header>

      {/* ─── UPGRADE 3: OFFLINE TELEMETRY SYNC BUFFER ─── */}
      <OfflineTelemetrySyncManager />

      {/* ─── UPGRADE 4: QUICK-DEMO EVALUATOR SCENARIO BAR ─── */}
      <EvaluatorScenarioBar
        onSelectScenario={handleSelectScenario}
        activeScenarioId={activeScenarioId}
      />

      {/* Navigation View Switcher (Keeps UI clean and uncluttered) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-2 border border-slate-800 rounded-none backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveAnalysisView("analysis")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${activeAnalysisView === "analysis"
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
              : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
              }`}
          >
            <SlidersHorizontal size={14} className={activeAnalysisView === "analysis" ? "text-cyan-400" : "text-slate-400"} />
            <span>1. Sample Prediction</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveAnalysisView("compliance")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${activeAnalysisView === "compliance"
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
              : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
              }`}
          >
            <ShieldCheck size={14} className={activeAnalysisView === "compliance" ? "text-cyan-400" : "text-slate-400"} />
            <span>2. Statutory BIS Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveAnalysisView("explainability")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${activeAnalysisView === "explainability"
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
              : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
              }`}
          >
            <Brain size={14} className={activeAnalysisView === "explainability" ? "text-cyan-400" : "text-slate-400"} />
            <span>3. Feature Importance</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveAnalysisView("remediation")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${activeAnalysisView === "remediation"
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
              : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
              }`}
          >
            <Layers size={14} className={activeAnalysisView === "remediation" ? "text-cyan-400" : "text-slate-400"} />
            <span>4. Water Remediation Matrix</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-cyan-400 hidden lg:inline-block px-3">
          Evaluation Node &bull; Random Forest
        </span>
      </div>

      {/* Main View Port */}
      {activeAnalysisView === "analysis" && (
        <section className="w-full animate-in fade-in duration-300">
          <PredictionForm
            onPredictionSuccess={(result) => {
              if (result?.parameters) setCurrentSample(result.parameters);
            }}
          />
        </section>
      )}

      {/* ─── UPGRADE 5: STATUTORY BIS MATRIX VIEW ─── */}
      {activeAnalysisView === "compliance" && (
        <section className="w-full animate-in fade-in duration-300">
          <StatutoryComplianceMatrixHUD telemetry={currentSample} />
        </section>
      )}

      {activeAnalysisView === "explainability" && (
        <section className="w-full space-y-6 animate-in fade-in duration-300">
          <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-none backdrop-blur-xl">
            <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Brain className="w-5 h-5 text-cyan-400" />
              Machine Learning Feature Attribution
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Shows how each water quality parameter contributes to potability decisions based on trained Gini impurity and decision tree split frequencies.
            </p>
          </div>
          <FeatureImportanceHUD />
        </section>
      )}

      {activeAnalysisView === "remediation" && (
        <section className="w-full animate-in fade-in duration-300">
          <WaterTreatmentRemediationMatrix sampleData={currentSample} />
        </section>
      )}
    </PageWrapper>
  );
};

export default Prediction;
