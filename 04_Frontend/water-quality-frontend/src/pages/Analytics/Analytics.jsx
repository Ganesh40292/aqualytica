import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import PageWrapper from "../../components/common/PageWrapper";
import SummaryCards from "../../components/analytics/SummaryCards";
import PotabilityPieChart from "../../components/analytics/PotabilityPieChart";
import AnomalyDistributionChart from "../../components/analytics/AnomalyDistributionChart";
import ConfidenceBarChart from "../../components/analytics/ConfidenceBarChart";
import ParameterTrendChart from "../../components/analytics/ParameterTrendChart";
import StatisticsPanel from "../../components/analytics/StatisticsPanel";
import ModelBenchmarkDashboard from "../../components/analytics/ModelBenchmarkDashboard";
import CorrelationMatrixHUD from "../../components/analytics/CorrelationMatrixHUD";
import SkeletonCard from "../../components/common/SkeletonCard";
import ErrorState from "../../components/common/ErrorState";
import ExportButton from "../../components/common/ExportButton";
import { getAllHistory } from "../../services/historyService";
import { exportToCSV, exportToPDF } from "../../utils/exportUtils";
import { Activity, PieChart, Layers, BarChart3, GitFork } from "lucide-react";

/**
 * Clean & Streamlined Analytics Workspace
 * Features clear tab separation so charts don't crowd the viewport:
 * 1. Historical Trends & Distributions
 * 2. Statistical Bounds & Summary
 * 3. Model Benchmark & Sensor Correlation
 */
