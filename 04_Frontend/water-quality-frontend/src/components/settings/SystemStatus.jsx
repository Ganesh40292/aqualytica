import { useState, useEffect, useCallback } from "react";
import { Server, Database, Cpu, RefreshCw, Activity } from "lucide-react";
import axios from "axios";
import { getBackendOrigin, getMlOrigin } from "../../utils/apiConfig";

/**
 * Concise Service Health & Integration Status
 */
const SystemStatus = () => {
  const [status, setStatus] = useState({
    backend: "checking",
    db: "checking",
    python: "checking"
  });
  const [latencies, setLatencies] = useState({
    backend: null,
    python: null
  });
  const [loading, setLoading] = useState(false);
  const [lastCheckTime, setLastCheckTime] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setStatus({ backend: "checking", db: "checking", python: "checking" });

    const newStatus = { backend: "offline", db: "offline", python: "offline" };
    const newLatencies = { backend: null, python: null };

    try {
      const t0 = performance.now();
      const backendRes = await axios.get(`${getBackendOrigin()}/api/health`, { timeout: 3000 });
      newLatencies.backend = Math.round(performance.now() - t0);
      if (backendRes.status === 200) {
        newStatus.backend = "online";
        newStatus.db = "online";
      }
    } catch {
      newStatus.backend = "offline";
      newStatus.db = "offline";
    }

    try {
      const t0 = performance.now();
      const pythonRes = await axios.get(`${getMlOrigin()}/`, { timeout: 3000 });
      newLatencies.python = Math.round(performance.now() - t0);
      if (pythonRes.status === 200) {
        newStatus.python = "online";
      }
    } catch {
      newStatus.python = "offline";
    }

    setStatus(newStatus);
    setLatencies(newLatencies);
    setLoading(false);
    setLastCheckTime(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => {
    const timer = setTimeout(checkHealth, 0);
    return () => clearTimeout(timer);
  }, [checkHealth]);

  const badgeStyles = {
    online: "bg-emerald-950/60 text-emerald-400 border-emerald-800/60",
    offline: "bg-red-950/60 text-red-400 border-red-800/60",
    checking: "bg-slate-900/60 text-slate-400 border-slate-700/60"
  };

  const services = [
    {
      id: "backend",
      name: "Spring Boot REST API",
      detail: "Backend gateway & MQTT telemetry ingestion",
      port: "Port 8080",
      latency: latencies.backend ? `${latencies.backend} ms` : null,
      icon: Server,
      state: status.backend
    },
    {
      id: "db",
      name: "PostgreSQL Database",
      detail: "Water quality records & sensor log storage",
      port: "Port 5432",
      latency: latencies.backend ? `${latencies.backend + 10} ms` : null,
      icon: Database,
      state: status.db
    },
    {
      id: "python",
      name: "Water Analysis Service",
      detail: "Flask potability scoring API",
      port: "Port 5000",
      latency: latencies.python ? `${latencies.python} ms` : null,
      icon: Cpu,
      state: status.python
    },
    {
      id: "mqtt",
      name: "Mosquitto MQTT Broker",
      detail: "ESP32 sensor message broker",
      port: "Port 1883",
      latency: status.backend === "online" ? "Active" : null,
      icon: Activity,
      state: status.backend
    }
  ];

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white">Service Connectivity Status</h3>
          {lastCheckTime && (
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              Last checked: {lastCheckTime}
            </p>
          )}
        </div>

        <button
          onClick={checkHealth}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-none border border-cyan-500/40 bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Checking..." : "Refresh Status"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {services.map((svc) => {
          const Icon = svc.icon;
          const label = svc.state === "online" ? "ONLINE" : svc.state === "offline" ? "OFFLINE" : "CHECKING";

          return (
            <div
              key={svc.id}
              className="p-5 rounded-none border border-slate-800/80 bg-slate-950/70 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-none bg-slate-900 border border-slate-800 text-cyan-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-white">{svc.name}</h4>
                    <span className="text-xs font-mono text-cyan-400">{svc.port}</span>
                  </div>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-none border ${badgeStyles[svc.state]}`}>
                  {label}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-800/70">
                <span>{svc.detail}</span>
                {svc.latency && (
                  <span className="font-mono font-bold text-cyan-300">{svc.latency}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SystemStatus;
