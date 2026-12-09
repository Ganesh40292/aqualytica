import { useEffect, useState, useCallback } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import HistoryStats from "../../components/history/HistoryStats";
import HistoryTable from "../../components/history/HistoryTable";
import HistoricalTelemetryReplayHUD from "../../components/history/HistoricalTelemetryReplayHUD";
import DatasetExportStudioHUD from "../../components/history/DatasetExportStudioHUD";
import SkeletonTable from "../../components/common/SkeletonTable";
import ErrorState from "../../components/common/ErrorState";
import { getAllHistory } from "../../services/historyService";
import { History as HistoryIcon, PlayCircle, Download } from "lucide-react";

const History = () => {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeDeckTab, setActiveDeckTab] = useState("table"); // 'table', 'replay', 'export'

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await getAllHistory();
      setHistoryData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load prediction history", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchHistory]);

  if (error) {
    return (
      <PageWrapper>
        <ErrorState onRetry={fetchHistory} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper className="space-y-6">
      {/* Cards summary panels */}
      <HistoryStats history={historyData} />

      {/* Streamlined Workspace Tab Switcher (eliminates heavy UI scroll-fatigue) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-2 border border-slate-800 rounded-none backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveDeckTab("table")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${
              activeDeckTab === "table"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
            }`}
          >
            <HistoryIcon size={14} className={activeDeckTab === "table" ? "text-cyan-400" : "text-slate-400"} />
            <span>Telemetry Ledger</span>
          </button>

          <button
            onClick={() => setActiveDeckTab("replay")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${
              activeDeckTab === "replay"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
            }`}
          >
            <PlayCircle size={14} className={activeDeckTab === "replay" ? "text-cyan-400" : "text-slate-400"} />
            <span>Time-Travel Replay</span>
          </button>

          <button
            onClick={() => setActiveDeckTab("export")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer rounded-none border ${
              activeDeckTab === "export"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "bg-slate-950/40 text-slate-400 border-transparent hover:text-slate-200 hover:border-slate-800"
            }`}
          >
            <Download size={14} className={activeDeckTab === "export" ? "text-cyan-400" : "text-slate-400"} />
            <span>Export Studio</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-400 px-3 hidden sm:inline-block">
          {historyData.length} records indexed
        </span>
      </div>

      {/* Dynamic Viewport */}
      {activeDeckTab === "table" && (
        <div className="animate-in fade-in duration-300">
          {loading ? (
            <SkeletonTable rows={8} cols={10} />
          ) : (
            <HistoryTable
              history={historyData}
              onRefresh={fetchHistory}
              loading={loading}
            />
          )}
        </div>
      )}

      {activeDeckTab === "replay" && (
        <div className="animate-in fade-in duration-300">
          <HistoricalTelemetryReplayHUD history={historyData} />
        </div>
      )}

      {activeDeckTab === "export" && (
        <div className="animate-in fade-in duration-300">
          <DatasetExportStudioHUD history={historyData} />
        </div>
      )}
    </PageWrapper>
  );
};

export default History;

