import { useState, useEffect, useCallback, useMemo } from "react";
import PageWrapper from "../../components/common/PageWrapper";
import { 
  Server, Database, Brain, Terminal, Trash2, AlertTriangle, 
  ShieldCheck, Activity, Cpu, Search, RefreshCw, ChevronDown, ChevronUp 
} from "lucide-react";
import axios from "axios";
import { getAllHistory } from "../../services/historyService";
import AdvancedAnomalyMonitoringPanel from "../../components/analytics/AdvancedAnomalyMonitoringPanel";
import { getBackendOrigin, getMlOrigin } from "../../utils/apiConfig";

const Errors = () => {
  const [logs, setLogs] = useState([]);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [anomalySearch, setAnomalySearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [status, setStatus] = useState({
    backend: "checking",
    db: "checking",
    python: "checking",
    hardware: "checking"
  });

  const addLog = useCallback((type, message) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [
      { id: Date.now() + Math.random(), timestamp, type, message },
      ...prev.slice(0, 49) // Keep last 50 entries
    ]);
  }, []);

  const fetchHistoryData = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await getAllHistory();
      setHistory(data || []);
      addLog("info", `Retrieved ${data?.length || 0} telemetry historical records from Supabase PostgreSQL.`);
    } catch (e) {
      addLog("error", `Failed to fetch telemetry history: ${e.message}`);
    } finally {
      setLoadingHistory(false);
    }
  }, [addLog]);

  const runHealthChecks = useCallback(async () => {
    const checkState = {
      backend: "checking",
      db: "checking",
      python: "checking",
      hardware: "checking"
    };

    const backendUrl = getBackendOrigin();
    const mlUrl = getMlOrigin();

    // 1. Check Backend & DB
    try {
      const backendRes = await axios.get(`${backendUrl}/api/health`, { timeout: 2500 });
      if (backendRes.status === 200) {
        checkState.backend = "online";
        checkState.db = "online";
      } else {
        checkState.backend = "error";
        checkState.db = "error";
        addLog("error", `REST API returned unexpected status code: ${backendRes.status}`);
      }
    } catch (e) {
      checkState.backend = "offline";
      checkState.db = "offline";
      addLog("error", `REST API offline: Connection refused at ${backendUrl}/api/health. Cause: ${e.message}`);
    }
    setStatus({ ...checkState });

    // 2. Check Python ML
    try {
      const pythonRes = await axios.get(`${mlUrl}/`, { timeout: 2500 });
      if (pythonRes.status === 200) {
        checkState.python = "online";
      } else {
        checkState.python = "error";
        addLog("error", `Python ML service returned status code: ${pythonRes.status}`);
      }
    } catch (e) {
      checkState.python = "offline";
      addLog("error", `Python ML API offline: Connection refused at ${mlUrl}/. Cause: ${e.message}`);
    }
    setStatus({ ...checkState });

    // 3. Check Hardware status from latest database telemetry timestamp
    try {
      const historyRes = await getAllHistory();
      if (historyRes && historyRes.length > 0) {
        const latestTime = new Date(historyRes[0].predictedAt).getTime();
        const diffSeconds = (Date.now() - latestTime) / 1000;
        if (diffSeconds < 60) {
          checkState.hardware = "online";
        } else if (diffSeconds < 300) {
          checkState.hardware = "idle";
        } else {
          checkState.hardware = "standby";
        }
      } else {
        checkState.hardware = "standby";
      }
    } catch {
      checkState.hardware = "offline";
    }

    setStatus(checkState);
  }, [addLog]);

  useEffect(() => {
    const timer = setTimeout(() => {
      addLog("info", "System health and sensor diagnostics initialized. Probing endpoints...");
      runHealthChecks();
      fetchHistoryData();
    }, 0);
    const interval = setInterval(runHealthChecks, 10000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [runHealthChecks, fetchHistoryData, addLog]);

  const clearLogs = () => {
    setLogs([]);
    addLog("info", "Diagnostics console cleared by operator.");
  };

  // Anomaly metrics
  const totalSamples = history.length;
  const anomalyRecords = useMemo(() => {
    return history.filter((h) => h.isAnomaly === true);
  }, [history]);

  const anomalyCount = anomalyRecords.length;
  const anomalyRate = totalSamples > 0 ? ((anomalyCount / totalSamples) * 100).toFixed(1) : 0;

  // Filtered anomaly records for table
  const filteredAnomalies = useMemo(() => {
    if (!anomalySearch.trim()) return anomalyRecords;
    const q = anomalySearch.toLowerCase();
    return anomalyRecords.filter((item) => {
      return (
        String(item.id).includes(q) ||
        (item.anomalyReason && item.anomalyReason.toLowerCase().includes(q)) ||
        (item.prediction && item.prediction.toLowerCase().includes(q)) ||
        String(item.ph).includes(q) ||
        String(item.totalDissolvedSolids).includes(q)
      );
    });
  }, [anomalyRecords, anomalySearch]);

  const statusIcons = {
    online: "text-green-400 bg-green-950/20 border-green-900/40 shadow-[0_0_12px_rgba(34,197,94,0.15)]",
    idle: "text-cyan-400 bg-cyan-950/20 border-cyan-900/40 shadow-[0_0_12px_rgba(6,182,212,0.15)]",
    standby: "text-amber-400 bg-amber-950/20 border-amber-900/40 shadow-[0_0_12px_rgba(245,158,11,0.15)]",
    offline: "text-red-400 bg-red-950/20 border-red-900/40 shadow-[0_0_12px_rgba(239,68,68,0.15)] animate-pulse",
    error: "text-yellow-400 bg-yellow-950/20 border-yellow-900/40 shadow-[0_0_12px_rgba(250,204,21,0.15)] animate-pulse",
    checking: "text-slate-400 bg-slate-900/30 border-slate-800/80"
  };

  return (
    <PageWrapper className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            System Health & Anomaly Console
          </h1>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mt-0.5">
            Sensor bound auditing, outlier logs, and microservice connectivity
          </p>
        </div>
        <button
          onClick={() => {
            runHealthChecks();
            fetchHistoryData();
          }}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 rounded-none flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? "animate-spin text-cyan-400" : ""}`} />
          Run Health Diagnostics
        </button>
      </div>

      {/* Subsystem Health Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
        {/* Backend status card */}
        <div className={`p-5 rounded-none border bg-slate-950/80 backdrop-blur-xl flex items-center justify-between gap-3 h-full min-h-[88px] transition-all duration-300 ${statusIcons[status.backend]}`}>
          <div className="flex items-center gap-3 min-w-0">
            <Server className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-200 truncate">Spring Boot API</h4>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5 truncate">Port 8080 REST</p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase shrink-0 px-2 py-0.5 border border-current/30 bg-slate-950/60">
            {status.backend === "online" ? "Online" : status.backend === "checking" ? "Checking" : "Offline"}
          </span>
        </div>

        {/* DB status card */}
        <div className={`p-5 rounded-none border bg-slate-950/80 backdrop-blur-xl flex items-center justify-between gap-3 h-full min-h-[88px] transition-all duration-300 ${statusIcons[status.db]}`}>
          <div className="flex items-center gap-3 min-w-0">
            <Database className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-200 truncate">PostgreSQL DB</h4>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5 truncate">Supabase Storage</p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase shrink-0 px-2 py-0.5 border border-current/30 bg-slate-950/60">
            {status.db === "online" ? "Connected" : status.db === "checking" ? "Checking" : "Offline"}
          </span>
        </div>

        {/* Python ML status card */}
        <div className={`p-5 rounded-none border bg-slate-950/80 backdrop-blur-xl flex items-center justify-between gap-3 h-full min-h-[88px] transition-all duration-300 ${statusIcons[status.python]}`}>
          <div className="flex items-center gap-3 min-w-0">
            <Brain className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-200 truncate">ML Engine</h4>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5 truncate">Flask Port 5000</p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase shrink-0 px-2 py-0.5 border border-current/30 bg-slate-950/60">
            {status.python === "online" ? "Online" : status.python === "checking" ? "Checking" : "Offline"}
          </span>
        </div>

        {/* Hardware telemetry status card */}
        <div className={`p-5 rounded-none border bg-slate-950/80 backdrop-blur-xl flex items-center justify-between gap-3 h-full min-h-[88px] transition-all duration-300 ${statusIcons[status.hardware]}`}>
          <div className="flex items-center gap-3 min-w-0">
            <Cpu className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-200 truncate">ESP32 &amp; MQTT</h4>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5 truncate">Broker TCP :1883</p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase shrink-0 px-2 py-0.5 border border-current/30 bg-slate-950/60">
            {status.hardware === "online" ? "Active" : status.hardware === "idle" ? "Idle" : status.hardware === "checking" ? "Checking" : "Standby"}
          </span>
        </div>
      </div>

      {/* Advanced Anomaly Monitoring Center (Phase 3) */}
      <AdvancedAnomalyMonitoringPanel history={history} />

      {/* Terminal Diagnostic Feed */}
      <div className="bg-slate-950 border border-slate-800 rounded-none overflow-hidden shadow-2xl flex flex-col min-h-[360px]">
        {/* Terminal Header */}
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-300">
              Aqualytica Live System Diagnostic Feed
            </span>
          </div>
          <button
            onClick={clearLogs}
            className="p-2.5 rounded-none hover:bg-slate-800 text-slate-500 hover:text-slate-200 transition-colors cursor-pointer"
            title="Clear Console"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Scrolling Console Body */}
        <div className="flex-1 p-6 font-mono text-xs overflow-y-auto space-y-2 max-h-[300px]">
          {logs.length === 0 ? (
            <div className="text-slate-700 text-center py-20">
              [No diagnostic logs recorded]
            </div>
          ) : (
            logs.map((log) => {
              const isErr = log.type === "error";
              const logColor = isErr ? "text-red-400" : "text-cyan-400";
              const label = isErr ? "ERROR" : "INFO";

              return (
                <div key={log.id} className="flex gap-2 items-start leading-relaxed select-text">
                  <span className="text-slate-600 font-mono">[{log.timestamp}]</span>
                  <span className={`font-bold font-mono ${logColor}`}>[{label}]</span>
                  <span className="text-slate-300 flex-1">{log.message}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </PageWrapper>
  );
};

export default Errors;

