import { useState } from "react";
import { Network, Server, Cpu, CheckCircle2, RotateCcw, Activity } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { playSplashChime } from "../../utils/audioHelper";
import axios from "axios";

/**
 * Concise Network & MQTT Endpoints Tab
 */
const TelemetryNetworkTab = () => {
  const toast = useToast();

  const [backendUrl, setBackendUrl] = useState(() => localStorage.getItem("wqms-api-backend-url") || "http://localhost:8080");
  const [mlUrl, setMlUrl] = useState(() => localStorage.getItem("wqms-api-ml-url") || "http://localhost:5000");
  const [mqttBroker, setMqttBroker] = useState(() => localStorage.getItem("wqms-mqtt-broker") || "0.0.0.0:1883");
  const [telemetryTopic, setTelemetryTopic] = useState(() => localStorage.getItem("wqms-mqtt-topic-telemetry") || "aqualytica/esp32/telemetry");

  const [testingEndpoint, setTestingEndpoint] = useState(null);
  const [endpointResults, setEndpointResults] = useState({});

  const handleSave = () => {
    const cleanBackend = backendUrl.trim().replace(/\/+$/, "");
    const cleanMl = mlUrl.trim().replace(/\/+$/, "");
    setBackendUrl(cleanBackend);
    setMlUrl(cleanMl);
    localStorage.setItem("wqms-api-backend-url", cleanBackend);
    localStorage.setItem("wqms-api-ml-url", cleanMl);
    localStorage.setItem("wqms-mqtt-broker", mqttBroker);
    localStorage.setItem("wqms-mqtt-topic-telemetry", telemetryTopic);

    playSplashChime();
    toast.showSuccess("Network endpoints saved");
  };

  const handleReset = () => {
    setBackendUrl("http://localhost:8080");
    setMlUrl("http://localhost:5000");
    setMqttBroker("0.0.0.0:1883");
    setTelemetryTopic("aqualytica/esp32/telemetry");

    localStorage.removeItem("wqms-api-backend-url");
    localStorage.removeItem("wqms-api-ml-url");
    localStorage.removeItem("wqms-mqtt-broker");
    localStorage.removeItem("wqms-mqtt-topic-telemetry");

    toast.showInfo("Restored default local endpoints");
  };

  const testEndpoint = async (type, url) => {
    setTestingEndpoint(type);
    const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
    const testUrl = type === "backend" ? `${cleanUrl}/api/health` : `${cleanUrl}/`;
    try {
      const t0 = performance.now();
      const res = await axios.get(testUrl, { timeout: 3500 });
      const rtt = Math.round(performance.now() - t0);
      if (res.status === 200) {
        setEndpointResults((prev) => ({ ...prev, [type]: { success: true, message: `Connected (${rtt} ms)` } }));
        toast.showSuccess(`Endpoint verified (${rtt} ms)`);
      }
    } catch {
      setEndpointResults((prev) => ({ ...prev, [type]: { success: false, message: "Connection failed" } }));
      toast.showError(`Failed to reach ${url}`);
    } finally {
      setTestingEndpoint(null);
    }
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Network className="w-5 h-5 text-cyan-400" />
            API Endpoints & MQTT Broker
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Configure service URLs and ESP32 MQTT subscription topic.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-none bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-cyan-400" /> Spring Boot API URL
          </h4>
          <div className="flex gap-2">
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              onClick={() => testEndpoint("backend", backendUrl)}
              disabled={testingEndpoint === "backend"}
              className="px-3.5 py-2 bg-cyan-950/50 border border-cyan-800/60 text-cyan-300 text-xs font-bold cursor-pointer"
            >
              {testingEndpoint === "backend" ? "..." : "Ping"}
            </button>
          </div>
          {endpointResults.backend && (
            <span className={`text-xs block ${endpointResults.backend.success ? "text-emerald-400" : "text-rose-400"}`}>
              {endpointResults.backend.message}
            </span>
          )}
        </div>

        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-3">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-purple-400" /> Flask Analysis API URL
          </h4>
          <div className="flex gap-2">
            <input
              type="text"
              value={mlUrl}
              onChange={(e) => setMlUrl(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-purple-300 focus:outline-none focus:border-purple-500"
            />
            <button
              type="button"
              onClick={() => testEndpoint("ml", mlUrl)}
              disabled={testingEndpoint === "ml"}
              className="px-3.5 py-2 bg-purple-950/50 border border-purple-800/60 text-purple-300 text-xs font-bold cursor-pointer"
            >
              {testingEndpoint === "ml" ? "..." : "Ping"}
            </button>
          </div>
          {endpointResults.ml && (
            <span className={`text-xs block ${endpointResults.ml.success ? "text-emerald-400" : "text-rose-400"}`}>
              {endpointResults.ml.message}
            </span>
          )}
        </div>

        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-3 md:col-span-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" /> Mosquitto MQTT Broker
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-300 block mb-1">Broker Address</label>
              <input
                type="text"
                value={mqttBroker}
                onChange={(e) => setMqttBroker(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs text-slate-300 block mb-1">Telemetry Topic</label>
              <input
                type="text"
                value={telemetryTopic}
                onChange={(e) => setTelemetryTopic(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TelemetryNetworkTab;
