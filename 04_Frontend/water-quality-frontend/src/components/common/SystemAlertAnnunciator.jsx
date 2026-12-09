import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Volume2,
  VolumeX,
  AlertTriangle,
  ShieldAlert,
  Cpu,
  X,
  CheckCircle2,
  Info,
  Clock
} from "lucide-react";
import { useToast } from "../../context/ToastContext";

export default function SystemAlertAnnunciator({ activeRecord, esp32Connected }) {
  const toast = useToast();
  const [strictMode, setStrictMode] = useState(() => localStorage.getItem("wqms-threshold-strict") === "true");
  const [alertBanner, setAlertBanner] = useState(() => localStorage.getItem("wqms-alert-banner") !== "false");
  const [audioEnabled, setAudioEnabled] = useState(() => localStorage.getItem("wqms-alert-audio") !== "false");
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const audioContextRef = useRef(null);
  const lastAlertKeyRef = useRef("");

  useEffect(() => {
    const syncRules = () => {
      setStrictMode(localStorage.getItem("wqms-threshold-strict") === "true");
      setAlertBanner(localStorage.getItem("wqms-alert-banner") !== "false");
      setAudioEnabled(localStorage.getItem("wqms-alert-audio") !== "false");
    };
    window.addEventListener("storage", syncRules);
    window.addEventListener("aqualytica:thresholds-updated", syncRules);
    return () => {
      window.removeEventListener("storage", syncRules);
      window.removeEventListener("aqualytica:thresholds-updated", syncRules);
    };
  }, []);

  // Synthesize acoustic chime using browser's built-in Web Audio API (Zero external assets needed)
  const playAlertSound = useCallback((type = "warning") => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === "critical") {
        // High urgency two-tone alert
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(880, now); // A5
        osc.frequency.setValueAtTime(440, now + 0.15); // A4
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else {
        // Subtle warning beep
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, now); // D5
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      }
    } catch (e) {
      console.warn("WebAudio annunciator notice:", e?.message);
    }
  }, [audioEnabled]);

  // Monitor incoming records for critical events
  useEffect(() => {
    if (!activeRecord) return;

    const newAlerts = [];
    const timestampStr = activeRecord.timestamp 
      ? new Date(activeRecord.timestamp).toLocaleTimeString() 
      : new Date().toLocaleTimeString();

    // 1. Check Not Potable water classification
    const isSafe = activeRecord.prediction?.toLowerCase() === "potable" || activeRecord.prediction?.toLowerCase() === "within bis limit";
    if (!isSafe && activeRecord.prediction) {
      newAlerts.push({
        id: `pred-${activeRecord.id || Date.now()}`,
        level: "CRITICAL",
        title: "Water Classified Non-Potable",
        detail: `Sample classified as ${activeRecord.prediction} (${activeRecord.confidence || 0}% ML confidence). Exceeds BIS IS 10500:2012 permissible limits.`,
        time: timestampStr,
        icon: AlertTriangle,
        color: "text-red-400 border-red-600/50 bg-red-950/40"
      });
    }

    // 1b. Parameter-level threshold check honoring Settings mode (Strict Acceptable vs Dual-Tier BIS)
    const phVal = activeRecord.ph !== undefined && activeRecord.ph !== null ? Number(activeRecord.ph) : null;
    const turbVal = activeRecord.turbidity !== undefined && activeRecord.turbidity !== null ? Number(activeRecord.turbidity) : null;
    const tdsVal = activeRecord.totalDissolvedSolids !== undefined && activeRecord.totalDissolvedSolids !== null ? Number(activeRecord.totalDissolvedSolids) : null;
    const breaches = [];
    if (phVal !== null && (phVal < 6.5 || phVal > 8.5)) {
      breaches.push(`pH ${phVal.toFixed(2)} (BIS: 6.5–8.5)`);
    }
    if (turbVal !== null && turbVal > (strictMode ? 1.0 : 5.0)) {
      breaches.push(`Turbidity ${turbVal.toFixed(2)} NTU (${strictMode ? "Strict <= 1.0" : "Max <= 5.0"})`);
    }
    if (tdsVal !== null && tdsVal > (strictMode ? 500 : 2000)) {
      breaches.push(`TDS ${Math.round(tdsVal)} mg/L (${strictMode ? "Strict <= 500" : "Max <= 2000"})`);
    }
    if (breaches.length > 0 && isSafe) {
      newAlerts.push({
        id: `thresh-${activeRecord.id || Date.now()}-${strictMode ? "strict" : "std"}`,
        level: "WARNING",
        title: strictMode ? "Strict BIS Target Exceeded" : "BIS Threshold Breach",
        detail: `Parameter limit alert (${strictMode ? "Strict Mode" : "Dual-Tier"}): ${breaches.join(", ")}.`,
        time: timestampStr,
        icon: ShieldAlert,
        color: "text-amber-400 border-amber-600/50 bg-amber-950/40"
      });
    }

    // 2. Check Anomaly detection
    if (activeRecord.isAnomaly) {
      newAlerts.push({
        id: `anom-${activeRecord.id || Date.now()}`,
        level: "WARNING",
        title: "Sensor Outlier / Anomaly Flagged",
        detail: activeRecord.anomalyReason || "Physical sensor reading exceeded calibrated baseline statistical cluster.",
        time: timestampStr,
        icon: ShieldAlert,
        color: "text-amber-400 border-amber-600/50 bg-amber-950/40"
      });
    }

    // 3. Check Hardware fault (DS18B20 disconnected)
    if (activeRecord.temperatureValid === false || activeRecord.temperature < 0) {
      newAlerts.push({
        id: `hw-temp-${activeRecord.id || Date.now()}`,
        level: "CRITICAL",
        title: "Hardware Probe Disconnected",
        detail: "DS18B20 1-Wire temperature sensor returned invalid scratchpad (-127°C). Machine learning safety fallback active.",
        time: timestampStr,
        icon: Cpu,
        color: "text-purple-400 border-purple-600/50 bg-purple-950/40"
      });
    }

    // 4. Check ESP32 offline/standby
    if (esp32Connected === false) {
      newAlerts.push({
        id: `esp32-standby`,
        level: "INFO",
        title: "ESP32 Node in Standby",
        detail: "Microcontroller is awaiting manual on-demand trigger or periodic MQTT telemetry broadcast.",
        time: timestampStr,
        icon: Info,
        color: "text-cyan-400 border-cyan-600/50 bg-cyan-950/40"
      });
    }

    if (newAlerts.length > 0) {
      const currentKey = newAlerts.map(a => a.id).join("|");
      if (currentKey !== lastAlertKeyRef.current) {
        lastAlertKeyRef.current = currentKey;
        setActiveAlerts(prev => {
          // Merge avoiding duplicates
          const existingIds = new Set(prev.map(p => p.id));
          const additions = newAlerts.filter(a => !existingIds.has(a.id));
          return [...additions, ...prev].slice(0, 8); // Keep top 8
        });

        const criticalAlert = newAlerts.find(a => a.level === "CRITICAL");
        const warningAlert = newAlerts.find(a => a.level === "WARNING");
        const primaryAlert = criticalAlert || warningAlert;

        if (primaryAlert && alertBanner) {
          if (criticalAlert) {
            toast.showError(`${criticalAlert.title}: ${criticalAlert.detail}`);
          } else if (warningAlert) {
            toast.showWarning(`${warningAlert.title}: ${warningAlert.detail}`);
          }
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            try {
              new Notification(`Aqualytica Alert: ${primaryAlert.title}`, { body: primaryAlert.detail });
            } catch {
              // Ignore notification failures on restricted contexts
            }
          }
        }

        // Trigger chime if critical
        if (criticalAlert) {
          playAlertSound("critical");
        } else if (warningAlert) {
          playAlertSound("warning");
        }
      }
    }
  }, [activeRecord, esp32Connected, playAlertSound, strictMode, alertBanner, toast]);

  const dismissAlert = (id) => {
    setActiveAlerts(prev => prev.filter(a => a.id !== id));
  };

  const clearAllAlerts = () => {
    setActiveAlerts([]);
  };

  const criticalCount = activeAlerts.filter(a => a.level === "CRITICAL").length;

  return (
    <div className="relative font-mono">
      {/* Compact Status Indicator Bar (Pointy corners) */}
      <div className="flex items-center justify-between p-3 bg-slate-900/80 border border-slate-800 rounded-none shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(!isDrawerOpen)}
            className="flex items-center gap-2 px-2.5 py-1 bg-slate-950 border border-slate-800 text-xs font-bold text-slate-200 hover:text-white rounded-none cursor-pointer hover:border-cyan-500/40"
          >
            <Bell size={13} className={criticalCount > 0 ? "text-red-400 animate-bounce" : "text-cyan-400"} />
            <span>Alert Console</span>
            {activeAlerts.length > 0 && (
              <span className={`px-1.5 py-0.2 text-[10px] font-black rounded-none ${criticalCount > 0 ? "bg-red-950 text-red-300 border border-red-500/60" : "bg-cyan-950 text-cyan-300 border border-cyan-500/60"}`}>
                {activeAlerts.length}
              </span>
            )}
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            {activeAlerts.length === 0 ? (
              <span className="text-emerald-400 flex items-center gap-1.5 text-[11px]">
                <CheckCircle2 size={12} /> System Status Nominal &bull; No Active Critical Alerts
              </span>
            ) : (
              <span className="text-amber-300 text-[11px] truncate max-w-md">
                Latest: {activeAlerts[0].title}
              </span>
            )}
          </div>
        </div>

        {/* Rule Profile & Acoustic Chime Toggle */}
        <div className="flex items-center gap-2 text-xs">
          <span className="hidden md:inline-block px-2 py-1 border border-slate-800 bg-slate-950 text-[10px] font-bold uppercase text-slate-400">
            {strictMode ? "Strict BIS" : "Dual-Tier BIS"}
          </span>
          <button
            type="button"
            onClick={() => {
              const next = !audioEnabled;
              setAudioEnabled(next);
              localStorage.setItem("wqms-alert-audio", String(next));
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 border rounded-none cursor-pointer text-[11px] font-bold transition-all ${
              audioEnabled 
                ? "bg-cyan-950/60 border-cyan-500/60 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.2)]" 
                : "bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300"
            }`}
            title="Toggle synthesized acoustic buzzer for high-severity threshold violations"
          >
            {audioEnabled ? <Volume2 size={13} className="text-cyan-400" /> : <VolumeX size={13} />}
            <span>{audioEnabled ? "Acoustic Chime: ON" : "Chime: Muted"}</span>
          </button>
        </div>
      </div>

      {/* Expandable Alert Ledger Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
            className="border-x border-b border-slate-800 bg-slate-950/95 p-4 space-y-3 rounded-none overflow-hidden"
          >
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Active System Event Log
              </span>
              <div className="flex items-center gap-2">
                {activeAlerts.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllAlerts}
                    className="text-[10px] uppercase font-bold text-slate-400 hover:text-slate-200 cursor-pointer px-2 py-0.5 bg-slate-900 border border-slate-800 rounded-none"
                  >
                    Dismiss All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer p-0.5"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {activeAlerts.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-500">
                No active notifications. System parameters operating within normal bounds.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {activeAlerts.map(alert => {
                  const Icon = alert.icon;
                  return (
                    <div
                      key={alert.id}
                      className={`p-3 border rounded-none flex items-start justify-between gap-3 text-xs ${alert.color}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <Icon size={16} className="shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">{alert.title}</span>
                            <span className="text-[9px] px-1.5 py-0.2 border bg-black/40 font-black">
                              {alert.level}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-tight">
                            {alert.detail}
                          </p>
                          <span className="text-[10px] text-slate-400 block pt-0.5">
                            Reported at: {alert.time}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => dismissAlert(alert.id)}
                        className="text-slate-400 hover:text-white cursor-pointer p-1 shrink-0"
                        title="Dismiss notification"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

