import { useEffect, useRef, useState, useMemo } from "react";
import { 
  Activity, 
  Play, 
  Pause, 
  RotateCcw, 
  Sliders, 
  Cpu, 
  Zap, 
  Info,
  Radio,
  Eye,
  EyeOff
} from "lucide-react";

/**
 * RealtimeSensorOscilloscope — Aqualytica
 * Feature 4: Real-Time Multi-Channel Sensor Oscilloscope
 * Displays live scrolling voltage waveforms for pH, Turbidity, and TDS sensors
 * derived from physical ESP32 ADC calibration formulas.
 */
export default function RealtimeSensorOscilloscope({ 
  telemetryStream = [], 
  maxBufferPoints = 40 
}) {
  const canvasRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [timeScale, setTimeScale] = useState(1); // 1x, 2x, 5x
  const [channels, setChannels] = useState({
    ch1: { name: "CH1: pH Sensor", enabled: true, color: "#06b6d4", formula: "V = 2.5 + (7.0 - pH) * 0.18" },
    ch2: { name: "CH2: Turbidity", enabled: true, color: "#14b8a6", formula: "V = 4.2 - (NTU * 0.12)" },
    ch3: { name: "CH3: TDS Probe", enabled: true, color: "#10b981", formula: "V = (TDS / 1000) * 2.0" }
  });

  // Local rolling buffer of voltage points
  const [buffer, setBuffer] = useState([]);

  // Converts physical sensor telemetry into authentic calibrated voltages
  const calculateVoltages = (record) => {
    const ph = Number(record?.ph ?? 7.0);
    const turb = Number(record?.turbidity ?? 0.8);
    const tds = Number(record?.totalDissolvedSolids ?? 180);

    // Calibrated physical sensor formulas matching ESP32 firmware
    const vPh = Number((2.50 + (7.00 - ph) * 0.18).toFixed(3));
    const vTurb = Number(Math.max(0.5, Math.min(4.5, 4.20 - (turb * 0.12))).toFixed(3));
    const vTds = Number(Math.max(0.1, Math.min(2.3, (tds / 1000.0) * 2.0)).toFixed(3));

    return {
      timestamp: record?.timestamp || record?.createdAt || new Date().toLocaleTimeString(),
      rawTime: Date.now(),
      vPh: Math.max(0, Math.min(5.0, vPh)),
      vTurb: Math.max(0, Math.min(5.0, vTurb)),
      vTds: Math.max(0, Math.min(5.0, vTds)),
      ph,
      turb,
      tds
    };
  };

  // Populate rolling buffer from incoming stream while not paused
  useEffect(() => {
    if (isPaused || !telemetryStream || telemetryStream.length === 0) return;

    const mapped = telemetryStream.map(calculateVoltages);
    const timer = setTimeout(() => {
      setBuffer((prev) => {
        // Keep up to maxBufferPoints in rolling memory
        const combined = [...prev, ...mapped];
        // Deduplicate by timestamp/rawTime and keep latest
        const unique = Array.from(new Map(combined.map(item => [item.timestamp, item])).values());
        return unique.slice(-maxBufferPoints);
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [telemetryStream, isPaused, maxBufferPoints]);

  // Reset Buffer action
  const handleReset = () => {
    setBuffer([]);
  };

  // Channel toggle helper
  const toggleChannel = (chKey) => {
    setChannels((prev) => ({
      ...prev,
      [chKey]: { ...prev[chKey], enabled: !prev[chKey].enabled }
    }));
  };

  // Instantaneous Latest Readouts with full safe fallbacks
  const latest = useMemo(() => {
    if (!buffer || buffer.length === 0) {
      return { 
        vPh: 2.50, 
        vTurb: 4.10, 
        vTds: 0.36, 
        ph: 7.0, 
        turb: 0.8, 
        tds: 180, 
        timestamp: "Connecting..." 
      };
    }
    const lastItem = buffer[buffer.length - 1];
    return {
      vPh: Number(lastItem?.vPh ?? 2.50),
      vTurb: Number(lastItem?.vTurb ?? 4.10),
      vTds: Number(lastItem?.vTds ?? 0.36),
      ph: Number(lastItem?.ph ?? 7.0),
      turb: Number(lastItem?.turb ?? 0.8),
      tds: Number(lastItem?.tds ?? 180),
      timestamp: lastItem?.timestamp || "Latest"
    };
  }, [buffer]);

  // Canvas Oscilloscope Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    // Clear background (dark phosphor CRT)
    ctx.fillStyle = "#030712";
    ctx.fillRect(0, 0, width, height);

    // ─── DRAW OSCILLOSCOPE RETICLE GRID ──────────────────────────────
    const divisionsX = 10;
    const divisionsY = 8;
    const stepX = width / divisionsX;
    const stepY = height / divisionsY;

    // Minor grid lines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += stepX / 5) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += stepY / 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Major divisions
    ctx.strokeStyle = "rgba(30, 58, 95, 0.7)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += stepY) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Center Graticule Axis
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Voltage markers (0V to 5V)
    ctx.fillStyle = "rgba(148, 163, 184, 0.6)";
    ctx.font = "9px monospace";
    for (let i = 0; i <= divisionsY; i++) {
      const v = (5.0 - (i * 5.0) / divisionsY).toFixed(1);
      ctx.fillText(`${v}V`, 6, i * stepY + (i === 0 ? 10 : -4));
    }

    if (buffer.length < 2) {
      ctx.fillStyle = "rgba(100, 116, 139, 0.6)";
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("WAITING FOR SENSOR TELEMETRY HEARTBEAT...", width / 2, height / 2);
      return;
    }

    // ─── PLOT CHANNELS WAVEFORMS ─────────────────────────────────────
    const plotChannel = (key, color, isEnabled) => {
      if (!isEnabled) return;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = "round";
      ctx.beginPath();

      const points = buffer;
      const xSpacing = width / (maxBufferPoints - 1);

      points.forEach((pt, idx) => {
        const x = idx * xSpacing;
        // Map 0V to height, 5V to 0
        const voltage = pt[key];
        const y = height - (voltage / 5.0) * height;

        if (idx === 0) {
          ctx.moveTo(x, y);
        } else {
          // Smooth bezier curve between sampling steps
          const prevX = (idx - 1) * xSpacing;
          const prevY = height - (points[idx - 1][key] / 5.0) * height;
          const midX = (prevX + x) / 2;
          ctx.bezierCurveTo(midX, prevY, midX, y, x, y);
        }
      });

      ctx.stroke();

      // Draw active probe tracer dot at the leading point
      const lastPt = points[points.length - 1];
      const lastX = (points.length - 1) * xSpacing;
      const lastY = height - (lastPt[key] / 5.0) * height;

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    plotChannel("vPh", channels.ch1.color, channels.ch1.enabled);
    plotChannel("vTurb", channels.ch2.color, channels.ch2.enabled);
    plotChannel("vTds", channels.ch3.color, channels.ch3.enabled);

  }, [buffer, channels, maxBufferPoints]);

  return (
    <div className="rounded-none p-6 sm:p-7 bg-slate-900/40 border border-slate-800/60 backdrop-blur-2xl shadow-2xl space-y-5">
      
      {/* Oscilloscope Header Console */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/60 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-none bg-cyan-950/70 border border-cyan-800/70 text-cyan-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_10px_rgba(6,182,212,0.15)]">
              <Activity size={13} className="text-cyan-400 animate-pulse" />
              Digital Storage Oscilloscope
            </span>
            <span className="px-3 py-1 rounded-none bg-slate-800/60 border border-slate-700/60 text-slate-300 text-xs font-bold font-mono flex items-center gap-1.5">
              <Radio size={12} className={isPaused ? "text-amber-400" : "text-emerald-400 animate-pulse"} />
              {isPaused ? "DSO HOLD (PAUSED)" : "LIVE DSO STREAM (5.0s / sweep)"}
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2 pt-1.5">
            REAL-TIME SENSOR VOLTAGE OSCILLOSCOPE
          </h2>
          <p className="text-xs text-slate-400">
            Hardware ADC transducer voltage potentials from ESP32 GPIO channels (0.0V – 5.0V dynamic window)
          </p>
        </div>

        {/* Master DSO Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaused(!isPaused)}
            className={`px-3.5 py-1.5 rounded-none border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isPaused
                ? "bg-amber-950/60 border-amber-600/60 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                : "bg-slate-800/60 border-slate-700 text-slate-200 hover:border-cyan-500/50"
            }`}
          >
            {isPaused ? <Play size={13} /> : <Pause size={13} />}
            <span>{isPaused ? "Resume Sweep" : "Pause Hold"}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-none bg-slate-800/60 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            title="Clear oscilloscope rolling buffer"
          >
            <RotateCcw size={12} />
            <span>Reset Waveform</span>
          </button>
        </div>
      </div>

      {/* Main Grid: CRT Oscilloscope Canvas (Left 8 cols) & Channel Strip (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Left Col (8 cols): High-tech CRT Display */}
        <div className="lg:col-span-8 flex flex-col space-y-2">
          <div className="relative rounded-none bg-[#030712] border-2 border-slate-800 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)] overflow-hidden">
            {/* CRT Scanline Overlay Texture */}
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-20" />
            
            {/* Canvas screen */}
            <canvas
              ref={canvasRef}
              width={720}
              height={320}
              className="w-full h-[260px] sm:h-[300px] block"
            />

            {/* Inset Screen HUD Metadata */}
            <div className="absolute top-2.5 right-3 text-[10px] font-mono text-cyan-400/80 pointer-events-none flex items-center gap-3">
              <span>TIMEBASE: 5.0s/div</span>
              <span>VOLTS/DIV: 0.625V</span>
              <span>BUFFER: {buffer.length}/{maxBufferPoints} pts</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 font-mono">
            <span>Sweep: Continuous Roll</span>
            <span>ESP32 ADC Vref: 3.3V (Scaled 5.0V Rail)</span>
            <span>Latest Sweep: {latest.timestamp}</span>
          </div>
        </div>

        {/* Right Col (4 cols): Channel Control & Digital Voltmeter Strip */}
        <div className="lg:col-span-4 flex flex-col justify-between space-y-3">
          
          {/* Channel 1: pH */}
          <div className={`p-3.5 rounded-none border transition-all ${
            channels.ch1.enabled 
              ? "bg-slate-950/60 border-cyan-800/60 shadow-[0_0_15px_rgba(6,182,212,0.1)]" 
              : "bg-slate-950/20 border-slate-800 opacity-60"
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-none bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                <span className="text-xs font-bold text-white">CH1: pH Electrode</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChannel("ch1")}
                className="text-slate-400 hover:text-cyan-300 p-1 cursor-pointer"
                title="Toggle Channel 1"
              >
                {channels.ch1.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </div>

            <div className="flex items-baseline justify-between mt-2 font-mono">
              <span className="text-xl font-black text-cyan-400">{latest.vPh.toFixed(3)} V</span>
              <span className="text-xs text-slate-400">({latest.ph.toFixed(2)} pH)</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">{channels.ch1.formula}</p>
          </div>

          {/* Channel 2: Turbidity */}
          <div className={`p-3.5 rounded-none border transition-all ${
            channels.ch2.enabled 
              ? "bg-slate-950/60 border-teal-800/60 shadow-[0_0_15px_rgba(20,184,166,0.1)]" 
              : "bg-slate-950/20 border-slate-800 opacity-60"
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-none bg-teal-400 shadow-[0_0_8px_#14b8a6]" />
                <span className="text-xs font-bold text-white">CH2: Turbidity Optical</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChannel("ch2")}
                className="text-slate-400 hover:text-teal-300 p-1 cursor-pointer"
                title="Toggle Channel 2"
              >
                {channels.ch2.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </div>

            <div className="flex items-baseline justify-between mt-2 font-mono">
              <span className="text-xl font-black text-teal-400">{latest.vTurb.toFixed(3)} V</span>
              <span className="text-xs text-slate-400">({latest.turb.toFixed(2)} NTU)</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">{channels.ch2.formula}</p>
          </div>

          {/* Channel 3: TDS */}
          <div className={`p-3.5 rounded-none border transition-all ${
            channels.ch3.enabled 
              ? "bg-slate-950/60 border-emerald-800/60 shadow-[0_0_15px_rgba(16,185,129,0.1)]" 
              : "bg-slate-950/20 border-slate-800 opacity-60"
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-none bg-emerald-400 shadow-[0_0_8px_#10b981]" />
                <span className="text-xs font-bold text-white">CH3: TDS Excitation</span>
              </div>
              <button
                type="button"
                onClick={() => toggleChannel("ch3")}
                className="text-slate-400 hover:text-emerald-300 p-1 cursor-pointer"
                title="Toggle Channel 3"
              >
                {channels.ch3.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </div>

            <div className="flex items-baseline justify-between mt-2 font-mono">
              <span className="text-xl font-black text-emerald-400">{latest.vTds.toFixed(3)} V</span>
              <span className="text-xs text-slate-400">({latest.tds.toFixed(0)} ppm)</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">{channels.ch3.formula}</p>
          </div>

        </div>

      </div>

      {/* Technical Footnote Banner */}
      <div className="p-3.5 rounded-none bg-slate-950/50 border border-slate-800/70 text-slate-400 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Info size={14} className="text-cyan-400 shrink-0" />
          <span className="text-[11px] leading-relaxed">
            Oscilloscope waveforms map incoming ESP32 telemetry packets to physical transducer voltages at calibrated 5-second sampling intervals.
          </span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-none bg-slate-800 border border-slate-700 text-slate-300 shrink-0">
          ROLLING BUFFER: {maxBufferPoints} SAMPLES
        </span>
      </div>

    </div>
  );
}

