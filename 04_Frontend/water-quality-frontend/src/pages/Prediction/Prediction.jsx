import { useState } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import PredictionForm from "../../components/prediction/PredictionForm";
import FeatureImportanceHUD from "../../components/prediction/FeatureImportanceHUD";
import WaterTreatmentRemediationMatrix from "../../components/prediction/WaterTreatmentRemediationMatrix";
import BatchCsvScreeningPanel from "../../components/prediction/BatchCsvScreeningPanel";
import EvaluatorScenarioBar from "../../components/common/EvaluatorScenarioBar";
import StatutoryComplianceMatrixHUD from "../../components/common/StatutoryComplianceMatrixHUD";
import LabCertificateButton from "../../components/common/LabCertificateButton";
import ExportButton from "../../components/common/ExportButton";
import { exportExactPageToPDF } from "../../utils/exportUtils";
import { Sparkles, Brain, Layers, SlidersHorizontal, ShieldCheck, FileSpreadsheet } from "lucide-react";

/**
 * Water Quality Prediction & Analysis Page
 * Route: /prediction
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
  const [formKey, setFormKey] = useState(0);

  const handleExportPDF = () => {
    exportExactPageToPDF();
  };

  const handleSelectScenario = (data, scenario) => {
    setCurrentSample(data);
    setActiveScenarioId(scenario.id);
    setFormKey((k) => k + 1);
  };

  return (
    <PageWrapper className="space-y-6 sm:space-y-7 max-w-7xl mx-auto pb-20">
      {/* Console Header */}
      <header className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/60 rounded-none p-6 sm:p-7 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5 no-print">
        <div className="space-y-2 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-none bg-cyan-950/60 border border-cyan-800/60 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={13} className="text-cyan-400" />
              BIS IS 10500:2012 Screening
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
            Water Quality Prediction & Analysis
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-2xl leading-relaxed">
            Evaluate drinking water potability using 5 physicochemical parameters, or run live sensor acquisition from the ESP32 hardware unit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 self-start md:self-auto shrink-0">
          <LabCertificateButton telemetry={currentSample} />
          <ExportButton onExportPDF={handleExportPDF} label="Export Page" />
        </div>
      </header>

      {/* Quick-Demo Scenario Bar */}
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

          <button
            type="button"
            onClick={() => setActiveAnalysisView("batch")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${activeAnalysisView === "batch"
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
              : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
              }`}
          >
            <FileSpreadsheet size={14} className={activeAnalysisView === "batch" ? "text-cyan-400" : "text-slate-400"} />
            <span>5. Batch CSV Screening</span>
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
            key={formKey}
            initialValues={activeScenarioId ? currentSample : null}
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

      {activeAnalysisView === "batch" && (
        <section className="w-full animate-in fade-in duration-300">
          <BatchCsvScreeningPanel />
        </section>
      )}
    </PageWrapper>
  );
};

export default Prediction;
