import { useEffect, useState, useCallback } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import DashboardHero from "../../components/dashboard/DashboardHero";
import DashboardCard from "../../components/dashboard/DashboardCard";
import MiniPieChart from "../../components/dashboard/MiniPieChart";
import RecentActivity from "../../components/dashboard/RecentActivity";
import ErrorState from "../../components/common/ErrorState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ExportButton from "../../components/common/ExportButton";
import { exportToCSV, exportExactPageToPDF } from "../../utils/exportUtils";
import LiquidWaveCard from "../../components/dashboard/LiquidWaveCard";
import WaterQualityScoreGauge from "../../components/dashboard/WaterQualityScoreGauge";
import BisRadarChart from "../../components/dashboard/BisRadarChart";
import LabCertificateButton from "../../components/common/LabCertificateButton";
import { useSimulation } from "../../context/SimulationContext";

import {
  Database,
  Droplets,
  AlertTriangle,
  ShieldCheck,
  Cpu,
} from "lucide-react";

import { getDashboardStatistics } from "../../services/dashboardService";
import { getRecentHistory } from "../../services/historyService";
import { triggerHardwareTest } from "../../services/predictionService";
import { useSupabaseRealtime } from "../../hooks/useSupabaseRealtime";
import { useToast } from "../../context/ToastContext";

