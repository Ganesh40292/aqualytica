import { useState, useEffect, useCallback } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import BisIntroSection from "../../components/bis/BisIntroSection";
import BisInteractiveTable from "../../components/bis/BisInteractiveTable";
import BisConclusionSection from "../../components/bis/BisConclusionSection";

import { getRecentHistory } from "../../services/historyService";
import { useSupabaseRealtime } from "../../hooks/useSupabaseRealtime";
import { getLatestRecord } from "../../utils/bisComparisonUtils";
import { ShieldCheck, RefreshCw } from "lucide-react";

/**
 * Clean & Concise BIS IS 10500:2012 Water Quality Standards Page
 * Route: /bis-standards
 */
const BisStandards = () => {
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const historyData = await getRecentHistory().catch(() => []);
      if (historyData) setHistoryList(historyData);
    } catch (err) {
      console.warn("Telemetry fetch note:", err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useSupabaseRealtime(fetchData);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 0);
    const interval = setInterval(fetchData, 5000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchData]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const latestRecord = getLatestRecord(historyList);

  if (loading) {
    return (
      <PageWrapper>
        <div className="min-h-[400px] flex items-center justify-center">
          <LoadingSpinner text="Loading BIS Standards..." />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper className="space-y-8 sm:space-y-10 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <header className="text-center max-w-3xl mx-auto space-y-3 pt-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-none bg-cyan-950/60 border border-cyan-800/60 text-cyan-400 text-xs font-bold uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4 text-cyan-400" />
          Indian Standard Specification (IS 10500:2012)
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          BIS WATER QUALITY STANDARDS
        </h1>

        <p className="text-sm text-slate-300 font-medium leading-relaxed">
          Statutory acceptable and permissible drinking water limits for key physicochemical parameters.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-none border border-cyan-500/40 bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Syncing..." : "Sync Live Readings"}</span>
          </button>
          {latestRecord?.createdAt && (
            <span className="text-xs text-slate-400 font-mono bg-slate-900/80 px-3 py-2 rounded-none border border-slate-800">
              Latest Record: {new Date(latestRecord.createdAt).toLocaleTimeString()}
            </span>
          )}
        </div>
      </header>

      {/* Core Threshold Definitions */}
      <BisIntroSection />

      {/* 5-Parameter BIS IS 10500:2012 Comparison Table */}
      <BisInteractiveTable latestRecord={latestRecord} />

      {/* Official BIS Citation */}
      <BisConclusionSection />
    </PageWrapper>
  );
};

export default BisStandards;
