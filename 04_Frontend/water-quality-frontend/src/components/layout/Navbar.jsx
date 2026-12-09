import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, Link } from "react-router-dom";
import { Bell, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSimulation } from "../../context/SimulationContext";
import { useToast } from "../../context/ToastContext";
import { useSupabaseRealtime } from "../../hooks/useSupabaseRealtime";
import { getRecentHistory } from "../../services/historyService";
import { playWarningChime } from "../../utils/audioHelper";
import HardwareHeartbeatHUD from "./HardwareHeartbeatHUD";

const evaluateRecordAlerts = (record, strictMode) => {
  if (!record) return [];
  const alerts = [];
  const ph = record.ph !== undefined && record.ph !== null ? Number(record.ph) : null;
  const turb = record.turbidity !== undefined && record.turbidity !== null ? Number(record.turbidity) : null;
  const tds = record.totalDissolvedSolids !== undefined && record.totalDissolvedSolids !== null ? Number(record.totalDissolvedSolids) : null;
  const temp = record.temperature !== undefined && record.temperature !== null ? Number(record.temperature) : null;

  if (temp !== null && temp < 0) {
    alerts.push({ severity: "critical", text: "Hardware probe disconnected (DS18B20 reporting < 0°C)" });
  }
  const breaches = [];
  if (ph !== null && (ph < 6.5 || ph > 8.5)) {
    breaches.push(`pH ${ph.toFixed(2)}`);
  }
  if (turb !== null && turb > (strictMode ? 1.0 : 5.0)) {
    breaches.push(`Turbidity ${turb.toFixed(2)} NTU`);
  }
  if (tds !== null && tds > (strictMode ? 500 : 2000)) {
    breaches.push(`TDS ${Math.round(tds)} mg/L`);
  }

  if (breaches.length > 0) {
    const isCritical =
      (ph !== null && (ph < 6.5 || ph > 8.5)) ||
      (turb !== null && turb > 5.0) ||
      (tds !== null && tds > 2000);
    alerts.push({
      severity: isCritical ? "critical" : "warning",
      text: `${strictMode ? "Strict BIS" : "BIS Limit"} breach (#${record.id || "Live"}): ${breaches.join(", ")}`
    });
  }
  return alerts;
};

