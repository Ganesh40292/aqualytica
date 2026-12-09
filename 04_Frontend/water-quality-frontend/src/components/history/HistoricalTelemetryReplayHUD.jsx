import { useState, useEffect, useRef, useMemo } from "react";
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  RotateCcw, 
  Repeat, 
  Sliders, 
  Clock, 
  Activity, 
  Layers, 
  Wind, 
  Thermometer, 
  Zap, 
  CheckCircle2, 
  AlertTriangle,
  History,
  TrendingUp,
  Cpu
} from "lucide-react";

export default function HistoricalTelemetryReplayHUD({ history = [] }) {
  // Sort chronologically (oldest to newest) for sequential time-travel playback
  const chronologicalHistory = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    return [...history].sort((a, b) => {
      const timeA = new Date(a.timestamp || a.predictedAt || 0).getTime();
      const timeB = new Date(b.timestamp || b.predictedAt || 0).getTime();
      return timeA - timeB;
    });
  }, [history]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 0.5x, 1x, 2x, 5x
  const [isLooping, setIsLooping] = useState(true);
  const playIntervalRef = useRef(null);

  const totalPoints = chronologicalHistory.length;

  // Sync index when history loads
  useEffect(() => {
    if (totalPoints > 0 && currentIndex >= totalPoints) {
      const timer = setTimeout(() => {
        setCurrentIndex(totalPoints - 1);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [totalPoints, currentIndex]);

  // Automated playback loop
  useEffect(() => {
    if (isPlaying && totalPoints > 1) {
      const delay = Math.max(200, Math.floor(1200 / playbackSpeed));
      playIntervalRef.current = setInterval(() => {
        setCurrentIndex(prev => {
          if (prev >= totalPoints - 1) {
            if (isLooping) return 0;
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, delay);
    } else {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    }

    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying, totalPoints, playbackSpeed, isLooping]);

  // Compute dataset means for baseline deviation comparison
  const means = useMemo(() => {
    if (totalPoints === 0) return { ph: "7.00", turb: "1.00", tds: "300", temp: "25.0" };
    const sum = chronologicalHistory.reduce((acc, h) => {
      acc.ph += Number(h.ph || 7.0);
      acc.turb += Number(h.turbidity || 0);
      acc.tds += Number(h.totalDissolvedSolids || h.tds || 0);
      acc.temp += Number(h.temperature || 25.0);
      return acc;
    }, { ph: 0, turb: 0, tds: 0, temp: 0 });
    return {
      ph: (sum.ph / totalPoints).toFixed(2),
      turb: (sum.turb / totalPoints).toFixed(2),
      tds: (sum.tds / totalPoints).toFixed(0),
      temp: (sum.temp / totalPoints).toFixed(1)
    };
  }, [chronologicalHistory, totalPoints]);

  if (totalPoints === 0) {
    return null;
  }

  const currentRecord = chronologicalHistory[currentIndex] || chronologicalHistory[0];

  const ph = Number(currentRecord.ph ?? 7.0);
  const turb = Number(currentRecord.turbidity ?? 0);
  const tds = Number(currentRecord.totalDissolvedSolids ?? currentRecord.tds ?? 0);
  const temp = Number(currentRecord.temperature ?? 25.0);
  const ec = Number(currentRecord.conductivity ?? (tds * 2.0));

  const isPotable = String(currentRecord.prediction || "").toLowerCase() === "potable" || String(currentRecord.prediction || "").toLowerCase() === "within bis limit";
  const isAnomaly = Boolean(currentRecord.isAnomaly);
  const timestampStr = currentRecord.timestamp || currentRecord.predictedAt
    ? new Date(currentRecord.timestamp || currentRecord.predictedAt).toLocaleString()
    : "Timestamp Unavailable";

  // Parameter BIS evaluations
  const phOk = ph >= 6.5 && ph <= 8.5;
  const turbOk = turb <= 5.0;
  const tdsOk = tds <= 500;
  const tempFault = currentRecord.temperatureValid === false || temp < 0;

  return (
    <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-none space-y-6 shadow-xl backdrop-blur-xl font-mono">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-black text-white uppercase tracking-wider">
              Time-Travel Telemetry Playback Engine
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Replay and step through recorded historical sensor telemetry second-by-second
          </p>
        </div>

        {/* Playback Progress Indicator */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-bold uppercase">Point:</span>
          <span className="text-cyan-400 font-black text-sm px-2 py-0.5 bg-slate-950 border border-slate-800 rounded-none">
            {currentIndex + 1} / {totalPoints}
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400 text-[11px] truncate max-w-xs">{timestampStr}</span>
        </div>
      </div>

      {/* Scrubbing Timeline Slider */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span className="text-[10px] uppercase font-bold text-slate-500">Timeline Scrubber</span>
          <span className="text-[10px] text-cyan-400 font-bold">
            {Math.round(((currentIndex + 1) / totalPoints) * 100)}% through timeline
          </span>
        </div>
        <input
          type="range"
          min="0"
          max={totalPoints - 1}
          value={currentIndex}
          onChange={(e) => {
            setCurrentIndex(Number(e.target.value));
            setIsPlaying(false);
          }}
          className="w-full h-2 bg-slate-950 rounded-none appearance-none cursor-pointer accent-cyan-400 border border-slate-800"
        />
        <div className="flex justify-between text-[10px] text-slate-600">
          <span>Oldest Sample (Point #1)</span>
          <span>Latest Sample (Point #{totalPoints})</span>
        </div>
      </div>

      {/* Playback Control Deck (Pointy Buttons) */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-3 bg-slate-950/80 border border-slate-800 rounded-none">
        {/* Playback Transport Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCurrentIndex(0);
              setIsPlaying(false);
            }}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-none cursor-pointer"
            title="Jump to Start"
          >
            <RotateCcw size={14} />
          </button>

          <button
            type="button"
            onClick={() => {
              setCurrentIndex(prev => Math.max(0, prev - 1));
              setIsPlaying(false);
            }}
            disabled={currentIndex === 0}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-none cursor-pointer disabled:opacity-40"
            title="Step Backward"
          >
            <SkipBack size={14} />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center gap-2 px-4 py-2 border font-bold text-xs rounded-none cursor-pointer transition-all ${
              isPlaying
                ? "bg-amber-950/60 border-amber-500/60 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "bg-cyan-500/20 border-cyan-500/60 text-cyan-300 hover:bg-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.25)]"
            }`}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{isPlaying ? "PAUSE REPLAY" : "PLAY TIMELINE"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCurrentIndex(prev => Math.min(totalPoints - 1, prev + 1));
              setIsPlaying(false);
            }}
            disabled={currentIndex === totalPoints - 1}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-none cursor-pointer disabled:opacity-40"
            title="Step Forward"
          >
            <SkipForward size={14} />
          </button>
        </div>

        {/* Speed & Loop Controls */}
        <div className="flex items-center gap-3 text-xs">
          {/* Speed Selector */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-none p-0.5">
            {[0.5, 1, 2, 5].map(spd => (
              <button
                key={spd}
                type="button"
                onClick={() => setPlaybackSpeed(spd)}
                className={`px-2 py-1 text-[11px] font-bold rounded-none cursor-pointer transition-all ${
                  playbackSpeed === spd
                    ? "bg-cyan-500/30 text-cyan-300 border border-cyan-500/60"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Loop Toggle */}
          <button
            type="button"
            onClick={() => setIsLooping(!isLooping)}
            className={`p-2 border rounded-none cursor-pointer transition-all ${
              isLooping
                ? "bg-cyan-950/60 border-cyan-500/60 text-cyan-300"
                : "bg-slate-900 border-slate-800 text-slate-500"
            }`}
            title="Loop timeline continuous playback"
          >
            <Repeat size={14} />
          </button>
        </div>
      </div>

      {/* Time-Travel Snapshot Telemetry Display (Pointy Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* pH */}
        <div className={`p-3.5 bg-slate-950/80 border ${phOk ? 'border-slate-800' : 'border-amber-500/60'} rounded-none space-y-1`}>
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>pH Acidity</span>
            <span className={phOk ? "text-emerald-400" : "text-amber-400"}>{phOk ? "SAFE" : "BREACH"}</span>
          </div>
          <div className="text-xl font-black text-cyan-400">{ph.toFixed(2)}</div>
          <div className="text-[10px] text-slate-500 flex justify-between">
            <span>Limit: 6.5–8.5</span>
            <span className="text-slate-400">&Delta; {(ph - Number(means.ph)).toFixed(2)}</span>
          </div>
        </div>

        {/* Turbidity */}
        <div className={`p-3.5 bg-slate-950/80 border ${turbOk ? 'border-slate-800' : 'border-amber-500/60'} rounded-none space-y-1`}>
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>Turbidity</span>
            <span className={turbOk ? "text-emerald-400" : "text-amber-400"}>{turbOk ? "CLEAR" : "CLOUDY"}</span>
          </div>
          <div className="text-xl font-black text-amber-400">{turb.toFixed(2)} <span className="text-xs font-normal">NTU</span></div>
          <div className="text-[10px] text-slate-500 flex justify-between">
            <span>Max: 5.0 NTU</span>
            <span className="text-slate-400">&Delta; {(turb - Number(means.turb)).toFixed(2)}</span>
          </div>
        </div>

        {/* TDS */}
        <div className={`p-3.5 bg-slate-950/80 border ${tdsOk ? 'border-slate-800' : 'border-amber-500/60'} rounded-none space-y-1`}>
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>TDS</span>
            <span className={tdsOk ? "text-emerald-400" : "text-amber-400"}>{tdsOk ? "OPTIMAL" : "ELEVATED"}</span>
          </div>
          <div className="text-xl font-black text-blue-400">{tds.toFixed(0)} <span className="text-xs font-normal">ppm</span></div>
          <div className="text-[10px] text-slate-500 flex justify-between">
            <span>Max: 500 ppm</span>
            <span className="text-slate-400">&Delta; {(tds - Number(means.tds)).toFixed(0)}</span>
          </div>
        </div>

        {/* Temperature */}
        <div className={`p-3.5 bg-slate-950/80 border ${tempFault ? 'border-red-500/60' : 'border-slate-800'} rounded-none space-y-1`}>
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>Temperature</span>
            <span className={tempFault ? "text-red-400" : "text-slate-400"}>{tempFault ? "FAULT" : "NORMAL"}</span>
          </div>
          <div className="text-xl font-black text-rose-400">
            {tempFault ? "DISCONNECTED" : `${temp.toFixed(1)}°C`}
          </div>
          <div className="text-[10px] text-slate-500 flex justify-between">
            <span>DS18B20 1-Wire</span>
            <span>&Delta; {(temp - Number(means.temp)).toFixed(1)}</span>
          </div>
        </div>

        {/* Calculated EC */}
        <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-none space-y-1">
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>Conductivity</span>
            <span className="text-cyan-400">ESTIMATED</span>
          </div>
          <div className="text-xl font-black text-emerald-400">{ec.toFixed(0)} <span className="text-xs font-normal">&mu;S/cm</span></div>
          <div className="text-[10px] text-slate-500">EC = TDS &times; 2.0 &mu;S/cm</div>
        </div>
      </div>

      {/* Snapshot Evaluation Banner */}
      <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-none flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className={`px-2.5 py-1 text-[11px] font-black border uppercase rounded-none ${
            isPotable ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300' : 'bg-red-950/60 border-red-500/60 text-red-300'
          }`}>
            {currentRecord.prediction || "Evaluation Standby"}
          </span>
          <span className="text-slate-300">
            Confidence: <strong className="text-white">{Number(currentRecord.confidence || 89.1).toFixed(1)}%</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span className={isAnomaly ? "text-amber-400 font-bold" : "text-emerald-400"}>
            {isAnomaly ? `ANOMALY: ${currentRecord.anomalyReason || "Outlier"}` : "Nominal Cluster"}
          </span>
        </div>

        <div className="text-slate-500 text-[11px]">
          Sample ID: <span className="text-slate-300 font-bold">#{currentRecord.id || currentIndex + 1}</span>
        </div>
      </div>
    </div>
  );
}

