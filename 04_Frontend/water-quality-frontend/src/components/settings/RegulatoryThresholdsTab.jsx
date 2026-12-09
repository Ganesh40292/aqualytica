import { useState } from "react";
import { ShieldAlert, CheckCircle2, RotateCcw, Bell } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { playSplashChime } from "../../utils/audioHelper";

/**
 * Concise BIS IS 10500:2012 Threshold & Alert Configuration
 */
const RegulatoryThresholdsTab = () => {
  const toast = useToast();

  const [strictMode, setStrictMode] = useState(() => localStorage.getItem("wqms-threshold-strict") === "true");
  const [alertAudio, setAlertAudio] = useState(() => localStorage.getItem("wqms-alert-audio") !== "false");
  const [alertBanner, setAlertBanner] = useState(() => localStorage.getItem("wqms-alert-banner") !== "false");

  const handleSave = () => {
    localStorage.setItem("wqms-threshold-strict", String(strictMode));
    localStorage.setItem("wqms-alert-audio", String(alertAudio));
    localStorage.setItem("wqms-alert-banner", String(alertBanner));
    window.dispatchEvent(new Event("aqualytica:thresholds-updated"));

    if (alertBanner && typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    if (alertAudio) playSplashChime();
    toast.showSuccess("BIS threshold and alert rules saved");
  };

  const handleReset = () => {
    setStrictMode(false);
    setAlertAudio(true);
    setAlertBanner(true);

    localStorage.removeItem("wqms-threshold-strict");
    localStorage.removeItem("wqms-alert-audio");
    localStorage.removeItem("wqms-alert-banner");
    window.dispatchEvent(new Event("aqualytica:thresholds-updated"));

    toast.showInfo("Restored standard BIS IS 10500:2012 profile");
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-cyan-400" />
            BIS IS 10500:2012 Threshold Rules
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Select limit evaluation mode and breach notifications.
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
            <span>Apply</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <label className="flex items-start gap-3 p-5 rounded-none border border-slate-800 bg-slate-950/60 cursor-pointer hover:border-cyan-500/40">
          <input
            type="radio"
            name="enforcementMode"
            checked={!strictMode}
            onChange={() => setStrictMode(false)}
            className="mt-1 accent-cyan-500"
          />
          <div className="space-y-1">
            <span className="text-sm font-bold text-white block">Standard Dual-Tier (Recommended)</span>
            <span className="text-xs text-slate-400 block leading-relaxed">
              Permits relaxed limits (Turbidity 1.0–5.0 NTU, TDS 500–2000 mg/L) when no alternative water source exists.
            </span>
          </div>
        </label>

        <label className="flex items-start gap-3 p-5 rounded-none border border-slate-800 bg-slate-950/60 cursor-pointer hover:border-cyan-500/40">
          <input
            type="radio"
            name="enforcementMode"
            checked={strictMode}
            onChange={() => setStrictMode(true)}
            className="mt-1 accent-cyan-500"
          />
          <div className="space-y-1">
            <span className="text-sm font-bold text-white block">Strict Acceptable Limit Only</span>
            <span className="text-xs text-slate-400 block leading-relaxed">
              Flags any reading above the target limit (Turbidity &gt; 1.0 NTU or TDS &gt; 500 mg/L) as a breach.
            </span>
          </div>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
        <div className="flex items-center justify-between p-4 rounded-none border border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-cyan-400" />
            <div>
              <span className="text-sm font-bold text-white block">Audio Alarm on Breach</span>
              <span className="text-xs text-slate-400">Play alert tone when limits are exceeded</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAlertAudio(!alertAudio)}
            className={`w-12 h-6 rounded-none flex items-center p-0.5 transition-colors cursor-pointer shrink-0 ${
              alertAudio ? "bg-cyan-500" : "bg-slate-800"
            }`}
          >
            <div className={`w-5 h-5 rounded-none bg-white transition-transform ${alertAudio ? "translate-x-6" : "translate-x-0"}`} />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 rounded-none border border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <div>
              <span className="text-sm font-bold text-white block">Visual Alert Banner</span>
              <span className="text-xs text-slate-400">Show notification toast on BIS violations</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAlertBanner(!alertBanner)}
            className={`w-12 h-6 rounded-none flex items-center p-0.5 transition-colors cursor-pointer shrink-0 ${
              alertBanner ? "bg-cyan-500" : "bg-slate-800"
            }`}
          >
            <div className={`w-5 h-5 rounded-none bg-white transition-transform ${alertBanner ? "translate-x-6" : "translate-x-0"}`} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default RegulatoryThresholdsTab;