const Navbar = () => {
  const location = useLocation();
  const toast = useToast();
  const [showNotifications, setShowNotifications] = useState(false);
  const { isSimulating, activePreset, returnToLiveHardware } = useSimulation();
  const [strictMode, setStrictMode] = useState(() => localStorage.getItem("wqms-threshold-strict") === "true");
  const lastAlertKeyRef = useRef("");

  // Dynamic Page Titles Mapper
  const getPageTitle = (path) => {
    switch (path) {
      case "/":
        return "Water Quality Dashboard";
      case "/bis-standards":
        return "BIS Water Quality Standards";
      case "/prediction":
        return "Water Analysis Node";
      case "/telemetry":
        return "Live Telemetry Node";
      case "/history":
        return "Record Ledger";
      case "/analytics":
        return "Analytics Overview";
      case "/errors":
        return "System Error Console";
      case "/about":
        return "About Aqualytica";
      case "/handbook":
        return "Water Safety Handbook";
      case "/profile":
        return "User Profile";
      case "/settings":
        return "System Settings";
      default:
        return "Aqualytica Portal";
    }
  };

  const pageTitle = getPageTitle(location.pathname);

  // Live notification registry (driven by BIS thresholds & incoming telemetry)
  const [notifications, setNotifications] = useState([
    { id: 1, severity: "info", text: "BIS IS 10500:2012 physicochemical monitoring active", time: "Active", read: true }
  ]);

  const checkSampleAgainstRules = useCallback((record, announceToast = false) => {
    if (!record) return;
    const isStrict = localStorage.getItem("wqms-threshold-strict") === "true";
    const bannerOn = localStorage.getItem("wqms-alert-banner") !== "false";
    const audioOn = localStorage.getItem("wqms-alert-audio") !== "false";
    setStrictMode(isStrict);

    const detected = evaluateRecordAlerts(record, isStrict);
    if (detected.length === 0) return;

    const sig = `${record.id || "live"}-${isStrict ? "strict" : "std"}-${detected.map((d) => d.text).join("|")}`;
    if (sig === lastAlertKeyRef.current) return;
    lastAlertKeyRef.current = sig;

    const timeStr = record.predictedAt
      ? new Date(record.predictedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "Just now";

    setNotifications((prev) => [
      ...detected.map((d, idx) => ({
        id: `${Date.now()}-${idx}`,
        severity: d.severity,
        text: d.text,
        time: timeStr,
        read: false
      })),
      ...prev.slice(0, 8)
    ]);

    if (announceToast && bannerOn) {
      const top = detected[0];
      if (top.severity === "critical") {
        toast.showError(top.text);
      } else {
        toast.showWarning(top.text);
      }
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification("Aqualytica Threshold Alert", { body: top.text });
        } catch {
          // Ignore browser notification restrictions
        }
      }
      if (audioOn) {
        playWarningChime();
      }
    }
  }, [toast]);

  // Evaluate latest sample when settings change or on initial mount
  useEffect(() => {
    let active = true;
    const evaluateLatest = async (announceToast) => {
      try {
        const recent = await getRecentHistory();
        if (active && Array.isArray(recent) && recent.length > 0) {
          checkSampleAgainstRules(recent[0], announceToast);
        }
      } catch {
        // Silent when backend is temporarily unreachable
      }
    };

    const timer = setTimeout(() => evaluateLatest(false), 1200);
    const handleRuleChange = () => {
      lastAlertKeyRef.current = "";
      evaluateLatest(true);
    };

    window.addEventListener("storage", handleRuleChange);
    window.addEventListener("aqualytica:thresholds-updated", handleRuleChange);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("storage", handleRuleChange);
      window.removeEventListener("aqualytica:thresholds-updated", handleRuleChange);
    };
  }, [checkSampleAgainstRules]);

  // Listen for live Supabase telemetry arrivals
  useSupabaseRealtime(
    useCallback(
      (payload) => {
        if (payload && payload.ph !== undefined) {
          checkSampleAgainstRules(payload, true);
        }
      },
      [checkSampleAgainstRules]
    )
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const toggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  return (
    <header className="h-20 bg-slate-950/60 backdrop-blur-3xl border-b border-slate-800/60 flex items-center justify-between px-8 z-20 shrink-0 relative">
      
      {/* High-visibility Dynamic Page Title */}
      <div className="flex items-center gap-3">
        <span className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_10px_#06b6d4] animate-pulse shrink-0" />
        <h1 className="text-xl sm:text-2xl font-black text-cyan-400 uppercase tracking-wider select-none">
          {pageTitle}
        </h1>
      </div>

      {/* Interactive Toolbars */}
      <div className="flex items-center gap-4">
        {/* Hardware Heartbeat HUD */}
        <HardwareHeartbeatHUD />

        {/* Simulation / Live Mode Indicator Pill in Navbar */}
        {isSimulating ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-none bg-amber-950/70 border border-amber-500/50 text-amber-300 text-xs font-bold shadow-[0_0_15px_rgba(245,158,11,0.25)]">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span className="uppercase tracking-wider">Sim: {activePreset?.name?.split(" ")[0] || "Active"}</span>
            <button
              onClick={returnToLiveHardware}
              className="ml-1 text-[11px] font-black uppercase text-emerald-400 hover:text-emerald-300 underline underline-offset-2 cursor-pointer"
              title="Return to real-time ESP32 hardware telemetry"
            >
              Live
            </button>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-none bg-slate-900/60 border border-slate-800 text-slate-300 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">Hardware Live</span>
          </div>
        )}
        
        {/* Interactive Notifications Bell */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-3 rounded-none bg-slate-900/40 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 transition-all cursor-pointer relative"
          >
            <Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-cyan-500 border-2 border-slate-950 animate-pulse"></span>
            )}
          </button>

          {/* Collapsible Notifications dropdown panel */}
          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-3 w-80 bg-slate-900/95 backdrop-blur-2xl border border-slate-800 rounded-none p-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-50 space-y-3"
              >
                <div className="flex justify-between items-center border-b border-slate-800 pb-2 gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">System Notifications</h4>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 border uppercase ${strictMode ? "text-amber-300 border-amber-600/50 bg-amber-950/50" : "text-cyan-300 border-cyan-700/50 bg-cyan-950/40"}`}>
                      {strictMode ? "Strict BIS" : "Dual-Tier"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllRead} 
                        className="text-[9px] font-black uppercase text-cyan-400 hover:text-cyan-300 cursor-pointer bg-slate-950/40 px-2 py-0.5 rounded-none border border-slate-800"
                      >
                        Read All
                      </button>
                    )}
                    <button 
                      onClick={clearAll} 
                      className="text-[9px] font-black uppercase text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto scrollbar-none pr-1">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      No notifications
                    </div>
                  ) : (
                    notifications.map((alert) => (
                      <div 
                        key={alert.id} 
                        onClick={() => toggleRead(alert.id)}
                        className={`flex gap-3 p-2.5 rounded-none border transition-all cursor-pointer ${
                          alert.read 
                            ? "bg-slate-950/30 border-slate-900/50 hover:border-slate-800" 
                            : "bg-slate-900/50 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="relative flex h-2 w-2 shrink-0 mt-1.5">
                          {!alert.read && <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${alert.severity === "critical" ? "bg-rose-400" : alert.severity === "warning" ? "bg-amber-400" : "bg-cyan-400"}`}></span>}
                          <span className={`relative inline-flex rounded-full h-2 w-2 ${alert.read ? "bg-slate-700" : alert.severity === "critical" ? "bg-rose-500" : alert.severity === "warning" ? "bg-amber-500" : "bg-cyan-500"}`}></span>
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <p className={`text-[10px] leading-normal ${alert.read ? "font-medium text-slate-500" : "font-semibold text-slate-300"}`}>{alert.text}</p>
                          <p className="text-[9px] font-bold text-slate-500">{alert.time}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Profile Navigation Trigger */}
        <Link 
          to="/profile"
          className="p-3 rounded-none bg-slate-900/40 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-cyan-400 transition-all cursor-pointer"
          title="User Profile"
        >
          <User className="w-6 h-6" />
        </Link>
      </div>
    </header>
  );
};

export default Navbar;