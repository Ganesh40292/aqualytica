import { useState } from "react";
import { Cpu, CheckCircle2, RotateCcw } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { playSplashChime } from "../../utils/audioHelper";

/**
 * Concise ESP32 Sensor Calibration Settings Tab
 */
const HardwareCalibrationTab = () => {
  const toast = useToast();

  const [phSlope, setPhSlope] = useState(() => localStorage.getItem("wqms-cal-ph-slope") || "0.01994284");
  const [phIntercept, setPhIntercept] = useState(() => localStorage.getItem("wqms-cal-ph-intercept") || "-20.59731");
  const [turbZeroOffset, setTurbZeroOffset] = useState(() => localStorage.getItem("wqms-cal-turb-zero") || "0.00");
  const [tdsFactor, setTdsFactor] = useState(() => localStorage.getItem("wqms-cal-tds-factor") || "0.50");
  const [tempOffset, setTempOffset] = useState(() => localStorage.getItem("wqms-cal-temp-offset") || "0.0");
  const [samplingInterval, setSamplingInterval] = useState(() => localStorage.getItem("wqms-sampling-interval") || "10");

  const handleSave = () => {
    localStorage.setItem("wqms-cal-ph-slope", phSlope);
    localStorage.setItem("wqms-cal-ph-intercept", phIntercept);
    localStorage.setItem("wqms-cal-turb-zero", turbZeroOffset);
    localStorage.setItem("wqms-cal-tds-factor", tdsFactor);
    localStorage.setItem("wqms-cal-temp-offset", tempOffset);
    localStorage.setItem("wqms-sampling-interval", samplingInterval);

    playSplashChime();
    toast.showSuccess("Sensor calibration settings saved");
  };

  const handleResetDefaults = () => {
    setPhSlope("0.01994284");
    setPhIntercept("-20.59731");
    setTurbZeroOffset("0.00");
    setTdsFactor("0.50");
    setTempOffset("0.0");
    setSamplingInterval("10");

    localStorage.removeItem("wqms-cal-ph-slope");
    localStorage.removeItem("wqms-cal-ph-intercept");
    localStorage.removeItem("wqms-cal-turb-zero");
    localStorage.removeItem("wqms-cal-tds-factor");
    localStorage.removeItem("wqms-cal-temp-offset");
    localStorage.removeItem("wqms-sampling-interval");

    toast.showInfo("Restored default calibration values");
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            Probe Calibration & Sampling Cadence
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Trim zero-point offsets and set ESP32 measurement intervals.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Defaults</span>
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
        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-4">
          <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-2">pH Probe (Linear Calibration)</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-300 block mb-1">Slope (m)</label>
              <input
                type="text"
                value={phSlope}
                onChange={(e) => setPhSlope(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="text-xs text-slate-300 block mb-1">Intercept (c)</label>
              <input
                type="text"
                value={phIntercept}
                onChange={(e) => setPhIntercept(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-4">
          <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-2">Turbidity & TDS Offsets</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-300 block mb-1">Turbidity Zero (NTU)</label>
              <input
                type="text"
                value={turbZeroOffset}
                onChange={(e) => setTurbZeroOffset(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-teal-300 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="text-xs text-slate-300 block mb-1">TDS / EC Ratio</label>
              <input
                type="text"
                value={tdsFactor}
                onChange={(e) => setTdsFactor(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-blue-300 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-3">
          <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-2">Temperature Offset (&deg;C)</h4>
          <input
            type="text"
            value={tempOffset}
            onChange={(e) => setTempOffset(e.target.value)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 text-xs font-mono text-rose-300 focus:outline-none focus:border-rose-500"
          />
          <span className="text-xs text-slate-400 block">DS18B20 valid range: -10.0&deg;C to 85.0&deg;C</span>
        </div>

        <div className="bg-slate-950/60 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="text-sm font-bold text-white">Sampling Interval</h4>
            <span className="text-xs font-mono font-bold text-cyan-400">{samplingInterval}s</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["5", "10", "30", "60"].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSamplingInterval(sec)}
                className={`py-2 text-xs font-mono font-bold border transition-all cursor-pointer ${
                  samplingInterval === sec
                    ? "bg-cyan-600 text-white border-cyan-400"
                    : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HardwareCalibrationTab;