const Analytics = () => {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeTab, setActiveTab] = useState("trends"); // 'trends' | 'statistics' | 'model'
  const [activeTrendView, setActiveTrendView] = useState("all"); // 'all', 'ph', 'tds', 'turbidity', 'temp', 'ec'

  const fetchAnalyticsData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await getAllHistory();
      setHistoryData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load analytics details", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAnalyticsData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAnalyticsData]);

  // CSV Exporter
  const handleExportCSV = () => {
    if (historyData.length === 0) return;
    const total = historyData.length;
    const isSafePred = (p) => {
      const l = p?.toLowerCase();
      return l === "potable" || l === "within bis limit";
    };
    const withinBis = historyData.filter(h => isSafePred(h.prediction)).length;
    const aboveBis = total - withinBis;
    const anomalies = historyData.filter(h => h.isAnomaly === true).length;
    const avgConfidence = total > 0 
      ? (historyData.reduce((acc, h) => acc + (h.confidence || 0), 0) / total).toFixed(1)
      : 0;

    const headers = ["Analytics Parameter", "Result Metric"];
    const rows = [
      ["Total Samples Logged", total],
      ["Within BIS Limit Detections", withinBis],
      ["Above BIS Limit Detections", aboveBis],
      ["Detected Hardware/Sensor Anomalies", anomalies],
      ["Average Classification Confidence", `${avgConfidence}%`],
      ["Percent BIS Compliance Rate", `${total > 0 ? ((withinBis / total) * 100).toFixed(1) : 0}%`]
    ];
    exportToCSV(headers, rows, `Aqualytica_Analytics_Summary_${new Date().toISOString().split("T")[0]}.csv`);
  };

  // PDF Exporter
  const handleExportPDF = () => {
    if (historyData.length === 0) return;
    const total = historyData.length;
    const isSafePred = (p) => {
      const l = p?.toLowerCase();
      return l === "potable" || l === "within bis limit";
    };
    const potable = historyData.filter(h => isSafePred(h.prediction)).length;
    const notPotable = total - potable;
    const anomalies = historyData.filter(h => h.isAnomaly === true).length;
    const avgConfidence = total > 0 
      ? (historyData.reduce((acc, h) => acc + (Number(h.confidence) || 0), 0) / total).toFixed(1)
      : 0;

    const headers = ["Statistical Parameter", "Evaluation Value / Score"];
    const rows = [
      ["Total Data Samples Scanned", total],
      ["Within BIS Limit Detections", potable],
      ["Above BIS Limit Samples", notPotable],
      ["Hardware & Telemetry Anomalies", anomalies],
      ["Mean Inference Confidence", `${avgConfidence}%`]
    ];
    exportToPDF(
      "Aqualytica Water Quality Analytics Summary",
      "Statistical & Telemetry Overview",
      headers,
      rows,
      { total, withinBis: potable, aboveBis: notPotable, anomalies, avgConfidence }
    );
  };

  return (
    <PageWrapper className="space-y-6 sm:space-y-8 max-w-7xl pb-16">
      {/* Header Banner */}
      <header className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800/60 rounded-none p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 no-print">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-none blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent" />

        <div className="space-y-2 relative z-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-none bg-cyan-950/60 border border-cyan-800/60 text-cyan-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.15)]">
              <Activity size={13} className="text-cyan-400" />
              Telemetry Analytics & Trends
            </span>
            <span className="px-3 py-1 rounded-none bg-slate-800/60 border border-slate-700/60 text-slate-300 text-xs font-bold uppercase tracking-wider font-mono">
              Records Indexed: {historyData.length}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight pt-1 uppercase">
            Water Quality Analytics & Trends
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-3xl leading-relaxed">
            Longitudinal sensor trend analysis, statistical variance distribution, and machine learning algorithm performance benchmarks.
          </p>
        </div>

        <div className="relative z-10 self-start md:self-auto shrink-0">
          <ExportButton
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            label="Export Analytics"
          />
        </div>
      </header>

      {/* Summary KPI Metrics */}
      <SummaryCards history={historyData} loading={loading} />

      {/* Primary Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-2 border border-slate-800 rounded-none backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("trends")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${
              activeTab === "trends"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
            }`}
          >
            <BarChart3 size={14} className={activeTab === "trends" ? "text-cyan-400" : "text-slate-400"} />
            <span>1. Sensor Trends & Distribution</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("statistics")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${
              activeTab === "statistics"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
            }`}
          >
            <Layers size={14} className={activeTab === "statistics" ? "text-cyan-400" : "text-slate-400"} />
            <span>2. Statistical Summary Bounds</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("model")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${
              activeTab === "model"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
            }`}
          >
            <GitFork size={14} className={activeTab === "model" ? "text-cyan-400" : "text-slate-400"} />
            <span>3. ML Benchmark & Pearson Correlation</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-cyan-400 hidden lg:inline-block px-3">
          Continuous Realtime Telemetry
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SkeletonCard className="h-72" />
          <SkeletonCard className="h-72" />
        </div>
      ) : error ? (
        <ErrorState onRetry={fetchAnalyticsData} />
      ) : (
        <>
          {/* TAB 1: SENSOR TRENDS & DISTRIBUTIONS */}
          {activeTab === "trends" && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Distribution Mini Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6">
                  <PotabilityPieChart history={historyData} />
                </div>
                <div className="lg:col-span-6">
                  <AnomalyDistributionChart history={historyData} />
                </div>
              </div>

              {/* Sensor Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 p-3 border border-slate-800/80 rounded-none">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300 font-bold uppercase">
                  <span>Parameter Filter:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: "all", label: "All Parameters" },
                    { id: "ph", label: "pH Level" },
                    { id: "tds", label: "TDS Density" },
                    { id: "turbidity", label: "Turbidity" },
                    { id: "temp", label: "Temperature" },
                    { id: "ec", label: "Conductivity (EC)" }
                  ].map((filter) => (
                    <button
                      key={filter.id}
                      onClick={() => setActiveTrendView(filter.id)}
                      className={`px-3 py-1 text-xs font-mono font-bold uppercase transition-all rounded-none border cursor-pointer ${
                        activeTrendView === filter.id
                          ? "bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-sm"
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Longitudinal Parameter Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {(activeTrendView === "all" || activeTrendView === "ph") && (
                  <div className={activeTrendView === "ph" ? "lg:col-span-2" : ""}>
                    <ParameterTrendChart
                      title="pH Level Longitudinal Series"
                      subtitle="Chemical Acidity / Alkalinity Balance"
                      parameterKey="ph"
                      unit="pH"
                      lineColor="#06b6d4"
                      referenceLines={[
                        { y: 6.5, label: "BIS Lower Bound (6.5)", color: "#ef4444", position: "insideBottomLeft" },
                        { y: 8.5, label: "BIS Upper Bound (8.5)", color: "#ef4444", position: "insideTopLeft" }
                      ]}
                      isOutOfRange={(val) => val < 6.5 || val > 8.5}
                      history={historyData}
                    />
                  </div>
                )}

                {(activeTrendView === "all" || activeTrendView === "tds") && (
                  <div className={activeTrendView === "tds" ? "lg:col-span-2" : ""}>
                    <ParameterTrendChart
                      title="Total Dissolved Solids (TDS)"
                      subtitle="Dissolved Mineral Density (WHO Guideline: 500 mg/L)"
                      parameterKey="totalDissolvedSolids"
                      unit="mg/L"
                      lineColor="#a855f7"
                      referenceLines={[
                        { y: 500, label: "Desirable Bound (500 ppm)", color: "#10b981", position: "insideBottomLeft" },
                        { y: 1000, label: "Max Permissible (1000 ppm)", color: "#ef4444", position: "insideTopLeft" }
                      ]}
                      isOutOfRange={(val) => val > 1000}
                      history={historyData}
                    />
                  </div>
                )}

                {(activeTrendView === "all" || activeTrendView === "turbidity") && (
                  <div className={activeTrendView === "turbidity" ? "lg:col-span-2" : ""}>
                    <ParameterTrendChart
                      title="Turbidity Optical Clarity"
                      subtitle="Particulate and Colloidal Suspension Concentration"
                      parameterKey="turbidity"
                      unit="NTU"
                      lineColor="#f59e0b"
                      referenceLines={[
                        { y: 1.0, label: "Ideal Target (<1.0 NTU)", color: "#10b981", position: "insideBottomLeft" },
                        { y: 5.0, label: "Max Permissible (5.0 NTU)", color: "#ef4444", position: "insideTopLeft" }
                      ]}
                      isOutOfRange={(val) => val > 5.0}
                      history={historyData}
                    />
                  </div>
                )}

                {(activeTrendView === "all" || activeTrendView === "temp") && (
                  <div className={activeTrendView === "temp" ? "lg:col-span-2" : ""}>
                    <ParameterTrendChart
                      title="Water Temperature Trend"
                      subtitle="DS18B20 Submersible Sensor Digital Reading"
                      parameterKey="temperature"
                      unit="°C"
                      lineColor="#ec4899"
                      referenceLines={[
                        { y: 25.0, label: "Baseline (25.0°C)", color: "#94a3b8", position: "insideBottomLeft" }
                      ]}
                      history={historyData}
                    />
                  </div>
                )}

                {(activeTrendView === "all" || activeTrendView === "ec") && (
                  <div className={activeTrendView === "ec" ? "lg:col-span-2" : ""}>
                    <ParameterTrendChart
                      title="Estimated Electrical Conductivity"
                      subtitle="Calculated Ionic Dissolution (EC = TDS × 2.0)"
                      parameterKey="conductivity"
                      unit="µS/cm"
                      lineColor="#06b6d4"
                      badgeText="EC = TDS × 2.0 µS/cm"
                      referenceLines={[
                        { y: 1000, label: "Standard Guideline (1000 µS/cm)", color: "#f59e0b", position: "insideTopLeft" }
                      ]}
                      isOutOfRange={(val) => val > 1000}
                      history={historyData}
                    />
                  </div>
                )}

                {activeTrendView === "all" && (
                  <div>
                    <ConfidenceBarChart history={historyData} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: STATISTICAL SUMMARY BOUNDS */}
          {activeTab === "statistics" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-none backdrop-blur-xl">
                <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-400" />
                  Parametric Statistics & Dispersion Metrics
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Empirical mean, minimum, maximum, standard deviation, and out-of-bounds percentage across all logged telemetry.
                </p>
              </div>
              <StatisticsPanel history={historyData} />
            </div>
          )}

          {/* TAB 3: MODEL BENCHMARK & CORRELATION */}
          {activeTab === "model" && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <ModelBenchmarkDashboard />
              <CorrelationMatrixHUD history={historyData} />
            </div>
          )}
        </>
      )}
    </PageWrapper>
  );
};

export default Analytics;
