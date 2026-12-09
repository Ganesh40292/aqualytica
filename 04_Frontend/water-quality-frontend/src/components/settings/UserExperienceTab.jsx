import { useState } from "react";
import { Palette, Volume2, Check, Clock } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { playSplashChime } from "../../utils/audioHelper";

/**
 * Concise Display & Audio Preferences Tab
 */
const UserExperienceTab = () => {
  const toast = useToast();

  const [chartTheme, setChartTheme] = useState(() => localStorage.getItem("wqms-chart-theme") || "ocean");
  const [audioEnabled, setAudioEnabled] = useState(() => localStorage.getItem("wqms-audio-enabled") !== "false");
  const [pollingRate, setPollingRate] = useState(() => localStorage.getItem("wqms-polling-rate") || "5");

  const selectChartTheme = (mode) => {
    setChartTheme(mode);
    localStorage.setItem("wqms-chart-theme", mode);
    playSplashChime();
    toast.showSuccess(`Theme updated: ${mode}`);
  };

  const toggleAudio = () => {
    const nextVal = !audioEnabled;
    setAudioEnabled(nextVal);
    localStorage.setItem("wqms-audio-enabled", String(nextVal));
    if (nextVal) {
      playSplashChime();
      toast.showSuccess("Audio chimes enabled");
    } else {
      toast.showWarning("Audio chimes disabled");
    }
  };

  const handlePollingChange = (rate) => {
    setPollingRate(rate);
    localStorage.setItem("wqms-polling-rate", rate);
    toast.showInfo(`Dashboard refresh interval: ${rate}s`);
  };

  const chartThemes = [
    { id: "ocean", name: "Ocean Cyan", accent: "from-cyan-400 to-teal-500" },
    { id: "emerald", name: "Emerald Green", accent: "from-emerald-400 to-teal-600" },
    { id: "cyber", name: "Violet Accent", accent: "from-purple-500 to-fuchsia-500" }
  ];

  return (
    <div className="bg-slate-900/50 backdrop-blur-2xl border border-slate-800 rounded-none p-6 sm:p-8 shadow-xl space-y-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800/70 pb-3">
          <Palette className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-bold text-white">Chart Theme & Display Preferences</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {chartThemes.map((t) => {
            const isActive = chartTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectChartTheme(t.id)}
                className={`p-4 rounded-none border text-left flex items-center justify-between transition-all cursor-pointer ${
                  isActive
                    ? "bg-slate-950/80 border-cyan-400 shadow-md"
                    : "bg-slate-950/40 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-none bg-gradient-to-r ${t.accent}`} />
                  <span className="text-sm font-bold text-white">{t.name}</span>
                </div>
                {isActive && <Check className="w-4 h-4 text-cyan-400" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
        <div className="flex items-center justify-between p-5 rounded-none border border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-cyan-400" />
            <div>
              <span className="text-sm font-bold text-white block">Audio Feedback Chimes</span>
              <span className="text-xs text-slate-400">Play sound after sample evaluation</span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleAudio}
            className={`w-12 h-6 rounded-none flex items-center p-0.5 transition-colors cursor-pointer shrink-0 ${
              audioEnabled ? "bg-cyan-500" : "bg-slate-800"
            }`}
          >
            <div className={`w-5 h-5 rounded-none bg-white transition-transform ${audioEnabled ? "translate-x-6" : "translate-x-0"}`} />
          </button>
        </div>

        <div className="p-5 rounded-none border border-slate-800 bg-slate-950/60 space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Auto-Refresh Interval
            </span>
            <span className="font-mono font-bold text-cyan-400">{pollingRate}s</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["3", "5", "10", "30"].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handlePollingChange(sec)}
                className={`py-2 text-xs font-mono font-bold border transition-all cursor-pointer ${
                  pollingRate === sec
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

export default UserExperienceTab;
