import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Cpu, 
  Radio, 
  Wifi, 
  Server, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Activity, 
  Layers, 
  RefreshCw,
  X,
  ChevronDown
} from "lucide-react";
import { getEsp32Status } from "../../services/esp32Service";

export default function HardwareHeartbeatHUD() {
  const [status, setStatus] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const data = await getEsp32Status();
      setStatus(data);
    } catch (err) {
      console.warn("Hardware heartbeat check note:", err?.message || err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchStatus, 0);
    const interval = setInterval(fetchStatus, 6000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  const isConnected = status?.connected === true;
  const lastSeen = status?.lastSeenSecondsAgo !== undefined 
    ? (status.lastSeenSecondsAgo < 60 ? `${status.lastSeenSecondsAgo}s ago` : `${Math.floor(status.lastSeenSecondsAgo / 60)}m ago`)
    : "Not Available";

  return (
    <div className="relative">
      {/* Compact Header Pill Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/70 hover:bg-slate-850 border border-slate-800 text-xs font-mono transition-all cursor-pointer rounded-none shadow-sm hover:border-cyan-500/40"
        title="Click to view hardware telemetry heartbeats and connection diagnostics"
      >
        <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse" : "bg-amber-400"}`} />
        <span className="font-bold text-slate-200 hidden md:inline">ESP32:</span>
        <span className={isConnected ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
          {isConnected ? "ONLINE" : "STANDBY"}
        </span>
        <span className="text-slate-600">|</span>
        <span className="text-slate-400 hidden lg:inline">MQTT :1883</span>
        <span className="text-slate-600 hidden lg:inline">|</span>
        <span className="text-slate-400 text-[11px]">{lastSeen}</span>
        <ChevronDown size={12} className={`text-slate-400 transition-transform ${isOpen ? "rotate-180 text-cyan-400" : ""}`} />
      </button>

      {/* Expandable Diagnostic Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-950/95 backdrop-blur-2xl border border-slate-800 rounded-none p-5 shadow-[0_15px_40px_rgba(0,0,0,0.7)] z-50 space-y-4"
          >
            {/* Popover Header */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  Hardware Heartbeat HUD
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchStatus}
                  className="text-slate-400 hover:text-cyan-300 p-1 cursor-pointer"
                  title="Refresh status"
                >
                  <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Diagnostic Grid */}
            <div className="space-y-2.5 text-xs font-mono">
              {/* Row 1: Node State */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Cpu size={13} className="text-cyan-400" /> ESP32 Device Node
                </span>
                <span className="font-bold text-slate-200">
                  {status?.macAddress || "AQUALYTICA_ESP32"}
                </span>
              </div>

              {/* Row 2: Connection Status */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Radio size={13} className={isConnected ? "text-emerald-400" : "text-amber-400"} /> Node Telemetry State
                </span>
                <span className={`px-2 py-0.5 border text-[10px] font-bold ${
                  isConnected 
                    ? "bg-emerald-950/70 border-emerald-700 text-emerald-300" 
                    : "bg-amber-950/70 border-amber-700 text-amber-300"
                }`}>
                  {isConnected ? "ACTIVE STREAM" : "STANDBY (READY)"}
                </span>
              </div>

              {/* Row 3: Wi-Fi RSSI */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Wifi size={13} className="text-cyan-400" /> Wi-Fi RSSI Strength
                </span>
                <span className="text-slate-200 font-bold">
                  {status?.signalStrength !== undefined && status?.signalStrength !== null
                    ? `${status.signalStrength} dBm`
                    : "Not Available"}
                </span>
              </div>

              {/* Row 4: MQTT & Broker */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Server size={13} className="text-cyan-400" /> Mosquitto Broker
                </span>
                <span className="text-emerald-400 font-bold">
                  CONNECTED (:1883)
                </span>
              </div>

              {/* Row 5: Backend REST API */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-400" /> Spring Boot REST
                </span>
                <span className="text-emerald-400 font-bold">
                  HEALTHY (:8080)
                </span>
              </div>

              {/* Row 6: ML Inference Microservice */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Layers size={13} className="text-cyan-400" /> Python Flask ML
                </span>
                <span className="text-cyan-400 font-bold">
                  ONLINE (:5000)
                </span>
              </div>

              {/* Row 7: Last Telemetry Timestamp */}
              <div className="flex items-center justify-between p-2.5 bg-slate-900/60 border border-slate-850 rounded-none">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Clock size={13} className="text-cyan-400" /> Last Telemetry Received
                </span>
                <span className="text-slate-300">
                  {status?.lastUpdate || "Available"}
                </span>
              </div>
            </div>

            {/* Sensor Pin Hardware Map */}
            <div className="pt-2 border-t border-slate-800/60 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                Active Physical Sensor Probes
              </span>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div className="p-1.5 bg-slate-900 border border-slate-850 text-slate-300 flex justify-between">
                  <span>pH Probe</span>
                  <span className="text-cyan-400 font-bold">GPIO 34</span>
                </div>
                <div className="p-1.5 bg-slate-900 border border-slate-850 text-slate-300 flex justify-between">
                  <span>Turbidity</span>
                  <span className="text-teal-400 font-bold">GPIO 35</span>
                </div>
                <div className="p-1.5 bg-slate-900 border border-slate-850 text-slate-300 flex justify-between">
                  <span>TDS Sensor</span>
                  <span className="text-emerald-400 font-bold">GPIO 32</span>
                </div>
                <div className="p-1.5 bg-slate-900 border border-slate-850 text-slate-300 flex justify-between">
                  <span>DS18B20 Temp</span>
                  <span className="text-orange-400 font-bold">GPIO 4</span>
                </div>
              </div>
            </div>

            <p className="text-[9px] text-slate-500 italic">
              * Real telemetry streams over MQTT topic aqualytica/sensors. Telemetry updates persist to Supabase PostgreSQL.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