function Dashboard() {
  const { showSuccess, showError, showWarning } = useToast();
  const { isSimulating, simulatedRecord } = useSimulation();
  const [dashboard, setDashboard] = useState({
    totalPredictions: 0,
    potableCount: 0,
    notPotableCount: 0,
    averageConfidence: 0,
  });
  const [recentHistory, setRecentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [hardwareTesting, setHardwareTesting] = useState(false);

  // Active record reflects simulated data if simulation mode is active, else latest live hardware telemetry
  const activeRecord = (isSimulating && simulatedRecord)
    ? simulatedRecord
    : (recentHistory.length > 0 ? recentHistory[0] : null);

  const loadData = useCallback(async () => {
    setError(false);
    try {
      const stats = await getDashboardStatistics();
      setDashboard(stats);

      const history = await getRecentHistory();
      setRecentHistory(history || []);
    } catch (err) {
      console.error("Dashboard Loading Error:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRealtimeTelemetry = useCallback((data) => {
    loadData();
    if (data && data.ph !== undefined) {
      showSuccess(`Live Sensor Reading: pH ${Number(data.ph).toFixed(2)}, Temp ${Number(data.temperature).toFixed(1)}°C`);
    }
  }, [loadData, showSuccess]);

  useSupabaseRealtime(handleRealtimeTelemetry);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    const pollingInterval = setInterval(loadData, 6000);
    return () => {
      clearTimeout(timer);
      clearInterval(pollingInterval);
    };
  }, [loadData]);

  // On-demand hardware test trigger from Dashboard
  const handleStartHardwareTest = async () => {
    if (hardwareTesting) return;
    setHardwareTesting(true);

    try {
      const response = await triggerHardwareTest();
      if (response && response.success && response.data) {
        if (response.data.isHardwareFault) {
          showWarning(response.data.hardwareFaultReason || "Hardware probe fault detected.");
        } else if (response.data.isAnomaly) {
          showWarning(`Out-of-range reading detected: ${response.data.anomalyReason}`);
        } else {
          showSuccess(`Hardware reading acquired: ${response.data.prediction}`);
        }
        await loadData();
      }
    } catch (err) {
      let errorMsg = "Hardware acquisition failed. Verify backend and ESP32 connection.";
      if (err.response?.status === 409) {
        errorMsg = err.response?.data?.message || err.response?.data?.detail || "ESP32 hardware is currently busy executing another routine.";
      } else if (err.response?.status === 504) {
        errorMsg = "Hardware timeout: ESP32 did not respond within 10 seconds. Check if device is powered on.";
      } else if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.response?.data?.detail) {
        errorMsg = err.response.data.detail;
      }
      console.warn("Hardware test issue handled:", errorMsg);
      showError(errorMsg);
    } finally {
      setHardwareTesting(false);
    }
  };

  const complianceRate = dashboard.totalPredictions > 0
    ? Math.round((dashboard.potableCount / dashboard.totalPredictions) * 100)
    : 0;

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = ["Metric Parameter", "Current Value"];
    const rows = [
      ["Total Samples", dashboard.totalPredictions],
      ["Within BIS Limit Count", dashboard.potableCount],
      ["Above BIS Limit Count", dashboard.notPotableCount],
      ["BIS Compliance Rate (%)", `${complianceRate}%`]
    ];
    exportToCSV(headers, rows, `Aqualytica_Dashboard_Metrics_${new Date().toISOString().split("T")[0]}.csv`);
  };

  // PDF Exporter
  const handleExportPDF = () => {
    exportExactPageToPDF();
  };

  if (error) {
    return (
      <PageWrapper>
        <DashboardHero />
        <ErrorState onRetry={loadData} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper className="space-y-6 sm:space-y-8">
      {/* Header + Export Actions */}
      <DashboardHero>
        {!loading && (
          <>
            <LabCertificateButton telemetry={activeRecord} />
            <ExportButton
              onExportCSV={handleExportCSV}
              onExportPDF={handleExportPDF}
              label="Export Metrics"
            />
          </>
        )}
      </DashboardHero>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-slate-900/10 rounded-none border border-slate-900 animate-pulse">
          <LoadingSpinner size="w-10 h-10" />
          <span className="text-sm font-semibold text-slate-500 mt-4 uppercase tracking-widest">Synchronizing dashboard...</span>
        </div>
      ) : (
        <>
          {/* Primary Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <DashboardCard
              title="Total Samples"
              value={dashboard.totalPredictions}
              color="text-cyan-400"
              icon={<Database size={22} />}
            />

            <DashboardCard
              title="Within BIS Limit"
              value={dashboard.potableCount}
              color="text-green-400"
              icon={<Droplets size={22} />}
            />

            <DashboardCard
              title="Above BIS Limit"
              value={dashboard.notPotableCount}
              color="text-red-400"
              icon={<AlertTriangle size={22} />}
            />

            <DashboardCard
              title="BIS Compliance"
              value={complianceRate}
              suffix="%"
              color="text-emerald-400"
              icon={<ShieldCheck size={22} />}
            />
          </div>

          {/* Latest Water Quality Parameters */}
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Latest Water Quality Readings
                </h3>
              </div>
              <button
                type="button"
                onClick={handleStartHardwareTest}
                disabled={hardwareTesting}
                className="self-start sm:self-auto px-4 py-2.5 rounded-none bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/40 text-slate-100 text-xs font-black uppercase tracking-wider transition-all duration-300 cursor-pointer shadow-[0_4px_20px_rgba(16,185,129,0.2)] flex items-center gap-2 disabled:opacity-50"
              >
                <Cpu className={`w-4 h-4 text-emerald-200 ${hardwareTesting ? "animate-spin" : "animate-pulse"}`} />
                <span>{hardwareTesting ? "Acquiring Readings..." : "Start Hardware Test"}</span>
              </button>
            </div>

            {/* 5-parameter Readings Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
              <LiquidWaveCard
                title="pH Level"
                value={activeRecord ? activeRecord.ph : 7.20}
                unit="pH"
                minVal={0}
                maxVal={14}
                safeMin={6.5}
                safeMax={8.5}
                themeColor="cyan"
                history={recentHistory.map((h) => Number(h.ph) || 7.0)}
              />
              <LiquidWaveCard
                title="Turbidity"
                value={activeRecord ? activeRecord.turbidity : 0.80}
                unit="NTU"
                minVal={0}
                maxVal={10}
                safeMin={0}
                safeMax={5.0}
                themeColor="teal"
                history={recentHistory.map((h) => Number(h.turbidity) || 0)}
              />
              <LiquidWaveCard
                title="TDS (Dissolved)"
                value={activeRecord ? activeRecord.totalDissolvedSolids : 180}
                unit="mg/L"
                minVal={0}
                maxVal={1000}
                safeMin={0}
                safeMax={500}
                rangeLabel="BIS: ≤ 500"
                themeColor="green"
                history={recentHistory.map((h) => Number(h.totalDissolvedSolids) || 0)}
              />
              <LiquidWaveCard
                title="Water Temperature"
                value={activeRecord ? (activeRecord.temperature ?? activeRecord.temp ?? 25.0) : 25.0}
                unit="°C"
                minVal={0}
                maxVal={50}
                safeMin={20}
                safeMax={30}
                rangeLabel="Ambient: 20–30"
                themeColor="teal"
                history={recentHistory.map((h) => Number(h.temperature || h.temp) || 25.0)}
              />
              <LiquidWaveCard
                title="Conductivity (EC)"
                value={activeRecord ? (activeRecord.conductivity ?? (activeRecord.totalDissolvedSolids ? activeRecord.totalDissolvedSolids * 2.0 : 360)) : 360}
                unit="µS/cm"
                minVal={0}
                maxVal={2000}
                safeMin={0}
                safeMax={1000}
                rangeLabel="Info: ≤ 1000"
                themeColor="cyan"
                history={recentHistory.map((h) => Number(h.conductivity || (h.totalDissolvedSolids * 2.0)) || 0)}
              />
            </div>
          </div>

          {/* BIS Parameter Envelope & Purity Score */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch pt-2">
            <div className="lg:col-span-7">
              <BisRadarChart
                ph={activeRecord ? activeRecord.ph : 7.20}
                turbidity={activeRecord ? activeRecord.turbidity : 0.80}
                tds={activeRecord ? activeRecord.totalDissolvedSolids : 180}
                temperature={activeRecord ? (activeRecord.temperature ?? activeRecord.temp ?? 25.0) : 25.0}
                conductivity={activeRecord ? (activeRecord.conductivity ?? (activeRecord.totalDissolvedSolids ? activeRecord.totalDissolvedSolids * 2.0 : 360)) : 360}
                prediction={activeRecord ? activeRecord.prediction : "Within BIS Limit"}
              />
            </div>
            <div className="lg:col-span-5">
              <WaterQualityScoreGauge
                ph={activeRecord ? activeRecord.ph : 7.20}
                turbidity={activeRecord ? activeRecord.turbidity : 0.80}
                tds={activeRecord ? activeRecord.totalDissolvedSolids : 180}
                temp={activeRecord ? (activeRecord.temperature ?? activeRecord.temp ?? 25.0) : 25.0}
              />
            </div>
          </div>

          {/* Safety Ratio & Recent Telemetry Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-2">
            <div className="lg:col-span-5">
              <MiniPieChart statistics={dashboard} />
            </div>
            <div className="lg:col-span-7">
              <RecentActivity history={recentHistory} />
            </div>
          </div>
        </>
      )}
    </PageWrapper>
  );
}

export default Dashboard;
